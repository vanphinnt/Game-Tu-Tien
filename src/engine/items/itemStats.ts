import {
  EQUIP_SLOT_ORDER,
  EQUIPMENT_HIDDEN_AFFIX_MAP,
  QUALITY_9_META,
  SOCKETABLE_STONE_MAP,
} from '../../data/equipmentData';
import { ITEM_MAP } from '../../data/gameData';
import { resolveItemGradeAndQuality } from '../../data/items/itemRegistry';
import {
  formatUnifiedGradeQualityLabel,
  getQualityMeta,
  mapLegacyItemQualityToUnified,
  normalizeQualityForGrade,
} from '../../data/items/itemQualityConfig';
import type {
  CoreStats,
  EquipmentInstanceState,
  ExtendedStats,
  ItemDef,
  ItemQuality,
  PlayerState,
} from '../../types/game';
import type { ItemGrade, UnifiedItemQuality } from '../../types/item';

export interface UnifiedStatBreakdownRow {
  key: keyof CoreStats;
  label: string;
  base: number;
  enhanceBonus: number;
  refineBonus: number;
  gemBonus: number;
  affixBonus: number;
  total: number;
  isBroken?: boolean;
}

const CORE_STAT_LABELS: Partial<Record<keyof CoreStats, string>> = {
  atk: 'Công kích',
  def: 'Phòng ngự',
  maxHp: 'Sinh mệnh',
  maxMp: 'Linh lực',
  spd: 'Tốc độ',
  spiritSense: 'Thần thức',
  comprehension: 'Ngộ tính',
  rootBone: 'Căn cốt',
  luck: 'Khí vận',
};

const CORE_STAT_ORDER: Array<keyof CoreStats> = [
  'atk',
  'def',
  'maxHp',
  'maxMp',
  'spd',
  'spiritSense',
  'comprehension',
  'rootBone',
  'luck',
];

function isLegacyItemQuality(q: UnifiedItemQuality | ItemQuality): q is ItemQuality {
  return (
    q === 'ha_pham' ||
    q === 'trung_pham' ||
    q === 'thuong_pham' ||
    q === 'cuc_pham' ||
    q === 'hoan_my'
  );
}

export function resolveEffectiveGradeAndQuality(
  item: Pick<ItemDef, 'grade' | 'quality' | 'subGrade' | 'equipmentQuality9' | 'rarity' | 'minRealm'>,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): { grade: ItemGrade; quality: UnifiedItemQuality } {
  const base = resolveItemGradeAndQuality(item);
  if (!overrideQuality) return base;
  const mapped = isLegacyItemQuality(overrideQuality)
    ? mapLegacyItemQualityToUnified(overrideQuality, base.grade)
    : normalizeQualityForGrade(base.grade, overrideQuality);
  return { grade: base.grade, quality: mapped };
}

export function getItemGradeQualityBadge(
  item: Pick<ItemDef, 'grade' | 'quality' | 'subGrade' | 'equipmentQuality9' | 'rarity' | 'minRealm'>,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): string {
  const { grade, quality } = resolveEffectiveGradeAndQuality(item, overrideQuality);
  return formatUnifiedGradeQualityLabel(grade, quality);
}

/**
 * Single source of truth for quality-adjusted base equipment stats (NO double multiplication).
 * Static items in ALL_ITEMS already carry stats aligned with their default grade/quality (`statsPreScaled !== false`),
 * so base stats are returned unchanged unless an explicit `overrideQuality` or unscaled template is supplied.
 */
