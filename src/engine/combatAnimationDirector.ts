// Presentation-only CombatAnimationDirector & CombatEventAdapter
// Never mutates save schema v5, damage math, turn order, AI, or win/loss rules.
import { BEAST_MAP, ITEM_MAP, TECHNIQUE_MAP } from '../data/gameData';
import {
  type CreatureArchetypeId,
  type SkillVfxProfile,
  resolveCreatureArchetypeId,
  resolveSkillVfxProfile,
} from '../data/visualRegistry';
import type {
  BeastSkillDef,
  CombatState,
  CompanionAction,
  ElementRelationResult,
  ElementType,
  PlayerState,
  SkillDef,
} from '../types/game';
import type { CombatSoundCue } from './audio';

export type CombatAnimationEventType =
  | 'ATTACK_START'
  | 'CHARGE_START'
  | 'PROJECTILE_LAUNCH'
  | 'ATTACK_IMPACT'
  | 'TARGET_HIT'
  | 'CRITICAL_HIT'
  | 'BLOCK'
  | 'DODGE'
  | 'HEAL'
  | 'SHIELD'
  | 'BUFF'
  | 'DEBUFF'
  | 'COMBO'
  | 'ULTIMATE'
  | 'ACTOR_DEFEATED'
  | 'COMBAT_FINISHED';

export type ActorAnimPose =
  | 'idle_breath'
  | 'idle_float'
  | 'charge'
  | 'attack'
  | 'dash'
  | 'slash'
  | 'cast'
  | 'hit'
  | 'knockback'
  | 'block'
  | 'dodge'
  | 'victory'
  | 'defeat';

export type ChoreographyPhase =
  | 'idle'
  | 'preparation'
  | 'charge'
  | 'attack'
  | 'impact'
  | 'reaction'
  | 'recovery';

export type AnimationSpeedMode = 'normal' | 'fast' | 'minimal';

export const ANIM_SPEED_STORAGE_KEY = 'nttt_combat_anim_speed';

export function loadSavedAnimationSpeed(): AnimationSpeedMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    const raw = window.localStorage.getItem(ANIM_SPEED_STORAGE_KEY);
    if (raw === 'fast' || raw === 'minimal' || raw === 'normal') return raw;
  } catch {
    // ignore storage errors
  }
  return 'normal';
}

