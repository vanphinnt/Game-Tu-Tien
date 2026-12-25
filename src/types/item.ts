import type { EquipSlot, ItemCategory, Rarity } from './game';

/**
 * 6 canonical item/technique grades strictly separated from quality.
 * Realm mapping:
 *  - 0 Luyện Khí: pham | hoang
 *  - 1 Trúc Cơ: hoang
 *  - 2 Kim Đan, 3 Nguyên Anh: huyen
 *  - 4 Hóa Thần, 5 Luyện Hư: dia
 *  - 6 Hợp Thể, 7 Đại Thừa: thien
 *  - 8 Độ Kiếp, 9 Đăng Tiên: tien
 */
export type ItemGrade = 'pham' | 'hoang' | 'huyen' | 'dia' | 'thien' | 'tien';

/** Phẩm chất riêng cho Phàm cấp */
export type OrdinaryItemQuality = 'ordinary' | 'refined';

/** Phẩm chất 4 bậc chuẩn cho Hoàng, Huyền, Địa, Thiên, Tiên */
export type MainItemQuality = 'low' | 'mid' | 'high' | 'extreme';

/** Union phẩm chất thống nhất (không gộp chung với grade) */
export type UnifiedItemQuality = OrdinaryItemQuality | MainItemQuality;

export type PillBacklashSeverity = 'none' | 'light' | 'medium' | 'heavy';

export interface PillBacklashEffect {
  severity: PillBacklashSeverity;
  realmDelta: number;
  hpLossPct: number;
  mpLossPct: number;
  stabilityLoss: number;
  meridianLoss: number;
  cultivationSlowdownDays: number;
  sealTurns: number;
  heartDemonRiskPct: number;
  summary: string;
  /** Backlash triggers from realm mismatch even if pill quality is `extreme` (Cực phẩm). */
  bypassesExtremeQuality: boolean;
}

export type EligibilityLockCode =
  | 'ok'
  | 'missing_item'
  | 'incomplete_item'
  | 'broken_durability'
  | 'wrong_slot'
  | 'realm_too_low'
  | 'over_realm_blocked'
  | 'root_bone_low'
  | 'element_mismatch'
  | 'toxin_too_high'
  | 'cooldown_active'
  | 'buff_cap_reached'
  | 'already_known'
  | 'missing_learned'
  | 'slot_full'
  | 'role_mismatch'
  | 'conflict_group'
  | 'no_active_beast'
  | 'combat_only'
  | 'world_only'
  | 'tribulation_flee_blocked'
  | 'insufficient_mp'
  | 'mp_sealed'
  | 'skill_cooldown'
  | 'no_target'
  | 'non_consumable';

export interface ItemEligibilityResult {
  ok: boolean;
  code: EligibilityLockCode;
  reason: string | null;
  reasons: string[];
  warning: string | null;
  requiredRealm: number;
  playerRealm: number;
  realmDelta: number;
  isOverRealm: boolean;
  isQuestItem: boolean;
  isTradable: boolean;
  isCraftable: boolean;
  isUpgradable: boolean;
  backlash?: PillBacklashEffect;
}

export interface SkillCastCheckResult {
  ok: boolean;
  lockReason: string | null;
  isOverdrive: boolean;
  overdriveRealmDelta: number;
  mpMultiplier: number;
  baseMpCost: number;
  effectiveMpCost: number;
  requiredRealm: number;
  warning: string | null;
}

export interface TalismanActivationCheckResult {
  ok: boolean;
  reason: string | null;
  isOverRealm: boolean;
  realmDelta: number;
  requiredRealm: number;
  mpCost: number;
  mpMultiplier: number;
  usesSpiritStonePower: boolean;
  warning: string | null;
}

export interface LegacyEquippedNotice {
  slot: EquipSlot;
  itemId: string;
  itemName: string;
  requiredRealm: number;
  playerRealm: number;
  reason: string;
}

export interface GradeMetaEntry {
  id: ItemGrade;
  order: number;
  label: string;
  shortLabel: string;
  legacyRarity: Rarity;
  defaultMinRealm: number;
  recommendedRealms: number[];
  supportsFourTierQuality: boolean;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface QualityMetaEntry {
  id: UnifiedItemQuality;
  label: string;
  shortLabel: string;
  statMult: number;
  potencyMult: number;
  durabilityMult: number;
  priceMult: number;
  craftCostMult: number;
  /** Note: `extreme` MUST be 0 (0 đan độc thêm vào, nhưng không tự giải độc có sẵn). */
  toxinMult: number;
  affixBonusChance: number;
  enhanceCapBonus: number;
  color: string;
}

export interface NormalizedItemFlags {
  category: ItemCategory;
  isQuestItem: boolean;
  tradable: boolean;
  craftable: boolean;
  upgradable: boolean;
  sellOnly: boolean;
}