export function getEffectiveItemBaseStats(
  item: ItemDef,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): Partial<CoreStats> {
  if (!item.statBonus) return {};
  if (!overrideQuality && item.statsPreScaled !== false) {
    return { ...item.statBonus };
  }
  const { grade, quality: baseQ } = resolveItemGradeAndQuality(item);
  const { quality: targetQ } = resolveEffectiveGradeAndQuality(item, overrideQuality);
  const baseMult = item.statsPreScaled !== false ? getQualityMeta(baseQ).statMult : 1.0;
  const targetMult = getQualityMeta(targetQ).statMult;
  if (Math.abs(baseMult - targetMult) < 1e-6 && item.statsPreScaled !== false) {
    return { ...item.statBonus };
  }
  const ratio = targetMult / Math.max(0.5, baseMult);
  const scaled: Partial<CoreStats> = {};
  for (const key of CORE_STAT_ORDER) {
    const val = item.statBonus[key];
    if (typeof val === 'number' && val !== 0) {
      scaled[key] = Math.max(1, Math.round(val * ratio));
    }
  }
  if (grade === 'pham' && !overrideQuality && item.statsPreScaled !== false) {
    return { ...item.statBonus };
  }
  return scaled;
}

export function getEffectivePillPotencyMult(
  item: Pick<ItemDef, 'grade' | 'quality' | 'subGrade' | 'equipmentQuality9' | 'rarity' | 'minRealm'>,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): number {
  if (overrideQuality === 'hoan_my') {
    return 1.75;
  }
  const { quality } = resolveEffectiveGradeAndQuality(item, overrideQuality);
  return getQualityMeta(quality).potencyMult;
}

export function getEffectiveItemPrice(
  item: ItemDef,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): number {
  const basePrice = item.basePrice ?? item.price;
  if (!overrideQuality) return Math.max(1, Math.round(basePrice));
  const { quality: baseQ } = resolveItemGradeAndQuality(item);
  const { quality: targetQ } = resolveEffectiveGradeAndQuality(item, overrideQuality);
  const baseMult = item.statsPreScaled !== false ? getQualityMeta(baseQ).priceMult : 1.0;
  const targetMult = getQualityMeta(targetQ).priceMult;
  return Math.max(1, Math.round(basePrice * (targetMult / Math.max(0.5, baseMult))));
}

export function getEffectiveCraftCostMult(
  item: Pick<ItemDef, 'grade' | 'quality' | 'subGrade' | 'equipmentQuality9' | 'rarity' | 'minRealm'>,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): number {
  const { quality } = resolveEffectiveGradeAndQuality(item, overrideQuality);
  return getQualityMeta(quality).craftCostMult;
}

export function getEffectiveMaxDurability(
  item: ItemDef,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): number {
  const baseDur = item.maxDurability ?? 100;
  if (!overrideQuality && item.statsPreScaled !== false) {
    return baseDur;
  }
  const { quality: baseQ } = resolveItemGradeAndQuality(item);
  const { quality: targetQ } = resolveEffectiveGradeAndQuality(item, overrideQuality);
  const baseMult = item.statsPreScaled !== false ? getQualityMeta(baseQ).durabilityMult : 1.0;
  const targetMult = getQualityMeta(targetQ).durabilityMult;
  return Math.max(20, Math.round(baseDur * (targetMult / Math.max(0.5, baseMult))));
}

export function getEffectiveEnhanceCap(item: ItemDef, fallbackMax = 12): number {
  if (item.equipmentQuality9 && QUALITY_9_META[item.equipmentQuality9]) {
    return QUALITY_9_META[item.equipmentQuality9].enhanceCap;
  }
  const { grade, quality } = resolveEffectiveGradeAndQuality(item);
  const gradeBase = grade === 'pham' ? 4 : grade === 'hoang' ? 6 : grade === 'huyen' ? 8 : grade === 'dia' ? 9 : 10;
  return Math.min(fallbackMax, gradeBase + getQualityMeta(quality).enhanceCapBonus);
}

export function getEffectiveHiddenAffixChance(item: ItemDef): number {
  const { grade, quality } = resolveEffectiveGradeAndQuality(item);
  const base = grade === 'pham' ? 0.05 : grade === 'hoang' ? 0.15 : grade === 'huyen' ? 0.3 : 0.45;
  return Math.min(0.95, base + getQualityMeta(quality).affixBonusChance);
}

