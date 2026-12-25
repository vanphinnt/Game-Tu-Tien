// ============================================================================
// STAGE 11.2 – INTER-CONTINENT TELEPORT ARRAY NETWORK
// STRICT RULE: Inter-continent teleport arrays exist ONLY at the 10 Major Cities
// (Đại thành thị: 2 per continent). Medium cities, towns, sects, clans & wild
// zones are strictly FORBIDDEN from initiating or receiving inter-continent hops.
// ============================================================================

import type {
  InterContinentTeleportRouteDef,
  LocationDef,
  PlayerState,
  TeleportRouteStatus,
  WorldState,
} from '../../types/game';
import { STAGE11_2_MAJOR_CITY_IDS } from './worldCitiesData';

export const INTER_CONTINENT_MAJOR_CITIES = new Set<string>(STAGE11_2_MAJOR_CITY_IDS);

export const INTER_CONTINENT_TELEPORT_ROUTES: InterContinentTeleportRouteDef[] = [
  // Đông Lâm ↔ Bắc Huyền
  {
    id: 'tp_dl_bh_1',
    name: 'Phàm Nhân ↔ Tuyết Ngân',
    fromCityId: 'pham_nhan_thanh',
    toCityId: 'loc_bh_tuyet_ngan_thanh',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_bac_huyen',
    arrayTier: 1,
    baseStoneCost: 140,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 2,
  },
  {
    id: 'tp_dl_bh_2',
    name: 'Thanh Mộc ↔ Bắc Huyền Thần Thành',
    fromCityId: 'loc_dl_thanh_moc_de_thanh',
    toCityId: 'loc_bh_bac_huyen_than_thanh',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_bac_huyen',
    arrayTier: 2,
    baseStoneCost: 180,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 2,
  },
  // Đông Lâm ↔ Nam Viêm
  {
    id: 'tp_dl_nv_1',
    name: 'Phàm Nhân ↔ Xích Sa Ốc Đảo',
    fromCityId: 'pham_nhan_thanh',
    toCityId: 'loc_nv_oc_dao_thanh',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_nam_viem',
    arrayTier: 1,
    baseStoneCost: 150,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 2,
  },
  {
    id: 'tp_dl_nv_2',
    name: 'Thanh Mộc ↔ Xích Viêm Đô Thành',
    fromCityId: 'loc_dl_thanh_moc_de_thanh',
    toCityId: 'loc_nv_xich_viem_do_thanh',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_nam_viem',
    arrayTier: 2,
    baseStoneCost: 190,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 2,
  },
  // Đông Lâm ↔ Tây Kim
  {
    id: 'tp_dl_tk_1',
    name: 'Phàm Nhân ↔ Thiên Kiếm Thành',
    fromCityId: 'pham_nhan_thanh',
    toCityId: 'loc_tk_kiem_tong',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_tay_kim',
    arrayTier: 2,
    baseStoneCost: 220,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 3,
  },
  {
    id: 'tp_dl_tk_2',
    name: 'Thanh Mộc ↔ Thiết Thiên Đế Thành',
    fromCityId: 'loc_dl_thanh_moc_de_thanh',
    toCityId: 'loc_tk_thiet_thien_de_thanh',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_tay_kim',
    arrayTier: 2,
    baseStoneCost: 240,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 3,
  },
  // Đông Lâm ↔ Thương Hải
  {
    id: 'tp_dl_th_1',
    name: 'Thanh Mộc ↔ Vạn Tinh Hải Cảng',
    fromCityId: 'loc_dl_thanh_moc_de_thanh',
    toCityId: 'loc_th_van_tinh_cang',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 340,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 4,
  },
  {
    id: 'tp_dl_th_2',
    name: 'Phàm Nhân ↔ Thương Hải Đế Cảng',
    fromCityId: 'pham_nhan_thanh',
    toCityId: 'loc_th_thuong_hai_de_cang',
    fromContinentId: 'chau_dong_lam',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 360,
    travelDays: 1,
    defaultStatus: 'damaged',
    statusReason: 'Trận nhãn liên hải bị linh triều ăn mòn, cần sửa chữa bằng linh thạch hoặc hoàn thành nhiệm vụ.',
    repairStoneCost: 1200,
    minRealm: 4,
  },
  // Bắc Huyền ↔ Nam Viêm
  {
    id: 'tp_bh_nv_1',
    name: 'Tuyết Ngân ↔ Xích Sa Ốc Đảo',
    fromCityId: 'loc_bh_tuyet_ngan_thanh',
    toCityId: 'loc_nv_oc_dao_thanh',
    fromContinentId: 'chau_bac_huyen',
    toContinentId: 'chau_nam_viem',
    arrayTier: 2,
    baseStoneCost: 260,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 2,
  },
  // Bắc Huyền ↔ Tây Kim
  {
    id: 'tp_bh_tk_1',
    name: 'Bắc Huyền Thần Thành ↔ Thiên Kiếm Thành',
    fromCityId: 'loc_bh_bac_huyen_than_thanh',
    toCityId: 'loc_tk_kiem_tong',
    fromContinentId: 'chau_bac_huyen',
    toContinentId: 'chau_tay_kim',
    arrayTier: 2,
    baseStoneCost: 280,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 3,
  },
  // Bắc Huyền ↔ Thương Hải (quest_locked / repairable secondary route)
  {
    id: 'tp_bh_th_1',
    name: 'Tuyết Ngân ↔ Vạn Tinh Hải Cảng',
    fromCityId: 'loc_bh_tuyet_ngan_thanh',
    toCityId: 'loc_th_van_tinh_cang',
    fromContinentId: 'chau_bac_huyen',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 380,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 4,
  },
  {
    id: 'tp_bh_th_2',
    name: 'Bắc Huyền Thần Thành ↔ Thương Hải Đế Cảng',
    fromCityId: 'loc_bh_bac_huyen_than_thanh',
    toCityId: 'loc_th_thuong_hai_de_cang',
    fromContinentId: 'chau_bac_huyen',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 420,
    travelDays: 1,
    defaultStatus: 'quest_locked',
    statusReason: 'Phong tỏa bởi Trận Ấn Bắc Hải — cần hoàn thành Chương 6 cốt truyện chính hoặc cờ câu chuyện.',
    unlockFlag: 'route_bh_th_unlocked',
    unlockQuestId: 'q_ms_c06_01',
    minRealm: 4,
  },
  // Nam Viêm ↔ Tây Kim
  {
    id: 'tp_nv_tk_1',
    name: 'Xích Viêm Đô Thành ↔ Thiết Thiên Đế Thành',
    fromCityId: 'loc_nv_xich_viem_do_thanh',
    toCityId: 'loc_tk_thiet_thien_de_thanh',
    fromContinentId: 'chau_nam_viem',
    toContinentId: 'chau_tay_kim',
    arrayTier: 2,
    baseStoneCost: 270,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 3,
  },
  // Nam Viêm ↔ Thương Hải
  {
    id: 'tp_nv_th_1',
    name: 'Xích Sa Ốc Đảo ↔ Vạn Tinh Hải Cảng',
    fromCityId: 'loc_nv_oc_dao_thanh',
    toCityId: 'loc_th_van_tinh_cang',
    fromContinentId: 'chau_nam_viem',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 390,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 4,
  },
  // Tây Kim ↔ Thương Hải
  {
    id: 'tp_tk_th_1',
    name: 'Thiên Kiếm Thành ↔ Vạn Tinh Hải Cảng',
    fromCityId: 'loc_tk_kiem_tong',
    toCityId: 'loc_th_van_tinh_cang',
    fromContinentId: 'chau_tay_kim',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 400,
    travelDays: 1,
    defaultStatus: 'open',
    minRealm: 4,
  },
  {
    id: 'tp_tk_th_2',
    name: 'Thiết Thiên Đế Thành ↔ Thương Hải Đế Cảng',
    fromCityId: 'loc_tk_thiet_thien_de_thanh',
    toCityId: 'loc_th_thuong_hai_de_cang',
    fromContinentId: 'chau_tay_kim',
    toContinentId: 'chau_thuong_hai',
    arrayTier: 3,
    baseStoneCost: 440,
    travelDays: 1,
    defaultStatus: 'damaged',
    statusReason: 'Mạch tinh thạch truyền tống bị kiếm khí dư chấn đánh nứt, cần tu bổ.',
    repairStoneCost: 1600,
    minRealm: 4,
  },
];

