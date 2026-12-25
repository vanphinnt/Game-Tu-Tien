// ============================================================================
// STAGE 9 + OVERHAUL – DIJKSTRA MULTI-HOP PATHFINDING & AUTOMATED JOURNEY ENGINE
// Uses centralized TRAVEL_MODE_CONFIG and ROUTE_MODE_WEIGHTS.
// Every leg is strictly verified against real graph edges or valid teleport hubs.
// Never bypasses realm, danger, unlockItemId, unlockClueId, or forbidden-zone rules.
// ============================================================================

import { LOCATION_MAP, LOCATIONS, REALMS } from '../data/gameData';
import {
  ROUTE_MODE_WEIGHTS,
  TRAVEL_MODE_CONFIG,
  checkFlightEligibility,
  getExpeditionCompanionBonus,
} from '../data/travelConfig';
import type {
  ActiveJourneyState,
  LocationDef,
  PlayerState,
  TravelMethod,
  TravelRoute,
  TravelRouteLeg,
  TravelRouteMode,
  WorldState,
} from '../types/game';
import {
  canTravelToLocationFrom,
  getLocationUnlockReason,
  validateJourneyLegs,
} from './worldExpansion';

export interface PathfindingOptions {
  mode?: TravelRouteMode;
  originId?: string;
  allowTeleport?: boolean;
  allowFly?: boolean;
  allowExpedition?: boolean;
}

interface GraphEdge {
  toId: string;
  method: TravelMethod;
  edgeType: 'road' | 'teleport';
  days: number;
  stoneCost: number;
  mpCost: number;
  dangerLevel: number;
  requiresDonPhu: boolean;
  weight: number;
  riskScore: number;
  legNote?: string;
}

function countDonPhu(player: PlayerState): number {
  const row = player.inventory.find((i) => i.itemId === 'don_phu');
  return row ? row.qty : 0;
}

function computeEdgeWeight(
  params: {
    days: number;
    stoneCost: number;
    mpCost: number;
    dangerLevel: number;
    ambushRiskMult: number;
    discoveryBonusPct: number;
    dangerRiskMult: number;
  },
  mode: TravelRouteMode
): number {
  const w = ROUTE_MODE_WEIGHTS[mode];
  const effectiveDanger = params.dangerLevel * params.dangerRiskMult;
  const ambushScore = params.dangerLevel * params.ambushRiskMult;
  const raw =
    params.days * w.daysWeight +
    params.stoneCost * w.stoneWeight +
    params.mpCost * w.mpWeight +
    effectiveDanger * w.dangerWeight +
    ambushScore * w.ambushWeight -
    params.discoveryBonusPct * (w.discoveryDiscount * 0.08);
  return Math.max(0.5, Number(raw.toFixed(3)));
}

