// ============================================================================
// CANONICAL XIANXIA GRADE / TIER SYSTEM
// Phàm cấp -> Hoàng / Huyền / Địa / Thiên (Hạ - Trung - Thượng - Cực)
// -> Thánh cấp / Thần cấp / Tiên cấp
// ============================================================================

import type { EquipmentQuality9, Rarity } from '../types/game';
import type { ItemGrade } from '../types/item';
import { CANONICAL_GRADE_META, resolveCanonicalGrade } from './items/itemGradeConfig';

export type GradeTier =
  | 'pham'
  | 'hoang'
  | 'huyen'
  | 'dia'
  | 'thien'
  | 'thanh'
  | 'than'
  | 'tien';

export type SubGrade = 'ha' | 'trung' | 'thuong' | 'cuc';

export interface GradeTierMeta {
  id: GradeTier;
  label: string;
  shortLabel: string;
  legacyRarity: Rarity;
  color: string;
  bgColor: string;
  borderColor: string;
  hasSubGrade: boolean;
  /** Baseline recommended cultivation realm index (0..8) */
  minRealm: number;
  /** Visual rank order 0..7 */
  order: number;
}

export const GRADE_TIER_ORDER: GradeTier[] = [
  'pham',
  'hoang',
  'huyen',
  'dia',
  'thien',
  'thanh',
  'than',
  'tien',
];

export const SUB_GRADE_ORDER: SubGrade[] = ['ha', 'trung', 'thuong', 'cuc'];

export const SUB_GRADE_LABEL: Record<SubGrade, string> = {
  ha: 'Hạ',
  trung: 'Trung',
  thuong: 'Thượng',
  cuc: 'Cực',
};

export const SUB_GRADE_MULT: Record<SubGrade, number> = {
  ha: 0.92,
  trung: 1.0,
  thuong: 1.12,
  cuc: 1.25,
};

export const GRADE_TIER_META: Record<GradeTier, GradeTierMeta> = {
  pham: {
    id: 'pham',
    label: 'Phàm cấp',
    shortLabel: 'Phàm',
    legacyRarity: 'Phàm',
    color: '#b8ad9b',
    bgColor: 'rgba(184, 173, 155, 0.12)',
    borderColor: 'rgba(184, 173, 155, 0.42)',
    hasSubGrade: false,
    minRealm: 0,
    order: 0,
  },
  hoang: {
    id: 'hoang',
    label: 'Hoàng cấp',
    shortLabel: 'Hoàng',
    legacyRarity: 'Hoàng',
    color: '#eab308',
    bgColor: 'rgba(234, 179, 8, 0.12)',
    borderColor: 'rgba(234, 179, 8, 0.48)',
    hasSubGrade: true,
    minRealm: 1,
    order: 1,
  },
  huyen: {
    id: 'huyen',
    label: 'Huyền cấp',
    shortLabel: 'Huyền',
    legacyRarity: 'Huyền',
    color: '#2dd4bf',
    bgColor: 'rgba(45, 212, 191, 0.12)',
    borderColor: 'rgba(45, 212, 191, 0.48)',
    hasSubGrade: true,
    minRealm: 2,
    order: 2,
  },
  dia: {
    id: 'dia',
    label: 'Địa cấp',
    shortLabel: 'Địa',
    legacyRarity: 'Địa',
    color: '#38bdf8',
    bgColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.48)',
    hasSubGrade: true,
    minRealm: 3,
    order: 3,
  },
  thien: {
    id: 'thien',
    label: 'Thiên cấp',
    shortLabel: 'Thiên',
    legacyRarity: 'Thiên',
    color: '#fb923c',
    bgColor: 'rgba(251, 146, 60, 0.14)',
    borderColor: 'rgba(251, 146, 60, 0.52)',
    hasSubGrade: true,
    minRealm: 5,
    order: 4,
  },
  thanh: {
    id: 'thanh',
    label: 'Thánh cấp',
    shortLabel: 'Thánh',
    legacyRarity: 'Tiên',
    color: '#e879f9',
    bgColor: 'rgba(232, 121, 249, 0.14)',
    borderColor: 'rgba(232, 121, 249, 0.52)',
    hasSubGrade: false,
    minRealm: 6,
    order: 5,
  },
  than: {
    id: 'than',
    label: 'Thần cấp',
    shortLabel: 'Thần',
    legacyRarity: 'Tiên',
    color: '#f87171',
    bgColor: 'rgba(248, 113, 113, 0.15)',
    borderColor: 'rgba(248, 113, 113, 0.55)',
    hasSubGrade: false,
    minRealm: 7,
    order: 6,
  },
  tien: {
    id: 'tien',
    label: 'Tiên cấp',
    shortLabel: 'Tiên',
    legacyRarity: 'Tiên',
    color: '#fde68a',
    bgColor: 'rgba(253, 230, 138, 0.16)',
    borderColor: 'rgba(253, 230, 138, 0.62)',
    hasSubGrade: false,
    minRealm: 8,
    order: 7,
  },
};

