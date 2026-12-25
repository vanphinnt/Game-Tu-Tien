import type { EquipmentQuality9, ItemQuality } from '../../types/game';
import type {
  ItemGrade,
  MainItemQuality,
  OrdinaryItemQuality,
  QualityMetaEntry,
  UnifiedItemQuality,
} from '../../types/item';
import { CANONICAL_GRADE_META } from './itemGradeConfig';

export const ORDINARY_QUALITY_ORDER: OrdinaryItemQuality[] = ['ordinary', 'refined'];
export const MAIN_QUALITY_ORDER: MainItemQuality[] = ['low', 'mid', 'high', 'extreme'];

export const UNIFIED_QUALITY_META: Record<UnifiedItemQuality, QualityMetaEntry> = {
  ordinary: {
    id: 'ordinary',
    label: 'Thường',
    shortLabel: 'Thường',
    statMult: 1.0,
    potencyMult: 1.0,
    durabilityMult: 1.0,
    priceMult: 1.0,
    craftCostMult: 1.0,
    toxinMult: 1.0,
    affixBonusChance: 0,
    enhanceCapBonus: 0,
    color: '#b8ad9b',
  },
  refined: {
    id: 'refined',
    label: 'Tinh luyện',
    shortLabel: 'Tinh luyện',
    statMult: 1.15,
    potencyMult: 1.12,
    durabilityMult: 1.15,
    priceMult: 1.25,
    craftCostMult: 1.15,
    toxinMult: 0.85,
    affixBonusChance: 0.08,
    enhanceCapBonus: 1,
    color: '#d6ccb8',
  },
  low: {
    id: 'low',
    label: 'Hạ phẩm',
    shortLabel: 'Hạ',
    statMult: 0.9,
    potencyMult: 0.88,
    durabilityMult: 0.9,
    priceMult: 0.85,
    craftCostMult: 0.88,
    toxinMult: 1.3,
    affixBonusChance: 0,
    enhanceCapBonus: 0,
    color: '#9d8e76',
  },
  mid: {
    id: 'mid',
    label: 'Trung phẩm',
    shortLabel: 'Trung',
    statMult: 1.0,
    potencyMult: 1.0,
    durabilityMult: 1.0,
    priceMult: 1.0,
    craftCostMult: 1.0,
    toxinMult: 1.0,
    affixBonusChance: 0.05,
    enhanceCapBonus: 1,
    color: '#c8ba9f',
  },
  high: {
    id: 'high',
    label: 'Thượng phẩm',
    shortLabel: 'Thượng',
    statMult: 1.16,
    potencyMult: 1.2,
    durabilityMult: 1.15,
    priceMult: 1.35,
    craftCostMult: 1.22,
    toxinMult: 0.65,
    affixBonusChance: 0.14,
    enhanceCapBonus: 2,
    color: '#4fd1b0',
  },
  extreme: {
    id: 'extreme',
    label: 'Cực phẩm',
    shortLabel: 'Cực',
    statMult: 1.32,
    potencyMult: 1.42,
    durabilityMult: 1.3,
    priceMult: 1.75,
    craftCostMult: 1.45,
    toxinMult: 0,
    affixBonusChance: 0.25,
    enhanceCapBonus: 3,
    color: '#f2d99b',
  },
};

export function getAllowedQualitiesForGrade(grade: ItemGrade): UnifiedItemQuality[] {
  return grade === 'pham' ? ORDINARY_QUALITY_ORDER : MAIN_QUALITY_ORDER;
}

export function normalizeQualityForGrade(
  grade: ItemGrade,
  quality?: UnifiedItemQuality
): UnifiedItemQuality {
  if (grade === 'pham') {
    if (quality === 'ordinary' || quality === 'refined') return quality;
    if (quality === 'high' || quality === 'extreme') return 'refined';
    return 'ordinary';
  }
  if (quality === 'low' || quality === 'mid' || quality === 'high' || quality === 'extreme') {
    return quality;
  }
  if (quality === 'refined') return 'high';
  return 'mid';
}

export function mapLegacyItemQualityToUnified(
  q?: ItemQuality,
  grade: ItemGrade = 'hoang'
): UnifiedItemQuality {
  if (grade === 'pham') {
    if (q === 'thuong_pham' || q === 'cuc_pham' || q === 'hoan_my') return 'refined';
    return 'ordinary';
  }
  switch (q) {
    case 'ha_pham':
      return 'low';
    case 'trung_pham':
      return 'mid';
    case 'thuong_pham':
      return 'high';
    case 'cuc_pham':
    case 'hoan_my':
      return 'extreme';
    default:
      return 'mid';
  }
}

export function mapUnifiedToLegacyItemQuality(q: UnifiedItemQuality): ItemQuality {
  switch (q) {
    case 'ordinary':
      return 'ha_pham';
    case 'refined':
      return 'trung_pham';
    case 'low':
      return 'ha_pham';
    case 'mid':
      return 'trung_pham';
    case 'high':
      return 'thuong_pham';
    case 'extreme':
      return 'cuc_pham';
  }
}

export function mapSubGradeToUnifiedQuality(
  subGrade?: 'ha' | 'trung' | 'thuong' | 'cuc',
  grade: ItemGrade = 'hoang'
): UnifiedItemQuality {
  if (grade === 'pham') {
    return subGrade === 'thuong' || subGrade === 'cuc' ? 'refined' : 'ordinary';
  }
  switch (subGrade) {
    case 'ha':
      return 'low';
    case 'trung':
      return 'mid';
    case 'thuong':
      return 'high';
    case 'cuc':
      return 'extreme';
    default:
      return 'mid';
  }
}

export function mapQuality9ToUnifiedQuality(
  q9?: EquipmentQuality9,
  grade: ItemGrade = 'hoang'
): UnifiedItemQuality {
  if (grade === 'pham') {
    return q9 === 'ha_pham' || q9 === 'trung_pham' || q9 === 'thuong_pham' ? 'refined' : 'ordinary';
  }
  switch (q9) {
    case 'pham_pham':
    case 'ha_pham':
      return 'low';
    case 'trung_pham':
    case 'linh_khi':
      return 'mid';
    case 'thuong_pham':
    case 'bao_khi':
      return 'high';
    case 'cuc_pham':
    case 'dao_khi':
    case 'tien_khi':
      return 'extreme';
    default:
      return 'mid';
  }
}

export function getQualityOrderRank(q?: UnifiedItemQuality): number {
  switch (q) {
    case 'ordinary':
      return 0;
    case 'refined':
      return 1;
    case 'low':
      return 0;
    case 'mid':
      return 1;
    case 'high':
      return 2;
    case 'extreme':
      return 3;
    default:
      return 1;
  }
}

export function getQualityMeta(quality: UnifiedItemQuality): QualityMetaEntry {
  return UNIFIED_QUALITY_META[quality] ?? UNIFIED_QUALITY_META.mid;
}

export function formatUnifiedGradeQualityLabel(
  grade: ItemGrade,
  quality: UnifiedItemQuality
): string {
  const g = CANONICAL_GRADE_META[grade] ?? CANONICAL_GRADE_META.pham;
  const q = UNIFIED_QUALITY_META[normalizeQualityForGrade(grade, quality)];
  return `${g.label} · ${q.label}`;
}
