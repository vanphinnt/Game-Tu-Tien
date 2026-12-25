import type { QuestCategoryId, QuestDifficulty } from '../../types/game';
import { CULTIVATION_BALANCE } from '../cultivationBalanceConfig';

/**
 * Balanced piecewise quest reward scaling curve across realms 0..9.
 * Replaces the old exponential 2.05^realmIndex (which inflated realm 9 to 640x).
 * Realm 0..9 multipliers: 1.0 → 29.0 (controlled, sustainable economy).
 */
export const REALM_REWARD_SCALE_CURVE: readonly number[] = [
  1.0,  // 0: Luyện Khí
  1.85, // 1: Trúc Cơ
  3.1,  // 2: Kim Đan
  4.9,  // 3: Nguyên Anh
  7.2,  // 4: Hóa Thần
  10.2, // 5: Luyện Hư
  13.8, // 6: Hợp Thể
  18.0, // 7: Đại Thừa
  23.0, // 8: Độ Kiếp
  29.0, // 9: Đăng Tiên
];

export const CATEGORY_REWARD_MULT: Record<QuestCategoryId, number> = {
  main_story: 1.45,
  breakthrough: 1.35,
  bounty: 1.25,
  world_event: 1.2,
  exploration: 1.15,
  sect: 1.05,
  side: 1.0,
  crafting: 0.95,
  gathering: 0.9,
  companion: 0.95,
  daily: 0.6,
};

export const DIFFICULTY_REWARD_MULT: Record<QuestDifficulty, number> = {
  easy: 0.8,
  normal: 1.0,
  hard: 1.35,
  boss: 1.75,
  legendary: 2.1,
};

export function getQuestRewardScale(realmIndex: number): number {
  const idx = Math.max(0, Math.min(REALM_REWARD_SCALE_CURVE.length - 1, Math.round(realmIndex)));
  return REALM_REWARD_SCALE_CURVE[idx];
}

export function computeBalancedQuestRewardsV2(
  realmIndex: number,
  options: {
    category?: QuestCategoryId;
    difficulty?: QuestDifficulty;
    repeatable?: boolean;
    investmentBonus?: number; // extra stones to offset crafting/travel cost without profit arbitrage
  } = {}
): { spiritStones: number; exp: number; reputation: number; sectContrib: number } {
  const r = Math.max(0, Math.min(9, Math.round(realmIndex)));
  const rScale = getQuestRewardScale(r);
  const catMult = CATEGORY_REWARD_MULT[options.category ?? 'side'] ?? 1.0;
  const diffMult = DIFFICULTY_REWARD_MULT[options.difficulty ?? 'normal'] ?? 1.0;
  const repeatPenalty = options.repeatable ? 0.65 : 1.0;
  const totalMult = rScale * catMult * diffMult * repeatPenalty;

  const expScale = options.category === 'main_story' ? CULTIVATION_BALANCE.mainQuestExpScale : 1;
  return {
    spiritStones: Math.round(58 * totalMult + (options.investmentBonus ?? 0)),
    exp: Math.round(80 * totalMult * expScale),
    reputation: Math.round((12 + r * 8) * catMult * diffMult * repeatPenalty),
    sectContrib: Math.round((10 + r * 6) * catMult * diffMult * repeatPenalty),
  };
}
