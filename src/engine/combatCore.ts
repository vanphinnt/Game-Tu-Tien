import {
  BOSS_PHASE_PROFILES,
  ELEMENT_COUNTER_MULT,
  ELEMENT_GENERATE_MULT,
  ELEMENT_MAX_MULT,
  ELEMENT_MAX_RES_PCT,
  ELEMENT_MIN_MULT,
  ELEMENT_RESIST_MULT,
  ELEMENT_RULES,
  STATUS_META_MAP,
  getTribulationWaveConfig,
} from '../data/combatData';
import { ENEMY_MAP, REALMS, TALENT_MAP, TECHNIQUE_MAP } from '../data/gameData';
import type {
  CombatDerivedStats,
  CombatEnemyUnit,
  CombatLogEntry,
  CombatState,
  CoreStats,
  DefenseResolutionResult,
  ElementRelationResult,
  ElementType,
  EnemyDef,
  ExtendedStats,
  PlayerState,
  SkillDef,
  StatusEffect,
  StatusEffectId,
  TechniqueDef,
  WorldState,
} from '../types/game';
import { p4Clamp } from './deepCrafting';
import { canCastTechnique } from './items/itemEligibility';
import { findSkillParentTechnique } from './items/techniqueManager';

// =========================================================================
// 1. COMBAT ATTRIBUTES (Single Source of Truth, Separated Base / Flat / Pct)
// =========================================================================

export function isSkillPhysical(skill: SkillDef): boolean {
  if (skill.isPhysical !== undefined) return skill.isPhysical;
  return skill.type === 'attack' || skill.type === 'execute' || skill.type === 'counter';
}

export function getSkillElements(skill: SkillDef, fallbackElement?: ElementType): ElementType[] {
  if (Array.isArray(skill.elements) && skill.elements.length > 0) {
    return skill.elements.filter((e) => e !== 'Vô');
  }
  if (skill.element) {
    return skill.element === 'Vô' ? [] : [skill.element];
  }
  // Only spell/elemental/aoe/control infer technique element when skill omits element
  if (
    fallbackElement &&
    fallbackElement !== 'Vô' &&
    (skill.type === 'spell' || skill.type === 'elemental' || skill.type === 'aoe' || skill.type === 'control')
  ) {
    return [fallbackElement];
  }
  return [];
}

export function computeCombatDerivedStats(
  player: PlayerState,
  effStats: CoreStats,
  extStats: ExtendedStats,
  playerStatuses: StatusEffect[] = [],
  _world?: WorldState
): CombatDerivedStats {
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const realmIdx = Math.max(0, Math.min(REALMS.length - 1, player.realmIndex));

  // Separate base vs flat bonus vs pct bonus clearly without double counting
  const basePhysAtk = Math.max(4, Math.round(player.stats.atk));
  const baseMagAtk = Math.max(4, Math.round(player.stats.atk * 0.92 + player.stats.spiritSense * 0.45));
  const basePhysDef = Math.max(2, Math.round(player.stats.def));
  const baseMagDef = Math.max(2, Math.round(player.stats.def * 0.85 + player.stats.spiritSense * 0.35));
  const baseSpd = Math.max(4, Math.round(player.stats.spd));

  const flatPhysAtk = Math.max(0, Math.round(effStats.atk - player.stats.atk));
  const flatMagAtk = Math.max(0, Math.round(effStats.atk * 0.95 + effStats.spiritSense * 0.45 - baseMagAtk));
  const flatPhysDef = Math.max(0, Math.round(effStats.def - player.stats.def));
  const flatMagDef = Math.max(0, Math.round(effStats.def * 0.85 + effStats.spiritSense * 0.35 - baseMagDef));
  const flatSpd = Math.max(0, Math.round(effStats.spd - player.stats.spd));

  let atkPct = 0;
  let defPct = 0;
  let spdPct = 0;
  let accBonus = 0;
  let evaBonus = 0;
  let critBonus = 0;
  let critDmgBonus = 0;
  let resBonus = 0;
  let elemDmgBonus = 0;

  for (const s of playerStatuses) {
    if (s.turns <= 0) continue;
    const stacks = s.stacks ?? 1;
    if (s.id === 'atk_up') atkPct += s.value * 100;
    else if (s.id === 'weak') atkPct -= s.value * 100;
    else if (s.id === 'def_up') defPct += s.value * 100;
    else if (s.id === 'armor_break') defPct -= s.value * 100 * stacks;
    else if (s.id === 'spd_up') {
      spdPct += s.value * 100;
      evaBonus += 10;
    } else if (s.id === 'slow') {
      spdPct -= s.value * 100;
      evaBonus -= 10;
    } else if (s.id === 'paralyze') {
      spdPct -= 30;
    } else if (s.id === 'root') {
      evaBonus -= 40;
    } else if (s.id === 'heart_demon') {
      accBonus -= 14;
      resBonus -= 12;
    } else if (s.id === 'crit_up') {
      critBonus += s.value;
      critDmgBonus += 20;
    } else if (s.id === 'res_up') {
      resBonus += s.value;
    } else if (s.id === 'elem_up') {
      elemDmgBonus += s.value * 100;
    }
  }

  const atkMult = p4Clamp(1 + atkPct / 100, 0.35, 2.5);
  const defMult = p4Clamp(1 + defPct / 100, 0.3, 2.5);
  const spdMult = p4Clamp(1 + spdPct / 100, 0.35, 2.2);

  const physAtk = Math.max(4, Math.round(effStats.atk * atkMult));
  const magAtkRaw = tech?.element && tech.element !== 'Vô'
    ? effStats.atk * 0.98 + effStats.spiritSense * 0.55
    : effStats.atk * 0.92 + effStats.spiritSense * 0.45;
  const magAtk = Math.max(4, Math.round(magAtkRaw * atkMult));
  const physDef = Math.max(2, Math.round(effStats.def * defMult));
  const magDef = Math.max(2, Math.round((effStats.def * 0.85 + effStats.spiritSense * 0.35) * defMult));
  const spd = Math.max(4, Math.round(effStats.spd * spdMult));

  const talentCrit = TALENT_MAP[player.talentId]?.combatDmgBonus ? 4 : 0;

  return {
    base: { physAtk: basePhysAtk, magAtk: baseMagAtk, physDef: basePhysDef, magDef: baseMagDef, spd: baseSpd },
    flatBonus: { physAtk: flatPhysAtk, magAtk: flatMagAtk, physDef: flatPhysDef, magDef: flatMagDef, spd: flatSpd },
    pctBonus: { atkPct: Math.round(atkPct), defPct: Math.round(defPct) },
    physAtk,
    magAtk,
    physDef,
    magDef,
    spd,
    accPct: p4Clamp(Math.round(96 + (extStats.accPct ?? 0) + Math.min(10, effStats.spiritSense * 0.08) + accBonus), 55, 130),
    evaPct: p4Clamp(Math.round(4 + (extStats.evaPct ?? 0) + Math.min(12, spd * 0.08) + evaBonus), 0, 65),
    critPct: p4Clamp(Math.round(8 + effStats.luck * 0.5 + (extStats.critPct ?? 0) + talentCrit + critBonus), 0, 75),
    critDmgPct: p4Clamp(Math.round(155 + (extStats.critDmgPct ?? 0) + critDmgBonus), 130, 260),
    critResPct: p4Clamp(Math.round((extStats.critResPct ?? 0) + realmIdx * 1.5), 0, 65),
    armorPenPct: p4Clamp(Math.round(extStats.armorPenPct ?? 0), 0, 70),
    magPenPct: p4Clamp(Math.round((extStats.magPenPct ?? 0) + Math.round((extStats.armorPenPct ?? 0) * 0.35)), 0, 70),
    statusResPct: p4Clamp(Math.round((extStats.statusResPct ?? 0) + Math.min(18, effStats.spiritSense * 0.14) + resBonus), 0, 80),
    lifestealPct: p4Clamp(Math.round(extStats.lifestealPct ?? 0), 0, 40),
    hpRegen: p4Clamp(Math.round(extStats.hpRegenFlat ?? 0), 0, 500),
    mpRegen: p4Clamp(Math.round((extStats.mpRegenFlat ?? 0) + Math.max(0, Math.floor(effStats.maxMp * 0.015))), 0, 250),
    elementDmgPct: p4Clamp(Math.round((extStats.elementDmgPct ?? 0) + elemDmgBonus), 0, 140),
    elementResPct: p4Clamp(Math.round((extStats.elementResPct ?? 0) + resBonus * 0.5), 0, ELEMENT_MAX_RES_PCT),
    skillDmgPct: p4Clamp(Math.round(extStats.skillDmgPct ?? 0), 0, 120),
    beastDmgPct: p4Clamp(Math.round(extStats.beastDmgPct ?? 0), 0, 100),
    tribulationResistPct: p4Clamp(Math.round(extStats.tribulationResistPct ?? 0), 0, 65),
  };
}