export function isMajorCityForInterContinentTeleport(loc?: LocationDef | null): boolean {
  if (!loc) return false;
  return Boolean(loc.isMajorCity && loc.hasInterContinentTeleport && loc.urbanTier === 'dai_thanh');
}

export function getRouteEffectiveStatus(
  route: InterContinentTeleportRouteDef,
  player: PlayerState,
  world: WorldState
): { status: TeleportRouteStatus; reason?: string } {
  const override = world.teleportRouteOverrides?.[route.id];
  if (override) return { status: override.status, reason: override.reason };
  if (
    route.defaultStatus === 'quest_locked' &&
    route.unlockFlag &&
    (player.narrative?.storyFlags ?? []).includes(route.unlockFlag)
  ) {
    return { status: 'open' };
  }
  return { status: route.defaultStatus, reason: route.statusReason };
}

export function findInterContinentRouteBetween(
  cityA: string,
  cityB: string
): InterContinentTeleportRouteDef | undefined {
  return INTER_CONTINENT_TELEPORT_ROUTES.find(
    (r) =>
      (r.fromCityId === cityA && r.toCityId === cityB) ||
      (r.fromCityId === cityB && r.toCityId === cityA)
  );
}

export function getInterContinentRoutesFromCity(
  cityId: string
): Array<{ route: InterContinentTeleportRouteDef; targetCityId: string; targetContinentId: string }> {
  if (!INTER_CONTINENT_MAJOR_CITIES.has(cityId)) return [];
  const results: Array<{ route: InterContinentTeleportRouteDef; targetCityId: string; targetContinentId: string }> = [];
  for (const r of INTER_CONTINENT_TELEPORT_ROUTES) {
    if (r.fromCityId === cityId) {
      results.push({ route: r, targetCityId: r.toCityId, targetContinentId: r.toContinentId });
    } else if (r.toCityId === cityId) {
      results.push({ route: r, targetCityId: r.fromCityId, targetContinentId: r.fromContinentId });
    }
  }
  return results;
}

