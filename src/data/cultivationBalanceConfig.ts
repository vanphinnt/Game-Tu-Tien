// ============================================================================
// STAGE 11.2 – CENTRALIZED CULTIVATION, EXP & LIFESPAN BALANCE CONFIG
// "TRƯỜNG SINH LỘ" — Authentic centuries-scale progression with real longevity pressure.
// Rules preserved:
//   - World Time speed (1x..500x) NEVER multiplies EXP/day.
//   - Đan Cực phẩm creates 0 toxin; over-realm (+1) pills still suffer backlash.
//   - Nhân / Địa / Thiên Trúc Cơ paths remain intact.
// ============================================================================

import type { PlayerState } from '../types/game';

export const CULTIVATION_BALANCE = {
  /** Base EXP at Luyện Khí layer 1 (rebalanced up from 100 -> 450) */
  expBaseZero: 450,
  /** Per-realm multiplicative EXP ratio (rebalanced up from 1.55 -> 2.65) */
  expRealmRatio: 2.65,
  /** Per sub-stage linear increment inside each major realm (up from 0.12 -> 0.22) */
  subStageStepExp: 0.22,

  /** Base daily cultivation rate before root/talent/location/formation multipliers (down from 3.8 -> 1.2) */
  baseDailyCultivationRate: 1.2,
  /** Per-realm gentle resonance growth (exponential base per realmIndex) */
  realmResonanceBase: 1.1,

  /** Soft cap on normal stat/root/talent/foundation multipliers */
  maxNormalMult: 2.55,
  minNormalMult: 0.55,
  /** Soft cap on environmental multipliers (location qi, formation, cave, sect) */
  maxEnvMult: 2.35,

  /** Story quest EXP scaling factor — favors narrative/relations/items over raw EXP dumps */
  mainQuestExpScale: 0.45,

  /** Starting mortal base lifespan before talent/item/realm bonuses */
  startingBaseLifespan: 85,

  /** Low lifespan warning thresholds (remaining years) */
  lifespanWarningYears: {
    critical: 12,
    warning: 30,
    caution: 60,
  },

  /** Continuous seclusion soft diminishing returns (keeps seclusion viable, rewards variety) */
  seclusionDiminishingSteps: [
    { minDays: 720, mult: 0.65, label: 'Đạo tâm đình trệ (bế quan quá 2 năm liên tục)' },
    { minDays: 360, mult: 0.78, label: 'Mệt mỏi linh mạch (bế quan quá 1 năm liên tục)' },
    { minDays: 180, mult: 0.88, label: 'Giảm nhẹ hiệu suất (bế quan quá 6 tháng liên tục)' },
    { minDays: 90, mult: 0.94, label: 'Tích lũy cần điều tức (bế quan quá 3 tháng liên tục)' },
  ],
} as const;

/** Balanced lifespan gain per major realm breakthrough (R0..R9) */
export const REALM_LIFESPAN_GAINS: readonly number[] = [
  0,     // R0 Luyện Khí (mortal base ~85)
  115,   // R1 Trúc Cơ   (~200 total)
  280,   // R2 Kim Đan   (~480 total)
  550,   // R3 Nguyên Anh (~1,030 total)
  1100,  // R4 Hóa Thần  (~2,130 total)
  2200,  // R5 Luyện Hư  (~4,330 total)
  4000,  // R6 Hợp Thể   (~8,330 total)
  7500,  // R7 Đại Thừa  (~15,830 total)
  14000, // R8 Độ Kiếp   (~29,830 total)
  30000, // R9 Đăng Tiên (~59,830 total)
];

export function getSeclusionEfficiencyInfo(continuousDays = 0): {
  mult: number;
  label: string | null;
} {
  const days = Math.max(0, Math.round(continuousDays));
  for (const step of CULTIVATION_BALANCE.seclusionDiminishingSteps) {
    if (days >= step.minDays) {
      return { mult: step.mult, label: step.label };
    }
  }
  return { mult: 1, label: null };
}

export interface LifespanSummary {
  age: number;
  baseLifespan: number;
  lifespanBonus: number;
  lifespanLost: number;
  maxLifespan: number;
  remainingYears: number;
  usedPct: number;
  warningLevel: 'safe' | 'caution' | 'warning' | 'critical';
  warningText: string | null;
}

export function getLifespanSummary(player: PlayerState): LifespanSummary {
  const baseLifespan = Math.max(40, Math.round(player.baseLifespan ?? CULTIVATION_BALANCE.startingBaseLifespan));
  const maxLifespan = Math.max(1, Math.round(player.lifespan));
  const lifespanLost = Math.max(0, Math.round(player.lifespanLost ?? 0));
  const lifespanBonus =
    player.lifespanBonus !== undefined
      ? Math.max(0, Math.round(player.lifespanBonus))
      : Math.max(0, maxLifespan + lifespanLost - baseLifespan);
  const age = Math.max(0, Number(player.age.toFixed(1)));
  const remainingYears = Math.max(0, Number((maxLifespan - age).toFixed(1)));
  const usedPct = Math.max(0, Math.min(100, Math.round((age / maxLifespan) * 100)));

  let warningLevel: LifespanSummary['warningLevel'] = 'safe';
  let warningText: string | null = null;
  if (remainingYears <= CULTIVATION_BALANCE.lifespanWarningYears.critical) {
    warningLevel = 'critical';
    warningText = `Thọ nguyên nguy cấp! Chỉ còn ${remainingYears} năm — cần đột phá đại cảnh giới hoặc dùng đan diên thọ ngay.`;
  } else if (remainingYears <= CULTIVATION_BALANCE.lifespanWarningYears.warning) {
    warningLevel = 'warning';
    warningText = `Thọ nguyên sắp cạn (${remainingYears} năm còn lại). Hãy ưu tiên chuẩn bị đột phá!`;
  } else if (remainingYears <= CULTIVATION_BALANCE.lifespanWarningYears.caution) {
    warningLevel = 'caution';
    warningText = `Đại hạn đang dần đến gần (${remainingYears} năm còn lại).`;
  }

  return {
    age,
    baseLifespan,
    lifespanBonus,
    lifespanLost,
    maxLifespan,
    remainingYears,
    usedPct,
    warningLevel,
    warningText,
  };
}
