import { EQUIP_SLOT_META, QUALITY_9_META } from '../data/equipmentData';
import { ITEM_MAP, SPIRIT_ROOT_MAP, TECHNIQUE_MAP } from '../data/gameData';
import type {
  CoreStats,
  EquipSlot,
  EquipmentInstanceState,
  EquipmentSpecialEffect,
  ExtendedStats,
  ItemDef,
  PlayerState,
} from '../types/game';
import { canEquipItem } from './items/itemEligibility';
import { resolveEffectiveGradeAndQuality } from './items/itemStats';
import { getQualityMeta } from '../data/items/itemQualityConfig';
import {
  canEquipItemInSlot,
  computeItemStatBreakdown,
  getEquipmentInstanceState,
} from './equipmentFoundation';
import { checkSetBonusBreakRisk, computeActiveEquipmentSetBonuses } from './equipmentSetEngine';

export interface EquipmentScoreBreakdown {
  totalScore: number;
  statScore: number;
  extendedScore: number;
  specialScore: number;
  synergyScore: number;
  qualityMult: number;
  eligible: boolean;
  reasons: string[];
}

export interface EquipmentComparisonResult {
  candidateItemId: string;
  targetSlot: EquipSlot;
  currentItemId: string | null;
  currentIsForged: boolean;
  candidateScore: EquipmentScoreBreakdown;
  currentScore: number;
  scoreDelta: number;
  powerGainPct: number;
  isStronger: boolean;
  recommended: boolean;
  statDeltas: Partial<Record<keyof CoreStats, number>>;
  lostSpecialLabels: string[];
  gainedSpecialLabels: string[];
  blockReasons: string[];
}

export interface AggregatedEquipmentSpecials {
  reflectPct: number;
  dmgReductionPct: number;
  bossDmgPct: number;
  lowHpDmgPct: number;
  counterBonusPct: number;
  breakthroughBonusPct: number;
  enlightenmentBonusPct: number;
  activeLabels: string[];
}

/** Single-source scoring weights used by both UI comparison and auto-equip. */
const CORE_WEIGHTS: Record<keyof CoreStats, number> = {
  atk: 4.5,
  def: 3.8,
  maxHp: 0.45,
  hp: 0,
  maxMp: 0.3,
  mp: 0,
  spd: 3.2,
  spiritSense: 2.4,
  comprehension: 2.0,
  rootBone: 2.0,
  luck: 1.6,
};

const EXT_WEIGHTS: Partial<Record<keyof ExtendedStats, number>> = {
  accPct: 1.8,
  evaPct: 2.1,
  critPct: 3.6,
  critResPct: 2.4,
  critDmgPct: 1.8,
  armorPenPct: 3.0,
  magPenPct: 2.8,
  statusResPct: 2.0,
  elementResPct: 2.0,
  lifestealPct: 4.2,
  mpDrainPct: 2.2,
  skillDmgPct: 3.2,
  elementDmgPct: 2.8,
  beastDmgPct: 2.0,
  tribulationResistPct: 2.6,
  pillEffPct: 1.4,
  detectPct: 1.2,
  cultivationPct: 2.5,
  beastStatPct: 1.6,
  hpRegenFlat: 0.7,
  mpRegenFlat: 0.5,
};

function scoreCoreMap(stats: Partial<CoreStats>): number {
  let sum = 0;
  for (const [k, w] of Object.entries(CORE_WEIGHTS) as Array<[keyof CoreStats, number]>) {
    if (!w) continue;
    const v = stats[k] ?? 0;
    sum += v * w;
  }
  return sum;
}

function scoreExtMap(ext?: ExtendedStats): number {
  if (!ext) return 0;
  let sum = 0;
  for (const [k, w] of Object.entries(EXT_WEIGHTS) as Array<[keyof ExtendedStats, number]>) {
    if (!w) continue;
    const v = ext[k] ?? 0;
    sum += v * w;
  }
  return sum;
}

function scoreSpecialEffects(effects?: EquipmentSpecialEffect[]): number {
  if (!effects || effects.length === 0) return 0;
  let sum = 0;
  for (const fx of effects) {
    switch (fx.kind) {
      case 'dmg_reduction':
        sum += fx.value * 4.0;
        break;
      case 'reflect':
        sum += fx.value * 3.0;
        break;
      case 'boss_dmg':
        sum += fx.value * 2.4;
        break;
      case 'low_hp_dmg':
        sum += fx.value * 2.1;
        break;
      case 'counter_bonus':
        sum += fx.value * 2.2;
        break;
      case 'element_res':
        sum += fx.value * 2.3;
        break;
      case 'lifesteal':
        sum += fx.value * 3.8;
        break;
      case 'breakthrough_bonus':
        sum += fx.value * 2.5;
        break;
      case 'enlightenment_bonus':
        sum += fx.value * 1.9;
        break;
      default:
        sum += fx.value * 1.5;
    }
  }
  return sum;
}