export function checkInterContinentTeleportEligibility(
  origin: LocationDef,
  dest: LocationDef,
  player: PlayerState,
  world: WorldState
): { ok: boolean; reason?: string; route?: InterContinentTeleportRouteDef; stoneCost?: number } {
  if (origin.continentId === dest.continentId) {
    return { ok: true };
  }
  if (!isMajorCityForInterContinentTeleport(origin)) {
    return {
      ok: false,
      reason: `Truyền tống vượt châu chỉ hoạt động tại Đại thành thị! ${origin.name} không có đại trận liên châu.`,
    };
  }
  if (!isMajorCityForInterContinentTeleport(dest)) {
    return {
      ok: false,
      reason: `Điểm đến vượt châu bắt buộc phải là Đại thành thị! ${dest.name} không có đại trận liên châu.`,
    };
  }
  const route = findInterContinentRouteBetween(origin.id, dest.id);
  if (!route) {
    return {
      ok: false,
      reason: `Hiện chưa có tuyến truyền tống liên châu trực tiếp giữa ${origin.name} và ${dest.name}. Hãy trung chuyển qua Đại thành thị khác.`,
    };
  }
  const eff = getRouteEffectiveStatus(route, player, world);
  if (eff.status !== 'open') {
    return {
      ok: false,
      route,
      reason: eff.reason ?? `Tuyến ${route.name} hiện đang ${eff.status === 'damaged' ? 'hư hại' : 'bị phong tỏa'}.`,
    };
  }
  if (route.minRealm !== undefined && player.realmIndex < route.minRealm) {
    return {
      ok: false,
      route,
      reason: `Tuyến liên châu ${route.name} đòi hỏi tối thiểu cảnh giới cấp ${route.minRealm} để chịu áp lực không gian.`,
    };
  }
  return { ok: true, route, stoneCost: route.baseStoneCost };
}