// =========================================================================
// 2. CENTRALIZED 10-ELEMENT COUNTER & RESISTANCE ENGINE
// =========================================================================

export function computeSingleElementPair(atkEl: ElementType, defEl: ElementType): { mult: number; relation: ElementRelationResult['relation'] } {
  if (atkEl === 'Vô' || defEl === 'Vô') return { mult: 1, relation: 'trung_lap' };
  const atkRule = ELEMENT_RULES[atkEl];
  const defRule = ELEMENT_RULES[defEl];
  if (atkRule.counters.includes(defEl)) return { mult: ELEMENT_COUNTER_MULT, relation: 'khac' };
  if (defRule.counters.includes(atkEl)) return { mult: ELEMENT_RESIST_MULT, relation: 'bi_khac' };
  if (atkRule.generates.includes(defEl)) return { mult: ELEMENT_GENERATE_MULT, relation: 'sinh' };
  return { mult: 1, relation: 'trung_lap' };
}

export function computeElementInteraction(
  atkElements: ElementType[],
  defElements: ElementType[],
  defResMap: Partial<Record<ElementType, number>> = {},
  ignoreResPct = 0,
  defImmunities: ElementType[] = [],
  defFlatElemResPct = 0
): ElementRelationResult {
  const cleanAtk = atkElements.filter((e) => e !== 'Vô');
  // Never apply elemental countering when skill has no elemental attribute
  if (cleanAtk.length === 0) {
    return { mult: 1, relation: 'trung_lap', resAppliedPct: 0, label: 'Vô thuộc tính' };
  }

  // Conditional immunity check: all attack elements must be immune to negate completely
  if (defImmunities.length > 0 && cleanAtk.every((e) => defImmunities.includes(e))) {
    return { mult: 0, relation: 'mien_nhiem', resAppliedPct: 100, label: 'Miễn nhiễm nguyên tố' };
  }

  const cleanDef = defElements.filter((e) => e !== 'Vô');
  let pairSum = 0;
  let pairCount = 0;
  let bestScore = 0;
  let bestRel: ElementRelationResult['relation'] = 'trung_lap';

  if (cleanDef.length > 0) {
    for (const a of cleanAtk) {
      if (defImmunities.includes(a)) {
        pairSum += 0.25;
        pairCount += 1;
        continue;
      }
      for (const d of cleanDef) {
        const res = computeSingleElementPair(a, d);
        pairSum += res.mult;
        pairCount += 1;
        const delta = Math.abs(res.mult - 1);
        if (delta > bestScore) {
          bestScore = delta;
          bestRel = res.relation;
        }
      }
    }
  }
  const basePairMult = pairCount > 0 ? pairSum / pairCount : 1;

  // Average resistance across attack elements, then subtract penetration (ignoreResPct)
  let rawRes = 0;
  for (const a of cleanAtk) {
    rawRes += (defResMap[a] ?? 0) + defFlatElemResPct;
  }
  const avgRes = p4Clamp(rawRes / cleanAtk.length, -20, ELEMENT_MAX_RES_PCT);
  const clampedPen = p4Clamp(ignoreResPct, 0, 70);
  const effResPct = p4Clamp(avgRes - clampedPen, -20, ELEMENT_MAX_RES_PCT);
  const resMult = 1 - effResPct / 100;

  const finalMult = p4Clamp(Number((basePairMult * resMult).toFixed(3)), ELEMENT_MIN_MULT, ELEMENT_MAX_MULT);
  const label =
    bestRel === 'khac'
      ? 'Khắc chế'
      : bestRel === 'bi_khac'
        ? 'Bị khắc'
        : bestRel === 'sinh'
          ? 'Tương sinh'
          : 'Trung lập';

  return {
    mult: finalMult,
    relation: bestRel,
    resAppliedPct: Math.round(effResPct),
    label,
  };
}