export const QUALITY9_FOR_TIER_SUB: Record<GradeTier, Record<SubGrade, EquipmentQuality9>> = {
  pham: { ha: 'pham_pham', trung: 'pham_pham', thuong: 'ha_pham', cuc: 'ha_pham' },
  hoang: { ha: 'ha_pham', trung: 'trung_pham', thuong: 'trung_pham', cuc: 'thuong_pham' },
  huyen: { ha: 'trung_pham', trung: 'thuong_pham', thuong: 'cuc_pham', cuc: 'cuc_pham' },
  dia: { ha: 'linh_khi', trung: 'linh_khi', thuong: 'bao_khi', cuc: 'bao_khi' },
  thien: { ha: 'bao_khi', trung: 'dao_khi', thuong: 'dao_khi', cuc: 'dao_khi' },
  thanh: { ha: 'dao_khi', trung: 'dao_khi', thuong: 'tien_khi', cuc: 'tien_khi' },
  than: { ha: 'tien_khi', trung: 'tien_khi', thuong: 'tien_khi', cuc: 'tien_khi' },
  tien: { ha: 'tien_khi', trung: 'tien_khi', thuong: 'tien_khi', cuc: 'tien_khi' },
};

const RARITY_TO_TIER: Record<string, GradeTier> = {
  Phàm: 'pham',
  Hoàng: 'hoang',
  Huyền: 'huyen',
  Địa: 'dia',
  Thiên: 'thien',
  Thánh: 'thanh',
  Thần: 'than',
  Tiên: 'tien',
};

export function inferGradeFromQuality9(q9?: EquipmentQuality9): SubGrade {
  switch (q9) {
    case 'ha_pham':
    case 'pham_pham':
      return 'ha';
    case 'trung_pham':
    case 'linh_khi':
      return 'trung';
    case 'thuong_pham':
    case 'bao_khi':
      return 'thuong';
    case 'cuc_pham':
    case 'dao_khi':
    case 'tien_khi':
      return 'cuc';
    default:
      return 'trung';
  }
}