export function saveAnimationSpeed(mode: AnimationSpeedMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANIM_SPEED_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export interface CombatActionHint {
  kind: 'skill' | 'basic_attack' | 'defend' | 'counter' | 'cleanse' | 'item' | 'companion' | 'combo' | 'summon' | 'recall';
  skill?: SkillDef;
  beastSkill?: BeastSkillDef;
  companionAction?: CompanionAction;
  itemId?: string;
  targetId?: string;
  beastUid?: string;
  element?: ElementType;
}

export interface CombatAnimationEvent {
  type: CombatAnimationEventType;
  actorId: string;
  targetId?: string;
  element: ElementType;
  amount?: number;
  label?: string;
  relation?: ElementRelationResult['relation'];
  isCrit?: boolean;
  isBoss?: boolean;
}

export type FloatingCalloutKind = 'normal' | 'crit' | 'heal' | 'shield' | 'dodge' | 'immune' | 'status' | 'counter';

export interface FloatingDamageCallout {
  id: string;
  targetId: string;
  text: string;
  subText?: string;
  kind: FloatingCalloutKind;
  element: ElementType;
  relation?: ElementRelationResult['relation'];
  isCombo?: boolean;
  offsetX: number;
  offsetY: number;
}

export interface CinematicBannerSpec {
  title: string;
  subtitle: string;
  element: ElementType;
  mode: 'ultimate' | 'combo' | 'boss_phase' | 'tribulation';
}

export interface PhaseTimingProfile {
  preparation: number;
  charge: number;
  attack: number;
  impact: number;
  reaction: number;
  recovery: number;
  total: number;
}

export interface ChoreographyBeat {
  beatId: number;
  actionName: string;
  casterId: string;
  casterSide: 'player' | 'companion' | 'enemy';
  targetIds: string[];
  targetSide: 'player' | 'companion' | 'enemy';
  vfxProfile: SkillVfxProfile;
  events: CombatAnimationEvent[];
  floatingCallouts: FloatingDamageCallout[];
  cinematic: CinematicBannerSpec | null;
  timings: PhaseTimingProfile;
  audioCues: {
    onCharge?: CombatSoundCue;
    onAttack?: CombatSoundCue;
    onImpact?: CombatSoundCue;
    onReaction?: CombatSoundCue;
  };
  isBossAction: boolean;
  isCrit: boolean;
  isDodged: boolean;
  isBlocked: boolean;
  defeatedIds: string[];
  combatResult?: CombatState['result'];
}

export const FLOATING_ARCHETYPES: ReadonlySet<CreatureArchetypeId> = new Set([
  'sprite_dragon',
  'sprite_phoenix',
  'sprite_tribulation',
  'sprite_demon',
]);

export function getDefaultIdlePose(archetype: CreatureArchetypeId | 'cultivator'): ActorAnimPose {
  if (archetype === 'cultivator') return 'idle_breath';
  return FLOATING_ARCHETYPES.has(archetype) ? 'idle_float' : 'idle_breath';
}

export function computePhaseTimings(
  vfx: SkillVfxProfile,
  opts: {
    isCrit: boolean;
    speedMode: AnimationSpeedMode;
    reducedMotion: boolean;
    queueDepth: number;
    isAutoBattle: boolean;
  }
): PhaseTimingProfile {
  // Base durations aligned to specification ranges (all phases in ms)
  let base: Omit<PhaseTimingProfile, 'total'>;
  if (vfx.isCombo) {
    base = { preparation: 110, charge: 240, attack: 260, impact: 150, reaction: 210, recovery: 150 }; // ~1120ms
  } else if (vfx.isUltimate) {
    base = { preparation: 150, charge: 340, attack: 320, impact: 180, reaction: 260, recovery: 190 }; // ~1440ms
  } else if (vfx.isSupport) {
    base = { preparation: 70, charge: 130, attack: 140, impact: 90, reaction: 110, recovery: 80 }; // ~620ms
  } else if (opts.isCrit) {
    base = { preparation: 80, charge: 140, attack: 200, impact: 130, reaction: 190, recovery: 120 }; // ~860ms
  } else if (vfx.tier === 'magic') {
    base = { preparation: 85, charge: 170, attack: 240, impact: 115, reaction: 165, recovery: 115 }; // ~890ms
  } else if (vfx.tier === 'heavy_physical') {
    base = { preparation: 80, charge: 145, attack: 190, impact: 110, reaction: 160, recovery: 105 }; // ~790ms
  } else {
    base = { preparation: 65, charge: 80, attack: 155, impact: 85, reaction: 115, recovery: 75 }; // ~575ms
  }

  let scale = 1.0;
  if (opts.reducedMotion || opts.speedMode === 'minimal') {
    scale = 0.34;
  } else if (opts.speedMode === 'fast') {
    scale = 0.56;
  }

  // Auto-battle / backpressure queue throttling keeps visuals responsive and bounded
  if (opts.queueDepth >= 2) {
    scale *= 0.65;
  } else if (opts.isAutoBattle && scale > 0.62) {
    scale = 0.62;
  }

  const clampPhase = (ms: number, minMs: number) => Math.max(minMs, Math.round(ms * scale));

  const preparation = clampPhase(base.preparation, 20);
  const charge =
    opts.speedMode === 'minimal' || opts.reducedMotion
      ? clampPhase(base.charge, 20)
      : clampPhase(base.charge, 45);
  const attack = clampPhase(base.attack, 55);
  const impact = clampPhase(base.impact, 45);
  const reaction = clampPhase(base.reaction, 60);
  const recovery = clampPhase(base.recovery, 35);

  return {
    preparation,
    charge,
    attack,
    impact,
    reaction,
    recovery,
    total: preparation + charge + attack + impact + reaction + recovery,
  };
}

let globalBeatCounter = 1;

function inferEnemySkillFromLogs(combat: CombatState, newLogs: CombatState['logs'], actorId: string): SkillDef | undefined {
  const unit = (combat.enemyUnits ?? []).find((u) => u.uid === actorId);
  const skills = unit?.skills ?? combat.enemySkills ?? [];
  for (const log of newLogs) {
    const match = skills.find((s) => log.text.includes(s.name));
    if (match) return match;
  }
  return undefined;
}

function inferPlayerSkillFromLogs(
  player: PlayerState,
  newLogs: CombatState['logs']
): SkillDef | undefined {
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  if (!tech) return undefined;
  for (const log of newLogs) {
    const match = tech.skills.find((s) => log.text.includes(s.name));
    if (match) return match;
  }
  return undefined;
}

/**
 * Pure presentation adapter: inspects state delta (`prev` -> `next`), newly appended logs,
 * and optional transient UI `hint` to produce a rich `ChoreographyBeat` without changing any engine math.
 */
export function adaptCombatStateTransition(
  prev: CombatState | null,
  next: CombatState,
  player: PlayerState,
  prevPlayerHp: number,
  options?: {
    hint?: CombatActionHint | null;
    speedMode?: AnimationSpeedMode;
    reducedMotion?: boolean;
    queueDepth?: number;
  }
): ChoreographyBeat | null {
  if (!prev) return null;

  const newLogs = next.logs.slice(prev.logs.length);
  const hitChanged = next.hitSeq !== prev.hitSeq || Boolean(next.lastHit && next.lastHit.key !== prev.lastHit?.key);
  const hpChanged = player.stats.hp !== prevPlayerHp || next.enemyHp !== prev.enemyHp;
  const defendActivated = !prev.playerDefending && Boolean(next.playerDefending);
  const counterActivated = !prev.playerCounterStance && Boolean(next.playerCounterStance);
  const enemyCounterActivated = !prev.enemyCounterStance && Boolean(next.enemyCounterStance);
  const bossPhaseChanged = (next.bossPhase ?? 1) > (prev.bossPhase ?? 1);
  const tribulationWaveChanged = (next.tribulationWave ?? 1) > (prev.tribulationWave ?? 1);
  const finishedChanged = !prev.finished && next.finished;

  if (
    !hitChanged &&
    !hpChanged &&
    !defendActivated &&
    !counterActivated &&
    !enemyCounterActivated &&
    !bossPhaseChanged &&
    !tribulationWaveChanged &&
    !finishedChanged &&
    newLogs.length === 0
  ) {
    return null;
  }

  const hint = options?.hint ?? null;
  const tech = TECHNIQUE_MAP[player.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const enemyUnits = next.enemyUnits ?? [];
  const isEnemyUnitId = (id: string) => id === 'enemy' || enemyUnits.some((u) => u.uid === id);

  // Determine caster from prev turn actor, lastHit.attacker, or log actor
  let casterId = prev.activeTurnActor ?? (prev.isPlayerTurn ? 'player' : 'enemy');
  if (next.lastHit?.attacker === 'player') casterId = 'player';
  else if (next.lastHit?.attacker === 'enemy' && !isEnemyUnitId(casterId)) casterId = 'enemy';
  else if (next.lastHit?.attacker === 'companion' && isEnemyUnitId(casterId)) {
    casterId = (next.companions ?? []).find((c) => !c.defeated && !c.recalled)?.uid ?? 'companion';
  }

  const casterSide: ChoreographyBeat['casterSide'] =
    casterId === 'player' ? 'player' : isEnemyUnitId(casterId) ? 'enemy' : 'companion';

  // Identify item / talisman if hint wasn't provided (auto-battle)
  const usedItem = hint?.itemId ? ITEM_MAP[hint.itemId] : undefined;
  const isTalisman = Boolean(usedItem?.talismanMeta || (usedItem?.consumable?.combatDmg ?? 0) > 0);
  const isComboLog = newLogs.some((l) => l.text.includes('Hợp kích'));
  const isCombo = Boolean(hint?.kind === 'combo' || next.lastHit?.isCombo || isComboLog);

  // Identify skill metadata for VFX routing
  let matchedSkill: SkillDef | undefined = hint?.skill;
  if (!matchedSkill && casterSide === 'player' && !hint?.itemId && hint?.kind !== 'basic_attack' && hint?.kind !== 'defend' && hint?.kind !== 'counter' && hint?.kind !== 'cleanse') {
    matchedSkill = inferPlayerSkillFromLogs(player, newLogs);
  } else if (!matchedSkill && casterSide === 'enemy') {
    matchedSkill = inferEnemySkillFromLogs(next, newLogs, casterId);
  }

  const casterEnemyUnit = casterSide === 'enemy' ? enemyUnits.find((u) => u.uid === casterId) : undefined;
  const casterCompanion = casterSide === 'companion' ? (next.companions ?? []).find((c) => c.uid === casterId) : undefined;
  const beastDef = casterCompanion ? BEAST_MAP[casterCompanion.beastId] : undefined;

  const creatureArchetype: CreatureArchetypeId =
    casterSide === 'enemy'
      ? resolveCreatureArchetypeId(`${next.enemyId ?? ''} ${next.enemyName}`, Boolean(next.isTribulation))
      : casterSide === 'companion' && casterCompanion
        ? resolveCreatureArchetypeId(casterCompanion.beastId, false)
        : 'sprite_rival';

  // Determine Element
  let element: ElementType = next.lastHit?.element && next.lastHit.element !== 'Vô'
    ? next.lastHit.element
    : matchedSkill?.element && matchedSkill.element !== 'Vô'
      ? matchedSkill.element
      : casterSide === 'player'
        ? usedItem?.talismanMeta?.element ?? tech.element
        : casterSide === 'companion'
          ? casterCompanion?.element ?? 'Vô'
          : casterEnemyUnit?.element ?? next.enemyElement;

  if (hint?.kind === 'cleanse' || newLogs.some((l) => l.text.includes('Thanh tẩy') || l.text.includes('Thanh Tâm Giải Ách'))) {
    element = 'Quang';
  }

  // Secondary element for combo
  let secondaryElement: ElementType | undefined;
  if (isCombo) {
    const comboBeast = (next.companions ?? []).find((c) => c.uid === hint?.beastUid) ?? (next.companions ?? []).find((c) => !c.defeated && !c.recalled);
    secondaryElement = comboBeast?.element ?? tech.element;
    if (element === 'Vô') element = tech.element;
  }

  const isBasicAttack =
    hint?.kind === 'basic_attack' ||
    hint?.companionAction?.kind === 'attack' ||
    newLogs.some((l) => l.text.includes('Công Kích Cơ Bản') || l.text.includes('đánh thường'));
  const isDefend =
    defendActivated ||
    hint?.kind === 'defend' ||
    hint?.companionAction?.kind === 'defend' ||
    hint?.companionAction?.kind === 'guard_owner' ||
    (casterSide === 'enemy' && newLogs.some((l) => l.text.includes('gia cố phòng ngự')));
  const isCounterStance = counterActivated || enemyCounterActivated || hint?.kind === 'counter';
  const isCleanse = hint?.kind === 'cleanse' || newLogs.some((l) => l.text.includes('Thanh Tâm Giải Ách'));
  const isHealAction =
    matchedSkill?.type === 'heal' ||
    hint?.beastSkill?.category === 'hoi_phuc' ||
    (Boolean(usedItem) && !isTalisman) ||
    newLogs.some((l) => l.kind === 'heal' && !l.text.includes('hấp thu'));

  const isBossAction =
    casterSide === 'enemy' && Boolean(next.isBossFight || next.isTribulation || casterEnemyUnit?.isBoss);

  const vfxProfile = resolveSkillVfxProfile({
    skillId: matchedSkill?.id ?? hint?.beastSkill?.id ?? usedItem?.id,
    skillName: matchedSkill?.name ?? hint?.beastSkill?.name ?? usedItem?.name ?? (isCombo ? 'Hợp Kích' : undefined),
    skillType: matchedSkill?.type ?? (isHealAction ? 'heal' : undefined),
    element,
    secondaryElement,
    targetScope: matchedSkill?.targetScope,
    isPhysical: matchedSkill?.isPhysical,
    isExecute: matchedSkill?.isExecute,
    isCounter: matchedSkill?.isCounter,
    cleanseDebuffs: matchedSkill?.cleanseDebuffs,
    shieldBreak: matchedSkill?.shieldBreak,
    reqWeaponArchetype: matchedSkill?.reqWeaponArchetype,
    reqTechniqueTag: matchedSkill?.reqTechniqueTag,
    powerMult: matchedSkill?.powerMult ?? hint?.beastSkill?.powerMult ?? usedItem?.talismanMeta?.powerMult ?? (isBasicAttack ? 1 : 1.1),
    mpCost: matchedSkill?.mpCost ?? hint?.beastSkill?.mpCost,
    minRealm: matchedSkill?.minRealm ?? hint?.beastSkill?.minRealm,
    effectId: matchedSkill?.effect?.id ?? hint?.beastSkill?.effect?.id,
    effectTarget: matchedSkill?.effect?.target,
    beastSkillCategory: hint?.beastSkill?.category,
    beastTarget: hint?.beastSkill?.target,
    isBloodline: hint?.beastSkill?.isBloodline,
    isCombo,
    isBasicAttack,
    isDefend,
    isCleanse,
    isCounterStance,
    isItem: Boolean(usedItem),
    isTalisman,
    isBossAction,
    isTribulationAction: casterSide === 'enemy' && Boolean(next.isTribulation),
    isBeastAction: casterSide === 'companion' || Boolean(beastDef) || (casterSide === 'enemy' && creatureArchetype !== 'sprite_rival' && creatureArchetype !== 'sprite_demon'),
    creatureArchetype,
  });

  // Collect impacted target IDs & damage/heal numbers across units + logs
  const hit = next.lastHit;
  const hitText = hit?.text ?? '';
  const isDodged = hitText.includes('Né') || newLogs.some((l) => l.text.includes('né tránh') || l.text.includes('né khỏi'));
  const isImmune = hitText.includes('Miễn') || newLogs.some((l) => l.text.includes('Miễn nhiễm'));
  const isCrit = Boolean(next.lastHitCrit || hit?.isCrit || newLogs.some((l) => l.kind === 'crit'));
  const shieldAbsorbedOrBlocked =
    defendActivated ||
    newLogs.some((l) => l.text.includes('Hộ thuẫn giảm') || l.text.includes('đỡ đòn')) ||
    Boolean(hit && hit.target === 'player' && next.playerDefending);

  const targetIds: string[] = [];
  const floatingCallouts: FloatingDamageCallout[] = [];
  const defeatedIds: string[] = [];

  // Track unit HP deltas for accurate AoE / multi-target display
  const prevEnemyUnitsMap = new Map((prev.enemyUnits ?? []).map((u) => [u.uid, u]));
  for (const nu of enemyUnits) {
    const pu = prevEnemyUnitsMap.get(nu.uid);
    if (pu && !pu.defeated && nu.defeated) {
      defeatedIds.push(nu.uid);
    }
    const delta = pu ? nu.hp - pu.hp : 0;
    if (delta < 0) {
      targetIds.push(nu.uid);
      const staggerIdx = floatingCallouts.length;
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-${nu.uid}`,
        targetId: nu.uid,
        text: isCrit && nu.uid === (hit?.target ?? 'enemy') ? `Bạo ${delta}` : `${delta}`,
        subText: nu.uid === 'enemy' && hit?.relation && hit.relation !== 'trung_lap'
          ? hit.relation === 'khac' ? 'Khắc chế' : hit.relation === 'bi_khac' ? 'Bị khắc' : hit.relation === 'sinh' ? 'Tương sinh' : undefined
          : undefined,
        kind: isCrit ? 'crit' : 'normal',
        element,
        relation: hit?.relation,
        isCombo,
        offsetX: (staggerIdx % 2 === 0 ? -1 : 1) * Math.min(26, staggerIdx * 14),
        offsetY: -staggerIdx * 18,
      });
    }
  }

  // Fallback for single-enemy cases where enemyUnits wasn't present
  if (floatingCallouts.length === 0 && next.enemyHp < prev.enemyHp) {
    const diff = next.enemyHp - prev.enemyHp;
    targetIds.push('enemy');
    floatingCallouts.push({
      id: `fc-${globalBeatCounter}-enemy`,
      targetId: 'enemy',
      text: isCrit ? `Bạo ${diff}` : `${diff}`,
      kind: isCrit ? 'crit' : 'normal',
      element,
      relation: hit?.relation,
      isCombo,
      offsetX: 0,
      offsetY: 0,
    });
  }

  // Enemy heal
  if (casterSide === 'enemy' && next.enemyHp > prev.enemyHp) {
    const healDiff = next.enemyHp - prev.enemyHp;
    targetIds.push('enemy');
    floatingCallouts.push({
      id: `fc-${globalBeatCounter}-eheal`,
      targetId: 'enemy',
      text: `+${healDiff}`,
      subText: 'Hồi phục',
      kind: 'heal',
      element: 'Mộc',
      offsetX: 0,
      offsetY: 0,
    });
  }

  // Companion HP deltas
  const prevCompMap = new Map((prev.companions ?? []).map((c) => [c.uid, c]));
  for (const nc of next.companions ?? []) {
    const pc = prevCompMap.get(nc.uid);
    if (pc && !pc.defeated && nc.defeated) {
      defeatedIds.push(nc.uid);
    }
    const delta = pc ? nc.hp - pc.hp : 0;
    if (delta !== 0) {
      if (!targetIds.includes(nc.uid)) targetIds.push(nc.uid);
      const staggerIdx = floatingCallouts.filter((f) => f.targetId === nc.uid).length;
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-${nc.uid}`,
        targetId: nc.uid,
        text: delta > 0 ? `+${delta}` : `${delta}`,
        kind: delta > 0 ? 'heal' : isCrit ? 'crit' : 'normal',
        element: delta > 0 ? 'Mộc' : element,
        offsetX: staggerIdx * 16,
        offsetY: -staggerIdx * 20,
      });
    }
  }

  // Player HP delta
  const playerDelta = player.stats.hp - prevPlayerHp;
  if (playerDelta !== 0) {
    if (!targetIds.includes('player')) targetIds.push('player');
    const staggerIdx = floatingCallouts.filter((f) => f.targetId === 'player').length;
    floatingCallouts.push({
      id: `fc-${globalBeatCounter}-player`,
      targetId: 'player',
      text: playerDelta > 0 ? `+${playerDelta}` : `${playerDelta}`,
      subText: playerDelta < 0 && next.playerDefending ? 'Đã đỡ' : undefined,
      kind: playerDelta > 0 ? 'heal' : isCrit ? 'crit' : 'normal',
      element: playerDelta > 0 ? 'Mộc' : element,
      relation: playerDelta < 0 ? hit?.relation : undefined,
      offsetX: staggerIdx * 18,
      offsetY: -staggerIdx * 20,
    });
  } else if (hit && (isDodged || isImmune || hit.target === 'player' && hit.text.startsWith('+'))) {
    const tId = hit.target || 'player';
    if (!targetIds.includes(tId)) targetIds.push(tId);
    floatingCallouts.push({
      id: `fc-${globalBeatCounter}-hit`,
      targetId: tId,
      text: hit.text,
      kind: isDodged ? 'dodge' : isImmune ? 'immune' : 'heal',
      element,
      offsetX: 0,
      offsetY: 0,
    });
  }

  // Defense / Counter / Shield / Cleanse callout when no HP delta happened
  if (floatingCallouts.length === 0) {
    const selfTarget = casterSide === 'enemy' ? casterId : casterSide === 'companion' ? casterId : 'player';
    if (!targetIds.includes(selfTarget)) targetIds.push(selfTarget);
    if (defendActivated) {
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-def`,
        targetId: 'player',
        text: 'Đỡ Đòn',
        subText: '-45% ST',
        kind: 'shield',
        element: 'Thổ',
        offsetX: 0,
        offsetY: 0,
      });
    } else if (counterActivated || enemyCounterActivated) {
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-cnt`,
        targetId: selfTarget,
        text: 'Phản Kích',
        kind: 'counter',
        element: 'Kim',
        offsetX: 0,
        offsetY: 0,
      });
    } else if (isCleanse) {
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-cln`,
        targetId: 'player',
        text: 'Thanh Tẩy',
        kind: 'shield',
        element: 'Quang',
        offsetX: 0,
        offsetY: 0,
      });
    } else if (vfxProfile.family === 'support_mp') {
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-mp`,
        targetId: 'player',
        text: 'Hồi Linh',
        kind: 'shield',
        element: 'Thủy',
        offsetX: 0,
        offsetY: 0,
      });
    } else if (vfxProfile.isSupport) {
      floatingCallouts.push({
        id: `fc-${globalBeatCounter}-sup`,
        targetId: selfTarget,
        text: vfxProfile.family === 'support_shield' ? 'Hộ Thuẫn' : 'Gia Trì',
        kind: 'shield',
        element,
        offsetX: 0,
        offsetY: 0,
      });
    }
  }

  // Counter retaliation extra staggered callout
  const counterLog = newLogs.find((l) => l.text.includes('phản kích gây'));
  if (counterLog) {
    const matchNum = counterLog.text.match(/(\d+)\s*sát thương/);
    const cTarget = casterSide === 'player' ? 'player' : 'enemy';
    floatingCallouts.push({
      id: `fc-${globalBeatCounter}-retaliate`,
      targetId: cTarget,
      text: matchNum ? `Phản -${matchNum[1]}` : 'Phản kích!',
      kind: 'counter',
      element: 'Kim',
      offsetX: 28,
      offsetY: -26,
    });
  }

  if (next.enemyHp <= 0 && prev.enemyHp > 0 && !defeatedIds.includes('enemy')) {
    defeatedIds.push('enemy');
  }
  if (player.stats.hp <= 0 && prevPlayerHp > 0 && !defeatedIds.includes('player')) {
    defeatedIds.push('player');
  }

  const targetSide: ChoreographyBeat['targetSide'] =
    targetIds.some((id) => isEnemyUnitId(id))
      ? 'enemy'
      : targetIds.includes('player')
        ? 'player'
        : 'companion';

  // Normalize all 16 CombatAnimationEvent types
  const events: CombatAnimationEvent[] = [];
  const primaryTarget = targetIds[0] ?? (casterSide === 'player' ? 'enemy' : 'player');

  if (!vfxProfile.isSupport) {
    events.push({ type: 'ATTACK_START', actorId: casterId, targetId: primaryTarget, element });
    events.push({ type: 'CHARGE_START', actorId: casterId, element });
    if (vfxProfile.isRanged || vfxProfile.projectileKind !== 'none') {
      events.push({ type: 'PROJECTILE_LAUNCH', actorId: casterId, targetId: primaryTarget, element });
    }
  }

  if (isCombo) {
    events.push({ type: 'COMBO', actorId: casterId, targetId: primaryTarget, element, label: matchedSkill?.name ?? 'Hợp Kích' });
  } else if (vfxProfile.isUltimate) {
    events.push({ type: 'ULTIMATE', actorId: casterId, targetId: primaryTarget, element, label: matchedSkill?.name ?? vfxProfile.signature.ultimateStyle });
  }

  if (vfxProfile.isSupport) {
    if (isDefend || vfxProfile.family === 'support_shield' || newLogs.some((l) => l.text.includes('Hộ thuẫn') || l.text.includes('hộ thuẫn'))) {
      events.push({ type: 'SHIELD', actorId: casterId, targetId: primaryTarget, element });
    }
    if (isHealAction) {
      events.push({ type: 'HEAL', actorId: casterId, targetId: primaryTarget, element, amount: Math.max(0, playerDelta) });
    } else {
      events.push({ type: 'BUFF', actorId: casterId, targetId: primaryTarget, element });
    }
  } else {
    events.push({ type: 'ATTACK_IMPACT', actorId: casterId, targetId: primaryTarget, element, isBoss: isBossAction });
    if (isDodged) {
      events.push({ type: 'DODGE', actorId: primaryTarget, element });
    } else if (shieldAbsorbedOrBlocked) {
      events.push({ type: 'BLOCK', actorId: primaryTarget, element });
    }
    if (!isDodged && !isImmune) {
      events.push({ type: 'TARGET_HIT', actorId: primaryTarget, element, amount: hit?.amount, relation: hit?.relation });
    }
    if (isCrit) {
      events.push({ type: 'CRITICAL_HIT', actorId: primaryTarget, element, amount: hit?.amount, isCrit: true });
    }
    if (newLogs.some((l) => l.kind === 'debuff' || l.text.includes('bị ['))) {
      events.push({ type: 'DEBUFF', actorId: primaryTarget, element });
    }
    if (newLogs.some((l) => l.kind === 'buff' || l.text.includes('hồi'))) {
      if (newLogs.some((l) => l.text.includes('hấp thu'))) {
        events.push({ type: 'HEAL', actorId: casterId, element });
      }
    }
  }

  for (const defId of defeatedIds) {
    events.push({ type: 'ACTOR_DEFEATED', actorId: defId, element });
  }
  if (finishedChanged) {
    events.push({ type: 'COMBAT_FINISHED', actorId: next.result === 'win' ? 'player' : 'enemy', element, label: next.result });
  }

  // Cinematic banner for Ultimate / Combo / Boss Phase / Tribulation Wave (suppressed automatically in minimal mode)
  let cinematic: CinematicBannerSpec | null = null;
  if (bossPhaseChanged) {
    cinematic = {
      title: next.bossPhaseLabel ? `Giai Đoạn ${next.bossPhase}: ${next.bossPhaseLabel}` : `Boss Cuồng Bạo Giai Đoạn ${next.bossPhase}`,
      subtitle: next.enemyName,
      element: next.enemyElement,
      mode: 'boss_phase',
    };
  } else if (tribulationWaveChanged) {
    cinematic = {
      title: `Thiên Kiếp Đạo Thứ ${next.tribulationWave}/${next.tribulationTotalWaves ?? 1}`,
      subtitle: next.enemyTitle ?? next.enemyName,
      element: next.enemyElement,
      mode: 'tribulation',
    };
  } else if (isCombo) {
    cinematic = {
      title: matchedSkill?.name ?? 'Nhân Thú Hợp Kích',
      subtitle: `${vfxProfile.signature.glyphLabel} · Song Linh Cộng Minh`,
      element,
      mode: 'combo',
    };
  } else if (vfxProfile.isUltimate) {
    cinematic = {
      title: matchedSkill?.name ?? hint?.beastSkill?.name ?? vfxProfile.signature.ultimateStyle,
      subtitle: `${vfxProfile.signature.ultimateStyle}`,
      element,
      mode: 'ultimate',
    };
  }

  // Map audio cues cleanly to phases
  const audioCues: ChoreographyBeat['audioCues'] = {};
  if (vfxProfile.isUltimate || isCombo) {
    audioCues.onCharge = 'ultimate';
  } else if (vfxProfile.isSupport) {
    audioCues.onCharge = isDefend || vfxProfile.family === 'support_shield' ? 'shield_block' : 'healing';
  } else if (vfxProfile.isPhysical) {
    audioCues.onAttack = 'sword_swing';
  } else {
    audioCues.onCharge = 'magic_cast';
    audioCues.onAttack = 'projectile_launch';
  }

  if (!vfxProfile.isSupport) {
    if (isDodged) {
      audioCues.onImpact = 'sword_swing';
    } else if (isBossAction && (isCrit || vfxProfile.isUltimate || vfxProfile.shakeLevel >= 2)) {
      audioCues.onImpact = 'boss_impact';
    } else if (isCrit) {
      audioCues.onImpact = 'critical_hit';
    } else if (shieldAbsorbedOrBlocked) {
      audioCues.onImpact = 'shield_block';
    } else if (vfxProfile.isPhysical) {
      audioCues.onImpact = vfxProfile.family === 'strike_fist' || vfxProfile.family === 'strike_kick' || vfxProfile.family === 'heavy_slam'
        ? 'physical_hit'
        : 'sword_impact';
    } else {
      audioCues.onImpact = 'elemental_impact';
    }
  }

  if (defeatedIds.includes('player') || (finishedChanged && next.result === 'lose')) {
    audioCues.onReaction = 'defeat';
  }

  const speedMode = options?.speedMode ?? 'normal';
  const reducedMotion = options?.reducedMotion ?? false;
  const timings = computePhaseTimings(vfxProfile, {
    isCrit,
    speedMode,
    reducedMotion,
    queueDepth: options?.queueDepth ?? 0,
    isAutoBattle: Boolean(next.autoBattle),
  });

  const beatId = globalBeatCounter;
  globalBeatCounter += 1;

  return {
    beatId,
    actionName: matchedSkill?.name ?? hint?.beastSkill?.name ?? usedItem?.name ?? (isCombo ? 'Hợp Kích' : 'Hành động'),
    casterId,
    casterSide,
    targetIds,
    targetSide,
    vfxProfile,
    events,
    floatingCallouts,
    cinematic,
    timings,
    audioCues,
    isBossAction,
    isCrit,
    isDodged,
    isBlocked: shieldAbsorbedOrBlocked,
    defeatedIds,
    combatResult: finishedChanged ? next.result : undefined,
  };
}