// =========================================================================
// 3. STATUS EFFECT LIFECYCLE (Stacking, Caps, Resistance, Cleanse, Ticking)
// =========================================================================

export function applyStatusEffect(
  list: StatusEffect[],
  incoming: StatusEffect,
  options?: { statusResPct?: number; skipResist?: boolean; forceRoll?: number }
): { next: StatusEffect[]; applied: boolean; blockedReason?: string } {
  const meta = STATUS_META_MAP[incoming.id];
  if (!meta) return { next: list, applied: false, blockedReason: 'Hiệu ứng không hợp lệ' };

  const hasCcImmune = list.some((s) => s.id === 'cc_immune' && s.turns > 0);
  if (!meta.isBuff && meta.isControl && hasCcImmune) {
    return { next: list, applied: false, blockedReason: 'Miễn khống chế' };
  }

  // Resistance check for debuffs unless explicitly skipped
  if (!meta.isBuff && !options?.skipResist && (options?.statusResPct ?? 0) > 0) {
    const resChance = p4Clamp(options!.statusResPct!, 0, 80);
    const roll = options?.forceRoll !== undefined ? options.forceRoll : Math.random() * 100;
    if (roll < resChance) {
      return { next: list, applied: false, blockedReason: 'Kháng hiệu ứng' };
    }
  }

  const rule = incoming.stackRule ?? meta.stackRule;
  const maxStacks = incoming.maxStacks ?? meta.maxStacks;
  const cappedTurns = p4Clamp(Math.round(incoming.turns), 1, meta.maxTurns);
  const inStacks = p4Clamp(Math.round(incoming.stacks ?? 1), 1, maxStacks);

  const normalized: StatusEffect = {
    ...incoming,
    name: incoming.name || meta.label,
    isBuff: meta.isBuff,
    turns: cappedTurns,
    stacks: inStacks,
    maxStacks,
    stackRule: rule,
  };

  const existing = list.find((s) => s.id === incoming.id);
  if (!existing) {
    return { next: [...list, normalized], applied: true };
  }

  let updated: StatusEffect;
  if (rule === 'stack') {
    const nextStacks = p4Clamp((existing.stacks ?? 1) + inStacks, 1, maxStacks);
    updated = {
      ...existing,
      name: normalized.name,
      value: Math.max(existing.value, normalized.value),
      stacks: nextStacks,
      maxStacks,
      turns: p4Clamp(Math.max(existing.turns, cappedTurns), 1, meta.maxTurns),
      source: normalized.source ?? existing.source,
    };
  } else if (rule === 'replace_stronger') {
    if (normalized.value >= existing.value) {
      updated = {
        ...normalized,
        turns: p4Clamp(Math.max(existing.turns, cappedTurns), 1, meta.maxTurns),
      };
    } else {
      updated = {
        ...existing,
        turns: p4Clamp(Math.max(existing.turns, Math.min(cappedTurns, existing.turns)), 1, meta.maxTurns),
      };
    }
  } else {
    // refresh (bounded by meta.maxTurns so duration cannot become infinite)
    updated = {
      ...existing,
      turns: p4Clamp(Math.max(existing.turns, cappedTurns), 1, meta.maxTurns),
      value: Math.max(existing.value, normalized.value),
    };
  }

  return {
    next: list.map((s) => (s.id === incoming.id ? updated : s)),
    applied: true,
  };
}

export function cleanseStatusEffects(
  list: StatusEffect[],
  maxCount = 2,
  onlyDebuffs = true
): { next: StatusEffect[]; removed: StatusEffect[] } {
  const removed: StatusEffect[] = [];
  const kept: StatusEffect[] = [];
  for (const s of list) {
    const canRemove = onlyDebuffs ? !s.isBuff : true;
    if (canRemove && removed.length < maxCount) {
      removed.push(s);
    } else {
      kept.push(s);
    }
  }
  return { next: kept, removed };
}

export interface TurnStartStatusResult {
  next: StatusEffect[];
  hpDelta: number;
  mpDelta: number;
  stunned: boolean;
  frozen: boolean;
  paralyzedSkip: boolean;
  mpSealed: boolean;
  healBanned: boolean;
  heavyWounded: boolean;
  rooted: boolean;
  logs: CombatLogEntry[];
}