function addCoreStatsLocal(target: Partial<CoreStats>, src?: Partial<CoreStats>, mult = 1): void {
  if (!src) return;
  if (src.maxHp) target.maxHp = (target.maxHp ?? 0) + Math.round(src.maxHp * mult);
  if (src.maxMp) target.maxMp = (target.maxMp ?? 0) + Math.round(src.maxMp * mult);
  if (src.atk) target.atk = (target.atk ?? 0) + Math.round(src.atk * mult);
  if (src.def) target.def = (target.def ?? 0) + Math.round(src.def * mult);
  if (src.spd) target.spd = (target.spd ?? 0) + Math.round(src.spd * mult);
  if (src.spiritSense) target.spiritSense = (target.spiritSense ?? 0) + Math.round(src.spiritSense * mult);
  if (src.comprehension) target.comprehension = (target.comprehension ?? 0) + Math.round(src.comprehension * mult);
  if (src.rootBone) target.rootBone = (target.rootBone ?? 0) + Math.round(src.rootBone * mult);
  if (src.luck) target.luck = (target.luck ?? 0) + Math.round(src.luck * mult);
}

export function addExtendedStatsLocal(target: ExtendedStats, src?: ExtendedStats): void {
  if (!src) return;
  target.accPct = (target.accPct ?? 0) + (src.accPct ?? 0);
  target.evaPct = (target.evaPct ?? 0) + (src.evaPct ?? 0);
  target.critPct = (target.critPct ?? 0) + (src.critPct ?? 0);
  target.critResPct = (target.critResPct ?? 0) + (src.critResPct ?? 0);
  target.armorPenPct = (target.armorPenPct ?? 0) + (src.armorPenPct ?? 0);
  target.statusResPct = (target.statusResPct ?? 0) + (src.statusResPct ?? 0);
  target.lifestealPct = (target.lifestealPct ?? 0) + (src.lifestealPct ?? 0);
  target.mpDrainPct = (target.mpDrainPct ?? 0) + (src.mpDrainPct ?? 0);
  target.skillDmgPct = (target.skillDmgPct ?? 0) + (src.skillDmgPct ?? 0);
  target.elementDmgPct = (target.elementDmgPct ?? 0) + (src.elementDmgPct ?? 0);
  target.beastDmgPct = (target.beastDmgPct ?? 0) + (src.beastDmgPct ?? 0);
  target.tribulationResistPct = (target.tribulationResistPct ?? 0) + (src.tribulationResistPct ?? 0);
  target.pillEffPct = (target.pillEffPct ?? 0) + (src.pillEffPct ?? 0);
  target.detectPct = (target.detectPct ?? 0) + (src.detectPct ?? 0);
  target.cultivationPct = (target.cultivationPct ?? 0) + (src.cultivationPct ?? 0);
  target.beastStatPct = (target.beastStatPct ?? 0) + (src.beastStatPct ?? 0);
  target.magPenPct = (target.magPenPct ?? 0) + (src.magPenPct ?? 0);
  target.critDmgPct = (target.critDmgPct ?? 0) + (src.critDmgPct ?? 0);
  target.elementResPct = (target.elementResPct ?? 0) + (src.elementResPct ?? 0);
  target.hpRegenFlat = (target.hpRegenFlat ?? 0) + (src.hpRegenFlat ?? 0);
  target.mpRegenFlat = (target.mpRegenFlat ?? 0) + (src.mpRegenFlat ?? 0);
}

/**
 * Exact 1:1 shared stat breakdown matching computeEquipmentBonuses with ZERO rounding drift.
 */
