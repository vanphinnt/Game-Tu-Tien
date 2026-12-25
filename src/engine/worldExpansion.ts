import {
  ENEMY_MAP,
  ITEM_MAP,
  LOCATION_MAP,
  QUEST_MAP,
  RANDOM_EVENTS,
  REALMS,
  WORLD_CONTINENT_MAP,
} from '../data/gameData';
import type {
  ActiveEventModal,
  ItemAcquisitionSource,
  LocationAccessConditionType,
  LocationAccessProfile,
  LocationDef,
  LogEntry,
  PlayerState,
  QuestState,
  RandomEventDef,
  TravelMethod,
  WorldState,
} from '../types/game';
import {
  TRAVEL_MODE_CONFIG,
  checkFlightEligibility,
  computeExpeditionStoneCost,
  computeTeleportStoneCost,
  getExpeditionCompanionBonus,
} from '../data/travelConfig';
import { getFormationAggregate, grantPlayerExp } from './deepCrafting';
import { recordKarma } from './livingWorld';
import { getSecretRealmEntry } from './realmsRuins';
import { canAcceptQuest } from './questCore';
import {
  checkInterContinentTeleportEligibility,
  isMajorCityForInterContinentTeleport,
} from '../data/stage11_2/interContinentTeleport';

export const LOCATION_EVENT_COOLDOWN_DAYS = 8;
export const TRAVEL_EVENT_COOLDOWN_DAYS = 4;

export function ensureWorld5DPlayerFields(player: PlayerState): PlayerState {
  const exploredLocationIds = Array.isArray(player.exploredLocationIds) ? player.exploredLocationIds : [];
  const defeatedBossIds = Array.isArray(player.defeatedBossIds) ? player.defeatedBossIds : [];
  const bossLastKillDay =
    player.bossLastKillDay && typeof player.bossLastKillDay === 'object' ? player.bossLastKillDay : {};
  const completedEventIds = Array.isArray(player.completedEventIds) ? player.completedEventIds : [];
  const eventCooldowns =
    player.eventCooldowns && typeof player.eventCooldowns === 'object' ? player.eventCooldowns : {};
  const locationEventLastDay =
    player.locationEventLastDay && typeof player.locationEventLastDay === 'object'
      ? player.locationEventLastDay
      : {};
  const locationExploreLastDay =
    player.locationExploreLastDay && typeof player.locationExploreLastDay === 'object'
      ? player.locationExploreLastDay
      : {};
  const nodeHarvestCounts =
    player.nodeHarvestCounts && typeof player.nodeHarvestCounts === 'object' ? player.nodeHarvestCounts : {};
  const lastTravelEventDay =
    typeof player.lastTravelEventDay === 'number' && Number.isFinite(player.lastTravelEventDay)
      ? player.lastTravelEventDay
      : undefined;
  const clearedSecretRealmIds = Array.isArray(player.clearedSecretRealmIds) ? player.clearedSecretRealmIds : [];

  if (
    player.exploredLocationIds === exploredLocationIds &&
    player.defeatedBossIds === defeatedBossIds &&
    player.bossLastKillDay === bossLastKillDay &&
    player.completedEventIds === completedEventIds &&
    player.eventCooldowns === eventCooldowns &&
    player.locationEventLastDay === locationEventLastDay &&
    player.locationExploreLastDay === locationExploreLastDay &&
    player.nodeHarvestCounts === nodeHarvestCounts &&
    player.lastTravelEventDay === lastTravelEventDay &&
    player.clearedSecretRealmIds === clearedSecretRealmIds
  ) {
    return player;
  }

  return {
    ...player,
    exploredLocationIds,
    defeatedBossIds,
    bossLastKillDay,
    completedEventIds,
    eventCooldowns,
    locationEventLastDay,
    locationExploreLastDay,
    nodeHarvestCounts,
    lastTravelEventDay,
    clearedSecretRealmIds,
  };
}

/**
 * Returns the explicit hard-entry minimum realm (`minAccessRealm`) for a location.
 * Strictly decoupled from `dangerLevel` and continent `recommendedRealmMin` so
 * dangerous-but-open zones (like Đông Lâm breakthrough boss grounds) remain reachable
 * while showing clear danger warnings instead of artificial hard locks.
 */
export function getLocationRequiredRealm(locationOrId: LocationDef | string): number {
  const loc = typeof locationOrId === 'string' ? LOCATION_MAP[locationOrId] : locationOrId;
  if (!loc) return 0;
  return Math.max(0, loc.unlockMinRealm ?? 0);
}

/**
 * Single source of truth separating hard entry gates from danger/recommended warnings
 * across World Map UI, Dijkstra pathfinding, travel execution, and quest navigation.
 */
