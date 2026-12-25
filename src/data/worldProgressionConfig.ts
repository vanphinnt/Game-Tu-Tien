// ============================================================================
// STAGE 9 – CANONICAL FIVE CONTINENTS REALM PROGRESSION & EXCEPTION REGISTRY
// Single source of truth for continent/region realm ceilings, faction level
// caps, NPC breakthrough caps, shop caps, and documented over-tier exceptions.
// Preserves all exact existing continent, region, location, NPC & sect names.
// ============================================================================

import type { ElementType, LocationDef, WorldContinentDef, WorldRegionDef } from '../types/game';
import { WORLD_CONTINENTS, WORLD_CONTINENT_MAP, WORLD_REGIONS_CLEAN, WORLD_REGION_MAP } from './worldMapData';

export type RealmExceptionKind =
  | 'secluded_master'
  | 'ancient_construct'
  | 'sealed_demon_king'
  | 'remnant_soul'
  | 'forbidden_zone_beast'
  | 'forbidden_zone_boss';

export interface RealmExceptionEntry {
  id: string;
  entityType: 'npc' | 'enemy' | 'boss';
  name: string;
  realmIndex: number;
  continentId: string;
  locationIds: string[];
  kind: RealmExceptionKind;
  kindLabel: string;
  reason: string;
  preserveOriginalRealm: boolean;
  /** When defeated in a lower-tier continent, prefer fragment/remnant loot instead of over-tier complete gear. */
  restrictLootToFragments?: boolean;
}

export interface ContinentProgressionConfig {
  id: string;
  name: string;
  title: string;
  /** Minimum realm recommended to enter normally. */
  recommendedRealmMin: number;
  /** Common everyday cultivation tier range (inclusive) for regular NPCs/monsters/resources. */
  commonRealmMin: number;
  commonRealmMax: number;
  /** Normal upper ceiling for continent inhabitants, normal shops, and regular monster pools. */
  normalMaxRealm: number;
  /** Max realm an NPC residing in this continent can break through to without migrating upward. */
  maxNpcBreakthroughRealm: number;
  /** Max faction level attainable for local non-player sects/clans in this continent. */
  maxFactionLevel: number;
  /** Max realm of complete items normally stocked in local shops / sect treasuries. */
  maxShopItemRealm: number;
  /** Expected danger level range (1..10). */
  dangerMin: number;
  dangerMax: number;
  dominantElements: ElementType[];
  progressionNote: string;
  /** Continent order index (0 = starter, 4 = apex). */
  tierOrder: number;
  /** Next recommended continent IDs for natural upward migration / progression. */
  nextContinentIds: string[];
}

