import type { LocationDef, PlayerState, TravelMethod, TravelRouteMode } from '../types/game';
import { ITEM_MAP, TECHNIQUE_MAP } from './gameData';

export interface TravelModeConfig {
  id: TravelMethod;
  label: string;
  shortLabel: string;
  description: string;
  /** Multiplier applied to base travel days (0 = fixed teleport days). */
  speedMultiplier: number;
  /** Minimum days per leg. */
  minDays: number;
  /** Fixed days when speedMultiplier is 0 (teleport). */
  fixedDays?: number;
  /** Base MP cost + per-danger-level MP cost. */
  baseMpCost: number;
  mpPerDanger: number;
  maxMpCost: number;
  /** Base spirit stone cost + per-danger-level stone cost. */
  baseStoneCost: number;
  stonePerDanger: number;
  /** Minimum realmIndex to unlock this travel method (fly also checks weapon/technique). */
  minRealm: number;
  /** Whether forbidden/sealed zones block this method. */
  blockedInForbiddenZone: boolean;
  /** Relative chance of triggering road events (0..1.5). */
  eventChanceMult: number;
  /** Relative ambush probability (0..1.5). */
  ambushRiskMult: number;
  /** Relative resource/insight discovery chance during travel. */
  discoveryBonusPct: number;
  /** Allowed event themes for this mode. */
  eventThemes: string[];
  /** Danger exposure multiplier for route risk evaluation. */
  dangerRiskMult: number;
  /** Whether companion beasts provide survival/upkeep bonuses. */
  supportsCompanionFormation: boolean;
}

export const TRAVEL_MODE_CONFIG: Record<TravelMethod, TravelModeConfig> = {
  walk: {
    id: 'walk',
    label: 'Đi bộ',
    shortLabel: 'Bộ hành',
    description: 'Cơ bản, không tốn linh lực hay linh thạch. Chậm nhưng dễ gặp cơ duyên ven đường và an toàn ở khu vực sơ cấp.',
    speedMultiplier: 1.0,
    minDays: 1,
    baseMpCost: 0,
    mpPerDanger: 0,
    maxMpCost: 0,
    baseStoneCost: 0,
    stonePerDanger: 0,
    minRealm: 0,
    blockedInForbiddenZone: false,
    eventChanceMult: 1.0,
    ambushRiskMult: 0.9,
    discoveryBonusPct: 12,
    eventThemes: ['thuong_doi', 'linh_thao', 'npc_encounter', 'roadside_ruin'],
    dangerRiskMult: 1.0,
    supportsCompanionFormation: false,
  },
  fly: {
    id: 'fly',
    label: 'Ngự kiếm',
    shortLabel: 'Ngự kiếm',
    description: 'Rút ngắn ~45% thời gian, tiêu hao linh lực. Yêu cầu Trúc Cơ và phi kiếm/pháp bảo (hoặc đạt Kim Đan tự ngự không). Bị cấm tại một số cấm địa phong tỏa.',
    speedMultiplier: 0.55,
    minDays: 1,
    baseMpCost: 18,
    mpPerDanger: 4,
    maxMpCost: 58,
    baseStoneCost: 0,
    stonePerDanger: 0,
    minRealm: 1,
    blockedInForbiddenZone: true,
    eventChanceMult: 0.65,
    ambushRiskMult: 0.55,
    discoveryBonusPct: 4,
    eventThemes: ['aerial_duel', 'storm_omen', 'distant_treasure'],
    dangerRiskMult: 0.85,
    supportsCompanionFormation: false,
  },
  teleport: {
    id: 'teleport',
    label: 'Truyền tống',
    shortLabel: 'Truyền tống',
    description: 'Di chuyển gần như tức thời (1 ngày) giữa các thành trì có Truyền Tống Trận (hoặc dùng 1 Thần Hành Độn Phù tới trận điểm). Chi phí linh thạch cao, không gặp phục kích.',
    speedMultiplier: 0,
    minDays: 1,
    fixedDays: 1,
    baseMpCost: 0,
    mpPerDanger: 0,
    maxMpCost: 0,
    baseStoneCost: 30,
    stonePerDanger: 16,
    minRealm: 0,
    blockedInForbiddenZone: true,
    eventChanceMult: 0,
    ambushRiskMult: 0,
    discoveryBonusPct: 0,
    eventThemes: [],
    dangerRiskMult: 0.25,
    supportsCompanionFormation: false,
  },
  expedition: {
    id: 'expedition',
    label: 'Viễn chinh',
    shortLabel: 'Viễn chinh',
    description: 'Tổ chức đội hình cùng linh thú & vật tư cho hành trình xa. Tốn ít linh thạch tiếp tế, đi chậm hơn nhưng tăng ngộ đạo, phát hiện tài nguyên và giảm nguy cơ phục kích nhờ linh thú hộ vệ.',
    speedMultiplier: 1.35,
    minDays: 2,
    baseMpCost: 0,
    mpPerDanger: 0,
    maxMpCost: 0,
    baseStoneCost: 6,
    stonePerDanger: 3,
    minRealm: 0,
    blockedInForbiddenZone: false,
    eventChanceMult: 1.35,
    ambushRiskMult: 1.15,
    discoveryBonusPct: 35,
    eventThemes: ['ruin_discovery', 'rare_herb', 'ambush', 'dao_insight'],
    dangerRiskMult: 0.72,
    supportsCompanionFormation: true,
  },
};