export function processTurnStartStatuses(
  statuses: StatusEffect[],
  maxHp: number,
  maxMp: number,
  label: string,
  turn: number,
  logs: CombatLogEntry[],
  opts?: { hpRegenFlat?: number; mpRegenFlat?: number; forceParalyzeRoll?: number }
): TurnStartStatusResult {
  let hpDelta = 0;
  let mpDelta = 0;
  let stunned = false;
  let frozen = false;
  let paralyzedSkip = false;
  const next: StatusEffect[] = [];
  const nextLogs = [...logs];

  const healBanned = statuses.some((s) => s.id === 'heal_ban' && s.turns > 0);
  const heavyWounded = statuses.some((s) => s.id === 'heavy_wound' && s.turns > 0);
  const mpSealed = statuses.some((s) => s.id === 'mp_seal' && s.turns > 0);
  const rooted = statuses.some((s) => s.id === 'root' && s.turns > 0);
  const regenMult = healBanned ? 0 : heavyWounded ? 0.5 : 1;

  for (const s of statuses) {
    const stacks = s.stacks ?? 1;
    if (s.id === 'burn') {
      const dmg = Math.max(5, Math.round(maxHp * s.value * stacks));
      hpDelta -= dmg;
      nextLogs.push({ turn, actor: 'system', text: `${label} chịu ${dmg} sát thương [Thiêu đốt${stacks > 1 ? ` x${stacks}` : ''}].`, kind: 'debuff' });
    } else if (s.id === 'poison') {
      const dmg = Math.max(5, Math.round(maxHp * s.value * stacks));
      hpDelta -= dmg;
      nextLogs.push({ turn, actor: 'system', text: `${label} chịu ${dmg} sát thương [Trúng độc${stacks > 1 ? ` x${stacks}` : ''}].`, kind: 'debuff' });
    } else if (s.id === 'heart_demon') {
      const dmg = Math.max(4, Math.round(maxHp * 0.03));
      hpDelta -= dmg;
      nextLogs.push({ turn, actor: 'system', text: `${label} bị [Tâm ma] quấy nhiễu, mất ${dmg} HP.`, kind: 'debuff' });
    } else if (s.id === 'regen') {
      if (healBanned) {
        nextLogs.push({ turn, actor: 'system', text: `${label} bị [Cấm hồi phục], không thể hồi HP từ [Hồi phục theo lượt].`, kind: 'debuff' });
      } else {
        const heal = Math.max(6, Math.round(maxHp * s.value * regenMult));
        hpDelta += heal;
        nextLogs.push({ turn, actor: 'system', text: `${label} hồi phục ${heal} HP từ [${s.name}].`, kind: 'heal' });
      }
    } else if (s.id === 'stun') {
      stunned = true;
    } else if (s.id === 'freeze') {
      frozen = true;
    } else if (s.id === 'paralyze') {
      const roll = opts?.forceParalyzeRoll !== undefined ? opts.forceParalyzeRoll : Math.random();
      if (roll < s.value) {
        paralyzedSkip = true;
      }
    }

    if (s.turns - 1 > 0) {
      next.push({ ...s, turns: s.turns - 1 });
    } else {
      nextLogs.push({ turn, actor: 'system', text: `[${s.name}] trên ${label} đã hết hiệu lực.`, kind: 'system' });
    }
  }

  // Passive flat regen (respects heal_ban & heavy_wound!)
  if (opts?.hpRegenFlat && opts.hpRegenFlat > 0 && !healBanned) {
    const h = Math.round(opts.hpRegenFlat * regenMult);
    if (h > 0) hpDelta += h;
  }
  if (opts?.mpRegenFlat && opts.mpRegenFlat > 0 && !mpSealed && maxMp > 0) {
    mpDelta += Math.round(opts.mpRegenFlat);
  }

  return { next, hpDelta, mpDelta, stunned, frozen, paralyzedSkip, mpSealed, healBanned, heavyWounded, rooted, logs: nextLogs };
}

// =========================================================================
// 4. DEFENSE, DAMAGE & COUNTER RESOLUTION PIPELINE (Deterministic Order)
// =========================================================================

export interface DamagePipelineInput {
  atkPower: number;
  powerMult: number;
  realmSuppression: number;
  isPhysical: boolean;
  atkElements: ElementType[];
  defElements: ElementType[];
  defPhysDef: number;
  defMagDef: number;
  defResMap?: Partial<Record<ElementType, number>>;
  defImmunities?: ElementType[];
  defFlatElemResPct?: number;
  accPct: number;
  evaPct: number;
  critPct: number;
  critDmgPct: number;
  critResPct: number;
  penPct: number;
  ignoreElemResPct?: number;
  elemDmgBonusPct?: number;
  skillDmgBonusPct?: number;
  lifestealPct?: number;
  attackerStatuses: StatusEffect[];
  defenderStatuses: StatusEffect[];
  defenderDefending?: boolean;
  defenderCounterStance?: boolean;
  defenderCounterAtk?: number;
  shieldBreak?: boolean;
  isExecute?: boolean;
  defenderHpPct?: number;
  isTribulationTarget?: boolean;
  tribulationResistPct?: number;
  bonusDmgMult?: number;
  rolls?: {
    hit?: number; // 0..100
    crit?: number; // 0..100
    variance?: number; // 0.92..1.08
  };
}

/**
 * Deterministic 10-step damage pipeline:
 * 1. Accuracy vs Evasion
 * 2. Physical / Magical defense + penetration + armor_break
 * 3. Realm suppression + status modifiers (heavy_wound, defending)
 * 4. Elemental counter / generate + resistance / penetration / immunity
 * 5. Freeze melt bonus (Fire on Frozen)
 * 6. Crit vs Crit Resistance + Crit Damage %
 * 7. Execute threshold bonus
 * 8. Tribulation resistance (when target is player facing tribulation)
 * 9. Shield break / shield absorption (applied once)
 * 10. Counter retaliation & Lifesteal (blocked by heal_ban)
 */