export function isEligibleForAutoEquip(
  player: PlayerState,
  item: ItemDef,
  state?: EquipmentInstanceState | null
): { eligible: boolean; reasons: string[] } {
  const res = canEquipItem(player, item, { durability: state?.durability });
  return { eligible: res.ok, reasons: res.reasons };
}

function rowsToCoreStats(rows: ReturnType<typeof computeItemStatBreakdown>): Partial<CoreStats> {
  const out: Partial<CoreStats> = {};
  for (const r of rows) {
    if (r.isBroken) continue;
    out[r.key] = (out[r.key] ?? 0) + r.total;
  }
  return out;
}

export function evaluateEquipmentPower(
  item: ItemDef,
  state?: EquipmentInstanceState | null,
  player?: PlayerState
): EquipmentScoreBreakdown {
  const breakdownRows = computeItemStatBreakdown(item, state ?? null);
  const isBroken = Boolean(state && state.durability <= 0);
  const statScore = scoreCoreMap(rowsToCoreStats(breakdownRows));
  const extendedScore = isBroken ? 0 : scoreExtMap(item.extendedStats);
  const specialScore = isBroken ? 0 : scoreSpecialEffects(item.specialEffects);
  let synergyScore = 0;

  if (player) {
    const root = SPIRIT_ROOT_MAP[player.spiritRootId];
    const tech = TECHNIQUE_MAP[player.activeTechniqueId];
    if (item.element && item.element !== 'Vô') {
      if (root?.elements.includes(item.element)) synergyScore += 10;
      if (tech?.element === item.element) synergyScore += 8;
    }
  }

  const unifiedQualityMult = getQualityMeta(resolveEffectiveGradeAndQuality(item).quality).statMult;
  const qualityMult = item.equipmentQuality9 ? QUALITY_9_META[item.equipmentQuality9]?.statMult ?? unifiedQualityMult : unifiedQualityMult;
  const eligibility = player
    ? isEligibleForAutoEquip(player, item, state)
    : { eligible: !item.completeness || item.completeness === 'complete', reasons: [] };

  const totalScore = Math.max(0, Math.round((statScore + extendedScore + specialScore + synergyScore) * 10) / 10);
  return {
    totalScore,
    statScore: Math.round(statScore * 10) / 10,
    extendedScore: Math.round(extendedScore * 10) / 10,
    specialScore: Math.round(specialScore * 10) / 10,
    synergyScore: Math.round(synergyScore * 10) / 10,
    qualityMult,
    eligible: eligibility.eligible,
    reasons: eligibility.reasons,
  };
}

export function resolveBestSlotForEquipment(player: PlayerState, item: ItemDef): EquipSlot | null {
  if (!item.equipSlot) return null;
  if (
    item.acceptDualRing ||
    item.equipSlot === 'ring_left' ||
    item.equipSlot === 'ring_right'
  ) {
    if (!player.equipped.ring_left && !player.equippedForged?.ring_left) return 'ring_left';
    if (!player.equipped.ring_right && !player.equippedForged?.ring_right) return 'ring_right';
    const leftId = player.equipped.ring_left;
    const rightId = player.equipped.ring_right;
    const leftScore = leftId && ITEM_MAP[leftId]
      ? evaluateEquipmentPower(ITEM_MAP[leftId], getEquipmentInstanceState(player, 'ring_left', leftId), player).totalScore
      : Number.MAX_SAFE_INTEGER;
    const rightScore = rightId && ITEM_MAP[rightId]
      ? evaluateEquipmentPower(ITEM_MAP[rightId], getEquipmentInstanceState(player, 'ring_right', rightId), player).totalScore
      : Number.MAX_SAFE_INTEGER;
    return leftScore <= rightScore ? 'ring_left' : 'ring_right';
  }
  return item.equipSlot;
}