/**
 * Resolves exact CSS ActorAnimPose for a combatant given the active ChoreographyBeat + Phase.
 */
export function resolveActorPoseForPhase(
  actorId: string,
  actorSide: 'player' | 'companion' | 'enemy',
  idlePose: ActorAnimPose,
  beat: ChoreographyBeat | null,
  phase: ChoreographyPhase,
  combatFinished: boolean,
  combatResult?: CombatState['result'],
  isUnitDefeated?: boolean
): ActorAnimPose {
  if (isUnitDefeated) return 'defeat';
  if (combatFinished) {
    if (combatResult === 'win') {
      return actorSide === 'enemy' ? 'defeat' : 'victory';
    }
    if (combatResult === 'lose' || combatResult === 'surrender') {
      return actorSide === 'player' ? 'defeat' : 'victory';
    }
    return idlePose;
  }

  if (!beat || phase === 'idle' || phase === 'recovery') {
    return idlePose;
  }

  const isCaster = beat.casterId === actorId || (beat.vfxProfile.isCombo && actorSide === 'companion' && beat.casterSide === 'player');
  const isTarget = beat.targetIds.includes(actorId);

  if (isCaster) {
    if (phase === 'preparation' || phase === 'charge') {
      return beat.vfxProfile.isSupport ? 'cast' : 'charge';
    }
    if (phase === 'attack' || phase === 'impact') {
      if (beat.vfxProfile.isSupport) {
        return beat.vfxProfile.family === 'support_buff_def' || beat.vfxProfile.family === 'support_shield'
          ? 'block'
          : 'cast';
      }
      if (beat.vfxProfile.isPhysical) {
        if (beat.vfxProfile.family === 'slash_sword' || beat.vfxProfile.family === 'slash_blade' || beat.vfxProfile.family === 'beast_claw') {
          return 'slash';
        }
        return beat.vfxProfile.isRanged ? 'attack' : 'dash';
      }
      return 'cast';
    }
  }

  if (isTarget && !beat.vfxProfile.isSupport) {
    if (phase === 'impact' || phase === 'reaction') {
      if (beat.defeatedIds.includes(actorId)) return 'defeat';
      if (beat.isDodged) return 'dodge';
      if (beat.isBlocked) return 'block';
      if (beat.isCrit || beat.vfxProfile.shakeLevel >= 2 || beat.vfxProfile.isUltimate) {
        return 'knockback';
      }
      return 'hit';
    }
  }

  return idlePose;
}

