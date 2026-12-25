// ============================================================================
// EXPANDED TECHNIQUES & 12-SLOT EQUIPMENT CATALOG ACROSS ALL GRADE TIERS
// - Techniques: >= 2 per element (all 11 elements) per major tier band
// - Equipment:  >= 2 per weapon subtype (7 subtypes) per tier band
//               >= 2 per slot (all 12 slots) per tier band
// ============================================================================

import type {
  CoreStats,
  ElementType,
  EquipSlot,
  ExtendedStats,
  ItemDef,
  SkillDef,
  TechniqueDef,
  WeaponArchetype,
} from '../types/game';
import {
  GRADE_TIER_META,
  QUALITY9_FOR_TIER_SUB,
  SUB_GRADE_LABEL,
  SUB_GRADE_MULT,
  type GradeTier,
  type SubGrade,
} from './tierSystem';

export interface TierBandSpec {
  id: string;
  tier: GradeTier;
  subPair: [SubGrade, SubGrade];
  minRealm: number;
  powerScale: number;
  priceBase: number;
  labelPrefix: [string, string];
}

export const TIER_BANDS: TierBandSpec[] = [
  {
    id: 'pham',
    tier: 'pham',
    subPair: ['ha', 'trung'],
    minRealm: 0,
    powerScale: 1.0,
    priceBase: 65,
    labelPrefix: ['Thanh Mộc', 'Bình Phàm'],
  },
  {
    id: 'hoang',
    tier: 'hoang',
    subPair: ['trung', 'cuc'],
    minRealm: 1,
    powerScale: 1.85,
    priceBase: 190,
    labelPrefix: ['Hoàng Linh', 'Kim Dương'],
  },
  {
    id: 'huyen',
    tier: 'huyen',
    subPair: ['trung', 'cuc'],
    minRealm: 2,
    powerScale: 3.3,
    priceBase: 460,
    labelPrefix: ['Huyền Thiên', 'Tử Vân'],
  },
  {
    id: 'dia',
    tier: 'dia',
    subPair: ['thuong', 'cuc'],
    minRealm: 3,
    powerScale: 5.8,
    priceBase: 1080,
    labelPrefix: ['Địa Sát', 'Hồng Mông'],
  },
  {
    id: 'thien',
    tier: 'thien',
    subPair: ['thuong', 'cuc'],
    minRealm: 5,
    powerScale: 10.5,
    priceBase: 2650,
    labelPrefix: ['Thiên Khung', 'Cửu Tiêu'],
  },
  {
    id: 'thanh',
    tier: 'thanh',
    subPair: ['ha', 'trung'],
    minRealm: 6,
    powerScale: 16.5,
    priceBase: 5400,
    labelPrefix: ['Thánh Đạo', 'Vạn Cổ'],
  },
  {
    id: 'than',
    tier: 'than',
    subPair: ['trung', 'thuong'],
    minRealm: 7,
    powerScale: 24.5,
    priceBase: 9200,
    labelPrefix: ['Thần Ma', 'Thái Sơ'],
  },
  {
    id: 'tien',
    tier: 'tien',
    subPair: ['thuong', 'cuc'],
    minRealm: 8,
    powerScale: 36.0,
    priceBase: 15800,
    labelPrefix: ['Tiên Giới', 'Vô Thượng'],
  },
];

// All 11 elements in the game
export const ALL_CATALOG_ELEMENTS: ElementType[] = [
  'Kim',
  'Mộc',
  'Thủy',
  'Hỏa',
  'Thổ',
  'Lôi',
  'Phong',
  'Băng',
  'Quang',
  'Ám',
  'Vô',
];

const ELEMENT_CODE: Record<ElementType, string> = {
  Kim: 'kim',
  Mộc: 'moc',
  Thủy: 'thuy',
  Hỏa: 'hoa',
  Thổ: 'tho',
  Lôi: 'loi',
  Phong: 'phong',
  Băng: 'bang',
  Quang: 'quang',
  Ám: 'am',
  Vô: 'vo',
};