export function resolveDefenseAndDamage(inp: DamagePipelineInput): DefenseResolutionResult {
  const notes: string[] = [];
  const defRooted = inp.defenderStatuses.some((s) => s.id === 'root' && s.turns > 0);
  const defFrozen = inp.defenderStatuses.some((s) => s.id === 'freeze' && s.turns > 0);
  const atkHealBan = inp.attackerStatuses.some((s) => s.id === 'heal_ban' && s.turns > 0);
  const atkHeavyWound = inp.attackerStatuses.some((s) => s.id === 'heavy_wound' && s.turns > 0);
  const defHeavyWound = inp.defenderStatuses.some((s) => s.id === 'heavy_wound' && s.turns > 0);

  // 1. Accuracy vs Evasion
  const effEva = defRooted ? 0 : p4Clamp(inp.evaPct, 0, 65);
  const hitChance = p4Clamp(inp.accPct - effEva * 0.65, 25, 100);
  const hitRoll = inp.rolls?.hit ?? Math.random() * 100;
  if (hitRoll > hitChance) {
    return {
      hit: false,
      dodged: true,
      crit: false,
      shieldBroken: false,
      shieldAbsorbed: 0,
      elementResult: { mult: 1, relation: 'trung_lap', resAppliedPct: 0, label: 'Trung lập' },
      finalDamage: 0,
      lifestealHeal: 0,
      counterDamage: 0,
      statusBlocked: true,
      notes: ['Né tránh thành công'],
    };
  }

  // 2. Physical / Magical defense + armor_break + penetration
  const defBase = inp.isPhysical ? inp.defPhysDef : inp.defMagDef;
  const breakSt = inp.defenderStatuses.find((s) => s.id === 'armor_break' && s.turns > 0);
  const breakMult = breakSt ? Math.max(0.45, 1 - breakSt.value * (breakSt.stacks ?? 1)) : 1;
  const penMult = Math.max(0.3, 1 - p4Clamp(inp.penPct, 0, 70) / 100);
  const effDef = Math.max(0, defBase * breakMult * penMult);

  // 3. Base raw damage with skill/element damage bonuses & realm suppression
  const skillBoost = 1 + p4Clamp(inp.skillDmgBonusPct ?? 0, 0, 120) / 100;
  const elemBoost = inp.atkElements.length > 0 ? 1 + p4Clamp(inp.elemDmgBonusPct ?? 0, 0, 140) / 100 : 1;
  const bonusMult = p4Clamp(inp.bonusDmgMult ?? 1, 0.25, 3);
  const raw = Math.max(0, inp.atkPower) * Math.max(0.1, inp.powerMult) * inp.realmSuppression * skillBoost * elemBoost * bonusMult;

  // 4. Elemental interaction
  const elemRes = computeElementInteraction(
    inp.atkElements,
    inp.defElements,
    inp.defResMap,
    inp.ignoreElemResPct ?? 0,
    inp.defImmunities ?? [],
    inp.defFlatElemResPct ?? 0
  );
  if (elemRes.relation === 'mien_nhiem') {
    return {
      hit: true,
      dodged: false,
      crit: false,
      shieldBroken: false,
      shieldAbsorbed: 0,
      elementResult: elemRes,
      finalDamage: 0,
      lifestealHeal: 0,
      counterDamage: 0,
      statusBlocked: true,
      notes: ['Miễn nhiễm hoàn toàn nguyên tố'],
    };
  }
  if (elemRes.relation === 'khac') notes.push('Khắc chế nguyên tố');
  else if (elemRes.relation === 'bi_khac') notes.push('Bị khắc nguyên tố');

  // 5. Freeze + Fire reaction
  let reactionMult = 1;
  if (defFrozen && inp.atkElements.includes('Hỏa')) {
    reactionMult = 1.3;
    notes.push('Dung băng Hỏa-Băng (+30%)');
  }

  // 6. Crit vs crit resistance
  const effCritPct = p4Clamp(inp.critPct - inp.critResPct, 0, 75);
  const critRoll = inp.rolls?.crit ?? Math.random() * 100;
  const crit = critRoll < effCritPct;
  const critMult = crit ? p4Clamp(inp.critDmgPct, 130, 260) / 100 : 1;
  if (crit) notes.push('Chí mạng');

  // 7. Execute bonus when target HP <= 30%
  let execMult = 1;
  if (inp.isExecute && (inp.defenderHpPct ?? 1) <= 0.3) {
    execMult = 1.45;
    notes.push('Trảm sát mục tiêu yếu (+45%)');
  }

  // Heavy wound & defending stance
  const woundMult = defHeavyWound ? 1.12 : 1;
  const defendMult = inp.defenderDefending ? 0.55 : 1;
  const variance = p4Clamp(inp.rolls?.variance ?? 0.92 + Math.random() * 0.16, 0.85, 1.15);

  let dmg = Math.max(4, Math.round((raw - effDef * 0.46) * elemRes.mult * reactionMult * critMult * execMult * woundMult * defendMult * variance));
  if (!Number.isFinite(dmg)) dmg = 4;

  // 8. Tribulation mitigation
  if (inp.isTribulationTarget && (inp.tribulationResistPct ?? 0) > 0) {
    dmg = Math.max(3, Math.round(dmg * (1 - p4Clamp(inp.tribulationResistPct!, 0, 72) / 100)));
    notes.push('Kháng Thiên Kiếp');
  }

  // 9. Shield break / Shield absorption (applied strictly ONCE)
  let shieldBroken = false;
  let shieldAbsorbed = 0;
  const shieldSt = inp.defenderStatuses.find((s) => s.id === 'shield' && s.turns > 0);
  if (shieldSt) {
    if (inp.shieldBreak) {
      shieldBroken = true;
      notes.push('Phá hủy Hộ thuẫn!');
    } else {
      const pct = p4Clamp(shieldSt.value, 0, 0.7);
      const reduced = Math.max(2, Math.round(dmg * (1 - pct)));
      shieldAbsorbed = Math.max(0, dmg - reduced);
      dmg = reduced;
      notes.push(`Hộ thuẫn giảm ${shieldAbsorbed}`);
    }
  }

  // 10. Lifesteal (blocked by heal_ban, halved by heavy_wound) & Counter retaliation
  let lifestealHeal = 0;
  if (!atkHealBan && (inp.lifestealPct ?? 0) > 0 && dmg > 0) {
    const lsMult = atkHeavyWound ? 0.5 : 1;
    lifestealHeal = Math.max(1, Math.round(dmg * (p4Clamp(inp.lifestealPct!, 0, 45) / 100) * lsMult));
  }
  const counterDamage =
    inp.defenderCounterStance && inp.defenderCounterAtk && inp.defenderCounterAtk > 0
      ? Math.max(6, Math.round(inp.defenderCounterAtk * 0.65))
      : 0;
  if (counterDamage > 0) notes.push(`Phản kích ${counterDamage}`);

  return {
    hit: true,
    dodged: false,
    crit,
    shieldBroken,
    shieldAbsorbed,
    elementResult: elemRes,
    finalDamage: Math.max(1, dmg),
    lifestealHeal,
    counterDamage,
    statusBlocked: false,
    notes,
  };
}