export interface RouteObjectiveWeights {
  id: TravelRouteMode;
  label: string;
  description: string;
  daysWeight: number;
  stoneWeight: number;
  mpWeight: number;
  dangerWeight: number;
  ambushWeight: number;
  discoveryDiscount: number;
}

/**
 * Distinct Dijkstra objective weight profiles so Balanced / Fastest / Cheapest
 * truly optimize different goals without artificially hiding valid modes.
 */
export const ROUTE_MODE_WEIGHTS: Record<TravelRouteMode, RouteObjectiveWeights> = {
  fastest: {
    id: 'fastest',
    label: 'Nhanh nhất',
    description: 'Ưu tiên tổng thời gian hành trình ngắn nhất (chấp nhận tốn linh thạch / linh lực hơn).',
    daysWeight: 120,
    stoneWeight: 0.04,
    mpWeight: 0.08,
    dangerWeight: 1.5,
    ambushWeight: 0.5,
    discoveryDiscount: 0,
  },
  cheapest: {
    id: 'cheapest',
    label: 'Tiết kiệm',
    description: 'Ưu tiên chi phí linh thạch và linh lực thấp nhất (chấp nhận đi đường bộ lâu hơn).',
    daysWeight: 1.2,
    stoneWeight: 80,
    mpWeight: 1.8,
    dangerWeight: 3.0,
    ambushWeight: 2.0,
    discoveryDiscount: 0,
  },
  balanced: {
    id: 'balanced',
    label: 'Cân bằng',
    description: 'Tối ưu tổng hợp giữa thời gian, chi phí, mức nguy hiểm, nguy cơ phục kích và lợi ích đội hình.',
    daysWeight: 14,
    stoneWeight: 1.15,
    mpWeight: 0.25,
    dangerWeight: 9.5,
    ambushWeight: 6.5,
    discoveryDiscount: 2.2,
  },
};

export interface FlightEligibilityResult {
  eligible: boolean;
  reason?: string;
  sourceLabel?: string;
}

/**
 * Checks whether a player can legally use Ngự Kiếm (flying) on a given leg.
 */