export function getLocationAccessProfile(
  player: PlayerState,
  world: WorldState,
  locationId: string
): LocationAccessProfile {
  const loc = LOCATION_MAP[locationId];
  if (!loc) {
    return {
      locationId,
      minAccessRealm: 0,
      recommendedMinRealm: 0,
      recommendedMaxRealm: 0,
      dangerRealm: 0,
      requiredQuestIds: [],
      requiredStoryFlags: [],
      requiredItems: [],
      requiredFactionState: null,
      accessConditionType: 'open',
      isKnown: false,
      isVisibleOnMap: false,
      canEnter: false,
      canTravel: false,
      canDeepExplore: false,
      dangerWarning: null,
      lockReason: 'Địa điểm không tồn tại.',
    };
  }

  const contDef = loc.continentId ? WORLD_CONTINENT_MAP[loc.continentId] : undefined;
  const minAccessRealm = getLocationRequiredRealm(loc);
  const recommendedMinRealm = Math.max(
    minAccessRealm,
    loc.recommendedRealm ?? contDef?.recommendedRealmMin ?? 0
  );
  const recommendedMaxRealm = Math.max(
    recommendedMinRealm,
    contDef?.recommendedRealmMax ?? Math.min(9, recommendedMinRealm + 2)
  );
  const dangerRealm = Math.max(0, Math.min(9, loc.dangerLevel - 1));

  const requiredQuestIds = loc.unlockQuestId ? [loc.unlockQuestId] : [];
  const requiredItems = loc.unlockItemId ? [loc.unlockItemId] : [];
  const requiredStoryFlags = loc.unlockClueId ? [loc.unlockClueId] : [];

  let accessConditionType: LocationAccessConditionType = 'open';
  let lockReason: string | null = null;

  if (player.realmIndex < minAccessRealm) {
    accessConditionType = 'realm';
    const realmName = REALMS[minAccessRealm]?.name ?? `Cảnh giới ${minAccessRealm}`;
    lockReason = `Cần đạt cảnh giới ${realmName} để tiến vào ${loc.name}.`;
  } else if (loc.id === 'bi_canh') {
    const entry = getSecretRealmEntry(world, 'sr_huyen_am');
    if (!entry || entry.openDaysLeft <= 0) {
      accessConditionType = 'secret_realm_cycle';
      lockReason = `Huyền Âm Bí Cảnh đang đóng cửa (mở lại sau ${entry?.cooldownDaysLeft ?? world.secretRealmCooldown} ngày).`;
    }
  } else if (loc.unlockItemId && !player.inventory.some((it) => it.itemId === loc.unlockItemId && it.qty > 0)) {
    accessConditionType = 'item';
    const itemName = ITEM_MAP[loc.unlockItemId]?.name ?? loc.unlockItemId;
    lockReason = `Cần mang theo ${itemName} để mở lối vào ${loc.name}.`;
  } else if (loc.unlockClueId && !(player.ruinProgress?.discoveredClues ?? []).includes(loc.unlockClueId)) {
    accessConditionType = 'clue';
    lockReason = `Cần tìm được manh mối cổ tích để mở khóa ${loc.name}.`;
  }

  const canEnter = lockReason === null;
  const dangerWarning =
    canEnter && player.realmIndex < recommendedMinRealm
      ? `Nguy hiểm cao: khu vực khuyến nghị ${REALMS[recommendedMinRealm]?.name ?? `Cảnh giới ${recommendedMinRealm}`} (cấp nguy hiểm ${loc.dangerLevel}).`
      : null;

  return {
    locationId: loc.id,
    minAccessRealm,
    recommendedMinRealm,
    recommendedMaxRealm,
    dangerRealm,
    requiredQuestIds,
    requiredStoryFlags,
    requiredItems,
    requiredFactionState: null,
    accessConditionType,
    isKnown: true,
    isVisibleOnMap: true,
    canEnter,
    canTravel: canEnter,
    canDeepExplore: canEnter && player.realmIndex >= dangerRealm - 1,
    dangerWarning,
    lockReason,
  };
}

export function getLocationUnlockReason(
  player: PlayerState,
  world: WorldState,
  locationId: string
): string | null {
  return getLocationAccessProfile(player, world, locationId).lockReason;
}

export interface TravelLegCheckResult {
  ok: boolean;
  reason?: string;
  days: number;
  mpCost: number;
  stoneCost: number;
  connected: boolean;
  edgeType: 'road' | 'teleport';
  requiresDonPhu: boolean;
  ambushRiskMult: number;
  discoveryBonusPct: number;
  companionBonusPct: number;
}