function buildAvailableEdges(
  fromLoc: LocationDef,
  player: PlayerState,
  world: WorldState,
  mode: TravelRouteMode,
  allowTeleport: boolean,
  allowFly: boolean,
  allowExpedition: boolean,
  remainingStones: number,
  remainingDonPhu: number,
  remainingMp: number
): GraphEdge[] {
  const edges: GraphEdge[] = [];
  const compBonus = getExpeditionCompanionBonus(player);

  // 1. Adjacent physical road edges — evaluate ALL allowed travel methods per leg!
  for (const toId of fromLoc.connectedLocationIds ?? []) {
    const toLoc = LOCATION_MAP[toId];
    if (!toLoc) continue;
    if (getLocationUnlockReason(player, world, toLoc.id)) continue;

    const candidates: TravelMethod[] = ['walk'];
    if (allowFly) candidates.push('fly');
    if (allowExpedition) candidates.push('expedition');

    let bestForLeg: GraphEdge | null = null;

    for (const method of candidates) {
      const check = canTravelToLocationFrom(player, world, fromLoc.id, toLoc.id, method, {
        availableStones: remainingStones,
        availableMp: remainingMp,
        availableDonPhu: remainingDonPhu,
      });
      if (!check.ok || !check.connected) continue;

      const cfg = TRAVEL_MODE_CONFIG[method];
      const weight = computeEdgeWeight(
        {
          days: check.days,
          stoneCost: check.stoneCost,
          mpCost: check.mpCost,
          dangerLevel: toLoc.dangerLevel,
          ambushRiskMult: check.ambushRiskMult,
          discoveryBonusPct: check.discoveryBonusPct,
          dangerRiskMult: cfg.dangerRiskMult,
        },
        mode
      );

      let legNote: string | undefined;
      if (method === 'fly') {
        const elig = checkFlightEligibility(player, fromLoc, toLoc);
        legNote = elig.sourceLabel ? `Ngự kiếm (${elig.sourceLabel})` : 'Ngự kiếm';
      } else if (method === 'expedition') {
        legNote = compBonus.activeCount > 0
          ? `Viễn chinh (${compBonus.activeCount} linh thú hộ vệ -${compBonus.ambushReductionPct}% phục kích)`
          : 'Viễn chinh có tiếp tế';
      }

      const candidateEdge: GraphEdge = {
        toId,
        method,
        edgeType: 'road',
        days: check.days,
        stoneCost: check.stoneCost,
        mpCost: check.mpCost,
        dangerLevel: toLoc.dangerLevel,
        requiresDonPhu: false,
        weight,
        riskScore: Math.round(toLoc.dangerLevel * check.ambushRiskMult * 10) / 10,
        legNote,
      };
      if (!bestForLeg || candidateEdge.weight < bestForLeg.weight) {
        bestForLeg = candidateEdge;
      }
    }

    if (bestForLeg) {
      edges.push(bestForLeg);
    }
  }

  // 2. Teleport array / Độn Phù edges (strictly hub-to-hub or Độn Phù -> teleport hub!)
  if (allowTeleport && !fromLoc.isForbiddenZone) {
    const hasHub = Boolean(fromLoc.hasTeleportArray);
    const canUseDonPhu = !hasHub && remainingDonPhu > 0;
    if (hasHub || canUseDonPhu) {
      for (const toLoc of LOCATIONS) {
        if (toLoc.id === fromLoc.id) continue;
        if (!toLoc.hasTeleportArray || toLoc.isForbiddenZone) continue;
        const isInterContinent =
          Boolean(fromLoc.continentId && toLoc.continentId && fromLoc.continentId !== toLoc.continentId);
        if (isInterContinent && (!fromLoc.hasInterContinentTeleport || !toLoc.hasInterContinentTeleport)) {
          continue;
        }
        const check = canTravelToLocationFrom(player, world, fromLoc.id, toLoc.id, 'teleport', {
          availableStones: remainingStones,
          availableMp: remainingMp,
          availableDonPhu: remainingDonPhu,
        });
        if (!check.ok) continue;

        const cfg = TRAVEL_MODE_CONFIG.teleport;
        edges.push({
          toId: toLoc.id,
          method: 'teleport',
          edgeType: 'teleport',
          days: check.days,
          stoneCost: check.stoneCost,
          mpCost: 0,
          dangerLevel: toLoc.dangerLevel,
          requiresDonPhu: check.requiresDonPhu,
          weight: computeEdgeWeight(
            {
              days: check.days,
              stoneCost: check.stoneCost,
              mpCost: 0,
              dangerLevel: Math.max(1, toLoc.dangerLevel - 1),
              ambushRiskMult: cfg.ambushRiskMult,
              discoveryBonusPct: cfg.discoveryBonusPct,
              dangerRiskMult: cfg.dangerRiskMult,
            },
            mode
          ),
          riskScore: Math.round(toLoc.dangerLevel * cfg.ambushRiskMult * 10) / 10,
          legNote: isInterContinent
            ? 'Đại trận truyền tống liên châu (Đại thành thị)'
            : check.requiresDonPhu
              ? 'Dùng 1 Thần Hành Độn Phù tới trận điểm'
              : 'Truyền Tống Trận nội châu',
        });
      }
    }
  }

  return edges;
}

/**
 * Dijkstra shortest-path route finder across all 109 canonical locations.
 * All three modes evaluate valid options using distinct objective weights.
 */
