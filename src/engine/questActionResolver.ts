import { ENEMY_MAP, LOCATION_MAP, QUEST_MAP, RECIPES } from '../data/gameData';
import type { NavRoute } from '../config/navigation';
import type { NpcState, PlayerState, QuestState, TravelRoute, WorldState } from '../types/game';
import { findTravelRoute } from './pathfinding';
import { getLocationUnlockReason } from './worldExpansion';

export interface QuestActionResolution {
  ok: boolean;
  feasible: boolean;
  label: string;
  targetRoute: NavRoute;
  targetLocationId?: string;
  targetNpcId?: string;
  targetRecipeId?: string;
  targetProfession?: 'luyen_dan' | 'luyen_khi' | 'tran_phap' | 'phu_luc';
  targetEnemyId?: string;
  routePreview?: TravelRoute | null;
  requiresTravel: boolean;
  reason?: string;
  hint?: string;
}

function findShopLocationNear(player: PlayerState, world: WorldState): string | null {
  const cur = LOCATION_MAP[world.locationId];
  if (cur?.hasShop) return cur.id;
  for (const loc of Object.values(LOCATION_MAP)) {
    if (loc.hasShop && !getLocationUnlockReason(player, world, loc.id)) {
      return loc.id;
    }
  }
  return 'loc_dl_binh_an_thon';
}

function findLocationForEnemy(enemyId?: string): string | null {
  if (!enemyId) return null;
  for (const loc of Object.values(LOCATION_MAP)) {
    if (loc.enemyIds.includes(enemyId) || (loc.bossIds ?? []).includes(enemyId)) {
      return loc.id;
    }
  }
  return null;
}

function findBestRecipeForQuest(
  targetId?: string,
  professionHint?: 'luyen_dan' | 'luyen_khi' | 'tran_phap' | 'phu_luc'
) {
  if (targetId) {
    const exact = RECIPES.find((r) => r.id === targetId || r.outputItemId === targetId);
    if (exact) return exact;
  }
  if (professionHint) {
    return RECIPES.find((r) => r.profession === professionHint);
  }
  return RECIPES[0];
}

function buildTravelIfNeeded(
  player: PlayerState,
  world: WorldState,
  destId?: string
): { requiresTravel: boolean; routePreview: TravelRoute | null; feasible: boolean; reason?: string } {
  if (!destId || destId === world.locationId) {
    return { requiresTravel: false, routePreview: null, feasible: true };
  }
  const dest = LOCATION_MAP[destId];
  if (!dest) {
    return {
      requiresTravel: false,
      routePreview: null,
      feasible: false,
      reason: 'Địa điểm mục tiêu không tồn tại.',
    };
  }
  const route = findTravelRoute(player, world, destId, { mode: 'balanced' });
  if (!route.reachable) {
    return {
      requiresTravel: true,
      routePreview: route,
      feasible: false,
      reason: route.reason ?? `Chưa thể tới ${dest.name} do điều kiện cảnh giới hoặc tuyến đường bị khóa.`,
    };
  }
  return { requiresTravel: true, routePreview: route, feasible: true };
}