export function canTravelToLocationFrom(
  player: PlayerState,
  world: WorldState,
  originId: string,
  targetLocationId: string,
  method: TravelMethod = 'walk',
  opts?: { availableStones?: number; availableMp?: number; availableDonPhu?: number }
): TravelLegCheckResult {
  const origin = LOCATION_MAP[originId];
  const dest = LOCATION_MAP[targetLocationId];
  if (!origin) {
    return {
      ok: false,
      reason: 'Điểm xuất phát không tồn tại.',
      days: 0,
      mpCost: 0,
      stoneCost: 0,
      connected: false,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: 0,
      discoveryBonusPct: 0,
      companionBonusPct: 0,
    };
  }
  if (!dest) {
    return {
      ok: false,
      reason: 'Địa điểm không tồn tại.',
      days: 0,
      mpCost: 0,
      stoneCost: 0,
      connected: false,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: 0,
      discoveryBonusPct: 0,
      companionBonusPct: 0,
    };
  }
  if (dest.id === origin.id) {
    return {
      ok: false,
      reason: 'Ngươi đang ở tại nơi này.',
      days: 0,
      mpCost: 0,
      stoneCost: 0,
      connected: true,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: 0,
      discoveryBonusPct: 0,
      companionBonusPct: 0,
    };
  }

  const unlockReason = getLocationUnlockReason(player, world, targetLocationId);
  if (unlockReason) {
    return {
      ok: false,
      reason: unlockReason,
      days: 0,
      mpCost: 0,
      stoneCost: 0,
      connected: false,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: 0,
      discoveryBonusPct: 0,
      companionBonusPct: 0,
    };
  }

  const connectedList = origin.connectedLocationIds ?? [];
  const connected = connectedList.includes(dest.id);

  const formAgg = getFormationAggregate(player, world);
  const speedFactor = Math.max(0.4, 1 - player.realmIndex * 0.12);
  const formationMult = Math.max(0.55, 1 - formAgg.travelSpeedPct / 100);
  const baseDays = Math.max(1, Math.round(dest.travelDaysBase * speedFactor * formationMult));
  const availStones = opts?.availableStones ?? player.spiritStones;
  const availMp = opts?.availableMp ?? player.stats.mp;
  const availDonPhu = opts?.availableDonPhu ?? player.inventory.find((it) => it.itemId === 'don_phu')?.qty ?? 0;

  if (method === 'teleport') {
    const tpCfg = TRAVEL_MODE_CONFIG.teleport;
    const originHasTp = Boolean(origin.hasTeleportArray);
    const destHasTp = Boolean(dest.hasTeleportArray);
    if (origin.isForbiddenZone || dest.isForbiddenZone) {
      return {
        ok: false,
        reason: `Cấm địa ${dest.isForbiddenZone ? dest.name : origin.name} phong tỏa Truyền Tống Trận.`,
        days: tpCfg.fixedDays ?? 1,
        mpCost: 0,
        stoneCost: 0,
        connected,
        edgeType: 'teleport',
        requiresDonPhu: false,
        ambushRiskMult: 0,
        discoveryBonusPct: 0,
        companionBonusPct: 0,
      };
    }
    if (!destHasTp) {
      return {
        ok: false,
        reason: `${dest.name} không có Truyền Tống Trận kết nối.`,
        days: tpCfg.fixedDays ?? 1,
        mpCost: 0,
        stoneCost: 0,
        connected,
        edgeType: 'teleport',
        requiresDonPhu: false,
        ambushRiskMult: 0,
        discoveryBonusPct: 0,
        companionBonusPct: 0,
      };
    }
    const isInterContinent =
      Boolean(origin.continentId && dest.continentId && origin.continentId !== dest.continentId);
    let stoneCost = computeTeleportStoneCost(origin, dest);
    let requiresDonPhu = !originHasTp;

    if (isInterContinent) {
      // STRICT Stage 11.2 rule: Inter-continent hops require BOTH cities to be Major Cities
      // with open routes — Độn Phù cannot bypass inter-continent teleport gates.
      const interCheck = checkInterContinentTeleportEligibility(origin, dest, player, world);
      if (!interCheck.ok) {
        return {
          ok: false,
          reason: interCheck.reason ?? `Không thể truyền tống liên châu từ ${origin.name} tới ${dest.name}.`,
          days: tpCfg.fixedDays ?? 1,
          mpCost: 0,
          stoneCost: interCheck.stoneCost ?? stoneCost,
          connected,
          edgeType: 'teleport',
          requiresDonPhu: false,
          ambushRiskMult: 0,
          discoveryBonusPct: 0,
          companionBonusPct: 0,
        };
      }
      requiresDonPhu = false;
      stoneCost = interCheck.stoneCost ?? stoneCost;
    } else if (requiresDonPhu && availDonPhu <= 0) {
      return {
        ok: false,
        reason: `${origin.name} không có Truyền Tống Trận (cần ở thành có trận pháp hoặc dùng 1 Thần Hành Độn Phù).`,
        days: tpCfg.fixedDays ?? 1,
        mpCost: 0,
        stoneCost: 0,
        connected,
        edgeType: 'teleport',
        requiresDonPhu: true,
        ambushRiskMult: 0,
        discoveryBonusPct: 0,
        companionBonusPct: 0,
      };
    }

    if (isInterContinent && !isMajorCityForInterContinentTeleport(origin)) {
      return {
        ok: false,
        reason: `${origin.name} không phải Đại thành thị có đại trận liên châu.`,
        days: tpCfg.fixedDays ?? 1,
        mpCost: 0,
        stoneCost,
        connected,
        edgeType: 'teleport',
        requiresDonPhu: false,
        ambushRiskMult: 0,
        discoveryBonusPct: 0,
        companionBonusPct: 0,
      };
    }

    if (availStones < stoneCost) {
      return {
        ok: false,
        reason: `Cần ${stoneCost} linh thạch để kích hoạt Truyền Tống Trận tới ${dest.name}.`,
        days: tpCfg.fixedDays ?? 1,
        mpCost: 0,
        stoneCost,
        connected,
        edgeType: 'teleport',
        requiresDonPhu,
        ambushRiskMult: 0,
        discoveryBonusPct: 0,
        companionBonusPct: 0,
      };
    }
    return {
      ok: true,
      days: tpCfg.fixedDays ?? 1,
      mpCost: 0,
      stoneCost,
      connected,
      edgeType: 'teleport',
      requiresDonPhu,
      ambushRiskMult: tpCfg.ambushRiskMult,
      discoveryBonusPct: tpCfg.discoveryBonusPct,
      companionBonusPct: 0,
    };
  }

  // All non-teleport methods STRICTLY require a real adjacent edge in the canonical graph!
  if (!connected) {
    return {
      ok: false,
      reason: `${dest.name} không liền kề với ${origin.name}. Hãy đi theo lộ trình qua các điểm nối hoặc dùng Truyền Tống Trận hợp lệ.`,
      days: baseDays,
      mpCost: 0,
      stoneCost: 0,
      connected: false,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: 0,
      discoveryBonusPct: 0,
      companionBonusPct: 0,
    };
  }

  if (method === 'fly') {
    const flyCfg = TRAVEL_MODE_CONFIG.fly;
    const flyDays = Math.max(flyCfg.minDays, Math.round(baseDays * flyCfg.speedMultiplier));
    const mpCost = Math.min(flyCfg.maxMpCost, flyCfg.baseMpCost + dest.dangerLevel * flyCfg.mpPerDanger);
    const elig = checkFlightEligibility(player, origin, dest);
    if (!elig.eligible) {
      return {
        ok: false,
        reason: elig.reason ?? 'Chưa đủ điều kiện Ngự Kiếm Phi Hành.',
        days: flyDays,
        mpCost,
        stoneCost: 0,
        connected: true,
        edgeType: 'road',
        requiresDonPhu: false,
        ambushRiskMult: flyCfg.ambushRiskMult,
        discoveryBonusPct: flyCfg.discoveryBonusPct,
        companionBonusPct: 0,
      };
    }
    if (availMp < mpCost) {
      return {
        ok: false,
        reason: `Không đủ linh lực để ngự kiếm (cần ${mpCost} MP, hiện có ${Math.round(availMp)} MP).`,
        days: flyDays,
        mpCost,
        stoneCost: 0,
        connected: true,
        edgeType: 'road',
        requiresDonPhu: false,
        ambushRiskMult: flyCfg.ambushRiskMult,
        discoveryBonusPct: flyCfg.discoveryBonusPct,
        companionBonusPct: 0,
      };
    }
    return {
      ok: true,
      days: flyDays,
      mpCost,
      stoneCost: 0,
      connected: true,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: flyCfg.ambushRiskMult,
      discoveryBonusPct: flyCfg.discoveryBonusPct,
      companionBonusPct: 0,
    };
  }

  if (method === 'expedition') {
    const expCfg = TRAVEL_MODE_CONFIG.expedition;
    const compBonus = getExpeditionCompanionBonus(player);
    const stoneCost = computeExpeditionStoneCost(player, dest);
    const expDays = Math.max(expCfg.minDays, Math.round(baseDays * expCfg.speedMultiplier));
    if (availStones < stoneCost) {
      return {
        ok: false,
        reason: `Viễn chinh cần ${stoneCost} linh thạch tiếp tế lương thực & vật tư.`,
        days: expDays,
        mpCost: 0,
        stoneCost,
        connected: true,
        edgeType: 'road',
        requiresDonPhu: false,
        ambushRiskMult: Math.max(0.45, expCfg.ambushRiskMult * (1 - compBonus.ambushReductionPct / 100)),
        discoveryBonusPct: expCfg.discoveryBonusPct + compBonus.discoveryBonusPct,
        companionBonusPct: compBonus.ambushReductionPct,
      };
    }
    return {
      ok: true,
      days: expDays,
      mpCost: 0,
      stoneCost,
      connected: true,
      edgeType: 'road',
      requiresDonPhu: false,
      ambushRiskMult: Math.max(0.45, expCfg.ambushRiskMult * (1 - compBonus.ambushReductionPct / 100)),
      discoveryBonusPct: expCfg.discoveryBonusPct + compBonus.discoveryBonusPct,
      companionBonusPct: compBonus.ambushReductionPct,
    };
  }

  // walk
  const walkCfg = TRAVEL_MODE_CONFIG.walk;
  return {
    ok: true,
    days: Math.max(walkCfg.minDays, baseDays),
    mpCost: 0,
    stoneCost: 0,
    connected: true,
    edgeType: 'road',
    requiresDonPhu: false,
    ambushRiskMult: walkCfg.ambushRiskMult,
    discoveryBonusPct: walkCfg.discoveryBonusPct,
    companionBonusPct: 0,
  };
}