export function findTravelRoute(
  player: PlayerState,
  world: WorldState,
  destinationId: string,
  options: PathfindingOptions = {}
): TravelRoute {
  const mode: TravelRouteMode = options.mode ?? 'balanced';
  const originId = options.originId ?? world.locationId;
  const allowTeleport = options.allowTeleport ?? true;
  const allowFly = options.allowFly ?? true;
  const allowExpedition = options.allowExpedition ?? true;

  const origin = LOCATION_MAP[originId];
  const dest = LOCATION_MAP[destinationId];

  const emptyUnreachable = (reason: string): TravelRoute => ({
    originId,
    destinationId,
    mode,
    nodeIds: [],
    legs: [],
    totalDays: 0,
    totalStoneCost: 0,
    totalMpCost: 0,
    totalDonPhu: 0,
    maxDangerLevel: 0,
    reachable: false,
    reason,
    warnings: [],
    objectiveScore: Infinity,
  });

  if (!origin) return emptyUnreachable('Điểm xuất phát không tồn tại.');
  if (!dest) return emptyUnreachable('Địa điểm đích không tồn tại.');
  if (originId === destinationId) {
    return {
      originId,
      destinationId,
      mode,
      nodeIds: [originId],
      legs: [],
      totalDays: 0,
      totalStoneCost: 0,
      totalMpCost: 0,
      totalDonPhu: 0,
      maxDangerLevel: dest.dangerLevel,
      reachable: true,
      reason: 'Ngươi đang ở tại nơi này.',
      warnings: [],
      objectiveScore: 0,
    };
  }

  const destLock = getLocationUnlockReason(player, world, dest.id);
  if (destLock) {
    return emptyUnreachable(destLock);
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { fromId: string; edge: GraphEdge }>();
  const stonesSpentAt = new Map<string, number>();
  const mpSpentAt = new Map<string, number>();
  const donPhuUsedAt = new Map<string, number>();
  const visited = new Set<string>();

  dist.set(originId, 0);
  stonesSpentAt.set(originId, 0);
  mpSpentAt.set(originId, 0);
  donPhuUsedAt.set(originId, 0);

  const initDonPhu = countDonPhu(player);
  const queue: Array<{ id: string; cost: number }> = [{ id: originId, cost: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;
    if (visited.has(current.id)) continue;
    visited.add(current.id);

    if (current.id === destinationId) break;

    const curLoc = LOCATION_MAP[current.id];
    if (!curLoc) continue;
    const spentStones = stonesSpentAt.get(current.id) ?? 0;
    const spentMp = mpSpentAt.get(current.id) ?? 0;
    const usedDonPhu = donPhuUsedAt.get(current.id) ?? 0;

    const edges = buildAvailableEdges(
      curLoc,
      player,
      world,
      mode,
      allowTeleport,
      allowFly,
      allowExpedition,
      Math.max(0, player.spiritStones - spentStones),
      Math.max(0, initDonPhu - usedDonPhu),
      Math.max(0, player.stats.mp - spentMp)
    );

    for (const edge of edges) {
      if (visited.has(edge.toId)) continue;
      const candCost = current.cost + edge.weight;
      if (candCost < (dist.get(edge.toId) ?? Infinity)) {
        dist.set(edge.toId, candCost);
        prev.set(edge.toId, { fromId: current.id, edge });
        stonesSpentAt.set(edge.toId, spentStones + edge.stoneCost);
        mpSpentAt.set(edge.toId, spentMp + edge.mpCost);
        donPhuUsedAt.set(edge.toId, usedDonPhu + (edge.requiresDonPhu ? 1 : 0));
        queue.push({ id: edge.toId, cost: candCost });
      }
    }
  }

  if (!prev.has(destinationId)) {
    return emptyUnreachable(
      'Không tìm thấy lộ trình khả dụng (các điểm trung chuyển có thể bị khóa cảnh giới, phong ấn hoặc thiếu tài nguyên).'
    );
  }

  // Reconstruct route strictly along verified prev pointers
  const legsRev: TravelRouteLeg[] = [];
  const nodesRev: string[] = [destinationId];
  let cursor = destinationId;
  while (cursor !== originId) {
    const step = prev.get(cursor);
    if (!step) break;
    legsRev.push({
      fromId: step.fromId,
      toId: cursor,
      method: step.edge.method,
      edgeType: step.edge.edgeType,
      estimatedDays: step.edge.days,
      stoneCost: step.edge.stoneCost,
      mpCost: step.edge.mpCost,
      dangerLevel: step.edge.dangerLevel,
      requiresDonPhu: step.edge.requiresDonPhu,
      riskScore: step.edge.riskScore,
      legNote: step.edge.legNote,
    });
    nodesRev.push(step.fromId);
    cursor = step.fromId;
  }

  const legs = legsRev.reverse();
  const nodeIds = nodesRev.reverse();

  // Final safety check: every reconstructed leg must pass validation
  const safety = validateJourneyLegs(player, world, legs, originId);
  if (!safety.ok) {
    return emptyUnreachable(safety.reason ?? 'Lộ trình không hợp lệ.');
  }

  const warnings: string[] = [];
  const maxDangerLevel = legs.reduce((m, l) => Math.max(m, l.dangerLevel), 0);
  for (const leg of legs) {
    const lDef = LOCATION_MAP[leg.toId];
    if (lDef && lDef.recommendedRealm !== undefined && player.realmIndex < lDef.recommendedRealm) {
      const recName = REALMS[lDef.recommendedRealm]?.shortName ?? `CG ${lDef.recommendedRealm}`;
      warnings.push(`${lDef.name} khuyến nghị cảnh giới ${recName} (nguy hiểm ${lDef.dangerLevel}).`);
    }
    if (lDef?.isForbiddenZone) {
      warnings.push(`${lDef.name} là Cấm Địa — không thể Ngự Kiếm hay Truyền Tống.`);
    }
  }
  const uniqueWarnings = Array.from(new Set(warnings));

  return {
    originId,
    destinationId,
    mode,
    nodeIds,
    legs,
    totalDays: legs.reduce((s, l) => s + l.estimatedDays, 0),
    totalStoneCost: legs.reduce((s, l) => s + l.stoneCost, 0),
    totalMpCost: legs.reduce((s, l) => s + l.mpCost, 0),
    totalDonPhu: legs.reduce((s, l) => s + (l.requiresDonPhu ? 1 : 0), 0),
    maxDangerLevel,
    reachable: true,
    warnings: uniqueWarnings,
    objectiveScore: Number((dist.get(destinationId) ?? 0).toFixed(2)),
  };
}

export function compareTravelModes(
  player: PlayerState,
  world: WorldState,
  destinationId: string
): Record<TravelRouteMode, TravelRoute> {
  return {
    balanced: findTravelRoute(player, world, destinationId, { mode: 'balanced' }),
    fastest: findTravelRoute(player, world, destinationId, { mode: 'fastest' }),
    cheapest: findTravelRoute(player, world, destinationId, { mode: 'cheapest' }),
  };
}

export function createActiveJourneyFromRoute(
  route: TravelRoute,
  currentDay: number,
  autoContinue = false
): ActiveJourneyState | null {
  if (!route.reachable || route.legs.length === 0) return null;
  const hasExpedition = route.legs.some((l) => l.method === 'expedition');
  return {
    id: `jrn_${route.originId}_${route.destinationId}_d${currentDay}_${route.mode}`,
    originId: route.originId,
    destinationId: route.destinationId,
    mode: route.mode,
    routeNodeIds: [...route.nodeIds],
    legs: route.legs.map((l) => ({ ...l })),
    currentLegIndex: 0,
    status: 'in_progress',
    startedDay: currentDay,
    autoContinue,
    expeditionSuppliesPrepared: hasExpedition,
  };
}

export function getJourneyRemainingLegs(journey?: ActiveJourneyState | null): TravelRouteLeg[] {
  if (!journey) return [];
  return journey.legs.slice(Math.max(0, journey.currentLegIndex));
}

export function getJourneyProgressLabel(journey?: ActiveJourneyState | null): string {
  if (!journey || journey.legs.length === 0) return '';
  const done = Math.min(journey.currentLegIndex, journey.legs.length);
  return `${done}/${journey.legs.length} chặng`;
}

export function rerouteJourneyFromCurrentLocation(
  player: PlayerState,
  world: WorldState,
  journey: ActiveJourneyState
): ActiveJourneyState {
  const newRoute = findTravelRoute(player, world, journey.destinationId, {
    mode: journey.mode,
    originId: world.locationId,
  });
  if (!newRoute.reachable || newRoute.legs.length === 0) {
    return {
      ...journey,
      status: world.locationId === journey.destinationId ? 'completed' : 'stopped',
      stopReason: newRoute.reason ?? 'Lộ trình hiện tại bị chặn.',
    };
  }
  return {
    ...journey,
    routeNodeIds: newRoute.nodeIds,
    legs: newRoute.legs,
    currentLegIndex: 0,
    status: 'in_progress',
    stopReason: undefined,
  };
}