// =========================================================================
// 5. SHARED SKILL VALIDATOR (Engine + UI Single Source of Truth)
// =========================================================================

export function getSkillLockReason(
  player: PlayerState,
  combat: CombatState,
  skill: SkillDef,
  mpCost: number,
  parentTech?: TechniqueDef
): string | null {
  const resolvedParent = parentTech ?? findSkillParentTechnique(player, skill);
  const castCheck = canCastTechnique(player, combat, skill, mpCost, resolvedParent);
  return castCheck.lockReason;
}

// =========================================================================
// 6. MULTI-UNIT ENEMY ROSTER & BOSS PHASES
// =========================================================================

export function buildInitialEnemyUnits(combat: CombatState): CombatEnemyUnit[] {
  const def: EnemyDef | undefined = combat.enemyId ? ENEMY_MAP[combat.enemyId] : undefined;
  const elements: ElementType[] =
    combat.enemyElements && combat.enemyElements.length > 0
      ? combat.enemyElements
      : def?.elements && def.elements.length > 0
        ? def.elements
        : [combat.enemyElement];
  const primary: CombatEnemyUnit = {
    uid: 'enemy',
    enemyId: combat.enemyId,
    name: combat.enemyName,
    element: combat.enemyElement,
    elements,
    realmIndex: combat.enemyRealmIndex,
    stage: combat.enemyStage,
    hp: combat.enemyHp,
    maxHp: combat.enemyMaxHp,
    mp: combat.enemyMp,
    maxMp: combat.enemyMaxMp,
    physAtk: combat.enemyAtk,
    magAtk: combat.enemyMagAtk ?? Math.round(combat.enemyAtk * 1.05),
    physDef: combat.enemyPhysDef ?? combat.enemyDef,
    magDef: combat.enemyMagDef ?? Math.round(combat.enemyDef * 0.9),
    spd: combat.enemySpd,
    accPct: combat.enemyAccPct ?? 96,
    evaPct: combat.enemyEvaPct ?? Math.min(24, 4 + combat.enemyRealmIndex * 2),
    critPct: combat.enemyCritPct ?? (def?.isBoss ? 14 : 8),
    critResPct: combat.enemyCritResPct ?? Math.min(25, combat.enemyRealmIndex * 2),
    statusResPct: combat.enemyStatusResPct ?? (def?.isBoss ? 22 : Math.min(18, combat.enemyRealmIndex * 2)),
    resMap: combat.enemyResMap ?? def?.elementResMap ?? {},
    immunities: combat.enemyImmunities ?? def?.immunities ?? [],
    aiStyle: combat.enemyAi,
    skills: combat.enemySkills,
    cooldowns: { ...(combat.enemyCooldowns ?? {}) },
    statuses: [...combat.enemyStatuses],
    defeated: combat.enemyHp <= 0,
    isBoss: Boolean(combat.isBossFight ?? def?.isBoss),
    counterStance: Boolean(combat.enemyCounterStance),
  };
  return [primary];
}

export function reconcilePrimaryEnemyUnit(combat: CombatState): CombatState {
  if (!combat.enemyUnits || combat.enemyUnits.length === 0) return combat;
  let changed = false;
  const nextUnits = combat.enemyUnits.map((u) => {
    if (u.uid !== 'enemy') return u;
    const targetHp = Math.max(0, combat.enemyHp);
    const targetMaxHp = Math.max(1, combat.enemyMaxHp);
    const targetDefeated = targetHp <= 0;
    if (u.hp !== targetHp || u.maxHp !== targetMaxHp || u.defeated !== targetDefeated) {
      changed = true;
      return { ...u, hp: targetHp, maxHp: targetMaxHp, defeated: targetDefeated };
    }
    return u;
  });
  return changed ? { ...combat, enemyUnits: nextUnits } : combat;
}

export function hasAnyAliveEnemy(combat: CombatState): boolean {
  if (combat.enemyUnits && combat.enemyUnits.length > 0) {
    return combat.enemyUnits.some((u) =>
      u.uid === 'enemy' ? combat.enemyHp > 0 : !u.defeated && u.hp > 0
    );
  }
  return combat.enemyHp > 0;
}

export function selectAliveEnemyTarget(combat: CombatState, requestedId?: string): CombatEnemyUnit | null {
  const units = combat.enemyUnits ?? [];
  if (units.length === 0) return null;
  if (requestedId) {
    const pick = units.find((u) => u.uid === requestedId && !u.defeated && u.hp > 0);
    if (pick) return pick;
  }
  if (combat.selectedEnemyTargetId) {
    const sel = units.find((u) => u.uid === combat.selectedEnemyTargetId && !u.defeated && u.hp > 0);
    if (sel) return sel;
  }
  return units.find((u) => !u.defeated && u.hp > 0) ?? null;
}

export function syncPrimaryEnemyFieldsFromUnits(combat: CombatState): CombatState {
  const units = combat.enemyUnits;
  if (!units || units.length === 0) return combat;
  const primary = units.find((u) => u.uid === 'enemy') ?? units[0];
  return {
    ...combat,
    enemyHp: Math.max(0, primary.hp),
    enemyMaxHp: primary.maxHp,
    enemyMp: Math.max(0, primary.mp),
    enemyAtk: primary.physAtk,
    enemyDef: primary.physDef,
    enemySpd: primary.spd,
    enemyStatuses: primary.statuses,
    enemyCooldowns: primary.cooldowns,
    enemyCounterStance: primary.counterStance,
  };
}