// ============================================================================
// COMBAT VISUAL OVERHAUL v2.0 — ANIMATION COMPOSER EXTENSIONS
// 5-Tier Hierarchy, Camera Director, Emitter Markers & 12-Clip Clip Resolver
// ============================================================================

export type CinematicHierarchyTier =
  | 'basic'
  | 'normal_skill'
  | 'high_skill'
  | 'ultimate'
  | 'boss_tribulation';

export function resolveCinematicHierarchyTier(beat: ChoreographyBeat): CinematicHierarchyTier {
  if (beat.cinematic?.mode === 'boss_phase' || beat.cinematic?.mode === 'tribulation' || (beat.isBossAction && (beat.vfxProfile.isUltimate || beat.vfxProfile.shakeLevel >= 2))) {
    return 'boss_tribulation';
  }
  if (beat.vfxProfile.isUltimate || beat.vfxProfile.isCombo) {
    return 'ultimate';
  }
  if (beat.isCrit || beat.vfxProfile.tier === 'heavy_physical' || beat.vfxProfile.isAoe || beat.vfxProfile.shakeLevel >= 2) {
    return 'high_skill';
  }
  if (beat.vfxProfile.tier === 'basic' && !beat.vfxProfile.isRanged) {
    return 'basic';
  }
  return 'normal_skill';
}

