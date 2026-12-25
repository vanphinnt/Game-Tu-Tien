import type { GradeMetaEntry, ItemGrade } from '../../types/item';
import type { Rarity } from '../../types/game';

export const CANONICAL_GRADE_ORDER: ItemGrade[] = [
  'pham',
  'hoang',
  'huyen',
  'dia',
  'thien',
  'tien',
];

export const CANONICAL_GRADE_META: Record<ItemGrade, GradeMetaEntry> = {
  pham: {
    id: 'pham',
    order: 0,
    label: 'Phàm cấp',
    shortLabel: 'Phàm',
    legacyRarity: 'Phàm',
    defaultMinRealm: 0,
    recommendedRealms: [0],
    supportsFourTierQuality: false,
    color: '#b8ad9b',
    bgColor: 'rgba(184, 173, 155, 0.12)',
    borderColor: 'rgba(184, 173, 155, 0.42)',
  },
  hoang: {
    id: 'hoang',
    order: 1,
    label: 'Hoàng cấp',
    shortLabel: 'Hoàng',
    legacyRarity: 'Hoàng',
    defaultMinRealm: 0,
    recommendedRealms: [0, 1],
    supportsFourTierQuality: true,
    color: '#eab308',
    bgColor: 'rgba(234, 179, 8, 0.12)',
    borderColor: 'rgba(234, 179, 8, 0.48)',
  },
  huyen: {
    id: 'huyen',
    order: 2,
    label: 'Huyền cấp',
    shortLabel: 'Huyền',
    legacyRarity: 'Huyền',
    defaultMinRealm: 2,
    recommendedRealms: [2, 3],
    supportsFourTierQuality: true,
    color: '#2dd4bf',
    bgColor: 'rgba(45, 212, 191, 0.12)',
    borderColor: 'rgba(45, 212, 191, 0.48)',
  },
  dia: {
    id: 'dia',
    order: 3,
    label: 'Địa cấp',
    shortLabel: 'Địa',
    legacyRarity: 'Địa',
    defaultMinRealm: 4,
    recommendedRealms: [4, 5],
    supportsFourTierQuality: true,
    color: '#38bdf8',
    bgColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.48)',
  },
  thien: {
    id: 'thien',
    order: 4,
    label: 'Thiên cấp',
    shortLabel: 'Thiên',
    legacyRarity: 'Thiên',
    defaultMinRealm: 6,
    recommendedRealms: [6, 7],
    supportsFourTierQuality: true,
    color: '#fb923c',
    bgColor: 'rgba(251, 146, 60, 0.14)',
    borderColor: 'rgba(251, 146, 60, 0.52)',
  },
  tien: {
    id: 'tien',
    order: 5,
    label: 'Tiên cấp',
    shortLabel: 'Tiên',
    legacyRarity: 'Tiên',
    defaultMinRealm: 8,
    recommendedRealms: [8, 9],
    supportsFourTierQuality: true,
    color: '#fde68a',
    bgColor: 'rgba(253, 230, 138, 0.16)',
    borderColor: 'rgba(253, 230, 138, 0.62)',
  },
};

/**
 * Canonical Realm <-> Grade reference table (10 major realms 0..9):
 * 0 Luyện Khí -> Phàm / Hoàng
 * 1 Trúc Cơ   -> Hoàng
 * 2 Kim Đan   -> Huyền
 * 3 Nguyên Anh -> Huyền
 * 4 Hóa Thần  -> Địa
 * 5 Luyện Hư  -> Địa
 * 6 Hợp Thể   -> Thiên
 * 7 Đại Thừa  -> Thiên
 * 8 Độ Kiếp   -> Tiên
 * 9 Đăng Tiên -> Tiên
 */
export const REALM_TO_GRADE_BANDS: Record<
  number,
  { grades: ItemGrade[]; primary: ItemGrade; realmLabel: string }
> = {
  0: { grades: ['pham', 'hoang'], primary: 'pham', realmLabel: 'Luyện Khí' },
  1: { grades: ['hoang'], primary: 'hoang', realmLabel: 'Trúc Cơ' },
  2: { grades: ['huyen'], primary: 'huyen', realmLabel: 'Kim Đan' },
  3: { grades: ['huyen'], primary: 'huyen', realmLabel: 'Nguyên Anh' },
  4: { grades: ['dia'], primary: 'dia', realmLabel: 'Hóa Thần' },
  5: { grades: ['dia'], primary: 'dia', realmLabel: 'Luyện Hư' },
  6: { grades: ['thien'], primary: 'thien', realmLabel: 'Hợp Thể' },
  7: { grades: ['thien'], primary: 'thien', realmLabel: 'Đại Thừa' },
  8: { grades: ['tien'], primary: 'tien', realmLabel: 'Độ Kiếp' },
  9: { grades: ['tien'], primary: 'tien', realmLabel: 'Đăng Tiên' },
};

const RARITY_TO_CANONICAL_GRADE: Record<string, ItemGrade> = {
  Phàm: 'pham',
  Hoàng: 'hoang',
  Huyền: 'huyen',
  Địa: 'dia',
  Thiên: 'thien',
  Thánh: 'tien',
  Thần: 'tien',
  Tiên: 'tien',
};

const LEGACY_GRADE_TIER_TO_CANONICAL: Record<string, ItemGrade> = {
  pham: 'pham',
  hoang: 'hoang',
  huyen: 'huyen',
  dia: 'dia',
  thien: 'thien',
  thanh: 'tien',
  than: 'tien',
  tien: 'tien',
};

export function inferGradeFromRealm(realmIndex: number): ItemGrade {
  const safe = Math.max(0, Math.min(9, Math.floor(realmIndex)));
  return REALM_TO_GRADE_BANDS[safe]?.primary ?? 'pham';
}

export function resolveCanonicalGrade(input: {
  grade?: ItemGrade;
  gradeTier?: string;
  rarity?: Rarity | string;
  minRealm?: number;
}): ItemGrade {
  if (input.grade && CANONICAL_GRADE_META[input.grade]) {
    return input.grade;
  }
  if (input.gradeTier && LEGACY_GRADE_TIER_TO_CANONICAL[input.gradeTier]) {
    return LEGACY_GRADE_TIER_TO_CANONICAL[input.gradeTier];
  }
  if (input.rarity && RARITY_TO_CANONICAL_GRADE[input.rarity]) {
    return RARITY_TO_CANONICAL_GRADE[input.rarity];
  }
  if (typeof input.minRealm === 'number' && Number.isFinite(input.minRealm)) {
    return inferGradeFromRealm(input.minRealm);
  }
  return 'pham';
}

export function getDefaultMinRealmForGrade(grade: ItemGrade): number {
  return CANONICAL_GRADE_META[grade]?.defaultMinRealm ?? 0;
}

export function isGradeValidForRealm(grade: ItemGrade, realmIndex: number): boolean {
  const safe = Math.max(0, Math.min(9, Math.floor(realmIndex)));
  const band = REALM_TO_GRADE_BANDS[safe];
  return band ? band.grades.includes(grade) : false;
}

export function getGradeOrderIndex(grade: ItemGrade): number {
  return CANONICAL_GRADE_META[grade]?.order ?? 0;
}