export function canTravelToLocation(
  player: PlayerState,
  world: WorldState,
  targetLocationId: string,
  method: TravelMethod = 'walk'
): {
  ok: boolean;
  reason?: string;
  days: number;
  mpCost: number;
  stoneCost: number;
  connected: boolean;
} {
  const res = canTravelToLocationFrom(player, world, world.locationId, targetLocationId, method);
  return {
    ok: res.ok,
    reason: res.reason,
    days: res.days,
    mpCost: res.mpCost,
    stoneCost: res.stoneCost,
    connected: res.connected,
  };
}

/**
 * Validates EVERY leg of a route or saved ActiveJourneyState against the canonical graph,
 * unlock gates, and mode conditions so invalid or stale journeys can never teleport.
 */
export function validateJourneyLegs(
  player: PlayerState,
  world: WorldState,
  legs: Array<{ fromId: string; toId: string; method: TravelMethod }>,
  expectedOriginId?: string
): { ok: boolean; invalidLegIndex?: number; reason?: string } {
  if (legs.length === 0) {
    return { ok: false, reason: 'Hành trình không có chặng nào.' };
  }
  if (expectedOriginId && legs[0].fromId !== expectedOriginId) {
    return {
      ok: false,
      invalidLegIndex: 0,
      reason: 'Vị trí hiện tại không khớp với điểm bắt đầu hành trình.',
    };
  }
  let availStones = player.spiritStones;
  let availMp = player.stats.mp;
  let availDonPhu = player.inventory.find((it) => it.itemId === 'don_phu')?.qty ?? 0;

  for (let i = 0; i < legs.length; i += 1) {
    const leg = legs[i];
    if (i > 0 && leg.fromId !== legs[i - 1].toId) {
      return {
        ok: false,
        invalidLegIndex: i,
        reason: `Lộ trình bị đứt quãng giữa chặng ${i} và chặng ${i + 1}.`,
      };
    }
    const check = canTravelToLocationFrom(player, world, leg.fromId, leg.toId, leg.method, {
      availableStones: availStones,
      availableMp: availMp,
      availableDonPhu: availDonPhu,
    });
    if (!check.ok) {
      return {
        ok: false,
        invalidLegIndex: i,
        reason: `Chặng ${i + 1} (${LOCATION_MAP[leg.fromId]?.name ?? leg.fromId} → ${LOCATION_MAP[leg.toId]?.name ?? leg.toId}) không hợp lệ: ${check.reason ?? 'bị chặn.'}`,
      };
    }
    availStones = Math.max(0, availStones - check.stoneCost);
    availMp = Math.max(0, availMp - check.mpCost);
    if (check.requiresDonPhu) availDonPhu = Math.max(0, availDonPhu - 1);
  }
  return { ok: true };
}