export function resolveGradeInfo(input: {
  rarity?: Rarity | string;
  gradeTier?: GradeTier;
  subGrade?: SubGrade;
  quality9?: EquipmentQuality9;
  minRealm?: number;
  name?: string;
}): {
  tier: GradeTier;
  subGrade?: SubGrade;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  borderColor: string;
  order: number;
} {
  let tier: GradeTier = input.gradeTier ?? (input.rarity ? (RARITY_TO_TIER[input.rarity] ?? 'pham') : 'pham');
  // Refine legacy 'Tiên' into Thánh / Thần / Tiên when realm or explicit name indicates it
  if (!input.gradeTier && tier === 'tien') {
    const nm = (input.name ?? '').toLowerCase();
    if (nm.includes('thánh')) tier = 'thanh';
    else if (nm.includes('thần')) tier = 'than';
    else if (typeof input.minRealm === 'number' && input.minRealm <= 6) tier = 'thanh';
    else if (typeof input.minRealm === 'number' && input.minRealm === 7) tier = 'than';
  }
  const meta = GRADE_TIER_META[tier];
  const subGrade = meta.hasSubGrade
    ? (input.subGrade ?? inferGradeFromQuality9(input.quality9))
    : undefined;
  const label = subGrade ? `${meta.label} · ${SUB_GRADE_LABEL[subGrade]}` : meta.label;
  const shortLabel = subGrade ? `${meta.shortLabel} ${SUB_GRADE_LABEL[subGrade]}` : meta.shortLabel;
  return {
    tier,
    subGrade,
    label,
    shortLabel,
    color: meta.color,
    bgColor: meta.bgColor,
    borderColor: meta.borderColor,
    order: meta.order * 10 + (subGrade ? SUB_GRADE_ORDER.indexOf(subGrade) : 0),
  };
}

export function getRequiredRealmForItem(item: {
  minRealm?: number;
  rarity?: Rarity;
  grade?: ItemGrade;
  gradeTier?: GradeTier;
  subGrade?: SubGrade;
  price?: number;
}): number {
  if (typeof item.minRealm === 'number' && Number.isFinite(item.minRealm)) {
    return Math.max(0, Math.min(9, Math.floor(item.minRealm)));
  }
  const canonicalGrade = resolveCanonicalGrade({
    grade: item.grade,
    gradeTier: item.gradeTier,
    rarity: item.rarity,
  });
  return CANONICAL_GRADE_META[canonicalGrade].defaultMinRealm;
}

/**
 * Realm purchase gate:
 * - Only `dan_duoc` (pills) may be purchased up to +1 major realm above player's current realm (`min(9, playerRealmIndex + 1)`).
 * - All non-pill items (equipment, manuals, materials, talismans, formations, etc.) are strictly capped at `playerRealmIndex`.
 * - `sellOnly` / Boss-exclusive foundation treasures are never purchasable.
 */
export function canPurchaseItemByRealm(
  playerRealmIndex: number,
  item: {
    category?: string;
    minRealm?: number;
    rarity?: Rarity;
    gradeTier?: GradeTier;
    subGrade?: SubGrade;
    price?: number;
    sellOnly?: boolean;
    isFoundationTreasure?: boolean;
  }
): { ok: boolean; requiredRealm: number; maxAllowedRealm: number; isPillException: boolean } {
  const safePlayerRealm = Math.max(0, Math.min(9, Math.floor(playerRealmIndex)));
  const requiredRealm = getRequiredRealmForItem(item);
  const isPill = item.category === 'dan_duoc';
  const maxAllowedRealm = isPill ? Math.min(9, safePlayerRealm + 1) : safePlayerRealm;
  if (item.sellOnly || item.isFoundationTreasure) {
    return {
      ok: false,
      requiredRealm,
      maxAllowedRealm,
      isPillException: isPill,
    };
  }
  return {
    ok: requiredRealm <= maxAllowedRealm,
    requiredRealm,
    maxAllowedRealm,
    isPillException: isPill,
  };
}

/** Extended rarity color map supporting both legacy Rarity keys and new tier names */
export const EXTENDED_RARITY_COLOR: Record<string, string> = {
  Phàm: GRADE_TIER_META.pham.color,
  Hoàng: GRADE_TIER_META.hoang.color,
  Huyền: GRADE_TIER_META.huyen.color,
  Địa: GRADE_TIER_META.dia.color,
  Thiên: GRADE_TIER_META.thien.color,
  Thánh: GRADE_TIER_META.thanh.color,
  Thần: GRADE_TIER_META.than.color,
  Tiên: GRADE_TIER_META.tien.color,
};
