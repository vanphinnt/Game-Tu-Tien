import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Bot,
  Eye,
  Flag,
  Footprints,
  Gauge,
  Info,
  Minimize2,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  BASIC_ATTACK_SKILL,
  CLEANSE_SKILL,
  COUNTER_SKILL,
  DEFEND_SKILL,
  STATUS_META_MAP,
} from '../data/combatData';
import { findComboForBeast } from '../data/companionData';
import { BEAST_MAP, ITEM_MAP, TECHNIQUE_MAP, getFullRealmName } from '../data/gameData';
import { resolveGradeInfo } from '../data/tierSystem';
import { playCombatCue } from '../engine/audio';
import {
  type AnimationSpeedMode,
  type ChoreographyBeat,
  type ChoreographyPhase,
  type CombatActionHint,
  type FloatingDamageCallout,
  adaptCombatStateTransition,
  computeEmitterTimeline,
  getDefaultIdlePose,
  isReducedMotionPreferred,
  loadSavedAnimationSpeed,
  resolveActorClipForPhase,
  resolveActorPoseForPhase,
  resolveCameraDirective,
  saveAnimationSpeed,
} from '../engine/combatAnimationDirector';
import { computeElementInteraction, getSkillElements } from '../engine/combatCore';
import {
  canSummonBeast,
  getBeastLifecycleStatus,
  getBeastSkillById,
  getSummonMpCost,
} from '../engine/companionCombat';
import { getSkillMpCost } from '../engine/deepCrafting';
import { canCastTechnique } from '../engine/items/itemEligibility';
import { getItemGradeQualityBadge } from '../engine/items/itemStats';
import { evaluatePillConsumptionPlan, validateCombatItemUsage } from '../engine/items/itemUsage';
import {
  getCombatDerivedStatsAction,
  getEffectiveStats,
  getFleeChance,
  getSkillLockReason,
} from '../engine/simulation';
import { getTribulationMitigation } from '../engine/tribulationMind';
import { canActivateDefiance } from '../engine/cultivationSystem';
import type { BeastSkillDef, CombatState, CompanionAction, ElementType, PlayerState, SkillDef, StatusEffect } from '../types/game';
import {
  ARENA_BACKDROP_REGISTRY,
  resolveArenaBackdropId,
  resolveCreatureArchetypeId,
} from '../data/visualRegistry';
import {
  BossRenderer,
  CompanionRenderer,
  CultivatorRenderer,
  MonsterRenderer,
  getActorMotionClass,
  getElementColor,
} from './BattleActors';
import {
  AmbientQiField,
  ElementalImpactVfx,
  FighterQiAura,
  SupportQiAuraVfx,
} from './ElementalVfx';
import { CombatParticleCanvas, type CanvasBurstTrigger } from './combat/vfx/CombatParticleCanvas';
import { SkillProjectionVfx } from './combat/vfx/SkillProjectionVfx';
import { ItemDetailModal } from './ItemDetailModal';
import { ElementPixelIcon } from './pixel';

interface Props {
  combat: CombatState;
  player: PlayerState;
  onSkill: (skill: SkillDef, targetId?: string) => void;
  onBasicAttack?: (targetId?: string) => void;
  onDefend?: () => void;
  onCounter?: () => void;
  onCleanse?: () => void;
  onSelectEnemyTarget?: (targetId: string) => void;
  onUseItem: (itemId: string) => void;
  onFlee: () => void;
  onSurrender: () => void;
  onCloseFinished: () => void;
  onSummonCompanion?: (beastUid: string) => void;
  onRecallCompanion?: (beastUid: string) => void;
  onCompanionAction?: (action: CompanionAction) => void;
  onComboAttack?: (beastUid: string) => void;
  onAutoCompanionTurn?: () => void;
  onToggleCompanionMode?: (mode: 'manual' | 'auto') => void;
  onToggleAutoBattle?: (enabled: boolean) => void;
  onActivateDefiance?: () => void;
  onMinimize?: () => void;
}

const LIFECYCLE_LABEL: Record<string, string> = {
  nghi: 'Nghỉ',
  dong_hanh: 'Đồng hành',
  tham_chien: 'Tham chiến',
  hoi_phuc: 'Hồi phục',
  trong_thuong: 'Trọng thương',
  phong_an: 'Phong ấn',
};