export function compareEquipmentCandidates(
  player: PlayerState,
  candidateItemId: string,
  targetSlot?: EquipSlot
): EquipmentComparisonResult | null {
  const item = ITEM_MAP[candidateItemId];
  if (!item || !item.equipSlot) return null;
  const slot = targetSlot && canEquipItemInSlot(item, targetSlot)
    ? targetSlot
    : resolveBestSlotForEquipment(player, item);
  if (!slot) return null;

  const candidateScore = evaluateEquipmentPower(item, null, player);
  const currentForgedUid = player.equippedForged?.[slot];
  const currentForged = currentForgedUid
    ? (player.forgedEquipments ?? []).find((f) => f.uid === currentForgedUid)
    : undefined;
  const currentItemId = currentForged ? null : (player.equipped[slot] ?? null);
  const currentDef = currentItemId ? ITEM_MAP[currentItemId] : undefined;
  const currentState = currentItemId && currentDef
    ? getEquipmentInstanceState(player, slot, currentItemId)
    : null;

  let currentScoreVal = 0;
  let currentStats: Partial<CoreStats> = {};
  let currentSpecials: EquipmentSpecialEffect[] = [];

  if (currentForged) {
    currentStats = currentForged.durability > 0 ? currentForged.statBonus : {};
    currentScoreVal = Math.round(scoreCoreMap(currentStats) * 10) / 10;
  } else if (currentDef) {
    const curEval = evaluateEquipmentPower(currentDef, currentState, player);
    currentScoreVal = curEval.totalScore;
    currentStats = rowsToCoreStats(computeItemStatBreakdown(currentDef, currentState));
    currentSpecials = currentDef.specialEffects ?? [];
  }

  const candStats = rowsToCoreStats(computeItemStatBreakdown(item, null));
  const statDeltas: Partial<Record<keyof CoreStats, number>> = {};
  const keys: Array<keyof CoreStats> = ['maxHp', 'maxMp', 'atk', 'def', 'spd', 'spiritSense', 'comprehension', 'rootBone', 'luck'];
  for (const k of keys) {
    const d = (candStats[k] ?? 0) - (currentStats[k] ?? 0);
    if (d !== 0) statDeltas[k] = d;
  }

  const candLabels = (item.specialEffects ?? []).map((s) => s.label);
  const curLabels = currentSpecials.map((s) => s.label);
  const gainedSpecialLabels = candLabels.filter((l) => !curLabels.includes(l));
  const lostSpecialLabels = curLabels.filter((l) => !candLabels.includes(l));

  const scoreDelta = Math.round((candidateScore.totalScore - currentScoreVal) * 10) / 10;
  const powerGainPct = currentScoreVal > 0 ? Math.round((scoreDelta / currentScoreVal) * 100) : candidateScore.totalScore > 0 ? 100 : 0;
  const isStronger = scoreDelta > 0;
  // Auto-equip guard: do not recommend if losing important special effect or breaking an active set milestone
  const setBreak = checkSetBonusBreakRisk(player, slot, candidateItemId);
  const blockReasons = [...candidateScore.reasons];
  if (setBreak.breaksMilestone) {
    blockReasons.push(
      `Thay thế sẽ phá mốc (${setBreak.lostRequiredPieces} món) bộ ${setBreak.setName}: ${setBreak.lostMilestoneName}.`
    );
  }
  const hasHighRiskLoss = lostSpecialLabels.length > 0 && scoreDelta < 18;
  const recommended = candidateScore.eligible && isStronger && !hasHighRiskLoss && !setBreak.breaksMilestone;

  return {
    candidateItemId,
    targetSlot: slot,
    currentItemId,
    currentIsForged: Boolean(currentForged),
    candidateScore,
    currentScore: currentScoreVal,
    scoreDelta,
    powerGainPct,
    isStronger,
    recommended,
    statDeltas,
    lostSpecialLabels,
    gainedSpecialLabels,
    blockReasons,
  };
}

export function findAutoEquipRecommendation(
  player: PlayerState,
  itemId: string
): EquipmentComparisonResult | null {
  if (!player.autoEquipStrongest) return null;
  const cmp = compareEquipmentCandidates(player, itemId);
  if (!cmp || !cmp.recommended) return null;
  // Never auto-replace forged heirloom equipment automatically
  if (cmp.currentIsForged) return null;
  return cmp;
}

/**
 * Collects bounded, non-stacking (per stackGroup) special effects from all
 * active worn equipment (durability > 0) and active/secondary techniques.
 */