export function updateBossPhase(combat: CombatState): CombatState {
  if (!combat.isBossFight || combat.finished || combat.enemyHp <= 0) return combat;
  const hpPct = (combat.enemyHp / Math.max(1, combat.enemyMaxHp)) * 100;
  const currentPhase = combat.bossPhase ?? 1;
  let nextCombat = { ...combat, logs: [...combat.logs] };
  let units = nextCombat.enemyUnits ? [...nextCombat.enemyUnits] : undefined;

  for (const cfg of BOSS_PHASE_PROFILES) {
    if (cfg.phase <= currentPhase || hpPct > cfg.hpThresholdPct) continue;
    nextCombat.bossPhase = cfg.phase;
    nextCombat.bossPhaseLabel = cfg.label;
    nextCombat.enemyAtk = Math.round(nextCombat.enemyAtk * cfg.atkMult);
    nextCombat.enemyDef = Math.round(nextCombat.enemyDef * cfg.defMult);
    nextCombat.enemySpd = nextCombat.enemySpd + cfg.spdBonus;

    if (cfg.buff) {
      const res = applyStatusEffect(nextCombat.enemyStatuses, cfg.buff, { skipResist: true });
      nextCombat.enemyStatuses = res.next;
    }

    if (units) {
      const pIdx = units.findIndex((u) => u.uid === 'enemy');
      if (pIdx >= 0) {
        units[pIdx] = {
          ...units[pIdx],
          physAtk: nextCombat.enemyAtk,
          magAtk: Math.round(units[pIdx].magAtk * cfg.atkMult),
          physDef: nextCombat.enemyDef,
          magDef: Math.round(units[pIdx].magDef * cfg.defMult),
          spd: nextCombat.enemySpd,
          statuses: nextCombat.enemyStatuses,
        };
      }
    }

    nextCombat.logs.push({
      turn: nextCombat.turn,
      actor: 'system',
      text: `${nextCombat.enemyName} tiến vào giai đoạn ${cfg.phase}: [${cfg.label}]!`,
      kind: 'debuff',
    });

    // Summon helper unit if allowed and below cap
    const maxAdds = nextCombat.bossMaxSummons ?? 1;
    const summoned = nextCombat.bossSummonedCount ?? 0;
    if (cfg.summonAdd && units && summoned < maxAdds) {
      const addUid = `add_${cfg.phase}_${summoned + 1}`;
      const addHp = Math.max(40, Math.round(nextCombat.enemyMaxHp * cfg.summonAdd.hpRatio));
      const addAtk = Math.max(12, Math.round(nextCombat.enemyAtk * cfg.summonAdd.atkRatio));
      const addDef = Math.max(6, Math.round(nextCombat.enemyDef * cfg.summonAdd.defRatio));
      const addUnit: CombatEnemyUnit = {
        uid: addUid,
        name: cfg.summonAdd.name,
        element: cfg.summonAdd.element,
        elements: [cfg.summonAdd.element],
        realmIndex: Math.max(0, nextCombat.enemyRealmIndex - 1),
        stage: 1,
        hp: addHp,
        maxHp: addHp,
        mp: 80,
        maxMp: 80,
        physAtk: addAtk,
        magAtk: addAtk,
        physDef: addDef,
        magDef: addDef,
        spd: Math.max(8, nextCombat.enemySpd - 6),
        accPct: 92,
        evaPct: 8,
        critPct: 6,
        critResPct: 0,
        statusResPct: 10,
        resMap: {},
        immunities: [],
        aiStyle: 'aggressive',
        skills: [
          {
            id: `${addUid}_atk`,
            name: 'Ảnh Trảo',
            type: 'attack',
            mpCost: 0,
            powerMult: 0.95,
            element: cfg.summonAdd.element,
            description: 'Đòn đánh của hộ vệ được triệu hồi.',
          },
        ],
        cooldowns: {},
        statuses: [],
        defeated: false,
        isSummonedAdd: true,
      };
      units.push(addUnit);
      nextCombat.bossSummonedCount = summoned + 1;
      // Place newly summoned add at the end of turnOrder so it never acts twice in the current turn
      const order = nextCombat.turnOrder ? [...nextCombat.turnOrder] : ['player', 'enemy'];
      if (!order.includes(addUid)) order.push(addUid);
      nextCombat.turnOrder = order;
      nextCombat.logs.push({
        turn: nextCombat.turn,
        actor: 'system',
        text: `${nextCombat.enemyName} triệu hồi [${addUnit.name}] tham chiến!`,
        kind: 'system',
      });
    }
  }

  if (units) nextCombat.enemyUnits = units;
  return nextCombat;
}