export function computeItemStatBreakdownShared(
  item: ItemDef,
  inst?: EquipmentInstanceState | null,
  overrideQuality?: UnifiedItemQuality | ItemQuality
): UnifiedStatBreakdownRow[] {
  const baseMap = getEffectiveItemBaseStats(item, overrideQuality);
  const enhanceLevel = inst?.enhanceLevel ?? 0;
  const refineLevel = inst?.refineLevel ?? 0;
  const enhanceMult = 1 + enhanceLevel * 0.08 + refineLevel * 0.1;
  const isBroken = Boolean(inst && inst.durability <= 0);

  const gemStats: Partial<CoreStats> = {};
  if (inst?.socketedStoneId) {
    const stone = SOCKETABLE_STONE_MAP[inst.socketedStoneId];
    if (stone?.socketStoneStats) {
      addCoreStatsLocal(gemStats, stone.socketStoneStats, 1);
    }
  }

  const affixStats: Partial<CoreStats> = {};
  if (inst?.appraised && inst.hiddenAffixIds.length > 0) {
    for (const affId of inst.hiddenAffixIds) {
      const aff = EQUIPMENT_HIDDEN_AFFIX_MAP[affId];
      if (aff?.statBonus) {
        addCoreStatsLocal(affixStats, aff.statBonus, 1);
      }
    }
  }

  const rows: UnifiedStatBreakdownRow[] = [];
  for (const key of CORE_STAT_ORDER) {
    const base = baseMap[key] ?? 0;
    const gemBonus = gemStats[key] ?? 0;
    const affixBonus = affixStats[key] ?? 0;
    if (!base && !gemBonus && !affixBonus) continue;

    const scaledER = Math.round(base * enhanceMult);
    const enhanceBonus =
      enhanceLevel > 0
        ? refineLevel === 0
          ? scaledER - base
          : Math.round(base * enhanceLevel * 0.08)
        : 0;
    const refineBonus = refineLevel > 0 ? scaledER - base - enhanceBonus : 0;
    const total = base + enhanceBonus + refineBonus + gemBonus + affixBonus;

    rows.push({
      key,
      label: CORE_STAT_LABELS[key] ?? key,
      base,
      enhanceBonus,
      refineBonus,
      gemBonus,
      affixBonus,
      total,
      isBroken,
    });
  }
  return rows;
}

export function computeEquipmentBonusesShared(
  player: PlayerState,
  resolveInstance: (player: PlayerState, slot: (typeof EQUIP_SLOT_ORDER)[number], itemId: string) => EquipmentInstanceState,
  createEmptyExt: () => ExtendedStats
): {
  stats: Partial<CoreStats>;
  extended: ExtendedStats;
} {
  const stats: Partial<CoreStats> = {};
  const extended = createEmptyExt();

  for (const slot of EQUIP_SLOT_ORDER) {
    const itemId = player.equipped[slot];
    if (!itemId) continue;
    const item = ITEM_MAP[itemId];
    if (!item) continue;

    const inst = resolveInstance(player, slot, itemId);
    if (inst.durability <= 0) continue;

    const baseMap = getEffectiveItemBaseStats(item);
    const enhanceMult = 1 + inst.enhanceLevel * 0.08 + inst.refineLevel * 0.1;
    addCoreStatsLocal(stats, baseMap, enhanceMult);
    addExtendedStatsLocal(extended, item.extendedStats);

    if (inst.socketedStoneId) {
      const stone = SOCKETABLE_STONE_MAP[inst.socketedStoneId];
      if (stone) {
        addCoreStatsLocal(stats, stone.socketStoneStats, 1);
        addExtendedStatsLocal(extended, stone.socketStoneExtended);
      }
    }

    if (inst.appraised && inst.hiddenAffixIds.length > 0) {
      for (const affId of inst.hiddenAffixIds) {
        const aff = EQUIPMENT_HIDDEN_AFFIX_MAP[affId];
        if (!aff) continue;
        addCoreStatsLocal(stats, aff.statBonus, 1);
        addExtendedStatsLocal(extended, aff.extended);
      }
    }
  }

  return { stats, extended };
}