export function getBossAvailability(
  player: PlayerState,
  world: WorldState,
  bossId: string
): { ok: boolean; reason?: string; isFirstKill: boolean; cooldownLeft: number } {
  const boss = ENEMY_MAP[bossId];
  if (!boss || !boss.isBoss) {
    return { ok: false, reason: 'Không tìm thấy Boss này.', isFirstKill: false, cooldownLeft: 0 };
  }
  const defeated = player.defeatedBossIds ?? [];
  const isFirstKill = !defeated.includes(bossId);
  const lastKillDay = player.bossLastKillDay?.[bossId];
  const cdTotal = boss.respawnCooldownDays ?? 30;
  if (typeof lastKillDay === 'number' && Number.isFinite(lastKillDay)) {
    const elapsed = world.day - lastKillDay;
    if (elapsed < cdTotal) {
      const left = Math.max(1, cdTotal - elapsed);
      return {
        ok: false,
        reason: `${boss.name} đang dưỡng thương (tái xuất sau ${left} ngày).`,
        isFirstKill,
        cooldownLeft: left,
      };
    }
  }
  return { ok: true, isFirstKill, cooldownLeft: 0 };
}

export function isQuestUnlockEligible(
  player: PlayerState,
  quests: QuestState[],
  questId: string
): { ok: boolean; reason?: string } {
  const elig = canAcceptQuest(player, undefined, undefined, quests, questId);
  return { ok: elig.ok, reason: elig.reason };
}