const ELEMENT_TECH_NAMES: Record<ElementType, { a: string; b: string; skill1: string; skill2: string; effect?: SkillDef['effect'] }> = {
  Kim: {
    a: 'Canh Kim Kiếm',
    b: 'Bạch Kim Phá',
    skill1: 'Kim Mang Trảm',
    skill2: 'Vạn Nhận Quy Tông',
    effect: { id: 'armor_break', name: 'Phá giáp', turns: 2, value: 0.22, chance: 0.5, isBuff: false, target: 'enemy' },
  },
  Mộc: {
    a: 'Trường Thanh Đạo',
    b: 'Vạn Mộc Sinh',
    skill1: 'Thanh Đằng Trói',
    skill2: 'Mộc Linh Hồi Xuân',
    effect: { id: 'poison', name: 'Độc tố', turns: 2, value: 0.09, chance: 0.5, isBuff: false, target: 'enemy' },
  },
  Thủy: {
    a: 'Thương Hải Ba',
    b: 'Huyền Thủy Chân',
    skill1: 'Nộ Triều Kích',
    skill2: 'Hàn Đàm Dưỡng Nguyên',
    effect: { id: 'slow', name: 'Trì hoãn', turns: 2, value: 0.2, chance: 0.5, isBuff: false, target: 'enemy' },
  },
  Hỏa: {
    a: 'Xích Diễm Phần',
    b: 'Kim Ô Liệt',
    skill1: 'Viêm Long Phá',
    skill2: 'Phần Thiên Hỏa Vũ',
    effect: { id: 'burn', name: 'Thiêu đốt', turns: 2, value: 0.1, chance: 0.6, isBuff: false, target: 'enemy' },
  },
  Thổ: {
    a: 'Hậu Thổ Trấn',
    b: 'Bàn Thạch Bất Động',
    skill1: 'Địa Mạch Chấn',
    skill2: 'Sơn Nhạc Hộ Thể',
    effect: { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: 0.35, chance: 1, isBuff: true, target: 'self' },
  },
  Lôi: {
    a: 'Tử Tiêu Lôi',
    b: 'Thiên Cương Điện',
    skill1: 'Lạc Lôi Oanh',
    skill2: 'Bôn Lôi Liên Kích',
    effect: { id: 'paralyze', name: 'Tê liệt', turns: 2, value: 0.25, chance: 0.45, isBuff: false, target: 'enemy' },
  },
  Phong: {
    a: 'Thanh Phong Ngự',
    b: 'Cuồng Lan Trảm',
    skill1: 'Tật Phong Bộ',
    skill2: 'Phong Nhận Toản',
    effect: { id: 'atk_up', name: 'Tăng công', turns: 2, value: 0.18, chance: 1, isBuff: true, target: 'self' },
  },
  Băng: {
    a: 'Hàn Băng Tuyệt',
    b: 'Huyền Sương Đạo',
    skill1: 'Băng Phong Trảm',
    skill2: 'Vạn Lý Tuyết Đống',
    effect: { id: 'freeze', name: 'Đóng băng', turns: 1, value: 1, chance: 0.35, isBuff: false, target: 'enemy' },
  },
  Quang: {
    a: 'Thái Dương Quang',
    b: 'Tịnh Thế Chân',
    skill1: 'Thánh Quang Phá Tà',
    skill2: 'Quang Minh Chiếu Thế',
    effect: { id: 'crit_up', name: 'Tăng bạo', turns: 2, value: 0.18, chance: 1, isBuff: true, target: 'self' },
  },
  Ám: {
    a: 'U Minh Phệ',
    b: 'Hắc Ám Vô Cực',
    skill1: 'Ám Ảnh Đột Kích',
    skill2: 'Phệ Hồn Đoạt Phách',
    effect: { id: 'weak', name: 'Suy yếu', turns: 2, value: 0.2, chance: 0.5, isBuff: false, target: 'enemy' },
  },
  Vô: {
    a: 'Thái Hư Vô Cực',
    b: 'Hỗn Nguyên Đạo',
    skill1: 'Vô Tướng Chỉ',
    skill2: 'Quy Nguyên Ấn',
    effect: { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: 0.32, chance: 1, isBuff: true, target: 'self' },
  },
};

const TIER_SUFFIX_TECH: Record<GradeTier, [string, string]> = {
  pham: ['Công', 'Pháp'],
  hoang: ['Quyết', 'Kinh'],
  huyen: ['Chân Quyết', 'Bí Điển'],
  dia: ['Đại Kinh', 'Bảo Điển'],
  thien: ['Thiên Công', 'Thần Quyết'],
  thanh: ['Thánh Kinh', 'Thánh Điển'],
  than: ['Thần Kinh', 'Đạo Điển'],
  tien: ['Tiên Kinh', 'Vô Thượng Điển'],
};