export interface CameraDirective {
  scale: number;
  translateX: number;
  translateY: number;
  focusSide: 'center' | 'player' | 'enemy' | 'companion';
  vignetteOpacity: number;
  shakeTier: 0 | 1 | 2 | 3;
}

/**
 * Presentation-only stage camera motion:
 * - Bounded zoom (1.0 .. 1.06) and bounded pan (-12px .. +12px)
 * - Strictly suppressed in `minimalMode` or `reducedMotion`
 * - Never mutates logical entity positions or combat state
 */
export function resolveCameraDirective(
  beat: ChoreographyBeat | null,
  phase: ChoreographyPhase,
  minimalMode: boolean,
  reducedMotion: boolean
): CameraDirective {
  if (!beat || phase === 'idle' || phase === 'recovery' || minimalMode || reducedMotion) {
    return {
      scale: 1,
      translateX: 0,
      translateY: 0,
      focusSide: 'center',
      vignetteOpacity: 0,
      shakeTier: 0,
    };
  }

  const tier = resolveCinematicHierarchyTier(beat);
  const casterPanDir = beat.casterSide === 'enemy' ? -1 : 1;
  const targetPanDir = beat.targetSide === 'enemy' ? -1 : 1;

  if (phase === 'preparation' || phase === 'charge') {
    if (tier === 'ultimate' || tier === 'boss_tribulation') {
      return {
        scale: 1.045,
        translateX: casterPanDir * 10,
        translateY: 2,
        focusSide: beat.casterSide,
        vignetteOpacity: 0.48,
        shakeTier: 0,
      };
    }
    if (tier === 'high_skill') {
      return {
        scale: 1.022,
        translateX: casterPanDir * 5,
        translateY: 0,
        focusSide: beat.casterSide,
        vignetteOpacity: 0.18,
        shakeTier: 0,
      };
    }
    return {
      scale: 1,
      translateX: 0,
      translateY: 0,
      focusSide: 'center',
      vignetteOpacity: 0,
      shakeTier: 0,
    };
  }

  if (phase === 'attack') {
    const scale =
      tier === 'boss_tribulation' ? 1.055 :
      tier === 'ultimate' ? 1.045 :
      tier === 'high_skill' ? 1.025 :
      1.008;
    return {
      scale,
      translateX: targetPanDir * (tier === 'basic' ? 2 : 8),
      translateY: 0,
      focusSide: beat.targetSide,
      vignetteOpacity: tier === 'ultimate' || tier === 'boss_tribulation' ? 0.4 : 0.1,
      shakeTier: 0,
    };
  }

  if (phase === 'impact') {
    const shakeTier: 0 | 1 | 2 | 3 =
      beat.vfxProfile.isSupport || beat.isDodged
        ? 0
        : tier === 'boss_tribulation' || tier === 'ultimate'
          ? 3
          : beat.isCrit || beat.vfxProfile.shakeLevel >= 2
            ? 2
            : 1;
    const scale =
      tier === 'boss_tribulation' ? 1.06 :
      tier === 'ultimate' ? 1.05 :
      tier === 'high_skill' ? 1.03 :
      1.012;
    return {
      scale,
      translateX: targetPanDir * (tier === 'basic' ? 3 : 10),
      translateY: shakeTier >= 2 ? -2 : 0,
      focusSide: beat.targetSide,
      vignetteOpacity: tier === 'boss_tribulation' || tier === 'ultimate' ? 0.46 : 0.14,
      shakeTier,
    };
  }

  // reaction phase settles smoothly
  return {
    scale: tier === 'ultimate' || tier === 'boss_tribulation' ? 1.02 : 1.0,
    translateX: targetPanDir * 3,
    translateY: 0,
    focusSide: beat.targetSide,
    vignetteOpacity: tier === 'ultimate' || tier === 'boss_tribulation' ? 0.2 : 0,
    shakeTier: 0,
  };
}