export function filterEligibleWorldEvents(
  player: PlayerState,
  world: WorldState,
  locId: string
): RandomEventDef[] {
  const loc = LOCATION_MAP[locId];
  const completed = player.completedEventIds ?? [];
  const cooldowns = player.eventCooldowns ?? {};

  const pool = RANDOM_EVENTS.filter((ev) => {
    if (ev.minRealm !== undefined && player.realmIndex < ev.minRealm) return false;
    if (ev.oneTime && completed.includes(ev.id)) return false;
    const lastDay = cooldowns[ev.id];
    const cdDays = ev.cooldownDays ?? 0;
    if (cdDays > 0 && typeof lastDay === 'number' && world.day - lastDay < cdDays) {
      return false;
    }
    if (ev.locationIds && ev.locationIds.length > 0 && !ev.locationIds.includes(locId)) {
      return false;
    }
    if (ev.locationTypes && ev.locationTypes.length > 0 && loc && !ev.locationTypes.includes(loc.type)) {
      return false;
    }
    return true;
  });

  if (pool.length > 0) return pool;
  return RANDOM_EVENTS.filter((ev) => !ev.oneTime && (ev.minRealm === undefined || player.realmIndex >= ev.minRealm));
}

function pickLocalResource(loc: LocationDef | undefined): string {
  if (loc && loc.gatherPool.length > 0) {
    return loc.gatherPool[Math.floor(Math.random() * loc.gatherPool.length)].itemId;
  }
  return 'linh_cuc_thao';
}