const WEAPON_SUBTYPES: Array<{
  archetype: WeaponArchetype;
  nouns: [string, string];
  statBias: 'atk' | 'spd' | 'crit' | 'def' | 'mp';
}> = [
  { archetype: 'kiem', nouns: ['Kiếm', 'Linh Kiếm'], statBias: 'crit' },
  { archetype: 'dao', nouns: ['Đao', 'Trảm Đao'], statBias: 'atk' },
  { archetype: 'thuong', nouns: ['Thương', 'Trường Thương'], statBias: 'atk' },
  { archetype: 'kich', nouns: ['Kích', 'Phương Thiên Kích'], statBias: 'atk' },
  { archetype: 'cung', nouns: ['Cung', 'Linh Cung'], statBias: 'spd' },
  { archetype: 'phi_kiem', nouns: ['Phi Kiếm', 'Bản Mệnh Kiếm'], statBias: 'spd' },
  { archetype: 'phap_truong', nouns: ['Pháp Trượng', 'Linh Trượng'], statBias: 'mp' },
];

const NON_WEAPON_SLOTS: Array<{
  slot: EquipSlot;
  archetype: WeaponArchetype;
  nouns: [string, string];
  statBias: 'hp' | 'def' | 'mp' | 'spd' | 'atk' | 'bal';
}> = [
  { slot: 'offhand', archetype: 'khien', nouns: ['Hộ Khiên', 'Linh Thuẫn'], statBias: 'def' },
  { slot: 'helmet', archetype: 'giap', nouns: ['Đạo Quan', 'Linh Khôi'], statBias: 'def' },
  { slot: 'armor', archetype: 'giap', nouns: ['Đạo Bào', 'Chiến Giáp'], statBias: 'hp' },
  { slot: 'gloves', archetype: 'giap', nouns: ['Hộ Uyển', 'Linh Thủ'], statBias: 'atk' },
  { slot: 'pants', archetype: 'giap', nouns: ['Hạ Trang', 'Hộ Thoái'], statBias: 'hp' },
  { slot: 'boots', archetype: 'giap', nouns: ['Bộ Ngoa', 'Ngự Phong Ngoa'], statBias: 'spd' },
  { slot: 'necklace', archetype: 'ho_than', nouns: ['Hạng Liên', 'Linh Châu Liên'], statBias: 'mp' },
  { slot: 'ring_left', archetype: 'nhan', nouns: ['Linh Giới', 'Ấn Giới'], statBias: 'atk' },
  { slot: 'ring_right', archetype: 'nhan', nouns: ['Đạo Giới', 'Huyễn Giới'], statBias: 'mp' },
  { slot: 'jade', archetype: 'ngoc_boi', nouns: ['Ngọc Bội', 'Linh Bội'], statBias: 'bal' },
  { slot: 'treasure', archetype: 'phap_bao', nouns: ['Pháp Bảo', 'Đạo Ấn'], statBias: 'bal' },
];

const SLOT_ELEMENTS: ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ', 'Lôi', 'Phong', 'Băng', 'Quang', 'Ám'];

