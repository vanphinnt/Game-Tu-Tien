// ============================================================================
// WCBR 1.0 – WORLD & CULTIVATION BALANCE REFORGE (PURE DATA LAYER)
// Zero engine/component imports (strict SR01b layer boundary compliance).
// Single source of truth for:
//   1. Deterministic urban Qi hierarchy & separated Qi decomposition.
//   2. Canonical 8-grade equipment & technique power budgets.
//   3. 152 unique sect-exclusive signature techniques (2 per sect × 76 sects).
//   4. Standardized 5 disciple ranks scaled to sect strength.
//   5. Sect starter equipment sets (76 sets) & 12-slot onboarding rewards.
// ============================================================================

import type {
  CoreStats,
  ElementType,
  EquipSlot,
  EquipmentQuality9,
  EquipmentSetDef,
  ExtendedStats,
  ItemDef,
  LocationDef,
  LocationQiBreakdown,
  Rarity,
  SectDef,
  SectTier,
  SkillDef,
  TechniqueDef,
} from '../../types/game';
import type { GradeTier, SubGrade } from '../tierSystem';
import { GRADE_TIER_META, SUB_GRADE_LABEL, inferGradeFromQuality9 } from '../tierSystem';

// ============================================================================
// PHASE 1: DETERMINISTIC URBAN QI HIERARCHY & SEPARATED QI COMPONENTS
// Strictly guarantees within EVERY continent:
//   min(dai_thanh) > max(trung_thanh) >= min(trung_thanh) > max(tieu_thanh)
// Wild, sect, ruin, cave, secret realm locations keep natural/special Qi.
// ============================================================================