export const CONTINENT_PROGRESSION_CONFIGS: ContinentProgressionConfig[] = [
  {
    id: 'chau_dong_lam',
    name: 'Đông Lâm Đại Châu',
    title: 'Thanh Mộc Sơn Hà',
    recommendedRealmMin: 0,
    commonRealmMin: 0,
    commonRealmMax: 2,
    normalMaxRealm: 2,
    maxNpcBreakthroughRealm: 2,
    maxFactionLevel: 4,
    maxShopItemRealm: 2,
    dangerMin: 1,
    dangerMax: 4,
    dominantElements: ['Mộc', 'Thủy', 'Thổ'],
    progressionNote: 'Châu khởi đầu, linh khí ôn hòa; phổ biến Luyện Khí – Kim Đan. Một số cấm địa cổ lưu giữ tàn hồn/ma vương vượt cấp.',
    tierOrder: 0,
    nextContinentIds: ['chau_bac_huyen', 'chau_nam_viem'],
  },
  {
    id: 'chau_bac_huyen',
    name: 'Bắc Huyền Băng Vực',
    title: 'Vạn Cổ Tuyết Nguyên',
    recommendedRealmMin: 2,
    commonRealmMin: 2,
    commonRealmMax: 4,
    normalMaxRealm: 4,
    maxNpcBreakthroughRealm: 4,
    maxFactionLevel: 5,
    maxShopItemRealm: 4,
    dangerMin: 2,
    dangerMax: 6,
    dominantElements: ['Băng', 'Thủy', 'Quang'],
    progressionNote: 'Tuyết nguyên hàn lạnh; phổ biến Kim Đan – Hóa Thần. Vĩnh Đống Cấm Uyên ẩn chứa dị thú và tàn hồn Luyện Hư.',
    tierOrder: 1,
    nextContinentIds: ['chau_nam_viem', 'chau_tay_kim'],
  },
  {
    id: 'chau_nam_viem',
    name: 'Nam Viêm Hỏa Vực',
    title: 'Xích Sa Dung Nham',
    recommendedRealmMin: 2,
    commonRealmMin: 2,
    commonRealmMax: 5,
    normalMaxRealm: 5,
    maxNpcBreakthroughRealm: 5,
    maxFactionLevel: 6,
    maxShopItemRealm: 5,
    dangerMin: 2,
    dangerMax: 7,
    dominantElements: ['Hỏa', 'Thổ', 'Ám'],
    progressionNote: 'Vùng đất dị hỏa & độc chướng; phổ biến Kim Đan – Luyện Hư. Cửu U Hỏa Vực giam giữ hỏa ma Hợp Thể.',
    tierOrder: 2,
    nextContinentIds: ['chau_tay_kim', 'chau_thuong_hai'],
  },
  {
    id: 'chau_tay_kim',
    name: 'Tây Kim Chiến Khư',
    title: 'Vạn Kiếm Thiết Lĩnh',
    recommendedRealmMin: 3,
    commonRealmMin: 3,
    commonRealmMax: 6,
    normalMaxRealm: 6,
    maxNpcBreakthroughRealm: 6,
    maxFactionLevel: 7,
    maxShopItemRealm: 6,
    dangerMin: 3,
    dangerMax: 8,
    dominantElements: ['Kim', 'Phong', 'Lôi'],
    progressionNote: 'Cổ chiến trường ngập kiếm khí; phổ biến Nguyên Anh – Hợp Thể. Nơi luyện đúc thần binh và tìm mảnh tiên thiết.',
    tierOrder: 3,
    nextContinentIds: ['chau_thuong_hai'],
  },
  {
    id: 'chau_thuong_hai',
    name: 'Thương Hải Vô Biên',
    title: 'Cửu U Hải Vực',
    recommendedRealmMin: 4,
    commonRealmMin: 4,
    commonRealmMax: 8,
    normalMaxRealm: 8,
    maxNpcBreakthroughRealm: 8,
    maxFactionLevel: 8,
    maxShopItemRealm: 8,
    dangerMin: 4,
    dangerMax: 9,
    dominantElements: ['Thủy', 'Lôi', 'Quang'],
    progressionNote: 'Đỉnh cao tu chân giới; phổ biến Hóa Thần – Độ Kiếp, hướng tới Bồng Lai Tiên Vực và con đường phi thăng.',
    tierOrder: 4,
    nextContinentIds: [],
  },
];

export const CONTINENT_PROGRESSION_MAP: Record<string, ContinentProgressionConfig> = Object.fromEntries(
  CONTINENT_PROGRESSION_CONFIGS.map((c) => [c.id, c])
);

/**
 * Canonical registry of documented over-tier NPC, monster, and boss exceptions.
 * Keeps rare lore-justified anomalies intact without breaking regional balance.
 */