export function checkFlightEligibility(
  player: PlayerState,
  origin: LocationDef | undefined,
  dest: LocationDef
): FlightEligibilityResult {
  const cfg = TRAVEL_MODE_CONFIG.fly;
  if (player.realmIndex < cfg.minRealm) {
    return {
      eligible: false,
      reason: 'Cần đạt cảnh giới Trúc Cơ trở lên mới có thể Ngự Kiếm Phi Hành.',
    };
  }
  if (origin?.isForbiddenZone || dest.isForbiddenZone) {
    return {
      eligible: false,
      reason: `Trận pháp cấm không tại ${dest.isForbiddenZone ? dest.name : origin?.name ?? 'khu vực này'} phong tỏa Ngự Kiếm — phải đi bộ hoặc viễn chinh.`,
    };
  }
  const weaponId = player.equipped?.weapon;
  const forgedWeapon = player.equippedForged?.weapon
    ? (player.forgedEquipments ?? []).find((f) => f.uid === player.equippedForged?.weapon)
    : undefined;
  const weaponDef = weaponId ? ITEM_MAP[weaponId] : undefined;
  const hasFlyingWeapon =
    Boolean(forgedWeapon && forgedWeapon.durability > 0) ||
    Boolean(
      weaponDef &&
        (weaponDef.weaponArchetype === 'kiem' ||
          weaponDef.category === 'phap_bao' ||
          weaponDef.name.toLowerCase().includes('phi kiếm') ||
          weaponDef.name.toLowerCase().includes('kiếm'))
    );

  const hasFlightTechnique = (player.knownTechniqueIds ?? []).some((tid) => {
    const t = TECHNIQUE_MAP[tid];
    if (!t) return false;
    const text = `${t.name} ${t.description}`.toLowerCase();
    return text.includes('kiếm') || text.includes('phong') || text.includes('phi hành') || text.includes('ngự');
  });

  if (player.realmIndex >= 2) {
    return {
      eligible: true,
      sourceLabel: hasFlyingWeapon ? weaponDef?.name ?? 'Phi kiếm bản mệnh' : 'Độn quang Kim Đan',
    };
  }

  if (hasFlyingWeapon) {
    return {
      eligible: true,
      sourceLabel: forgedWeapon?.name ?? weaponDef?.name ?? 'Phi kiếm',
    };
  }
  if (hasFlightTechnique) {
    return {
      eligible: true,
      sourceLabel: 'Công pháp ngự phong/kiếm quyết',
    };
  }
  return {
    eligible: false,
    reason: 'Cần trang bị phi kiếm/pháp bảo (hoặc học kiếm quyết/phong độn, hoặc đạt Kim Đan) để Ngự Kiếm.',
  };
}

export function getExpeditionCompanionBonus(player: PlayerState): {
  activeCount: number;
  ambushReductionPct: number;
  discoveryBonusPct: number;
  supplyDiscountPct: number;
  hasHealingSupply: boolean;
} {
  const living = (player.beasts ?? []).filter((b) => (b.hp ?? 1) > 0);
  const activeCount = Math.min(3, living.length);
  const hasHealingSupply = player.inventory.some((it) => {
    if (it.qty <= 0) return false;
    const def = ITEM_MAP[it.itemId];
    return Boolean(def?.consumable?.hp && def.consumable.hp > 0);
  });
  return {
    activeCount,
    ambushReductionPct: Math.min(45, activeCount * 15),
    discoveryBonusPct: activeCount * 8 + (hasHealingSupply ? 6 : 0),
    supplyDiscountPct: Math.min(30, activeCount * 10),
    hasHealingSupply,
  };
}

export function computeTeleportStoneCost(origin: LocationDef | undefined, dest: LocationDef): number {
  const cfg = TRAVEL_MODE_CONFIG.teleport;
  const crossContinent =
    origin?.continentId && dest.continentId && origin.continentId !== dest.continentId;
  const contSurcharge = crossContinent ? 45 : 0;
  return Math.max(cfg.baseStoneCost, cfg.baseStoneCost + dest.dangerLevel * cfg.stonePerDanger + contSurcharge);
}

export function computeExpeditionStoneCost(player: PlayerState, dest: LocationDef): number {
  const cfg = TRAVEL_MODE_CONFIG.expedition;
  const bonus = getExpeditionCompanionBonus(player);
  const raw = cfg.baseStoneCost + dest.dangerLevel * cfg.stonePerDanger;
  return Math.max(4, Math.round(raw * (1 - bonus.supplyDiscountPct / 100)));
}