export const CombatModal: React.FC<Props> = ({
  combat,
  player,
  onSkill,
  onBasicAttack,
  onDefend,
  onCounter,
  onCleanse,
  onSelectEnemyTarget,
  onUseItem,
  onFlee,
  onSurrender,
  onCloseFinished,
  onSummonCompanion,
  onRecallCompanion,
  onCompanionAction,
  onComboAttack,
  onAutoCompanionTurn,
  onToggleCompanionMode,
  onToggleAutoBattle,
  onActivateDefiance,
  onMinimize,
}) => {
  const [drawer, setDrawer] = useState<'none' | 'skills' | 'items' | 'beasts' | 'log' | 'stats'>('none');
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [pendingCombatPill, setPendingCombatPill] = useState<{ itemId: string; name: string; warning: string } | null>(null);
  const [speedMode, setSpeedMode] = useState<AnimationSpeedMode>(() => loadSavedAnimationSpeed());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => isReducedMotionPreferred());
  const [activeBeat, setActiveBeat] = useState<ChoreographyBeat | null>(null);
  const [phase, setPhase] = useState<ChoreographyPhase>('idle');
  const [shakeTier, setShakeTier] = useState<0 | 1 | 2 | 3>(0);
  const [canvasBurst, setCanvasBurst] = useState<CanvasBurstTrigger | null>(null);

  const prevCombatRef = useRef<CombatState>(combat);
  const prevPlayerHpRef = useRef<number>(player.stats.hp);
  const actionHintRef = useRef<CombatActionHint | null>(null);
  const beatQueueRef = useRef<ChoreographyBeat[]>([]);
  const activeBeatRef = useRef<ChoreographyBeat | null>(null);
  const phaseTimersRef = useRef<number[]>([]);
  const burstSeqRef = useRef<number>(1);
  const speedModeRef = useRef<AnimationSpeedMode>(speedMode);
  const reducedMotionRef = useRef<boolean>(reducedMotion);

  speedModeRef.current = speedMode;
  reducedMotionRef.current = reducedMotion;

  const eff = getEffectiveStats(player);
  const derived = getCombatDerivedStatsAction(player, undefined, combat.playerStatuses);
  const tech = TECHNIQUE_MAP[player.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const tribMit = combat.isTribulation ? getTribulationMitigation(player, eff) : null;
  const usableItems = player.inventory.filter((it) => {
    const d = ITEM_MAP[it.itemId];
    return (
      d?.consumable &&
      (d.consumable.hp ||
        d.consumable.mp ||
        d.consumable.combatDmg ||
        d.consumable.shield ||
        d.consumable.fleeBonus ||
        d.consumable.stunTurns)
    );
  });

  const enemyUnits = combat.enemyUnits ?? [];
  const aliveEnemyUnits = enemyUnits.filter((u) => !u.defeated && u.hp > 0);
  const selectedTarget =
    aliveEnemyUnits.find((u) => u.uid === combat.selectedEnemyTargetId) ??
    aliveEnemyUnits[0] ??
    null;
  const selectedTargetUid = selectedTarget?.uid;
  const inspectedEnemyElements =
    selectedTarget?.elements && selectedTarget.elements.length > 0
      ? selectedTarget.elements
      : combat.enemyElements && combat.enemyElements.length > 0
        ? combat.enemyElements
        : [combat.enemyElement];
  const inspectedEnemyRes = selectedTarget?.resMap ?? combat.enemyResMap ?? {};
  const inspectedEnemyImmunities = selectedTarget?.immunities ?? combat.enemyImmunities ?? [];
  const elemMatchup = computeElementInteraction(
    [tech.element],
    inspectedEnemyElements,
    inspectedEnemyRes,
    derived.magPenPct * 0.35,
    inspectedEnemyImmunities,
    0
  );

  const isSummonedEnemyUid = (id: string) =>
    enemyUnits.some((u) => u.uid === id && u.isSummonedAdd);

  const activeActor = combat.activeTurnActor ?? (combat.isPlayerTurn ? 'player' : 'enemy');
  const isPlayerTurnNow = !combat.finished && activeActor === 'player';
  const activeCompanion =
    !combat.finished &&
    activeActor !== 'player' &&
    activeActor !== 'enemy' &&
    !isSummonedEnemyUid(activeActor)
      ? (combat.companions ?? []).find((c) => c.uid === activeActor && !c.defeated && !c.recalled) ?? null
      : null;

  const actionsDisabled = combat.finished || !isPlayerTurnNow;
  const isRooted = combat.playerStatuses.some((s) => s.id === 'root' && s.turns > 0);
  const fleePct = combat.isTribulation || isRooted ? 0 : getFleeChance(combat, player);
  const liveCompanions = (combat.companions ?? []).filter((c) => !c.defeated && !c.recalled);
  const allCompanions = combat.companions ?? [];
  const autoBattleOn = Boolean(combat.autoBattle);
  const autoMode = autoBattleOn || combat.companionControlMode === 'auto';
  const comboCd = combat.comboCooldown ?? 0;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const clearPhaseTimers = useCallback(() => {
    for (const id of phaseTimersRef.current) {
      window.clearTimeout(id);
    }
    phaseTimersRef.current = [];
  }, []);

  const schedulePhaseTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    phaseTimersRef.current.push(id);
  }, []);

  const playBeatAudio = useCallback((cue: ChoreographyBeat['audioCues']['onAttack'], beat: ChoreographyBeat) => {
    if (!cue) return;
    playCombatCue(cue, {
      element: beat.vfxProfile.element,
      speedMode: speedModeRef.current,
      isAutoBattle: Boolean(combat.autoBattle),
    });
  }, [combat.autoBattle]);

  const emitCanvasBurst = useCallback(
    (side: CanvasBurstTrigger['side'], mode: CanvasBurstTrigger['mode'], beat: ChoreographyBeat) => {
      burstSeqRef.current += 1;
      setCanvasBurst({
        key: burstSeqRef.current,
        side,
        element: beat.vfxProfile.element,
        mode,
        density: beat.vfxProfile.particleDensity,
        isCrit: beat.isCrit,
        isPoison: beat.vfxProfile.isPoisonFlavored,
        isAoe: beat.vfxProfile.isAoe,
      });
    },
    []
  );

  const runChoreographyBeat = useCallback(
    (beat: ChoreographyBeat) => {
      clearPhaseTimers();
      activeBeatRef.current = beat;
      setActiveBeat(beat);
      setPhase('preparation');
      setShakeTier(0);

      const { audioCues, vfxProfile } = beat;
      const timeline = computeEmitterTimeline(beat);
      const casterSide: CanvasBurstTrigger['side'] =
        beat.casterSide === 'companion' ? 'companion' : beat.casterSide === 'enemy' ? 'enemy' : 'player';
      const targetSide: CanvasBurstTrigger['side'] =
        beat.targetSide === 'companion' ? 'companion' : beat.targetSide === 'enemy' ? 'enemy' : 'player';

      schedulePhaseTimer(() => {
        setPhase('charge');
        playBeatAudio(audioCues.onCharge, beat);
        if (!vfxProfile.isSupport) {
          emitCanvasBurst(casterSide, 'charge', beat);
        }
      }, timeline.chargeMarkerMs);

      schedulePhaseTimer(() => {
        setPhase('attack');
        playBeatAudio(audioCues.onAttack, beat);
        if (vfxProfile.isRanged && !vfxProfile.isSupport) {
          emitCanvasBurst(casterSide, 'trail', beat);
        }
      }, timeline.projectileMarkerMs);

      schedulePhaseTimer(() => {
        setPhase('impact');
        playBeatAudio(audioCues.onImpact, beat);
        if (!vfxProfile.isSupport && !beat.isDodged) {
          setShakeTier(beat.isCrit && vfxProfile.shakeLevel < 2 ? 2 : vfxProfile.shakeLevel);
        }
        emitCanvasBurst(
          targetSide,
          vfxProfile.isUltimate || vfxProfile.isCombo ? 'ultimate' : vfxProfile.isSupport ? 'support' : 'impact',
          beat
        );
      }, timeline.impactMarkerMs);

      schedulePhaseTimer(() => {
        setPhase('reaction');
        setShakeTier(0);
        playBeatAudio(audioCues.onReaction, beat);
      }, timeline.reactionMarkerMs);

      schedulePhaseTimer(() => {
        setPhase('recovery');
      }, timeline.recoveryMarkerMs);

      schedulePhaseTimer(() => {
        const nextBeat = beatQueueRef.current.shift();
        if (nextBeat) {
          runChoreographyBeat(nextBeat);
        } else {
          activeBeatRef.current = null;
          setActiveBeat(null);
          setPhase('idle');
          setShakeTier(0);
        }
      }, timeline.totalMs);
    },
    [clearPhaseTimers, emitCanvasBurst, playBeatAudio, schedulePhaseTimer]
  );

  useEffect(() => {
    const prev = prevCombatRef.current;
    const prevHp = prevPlayerHpRef.current;
    const hint = actionHintRef.current;
    actionHintRef.current = null;

    if (prev !== combat || prevHp !== player.stats.hp) {
      // If a completely new fight replaced combat without unmounting modal, sync baseline cleanly
      if (prev.enemyId !== combat.enemyId || combat.logs.length < prev.logs.length) {
        clearPhaseTimers();
        beatQueueRef.current = [];
        activeBeatRef.current = null;
        prevCombatRef.current = combat;
        prevPlayerHpRef.current = player.stats.hp;
        setActiveBeat(null);
        setPhase('idle');
        setShakeTier(0);
        return;
      }

      const beat = adaptCombatStateTransition(prev, combat, player, prevHp, {
        hint,
        speedMode: speedModeRef.current,
        reducedMotion: reducedMotionRef.current,
        queueDepth: beatQueueRef.current.length,
      });

      prevCombatRef.current = combat;
      prevPlayerHpRef.current = player.stats.hp;

      if (beat) {
        if (combat.finished) {
          // On combat finish, drop intermediate backlog so the finale beat plays crisply
          beatQueueRef.current = [];
          runChoreographyBeat(beat);
        } else if (!activeBeatRef.current) {
          runChoreographyBeat(beat);
        } else {
          if (beatQueueRef.current.length >= 2) {
            beatQueueRef.current.shift();
          }
          beatQueueRef.current.push(beat);
        }
      } else if (combat.finished && !prev.finished) {
        clearPhaseTimers();
        beatQueueRef.current = [];
        activeBeatRef.current = null;
        setActiveBeat(null);
        setPhase('idle');
        setShakeTier(0);
      }
    }
  }, [combat, player, clearPhaseTimers, runChoreographyBeat]);

  useEffect(() => {
    return () => {
      clearPhaseTimers();
      beatQueueRef.current = [];
      activeBeatRef.current = null;
    };
  }, [clearPhaseTimers]);

  const handleCycleSpeed = () => {
    const next: AnimationSpeedMode =
      speedMode === 'normal' ? 'fast' : speedMode === 'fast' ? 'minimal' : 'normal';
    setSpeedMode(next);
    saveAnimationSpeed(next);
  };

  // Action wrappers capturing transient UI intent without touching save schema or combat logic
  const triggerSkill = (sk: SkillDef, targetId?: string) => {
    actionHintRef.current = { kind: 'skill', skill: sk, targetId };
    onSkill(sk, targetId);
  };
  const triggerBasicAttack = (targetId?: string) => {
    actionHintRef.current = { kind: 'basic_attack', skill: BASIC_ATTACK_SKILL, targetId };
    if (onBasicAttack) onBasicAttack(targetId);
    else if (tech.skills[0]) onSkill(tech.skills[0], targetId);
  };
  const triggerDefend = () => {
    actionHintRef.current = { kind: 'defend', skill: DEFEND_SKILL };
    onDefend?.();
  };
  const triggerCounter = () => {
    actionHintRef.current = { kind: 'counter', skill: COUNTER_SKILL };
    onCounter?.();
  };
  const triggerCleanse = () => {
    actionHintRef.current = { kind: 'cleanse', skill: CLEANSE_SKILL };
    onCleanse?.();
  };
  const triggerUseItem = (itemId: string) => {
    actionHintRef.current = { kind: 'item', itemId };
    onUseItem(itemId);
  };
  const triggerCompanionAction = (action: CompanionAction, beastSkill?: BeastSkillDef) => {
    actionHintRef.current = {
      kind: 'companion',
      companionAction: action,
      beastSkill,
      beastUid: action.beastUid,
      targetId: 'enemy',
    };
    onCompanionAction?.(action);
  };
  const triggerComboAttack = (beastUid: string) => {
    actionHintRef.current = { kind: 'combo', beastUid, targetId: 'enemy' };
    onComboAttack?.(beastUid);
  };

  const enemyPct = Math.max(0, Math.min(100, (combat.enemyHp / Math.max(1, combat.enemyMaxHp)) * 100));
  const playerPct = Math.max(0, Math.min(100, (player.stats.hp / Math.max(1, eff.maxHp)) * 100));
  const playerMpPct = Math.max(0, Math.min(100, (player.stats.mp / Math.max(1, eff.maxMp)) * 100));
  const realmDiff = combat.enemyRealmIndex - player.realmIndex;

  const playerHasShield = combat.playerStatuses.some((s) => s.id === 'shield');
  const enemyHasShield = combat.enemyStatuses.some((s) => s.id === 'shield');
  const latestLog = combat.logs[combat.logs.length - 1];
  const playerElColor = getElementColor(tech.element);

  const enemyArchetype = resolveCreatureArchetypeId(
    `${combat.enemyId ?? ''} ${combat.enemyName}`,
    Boolean(combat.isTribulation)
  );
  const playerIdlePose = getDefaultIdlePose('cultivator');
  const enemyIdlePose = getDefaultIdlePose(enemyArchetype);

  const playerAnimPose = resolveActorPoseForPhase(
    'player',
    'player',
    playerIdlePose,
    activeBeat,
    phase,
    combat.finished,
    combat.result,
    player.stats.hp <= 0
  );
  const playerClip = resolveActorClipForPhase(
    'player',
    'player',
    activeBeat,
    phase,
    combat.finished,
    combat.result,
    player.stats.hp <= 0
  );
  const enemyAnimPose = resolveActorPoseForPhase(
    'enemy',
    'enemy',
    enemyIdlePose,
    activeBeat,
    phase,
    combat.finished,
    combat.result,
    combat.enemyHp <= 0
  );
  const enemyClip = resolveActorClipForPhase(
    'enemy',
    'enemy',
    activeBeat,
    phase,
    combat.finished,
    combat.result,
    combat.enemyHp <= 0
  );

  const showImpactPhase = Boolean(activeBeat && (phase === 'impact' || phase === 'reaction'));
  const beatElement: ElementType = activeBeat?.vfxProfile.element ?? tech.element;
  const isEnemyBossOrTrib = Boolean(combat.isBossFight || combat.isTribulation);
  const minimalMode = speedMode === 'minimal' || reducedMotion;
  const camera = resolveCameraDirective(activeBeat, phase, speedMode === 'minimal', reducedMotion);

  const renderCalloutsForTarget = (targetId: string, compact = false, belowCard = false) => {
    if (!activeBeat || (phase !== 'impact' && phase !== 'reaction')) return null;
    const items = activeBeat.floatingCallouts.filter((c) => c.targetId === targetId);
    if (items.length === 0) return null;
    const colorFor = (kind: FloatingDamageCallout['kind']) => {
      if (kind === 'crit') return 'text-[#ffe88a]';
      if (kind === 'heal') return 'text-[#7ee3c7]';
      if (kind === 'shield') return 'text-[#9ed0fa]';
      if (kind === 'counter') return 'text-[#f2d99b]';
      if (kind === 'dodge') return 'text-[#d8ceb8]';
      if (kind === 'immune') return 'text-[#e2c2ff]';
      return targetId === 'player' ? 'text-[#ff7878]' : 'text-[#f7ead0]';
    };
    return items.map((c) => (
      <div
        key={c.id}
        style={{
          marginLeft: `${c.offsetX}px`,
          marginTop: belowCard ? `${Math.abs(c.offsetY) + 4}px` : `${c.offsetY}px`,
        }}
        className={`pointer-events-none absolute ${belowCard ? 'top-full' : '-top-5'} left-1/2 z-30 -translate-x-1/2 text-center font-mono font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] animate-float-up whitespace-nowrap ${
          compact
            ? 'text-xs sm:text-sm'
            : c.kind === 'crit' || c.isCombo
              ? 'text-xl sm:text-3xl'
              : 'text-base sm:text-2xl'
        } ${colorFor(c.kind)}`}
      >
        <div>{c.text}</div>
        {c.subText && (
          <div className="text-[9px] font-sans font-semibold tracking-wide text-[#e8dcc4] opacity-90 sm:text-[10px]">
            {c.subText}
          </div>
        )}
      </div>
    ));
  };

  const arenaBackdropId = resolveArenaBackdropId({
    enemyId: combat.enemyId,
    enemyName: combat.enemyName,
    enemyElement: combat.enemyElement,
    isTribulation: combat.isTribulation,
    isBossFight: combat.isBossFight,
  });
  const arenaBackdrop = ARENA_BACKDROP_REGISTRY[arenaBackdropId];
  const arenaBgSrc = arenaBackdrop.assetUrl;

  const getActorLabel = (id: string) => {
    if (id === 'player') return player.name;
    if (id === 'enemy') return combat.enemyName;
    const enemyUnit = enemyUnits.find((u) => u.uid === id);
    if (enemyUnit) return enemyUnit.name;
    return allCompanions.find((c) => c.uid === id)?.name ?? 'Linh thú';
  };

  const renderStatusChip = (s: StatusEffect, isEnemySide: boolean) => {
    const meta = STATUS_META_MAP[s.id];
    const stacks = s.stacks ?? 1;
    const colorClass = s.isBuff
      ? isEnemySide
        ? 'border-[#e8c474]/40 bg-[#3a2d15]/50 text-[#f2d99b]'
        : 'border-[#2da687]/40 bg-[#144d3e]/40 text-[#7ee3c7]'
      : isEnemySide
        ? 'border-[#4fd1b0]/40 bg-[#144d3e]/30 text-[#7ee3c7]'
        : 'border-[#df6464]/45 bg-[#3b1515]/50 text-[#f1a0a0]';
    const tip = `${meta?.label ?? s.name} (${s.turns} lượt${stacks > 1 ? `, ${stacks} tầng` : ''}): ${meta?.desc ?? ''}`;
    return (
      <span
        key={`${s.id}-${s.source ?? ''}`}
        title={tip}
        className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 text-[9px] leading-none font-tabular sm:text-[10px] ${colorClass}`}
      >
        <span>{meta?.label ?? s.name}</span>
        {stacks > 1 && <span className="font-bold">x{stacks}</span>}
        <span className="opacity-80">({s.turns})</span>
      </span>
    );
  };

  const relationBadgeText =
    elemMatchup.relation === 'mien_nhiem'
      ? 'Miễn nhiễm'
      : elemMatchup.relation === 'khac'
        ? `Khắc chế +${Math.round((elemMatchup.mult - 1) * 100)}%`
        : elemMatchup.relation === 'bi_khac'
          ? `Bị khắc ${Math.round((elemMatchup.mult - 1) * 100)}%`
          : elemMatchup.relation === 'sinh'
            ? `Tương sinh +${Math.round((elemMatchup.mult - 1) * 100)}%`
            : null;
  const relationBadgeColor =
    elemMatchup.relation === 'khac' || elemMatchup.relation === 'sinh'
      ? 'border-[#4fd1b0]/50 bg-[#144d3e]/40 text-[#7ee3c7]'
      : elemMatchup.relation === 'bi_khac' || elemMatchup.relation === 'mien_nhiem'
        ? 'border-[#df6464]/50 bg-[#3b1515]/45 text-[#f1a0a0]'
        : '';

  const toggleDrawer = (next: 'skills' | 'items' | 'beasts' | 'log' | 'stats') =>
    setDrawer((cur) => (cur === next ? 'none' : next));

  const readyComboBeast = liveCompanions.find((c) => {
    const combo = findComboForBeast(c.element, tech.element);
    return (
      combo &&
      comboCd <= 0 &&
      player.stats.mp >= combo.playerMpCost &&
      c.mp >= combo.beastMpCost &&
      !combat.playerStatuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0) &&
      !c.statuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0)
    );
  });

  const companionActiveSkills = activeCompanion
    ? activeCompanion.skillIds
        .map((id) => getBeastSkillById(id, activeCompanion.customSkills))
        .filter((sk): sk is BeastSkillDef => Boolean(sk) && !sk!.isPassive)
    : [];

  const basicLock = getSkillLockReason(player, combat, BASIC_ATTACK_SKILL, BASIC_ATTACK_SKILL.mpCost);
  const defendLock = getSkillLockReason(player, combat, DEFEND_SKILL, DEFEND_SKILL.mpCost);
  const hasUsablePlayerSkill = tech.skills.some(
    (sk) => canCastTechnique(player, combat, sk, getSkillMpCost(player, sk), tech).ok
  );
  const hasUsableCompSkill = companionActiveSkills.some(
    (sk) =>
      activeCompanion &&
      activeCompanion.realmIndex >= sk.minRealm &&
      (activeCompanion.cooldowns[sk.id] ?? 0) <= 0 &&
      activeCompanion.mp >= sk.mpCost
  );

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#090c11]"
      style={{ background: arenaBackdrop.fallbackGradient }}
    >
      {/* Full-bleed Arena Backdrop spanning 100% of viewport */}
      <img
        src={arenaBgSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom opacity-95"
      />
      {/* Balanced top/bottom readability scrims leaving middle battle stage bright & vivid */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07090d]/85 via-transparent to-[#07090d]/92"
        aria-hidden="true"
      />

      {/* ==================== TOP SLIM HUD (HP/MP + TURN + CONTROLS) ==================== */}
      <header className="relative z-20 shrink-0 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:px-6 sm:pt-3">
        {/* Top Utility Strip */}
        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="flex min-w-0 items-center gap-1.5 font-tabular text-[#d4a853]">
            <span className="font-display font-bold tracking-wide text-[#f4ecdd]">
              {combat.isTribulation ? 'Thiên Kiếp' : combat.isSpar ? 'Tỷ Thí' : 'Chiến Đấu'}
            </span>
            <span className="text-[#9d8e76]">· L{combat.turn}</span>
            {!combat.finished && (
              <span
                className={`truncate font-semibold ${
                  isPlayerTurnNow
                    ? 'text-[#4fd1b0]'
                    : activeCompanion
                      ? 'text-[#60b5f5]'
                      : 'text-[#e8c474]'
                }`}
              >
                {isPlayerTurnNow
                  ? autoBattleOn
                    ? '· Tự đánh'
                    : '· Lượt bạn'
                  : activeCompanion
                    ? `· ${activeCompanion.name}`
                    : '· Lượt địch'}
              </span>
            )}
            {combat.isBossFight && (combat.bossPhase ?? 1) >= 2 && (
              <span className="hidden rounded border border-[#e59a54]/60 bg-[#3d2010]/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#f2c078] sm:inline">
                GĐ {combat.bossPhase}
              </span>
            )}
            {tribMit && (
              <span className="hidden text-[10px] text-[#4fd1b0] sm:inline">
                Kháng {tribMit.totalResistPct}%
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {!combat.finished && (onToggleAutoBattle || onToggleCompanionMode) && (
              <button
                type="button"
                onClick={() => {
                  if (onToggleAutoBattle) onToggleAutoBattle(!autoBattleOn);
                  else onToggleCompanionMode?.(autoMode ? 'manual' : 'auto');
                }}
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  autoBattleOn || (!onToggleAutoBattle && autoMode)
                    ? 'border-[#4fd1b0] bg-[#144d3e]/75 text-[#7ee3c7]'
                    : 'border-[#574534]/80 bg-[#12100d]/80 text-[#c8ba9f] hover:border-[#d4a853]'
                }`}
              >
                <Bot className="h-3.5 w-3.5" />
                <span>{onToggleAutoBattle ? (autoBattleOn ? 'Auto Bật' : 'Auto Tắt') : autoMode ? 'AI Bật' : 'Thủ công'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCycleSpeed}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
                speedMode === 'normal'
                  ? 'border-[#574534]/80 bg-[#12100d]/80 text-[#c8ba9f] hover:border-[#d4a853]'
                  : speedMode === 'fast'
                    ? 'border-[#d4a853] bg-[#2a2115]/90 text-[#f2d99b]'
                    : 'border-[#60b5f5]/80 bg-[#142736]/85 text-[#9ed0fa]'
              }`}
              title="Tốc độ hoạt ảnh chiến đấu: Bình thường / Nhanh / Bỏ qua hoạt ảnh dài"
              aria-label="Đổi tốc độ hoạt ảnh chiến đấu"
            >
              <Gauge className="h-3.5 w-3.5" />
              <span>{speedMode === 'normal' ? '1x' : speedMode === 'fast' ? '2x' : 'Gọn'}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleDrawer('stats')}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors ${
                drawer === 'stats'
                  ? 'border-[#d4a853] bg-[#2a2115]/90 text-[#f2d99b]'
                  : 'border-[#574534]/80 bg-[#12100d]/80 text-[#c8ba9f] hover:border-[#d4a853]'
              }`}
              title="Xem chỉ số chiến đấu"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Chỉ số</span>
            </button>
            {onMinimize && (
              <button
                type="button"
                onClick={onMinimize}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#3a4a57]/80 bg-[#12171d]/80 text-[#c3cdd6] hover:border-[#d4a853] hover:text-[#f4ecdd]"
                title="Thu gọn cửa sổ chiến đấu"
                aria-label="Thu gọn cửa sổ chiến đấu"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Side-by-Side Combatant HP / MP Bars */}
        <div className="grid grid-cols-2 gap-3 text-[11px] font-tabular sm:gap-10 sm:text-xs">
          {/* Player Bar */}
          <div className="rounded-lg border border-[#2da687]/35 bg-[#0c0b09]/70 px-2.5 py-1.5 backdrop-blur-sm">
            <div className="mb-1 flex items-center justify-between gap-1">
              <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-[#f4ecdd]">
                <span className="truncate">{player.name}</span>
                <ElementPixelIcon element={tech.element} className="h-3 w-3 shrink-0" />
              </span>
              <span className="shrink-0 font-bold text-[#4fd1b0]">{player.stats.hp}/{eff.maxHp}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#1a1815]">
              <div className="h-full bg-gradient-to-r from-[#238a70] to-[#4fd1b0] transition-all duration-200" style={{ width: `${playerPct}%` }} />
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1a1815]">
                <div className="h-full bg-gradient-to-r from-[#a87f31] to-[#f2d99b] transition-all duration-200" style={{ width: `${playerMpPct}%` }} />
              </div>
              <span className="shrink-0 text-[10px] text-[#e8c474]">MP {player.stats.mp}</span>
            </div>
            {(combat.playerDefending || combat.playerCounterStance || combat.playerStatuses.length > 0) && (
              <div className="mt-1 flex flex-wrap gap-1">
                {combat.playerDefending && (
                  <span className="rounded border border-[#60b5f5]/50 bg-[#142736]/75 px-1.5 py-0.5 text-[9px] text-[#60b5f5]">
                    Đỡ đòn
                  </span>
                )}
                {combat.playerCounterStance && (
                  <span className="rounded border border-[#d4a853]/55 bg-[#2a2115]/80 px-1.5 py-0.5 text-[9px] text-[#f2d99b]">
                    Phản kích
                  </span>
                )}
                {combat.playerStatuses.map((s) => renderStatusChip(s, false))}
              </div>
            )}
          </div>

          {/* Enemy Bar */}
          <div className="rounded-lg border border-[#c04848]/35 bg-[#0c0b09]/70 px-2.5 py-1.5 text-right backdrop-blur-sm">
            <div className="mb-1 flex items-center justify-between gap-1">
              <span className="shrink-0 font-bold text-[#ff7878]">{combat.enemyHp}/{combat.enemyMaxHp}</span>
              <span className="inline-flex min-w-0 items-center justify-end gap-1 font-semibold text-[#f4ecdd]">
                <ElementPixelIcon element={inspectedEnemyElements[0] ?? 'Vô'} className="h-3 w-3 shrink-0" />
                <span className="truncate">{combat.enemyName}</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#1a1815]">
              <div className="ml-auto h-full bg-gradient-to-l from-[#9c2b2b] to-[#f06464] transition-all duration-200" style={{ width: `${enemyPct}%` }} />
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-end gap-1 text-[10px] text-[#c8ba9f]">
              <span>{getFullRealmName(combat.enemyRealmIndex, combat.enemyStage).split(' · ')[0]}</span>
              {realmDiff >= 1 && <span className="text-[#e59a54]">+{realmDiff} CG</span>}
              {!combat.finished && <span className="hidden text-[#e8c474] sm:inline">· {combat.enemyIntent}</span>}
              {relationBadgeText && (
                <span className={`rounded border px-1 py-0 text-[9px] font-semibold ${relationBadgeColor}`}>
                  {relationBadgeText}
                </span>
              )}
            </div>
            {(combat.enemyCounterStance || combat.enemyStatuses.length > 0) && (
              <div className="mt-1 flex flex-wrap justify-end gap-1">
                {combat.enemyCounterStance && (
                  <span className="rounded border border-[#e59a54]/55 bg-[#3a2010]/75 px-1.5 py-0.5 text-[9px] text-[#f2c078]">
                    Phản kích
                  </span>
                )}
                {combat.enemyStatuses.map((s) => renderStatusChip(s, true))}
              </div>
            )}
          </div>
        </div>

        {/* Turn Order Pills (compact, only when >2 actors) */}
        {!combat.finished && (combat.turnOrder?.length ?? 0) > 2 && (
          <div className="mt-1.5 flex items-center gap-1 overflow-x-auto text-[10px]">
            {combat.turnOrder!.map((actorId) => {
              const isCur = actorId === activeActor;
              const isEnemy = actorId === 'enemy' || isSummonedEnemyUid(actorId);
              const isComp = actorId !== 'player' && !isEnemy;
              return (
                <span
                  key={actorId}
                  className={`shrink-0 rounded px-1.5 py-0.5 font-medium whitespace-nowrap ${
                    isCur
                      ? isEnemy
                        ? 'bg-[#8c2d2d] text-[#fff]'
                        : isComp
                          ? 'bg-[#1e5c8a] text-[#fff]'
                          : 'bg-[#2da687] text-[#090c11]'
                      : 'bg-[#0c0b09]/65 text-[#b3a58c]'
                  }`}
                >
                  {getActorLabel(actorId)}
                </span>
              );
            })}
          </div>
        )}
      </header>

      {/* ==================== FULL-HEIGHT 8-LAYER 2D SIDE-VIEW BATTLE STAGE ==================== */}
      <main
        data-stage-view="side-view-2d"
        className={`relative z-10 flex min-h-0 flex-1 flex-col justify-end overflow-hidden ${
          shakeTier >= 2 && !minimalMode
            ? 'animate-arena-shake-heavy'
            : shakeTier === 1 && !minimalMode
              ? 'animate-arena-shake'
              : ''
        }`}
        style={
          activeBeat
            ? ({
                '--vfx-charge-ms': `${Math.max(45, activeBeat.timings.charge)}ms`,
                '--vfx-attack-ms': `${Math.max(60, activeBeat.timings.attack)}ms`,
                '--vfx-impact-ms': `${Math.max(90, activeBeat.timings.impact + activeBeat.timings.reaction)}ms`,
              } as React.CSSProperties)
            : undefined
        }
        onClick={() => {
          if (drawer !== 'none') setDrawer('none');
        }}
      >
        {/* LAYER 8 (HUD overlay inside stage): Multi-Enemy Target Selector Floating Top-Right */}
        {enemyUnits.length > 1 && (
          <div className="absolute right-2 top-2 z-30 flex max-w-[68%] flex-wrap justify-end gap-1.5 sm:right-6 sm:max-w-[60%]">
            {enemyUnits.map((u) => {
              const isSel = selectedTargetUid === u.uid && !u.defeated;
              const hpPct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
              const addHitThisBeat = showImpactPhase && activeBeat?.targetIds.includes(u.uid) && !activeBeat.vfxProfile.isSupport;
              return (
                <button
                  key={u.uid}
                  type="button"
                  disabled={u.defeated || u.hp <= 0 || !onSelectEnemyTarget || combat.finished}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEnemyTarget?.(u.uid);
                  }}
                  className={`relative w-24 rounded-lg border px-2 py-1 text-left text-[10px] font-tabular backdrop-blur-sm transition-colors sm:w-28 ${
                    u.defeated || u.hp <= 0
                      ? 'cursor-not-allowed border-[#574534]/30 bg-[#0c0b09]/45 opacity-45'
                      : addHitThisBeat
                        ? 'animate-hit-flash border-[#ff7878] bg-[#361616]/90'
                        : isSel
                          ? 'border-[#d4a853] bg-[#2a1d14]/90'
                          : 'border-[#574534]/65 bg-[#0c0b09]/75 hover:border-[#c04848]'
                  }`}
                >
                  {u.uid !== 'enemy' && renderCalloutsForTarget(u.uid, true, true)}
                  <div className="truncate font-semibold text-[#ede4d3]">
                    {isSel ? '◎ ' : ''}
                    {u.name}
                  </div>
                  <div className="mt-0.5 h-1 overflow-hidden rounded bg-[#1f1914]">
                    <div className="h-full bg-[#c04848]" style={{ width: `${hpPct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* PRESENTATION CAMERA CONTAINER (Layers 2..7: Ambient, Ground, Actors, Projectiles, Particles, Cinematic) */}
        <div
          data-camera-focus={camera.focusSide}
          className="relative flex w-full flex-1 flex-col justify-end"
          style={{
            transform:
              camera.scale !== 1 || camera.translateX !== 0 || camera.translateY !== 0
                ? `translate3d(${camera.translateX}px, ${camera.translateY}px, 0) scale(${camera.scale})`
                : undefined,
            transition: minimalMode ? 'none' : 'transform 210ms cubic-bezier(0.16, 1, 0.3, 1)',
            transformOrigin: 'center 68%',
          }}
        >
          {/* LAYER 2 — Ambient Floating Spirit-Qi Motes across Arena */}
          {!combat.finished && !minimalMode && (
            <AmbientQiField
              playerElement={tech.element}
              enemyElement={combat.enemyElement}
              intensity={combat.isTribulation ? 'tribulation' : combat.isBossFight ? 'boss' : 'normal'}
            />
          )}

          {/* LAYER 3 — 2D Side-View Ground Horizon & Contact Plane */}
          <div
            data-stage-layer="ground-plane"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[8] h-[22%] border-t border-[#d4a853]/18"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,20,26,0.16) 0%, rgba(10,12,16,0.52) 55%, rgba(6,8,11,0.78) 100%)',
            }}
          />

          {/* LAYER 5 & 7 — Directional Pixel Projectiles, Elemental Formations & Cinematic Banner */}
          <SkillProjectionVfx
            beat={activeBeat}
            phase={phase}
            minimalMode={minimalMode}
          />

          {/* LAYER 6 — High-FPS Pooled HTML5 Canvas Particles, Ground Debris & Shockwaves */}
          <CombatParticleCanvas
            burst={canvasBurst}
            reducedMotion={reducedMotion}
            speedMode={speedMode}
          />

          {/* LAYER 7B — Controlled Camera Focus Vignette */}
          {camera.vignetteOpacity > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[19] transition-opacity duration-200"
              style={{
                opacity: camera.vignetteOpacity,
                background: 'radial-gradient(ellipse at center, transparent 48%, rgba(4,5,9,0.78) 100%)',
              }}
            />
          )}

          {/* LAYER 4 — Side-View Actors (Cultivator Left, Companions Formation Slot, Monster/Boss Right) */}
          <div
            data-stage-layer="actors"
            className="relative z-[15] flex w-full flex-1 items-end justify-between px-2 pb-4 sm:px-12 sm:pb-8 lg:px-24 lg:pb-12"
          >
            {/* Left Side: Player Cultivator + Deployed Companions */}
            <div className={`relative flex items-end ${liveCompanions.length >= 2 ? 'gap-0.5 sm:gap-4' : 'gap-1 sm:gap-4'}`}>
              <div className={`relative flex flex-col items-center ${getActorMotionClass(playerAnimPose, 'left')}`}>
                {!combat.finished &&
                  (playerAnimPose === 'charge' ||
                    playerAnimPose === 'cast' ||
                    playerAnimPose === 'slash' ||
                    playerAnimPose === 'dash' ||
                    playerAnimPose === 'block' ||
                    playerHasShield ||
                    combat.playerDefending ||
                    combat.playerCounterStance) && (
                    <FighterQiAura
                      element={activeBeat?.casterId === 'player' ? beatElement : tech.element}
                      variant={
                        playerAnimPose === 'charge' ||
                        playerAnimPose === 'cast' ||
                        playerAnimPose === 'slash' ||
                        playerAnimPose === 'dash'
                          ? 'charge'
                          : playerHasShield
                            ? 'shield'
                            : combat.playerCounterStance
                              ? 'counter'
                              : 'defend'
                      }
                    />
                  )}
                {showImpactPhase && activeBeat?.targetIds.includes('player') && !activeBeat.vfxProfile.isSupport && !activeBeat.isDodged && (
                  <ElementalImpactVfx
                    fxKey={activeBeat.beatId}
                    element={beatElement}
                    impactKind={activeBeat.vfxProfile.impactKind}
                    isCrit={activeBeat.isCrit}
                    isBlocked={activeBeat.isBlocked}
                    relation={activeBeat.floatingCallouts.find((f) => f.targetId === 'player')?.relation}
                  />
                )}
                {showImpactPhase && activeBeat?.targetIds.includes('player') && activeBeat.vfxProfile.isSupport && (
                  <SupportQiAuraVfx
                    fxKey={activeBeat.beatId}
                    element={beatElement}
                    label={activeBeat.actionName}
                  />
                )}
                {renderCalloutsForTarget('player')}
                <CultivatorRenderer
                  gender={player.gender}
                  element={tech.element}
                  hasShield={playerHasShield}
                  animPose={playerAnimPose}
                  clip={playerClip}
                  phase={phase}
                  speedMode={speedMode}
                  reducedMotion={reducedMotion}
                  isUltimate={Boolean(activeBeat?.casterId === 'player' && activeBeat.vfxProfile.isUltimate)}
                  pose={
                    combat.finished && combat.result === 'lose'
                      ? 'dead'
                      : playerAnimPose === 'charge' ||
                          playerAnimPose === 'attack' ||
                          playerAnimPose === 'slash' ||
                          playerAnimPose === 'dash' ||
                          playerAnimPose === 'cast'
                        ? 'skill'
                        : playerAnimPose === 'hit' || playerAnimPose === 'knockback'
                          ? 'hit'
                          : 'idle'
                  }
                  className={
                    liveCompanions.length >= 2
                      ? 'h-[34dvh] max-h-[340px] min-h-[130px] w-[24vw] max-w-[300px] min-w-[88px] sm:w-[30vw]'
                      : 'h-[36dvh] max-h-[340px] min-h-[140px] w-[30vw] max-w-[300px] min-w-[110px]'
                  }
                />
              </div>

              {/* Live Summoned Companion(s) in Dedicated Side-View Formation Slot */}
              {liveCompanions.slice(0, 2).map((comp, cIdx) => {
                const compIsActive = activeCompanion?.uid === comp.uid;
                const compArch = resolveCreatureArchetypeId(comp.beastId, false);
                const compIdlePose = getDefaultIdlePose(compArch);
                const compIsDefeated = comp.defeated || comp.hp <= 0;
                const compAnimPose = resolveActorPoseForPhase(
                  comp.uid,
                  'companion',
                  compIsActive ? 'charge' : compIdlePose,
                  activeBeat,
                  phase,
                  combat.finished,
                  combat.result,
                  compIsDefeated
                );
                const compClip = resolveActorClipForPhase(
                  comp.uid,
                  'companion',
                  activeBeat,
                  phase,
                  combat.finished,
                  combat.result,
                  compIsDefeated
                );
                const compIsHit = showImpactPhase && activeBeat?.targetIds.includes(comp.uid);
                const compHpPct = Math.max(0, Math.min(100, Math.round((comp.hp / Math.max(1, comp.maxHp)) * 100)));
                return (
                  <div
                    key={comp.uid}
                    className={`relative flex flex-col items-center ${getActorMotionClass(compAnimPose, 'left')} ${
                      compIsActive ? 'scale-105' : ''
                    }`}
                    style={{ marginBottom: cIdx === 1 ? '10px' : '0px' }}
                  >
                    {compIsHit && !activeBeat?.vfxProfile.isSupport && !activeBeat?.isDodged && (
                      <ElementalImpactVfx
                        fxKey={activeBeat!.beatId}
                        element={beatElement}
                        impactKind={activeBeat!.vfxProfile.impactKind}
                        isCrit={activeBeat?.isCrit}
                        isBlocked={activeBeat?.isBlocked}
                      />
                    )}
                    {compIsHit && activeBeat?.vfxProfile.isSupport && (
                      <SupportQiAuraVfx
                        fxKey={activeBeat!.beatId}
                        element={comp.element}
                        label={activeBeat?.actionName}
                      />
                    )}
                    {renderCalloutsForTarget(comp.uid, true)}
                    <CompanionRenderer
                      enemyId={comp.beastId}
                      name={comp.name}
                      element={comp.element}
                      facing="right"
                      animPose={compAnimPose}
                      clip={compClip}
                      phase={phase}
                      speedMode={speedMode}
                      reducedMotion={reducedMotion}
                      isUltimate={Boolean(activeBeat?.casterId === comp.uid && activeBeat.vfxProfile.isUltimate)}
                      pose={
                        compAnimPose === 'hit' || compAnimPose === 'knockback'
                          ? 'hit'
                          : compAnimPose === 'charge' ||
                              compAnimPose === 'slash' ||
                              compAnimPose === 'dash' ||
                              compAnimPose === 'cast' ||
                              compIsActive
                            ? 'skill'
                            : 'idle'
                      }
                      hasShield={comp.statuses.some((s) => s.id === 'shield')}
                      className={
                        liveCompanions.length >= 2
                          ? 'h-[19dvh] max-h-[200px] min-h-[74px] w-[16vw] max-w-[190px] min-w-[58px] sm:h-[22dvh] sm:w-[20vw]'
                          : 'h-[22dvh] max-h-[200px] min-h-[84px] w-[20vw] max-w-[190px] min-w-[74px]'
                      }
                    />
                    <div className="mt-0.5 flex w-14 items-center gap-1 rounded bg-[#0c0b09]/80 px-1 py-0.5 text-[9px] font-tabular text-[#c8ba9f] sm:w-20">
                      <div className="h-1 flex-1 overflow-hidden rounded bg-[#1f1914]">
                        <div className="h-full bg-[#4fd1b0]" style={{ width: `${compHpPct}%` }} />
                      </div>
                      <span>{compHpPct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Side: Enemy / Boss / Tribulation */}
            <div className={`relative flex flex-col items-center ${getActorMotionClass(enemyAnimPose, 'right')}`}>
              {!combat.finished &&
                (enemyAnimPose === 'charge' ||
                  enemyAnimPose === 'cast' ||
                  enemyAnimPose === 'slash' ||
                  enemyAnimPose === 'dash' ||
                  enemyAnimPose === 'block' ||
                  enemyHasShield ||
                  combat.enemyCounterStance) && (
                  <FighterQiAura
                    element={activeBeat?.casterSide === 'enemy' ? beatElement : combat.enemyElement}
                    variant={
                      enemyAnimPose === 'charge' ||
                      enemyAnimPose === 'cast' ||
                      enemyAnimPose === 'slash' ||
                      enemyAnimPose === 'dash'
                        ? 'charge'
                        : enemyHasShield
                          ? 'shield'
                          : 'counter'
                    }
                  />
                )}
              {showImpactPhase && activeBeat?.targetIds.includes('enemy') && (
                <>
                  {!activeBeat.vfxProfile.isSupport && !activeBeat.isDodged ? (
                    <ElementalImpactVfx
                      fxKey={activeBeat.beatId}
                      element={beatElement}
                      impactKind={activeBeat.vfxProfile.impactKind}
                      isCrit={activeBeat.isCrit}
                      isCombo={activeBeat.vfxProfile.isCombo}
                      isBlocked={activeBeat.isBlocked}
                      relation={activeBeat.floatingCallouts.find((f) => f.targetId === 'enemy')?.relation}
                    />
                  ) : activeBeat.vfxProfile.isSupport ? (
                    <SupportQiAuraVfx
                      fxKey={activeBeat.beatId}
                      element={beatElement}
                      label={activeBeat.actionName}
                    />
                  ) : null}
                </>
              )}
              {renderCalloutsForTarget('enemy')}
              {isEnemyBossOrTrib ? (
                <BossRenderer
                  enemyId={combat.enemyId || combat.npcId}
                  name={combat.enemyName}
                  element={combat.enemyElement}
                  isTribulation={combat.isTribulation}
                  isHuman={Boolean(combat.npcId || combat.isSpar)}
                  hasShield={enemyHasShield}
                  facing="left"
                  animPose={enemyAnimPose}
                  clip={enemyClip}
                  phase={phase}
                  speedMode={speedMode}
                  reducedMotion={reducedMotion}
                  isUltimate={Boolean(activeBeat?.casterSide === 'enemy' && activeBeat.vfxProfile.isUltimate)}
                  pose={
                    combat.enemyHp <= 0 || (combat.finished && combat.result === 'win')
                      ? 'dead'
                      : enemyAnimPose === 'charge' ||
                          enemyAnimPose === 'attack' ||
                          enemyAnimPose === 'slash' ||
                          enemyAnimPose === 'dash' ||
                          enemyAnimPose === 'cast'
                        ? 'skill'
                        : enemyAnimPose === 'hit' || enemyAnimPose === 'knockback'
                          ? 'hit'
                          : 'idle'
                  }
                  className="h-[40dvh] max-h-[385px] min-h-[156px] w-[38vw] max-w-[360px] min-w-[136px]"
                />
              ) : (
                <MonsterRenderer
                  enemyId={combat.enemyId || combat.npcId}
                  name={combat.enemyName}
                  element={combat.enemyElement}
                  isHuman={Boolean(combat.npcId || combat.isSpar)}
                  hasShield={enemyHasShield}
                  facing="left"
                  animPose={enemyAnimPose}
                  clip={enemyClip}
                  phase={phase}
                  speedMode={speedMode}
                  reducedMotion={reducedMotion}
                  isUltimate={Boolean(activeBeat?.casterSide === 'enemy' && activeBeat.vfxProfile.isUltimate)}
                  pose={
                    combat.enemyHp <= 0 || (combat.finished && combat.result === 'win')
                      ? 'dead'
                      : enemyAnimPose === 'charge' ||
                          enemyAnimPose === 'attack' ||
                          enemyAnimPose === 'slash' ||
                          enemyAnimPose === 'dash' ||
                          enemyAnimPose === 'cast'
                        ? 'skill'
                        : enemyAnimPose === 'hit' || enemyAnimPose === 'knockback'
                          ? 'hit'
                          : 'idle'
                  }
                  className="h-[38dvh] max-h-[360px] min-h-[148px] w-[36vw] max-w-[340px] min-w-[128px]"
                />
              )}
            </div>
          </div>
        </div>

        {/* Floating Latest Action Ticker */}
        {latestLog && (
          <div className="relative z-20 mx-auto mb-2 max-w-xl px-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleDrawer('log');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#574534]/50 bg-[#0c0b09]/75 px-3.5 py-1 text-[11px] text-[#ded3be] backdrop-blur-sm hover:border-[#d4a853]"
            >
              <span className="truncate">
                <span className="mr-1.5 font-mono text-[#d4a853]">L{latestLog.turn}</span>
                {latestLog.text}
              </span>
            </button>
          </div>
        )}
      </main>

      {/* ==================== UPWARD POPUP DRAWERS (Skills / Items / Beasts / Log / Stats) ==================== */}
      {drawer !== 'none' && (
        <div
          className="relative z-30 mx-2 mb-1 max-h-[42dvh] overflow-y-auto rounded-xl border border-[#574534]/75 bg-[#12100d]/95 p-3 shadow-2xl backdrop-blur-md sm:mx-auto sm:w-full sm:max-w-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#574534]/35 pb-1.5 text-xs font-semibold text-[#f2d99b]">
            <span>
              {drawer === 'skills'
                ? activeCompanion
                  ? `Kỹ năng linh thú: ${activeCompanion.name}`
                  : `Kỹ năng công pháp: ${tech.name}`
                : drawer === 'items'
                  ? `Đan dược & Phù lục (${usableItems.length})`
                  : drawer === 'beasts'
                    ? `Linh thú (${liveCompanions.length}/${combat.maxSummons ?? 1})`
                    : drawer === 'stats'
                      ? 'So sánh chỉ số chiến đấu'
                      : 'Nhật ký trận đấu'}
            </span>
            <button
              type="button"
              onClick={() => setDrawer('none')}
              className="text-[11px] font-normal text-[#9d8e76] hover:text-[#f4ecdd]"
            >
              Đóng
            </button>
          </div>

          {drawer === 'skills' && activeCompanion && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {companionActiveSkills.map((sk) => {
                const cd = activeCompanion.cooldowns[sk.id] ?? 0;
                const realmLocked = activeCompanion.realmIndex < sk.minRealm;
                const noMp = activeCompanion.mp < sk.mpCost;
                const disabled = realmLocked || cd > 0 || noMp;
                const lockReason = realmLocked ? `Cần CG ${sk.minRealm}` : cd > 0 ? `Hồi ${cd}L` : noMp ? 'Thiếu MP' : '';
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      triggerCompanionAction(
                        {
                          kind: 'skill',
                          beastUid: activeCompanion.uid,
                          skillId: sk.id,
                          target: sk.target,
                        },
                        sk,
                      );
                      setDrawer('none');
                    }}
                    className={`rounded-lg border p-2.5 text-left text-xs ${
                      disabled
                        ? 'cursor-not-allowed border-[#574534]/30 bg-[#0c0b09]/50 opacity-50'
                        : sk.isCustom
                          ? 'border-[#d4a853]/70 bg-[#241c11] hover:border-[#f2d99b]'
                          : 'border-[#60b5f5]/55 bg-[#14202b] hover:border-[#60b5f5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[#f4ecdd]">{sk.name}</span>
                      <span className="shrink-0 text-[10px] font-tabular text-[#60b5f5]">{sk.mpCost} MP</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#9d8e76]">
                      {sk.powerMult > 0 ? `Uy lực x${sk.powerMult}` : 'Hỗ trợ'}
                      {sk.isCustom ? ' · Tự tạo' : ''}
                      {lockReason ? <span className="ml-1 text-[#e59a54]">({lockReason})</span> : null}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  triggerCompanionAction({ kind: 'guard_owner', beastUid: activeCompanion.uid });
                  setDrawer('none');
                }}
                className="rounded-lg border border-[#2da687]/55 bg-[#144d3e]/35 p-2.5 text-left text-xs text-[#7ee3c7] hover:border-[#4fd1b0]"
              >
                <div className="font-semibold">Hộ vệ chủ nhân</div>
                <div className="mt-0.5 text-[10px] opacity-80">Che chắn sát thương cho bạn</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerCompanionAction({ kind: 'wait', beastUid: activeCompanion.uid });
                  setDrawer('none');
                }}
                className="rounded-lg border border-[#574534]/70 bg-[#181511] p-2.5 text-left text-xs text-[#c8ba9f] hover:border-[#d4a853]"
              >
                <div className="font-semibold">Điều tức</div>
                <div className="mt-0.5 text-[10px] opacity-80">Bỏ lượt để hồi +12 MP</div>
              </button>
            </div>
          )}

          {drawer === 'skills' && !activeCompanion && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {tech.skills.map((sk) => {
                  const baseMpCost = getSkillMpCost(player, sk);
                  const castCheck = canCastTechnique(player, combat, sk, baseMpCost, tech);
                  const disabled = actionsDisabled || !castCheck.ok;
                  const skElems = getSkillElements(sk, tech.element);
                  const skColor = skElems.length > 0 ? getElementColor(skElems[0]) : '#c8ba9f';
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        triggerSkill(sk, selectedTargetUid);
                        setDrawer('none');
                      }}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        disabled
                          ? 'cursor-not-allowed border-[#574534]/30 bg-[#0c0b09]/50 opacity-50'
                          : castCheck.isOverdrive
                            ? 'border-[#e59a54]/70 bg-[#2a1a10] hover:border-[#f2c48d]'
                            : 'border-[#a87f31]/55 bg-[#1f1914] hover:border-[#d4a853] hover:bg-[#29211a]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate text-xs font-semibold text-[#f4ecdd] sm:text-sm">{sk.name}</span>
                        {skElems.length > 0 && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px]" style={{ color: skColor }}>
                            <ElementPixelIcon element={skElems[0]} className="h-3 w-3" />
                            <span>{skElems[0]}</span>
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] font-tabular text-[#d4a853]">
                        {castCheck.effectiveMpCost > 0 ? `${castCheck.effectiveMpCost} MP` : '0 MP'}
                        {castCheck.isOverdrive && (
                          <span className="ml-1 rounded bg-[#e59a54]/20 px-1 py-0.5 text-[#f2c48d]">Quá tải ×3 MP</span>
                        )}
                        {sk.powerMult > 0 ? ` · x${sk.powerMult}` : ''}
                        {sk.targetScope === 'all_enemies' ? ' · AOE' : ''}
                        {castCheck.lockReason ? <span className="ml-1 text-[#e59a54]">({castCheck.lockReason})</span> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
              {(onCounter || onCleanse) && (
                <div className="flex flex-wrap gap-2 border-t border-[#574534]/30 pt-2">
                  {onCounter && (
                    <button
                      type="button"
                      disabled={actionsDisabled || Boolean(getSkillLockReason(player, combat, COUNTER_SKILL, COUNTER_SKILL.mpCost))}
                      onClick={() => {
                        triggerCounter();
                        setDrawer('none');
                      }}
                      className="rounded-lg border border-[#d4a853]/50 bg-[#1f1914] px-3 py-1.5 text-xs text-[#f2d99b] disabled:opacity-45"
                    >
                      Phản kích ({COUNTER_SKILL.mpCost} MP)
                    </button>
                  )}
                  {onCleanse && (
                    <button
                      type="button"
                      disabled={actionsDisabled || Boolean(getSkillLockReason(player, combat, CLEANSE_SKILL, CLEANSE_SKILL.mpCost))}
                      onClick={() => {
                        triggerCleanse();
                        setDrawer('none');
                      }}
                      className="rounded-lg border border-[#4fd1b0]/50 bg-[#144d3e]/35 px-3 py-1.5 text-xs text-[#7ee3c7] disabled:opacity-45"
                    >
                      Thanh tẩy ({CLEANSE_SKILL.mpCost} MP)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {drawer === 'items' && (
            usableItems.length === 0 ? (
              <div className="py-3 text-center text-xs text-[#9d8e76]">Không có đan dược hoặc phù lục dùng trong chiến đấu.</div>
            ) : (
              <div className="space-y-2">
                {pendingCombatPill && (
                  <div className="rounded-lg border border-[#e59a54]/65 bg-[#2a190d] p-2.5 text-[11px] space-y-2">
                    <div className="font-semibold text-[#f2c48d]">
                      Xác nhận dùng {pendingCombatPill.name} vượt +1 cảnh giới?
                    </div>
                    <div className="text-[#e6d5bc]">{pendingCombatPill.warning}</div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingCombatPill(null)}
                        className="rounded border border-[#574534] px-2.5 py-1 text-[#c8ba9f]"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerUseItem(pendingCombatPill.itemId);
                          setPendingCombatPill(null);
                          setDrawer('none');
                        }}
                        className="rounded bg-[#c04848] px-2.5 py-1 font-semibold text-[#f4ecdd]"
                      >
                        Vẫn dùng
                      </button>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {usableItems.map((it) => {
                    const def = ITEM_MAP[it.itemId];
                    const usage = validateCombatItemUsage(player, combat, def);
                    const badge = getItemGradeQualityBadge(def);
                    const itemDisabled = actionsDisabled || !usage.ok;
                    return (
                      <div
                        key={it.itemId}
                        className={`flex items-start gap-1 rounded-lg border p-2 ${
                          itemDisabled
                            ? 'border-[#574534]/35 bg-[#110f0d] opacity-55'
                            : usage.isOverRealm
                              ? 'border-[#e59a54]/60 bg-[#251910] hover:border-[#f2c48d]'
                              : 'border-[#2da687]/45 bg-[#1f1914] hover:border-[#4fd1b0]'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={itemDisabled}
                          onClick={() => {
                            if (usage.kind === 'pill' && usage.isOverRealm) {
                              const plan = evaluatePillConsumptionPlan(player, def, { inCombat: true });
                              if (plan.ok && plan.backlash.severity !== 'none') {
                                setPendingCombatPill({
                                  itemId: it.itemId,
                                  name: def.name,
                                  warning: `${plan.backlash.summary}${plan.toxinGain > 0 ? ` (+${plan.toxinGain} đan độc)` : ''}`,
                                });
                                return;
                              }
                            }
                            triggerUseItem(it.itemId);
                            setDrawer('none');
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-semibold text-[#f4ecdd]">{def.name}</span>
                            <span className="text-[11px] font-tabular text-[#4fd1b0]">x{it.qty}</span>
                          </div>
                          <div className="mt-0.5 truncate text-[10px] text-[#9d8e76]">
                            {badge}
                            {usage.mpCost > 0 ? ` · -${usage.mpCost} MP` : ''}
                            {usage.isOverRealm ? ' · Vượt +1' : ''}
                          </div>
                          {!usage.ok && usage.reason && (
                            <div className="mt-0.5 truncate text-[10px] text-[#e59a54]">{usage.reason}</div>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectItemId(it.itemId)}
                          title={`Chi tiết ${def.name}`}
                          className="shrink-0 rounded p-0.5 text-[#9d8e76] hover:text-[#f2d99b]"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          )}

          {drawer === 'beasts' && (
            <div className="space-y-2">
              {player.beasts.map((b) => {
                const def = BEAST_MAP[b.beastId];
                const deployed = liveCompanions.find((u) => u.uid === b.uid);
                const status = getBeastLifecycleStatus(b, combat);
                const summonCheck = canSummonBeast(b, combat);
                const mpCost = getSummonMpCost(b);
                const combo = deployed ? findComboForBeast(deployed.element, tech.element) : null;
                const canCombo =
                  Boolean(deployed) &&
                  combo !== null &&
                  comboCd <= 0 &&
                  player.stats.mp >= combo.playerMpCost &&
                  deployed!.mp >= combo.beastMpCost &&
                  !combat.playerStatuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0) &&
                  !deployed!.statuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0);
                return (
                  <div
                    key={b.uid}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#f4ecdd]">{b.nickname || def?.name}</span>
                      <span className="ml-2 text-[10px] text-[#9d8e76]">{LIFECYCLE_LABEL[status] ?? status}</span>
                      {!deployed && !summonCheck.ok && (
                        <div className="text-[10px] text-[#e59a54]">{summonCheck.reason}</div>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      {deployed ? (
                        <>
                          {onComboAttack && combo && (
                            <button
                              type="button"
                              disabled={actionsDisabled || !canCombo}
                              onClick={() => {
                                triggerComboAttack(b.uid);
                                setDrawer('none');
                              }}
                              className="inline-flex h-7 items-center gap-1 rounded bg-[#d4a853] px-2 text-[11px] font-semibold text-[#0c0b09] disabled:opacity-45"
                            >
                              <Zap className="h-3 w-3" />
                              <span>{comboCd > 0 ? `${comboCd}L` : combo.name}</span>
                            </button>
                          )}
                          {onRecallCompanion && (
                            <button
                              type="button"
                              disabled={actionsDisabled || combat.pendingEnemyTarget === b.uid}
                              onClick={() => {
                                onRecallCompanion(b.uid);
                                setDrawer('none');
                              }}
                              className="h-7 rounded border border-[#752727] px-2 text-[11px] text-[#df6464] disabled:opacity-45"
                            >
                              Thu hồi
                            </button>
                          )}
                        </>
                      ) : (
                        onSummonCompanion && (
                          <button
                            type="button"
                            disabled={actionsDisabled || !summonCheck.ok || player.stats.mp < mpCost}
                            onClick={() => {
                              onSummonCompanion(b.uid);
                              setDrawer('none');
                            }}
                            className="h-7 rounded bg-[#2da687] px-2.5 text-[11px] font-semibold text-[#0c0b09] disabled:opacity-45"
                          >
                            Triệu hồi ({mpCost})
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {drawer === 'stats' && (
            <div className="grid grid-cols-1 gap-2.5 text-[11px] font-tabular sm:grid-cols-2">
              <div className="rounded-lg border border-[#2da687]/35 bg-[#0c0b09]/70 p-2">
                <div className="mb-1 flex justify-between font-semibold text-[#4fd1b0]">
                  <span>{player.name}</span>
                  <span style={{ color: playerElColor }}>{tech.element}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-[10px] text-[#c8ba9f]">
                  <span>V.Công {derived.physAtk}</span>
                  <span>P.Công {derived.magAtk}</span>
                  <span>Tốc {derived.spd}</span>
                  <span>V.Thủ {derived.physDef}</span>
                  <span>P.Thủ {derived.magDef}</span>
                  <span>Bạo {derived.critPct}%</span>
                  <span>Né {derived.evaPct}%</span>
                  <span>Xuyên {derived.armorPenPct}%</span>
                  <span>Kháng {derived.elementResPct}%</span>
                </div>
              </div>
              <div className="rounded-lg border border-[#c04848]/35 bg-[#0c0b09]/70 p-2">
                <div className="mb-1 flex justify-between font-semibold text-[#ff7878]">
                  <span className="truncate">{selectedTarget?.name ?? combat.enemyName}</span>
                  <span>{inspectedEnemyElements.join('/')}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-[10px] text-[#c8ba9f]">
                  <span>HP {selectedTarget?.hp ?? combat.enemyHp}</span>
                  <span>V.Công {selectedTarget?.physAtk ?? combat.enemyAtk}</span>
                  <span>P.Công {selectedTarget?.magAtk ?? combat.enemyMagAtk ?? combat.enemyAtk}</span>
                  <span>V.Thủ {selectedTarget?.physDef ?? combat.enemyPhysDef ?? combat.enemyDef}</span>
                  <span>P.Thủ {selectedTarget?.magDef ?? combat.enemyMagDef ?? combat.enemyDef}</span>
                  <span>Tốc {selectedTarget?.spd ?? combat.enemySpd}</span>
                  <span>Né {selectedTarget?.evaPct ?? combat.enemyEvaPct ?? 5}%</span>
                  <span>Bạo {selectedTarget?.critPct ?? combat.enemyCritPct ?? 10}%</span>
                  <span>Kháng {selectedTarget?.statusResPct ?? combat.enemyStatusResPct ?? 0}%</span>
                </div>
              </div>
            </div>
          )}

          {drawer === 'log' && (
            <div className="space-y-1 text-xs">
              {combat.logs.slice(-18).map((entry, idx) => (
                <div
                  key={`${entry.turn}-${idx}`}
                  className={
                    entry.kind === 'crit'
                      ? 'font-semibold text-[#f2d99b]'
                      : entry.kind === 'heal' || entry.kind === 'buff'
                        ? 'text-[#4fd1b0]'
                        : entry.kind === 'damage' || entry.kind === 'debuff'
                          ? 'text-[#ff7878]'
                          : 'text-[#c8ba9f]'
                  }
                >
                  <span className="mr-1.5 font-mono text-[#9d8e76]">L{entry.turn}</span>
                  {entry.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== SLIM BOTTOM COMMAND BAR: EXACTLY 3 SKILLS ON 1 ROW ==================== */}
      <footer className="relative z-20 shrink-0 px-3 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
        <div className="mx-auto w-full max-w-2xl">
          {combat.finished ? (
            <div className="flex flex-col items-center justify-between gap-2.5 rounded-xl border border-[#574534]/65 bg-[#12100d]/90 px-4 py-3 backdrop-blur-md sm:flex-row">
              <div className="text-center sm:text-left">
                <div
                  className={`font-display text-lg font-bold ${
                    combat.result === 'win' ? 'text-[#4fd1b0]' : combat.result === 'flee' ? 'text-[#e8c474]' : 'text-[#ff7878]'
                  }`}
                >
                  {combat.result === 'win'
                    ? 'Chiến Thắng!'
                    : combat.result === 'flee'
                      ? 'Đã Rút Lui'
                      : combat.result === 'surrender'
                        ? 'Đã Đầu Hàng'
                        : 'Thất Bại'}
                </div>
                <p className="text-xs text-[#c8ba9f]">{combat.summaryText}</p>
                {combat.result === 'win' && (combat.rewardItems?.length ?? 0) > 0 && (
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                    {combat.rewardItems?.map((ri) => {
                      const def = ITEM_MAP[ri.itemId];
                      if (!def) return null;
                      const g = resolveGradeInfo(def);
                      return (
                        <button
                          key={ri.itemId}
                          type="button"
                          onClick={() => setInspectItemId(ri.itemId)}
                          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium hover:brightness-110"
                          style={{
                            color: g.color,
                            backgroundColor: g.bgColor,
                            borderColor: g.borderColor,
                          }}
                        >
                          <span>{def.name} ×{ri.qty}</span>
                          <Info className="h-3 w-3 opacity-75" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onCloseFinished}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#d4a853] px-7 text-sm font-bold text-[#090c11] hover:bg-[#e8c474] sm:w-auto"
              >
                Xác nhận
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {/* PRIMARY 1-ROW, 3-ACTION BAR: Đánh thường · Kỹ năng · Phòng thủ */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {/* 1. Đánh thường */}
                <button
                  type="button"
                  disabled={activeCompanion ? false : actionsDisabled || Boolean(basicLock)}
                  onClick={() => {
                    setDrawer('none');
                    if (activeCompanion) {
                      triggerCompanionAction({ kind: 'attack', beastUid: activeCompanion.uid });
                    } else {
                      triggerBasicAttack(selectedTargetUid);
                    }
                  }}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#d4a853]/70 bg-[#1f1912]/90 px-2 text-xs font-bold text-[#f4ecdd] shadow-lg backdrop-blur-sm transition-all hover:border-[#f2d99b] hover:bg-[#2b2217] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:h-14 sm:gap-2 sm:text-sm"
                >
                  <Swords className="h-4 w-4 shrink-0 text-[#f2d99b] sm:h-5 sm:w-5" />
                  <span className="truncate">Đánh thường</span>
                </button>

                {/* 2. Kỹ năng */}
                <button
                  type="button"
                  disabled={
                    activeCompanion
                      ? !hasUsableCompSkill && companionActiveSkills.length === 0
                      : actionsDisabled || (!hasUsablePlayerSkill && !onCounter && !onCleanse)
                  }
                  onClick={() => toggleDrawer('skills')}
                  className={`flex h-12 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold shadow-lg backdrop-blur-sm transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:h-14 sm:gap-2 sm:text-sm ${
                    drawer === 'skills'
                      ? 'border-[#4fd1b0] bg-[#144d3e]/90 text-[#baffea]'
                      : 'border-[#4fd1b0]/70 bg-[#122624]/90 text-[#f4ecdd] hover:border-[#7ee3c7] hover:bg-[#173632]'
                  }`}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#4fd1b0] sm:h-5 sm:w-5" />
                  <span className="truncate">Kỹ năng</span>
                </button>

                {/* 3. Phòng thủ */}
                <button
                  type="button"
                  disabled={activeCompanion ? false : actionsDisabled || Boolean(defendLock)}
                  onClick={() => {
                    setDrawer('none');
                    if (activeCompanion) {
                      triggerCompanionAction({ kind: 'defend', beastUid: activeCompanion.uid });
                    } else {
                      triggerDefend();
                    }
                  }}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#60b5f5]/70 bg-[#121e2b]/90 px-2 text-xs font-bold text-[#f4ecdd] shadow-lg backdrop-blur-sm transition-all hover:border-[#9ed0fa] hover:bg-[#192b3d] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:h-14 sm:gap-2 sm:text-sm"
                >
                  <Shield className="h-4 w-4 shrink-0 text-[#60b5f5] sm:h-5 sm:w-5" />
                  <span className="truncate">Phòng thủ</span>
                </button>
              </div>

              {/* ULTRA-SLIM SECONDARY MICRO-STRIP (Preserves 100% of items, beasts, combo, flee, surrender, log) */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 text-[10px] text-[#b3a58c] sm:text-[11px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDrawer('items')}
                    className={`inline-flex items-center gap-1 hover:text-[#f2d99b] ${drawer === 'items' ? 'text-[#f2d99b]' : ''}`}
                  >
                    <Backpack className="h-3 w-3" />
                    <span>Đan/Phù ({usableItems.length})</span>
                  </button>
                  {player.beasts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleDrawer('beasts')}
                      className={`inline-flex items-center gap-1 hover:text-[#7ee3c7] ${drawer === 'beasts' ? 'text-[#7ee3c7]' : ''}`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Thú ({liveCompanions.length}/{combat.maxSummons ?? 1})</span>
                    </button>
                  )}
                  {!activeCompanion && onComboAttack && readyComboBeast && (
                    <button
                      type="button"
                      disabled={actionsDisabled}
                      onClick={() => triggerComboAttack(readyComboBeast.uid)}
                      className="inline-flex items-center gap-1 font-semibold text-[#ffe88a] hover:underline disabled:opacity-45"
                    >
                      <Zap className="h-3 w-3" />
                      <span>Hợp kích</span>
                    </button>
                  )}
                  {!activeCompanion &&
                    onActivateDefiance &&
                    canActivateDefiance(player, combat, getEffectiveStats(player).maxHp).allowed && (
                      <button
                        type="button"
                        disabled={actionsDisabled}
                        onClick={onActivateDefiance}
                        title="Cơ chế sinh tử khẩn cấp: +65% công kích & hồi sinh mệnh nhưng tốn thọ nguyên, căn cơ, nhân quả và để lại Đạo Ngân vĩnh viễn!"
                        className="inline-flex items-center gap-1 rounded border border-[#df6464]/80 bg-[#471616]/90 px-2 py-0.5 font-bold text-[#ffb0b0] shadow-sm hover:bg-[#5f1d1d] disabled:opacity-45"
                      >
                        <Zap className="h-3 w-3" />
                        <span>Nghịch Thiên!</span>
                      </button>
                    )}
                  {activeCompanion && onAutoCompanionTurn && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawer('none');
                        onAutoCompanionTurn();
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#7ee3c7] hover:underline"
                    >
                      <Bot className="h-3 w-3" />
                      <span>AI thú</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleDrawer('log')}
                    className={`inline-flex items-center gap-1 hover:text-[#f2d99b] ${drawer === 'log' ? 'text-[#f2d99b]' : ''}`}
                  >
                    <ScrollText className="h-3 w-3" />
                    <span>Nhật ký</span>
                  </button>
                </div>

                {!activeCompanion && (
                  <div className="flex items-center gap-2.5 font-tabular">
                    {!combat.isTribulation && (
                      <button
                        type="button"
                        disabled={actionsDisabled || isRooted}
                        onClick={onFlee}
                        className="inline-flex items-center gap-1 hover:text-[#f2d99b] disabled:opacity-40"
                      >
                        <Footprints className="h-3 w-3" />
                        <span>{isRooted ? 'Bị trói' : `Chạy ${fleePct}%`}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actionsDisabled}
                      onClick={onSurrender}
                      className="inline-flex items-center gap-1 text-[#df6464] hover:text-[#ff9494] disabled:opacity-40"
                    >
                      <Flag className="h-3 w-3" />
                      <span>{combat.isTribulation ? 'Bỏ kiếp' : 'Hàng'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </footer>

      <ItemDetailModal
        open={Boolean(inspectItemId)}
        itemId={inspectItemId ?? undefined}
        player={player}
        onClose={() => setInspectItemId(null)}
      />
    </div>
  );
};