export const REALM_EXCEPTIONS: RealmExceptionEntry[] = [
  {
    id: 'npc_co_thanh',
    entityType: 'npc',
    name: 'Cố Thanh Dương',
    realmIndex: 3,
    continentId: 'chau_dong_lam',
    locationIds: ['cam_dia'],
    kind: 'secluded_master',
    kindLabel: 'Cường giả ẩn cư',
    reason: 'Lôi tu tuyệt thế cố ý ẩn cư tại cấm địa Đông Lâm để điều tức thương thế và thử thách kẻ có duyên; gắn liền với tuyến nhân vật cốt lõi.',
    preserveOriginalRealm: true,
  },
  {
    id: 'thach_khoi_loi',
    entityType: 'enemy',
    name: 'Thái Cổ Thạch Khôi Lỗi',
    realmIndex: 3,
    continentId: 'chau_dong_lam',
    locationIds: ['di_tich'],
    kind: 'ancient_construct',
    kindLabel: 'Di tích cổ',
    reason: 'Cơ quan hộ điện do cổ tông để lại trong Di Tích; hoạt động nhờ tàn trận, không thuộc hệ sinh thái yêu thú thường.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'xich_diem_yeu_vuong',
    entityType: 'boss',
    name: 'Xích Diễm Yêu Vương',
    realmIndex: 4,
    continentId: 'chau_dong_lam',
    locationIds: ['di_tich', 'cam_dia'],
    kind: 'forbidden_zone_boss',
    kindLabel: 'Thủ lĩnh cấm địa / di tích',
    reason: 'Yêu vương bị cổ trận phong ấn tại tầng sâu Di Tích và Cấm Địa Đông Lâm; chỉ xuất hiện ở vùng nguy hiểm đặc biệt.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'van_kiep_ma_ton',
    entityType: 'boss',
    name: 'Vạn Kiếp Ma Tôn',
    realmIndex: 6,
    continentId: 'chau_dong_lam',
    locationIds: ['cam_dia'],
    kind: 'sealed_demon_king',
    kindLabel: 'Phong ấn cổ đại',
    reason: 'Đại ma đầu thượng cổ bị trấn áp dưới Cấm Địa Đông Lâm, sức mạnh còn sót lại ở cảnh giới Hợp Thể.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'w5_m_di_bang_tram_thu',
    entityType: 'enemy',
    name: 'Vĩnh Đống Băng Thú',
    realmIndex: 5,
    continentId: 'chau_bac_huyen',
    locationIds: ['loc_bh_vinh_dong_uyen', 'loc_bh_thien_han_thien_tai'],
    kind: 'forbidden_zone_beast',
    kindLabel: 'Dị thú cấm địa',
    reason: 'Dị thú sống sâu trong lõi băng vĩnh cửu tại Vĩnh Đống Cấm Uyên và Cực Hàn Ngọc Trì, vượt nhẹ trần Hóa Thần của Bắc Huyền.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'w5_m_mv_vinh_dong_ma',
    entityType: 'enemy',
    name: 'Vĩnh Đống Băng Ma',
    realmIndex: 5,
    continentId: 'chau_bac_huyen',
    locationIds: ['loc_bh_vinh_dong_uyen', 'loc_bh_han_ma_dai'],
    kind: 'sealed_demon_king',
    kindLabel: 'Ma vật phong ấn',
    reason: 'Ma vật ngưng tụ từ sát khí cổ đàn băng vực, bị hạn chế trong phạm vi cấm địa Bắc Huyền.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'w5_m_hn_co_de_tan_hon',
    entityType: 'enemy',
    name: 'Băng Đế Tàn Hồn',
    realmIndex: 5,
    continentId: 'chau_bac_huyen',
    locationIds: ['loc_bh_han_ma_dai', 'loc_bh_tien_bia_dong'],
    kind: 'remnant_soul',
    kindLabel: 'Tàn hồn cổ đế',
    reason: 'Tàn hồn lưu lại từ kỷ nguyên trước tại Hàn Ma Cổ Đàn và Tàn Đế Băng Quật; không rời khỏi di tích.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'w5_m_mv_cuu_u_hoa_ma',
    entityType: 'enemy',
    name: 'Cửu U Hỏa Ma',
    realmIndex: 6,
    continentId: 'chau_nam_viem',
    locationIds: ['loc_nv_cuu_u_hoa_vuc', 'loc_nv_luan_hoi_huyet'],
    kind: 'forbidden_zone_beast',
    kindLabel: 'Ma vật cấm địa',
    reason: 'Hỏa ma sinh ra từ Kim Ô Tàn Diễm và Luân Hồi Hỏa Khanh sâu trong cấm địa Nam Viêm.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'w5_m_di_thien_hoa_ky',
    entityType: 'enemy',
    name: 'Thiên Hỏa Cổ Thú',
    realmIndex: 6,
    continentId: 'chau_nam_viem',
    locationIds: ['loc_nv_cuu_u_hoa_vuc', 'loc_nv_kim_o_to'],
    kind: 'forbidden_zone_beast',
    kindLabel: 'Dị thú cấm địa',
    reason: 'Cổ thú canh giữ Kim Ô Tàn Sào và lõi Cửu U Hỏa Vực; chỉ kẻ dám xâm phạm cấm địa mới chạm trán.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
  {
    id: 'w5_m_hn_ma_hoang_hon',
    entityType: 'enemy',
    name: 'Ma Hoàng Tàn Hồn',
    realmIndex: 6,
    continentId: 'chau_nam_viem',
    locationIds: ['loc_nv_ma_hoang_dien'],
    kind: 'remnant_soul',
    kindLabel: 'Tàn hồn cổ hoàng',
    reason: 'Tàn hồn ma hoàng ngủ yên tại phế điện tro đen trong cấm khu Nam Viêm.',
    preserveOriginalRealm: true,
    restrictLootToFragments: true,
  },
];

export const REALM_EXCEPTION_MAP: Record<string, RealmExceptionEntry> = Object.fromEntries(
  REALM_EXCEPTIONS.map((e) => [e.id, e])
);

export const KNOWN_FACTION_CONTINENT_MAP: Record<string, string> = {
  thanh_van: 'chau_dong_lam',
  lam_gia: 'chau_dong_lam',
  huyet_nguyet: 'chau_dong_lam',
  u_minh_giao: 'chau_dong_lam',
};

export function getContinentProgression(continentId?: string): ContinentProgressionConfig {
  if (continentId && CONTINENT_PROGRESSION_MAP[continentId]) {
    return CONTINENT_PROGRESSION_MAP[continentId];
  }
  return CONTINENT_PROGRESSION_CONFIGS[0];
}

export function getContinentDef(continentId?: string): WorldContinentDef {
  if (continentId && WORLD_CONTINENT_MAP[continentId]) {
    return WORLD_CONTINENT_MAP[continentId];
  }
  return WORLD_CONTINENTS[0];
}

export function getRegionDef(regionId?: string): WorldRegionDef | undefined {
  return regionId ? WORLD_REGION_MAP[regionId] : undefined;
}

export function getAllRegions(): WorldRegionDef[] {
  return WORLD_REGIONS_CLEAN;
}

export function getMaxNormalRealmForLocation(loc?: LocationDef | null): number {
  if (!loc) return 2;
  const cont = getContinentProgression(loc.continentId);
  const reg = getRegionDef(loc.regionId);
  if (reg) {
    return Math.min(cont.normalMaxRealm, reg.maxRealm);
  }
  return cont.normalMaxRealm;
}

export function getMaxShopRealmForLocation(loc?: LocationDef | null): number {
  if (!loc) return 2;
  if (loc.id === 'pham_nhan_thanh' || loc.type === 'thon_tran') return 1;
  const cont = getContinentProgression(loc.continentId);
  const reg = getRegionDef(loc.regionId);
  const baseCap = cont.maxShopItemRealm;
  if (reg) {
    return Math.min(baseCap, Math.max(reg.maxRealm, loc.recommendedRealm ?? reg.maxRealm));
  }
  return baseCap;
}

export function getLocationRealmProfile(loc: LocationDef): {
  continentId: string;
  continentName: string;
  regionId?: string;
  regionName?: string;
  recommendedMin: number;
  commonMin: number;
  commonMax: number;
  normalMax: number;
  dangerLevel: number;
  isForbiddenZone: boolean;
  exceptionEntries: RealmExceptionEntry[];
} {
  const cont = getContinentProgression(loc.continentId);
  const reg = getRegionDef(loc.regionId);
  const commonMin = reg?.minRealm ?? cont.commonRealmMin;
  const commonMax = Math.min(cont.normalMaxRealm, reg?.maxRealm ?? cont.commonRealmMax);
  const recommendedMin = Math.max(cont.recommendedRealmMin, loc.recommendedRealm ?? commonMin);
  const exceptionEntries = REALM_EXCEPTIONS.filter(
    (ex) => ex.locationIds.includes(loc.id)
  );
  return {
    continentId: cont.id,
    continentName: cont.name,
    regionId: reg?.id,
    regionName: reg?.name,
    recommendedMin,
    commonMin,
    commonMax: Math.max(commonMin, commonMax),
    normalMax: cont.normalMaxRealm,
    dangerLevel: loc.dangerLevel,
    isForbiddenZone: Boolean(loc.isForbiddenZone || loc.type === 'cam_dia'),
    exceptionEntries,
  };
}

export function isDocumentedRealmException(entityId: string): boolean {
  return Boolean(REALM_EXCEPTION_MAP[entityId]);
}

export function getFactionContinentId(factionId: string, territories: string[] = [], locationLookup?: Record<string, LocationDef>): string {
  if (KNOWN_FACTION_CONTINENT_MAP[factionId]) return KNOWN_FACTION_CONTINENT_MAP[factionId];
  if (locationLookup && territories.length > 0) {
    for (const tid of territories) {
      const loc = locationLookup[tid];
      if (loc?.continentId) return loc.continentId;
    }
  }
  return 'chau_dong_lam';
}

export function getMaxFactionLevelForContinent(continentId?: string): number {
  return getContinentProgression(continentId).maxFactionLevel;
}

export function getNextHigherContinents(continentId?: string): ContinentProgressionConfig[] {
  const cont = getContinentProgression(continentId);
  return cont.nextContinentIds
    .map((id) => CONTINENT_PROGRESSION_MAP[id])
    .filter((c): c is ContinentProgressionConfig => Boolean(c));
}