export function resolveWorldEvent5D(
  playerIn: PlayerState,
  worldIn: WorldState,
  logsIn: LogEntry[],
  event: ActiveEventModal,
  choiceId: string,
  addItemFn: (p: PlayerState, itemId: string, qty: number, source?: ItemAcquisitionSource) => PlayerState
): {
  handled: boolean;
  player: PlayerState;
  world: WorldState;
  logs: LogEntry[];
  message: string;
  startEnemyId?: string;
} {
  let player = playerIn;
  let world = worldIn;
  let logs = logsIn;
  let message = '';
  let startEnemyId: string | undefined;
  const loc = LOCATION_MAP[world.locationId];
  const scale = 1 + player.realmIndex * 0.65;
  const evtSource: ItemAcquisitionSource = {
    sourceType: 'event',
    sourceLabel: event.title,
    locationName: loc?.name,
    day: world.day,
  };
  const grantEventItem = (itemId: string, qty: number) => {
    player = addItemFn(player, itemId, qty, evtSource);
  };

  const grantStones = (base: number) => {
    const amt = Math.round(base * scale);
    player = { ...player, spiritStones: player.spiritStones + amt };
    return amt;
  };
  const grantExp = (base: number) => {
    const res = grantPlayerExp(player, Math.round(base * scale));
    player = res.player;
    return res.gained;
  };
  const shiftKarma = (delta: number, reason: string) => {
    const kr = recordKarma(player, world, logs, delta, reason);
    player = kr.player;
    world = kr.world;
    logs = kr.logs;
  };

  switch (event.eventId) {
    case 'w5_ev_linh_thao_quy': {
      const itemId = pickLocalResource(loc);
      const qty = choiceId === 'guard' && Math.random() < 0.6 + player.stats.luck * 0.008 ? 2 : 1;
      grantEventItem(itemId, qty);
      if (choiceId === 'pick' && loc?.enemyIds.length && Math.random() < 0.25) {
        startEnemyId = loc.enemyIds[Math.floor(Math.random() * loc.enemyIds.length)];
        message = `Thu được ${ITEM_MAP[itemId]?.name ?? itemId} x${qty}, nhưng đánh thức yêu thú canh giữ!`;
      } else {
        message = `Thu hoạch thành công ${ITEM_MAP[itemId]?.name ?? itemId} x${qty}.`;
      }
      return { handled: true, player, world, logs, message, startEnemyId };
    }
    case 'w5_ev_tu_si_thuong': {
      if (choiceId === 'help') {
        if (player.spiritStones < 40) {
          message = 'Ngươi không đủ 40 linh thạch để mua đan cứu người.';
        } else {
          player = { ...player, spiritStones: player.spiritStones - 40, reputation: player.reputation + 18 };
          shiftKarma(12, 'Cứu chữa tán tu trọng thương');
          const resId = pickLocalResource(loc);
          grantEventItem(resId, 1);
          message = `Cứu sống tán tu: Nhân quả +12, Danh vọng +18, nhận quà tạ lễ ${ITEM_MAP[resId]?.name ?? resId}!`;
        }
      } else if (choiceId === 'rob') {
        const gain = grantStones(55);
        shiftKarma(-18, 'Đoạt túi trữ vật của tu sĩ trọng thương');
        message = `Cướp được ${gain} linh thạch nhưng sát nghiệp tăng nặng (Nhân quả -18)!`;
      } else {
        message = 'Ngươi chọn lánh mặt, không xen vào nhân quả.';
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_di_tich_moi': {
      if (choiceId === 'enter') {
        const resId = pickLocalResource(loc);
        grantEventItem(resId, 1);
        const s = grantStones(45);
        const e = grantExp(35);
        message = `Thám sát góc di tích cổ: thu ${ITEM_MAP[resId]?.name ?? resId}, ${s} LT và ${e} tu vi.`;
      } else {
        const e = grantExp(30);
        player = { ...player, stats: { ...player.stats, spiritSense: player.stats.spiritSense + 2 } };
        message = `Ghi chép trận văn cổ: Thần thức +2, tu vi +${e}.`;
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_yeu_thu_dot_bien': {
      if (choiceId === 'fight' && loc?.enemyIds.length) {
        startEnemyId = loc.enemyIds[Math.floor(Math.random() * loc.enemyIds.length)];
        message = 'Nghênh chiến yêu thú đột biến!';
      } else {
        message = 'Ngươi ẩn khí tránh né, giữ toàn sinh lực.';
      }
      return { handled: true, player, world, logs, message, startEnemyId };
    }
    case 'w5_ev_hang_dong_bi': {
      if (choiceId === 'search') {
        const s = grantStones(90);
        const resId = pickLocalResource(loc);
        grantEventItem(resId, 2);
        message = `Tìm thấy động phủ ẩn sau thác: ${s} LT và ${ITEM_MAP[resId]?.name ?? resId} x2!`;
      } else {
        const e = grantExp(95);
        message = `Tọa thiền bên linh khí tinh thuần trong hang: +${e} tu vi.`;
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_thuong_doi': {
      if (choiceId === 'trade') {
        if (player.spiritStones < 60) {
          message = 'Không đủ 60 linh thạch để mua gói nguyên liệu.';
        } else {
          player = { ...player, spiritStones: player.spiritStones - 60 };
          const resId = pickLocalResource(loc);
          grantEventItem(resId, 2);
          message = `Giao dịch thành công với thương đội: nhận ${ITEM_MAP[resId]?.name ?? resId} x2.`;
        }
      } else {
        const s = grantStones(50);
        player = { ...player, reputation: player.reputation + 12 };
        message = `Hộ tống thương đội an toàn: +${s} LT, +12 Danh vọng.`;
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_cuop_duong': {
      if (choiceId === 'fight') {
        startEnemyId = loc?.enemyIds.length ? loc.enemyIds[0] : 'tan_tu_cuop';
        message = 'Ra tay trừng trị bọn đạo tặc!';
      } else if (player.spiritStones >= 50) {
        player = { ...player, spiritStones: player.spiritStones - 50 };
        message = 'Nộp 50 LT qua đường, tránh trận chiến vô ích.';
      } else {
        const dmg = Math.max(8, Math.round(player.stats.maxHp * 0.12));
        player = { ...player, stats: { ...player.stats, hp: Math.max(1, player.stats.hp - dmg) } };
        message = `Không đủ tiền nộp phí, bị đánh trọng thương (-${dmg} HP).`;
      }
      return { handled: true, player, world, logs, message, startEnemyId };
    }
    case 'w5_ev_truyen_thua_co': {
      if (choiceId === 'comprehend') {
        const e = grantExp(120);
        player = { ...player, stats: { ...player.stats, comprehension: player.stats.comprehension + 2 } };
        message = `Lĩnh ngộ ngọc giản thượng cổ: Ngộ tính +2, Tu vi +${e}!`;
      } else {
        grantEventItem('ngoc_gian_thai_co', 1);
        message = 'Thu giữ cẩn thận một Mảnh Ngọc Giản Thái Cổ.';
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_tranh_bao': {
      if (choiceId === 'snatch') {
        const resId = pickLocalResource(loc);
        grantEventItem(resId, 2);
        const dmg = Math.max(5, Math.round(player.stats.maxHp * 0.1));
        player = { ...player, stats: { ...player.stats, hp: Math.max(1, player.stats.hp - dmg) } };
        message = `Nhân loạn đoạt được ${ITEM_MAP[resId]?.name ?? resId} x2 (bị chấn nhẹ -${dmg} HP).`;
      } else {
        player = { ...player, reputation: player.reputation + 15 };
        shiftKarma(8, 'Phân xử công bằng khi tranh bảo');
        message = 'Hòa giải đôi bên thành công: Danh vọng +15, Nhân quả +8.';
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_linh_mach': {
      if (choiceId === 'absorb') {
        const e = grantExp(85);
        message = `Hấp thu linh khí phun trào: +${e} tu vi!`;
      } else {
        const s = grantStones(70);
        const resId = pickLocalResource(loc);
        grantEventItem(resId, 1);
        message = `Khai thác linh mạch nhỏ: +${s} LT và ${ITEM_MAP[resId]?.name ?? resId}.`;
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_npc_nhiem_vu': {
      if (choiceId === 'accept') {
        const s = grantStones(45);
        player = { ...player, reputation: player.reputation + 10 };
        message = `Giao mật thư thuận lợi: +${s} LT, Danh vọng +10.`;
      } else {
        message = 'Ngươi lịch sự từ chối và tiếp tục hành trình.';
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_nhan_qua': {
      if (choiceId === 'donate') {
        if (player.spiritStones < 80) {
          message = 'Không đủ 80 linh thạch để bố thí.';
        } else {
          player = {
            ...player,
            spiritStones: player.spiritStones - 80,
            mindset: Math.min(100, (player.mindset ?? 75) + 5),
          };
          shiftKarma(16, 'Bố thí tích công đức');
          message = 'Công đức viên mãn: Nhân quả +16, Đạo tâm +5!';
        }
      } else {
        player = {
          ...player,
          stats: {
            ...player.stats,
            comprehension: player.stats.comprehension + 1,
            spiritSense: player.stats.spiritSense + 2,
          },
        };
        message = 'Đàm luận thiên đạo: Ngộ tính +1, Thần thức +2.';
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_di_tuong': {
      if (choiceId === 'watch') {
        const e = grantExp(65);
        player = { ...player, stats: { ...player.stats, mp: player.stats.maxMp } };
        message = `Quan sát dị tượng ngũ sắc: +${e} tu vi và hồi đầy MP.`;
      } else {
        const resId = pickLocalResource(loc);
        grantEventItem(resId, 1);
        message = `Hứng được linh lộ hóa ngọc: nhận ${ITEM_MAP[resId]?.name ?? resId}.`;
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_tong_mon_tuyen': {
      if (choiceId === 'broker') {
        const s = grantStones(55);
        player = { ...player, reputation: player.reputation + 16 };
        message = `Hòa giải tranh chấp mạch khoáng: +${s} LT, Danh vọng +16.`;
      } else {
        const s = grantStones(85);
        shiftKarma(-4, 'Nhân tranh chấp phe phái trục lợi');
        message = `Buôn quặng kiếm lời: +${s} LT (Nhân quả -4).`;
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_bi_canh_du': {
      if (choiceId === 'reach') {
        const resId = pickLocalResource(loc);
        grantEventItem(resId, 1);
        message = `Thu được linh vật từ khe nứt không gian: ${ITEM_MAP[resId]?.name ?? resId}!`;
      } else {
        player = { ...player, stats: { ...player.stats, comprehension: player.stats.comprehension + 1 } };
        message = 'Lùi lại quan sát quy luật không gian: Ngộ tính +1.';
      }
      return { handled: true, player, world, logs, message };
    }
    case 'w5_ev_dau_gia_ngam': {
      if (choiceId === 'attend') {
        const cost = 75 + player.realmIndex * 40;
        if (player.spiritStones < cost) {
          message = `Không đủ ${cost} linh thạch để mua bảo vật chợ đêm.`;
        } else {
          player = { ...player, spiritStones: player.spiritStones - cost };
          const resId = pickLocalResource(loc);
          grantEventItem(resId, 2);
          message = `Mua được ${ITEM_MAP[resId]?.name ?? resId} x2 với giá ưu đãi (${cost} LT)!`;
        }
      } else {
        message = 'Ngươi bỏ qua lời mời để giữ kín hành tung.';
      }
      return { handled: true, player, world, logs, message };
    }
    default:
      return { handled: false, player, world, logs, message: '' };
  }
}