export interface EmitterTimeline {
  chargeMarkerMs: number;
  projectileMarkerMs: number;
  impactMarkerMs: number;
  reactionMarkerMs: number;
  recoveryMarkerMs: number;
  totalMs: number;
}

/**
 * Deterministic marker timestamps for VFX emitters & sound cues synced to PhaseTimingProfile.
 */
export function computeEmitterTimeline(beat: ChoreographyBeat): EmitterTimeline {
  const t = beat.timings;
  const chargeMarkerMs = t.preparation;
  const projectileMarkerMs = t.preparation + t.charge;
  const impactMarkerMs = projectileMarkerMs + t.attack;
  const reactionMarkerMs = impactMarkerMs + t.impact;
  const recoveryMarkerMs = reactionMarkerMs + t.reaction;
  return {
    chargeMarkerMs,
    projectileMarkerMs,
    impactMarkerMs,
    reactionMarkerMs,
    recoveryMarkerMs,
    totalMs: t.total,
  };
}

export type ComposerSpriteClip =
  | 'idle'
  | 'move'
  | 'attack'
  | 'cast'
  | 'charge'
  | 'hit'
  | 'block'
  | 'dodge'
  | 'stagger'
  | 'death'
  | 'victory'
  | 'ultimate';

/**
 * Maps beat + phase + actor role cleanly to one of the 12 standard sprite clips.
 */