// ----------------------------------------------------------------------------
// Build Expanded Techniques (11 elements × 2 × 8 tiers = 176 techniques)
// + 176 matching manual book items!
// ----------------------------------------------------------------------------
function buildExpandedTechniquesAndManuals(): {
  techniques: TechniqueDef[];
  manuals: ItemDef[];
} {
  const techniques: TechniqueDef[] = [];
  const manuals: ItemDef[] = [];

  for (const band of TIER_BANDS) {
    const tierMeta = GRADE_TIER_META[band.tier];
    const [sufA, sufB] = TIER_SUFFIX_TECH[band.tier];

    for (const el of ALL_CATALOG_ELEMENTS) {
      const elCode = ELEMENT_CODE[el];
      const names = ELEMENT_TECH_NAMES[el];

      for (const variant of [0, 1] as const) {
        const subGrade = tierMeta.hasSubGrade ? band.subPair[variant] : undefined;
        const sgMult = subGrade ? SUB_GRADE_MULT[subGrade] : 1;
        const scale = band.powerScale * sgMult;
        const id = `tx_${band.id}_${elCode}_${variant + 1}`;
        const label = variant === 0
          ? `${band.labelPrefix[0]} ${names.a} ${sufA}`
          : `${band.labelPrefix[1]} ${names.b} ${sufB}`;
        const role = variant === 0 ? 'chu_tu' : 'phu_tu';
        const price = Math.round(band.priceBase * 1.45 * sgMult);

        const skillPrimary: SkillDef = {
          id: `sk_${id}_1`,
          name: variant === 0 ? names.skill1 : names.skill2,
          type: variant === 0 ? 'elemental' : el === 'Thổ' || el === 'Vô' ? 'defense' : 'spell',
          element: el,
          mpCost: Math.max(8, Math.round(12 + band.minRealm * 9 + (variant === 1 ? 6 : 0))),
          powerMult: Number((1.22 + tierMeta.order * 0.16 + variant * 0.18).toFixed(2)),
          cooldown: variant === 0 ? 1 : 2,
          description: `Chiêu thức ${tierMeta.label} hệ ${el}, công thủ toàn diện.`,
          effect: names.effect ? { ...names.effect, element: el } : undefined,
        };

        const tech: TechniqueDef = {
          id,
          name: label,
          element: el,
          rarity: tierMeta.legacyRarity,
          gradeTier: band.tier,
          subGrade,
          description: `${tierMeta.label}${subGrade ? ` (${SUB_GRADE_LABEL[subGrade]})` : ''} hệ ${el}. ${
            variant === 0 ? 'Thiên về chủ tu đột phá & sát thương.' : 'Thiên về phụ tu củng cố & hiệu ứng.'
          }`,
          cultivationMult: Number((1.08 + tierMeta.order * 0.22 + (subGrade === 'cuc' ? 0.12 : variant * 0.06)).toFixed(2)),
          atkBonus: Math.round((8 + (variant === 0 ? 6 : 2)) * scale),
          defBonus: Math.round((6 + (variant === 1 ? 7 : 2)) * scale),
          mpBonus: Math.round((26 + (variant === 1 ? 18 : 8)) * scale),
          minRealm: band.minRealm,
          role,
          categoryTag: variant === 0 ? 'chien_dau' : el === 'Kim' ? 'kiem_quyet' : 'tu_luyen',
          passiveExtended: {
            elementDmgPct: Math.round(3 + tierMeta.order * 3),
            cultivationPct: Math.round(2 + tierMeta.order * 3 + (variant === 1 ? 2 : 0)),
            ...(variant === 0 ? { critPct: Math.round(2 + tierMeta.order * 1.5) } : { statusResPct: Math.round(3 + tierMeta.order * 2) }),
          },
          skills: [skillPrimary],
        };
        techniques.push(tech);

        const manual: ItemDef = {
          id: `sach_${id}`,
          name: `Bí tịch: ${label}`,
          category: 'cong_phap',
          rarity: tierMeta.legacyRarity,
          gradeTier: band.tier,
          subGrade,
          minRealm: band.minRealm,
          element: el,
          price,
          description: `Ngọc giản ghi chép ${label} (${tierMeta.label}${
            subGrade ? ` · ${SUB_GRADE_LABEL[subGrade]}` : ''
          }). Yêu cầu cảnh giới ${band.minRealm}.`,
          consumable: { teachTechniqueId: id },
        };
        manuals.push(manual);
      }
    }
  }
  return { techniques, manuals };
}

// ----------------------------------------------------------------------------
// Build Expanded 12-Slot Equipment:
// - 7 weapon subtypes × 2 × 8 tiers = 112 weapons
// - 11 remaining slots × 2 × 8 tiers = 176 armor/accessory/treasure items
// ----------------------------------------------------------------------------
function computeBiasStats(
  bias: 'atk' | 'def' | 'hp' | 'mp' | 'spd' | 'crit' | 'bal',
  scale: number,
  tierOrder: number
): { statBonus: Partial<CoreStats>; extendedStats: ExtendedStats } {
  const s = (n: number) => Math.max(1, Math.round(n * scale));
  switch (bias) {
    case 'atk':
      return {
        statBonus: { atk: s(14), maxHp: s(10) },
        extendedStats: { armorPenPct: Math.round(2 + tierOrder * 2), skillDmgPct: Math.round(2 + tierOrder * 1.8) },
      };
    case 'crit':
      return {
        statBonus: { atk: s(12), spd: s(3) },
        extendedStats: { critPct: Math.round(3 + tierOrder * 2), accPct: Math.round(2 + tierOrder * 1.5) },
      };
    case 'def':
      return {
        statBonus: { def: s(12), maxHp: s(38) },
        extendedStats: { critResPct: Math.round(3 + tierOrder * 2), statusResPct: Math.round(2 + tierOrder * 1.8) },
      };
    case 'hp':
      return {
        statBonus: { def: s(9), maxHp: s(65) },
        extendedStats: { elementResPct: Math.round(2 + tierOrder * 2) },
      };
    case 'mp':
      return {
        statBonus: { maxMp: s(48), atk: s(6), spiritSense: Math.max(1, Math.round(1 + tierOrder * 1.5)) },
        extendedStats: { magPenPct: Math.round(2 + tierOrder * 1.8), mpRegenFlat: Math.max(1, Math.round(1 + tierOrder * 1.6)) },
      };
    case 'spd':
      return {
        statBonus: { spd: s(5), atk: s(6), def: s(3) },
        extendedStats: { evaPct: Math.round(3 + tierOrder * 1.8), detectPct: Math.round(2 + tierOrder * 1.5) },
      };
    default:
      return {
        statBonus: { atk: s(7), def: s(7), maxHp: s(28), maxMp: s(24) },
        extendedStats: {
          cultivationPct: Math.round(2 + tierOrder * 2),
          elementDmgPct: Math.round(2 + tierOrder * 1.6),
          tribulationResistPct: Math.round(1 + tierOrder * 1.6),
        },
      };
  }
}