export function collectActiveSpecialEffects(player: PlayerState): AggregatedEquipmentSpecials {
  const grouped = new Map<string, { kind: EquipmentSpecialEffect['kind']; value: number; label: string }>();
  const ungrouped: EquipmentSpecialEffect[] = [];

  for (const [slotKey, itemId] of Object.entries(player.equipped)) {
    if (!itemId) continue;
    const def = ITEM_MAP[itemId];
    if (!def || !def.specialEffects || def.specialEffects.length === 0) continue;
    if (def.completeness && def.completeness !== 'complete') continue;
    const slot = slotKey as EquipSlot;
    const st = getEquipmentInstanceState(player, slot, itemId);
    if (st.durability <= 0) continue;
    for (const fx of def.specialEffects) {
      if (fx.stackGroup) {
        const prev = grouped.get(fx.stackGroup);
        if (!prev || fx.value > prev.value) {
          grouped.set(fx.stackGroup, { kind: fx.kind, value: fx.value, label: fx.label });
        }
      } else {
        ungrouped.push(fx);
      }
    }
  }

  let reflectPct = 0;
  let dmgReductionPct = 0;
  let bossDmgPct = 0;
  let lowHpDmgPct = 0;
  let counterBonusPct = 0;
  let breakthroughBonusPct = 0;
  let enlightenmentBonusPct = 0;
  const activeLabels: string[] = [];

  const apply = (kind: EquipmentSpecialEffect['kind'], value: number, label: string) => {
    activeLabels.push(label);
    switch (kind) {
      case 'reflect':
        reflectPct += value;
        break;
      case 'dmg_reduction':
        dmgReductionPct += value;
        break;
      case 'boss_dmg':
        bossDmgPct += value;
        break;
      case 'low_hp_dmg':
        lowHpDmgPct += value;
        break;
      case 'counter_bonus':
        counterBonusPct += value;
        break;
      case 'breakthrough_bonus':
        breakthroughBonusPct += value;
        break;
      case 'enlightenment_bonus':
        enlightenmentBonusPct += value;
        break;
      default:
        break;
    }
  };

  for (const v of grouped.values()) apply(v.kind, v.value, v.label);
  for (const fx of ungrouped) apply(fx.kind, fx.value, fx.label);

  // Merge active & secondary technique specialMeta (non-stacking with cap)
  const techIds = [
    player.activeTechniqueId,
    ...(player.secondaryTechniqueIds ?? []),
    ...(player.activeSecretArtId ? [player.activeSecretArtId] : []),
  ];
  const seenTech = new Set<string>();
  for (const tid of techIds) {
    if (!tid || seenTech.has(tid)) continue;
    seenTech.add(tid);
    const tech = TECHNIQUE_MAP[tid];
    const sm = tech?.specialMeta;
    if (!sm) continue;
    if (sm.reflectPct) reflectPct += sm.reflectPct;
    if (sm.dmgReductionPct) dmgReductionPct += sm.dmgReductionPct;
    if (sm.bossDmgPct) bossDmgPct += sm.bossDmgPct;
    if (sm.lowHpDmgPct) lowHpDmgPct += sm.lowHpDmgPct;
    if (sm.breakthroughBonusPct) breakthroughBonusPct += sm.breakthroughBonusPct;
    if (sm.enlightenmentGainPct) enlightenmentBonusPct += sm.enlightenmentGainPct;
  }

  // Merge active Equipment Set special effects (bounded caps)
  const setAgg = computeActiveEquipmentSetBonuses(player);
  if (setAgg.dmgReductionPct > 0) dmgReductionPct += setAgg.dmgReductionPct;
  if (setAgg.bossDmgPct > 0) bossDmgPct += setAgg.bossDmgPct;
  if (setAgg.breakthroughBonusPct > 0) breakthroughBonusPct += setAgg.breakthroughBonusPct;
  for (const s of setAgg.activeSets) {
    for (const ms of s.activeMilestones) {
      activeLabels.push(`[Bộ ${s.setDef.name} ${ms.requiredPieces}] ${ms.name}`);
    }
  }

  return {
    reflectPct: Math.min(28, Math.round(reflectPct)),
    dmgReductionPct: Math.min(40, Math.round(dmgReductionPct)),
    bossDmgPct: Math.min(45, Math.round(bossDmgPct)),
    lowHpDmgPct: Math.min(40, Math.round(lowHpDmgPct)),
    counterBonusPct: Math.min(45, Math.round(counterBonusPct)),
    breakthroughBonusPct: Math.min(22, Math.round(breakthroughBonusPct)),
    enlightenmentBonusPct: Math.min(60, Math.round(enlightenmentBonusPct)),
    activeLabels,
  };
}

export function getEquipSlotShortName(slot: EquipSlot): string {
  return EQUIP_SLOT_META[slot]?.shortLabel ?? slot;
}