export function resolveActorClipForPhase(
  actorId: string,
  actorSide: 'player' | 'companion' | 'enemy',
  beat: ChoreographyBeat | null,
  phase: ChoreographyPhase,
  combatFinished: boolean,
  combatResult?: CombatState['result'],
  isUnitDefeated?: boolean
): ComposerSpriteClip {
  if (isUnitDefeated) return 'death';
  if (combatFinished) {
    if (combatResult === 'win') return actorSide === 'enemy' ? 'death' : 'victory';
    if (combatResult === 'lose' || combatResult === 'surrender') {
      return actorSide === 'player' ? 'death' : 'victory';
    }
    return 'idle';
  }
  if (!beat || phase === 'idle' || phase === 'recovery') {
    return 'idle';
  }

  const isCaster =
    beat.casterId === actorId ||
    (beat.vfxProfile.isCombo && actorSide === 'companion' && beat.casterSide === 'player');
  const isTarget = beat.targetIds.includes(actorId);

  if (isCaster) {
    if (phase === 'preparation') {
      return beat.vfxProfile.isPhysical && !beat.vfxProfile.isRanged ? 'move' : 'charge';
    }
    if (phase === 'charge') {
      return beat.vfxProfile.isSupport ? 'cast' : 'charge';
    }
    if (phase === 'attack' || phase === 'impact') {
      if (beat.vfxProfile.isUltimate || beat.vfxProfile.isCombo) return 'ultimate';
      if (beat.vfxProfile.isSupport) {
        return beat.vfxProfile.family === 'support_buff_def' || beat.vfxProfile.family === 'support_shield'
          ? 'block'
          : 'cast';
      }
      return beat.vfxProfile.isPhysical ? 'attack' : 'cast';
    }
  }

  if (isTarget && !beat.vfxProfile.isSupport && (phase === 'impact' || phase === 'reaction')) {
    if (beat.defeatedIds.includes(actorId)) return 'death';
    if (beat.isDodged) return 'dodge';
    if (beat.isBlocked) return 'block';
    if (beat.isCrit || beat.vfxProfile.shakeLevel >= 2 || beat.vfxProfile.isUltimate) {
      return 'stagger';
    }
    return 'hit';
  }

  return 'idle';
}