function buildExpandedEquipment(): ItemDef[] {
  const items: ItemDef[] = [];

  for (const band of TIER_BANDS) {
    const tierMeta = GRADE_TIER_META[band.tier];

    // 1. Weapons: 7 subtypes × 2 items per tier
    WEAPON_SUBTYPES.forEach((wp, wIdx) => {
      for (const variant of [0, 1] as const) {
        const subGrade = tierMeta.hasSubGrade ? band.subPair[variant] : undefined;
        const sgMult = subGrade ? SUB_GRADE_MULT[subGrade] : 1;
        const element = SLOT_ELEMENTS[(wIdx + variant * 3 + tierMeta.order) % SLOT_ELEMENTS.length];
        const q9 = QUALITY9_FOR_TIER_SUB[band.tier][subGrade ?? 'trung'];
        const { statBonus, extendedStats } = computeBiasStats(wp.statBias, band.powerScale * sgMult, tierMeta.order);
        const name = `${band.labelPrefix[variant]} ${wp.nouns[variant]}`;
        items.push({
          id: `eqx_${band.id}_wp_${wp.archetype}_${variant + 1}`,
          name,
          category: 'phap_bao',
          equipSlot: 'weapon',
          weaponArchetype: wp.archetype,
          equipmentQuality9: q9,
          rarity: tierMeta.legacyRarity,
          gradeTier: band.tier,
          subGrade,
          minRealm: band.minRealm,
          element,
          price: Math.round(band.priceBase * 1.15 * sgMult),
          statBonus,
          extendedStats,
          description: `${tierMeta.label}${subGrade ? ` (${SUB_GRADE_LABEL[subGrade]})` : ''} · Hệ ${element}. Binh khí ${wp.nouns[0].toLowerCase()}.`,
        });
      }
    });

    // 2. Remaining 11 slots × 2 items per tier
    NON_WEAPON_SLOTS.forEach((sl, sIdx) => {
      for (const variant of [0, 1] as const) {
        const subGrade = tierMeta.hasSubGrade ? band.subPair[variant] : undefined;
        const sgMult = subGrade ? SUB_GRADE_MULT[subGrade] : 1;
        const element = SLOT_ELEMENTS[(sIdx + variant * 4 + tierMeta.order) % SLOT_ELEMENTS.length];
        const q9 = QUALITY9_FOR_TIER_SUB[band.tier][subGrade ?? 'trung'];
        const { statBonus, extendedStats } = computeBiasStats(sl.statBias, band.powerScale * sgMult, tierMeta.order);
        const name = `${band.labelPrefix[variant]} ${sl.nouns[variant]}`;
        items.push({
          id: `eqx_${band.id}_${sl.slot}_${variant + 1}`,
          name,
          category: 'phap_bao',
          equipSlot: sl.slot,
          acceptDualRing: sl.slot === 'ring_left' || sl.slot === 'ring_right',
          weaponArchetype: sl.archetype,
          equipmentQuality9: q9,
          rarity: tierMeta.legacyRarity,
          gradeTier: band.tier,
          subGrade,
          minRealm: band.minRealm,
          element,
          price: Math.round(band.priceBase * (sl.slot === 'treasure' ? 1.35 : sl.slot === 'armor' ? 1.1 : 0.92) * sgMult),
          statBonus,
          extendedStats,
          description: `${tierMeta.label}${subGrade ? ` (${SUB_GRADE_LABEL[subGrade]})` : ''} · Hệ ${element}. Trang bị ô ${sl.nouns[0].toLowerCase()}.`,
        });
      }
    });
  }

  return items;
}

const builtTech = buildExpandedTechniquesAndManuals();
export const EXPANDED_TECHNIQUES: TechniqueDef[] = builtTech.techniques;
export const EXPANDED_MANUAL_ITEMS: ItemDef[] = builtTech.manuals;
export const EXPANDED_EQUIPMENT_ITEMS: ItemDef[] = buildExpandedEquipment();
export const EXPANDED_ALL_ITEMS: ItemDef[] = [
  ...EXPANDED_EQUIPMENT_ITEMS,
  ...EXPANDED_MANUAL_ITEMS,
];