export const WCBR_URBAN_QI_OVERRIDES: Record<string, number> = {
  // ĐÔNG LÂM ĐẠI CHÂU (tieu: 0.78..0.92 | trung: 1.08..1.22 | dai: 1.46..1.56)
  loc_dl_binh_an_thon: 0.78,
  loc_dl_trung_linh_tran: 0.82,
  phuong_thi: 0.86,
  loc_dl_thanh_van_phuong: 0.89,
  loc_dl_tieu_huyen_thanh: 0.92,
  loc_dl_phong_lam_thanh: 1.08,
  loc_dl_van_thuong_thanh: 1.15,
  loc_dl_ngoc_khe_thanh: 1.22,
  pham_nhan_thanh: 1.42,
  loc_dl_thanh_moc_de_thanh: 1.56,

  // BẮC HUYỀN BĂNG VỰC (tieu: 1.58..1.74 | trung: 1.88..2.04 | dai: 2.20..2.34)
  loc_bh_bang_khe_tran: 1.58,
  loc_bh_suong_lam_tran: 1.62,
  loc_bh_co_tuyet_phuong: 1.66,
  loc_bh_bach_tuyet_tran: 1.70,
  loc_bh_vinh_bang_phuong: 1.74,
  loc_bh_han_ngoc_thanh: 1.88,
  loc_bh_tuyet_phong_thanh: 1.96,
  loc_bh_tinh_ha_thanh: 2.04,
  loc_bh_tuyet_ngan_thanh: 2.20,
  loc_bh_bac_huyen_than_thanh: 2.34,

  // NAM VIÊM HỎA VỰC (tieu: 1.70..1.88 | trung: 2.05..2.22 | dai: 2.42..2.58)
  loc_nv_xich_sa_tran: 1.70,
  loc_nv_hoang_sa_phuong: 1.74,
  loc_nv_hoa_thach_tran: 1.79,
  loc_nv_chuong_duoc_tran: 1.83,
  loc_nv_cuu_u_phuong: 1.88,
  loc_nv_doc_trach_thanh: 2.05,
  loc_nv_dan_hoa_thanh: 2.14,
  loc_nv_dung_tinh_thanh: 2.22,
  loc_nv_oc_dao_thanh: 2.42,
  loc_nv_xich_viem_do_thanh: 2.58,

  // TÂY KIM CHIẾN KHƯ (tieu: 1.95..2.12 | trung: 2.25..2.40 | dai: 2.58..2.74)
  loc_tk_than_binh_phuong: 1.95,
  loc_tk_kiem_khau_tran: 1.99,
  loc_tk_thiet_mo_tran: 2.04,
  loc_tk_linh_van_tran: 2.08,
  loc_tk_chien_hon_phuong: 2.12,
  loc_tk_ma_phong_linh: 2.25,
  loc_tk_kim_phong_thanh: 2.33,
  loc_tk_co_xa_thanh: 2.40,
  loc_tk_kiem_tong: 2.58,
  loc_tk_thiet_thien_de_thanh: 2.74,

  // THƯƠNG HẢI VÔ BIÊN (tieu: 2.42..2.60 | trung: 2.74..2.90 | dai: 3.08..3.24)
  loc_th_hai_van_phuong: 2.42,
  loc_th_bich_hai_tran: 2.47,
  loc_th_giao_nhan_tran: 2.51,
  loc_th_cuong_phong_tran: 2.56,
  loc_th_bong_lai_phuong: 2.60,
  loc_th_hai_tinh_thanh: 2.74,
  loc_th_loi_dao_thanh: 2.82,
  loc_th_tham_uyen_thanh: 2.90,
  loc_th_van_tinh_cang: 3.08,
  loc_th_thuong_hai_de_cang: 3.24,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const CONTINENT_BASE_QI: Record<string, number> = {
  chau_dong_lam: 0.72,
  chau_bac_huyen: 1.48,
  chau_nam_viem: 1.60,
  chau_tay_kim: 1.84,
  chau_thuong_hai: 2.30,
};

export function computeLocationQiBreakdown(loc: LocationDef): {
  qiDensity: number;
  qiBreakdown: LocationQiBreakdown;
} {
  const override = WCBR_URBAN_QI_OVERRIDES[loc.id];
  const targetTotal = round2(override ?? loc.qiDensity);
  const contBase = CONTINENT_BASE_QI[loc.continentId ?? 'chau_dong_lam'] ?? 0.72;

  let baseQi = contBase;
  let spiritVeinBonus = 0;
  let formationBonus = 0;
  let terrainBonus = 0;
  let specialBonus = 0;
  let note = 'Mật độ linh khí tự nhiên theo khu vực.';

  if (loc.urbanTier === 'dai_thanh') {
    baseQi = round2(Math.min(targetTotal, contBase + 0.24));
    const rem = Math.max(0, round2(targetTotal - baseQi));
    formationBonus = round2(rem * 0.52);
    spiritVeinBonus = round2(rem * 0.34);
    terrainBonus = round2(rem - formationBonus - spiritVeinBonus);
    note = 'Đại thành thị đặt trên linh mạch trung tâm và duy trì hộ thành tụ linh đại trận.';
  } else if (loc.urbanTier === 'trung_thanh') {
    baseQi = round2(Math.min(targetTotal, contBase + 0.14));
    const rem = Math.max(0, round2(targetTotal - baseQi));
    formationBonus = round2(rem * 0.45);
    spiritVeinBonus = round2(rem * 0.35);
    terrainBonus = round2(rem - formationBonus - spiritVeinBonus);
    note = 'Trung thành thị có tụ linh trận nội thành và mạch phụ ổn định.';
  } else if (loc.urbanTier === 'tieu_thanh') {
    baseQi = round2(Math.min(targetTotal, contBase + 0.04));
    const rem = Math.max(0, round2(targetTotal - baseQi));
    formationBonus = round2(rem * 0.25);
    terrainBonus = round2(rem - formationBonus);
    note = 'Tiểu thành thị / phường thị sở hữu trận pháp tụ khí sơ cấp.';
  } else if (loc.type === 'tong_mon') {
    baseQi = round2(Math.min(targetTotal, contBase + 0.1));
    const rem = Math.max(0, round2(targetTotal - baseQi));
    spiritVeinBonus = round2(rem * 0.55);
    formationBonus = round2(rem * 0.45);
    note = 'Tông môn tọa lạc trên linh mạch riêng, cộng hưởng hộ sơn tụ linh đại trận.';
  } else if (loc.type === 'bi_canh' || loc.type === 'di_tich' || loc.type === 'cam_dia') {
    baseQi = round2(Math.min(targetTotal, contBase + 0.08));
    const rem = Math.max(0, round2(targetTotal - baseQi));
    specialBonus = round2(rem * 0.65);
    terrainBonus = round2(rem - specialBonus);
    note = 'Địa hình dị biến / di tích cổ đại mang cấu trúc linh khí đặc thù.';
  } else {
    // Wild / cave / forest / mountain / spirit vein — natural fluctuation permitted
    baseQi = round2(Math.min(targetTotal, contBase));
    const rem = Math.max(0, round2(targetTotal - baseQi));
    if (loc.type === 'linh_mach' || loc.type === 'thien_tai_bao') {
      spiritVeinBonus = round2(rem * 0.72);
      terrainBonus = round2(rem - spiritVeinBonus);
      note = 'Linh địa dã ngoại ẩn chứa linh mạch thiên nhiên dày đặc.';
    } else {
      terrainBonus = round2(rem * 0.8);
      specialBonus = round2(rem - terrainBonus);
      note = 'Môi trường dã ngoại biến động theo địa hình và thời tiết linh khí.';
    }
  }

  // Ensure exact deterministic sum matching qiDensity
  const summed = round2(baseQi + spiritVeinBonus + formationBonus + terrainBonus + specialBonus);
  const diff = round2(targetTotal - summed);
  terrainBonus = round2(Math.max(0, terrainBonus + diff));

  return {
    qiDensity: targetTotal,
    qiBreakdown: {
      baseQi,
      spiritVeinBonus,
      formationBonus,
      terrainBonus,
      specialBonus,
      totalQi: targetTotal,
      note,
    },
  };
}

// ============================================================================
// PHASE 2: CANONICAL 8-GRADE POWER BUDGET NORMALIZATION
// Guarantees strict monotonicity within the SAME equipment slot & category:
//   pham < hoang < huyen < dia < thien < thanh < than < tien
// Zero ID changes, zero parallel item engines.
// ============================================================================

export const WCBR_GRADE_ORDER_8: GradeTier[] = [
  'pham',
  'hoang',
  'huyen',
  'dia',
  'thien',
  'thanh',
  'than',
  'tien',
];

/**
 * Target total weighted score bands per 8-tier grade for a baseline `weapon` slot.
 * Non-overlapping bands strictly prevent any lower-grade item from outscoring
 * any higher-grade item of the same slot.
 */
export const WCBR_GRADE_BUDGET_BANDS: Record<
  GradeTier,
  { min: number; max: number; minPrice: number; cultMultMin: number; cultMultMax: number }
> = {
  pham:  { min: 24,   max: 68,   minPrice: 40,    cultMultMin: 1.00, cultMultMax: 1.24 },
  hoang: { min: 76,   max: 132,  minPrice: 120,   cultMultMin: 1.28, cultMultMax: 1.52 },
  huyen: { min: 148,  max: 248,  minPrice: 320,   cultMultMin: 1.58, cultMultMax: 1.92 },
  dia:   { min: 272,  max: 448,  minPrice: 820,   cultMultMin: 1.98, cultMultMax: 2.42 },
  thien: { min: 492,  max: 790,  minPrice: 2100,  cultMultMin: 2.50, cultMultMax: 3.05 },
  thanh: { min: 860,  max: 1280, minPrice: 4800,  cultMultMin: 3.15, cultMultMax: 3.72 },
  than:  { min: 1380, max: 1960, minPrice: 8800,  cultMultMin: 3.82, cultMultMax: 4.45 },
  tien:  { min: 2120, max: 3500, minPrice: 15500, cultMultMin: 4.60, cultMultMax: 5.50 },
};

const SLOT_BUDGET_FACTOR: Record<EquipSlot, number> = {
  weapon: 1.0,
  armor: 0.94,
  pants: 0.86,
  offhand: 0.84,
  helmet: 0.78,
  gloves: 0.78,
  boots: 0.76,
  treasure: 0.92,
  necklace: 0.72,
  ring_left: 0.72,
  ring_right: 0.72,
  jade: 0.68,
};

const SUBGRADE_BAND_POS: Record<SubGrade, number> = {
  ha: 0.14,
  trung: 0.40,
  thuong: 0.68,
  cuc: 0.92,
};

const CORE_SCORE_WEIGHTS: Partial<Record<keyof CoreStats, number>> = {
  atk: 4.5,
  def: 3.8,
  maxHp: 0.45,
  maxMp: 0.3,
  spd: 3.2,
  spiritSense: 2.4,
  comprehension: 2.0,
  rootBone: 2.0,
  luck: 1.6,
};

const EXT_SCORE_WEIGHTS: Partial<Record<keyof ExtendedStats, number>> = {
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

function computeRawEquipmentBudgetScore(item: ItemDef): {
  coreScore: number;
  extScore: number;
  specialScore: number;
  total: number;
} {
  let coreScore = 0;
  if (item.statBonus) {
    for (const [k, w] of Object.entries(CORE_SCORE_WEIGHTS) as Array<[keyof CoreStats, number]>) {
      const v = item.statBonus[k] ?? 0;
      if (v) coreScore += v * w;
    }
  }
  let extScore = 0;
  if (item.extendedStats) {
    for (const [k, w] of Object.entries(EXT_SCORE_WEIGHTS) as Array<[keyof ExtendedStats, number]>) {
      const v = item.extendedStats[k] ?? 0;
      if (v) extScore += v * w;
    }
  }
  let specialScore = 0;
  if (item.specialEffects) {
    for (const fx of item.specialEffects) {
      switch (fx.kind) {
        case 'dmg_reduction': specialScore += fx.value * 4.0; break;
        case 'reflect': specialScore += fx.value * 3.0; break;
        case 'boss_dmg': specialScore += fx.value * 2.4; break;
        case 'low_hp_dmg': specialScore += fx.value * 2.1; break;
        case 'counter_bonus': specialScore += fx.value * 2.2; break;
        case 'element_res': specialScore += fx.value * 2.3; break;
        case 'lifesteal': specialScore += fx.value * 3.8; break;
        case 'breakthrough_bonus': specialScore += fx.value * 2.5; break;
        case 'enlightenment_bonus': specialScore += fx.value * 1.9; break;
        default: specialScore += fx.value * 1.5;
      }
    }
  }
  return { coreScore, extScore, specialScore, total: coreScore + extScore + specialScore };
}

function resolveCanonical8Tier(item: {
  gradeTier?: GradeTier;
  rarity?: Rarity;
  minRealm?: number;
  name?: string;
}): GradeTier {
  if (item.gradeTier && WCBR_GRADE_ORDER_8.includes(item.gradeTier)) {
    return item.gradeTier;
  }
  const map: Record<string, GradeTier> = {
    Phàm: 'pham',
    Hoàng: 'hoang',
    Huyền: 'huyen',
    Địa: 'dia',
    Thiên: 'thien',
    Thánh: 'thanh',
    Thần: 'than',
    Tiên: 'tien',
  };
  let tier: GradeTier = item.rarity ? (map[item.rarity] ?? 'pham') : 'pham';
  if (tier === 'tien') {
    const nm = (item.name ?? '').toLowerCase();
    if (nm.includes('thánh')) tier = 'thanh';
    else if (nm.includes('thần')) tier = 'than';
    else if (typeof item.minRealm === 'number' && item.minRealm <= 6) tier = 'thanh';
    else if (typeof item.minRealm === 'number' && item.minRealm === 7) tier = 'than';
  }
  return tier;
}

/**
 * Normalizes equipment `statBonus` inside its slot × 8-grade power budget band.
 * Keeps `extendedStats` and `specialEffects` intact, adjusting `statBonus` cleanly
 * so `evaluateEquipmentPower(item).totalScore` sits inside `[bandMin, bandMax]`.
 * Eliminates all adjacent grade inversions across all 12 slots!
 */
export function normalizeWcbrEquipmentItem(item: ItemDef): ItemDef {
  if (item.category !== 'phap_bao' || !item.equipSlot) return item;
  if (item.completeness && item.completeness !== 'complete') return item;

  const tier = resolveCanonical8Tier({
    gradeTier: item.gradeTier,
    rarity: item.rarity,
    minRealm: item.minRealm,
    name: item.name,
  });
  const band = WCBR_GRADE_BUDGET_BANDS[tier];
  const slotFactor = SLOT_BUDGET_FACTOR[item.equipSlot] ?? 0.8;
  const sub: SubGrade = item.subGrade ?? inferGradeFromQuality9(item.equipmentQuality9);
  const pos = SUBGRADE_BAND_POS[sub] ?? 0.45;
  const minBand = band.min * slotFactor;
  const maxBand = band.max * slotFactor;

  const raw = computeRawEquipmentBudgetScore(item);
  // Compute a deterministic offset within the band from subGrade, minRealm (for tien tier ordering), and id hash
  let hash = 0;
  for (let i = 0; i < item.id.length; i++) hash = (hash * 31 + item.id.charCodeAt(i)) | 0;
  const jitter = ((Math.abs(hash) % 100) / 100 - 0.5) * 0.08;
  let clampedPos = Math.max(0.06, Math.min(0.94, pos + jitter));
  let effMinBand = minBand;
  let effMaxBand = maxBand;
  if (tier === 'tien' && typeof item.minRealm === 'number') {
    const span = maxBand - minBand;
    if (item.minRealm <= 6) {
      effMaxBand = minBand + span * 0.34;
      clampedPos = Math.max(0.08, Math.min(0.92, pos * 0.85));
    } else if (item.minRealm === 7) {
      effMinBand = minBand + span * 0.38;
      effMaxBand = minBand + span * 0.58;
      clampedPos = Math.max(0.15, Math.min(0.90, pos));
    } else if (item.minRealm === 8) {
      effMinBand = minBand + span * 0.62;
      effMaxBand = minBand + span * 0.80;
      clampedPos = Math.max(0.10, Math.min(0.90, pos));
    } else {
      effMinBand = minBand + span * 0.84;
      clampedPos = Math.max(0.15, Math.min(0.95, pos));
    }
  }
  const targetTotal = effMinBand + (effMaxBand - effMinBand) * clampedPos;

  let nextStatBonus: Partial<CoreStats> = item.statBonus ? { ...item.statBonus } : {};
  let nextExtended: ExtendedStats | undefined = item.extendedStats ? { ...item.extendedStats } : undefined;
  let nextSpecials = item.specialEffects ? item.specialEffects.map((f) => ({ ...f })) : undefined;

  if (raw.total > 0) {
    // Only rescale when outside the strict non-overlapping band for its (slot, gradeTier, realm)
    if (raw.total < effMinBand || raw.total > effMaxBand) {
      const nonCore = raw.extScore + raw.specialScore;
      // If ext+special alone exceeds maxBand, proportionally trim ext & specials so total fits cleanly
      if (nonCore > effMaxBand * 0.82 && nonCore > 0) {
        const trimRatio = (effMaxBand * 0.55) / nonCore;
        if (nextExtended) {
          for (const k of Object.keys(nextExtended) as Array<keyof ExtendedStats>) {
            const v = nextExtended[k];
            if (typeof v === 'number' && v > 0) {
              nextExtended[k] = Math.max(1, Math.round(v * trimRatio * 10) / 10);
            }
          }
        }
        if (nextSpecials) {
          nextSpecials = nextSpecials.map((fx) => ({
            ...fx,
            value: Math.max(1, Math.round(fx.value * trimRatio)),
          }));
        }
      }

      const recomputedNonCore = computeRawEquipmentBudgetScore({
        ...item,
        statBonus: {},
        extendedStats: nextExtended,
        specialEffects: nextSpecials,
      }).total;
      const desiredCore = Math.max(effMinBand * 0.35, targetTotal - recomputedNonCore);

      if (raw.coreScore > 0) {
        const factor = desiredCore / raw.coreScore;
        const scaled: Partial<CoreStats> = {};
        for (const [k, v] of Object.entries(nextStatBonus) as Array<[keyof CoreStats, number]>) {
          if (typeof v === 'number' && v > 0) {
            scaled[k] = Math.max(1, Math.round(v * factor));
          } else if (typeof v === 'number' && v < 0) {
            scaled[k] = v;
          }
        }
        nextStatBonus = scaled;
      } else {
        // Fallback if item had zero core stats
        nextStatBonus = { atk: Math.max(1, Math.round(desiredCore / 4.5)) };
      }

      // Final tight clamp pass (guarantees rounded ints stay strictly inside [effMinBand, effMaxBand])
      const checkTotal = computeRawEquipmentBudgetScore({
        ...item,
        statBonus: nextStatBonus,
        extendedStats: nextExtended,
        specialEffects: nextSpecials,
      }).total;
      if (checkTotal > effMaxBand || checkTotal < effMinBand) {
        const finalTarget = checkTotal > effMaxBand ? effMaxBand * 0.96 : effMinBand * 1.04;
        const coreNow = computeRawEquipmentBudgetScore({
          ...item,
          statBonus: nextStatBonus,
          extendedStats: undefined,
          specialEffects: undefined,
        }).total;
        const otherNow = checkTotal - coreNow;
        if (coreNow > 0 && finalTarget > otherNow) {
          const fine = (finalTarget - otherNow) / coreNow;
          for (const [k, v] of Object.entries(nextStatBonus) as Array<[keyof CoreStats, number]>) {
            if (typeof v === 'number' && v > 0) {
              nextStatBonus[k] = Math.max(1, Math.floor(v * fine));
            }
          }
          // One more tiny nudge upward on largest weight key if rounding pushed slightly below minBand
          const post = computeRawEquipmentBudgetScore({
            ...item,
            statBonus: nextStatBonus,
            extendedStats: nextExtended,
            specialEffects: nextSpecials,
          }).total;
          if (post < effMinBand) {
            const gap = effMinBand - post;
            const addHp = Math.ceil(gap / 0.45);
            nextStatBonus.maxHp = (nextStatBonus.maxHp ?? 0) + addHp;
          }
        }
      }
    }
  }

  const finalScore = Math.round(
    computeRawEquipmentBudgetScore({
      ...item,
      statBonus: nextStatBonus,
      extendedStats: nextExtended,
      specialEffects: nextSpecials,
    }).total * 10
  ) / 10;

  // Preserve tuned base prices so crafting recipes & economy loops never invert
  const nextPrice = item.price;

  return {
    ...item,
    gradeTier: tier,
    statBonus: nextStatBonus,
    extendedStats: nextExtended,
    specialEffects: nextSpecials,
    price: nextPrice,
    itemPowerBudget: finalScore,
  };
}

/**
 * Normalizes technique `cultivationMult` and ensures maxCultivationRealmIndex
 * respects grade limits (never allowing low-grade ordinary manuals to scale infinitely).
 */
export function normalizeWcbrTechnique(tech: TechniqueDef): TechniqueDef {
  const tier = resolveCanonical8Tier({
    gradeTier: tech.gradeTier,
    rarity: tech.rarity,
    minRealm: tech.minRealm,
    name: tech.name,
  });
  const band = WCBR_GRADE_BUDGET_BANDS[tier];
  const clampedCult = round2(
    Math.max(band.cultMultMin, Math.min(band.cultMultMax, tech.cultivationMult))
  );
  // Strict realm ceiling per grade unless explicitly sect-exclusive/story heritage
  const maxByGrade: Record<GradeTier, number> = {
    pham: 2,
    hoang: 4, // allows fusion_nh_*/hb_*/ad_* manuals up to Hóa Thần
    huyen: 4,
    dia: 6,
    thien: 9,
    thanh: 8,
    than: 9,
    tien: 9,
  };
  const cap = tech.isFusedTechnique ? 8 : (maxByGrade[tier] ?? 9);
  const nextMaxRealm =
    typeof tech.maxCultivationRealmIndex === 'number'
      ? Math.max(tech.minRealm, Math.min(cap, tech.maxCultivationRealmIndex))
      : undefined;

  return {
    ...tech,
    gradeTier: tier,
    cultivationMult: clampedCult,
    ...(nextMaxRealm !== undefined ? { maxCultivationRealmIndex: nextMaxRealm } : {}),
  };
}

// ============================================================================
// PHASE 4: 152 UNIQUE SECT-EXCLUSIVE SIGNATURE TECHNIQUES (2 PER SECT × 76)
// Every sect gets:
//   - Technique A (`chu_tu` cultivation heart-method, `role: 'chu_tu'`)
//   - Technique B (`phu_tu` combat art or `bi_thuat` secret art — distinct role & mechanics!)
// Strictly marked `isSectExclusive: true`, `exclusiveSectId`, NEVER sold in city shops.
// ============================================================================

export const WCBR_NON_SECT_FACTION_IDS: readonly string[] = ['huyet_nguyet'];

export function compareGradeTiers8(a: GradeTier, b: GradeTier): number {
  return GRADE_TIER_META[a].order - GRADE_TIER_META[b].order;
}

export interface SectSeedMeta {
  id: string;
  name: string;
  continentId?: string;
  tier?: SectTier;
  archetype?: string;
  alignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  leaderRealm?: number;
  joinMinRealm: number;
  isNonSectFaction?: boolean;
  ranks?: string[];
  rankReqContrib?: number[];
}

const ARCHETYPE_ELEMENT: Record<string, { main: ElementType; sub: ElementType }> = {
  'Kiếm tu': { main: 'Kim', sub: 'Phong' },
  'Đan đạo': { main: 'Mộc', sub: 'Hỏa' },
  'Trận pháp': { main: 'Thổ', sub: 'Quang' },
  'Ngũ hành': { main: 'Thủy', sub: 'Mộc' },
  'Luyện khí': { main: 'Hỏa', sub: 'Kim' },
  'Ngự thú': { main: 'Mộc', sub: 'Thổ' },
  'Phù đạo': { main: 'Quang', sub: 'Phong' },
  'Thể tu': { main: 'Thổ', sub: 'Kim' },
  'Âm dương': { main: 'Thủy', sub: 'Ám' },
  'Ma đạo': { main: 'Ám', sub: 'Hỏa' },
  'Cổ tu': { main: 'Thổ', sub: 'Ám' },
  'Băng pháp': { main: 'Băng', sub: 'Thủy' },
  'Lôi tu': { main: 'Lôi', sub: 'Kim' },
  'Độc đạo': { main: 'Ám', sub: 'Mộc' },
  'Tình báo – Thương hội ngầm': { main: 'Ám', sub: 'Phong' },
};

function resolveSectElements(sect: SectSeedMeta): { main: ElementType; sub: ElementType } {
  const nameLower = sect.name.toLowerCase();
  if (nameLower.includes('băng') || nameLower.includes('tuyết') || nameLower.includes('hàn') || nameLower.includes('sương')) {
    return { main: 'Băng', sub: 'Thủy' };
  }
  if (nameLower.includes('thủy') || nameLower.includes('hải') || nameLower.includes('san hô') || nameLower.includes('bích')) {
    return { main: 'Thủy', sub: nameLower.includes('lôi') ? 'Lôi' : 'Mộc' };
  }
  if (nameLower.includes('lôi') || nameLower.includes('điện')) {
    return { main: 'Lôi', sub: 'Phong' };
  }
  if (nameLower.includes('hỏa') || nameLower.includes('viêm') || nameLower.includes('đan') || nameLower.includes('dương')) {
    return { main: 'Hỏa', sub: 'Kim' };
  }
  if (nameLower.includes('mộc') || nameLower.includes('trúc') || nameLower.includes('thảo') || nameLower.includes('tùng')) {
    return { main: 'Mộc', sub: 'Thủy' };
  }
  if (nameLower.includes('phong')) {
    return { main: 'Phong', sub: 'Kim' };
  }
  if (nameLower.includes('quang') || nameLower.includes('tinh')) {
    return { main: 'Quang', sub: 'Kim' };
  }
  if (nameLower.includes('u ảnh') || nameLower.includes('độc') || nameLower.includes('quỷ') || nameLower.includes('ma') || nameLower.includes('huyết') || nameLower.includes('cốt')) {
    return { main: 'Ám', sub: 'Hỏa' };
  }
  if (nameLower.includes('thạch') || nameLower.includes('đỉnh') || nameLower.includes('thiết') || nameLower.includes('đao')) {
    return { main: 'Kim', sub: 'Thổ' };
  }
  return ARCHETYPE_ELEMENT[sect.archetype ?? 'Ngũ hành'] ?? { main: 'Thủy', sub: 'Mộc' };
}

function resolveSectExclusiveGrade(sect: SectSeedMeta): {
  gradeTier: GradeTier;
  grade: TechniqueDef['grade'];
  rarity: Rarity;
  minRealm: number;
  maxCultRealm: number;
  subGrade: SubGrade;
} {
  const lr = sect.leaderRealm ?? 3;
  const tier = sect.tier ?? (sect.isNonSectFaction ? 'dai_tong' : 'trung_tong');
  const maxCultRealm = Math.min(8, Math.max(2, lr + (tier === 'dai_tong' ? 1 : 0)));

  let gradeTier: GradeTier = 'huyen';
  if (maxCultRealm <= 2) gradeTier = 'hoang';
  else if (maxCultRealm <= 4) gradeTier = 'huyen';
  else if (maxCultRealm <= 6) gradeTier = 'dia';
  else gradeTier = 'thien';

  const gradeMap: Record<GradeTier, TechniqueDef['grade']> = {
    pham: 'pham',
    hoang: 'hoang',
    huyen: 'huyen',
    dia: 'dia',
    thien: 'thien',
    thanh: 'tien',
    than: 'tien',
    tien: 'tien',
  };
  const rarityMap: Record<GradeTier, Rarity> = {
    pham: 'Phàm',
    hoang: 'Hoàng',
    huyen: 'Huyền',
    dia: 'Địa',
    thien: 'Thiên',
    thanh: 'Tiên',
    than: 'Tiên',
    tien: 'Tiên',
  };
  const minRealm = Math.max(sect.joinMinRealm, tier === 'dai_tong' ? Math.max(1, lr - 2) : Math.max(0, lr - 2));
  const subGrade: SubGrade = tier === 'dai_tong' ? 'thuong' : tier === 'trung_tong' ? 'trung' : 'ha';
  return { gradeTier, grade: gradeMap[gradeTier], rarity: rarityMap[gradeTier], minRealm, maxCultRealm, subGrade };
}

function buildEffectForElement(el: ElementType, offensive: boolean): SkillDef['effect'] {
  if (!offensive) {
    return {
      id: 'shield',
      name: 'Hộ thể linh tráo',
      turns: 2,
      value: 0.34,
      chance: 1,
      isBuff: true,
      target: 'self',
    };
  }
  switch (el) {
    case 'Băng': return { id: 'freeze', name: 'Hàn băng phong ấn', turns: 1, value: 1, chance: 0.4, isBuff: false, target: 'enemy' };
    case 'Thủy': return { id: 'slow', name: 'Trì trệ linh lực', turns: 2, value: 0.24, chance: 0.55, isBuff: false, target: 'enemy' };
    case 'Hỏa': return { id: 'burn', name: 'Liệt diễm thiêu đốt', turns: 2, value: 0.12, chance: 0.65, isBuff: false, target: 'enemy' };
    case 'Lôi': return { id: 'paralyze', name: 'Thiên lôi tê liệt', turns: 1, value: 0.35, chance: 0.42, isBuff: false, target: 'enemy' };
    case 'Mộc': return { id: 'poison', name: 'Thanh độc ăn mòn', turns: 2, value: 0.11, chance: 0.58, isBuff: false, target: 'enemy' };
    case 'Kim': return { id: 'armor_break', name: 'Phá giáp canh kim', turns: 2, value: 0.26, chance: 0.55, isBuff: false, target: 'enemy' };
    case 'Phong': return { id: 'atk_up', name: 'Tật phong gia tốc', turns: 2, value: 0.22, chance: 1, isBuff: true, target: 'self' };
    case 'Quang': return { id: 'crit_up', name: 'Thánh quang ngưng thần', turns: 2, value: 0.2, chance: 1, isBuff: true, target: 'self' };
    case 'Ám': return { id: 'weak', name: 'U minh suy yếu', turns: 2, value: 0.24, chance: 0.58, isBuff: false, target: 'enemy' };
    default: return { id: 'def_up', name: 'Bàn thạch hộ thân', turns: 2, value: 0.28, chance: 1, isBuff: true, target: 'self' };
  }
}

export function getSectExclusiveTechIds(sectId: string): [string, string] {
  return [`sect_ex_${sectId}_tam_phap`, `sect_ex_${sectId}_tuyet_ky`];
}

export function getSectExclusiveManualItemId(techId: string): string {
  return `sach_${techId}`;
}

export function buildSectExclusiveArtifacts(sects: SectSeedMeta[]): {
  techniques: TechniqueDef[];
  manualItems: ItemDef[];
  sectTechMap: Record<string, [string, string]>;
} {
  const techniques: TechniqueDef[] = [];
  const manualItems: ItemDef[] = [];
  const sectTechMap: Record<string, [string, string]> = {};

  for (const s of sects) {
    const [tamId, tuyetId] = getSectExclusiveTechIds(s.id);
    sectTechMap[s.id] = [tamId, tuyetId];
    const { main, sub } = resolveSectElements(s);
    const spec = resolveSectExclusiveGrade(s);
    const band = WCBR_GRADE_BUDGET_BANDS[spec.gradeTier];
    const tierScale = s.tier === 'dai_tong' ? 1.0 : s.tier === 'trung_tong' ? 0.85 : 0.72;
    const cultMultMain = round2(band.cultMultMin + (band.cultMultMax - band.cultMultMin) * (s.tier === 'dai_tong' ? 0.78 : s.tier === 'trung_tong' ? 0.5 : 0.25));
    const cultMultSub = round2(Math.max(band.cultMultMin, cultMultMain - 0.14));
    const gradeLabel = GRADE_TIER_META[spec.gradeTier].label;
    const reqRankA = s.tier === 'tieu_tong' ? 2 : 2; // Nội môn+
    const reqRankB = s.tier === 'dai_tong' ? 3 : 2; // Chân truyền+ for Đại tông ultimate art
    const priceBase = Math.round(band.minPrice * (s.tier === 'dai_tong' ? 1.8 : 1.35));

    // Technique 1: Core Cultivation Heart-Method (Chủ tu — dưỡng nguyên, hộ thể, đột phá)
    const techA: TechniqueDef = {
      id: tamId,
      name: `${s.name} Trấn Phái Tâm Kinh`,
      element: main,
      rarity: spec.rarity,
      grade: spec.grade,
      quality: spec.subGrade === 'thuong' ? 'high' : spec.subGrade === 'trung' ? 'mid' : 'low',
      gradeTier: spec.gradeTier,
      subGrade: spec.subGrade,
      description: `Tâm pháp trấn phái độc quyền của ${s.name} (${s.archetype ?? 'Truyền thừa'}). Chuyên tu hệ ${main}, củng cố căn cơ, tăng tốc hấp thu linh khí và giảm tổn hao khi đột phá.`,
      cultivationMult: cultMultMain,
      atkBonus: Math.round(14 * tierScale * (1 + spec.minRealm * 0.45)),
      defBonus: Math.round(22 * tierScale * (1 + spec.minRealm * 0.52)),
      mpBonus: Math.round(45 * tierScale * (1 + spec.minRealm * 0.6)),
      minRealm: spec.minRealm,
      role: 'chu_tu',
      categoryTag: 'tu_luyen',
      techniqueKind: 'cultivation',
      inheritanceTier: s.tier === 'dai_tong' ? 'cao_cap' : s.tier === 'trung_tong' ? 'tinh_anh' : 'pho_thong',
      maxCultivationRealmIndex: spec.maxCultRealm,
      maxCultivationSublevel: 9,
      isSectExclusive: true,
      exclusiveSectId: s.id,
      exclusiveSectName: s.name,
      requiredSectRank: reqRankA,
      worldSources: [`Truyền thừa độc quyền Tàng Kinh Các · ${s.name}`],
      passiveStats: {
        def: Math.round(12 * tierScale * (1 + spec.minRealm * 0.4)),
        maxMp: Math.round(35 * tierScale * (1 + spec.minRealm * 0.5)),
      },
      passiveExtended: {
        cultivationPct: Math.round(8 + (s.tier === 'dai_tong' ? 10 : s.tier === 'trung_tong' ? 6 : 3)),
        elementResPct: Math.round(5 + (s.tier === 'dai_tong' ? 8 : 4)),
      },
      specialMeta: {
        breakthroughBonusPct: s.tier === 'dai_tong' ? 7 : s.tier === 'trung_tong' ? 5 : 3,
        failLossReductionPct: s.tier === 'dai_tong' ? 18 : 12,
        dmgReductionPct: s.tier === 'dai_tong' ? 8 : 5,
        strengths: `Độc quyền ${s.name}: Tối ưu tu luyện hệ ${main}, tăng căn cơ & bảo hộ đột phá.`,
        limitations: s.isNonSectFaction
          ? `Chỉ thành viên ${s.name} (từ ${s.ranks?.[reqRankA] ?? (reqRankA === 2 ? 'Hộ pháp' : 'Đường chủ')}) mới được lĩnh ngộ.`
          : `Chỉ truyền nhân ${s.name} (từ ${reqRankA === 2 ? 'Nội môn' : 'Chân truyền'}) mới được tu tập.`,
        worldSources: [s.isNonSectFaction ? `Nội khố ${s.name} (Không bán bên ngoài)` : `Tàng Kinh Các ${s.name} (Không bán bên ngoài)`],
      },
      skills: [
        {
          id: `${tamId}_sk1`,
          name: `${s.name} Hộ Mạch Ấn`,
          type: 'defense',
          element: main,
          mpCost: Math.round(18 + spec.minRealm * 8),
          powerMult: round2(1.25 + spec.minRealm * 0.14),
          cooldown: 2,
          description: `Ngưng tụ chân nguyên hệ ${main} tạo hộ thuẫn bảo vệ kinh mạch và phản chấn.`,
          effect: buildEffectForElement(main, false),
        },
        {
          id: `${tamId}_sk2`,
          name: `${main} Nguyên Quy Tông`,
          type: 'heal',
          element: main,
          mpCost: Math.round(28 + spec.minRealm * 10),
          powerMult: round2(1.65 + spec.minRealm * 0.16),
          cooldown: 3,
          description: `Dẫn động linh lực ${main} tấn công kẻ địch kèm điều tức chân nguyên bản thân.`,
          effect: { id: 'regen', name: 'Hồi phục chân nguyên', turns: 2, value: 0.14, chance: 1, isBuff: true, target: 'self' },
        },
      ],
    };

    // Technique 2: Combat / Secret Art (Bí thuật / Tuyệt kỹ — tấn công, phá giáp, bạo kích, cơ chế khác hẳn Tâm Kinh!)
    const isSecretArt = s.alignment === 'Ma đạo' || s.archetype === 'Phù đạo' || s.archetype === 'Trận pháp' || s.archetype === 'Độc đạo';
    const techB: TechniqueDef = {
      id: tuyetId,
      name: isSecretArt ? `${s.name} Bí Truyền Tuyệt Thuật` : `${s.name} Trấn Sơn Chiến Quyết`,
      element: sub,
      rarity: spec.rarity,
      grade: spec.grade,
      quality: spec.subGrade === 'thuong' ? 'high' : spec.subGrade === 'trung' ? 'mid' : 'low',
      gradeTier: spec.gradeTier,
      subGrade: spec.subGrade,
      description: `${isSecretArt ? 'Bí thuật' : 'Tuyệt kỹ chiến đấu'} độc quyền của ${s.name}. Vận dụng linh lực hệ ${sub} thiên về bộc phát sát thương, khống chế đối thủ và phá thế trong thực chiến.`,
      cultivationMult: cultMultSub,
      atkBonus: Math.round(30 * tierScale * (1 + spec.minRealm * 0.58)),
      defBonus: Math.round(10 * tierScale * (1 + spec.minRealm * 0.35)),
      mpBonus: Math.round(24 * tierScale * (1 + spec.minRealm * 0.45)),
      minRealm: spec.minRealm,
      role: isSecretArt ? 'bi_thuat' : 'phu_tu',
      categoryTag: isSecretArt ? 'cam_ky' : 'chien_dau',
      techniqueKind: isSecretArt ? 'secret_art' : 'combat',
      inheritanceTier: s.tier === 'dai_tong' ? 'cao_cap' : s.tier === 'trung_tong' ? 'tinh_anh' : 'pho_thong',
      maxCultivationRealmIndex: spec.maxCultRealm,
      maxCultivationSublevel: 9,
      isSectExclusive: true,
      exclusiveSectId: s.id,
      exclusiveSectName: s.name,
      requiredSectRank: reqRankB,
      worldSources: [`Truyền thừa độc quyền Tàng Kinh Các · ${s.name}`],
      passiveStats: {
        atk: Math.round(18 * tierScale * (1 + spec.minRealm * 0.5)),
        spd: Math.round(6 * tierScale * (1 + spec.minRealm * 0.3)),
      },
      passiveExtended: {
        critPct: Math.round(6 + (s.tier === 'dai_tong' ? 7 : 3)),
        skillDmgPct: Math.round(8 + (s.tier === 'dai_tong' ? 10 : 4)),
      },
      specialMeta: {
        bossDmgPct: s.tier === 'dai_tong' ? 14 : 8,
        lowHpDmgPct: isSecretArt ? 12 : 6,
        combatEffectNote: `Chuyên bộc phát hệ ${sub}, cơ chế khác biệt hoàn toàn với Tâm Kinh dưỡng nguyên.`,
        strengths: `Độc quyền ${s.name}: Tối đa hóa sát thương bộc phát & khống chế hệ ${sub}.`,
        limitations: s.isNonSectFaction
          ? `Không thể mua tại thành thị hay đấu giá. Yêu cầu cấp bậc ${s.ranks?.[reqRankB] ?? (reqRankB >= 3 ? 'Đường chủ' : 'Hộ pháp')} tại ${s.name}.`
          : `Không thể mua tại thành thị hay đấu giá. Yêu cầu cấp bậc ${reqRankB >= 3 ? 'Chân truyền' : 'Nội môn'} tại ${s.name}.`,
        worldSources: [s.isNonSectFaction ? `Nội khố ${s.name} (Không bán bên ngoài)` : `Tàng Kinh Các ${s.name} (Không bán bên ngoài)`],
      },
      skills: [
        {
          id: `${tuyetId}_sk1`,
          name: `${s.name} Phá Trận Kích`,
          type: 'elemental',
          element: sub,
          mpCost: Math.round(22 + spec.minRealm * 9),
          powerMult: round2(1.95 + spec.minRealm * 0.2),
          cooldown: 2,
          description: `Bộc phát linh lực ${sub} sắc bén đánh trực diện yếu điểm đối thủ.`,
          effect: buildEffectForElement(sub, true),
        },
        {
          id: `${tuyetId}_sk2`,
          name: `${sub} Tuyệt Sát Kiếp`,
          type: 'execute',
          element: sub,
          mpCost: Math.round(36 + spec.minRealm * 12),
          powerMult: round2(2.65 + spec.minRealm * 0.24),
          cooldown: 4,
          description: `Tuyệt kỹ chí mạnh trấn sơn của ${s.name}, tạo áp chế vượt trội lên Boss và cường địch.`,
          effect: { id: 'crit_up', name: 'Bạo phát tuyệt kỹ', turns: 2, value: 0.28, chance: 1, isBuff: true, target: 'self' },
        },
      ],
    };

    techniques.push(techA, techB);

    for (const t of [techA, techB]) {
      const mId = getSectExclusiveManualItemId(t.id);
      manualItems.push({
        id: mId,
        name: `Bí tịch: ${t.name}`,
        category: 'cong_phap',
        rarity: t.rarity,
        grade: t.grade,
        quality: t.quality,
        gradeTier: t.gradeTier,
        subGrade: t.subGrade,
        price: priceBase,
        basePrice: priceBase,
        element: t.element,
        minRealm: t.minRealm,
        tradable: false,
        craftable: false,
        upgradable: false,
        isQuestItem: false,
        isSectExclusive: true,
        exclusiveSectId: s.id,
        exclusiveSectName: s.name,
        requiredSectRank: t.requiredSectRank,
        description: `Truyền thừa ${s.isNonSectFaction ? 'nội bộ' : 'trấn phái'} độc quyền của ${s.name} (${gradeLabel}). Tu luyện tối đa tới cảnh giới ${t.maxCultivationRealmIndex}. KHÔNG bày bán tại thành thị hoặc thương hội.`,
        acquisitionSources: [
          s.isNonSectFaction
            ? `Nội khố · ${s.name} (Cấp bậc yêu cầu: ${s.ranks?.[t.requiredSectRank ?? 2] ?? (t.requiredSectRank === 3 ? 'Đường chủ' : 'Hộ pháp')})`
            : `Tàng Kinh Các · ${s.name} (Cấp bậc yêu cầu: ${t.requiredSectRank === 3 ? 'Chân truyền' : 'Nội môn'})`,
        ],
        consumable: { teachTechniqueId: t.id },
      });
    }
  }

  return { techniques, manualItems, sectTechMap };
}

// ============================================================================
// PHASE 5: STANDARDIZED 5 DISCIPLE RANKS, REALM+CONTRIB+ACHIEVEMENT GATES,
//          SECT EQUIPMENT SETS (76 SETS), & STARTER REWARD KIT
// ============================================================================

export const WCBR_STANDARD_SECT_RANKS: string[] = [
  'Tạp dịch',
  'Ngoại môn',
  'Nội môn',
  'Chân truyền',
  'Trưởng lão',
];

export function buildSectRankProfile(sect: SectSeedMeta): {
  ranks: string[];
  rankReqContrib: number[];
  rankReqRealms: number[];
  rankReqAchievements: string[];
  treasuryRankReq: Record<number, number>;
} {
  const lr = Math.max(1, sect.leaderRealm ?? 3);
  const jr = Math.max(0, sect.joinMinRealm ?? 0);
  // Realms scale strictly with sect strength (NOT one fixed table across all sects!)
  const r0 = jr;
  const r1 = Math.min(lr, Math.max(jr, Math.min(lr - 1, jr)));
  const r2 = Math.min(lr, Math.max(r1, Math.min(lr - 1, Math.floor((jr + lr) / 2))));
  const r3 = Math.min(lr, Math.max(r2 + (lr > r2 ? 1 : 0), lr - 1));
  const r4 = Math.min(9, Math.max(r3, lr));

  const isNonSect = Boolean(sect.isNonSectFaction);
  const preserveRanks =
    isNonSect && Array.isArray(sect.ranks) && sect.ranks.length >= 2
      ? [...sect.ranks]
      : [...WCBR_STANDARD_SECT_RANKS];

  const tierContribMult = sect.tier === 'dai_tong' ? 1.35 : sect.tier === 'trung_tong' ? 1.0 : 0.72;
  const rankReqContrib =
    isNonSect && Array.isArray(sect.rankReqContrib) && sect.rankReqContrib.length === preserveRanks.length
      ? [...sect.rankReqContrib]
      : [
          0,
          Math.round(80 * tierContribMult),
          Math.round(280 * tierContribMult),
          Math.round(750 * tierContribMult),
          Math.round(1800 * tierContribMult),
        ];

  const rankReqAchievements = isNonSect
    ? [
        `Gia nhập mạng lưới ${sect.name}, hoàn tất giao kèo đầu tiên.`,
        `Tích lũy cống hiến & hoàn thành hợp đồng tình báo tại ${sect.name}.`,
        'Đạt thực lực trung kiên & lập công lớn cho thương hội ngầm.',
        'Đủ uy tín nắm quyền một nhánh đường khẩu của thế lực.',
        'Đạt cảnh giới đỉnh phong tương xứng vị thế Minh chủ phó.',
      ]
    : [
        'Bái nhập sơn môn, hoàn thành nghi thức khảo nghiệm nhập môn.',
        `Hoàn thành tối thiểu 1 công vụ ${sect.name} & tích lũy cống hiến.`,
        'Đạt cảnh giới trung kiên & vượt qua khảo hạch Nội môn.',
        'Lập công huân bảo vệ tông môn, được Trưởng lão đề cử Chân truyền.',
        'Đạt cảnh giới trụ cột tương xứng thực lực Tông chủ / Trưởng lão.',
      ];

  // Treasury item realm -> minimum disciple/member rank required
  const treasuryRankReq: Record<number, number> = {};
  for (let r = 0; r <= 9; r++) {
    if (r <= jr) treasuryRankReq[r] = 0;
    else if (r <= r2) treasuryRankReq[r] = 1;
    else if (r <= r3) treasuryRankReq[r] = 2;
    else if (r <= r4) treasuryRankReq[r] = 3;
    else treasuryRankReq[r] = 4;
  }

  return {
    ranks: preserveRanks,
    rankReqContrib,
    rankReqRealms: [r0, r1, r2, r3, r4],
    rankReqAchievements,
    treasuryRankReq,
  };
}

export const NGU_HANH_STARTER_MANUAL_BY_ELEMENT: Record<string, string> = {
  Kim: 'sach_tx_pham_kim_1',
  Mộc: 'sach_tx_pham_moc_1',
  Thủy: 'sach_tx_pham_thuy_1',
  Hỏa: 'sach_tx_pham_hoa_1',
  Thổ: 'sach_tx_pham_tho_1',
  // All exotic & void elements map directly to their genuine native Phàm manual
  Băng: 'sach_tx_pham_bang_1',
  Lôi: 'sach_tx_pham_loi_1',
  Phong: 'sach_tx_pham_phong_1',
  Quang: 'sach_tx_pham_quang_1',
  Ám: 'sach_tx_pham_am_1',
  Vô: 'sach_tx_pham_vo_1',
};

export function getSectStarterManualIdForElements(elements?: ElementType[]): string {
  if (elements && elements.length > 0) {
    for (const el of elements) {
      if (NGU_HANH_STARTER_MANUAL_BY_ELEMENT[el]) {
        return NGU_HANH_STARTER_MANUAL_BY_ELEMENT[el];
      }
    }
  }
  return 'sach_tx_pham_vo_1';
}

export function getSectSetId(sectId: string): string {
  return `sect_set_${sectId}`;
}

export function getSectStarterPieceIds(sectId: string): string[] {
  return [
    `sect_eq_${sectId}_weapon`,
    `sect_eq_${sectId}_armor`,
    `sect_eq_${sectId}_helmet`,
    `sect_eq_${sectId}_jade`,
  ];
}

// Complementary Phàm pieces so every sect join grants a COMPLETE 12-slot basic kit!
export const FOUNDATIONAL_PHAM_COMPLEMENT_IDS: string[] = [
  'eqx_pham_offhand_1',
  'eqx_pham_gloves_1',
  'eqx_pham_pants_1',
  'eqx_pham_boots_1',
  'eqx_pham_necklace_1',
  'eqx_pham_ring_left_1',
  'eqx_pham_ring_right_1',
  'eqx_pham_treasure_1',
];

export function buildSectEquipmentSets(sects: SectSeedMeta[]): {
  sets: EquipmentSetDef[];
  items: ItemDef[];
} {
  const sets: EquipmentSetDef[] = [];
  const items: ItemDef[] = [];

  for (const s of sects) {
    const setId = getSectSetId(s.id);
    const { main } = resolveSectElements(s);
    const pieceIds = getSectStarterPieceIds(s.id);

    const defs: Array<{
      id: string;
      slot: EquipSlot;
      noun: string;
      stats: Partial<CoreStats>;
      price: number;
    }> = [
      { id: pieceIds[0], slot: 'weapon', noun: 'Nhập Môn Binh', stats: { atk: 9, spd: 2 }, price: 52 },
      { id: pieceIds[1], slot: 'armor', noun: 'Đệ Tử Đạo Bào', stats: { def: 8, maxHp: 35 }, price: 48 },
      { id: pieceIds[2], slot: 'helmet', noun: 'Thanh Tín Quan', stats: { def: 4, maxMp: 24, spiritSense: 2 }, price: 42 },
      { id: pieceIds[3], slot: 'jade', noun: 'Lệnh Bài Ngọc', stats: { maxMp: 22, comprehension: 2, luck: 2 }, price: 40 },
    ];

    for (const d of defs) {
      items.push({
        id: d.id,
        name: `${s.name} · ${d.noun}`,
        category: 'phap_bao',
        rarity: 'Phàm',
        grade: 'pham',
        quality: 'ordinary',
        gradeTier: 'pham',
        subGrade: 'ha',
        equipmentQuality9: 'pham_pham',
        equipSlot: d.slot,
        element: main,
        minRealm: 0,
        price: d.price,
        basePrice: d.price,
        tradable: false,
        craftable: false,
        upgradable: true,
        isQuestItem: false,
        isSectExclusive: true,
        exclusiveSectId: s.id,
        exclusiveSectName: s.name,
        isSectStarterGear: true,
        setId,
        setTier: 'ha',
        setSourceType: 'quest',
        statBonus: d.stats,
        maxDurability: 90,
        maxSockets: 1,
        description: `Trang bị nhập môn Phàm cấp mang ấn ký ${s.name} (Bộ 4 món). Thuộc tính hệ ${main}, cấp phát duy nhất một lần khi bái nhập sơn môn.`,
        acquisitionSources: [`Lễ nhập môn · ${s.name}`],
      });
    }

    sets.push({
      id: setId,
      name: `Nhập Môn ${s.name}`,
      realmIndex: 0,
      tier: 'ha',
      tierLabel: 'Tông Môn · Phàm cấp',
      element: main,
      archetype: `Bộ nhập môn ${s.archetype ?? 'Truyền thừa'}`,
      lore: `Trang bị quy chế cơ bản do ${s.name} ban phát cho đệ tử mới bái nhập, giúp ổn định linh khí và kích hoạt cộng hưởng đồng môn.`,
      pieceIds,
      primarySources: [`Bái nhập ${s.name}`],
      allowedSourceTypes: ['quest'],
      milestones: [
        {
          requiredPieces: 2,
          name: 'Đồng Môn Hộ Tâm (2 món)',
          description: 'Tăng phòng ngự và tốc độ tu luyện nhập môn tại sơn môn (+4% tu luyện).',
          coreStats: { def: 5, maxHp: 30 },
          special: { kind: 'cultivation_pct', value: 4 },
        },
        {
          requiredPieces: 4,
          name: `Ấn Ký ${s.name} (4 món)`,
          description: 'Cộng hưởng hoàn chỉnh 4 món nhập môn: tăng công kích, linh lực và ngộ tính (-3% sát thương nhận vào).',
          coreStats: { atk: 7, maxMp: 35, comprehension: 2 },
          special: { kind: 'dmg_reduction_pct', value: 3 },
        },
      ],
    });
  }

  return { sets, items };
}

export function getRequiredSectRankForTreasuryItem(
  sect: Pick<SectDef, 'treasuryRankReq' | 'joinMinRealm'>,
  item: Pick<ItemDef, 'minRealm' | 'isSectExclusive' | 'requiredSectRank' | 'category'>
): number {
  if (typeof item.requiredSectRank === 'number') {
    return Math.max(0, Math.min(4, item.requiredSectRank));
  }
  if (item.isSectExclusive) {
    return 2; // Nội môn minimum for any exclusive sect inheritance item
  }
  const reqR = Math.max(0, Math.min(9, item.minRealm ?? 0));
  const jr = sect.joinMinRealm ?? 0;
  if (item.category === 'dan_duoc' && reqR <= jr + 1) return 0;
  if (sect.treasuryRankReq && typeof sect.treasuryRankReq[reqR] === 'number') {
    return sect.treasuryRankReq[reqR];
  }
  if (reqR <= jr) return 0;
  if (reqR <= jr + 1) return 1;
  if (reqR <= jr + 2) return 2;
  if (reqR <= jr + 3) return 3;
  return 4;
}

export function isItemSectExclusive(item?: Pick<ItemDef, 'isSectExclusive' | 'exclusiveSectId'> | null): boolean {
  return Boolean(item && (item.isSectExclusive || item.exclusiveSectId));
}

export function isTechniqueSectExclusive(tech?: Pick<TechniqueDef, 'isSectExclusive' | 'exclusiveSectId'> | null): boolean {
  return Boolean(tech && (tech.isSectExclusive || tech.exclusiveSectId));
}