export function resolveQuestAction(
  questState: QuestState,
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[]
): QuestActionResolution {
  const def = QUEST_MAP[questState.questId];

  if (questState.status === 'completed') {
    return {
      ok: true,
      feasible: true,
      label: 'Nhận thưởng nhiệm vụ',
      targetRoute: { section: 'explore', subTab: 'nhiem_vu' },
      requiresTravel: false,
      hint: 'Đã hoàn thành mục tiêu, hãy nhấn nhận thưởng.',
    };
  }

  if (questState.status === 'claimed' || questState.status === 'failed' || questState.status === 'missed') {
    return {
      ok: false,
      feasible: false,
      label: 'Không thể điều hướng',
      targetRoute: { section: 'explore', subTab: 'nhiem_vu' },
      requiresTravel: false,
      reason: 'Nhiệm vụ đã kết thúc hoặc đã bỏ lỡ.',
    };
  }

  if (!def) {
    return {
      ok: false,
      feasible: false,
      label: 'Không tìm thấy mục tiêu',
      targetRoute: { section: 'explore', subTab: 'nhiem_vu' },
      requiresTravel: false,
      reason: 'Định nghĩa nhiệm vụ không tồn tại.',
    };
  }

  // Realm prerequisite guard for Stage 7 & chained quests
  if (typeof def.minRealm === 'number' && player.realmIndex < def.minRealm) {
    return {
      ok: true,
      feasible: true,
      label: 'Mở bảng Tu luyện',
      targetRoute: { section: 'character', subTab: 'tu_luyen' },
      requiresTravel: false,
      hint: `Cần đạt cảnh giới cao hơn để thực hiện: ${def.description}`,
    };
  }

  // Stage 7 dialogue / narrative NPC resolution with fallback NPC/location support
  if (def.goalType === 'dialogue_choice' || def.goalType === 'story_flag') {
    const primaryNpc = def.giverNpcId ? npcs.find((n) => n.id === def.giverNpcId) : undefined;
    const fallbackNpc = def.fallbackNpcId ? npcs.find((n) => n.id === def.fallbackNpcId) : undefined;
    const targetNpc = primaryNpc?.alive ? primaryNpc : fallbackNpc?.alive ? fallbackNpc : undefined;

    if (def.giverNpcId && !targetNpc) {
      if (def.fallbackLocationId && LOCATION_MAP[def.fallbackLocationId]) {
        const travel = buildTravelIfNeeded(player, world, def.fallbackLocationId);
        const locName = LOCATION_MAP[def.fallbackLocationId].name;
        return {
          ok: travel.feasible,
          feasible: travel.feasible,
          label: travel.requiresTravel ? `Tới ${locName} (dự phòng)` : `Khám phá ${locName}`,
          targetRoute: { section: 'world', subTab: 'ban_do' },
          targetLocationId: def.fallbackLocationId,
          routePreview: travel.routePreview,
          requiresTravel: travel.requiresTravel,
          reason: travel.reason,
          hint: 'Nhân vật giao nhiệm vụ không còn tại thế, hãy tới địa điểm manh mối dự phòng.',
        };
      }
      if (primaryNpc && !primaryNpc.alive) {
        return {
          ok: false,
          feasible: false,
          label: 'Mục tiêu đã vẫn lạc',
          targetRoute: { section: 'explore', subTab: 'cot_truyen' },
          requiresTravel: false,
          reason: `${primaryNpc.name} đã vẫn lạc, không thể tiếp tục đối thoại trực tiếp.`,
        };
      }
    }

    if (targetNpc) {
      const travel = buildTravelIfNeeded(player, world, targetNpc.locationId);
      if (!travel.feasible) {
        if (
          fallbackNpc?.alive &&
          fallbackNpc.id !== targetNpc.id &&
          !getLocationUnlockReason(player, world, fallbackNpc.locationId)
        ) {
          const fbTravel = buildTravelIfNeeded(player, world, fallbackNpc.locationId);
          if (fbTravel.feasible) {
            return {
              ok: true,
              feasible: true,
              label: fbTravel.requiresTravel ? `Lên đường gặp ${fallbackNpc.name}` : `Gặp ${fallbackNpc.name}`,
              targetRoute: fbTravel.requiresTravel
                ? { section: 'world', subTab: 'ban_do' }
                : { section: 'explore', subTab: 'npc' },
              targetNpcId: fallbackNpc.id,
              targetLocationId: fallbackNpc.locationId,
              routePreview: fbTravel.routePreview,
              requiresTravel: fbTravel.requiresTravel,
              hint: `${targetNpc.name} hiện ở khu vực chưa thể vào (${travel.reason ?? ''}). Có thể gặp ${fallbackNpc.name} để tiếp tục manh mối.`,
            };
          }
        }
        if (def.fallbackLocationId && LOCATION_MAP[def.fallbackLocationId]) {
          const fbLocTravel = buildTravelIfNeeded(player, world, def.fallbackLocationId);
          if (fbLocTravel.feasible) {
            const locName = LOCATION_MAP[def.fallbackLocationId].name;
            return {
              ok: true,
              feasible: true,
              label: fbLocTravel.requiresTravel ? `Tới ${locName} (dự phòng)` : `Khám phá ${locName}`,
              targetRoute: { section: 'world', subTab: 'ban_do' },
              targetLocationId: def.fallbackLocationId,
              routePreview: fbLocTravel.routePreview,
              requiresTravel: fbLocTravel.requiresTravel,
              hint: `${targetNpc.name} đang ở khu vực bị khóa — hãy điều tra manh mối tại ${locName}.`,
            };
          }
        }
      }
      return {
        ok: travel.feasible,
        feasible: travel.feasible,
        label: travel.requiresTravel ? `Lên đường gặp ${targetNpc.name}` : `Gặp ${targetNpc.name}`,
        targetRoute: travel.requiresTravel ? { section: 'world', subTab: 'ban_do' } : { section: 'explore', subTab: 'npc' },
        targetNpcId: targetNpc.id,
        targetLocationId: targetNpc.locationId,
        routePreview: travel.routePreview,
        requiresTravel: travel.requiresTravel,
        reason: travel.reason,
        hint: def.description,
      };
    }

    if (def.requiredLocationId && LOCATION_MAP[def.requiredLocationId]) {
      const travel = buildTravelIfNeeded(player, world, def.requiredLocationId);
      const locName = LOCATION_MAP[def.requiredLocationId].name;
      return {
        ok: travel.feasible,
        feasible: travel.feasible,
        label: travel.requiresTravel ? `Di chuyển tới ${locName}` : `Khám phá ${locName}`,
        targetRoute: { section: 'world', subTab: 'ban_do' },
        targetLocationId: def.requiredLocationId,
        routePreview: travel.routePreview,
        requiresTravel: travel.requiresTravel,
        reason: travel.reason,
        hint: def.description,
      };
    }

    return {
      ok: true,
      feasible: true,
      label: 'Mở Cốt truyện',
      targetRoute: { section: 'explore', subTab: 'cot_truyen' },
      requiresTravel: false,
      hint: def.description,
    };
  }

  switch (def.goalType) {
    case 'realm':
    case 'breakthrough':
      return {
        ok: true,
        feasible: true,
        label: 'Đến Tu luyện',
        targetRoute: { section: 'character', subTab: 'tu_luyen' },
        requiresTravel: false,
        hint: 'Tăng tu vi và đột phá cảnh giới mục tiêu.',
      };
    case 'craft':
    case 'craft_recipe': {
      const recipe = findBestRecipeForQuest(def.targetId, 'luyen_dan');
      return {
        ok: true,
        feasible: true,
        label: 'Mở Chế tạo',
        targetRoute: { section: 'character', subTab: 'che_tao' },
        targetRecipeId: recipe?.id,
        targetProfession: recipe?.profession ?? 'luyen_dan',
        requiresTravel: false,
        hint: recipe ? `Gợi ý công thức: ${recipe.name}.` : 'Thực hiện luyện đan / luyện khí để hoàn thành.',
      };
    }
    case 'gather':
    case 'gather_item':
    case 'visit':
    case 'explore_loc': {
      const destId =
        (def.targetId && LOCATION_MAP[def.targetId] ? def.targetId : undefined) ??
        (def.requiredLocationId && LOCATION_MAP[def.requiredLocationId] ? def.requiredLocationId : undefined);
      const travel = buildTravelIfNeeded(player, world, destId);
      const locName = destId ? LOCATION_MAP[destId]?.name : LOCATION_MAP[world.locationId]?.name;
      return {
        ok: travel.feasible,
        feasible: travel.feasible,
        label: travel.requiresTravel ? `Đường tới ${locName}` : `Tới bản đồ ${locName ?? ''}`,
        targetRoute: { section: 'world', subTab: 'ban_do' },
        targetLocationId: destId ?? world.locationId,
        routePreview: travel.routePreview,
        requiresTravel: travel.requiresTravel,
        reason: travel.reason,
        hint:
          def.goalType === 'gather' || def.goalType === 'gather_item'
            ? 'Thu thập tài nguyên tại khu vực mục tiêu.'
            : 'Thám hiểm khu vực để tích tiến độ.',
      };
    }
    case 'combat_win':
    case 'boss_kill': {
      const destId = findLocationForEnemy(def.targetId) ?? def.requiredLocationId;
      const enemyName = def.targetId ? ENEMY_MAP[def.targetId]?.name : undefined;
      if (def.targetId && !findLocationForEnemy(def.targetId) && !def.requiredLocationId) {
        return {
          ok: true,
          feasible: true,
          label: 'Mở Bí cảnh',
          targetRoute: { section: 'world', subTab: 'bi_canh' },
          targetEnemyId: def.targetId,
          requiresTravel: false,
          hint: 'Mục tiêu không nằm trên bản đồ mở — hãy kiểm tra bí cảnh hoặc di tích.',
        };
      }
      const travel = buildTravelIfNeeded(player, world, destId);
      return {
        ok: travel.feasible,
        feasible: travel.feasible,
        label: travel.requiresTravel
          ? `Lên đường săn ${enemyName ?? 'mục tiêu'}`
          : `Khiêu chiến ${enemyName ?? 'yêu thú'}`,
        targetRoute: travel.requiresTravel
          ? { section: 'world', subTab: 'ban_do' }
          : { section: 'combat', subTab: 'san_dau' },
        targetLocationId: destId ?? world.locationId,
        targetEnemyId: def.targetId,
        routePreview: travel.routePreview,
        requiresTravel: travel.requiresTravel,
        reason: travel.reason,
      };
    }
    case 'npc_relation': {
      const npc = def.targetId
        ? npcs.find((n) => n.id === def.targetId)
        : def.giverNpcId
        ? npcs.find((n) => n.id === def.giverNpcId)
        : npcs.find((n) => n.alive);
      if (npc && !npc.alive) {
        return {
          ok: false,
          feasible: false,
          label: 'NPC đã vẫn lạc',
          targetRoute: { section: 'explore', subTab: 'npc' },
          requiresTravel: false,
          reason: `${npc.name} đã vẫn lạc.`,
        };
      }
      if (npc && npc.locationId && npc.locationId !== world.locationId) {
        const travel = buildTravelIfNeeded(player, world, npc.locationId);
        return {
          ok: travel.feasible,
          feasible: travel.feasible,
          label: `Lên đường gặp ${npc.name}`,
          targetRoute: { section: 'world', subTab: 'ban_do' },
          targetNpcId: npc.id,
          targetLocationId: npc.locationId,
          routePreview: travel.routePreview,
          requiresTravel: travel.requiresTravel,
          reason: travel.reason,
          hint: 'Tăng hảo cảm với nhân vật mục tiêu.',
        };
      }
      return {
        ok: true,
        feasible: true,
        label: npc ? `Gặp ${npc.name}` : 'Mở Nhân mạch',
        targetRoute: { section: 'explore', subTab: 'npc' },
        targetNpcId: npc?.id,
        requiresTravel: false,
        hint: 'Tăng hảo cảm với nhân vật mục tiêu.',
      };
    }
    case 'sect_mission':
      return {
        ok: true,
        feasible: true,
        label: 'Mở Tông môn',
        targetRoute: { section: 'explore', subTab: 'tong_mon' },
        requiresTravel: false,
        hint: 'Thực hiện nhiệm vụ tông môn tại điện chấp sự.',
      };
    case 'companion_care':
    case 'companion_bond':
      return {
        ok: true,
        feasible: true,
        label: 'Mở Linh thú',
        targetRoute: { section: 'character', subTab: 'linh_thu' },
        requiresTravel: false,
        hint: 'Chăm sóc và bồi dưỡng độ trung thành linh thú đồng hành.',
      };
    case 'world_event':
      return {
        ok: true,
        feasible: true,
        label: 'Mở Bản đồ thế giới',
        targetRoute: { section: 'world', subTab: 'ban_do' },
        requiresTravel: false,
        hint: 'Tham gia sự kiện thế giới hoặc kỳ ngộ đang diễn ra.',
      };
    case 'ruin_clear':
    case 'secret_realm_clear':
      return {
        ok: true,
        feasible: true,
        label: 'Mở Bí cảnh & Di tích',
        targetRoute: { section: 'world', subTab: 'bi_canh' },
        requiresTravel: false,
        hint: 'Tiến vào bí cảnh hoặc di tích để hoàn thành mục tiêu.',
      };
    default: {
      const shopLoc = findShopLocationNear(player, world);
      return {
        ok: true,
        feasible: true,
        label: 'Mở Bản đồ / Phường thị',
        targetRoute: { section: 'world', subTab: 'ban_do' },
        targetLocationId: shopLoc ?? world.locationId,
        requiresTravel: false,
        hint: 'Kiểm tra mục tiêu nhiệm vụ trên bản đồ.',
      };
    }
  }
}