export function advanceTribulationWave(combat: CombatState): CombatState {
  const nextWave = (combat.tribulationWave ?? 1) + 1;
  const total = combat.tribulationTotalWaves ?? 1;
  const cfg = getTribulationWaveConfig(nextWave);
  const newHp = Math.round(combat.enemyMaxHp * cfg.hpMult);
  const newAtk = Math.round(combat.enemyAtk * cfg.atkMult);
  const skills: SkillDef[] = [
    {
      id: `tk_w${nextWave}_1`,
      name: cfg.label,
      type: 'elemental',
      element: cfg.element,
      mpCost: 0,
      powerMult: 1.15 + nextWave * 0.05,
      description: 'Đạo kiếp biến hóa theo tầng lôi vân.',
      effect: cfg.bonusEffect,
    },
    {
      id: `tk_w${nextWave}_2`,
      name: 'Tử Tiêu Diệt Đạo Lôi',
      type: 'spell',
      element: 'Lôi',
      mpCost: 0,
      powerMult: 1.42 + nextWave * 0.06,
      description: 'Lôi phạt diệt thế từ cửu thiên.',
    },
  ];
  const nextState: CombatState = {
    ...combat,
    tribulationWave: nextWave,
    enemyElement: cfg.element,
    enemyElements: [cfg.element],
    enemyTitle: `Lôi kiếp đạo thứ ${nextWave}/${total} · ${cfg.label}`,
    enemyHp: newHp,
    enemyMaxHp: newHp,
    enemyAtk: newAtk,
    enemySkills: skills,
    enemyIntent: skills[0].name,
    enemyStatuses: [],
    enemyCooldowns: {},
    isPlayerTurn: true,
    activeTurnActor: 'player',
    logs: [
      ...combat.logs,
      {
        turn: combat.turn,
        actor: 'system',
        text: `Đạo lôi kiếp trước đã tan! Đạo thứ ${nextWave}/${total} [${cfg.label} - hệ ${cfg.element}] giáng xuống!`,
        kind: 'system',
      },
    ],
  };
  if (nextState.enemyUnits && nextState.enemyUnits.length > 0) {
    nextState.enemyUnits = nextState.enemyUnits.map((u) =>
      u.uid === 'enemy'
        ? {
            ...u,
            hp: newHp,
            maxHp: newHp,
            physAtk: newAtk,
            magAtk: newAtk,
            element: cfg.element,
            elements: [cfg.element],
            skills,
            statuses: [],
            cooldowns: {},
            defeated: false,
          }
        : u
    );
  }
  return nextState;
}

// =========================================================================
// 7. AI DECISION ENGINE (All 9 Styles, Strictly Legal Resources & Cooldowns)
// =========================================================================

export function evaluateEnemyAiSkill(
  combat: CombatState,
  player: PlayerState,
  unit?: {
    aiStyle: EnemyDef['aiStyle'];
    skills: SkillDef[];
    hp: number;
    maxHp: number;
    mp: number;
    cooldowns?: Record<string, number>;
    statuses: StatusEffect[];
  }
): SkillDef {
  const ai = unit?.aiStyle ?? combat.enemyAi;
  const skills = unit?.skills ?? combat.enemySkills;
  const hp = unit?.hp ?? combat.enemyHp;
  const maxHp = Math.max(1, unit?.maxHp ?? combat.enemyMaxHp);
  const mp = unit?.mp ?? combat.enemyMp;
  const cooldowns = unit?.cooldowns ?? combat.enemyCooldowns ?? {};
  const statuses = unit?.statuses ?? combat.enemyStatuses;

  const isMpSealed = statuses.some((s) => s.id === 'mp_seal' && s.turns > 0);
  const usable = skills.filter((s) => {
    if (s.mpCost > mp) return false;
    if (s.mpCost > 0 && isMpSealed) return false;
    if ((cooldowns[s.id] ?? 0) > 0) return false;
    return true;
  });

  if (usable.length === 0) {
    // Strictly fallback to zero-MP basic attack so AI never cheats MP/cooldowns
    return {
      id: 'ai_basic_fallback',
      name: 'Công Kích Cơ Bản',
      type: 'attack',
      mpCost: 0,
      powerMult: 1.0,
      isPhysical: true,
      element: 'Vô',
      description: 'Đòn đánh thường khi cạn linh lực.',
    };
  }

  const hpPct = hp / maxHp;
  const playerHpPct = player.stats.hp / Math.max(1, player.stats.maxHp);
  const healSkill = usable.find((s) => s.type === 'heal');
  const defSkill = usable.find((s) => s.type === 'defense' || s.type === 'counter');
  const ctrlSkill = usable.find((s) => s.type === 'control' || (s.effect && !s.effect.isBuff && ['stun', 'freeze', 'mp_seal', 'paralyze'].includes(s.effect.id)));
  const magicSkills = usable.filter((s) => s.type === 'spell' || s.type === 'elemental' || s.type === 'aoe');
  const atkSkills = usable.filter((s) => s.powerMult > 0).sort((a, b) => b.powerMult - a.powerMult);

  // Execute check: if player or enemy is low, finish them off legally
  if (playerHpPct <= 0.28 && atkSkills.length > 0 && ai !== 'survival') {
    return atkSkills[0];
  }

  // Survival / Defensive low-HP preservation
  if (hpPct < 0.42 && healSkill && (ai === 'survival' || ai === 'defensive' || ai === 'guardian' || ai === 'balanced')) {
    return healSkill;
  }
  if (hpPct < 0.5 && defSkill && (ai === 'defensive' || ai === 'guardian' || ai === 'survival')) {
    return defSkill;
  }

  // Style-specific decision priorities
  if (ai === 'control' && ctrlSkill && !combat.playerStatuses.some((s) => s.id === 'stun' || s.id === 'freeze')) {
    return ctrlSkill;
  }
  if (ai === 'mage' && magicSkills.length > 0) {
    return magicSkills.sort((a, b) => b.powerMult - a.powerMult)[0];
  }
  if (ai === 'aggressive' && atkSkills.length > 0) {
    return atkSkills[0];
  }
  if (ai === 'tactical' || ai === 'cunning') {
    const compAlive = (combat.companions ?? []).some((c) => !c.defeated && !c.recalled && c.hp > 0);
    if (compAlive && ctrlSkill) return ctrlSkill;
    if (atkSkills.length > 0) return atkSkills[0];
  }
  if (defSkill && hpPct < 0.72 && ai === 'guardian') {
    return defSkill;
  }

  return atkSkills[0] ?? usable[0];
}

export function decrementCooldownMap(cds: Record<string, number> = {}): Record<string, number> {
  const next: Record<string, number> = {};
  for (const [k, v] of Object.entries(cds)) {
    if (v - 1 > 0) next[k] = v - 1;
  }
  return next;
}

export function sanitizeStatusLabel(statusId: StatusEffectId): string {
  return STATUS_META_MAP[statusId]?.label ?? statusId;
}
