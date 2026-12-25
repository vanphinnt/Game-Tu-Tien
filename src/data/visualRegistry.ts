import type { ElementRelationResult, ElementType, LocationDef } from '../types/game';

// ============================================================================
// 1. CANONICAL VISUAL ASSET & SPRITE IDs (Single Source of Truth)
// ============================================================================

export type ContinentId =
  | 'chau_dong_lam'
  | 'chau_bac_huyen'
  | 'chau_nam_viem'
  | 'chau_tay_kim'
  | 'chau_thuong_hai';

export type ArenaBackdropId =
  | 'arena_mountain'
  | 'arena_tribulation'
  | 'arena_forest'
  | 'arena_abyss';

export type CreatureArchetypeId =
  | 'sprite_tribulation'
  | 'sprite_dragon'
  | 'sprite_fox'
  | 'sprite_phoenix'
  | 'sprite_snake'
  | 'sprite_wolf'
  | 'sprite_turtle'
  | 'sprite_golem'
  | 'sprite_spider'
  | 'sprite_demon'
  | 'sprite_rival';

export type EquipIconId =
  | 'equip_sword'
  | 'equip_shield'
  | 'equip_crown'
  | 'equip_armor'
  | 'equip_gloves'
  | 'equip_pants'
  | 'equip_boots'
  | 'equip_necklace'
  | 'equip_ring'
  | 'equip_jade'
  | 'equip_treasure';

export interface ElementPalette {
  primary: string;
  bright: string;
  deep: string;
  glow: string;
  trim: string;
  shadow: string;
}

export interface ElementVfxMeta {
  vfxId: string;
  element: ElementType;
  label: string;
  flavor: string;
  animClass: string;
  palette: ElementPalette;
}

export interface ContinentMapMeta {
  id: ContinentId;
  mapAssetUrl: string;
  label: string;
  subtitle: string;
  accentColor: string;
  fallbackGradient: string;
  /** Anchor coordinates (0..100%) on the global 5-continent overview map */
  overviewAnchor: { x: number; y: number };
  /** Regional landmark coordinates (0..100%) aligned to THIS continent's map image */
  regionCoords: Record<string, { x: number; y: number }>;
}

export interface ArenaBackdropMeta {
  id: ArenaBackdropId;
  assetUrl: string;
  label: string;
  fallbackGradient: string;
}

// ============================================================================
// 2. WORLD & 5-CONTINENT MAP REGISTRY (Pure URL strings, test-safe under tsx)
// ============================================================================

export const WORLD_OVERVIEW_MAP_URL = '/src/assets/images/xianxia_world_map_1797913932739.jpg';

export const CONTINENT_MAP_REGISTRY: Record<ContinentId, ContinentMapMeta> = {
  chau_dong_lam: {
    id: 'chau_dong_lam',
    mapAssetUrl: '/src/assets/images/xianxia_world_map_1797913932739.jpg',
    label: 'Đông Lâm Đại Châu',
    subtitle: 'Thanh Mộc Sơn Hà',
    accentColor: '#4fd1b0',
    fallbackGradient: 'radial-gradient(circle at 40% 40%, #1d4a3d 0%, #111b1d 70%, #0b0e12 100%)',
    overviewAnchor: { x: 28, y: 48 },
    regionCoords: {
      reg_dl_binh_nguyen: { x: 28, y: 54 },
      reg_dl_thanh_van: { x: 52, y: 30 },
      reg_dl_u_minh: { x: 64, y: 66 },
      reg_dl_thach_coc: { x: 22, y: 74 },
      reg_dl_co_phai: { x: 78, y: 38 },
    },
  },
  chau_bac_huyen: {
    id: 'chau_bac_huyen',
    mapAssetUrl: '/src/assets/images/map_bac_huyen_1797986615268.jpg',
    label: 'Bắc Huyền Băng Vực',
    subtitle: 'Vạn Cổ Tuyết Nguyên',
    accentColor: '#78b9f0',
    fallbackGradient: 'radial-gradient(circle at 38% 52%, #1d4166 0%, #101d2b 70%, #080d14 100%)',
    overviewAnchor: { x: 48, y: 18 },
    regionCoords: {
      reg_bh_bang_ho: { x: 30, y: 56 },
      reg_bh_tuyet_son: { x: 36, y: 24 },
      reg_bh_han_coc: { x: 54, y: 70 },
      reg_bh_co_tich: { x: 82, y: 48 },
      reg_bh_cam_bang: { x: 64, y: 20 },
    },
  },
  chau_nam_viem: {
    id: 'chau_nam_viem',
    mapAssetUrl: '/src/assets/images/map_nam_viem_1797986616524.jpg',
    label: 'Nam Viêm Hỏa Vực',
    subtitle: 'Xích Sa Dung Nham',
    accentColor: '#e59a54',
    fallbackGradient: 'radial-gradient(circle at 50% 60%, #5c2718 0%, #24120e 70%, #0d0807 100%)',
    overviewAnchor: { x: 48, y: 80 },
    regionCoords: {
      reg_nv_sa_mac: { x: 30, y: 32 },
      reg_nv_hoa_son: { x: 64, y: 24 },
      reg_nv_dung_nham: { x: 48, y: 54 },
      reg_nv_doc_chuong: { x: 76, y: 66 },
      reg_nv_cam_hoa: { x: 48, y: 82 },
    },
  },
  chau_tay_kim: {
    id: 'chau_tay_kim',
    mapAssetUrl: '/src/assets/images/map_tay_kim_1797986616557.jpg',
    label: 'Tây Kim Chiến Khư',
    subtitle: 'Vạn Kiếm Thiết Lĩnh',
    accentColor: '#d4a853',
    fallbackGradient: 'radial-gradient(circle at 50% 45%, #473920 0%, #1c1813 70%, #0b0a08 100%)',
    overviewAnchor: { x: 16, y: 66 },
    regionCoords: {
      reg_tk_thiet_linh: { x: 24, y: 28 },
      reg_tk_huyet_chien: { x: 34, y: 70 },
      reg_tk_co_dien: { x: 49, y: 44 },
      reg_tk_kiem_khau: { x: 78, y: 40 },
      reg_tk_cam_vuc: { x: 65, y: 66 },
    },
  },
  chau_thuong_hai: {
    id: 'chau_thuong_hai',
    mapAssetUrl: '/src/assets/images/map_thuong_hai_1797986617339.jpg',
    label: 'Thương Hải Vô Biên',
    subtitle: 'Cửu U Hải Vực',
    accentColor: '#6ea8dc',
    fallbackGradient: 'radial-gradient(circle at 46% 54%, #17445e 0%, #0d1d2b 70%, #070d14 100%)',
    overviewAnchor: { x: 82, y: 50 },
    regionCoords: {
      reg_th_quan_dao: { x: 45, y: 56 },
      reg_th_san_ho: { x: 19, y: 42 },
      reg_th_bao_phong: { x: 82, y: 72 },
      reg_th_vuc_sau: { x: 49, y: 20 },
      reg_th_cam_hai: { x: 85, y: 20 },
    },
  },
};

export const CONTINENT_IDS = Object.keys(CONTINENT_MAP_REGISTRY) as ContinentId[];

export function getContinentMapMeta(continentId?: string): ContinentMapMeta {
  if (continentId && continentId in CONTINENT_MAP_REGISTRY) {
    return CONTINENT_MAP_REGISTRY[continentId as ContinentId];
  }
  return CONTINENT_MAP_REGISTRY.chau_dong_lam;
}

/**
 * Computes deterministic, non-overlapping pin coordinates (0..100%) for a location
 * inside its continent's dedicated map image.
 */
export function getLocationPinPosition(
  location: Pick<LocationDef, 'id' | 'regionId' | 'x' | 'y'>,
  continentId: ContinentId,
  indexInRegion: number,
  totalInRegion: number
): { x: number; y: number } {
  const meta = CONTINENT_MAP_REGISTRY[continentId];
  const regionAnchor = location.regionId ? meta.regionCoords[location.regionId] : undefined;
  const base = regionAnchor ?? {
    x: Math.min(88, Math.max(12, location.x ?? 50)),
    y: Math.min(86, Math.max(14, location.y ?? 50)),
  };

  if (totalInRegion <= 1) {
    return { x: clampPct(base.x, 8, 92), y: clampPct(base.y, 12, 88) };
  }

  // Spread locations within the same region along a clean radial ring around the region anchor
  const angle = (indexInRegion / totalInRegion) * Math.PI * 2 - Math.PI / 2;
  const rx = totalInRegion <= 3 ? 6.2 : 8.4;
  const ry = totalInRegion <= 3 ? 6.8 : 9.2;
  return {
    x: clampPct(Math.round((base.x + Math.cos(angle) * rx) * 10) / 10, 7, 93),
    y: clampPct(Math.round((base.y + Math.sin(angle) * ry) * 10) / 10, 11, 89),
  };
}

function clampPct(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// ============================================================================
// 3. COMBAT ARENA BACKDROP REGISTRY
// ============================================================================

export const ARENA_BACKDROP_REGISTRY: Record<ArenaBackdropId, ArenaBackdropMeta> = {
  arena_mountain: {
    id: 'arena_mountain',
    assetUrl: '/src/assets/images/pixel_arena_mountain_1797966291022.jpg',
    label: 'Tiên Sơn Bát Quái Đài',
    fallbackGradient: 'linear-gradient(180deg, #1b2430 0%, #141a21 65%, #0c0e12 100%)',
  },
  arena_tribulation: {
    id: 'arena_tribulation',
    assetUrl: '/src/assets/images/pixel_arena_tribulation_1797966291419.jpg',
    label: 'Thiên Kiếp Lôi Phong',
    fallbackGradient: 'linear-gradient(180deg, #271a3d 0%, #151024 65%, #09080f 100%)',
  },
  arena_forest: {
    id: 'arena_forest',
    assetUrl: '/src/assets/images/pixel_arena_forest_1797966291102.jpg',
    label: 'U Lâm Linh Trúc',
    fallbackGradient: 'linear-gradient(180deg, #12332d 0%, #101f1d 65%, #080f0e 100%)',
  },
  arena_abyss: {
    id: 'arena_abyss',
    assetUrl: '/src/assets/images/pixel_arena_abyss_1797966294726.jpg',
    label: 'Ma Vực Dung Nham',
    fallbackGradient: 'linear-gradient(180deg, #2e1517 0%, #1a0f12 65%, #0b0708 100%)',
  },
};

export const ARENA_BACKDROP_IDS = Object.keys(ARENA_BACKDROP_REGISTRY) as ArenaBackdropId[];

export function resolveArenaBackdropId(params: {
  enemyId?: string;
  enemyName?: string;
  enemyElement?: ElementType;
  isTribulation?: boolean;
  isBossFight?: boolean;
}): ArenaBackdropId {
  if (params.isTribulation) return 'arena_tribulation';
  const key = `${params.enemyId ?? ''} ${params.enemyName ?? ''}`.toLowerCase();
  if (
    params.isBossFight ||
    ['ma', 'thi', 'quỷ', 'hắc', 'viêm', 'huyết', 'minh vương', 'minh ma', 'diêm la', 'cửu u'].some((tok) => key.includes(tok))
  ) {
    return 'arena_abyss';
  }
  if (
    params.enemyElement === 'Mộc' ||
    ['lang', 'xà', 'xa', 'hồ', 'ho_ly', 'hùng', 'chu', 'lâm', 'trúc'].some((tok) => key.includes(tok))
  ) {
    return 'arena_forest';
  }
  return 'arena_mountain';
}

// ============================================================================
// 4. CREATURE & SPRITE ARCHETYPE REGISTRY (Standardized sprite_* IDs)
// ============================================================================

export const CREATURE_ARCHETYPE_IDS: CreatureArchetypeId[] = [
  'sprite_tribulation',
  'sprite_dragon',
  'sprite_fox',
  'sprite_phoenix',
  'sprite_snake',
  'sprite_wolf',
  'sprite_turtle',
  'sprite_golem',
  'sprite_spider',
  'sprite_demon',
  'sprite_rival',
];

const ARCHETYPE_KEYWORDS: Array<{ id: CreatureArchetypeId; tokens: string[] }> = [
  { id: 'sprite_dragon', tokens: ['long', 'rồng', 'giao', 'dragon'] },
  { id: 'sprite_fox', tokens: ['ho_ly', 'hồ', 'cửu vĩ', 'fox', 'vĩ'] },
  { id: 'sprite_phoenix', tokens: ['phuong', 'phượng', 'chu tước', 'ưng', 'hạc', 'điểu', 'chim', 'cầm'] },
  { id: 'sprite_snake', tokens: ['xa', 'xà', 'rắn', 'mãng'] },
  { id: 'sprite_turtle', tokens: ['quy', 'rùa', 'huyền vũ', 'miết'] },
  { id: 'sprite_spider', tokens: ['chu', 'nhện', 'hạt', 'ngô công', 'rết', 'trùng', 'độc bọ'] },
  { id: 'sprite_golem', tokens: ['hung', 'hùng', 'khôi', 'gấu', 'thạch', 'viên', 'cự nhân'] },
  { id: 'sprite_wolf', tokens: ['lang', 'sói', 'hổ', 'báo', 'sư tử', 'khuyển', 'bạch hổ'] },
  { id: 'sprite_demon', tokens: ['ma', 'thi', 'quỷ', 'yêu vương', 'minh', 'lão tổ', 'hắc', 'tông chủ'] },
];

export function resolveCreatureArchetypeId(
  idOrName: string,
  isTribulation = false
): CreatureArchetypeId {
  if (isTribulation) return 'sprite_tribulation';
  const s = idOrName.toLowerCase();
  for (const entry of ARCHETYPE_KEYWORDS) {
    if (entry.tokens.some((tok) => s.includes(tok))) return entry.id;
  }
  return 'sprite_rival';
}

// ============================================================================
// 4B. HIGH-DETAIL XIANXIA SPRITE SHEET REGISTRY (70 canonical sprites)
// ============================================================================

export {
  SHEET_SPRITE_IDS,
  SHEET_SPRITE_REGISTRY,
  resolveSheetSpriteId,
  type SheetSpriteId,
  type SheetSpriteMeta,
} from './sheetSprites';

// ============================================================================
// 5. EQUIPMENT PIXEL ICON REGISTRY (Standardized equip_* IDs)
// ============================================================================

export const EQUIP_ICON_KEY_MAP: Record<string, EquipIconId> = {
  sword: 'equip_sword',
  shield: 'equip_shield',
  crown: 'equip_crown',
  shirt: 'equip_armor',
  hand: 'equip_gloves',
  layers: 'equip_pants',
  footprints: 'equip_boots',
  gem: 'equip_necklace',
  circle: 'equip_ring',
  sparkles: 'equip_jade',
  sun: 'equip_treasure',
};

export const EQUIP_ICON_IDS: EquipIconId[] = [
  'equip_sword',
  'equip_shield',
  'equip_crown',
  'equip_armor',
  'equip_gloves',
  'equip_pants',
  'equip_boots',
  'equip_necklace',
  'equip_ring',
  'equip_jade',
  'equip_treasure',
];

export function resolveEquipIconId(iconKey: string): EquipIconId {
  if (iconKey in EQUIP_ICON_KEY_MAP) return EQUIP_ICON_KEY_MAP[iconKey];
  if (EQUIP_ICON_IDS.includes(iconKey as EquipIconId)) return iconKey as EquipIconId;
  return 'equip_treasure';
}

// ============================================================================
// 6. ELEMENT VFX & PALETTE REGISTRY (All 11 Elements, Canonical vfx_* IDs)
// ============================================================================

export const ELEMENT_VFX_REGISTRY: Record<ElementType, ElementVfxMeta> = {
  Kim: {
    vfxId: 'vfx_kim',
    element: 'Kim',
    label: 'Kim',
    flavor: 'Kiếm Khí Xuyên Vân',
    animClass: 'animate-elem-burst',
    palette: { primary: '#e8c474', bright: '#fff4c7', deep: '#8c6a1f', glow: 'rgba(232,196,116,0.48)', trim: '#faebb8', shadow: '#3d2c0b' },
  },
  Mộc: {
    vfxId: 'vfx_moc',
    element: 'Mộc',
    label: 'Mộc',
    flavor: 'Thanh Đằng Linh Diệp',
    animClass: 'animate-elem-spiral',
    palette: { primary: '#47d6ad', bright: '#baffea', deep: '#145e4b', glow: 'rgba(71,214,173,0.46)', trim: '#82f0d0', shadow: '#0a2e25' },
  },
  Thủy: {
    vfxId: 'vfx_thuy',
    element: 'Thủy',
    label: 'Thủy',
    flavor: 'Thương Hải Nộ Triều',
    animClass: 'animate-elem-water',
    palette: { primary: '#4da6f0', bright: '#c9f0ff', deep: '#144478', glow: 'rgba(77,166,240,0.48)', trim: '#8dd0ff', shadow: '#0a213d' },
  },
  Hỏa: {
    vfxId: 'vfx_hoa',
    element: 'Hỏa',
    label: 'Hỏa',
    flavor: 'Xích Viêm Phần Thiên',
    animClass: 'animate-elem-fire',
    palette: { primary: '#f25c38', bright: '#ffd27a', deep: '#851e12', glow: 'rgba(242,92,56,0.52)', trim: '#ff964f', shadow: '#3d0c08' },
  },
  Thổ: {
    vfxId: 'vfx_tho',
    element: 'Thổ',
    label: 'Thổ',
    flavor: 'Hậu Thổ Nham Bích',
    animClass: 'animate-elem-spike',
    palette: { primary: '#c99b61', bright: '#f5dcad', deep: '#63431e', glow: 'rgba(201,155,97,0.44)', trim: '#e6c28a', shadow: '#2e1e0c' },
  },
  Lôi: {
    vfxId: 'vfx_loi',
    element: 'Lôi',
    label: 'Lôi',
    flavor: 'Cửu Thiên Thần Lôi',
    animClass: 'animate-elem-lightning',
    palette: { primary: '#c285ff', bright: '#f8e8ff', deep: '#4f1e99', glow: 'rgba(194,133,255,0.55)', trim: '#e5c4ff', shadow: '#220b4a' },
  },
  Phong: {
    vfxId: 'vfx_phong',
    element: 'Phong',
    label: 'Phong',
    flavor: 'Thanh Phong Trảm',
    animClass: 'animate-elem-spiral',
    palette: { primary: '#66ebc6', bright: '#dcfff5', deep: '#1b6659', glow: 'rgba(102,235,198,0.45)', trim: '#a6faea', shadow: '#0d332c' },
  },
  Băng: {
    vfxId: 'vfx_bang',
    element: 'Băng',
    label: 'Băng',
    flavor: 'Huyền Băng Toái Ngọc',
    animClass: 'animate-elem-burst',
    palette: { primary: '#8cd4ff', bright: '#f0fbff', deep: '#1f5785', glow: 'rgba(140,212,255,0.50)', trim: '#cceeff', shadow: '#0f2c45' },
  },
  Quang: {
    vfxId: 'vfx_quang',
    element: 'Quang',
    label: 'Quang',
    flavor: 'Thánh Quang Phổ Chiếu',
    animClass: 'animate-elem-beam',
    palette: { primary: '#ffe885', bright: '#ffffff', deep: '#9e7716', glow: 'rgba(255,232,133,0.55)', trim: '#fff7cc', shadow: '#473608' },
  },
  Ám: {
    vfxId: 'vfx_am',
    element: 'Ám',
    label: 'Ám',
    flavor: 'U Minh Thực Ảnh',
    animClass: 'animate-elem-burst',
    palette: { primary: '#a67dff', bright: '#e3ccff', deep: '#301454', glow: 'rgba(166,125,255,0.50)', trim: '#c9a6ff', shadow: '#140826' },
  },
  Vô: {
    vfxId: 'vfx_vo',
    element: 'Vô',
    label: 'Vô',
    flavor: 'Chân Khí Vô Cực',
    animClass: 'animate-elem-burst',
    palette: { primary: '#d4a853', bright: '#f7ead0', deep: '#61481e', glow: 'rgba(212,168,83,0.40)', trim: '#ebd08a', shadow: '#2e210c' },
  },
};

export function getElementPalette(el: ElementType): ElementPalette {
  return (ELEMENT_VFX_REGISTRY[el] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
}

export const RELATION_CALLOUT_META: Record<
  ElementRelationResult['relation'],
  { label: string; color: string } | null
> = {
  khac: { label: 'KHẮC CHẾ!', color: '#7ee3c7' },
  bi_khac: { label: 'Bị khắc', color: '#f1a0a0' },
  sinh: { label: 'TƯƠNG SINH!', color: '#ffe88a' },
  mien_nhiem: { label: 'MIỄN NHIỄM', color: '#e2c2ff' },
  trung_lap: null,
};

// ============================================================================
// 7. SKILL VFX REGISTRY & 11-ELEMENT SIGNATURE IDENTITY
// ============================================================================

export type SkillMotionFamily =
  | 'slash_sword'
  | 'slash_blade'
  | 'strike_fist'
  | 'strike_kick'
  | 'strike_palm'
  | 'thrust_spear'
  | 'heavy_slam'
  | 'magic_projectile'
  | 'magic_orb'
  | 'magic_beam'
  | 'magic_cone'
  | 'magic_eruption'
  | 'magic_homing'
  | 'magic_aoe'
  | 'support_heal'
  | 'support_buff_atk'
  | 'support_buff_def'
  | 'support_shield'
  | 'support_cleanse'
  | 'support_mp'
  | 'ultimate'
  | 'combo'
  | 'beast_claw'
  | 'beast_bite'
  | 'beast_breath';

export type SkillProjectileKind =
  | 'none'
  | 'slash_wave'
  | 'sword_fly'
  | 'spear_lance'
  | 'energy_orb'
  | 'beam'
  | 'cone_wave'
  | 'eruption'
  | 'homing_wisps'
  | 'aoe_rain'
  | 'dual_crest';

export type SkillImpactKind =
  | 'slash_cross'
  | 'heavy_cleave'
  | 'kinetic_fist'
  | 'crescent_kick'
  | 'palm_seal'
  | 'pierce_burst'
  | 'ground_slam'
  | 'elemental_burst'
  | 'aoe_circle'
  | 'support_aura'
  | 'ultimate_crest';

export type ActionChoreographyTier =
  | 'basic'
  | 'heavy_physical'
  | 'magic'
  | 'support'
  | 'crit'
  | 'combo'
  | 'ultimate';

export interface ElementSignatureStyle {
  element: ElementType;
  auraStyle: string;
  projectileStyle: string;
  impactStyle: string;
  particleStyle: string;
  ultimateStyle: string;
  particleShape: 'shard' | 'leaf' | 'droplet' | 'ember' | 'stone' | 'spark' | 'crescent' | 'crystal' | 'ray' | 'wisp' | 'ring';
  glyphLabel: string;
}

export const ELEMENT_SIGNATURE_PROFILES: Record<ElementType, ElementSignatureStyle> = {
  Kim: {
    element: 'Kim',
    auraStyle: 'vàng kim sắc bén lóe kiếm mang',
    projectileStyle: 'phi kiếm và kiếm khí xuyên vân',
    impactStyle: 'trảm kích kim quang chữ thập',
    particleStyle: 'mảnh kim loại và tia lửa kiếm ý',
    ultimateStyle: 'Vạn Kiếm Quy Tông Trận',
    particleShape: 'shard',
    glyphLabel: 'KIM',
  },
  Mộc: {
    element: 'Mộc',
    auraStyle: 'thanh mộc xoay vòng sinh cơ',
    projectileStyle: 'linh đằng và phi diệp bích lục',
    impactStyle: 'xoáy lá quấn trói & sinh cơ bùng nở',
    particleStyle: 'lá linh và hạt sáng xanh ngọc',
    ultimateStyle: 'Cổ Thụ Linh Vực Trận',
    particleShape: 'leaf',
    glyphLabel: 'MỘC',
  },
  Thủy: {
    element: 'Thủy',
    auraStyle: 'thủy triều gợn sóng lam bích',
    projectileStyle: 'sóng thủy ấn và lưu thủy tiễn',
    impactStyle: 'bọt sóng vỡ tung & thủy lưu cuộn xoáy',
    particleStyle: 'giọt nước lam & bọt linh khí',
    ultimateStyle: 'Thương Hải Nộ Triều Trận',
    particleShape: 'droplet',
    glyphLabel: 'THỦY',
  },
  Hỏa: {
    element: 'Hỏa',
    auraStyle: 'xích diễm bốc cháy rực rỡ',
    projectileStyle: 'hỏa cầu và hỏa diễm xung kích',
    impactStyle: 'cột lửa nổ tung & tàn tro bay cao',
    particleStyle: 'tàn lửa đỏ cam & hoa lửa',
    ultimateStyle: 'Xích Viêm Phần Thiên Trận',
    particleShape: 'ember',
    glyphLabel: 'HỎA',
  },
  Thổ: {
    element: 'Thổ',
    auraStyle: 'nền đá huyền thổ trầm ổn nặng nề',
    projectileStyle: 'nham thạch bay và địa chấn xung kích',
    impactStyle: 'nứt đất nham trụ trồi lên',
    particleStyle: 'mảnh đá vỡ & bụi cát vàng',
    ultimateStyle: 'Hậu Thổ Trấn Nhạc Ấn',
    particleShape: 'stone',
    glyphLabel: 'THỔ',
  },
  Lôi: {
    element: 'Lôi',
    auraStyle: 'tia sét tím trắng lóe giật liên hoàn',
    projectileStyle: 'lôi thương và hồ quang tử điện',
    impactStyle: 'thiên lôi giáng đỉnh & điện hoa nổ',
    particleStyle: 'tia điện ziczac & hồ quang sáng',
    ultimateStyle: 'Cửu Thiên Thần Lôi Kiếp',
    particleShape: 'spark',
    glyphLabel: 'LÔI',
  },
  Phong: {
    element: 'Phong',
    auraStyle: 'luồng gió xoay nhanh nhẹ bén',
    projectileStyle: 'lưỡi phong nhận cong xé gió',
    impactStyle: 'xoáy lốc phong trảm liên hoàn',
    particleStyle: 'vệt gió uốn lượn & bụi tốc độ',
    ultimateStyle: 'Cửu Tiêu Cuồng Phong Trận',
    particleShape: 'crescent',
    glyphLabel: 'PHONG',
  },
  Băng: {
    element: 'Băng',
    auraStyle: 'sương giá lam nhạt kết tinh',
    projectileStyle: 'băng tiễn và băng trụ xuyên thấu',
    impactStyle: 'vỡ tinh thể băng giá & sương đóng',
    particleStyle: 'tinh thể tuyết và mảnh băng sắc',
    ultimateStyle: 'Vạn Cổ Băng Phong Vực',
    particleShape: 'crystal',
    glyphLabel: 'BĂNG',
  },
  Quang: {
    element: 'Quang',
    auraStyle: 'hào quang bạch kim thuần khiết',
    projectileStyle: 'thánh quang trụ và luồng sáng rực',
    impactStyle: 'chùm sáng giáng trần & thanh tẩy',
    particleStyle: 'hạt ánh sáng vàng trắng chói lòa',
    ultimateStyle: 'Thái Dương Thần Quang Trận',
    particleShape: 'ray',
    glyphLabel: 'QUANG',
  },
  Ám: {
    element: 'Ám',
    auraStyle: 'hắc vụ u minh cuộn xoáy lạnh lẽo',
    projectileStyle: 'ám ảnh trảo và thực ảnh ma cầu',
    impactStyle: 'vết chém bóng tối & ăn mòn linh khí',
    particleStyle: 'khói đen tím & u hồn lơ lửng',
    ultimateStyle: 'Cửu U Ma Vực Trận',
    particleShape: 'wisp',
    glyphLabel: 'ÁM',
  },
  Vô: {
    element: 'Vô',
    auraStyle: 'chân khí vô cực thuần túy kim bạch',
    projectileStyle: 'kình lực chân khí xung kích',
    impactStyle: 'chấn động không khí & sóng chân nguyên',
    particleStyle: 'vòng sóng xung kích & tia khí trắng',
    ultimateStyle: 'Hỗn Độn Vô Cực Ấn',
    particleShape: 'ring',
    glyphLabel: 'VÔ',
  },
};

export interface SkillVfxProfile {
  profileId: string;
  family: SkillMotionFamily;
  element: ElementType;
  secondaryElement?: ElementType;
  tier: ActionChoreographyTier;
  isPhysical: boolean;
  isRanged: boolean;
  isAoe: boolean;
  isUltimate: boolean;
  isCombo: boolean;
  isSupport: boolean;
  isPoisonFlavored: boolean;
  projectileKind: SkillProjectileKind;
  impactKind: SkillImpactKind;
  signature: ElementSignatureStyle;
  particleDensity: 'low' | 'medium' | 'high' | 'extreme';
  hitStopMs: number;
  shakeLevel: 0 | 1 | 2 | 3;
}

export interface SkillVfxResolveInput {
  skillId?: string;
  skillName?: string;
  skillType?: string;
  element?: ElementType;
  secondaryElement?: ElementType;
  targetScope?: string;
  isPhysical?: boolean;
  isExecute?: boolean;
  isCounter?: boolean;
  cleanseDebuffs?: number;
  shieldBreak?: boolean;
  reqWeaponArchetype?: string;
  reqTechniqueTag?: string;
  powerMult?: number;
  mpCost?: number;
  minRealm?: number;
  effectId?: string;
  effectTarget?: string;
  beastSkillCategory?: string;
  beastTarget?: string;
  isBloodline?: boolean;
  isCombo?: boolean;
  isBasicAttack?: boolean;
  isDefend?: boolean;
  isCleanse?: boolean;
  isCounterStance?: boolean;
  isItem?: boolean;
  isTalisman?: boolean;
  isBossAction?: boolean;
  isTribulationAction?: boolean;
  isBeastAction?: boolean;
  creatureArchetype?: CreatureArchetypeId;
}

const ULTIMATE_NAME_KEYWORDS = [
  'khai thiên',
  'hỗn độn',
  'vạn kiếm',
  'cửu tiêu',
  'cửu thiên',
  'phần thiên',
  'diệt đạo',
  'thần phạt',
  'tuyệt kỹ',
  'nhiên huyết',
  'huyết mạch',
  'trấn phái',
  'vô cực',
  'thái dương',
  'cửu u',
];

export function resolveSkillVfxProfile(input: SkillVfxResolveInput): SkillVfxProfile {
  const el: ElementType = input.element && input.element in ELEMENT_VFX_REGISTRY ? input.element : 'Vô';
  const signature = ELEMENT_SIGNATURE_PROFILES[el] ?? ELEMENT_SIGNATURE_PROFILES.Vô;
  const key = `${input.skillId ?? ''} ${input.skillName ?? ''}`.toLowerCase();
  const power = input.powerMult ?? 1;
  const isAoe = input.targetScope === 'all_enemies';
  const isPoisonFlavored =
    input.effectId === 'poison' ||
    key.includes('độc') ||
    key.includes('doc_') ||
    input.creatureArchetype === 'sprite_spider' ||
    input.creatureArchetype === 'sprite_snake';

  // Explicit support / defensive postures first
  if (input.isDefend || input.skillType === 'defense' || input.effectId === 'shield' && input.effectTarget === 'self' && power <= 0.1) {
    return {
      profileId: 'support_shield',
      family: input.isDefend ? 'support_buff_def' : 'support_shield',
      element: el === 'Vô' ? 'Thổ' : el,
      tier: 'support',
      isPhysical: false,
      isRanged: false,
      isAoe: false,
      isUltimate: false,
      isCombo: false,
      isSupport: true,
      isPoisonFlavored: false,
      projectileKind: 'none',
      impactKind: 'support_aura',
      signature: ELEMENT_SIGNATURE_PROFILES[el === 'Vô' ? 'Thổ' : el],
      particleDensity: 'medium',
      hitStopMs: 0,
      shakeLevel: 0,
    };
  }

  if (input.isCleanse || (input.cleanseDebuffs ?? 0) > 0) {
    return {
      profileId: 'support_cleanse',
      family: 'support_cleanse',
      element: el === 'Vô' ? 'Quang' : el,
      tier: 'support',
      isPhysical: false,
      isRanged: false,
      isAoe: false,
      isUltimate: false,
      isCombo: false,
      isSupport: true,
      isPoisonFlavored: false,
      projectileKind: 'none',
      impactKind: 'support_aura',
      signature: ELEMENT_SIGNATURE_PROFILES[el === 'Vô' ? 'Quang' : el],
      particleDensity: 'medium',
      hitStopMs: 0,
      shakeLevel: 0,
    };
  }

  if (input.skillType === 'heal' || input.beastSkillCategory === 'hoi_phuc' || (input.isItem && !input.isTalisman && power <= 0)) {
    const isMpItem = key.includes('linh') && !key.includes('huyết') && !key.includes('sinh');
    return {
      profileId: isMpItem ? 'support_mp' : 'support_heal',
      family: isMpItem ? 'support_mp' : 'support_heal',
      element: isMpItem ? 'Thủy' : el === 'Vô' ? 'Mộc' : el,
      tier: 'support',
      isPhysical: false,
      isRanged: false,
      isAoe: false,
      isUltimate: false,
      isCombo: false,
      isSupport: true,
      isPoisonFlavored: false,
      projectileKind: 'none',
      impactKind: 'support_aura',
      signature: ELEMENT_SIGNATURE_PROFILES[isMpItem ? 'Thủy' : el === 'Vô' ? 'Mộc' : el],
      particleDensity: 'medium',
      hitStopMs: 0,
      shakeLevel: 0,
    };
  }

  if (input.skillType === 'support' || input.beastSkillCategory === 'ho_tro' || input.beastSkillCategory === 'phong_thu' || input.isCounterStance || input.skillType === 'counter') {
    const isAtkBuff = input.effectId === 'atk_up' || input.effectId === 'crit_up' || input.effectId === 'elem_up' || input.isCounterStance || input.skillType === 'counter';
    const isShieldBuff = input.effectId === 'shield';
    const fam: SkillMotionFamily = isShieldBuff ? 'support_shield' : isAtkBuff ? 'support_buff_atk' : 'support_buff_def';
    return {
      profileId: fam,
      family: fam,
      element: el,
      tier: 'support',
      isPhysical: false,
      isRanged: false,
      isAoe: false,
      isUltimate: false,
      isCombo: false,
      isSupport: true,
      isPoisonFlavored: false,
      projectileKind: 'none',
      impactKind: 'support_aura',
      signature,
      particleDensity: 'medium',
      hitStopMs: 0,
      shakeLevel: 0,
    };
  }

  // Combo Hợp kích
  if (input.isCombo || input.skillType === 'combo') {
    return {
      profileId: 'combo_dual',
      family: 'combo',
      element: el,
      secondaryElement: input.secondaryElement ?? el,
      tier: 'combo',
      isPhysical: false,
      isRanged: true,
      isAoe: false,
      isUltimate: false,
      isCombo: true,
      isSupport: false,
      isPoisonFlavored,
      projectileKind: 'dual_crest',
      impactKind: 'ultimate_crest',
      signature,
      particleDensity: 'extreme',
      hitStopMs: 85,
      shakeLevel: 3,
    };
  }

  // Explicit Ultimate qualification (NEVER derived from raw damage output)
  const qualifiesUltimate = Boolean(
    input.isBloodline ||
      input.isExecute ||
      input.skillType === 'execute' ||
      ULTIMATE_NAME_KEYWORDS.some((kw) => key.includes(kw)) ||
      (power >= 2.05 && ((input.minRealm ?? 0) >= 2 || (input.mpCost ?? 0) >= 34 || input.isBossAction || input.isTribulationAction || input.isTalisman))
  );

  // Physical vs Magic distinction
  const isPhys =
    input.isPhysical !== undefined
      ? input.isPhysical
      : input.isBasicAttack ||
        input.skillType === 'attack' ||
        input.skillType === 'execute' ||
        input.beastSkillCategory === 'vat_ly' ||
        Boolean(input.reqWeaponArchetype);

  if (qualifiesUltimate) {
    return {
      profileId: `ultimate_${el.toLowerCase()}`,
      family: 'ultimate',
      element: el,
      tier: 'ultimate',
      isPhysical: isPhys,
      isRanged: !isPhys || key.includes('vạn kiếm') || key.includes('kiếm') || Boolean(input.isTalisman),
      isAoe,
      isUltimate: true,
      isCombo: false,
      isSupport: false,
      isPoisonFlavored,
      projectileKind: isAoe ? 'aoe_rain' : isPhys ? 'sword_fly' : el === 'Lôi' || el === 'Quang' ? 'beam' : 'energy_orb',
      impactKind: 'ultimate_crest',
      signature,
      particleDensity: 'extreme',
      hitStopMs: 95,
      shakeLevel: 3,
    };
  }

  // Physical weapons & martial arts
  if (isPhys && !input.isTalisman) {
    let fam: SkillMotionFamily = 'slash_sword';
    let proj: SkillProjectileKind = 'none';
    let imp: SkillImpactKind = 'slash_cross';

    if (input.isBeastAction && !key.includes('kiếm')) {
      if (key.includes('cắn') || key.includes('nhai') || key.includes('độc nha')) {
        fam = 'beast_bite';
        imp = 'pierce_burst';
      } else {
        fam = 'beast_claw';
        imp = 'slash_cross';
      }
    } else if (input.isBossAction && (input.creatureArchetype === 'sprite_golem' || input.creatureArchetype === 'sprite_turtle' || key.includes('địa') || key.includes('chùy') || key.includes('đập'))) {
      fam = 'heavy_slam';
      imp = 'ground_slam';
    } else if (input.reqWeaponArchetype === 'dao' || key.includes('đao') || key.includes('trảm') && key.includes('phá')) {
      fam = 'slash_blade';
      imp = 'heavy_cleave';
    } else if (input.reqWeaponArchetype === 'thuong' || key.includes('thương') || key.includes('xuyên') || key.includes('thứ')) {
      fam = 'thrust_spear';
      proj = power >= 1.4 ? 'spear_lance' : 'none';
      imp = 'pierce_burst';
    } else if (input.reqWeaponArchetype === 'quyen' || key.includes('quyền') || key.includes('đấm')) {
      fam = 'strike_fist';
      imp = 'kinetic_fist';
    } else if (key.includes('cước') || key.includes('đá') || key.includes('thối')) {
      fam = 'strike_kick';
      imp = 'crescent_kick';
    } else if (key.includes('chưởng') || key.includes('ấn')) {
      fam = 'strike_palm';
      proj = power >= 1.35 ? 'cone_wave' : 'none';
      imp = 'palm_seal';
    } else if (input.reqWeaponArchetype === 'kiem' || key.includes('kiếm') || key.includes('trảm')) {
      fam = 'slash_sword';
      proj = key.includes('hóa long') || key.includes('phi kiếm') || power >= 1.5 ? 'sword_fly' : 'slash_wave';
      imp = 'slash_cross';
    } else if (input.isBasicAttack) {
      fam = 'slash_sword';
      imp = 'slash_cross';
    } else {
      fam = power >= 1.6 ? 'heavy_slam' : 'slash_sword';
      imp = power >= 1.6 ? 'ground_slam' : 'slash_cross';
    }

    const isHeavy = power >= 1.55 || input.shieldBreak || fam === 'heavy_slam' || fam === 'slash_blade';
    return {
      profileId: `${fam}_${el.toLowerCase()}`,
      family: fam,
      element: el,
      tier: input.isBasicAttack ? 'basic' : isHeavy ? 'heavy_physical' : 'basic',
      isPhysical: true,
      isRanged: proj !== 'none',
      isAoe,
      isUltimate: false,
      isCombo: false,
      isSupport: false,
      isPoisonFlavored,
      projectileKind: proj,
      impactKind: imp,
      signature,
      particleDensity: isHeavy ? 'high' : 'medium',
      hitStopMs: isHeavy ? 60 : 30,
      shakeLevel: isHeavy ? 2 : 1,
    };
  }

  // Magic / Elemental / Talisman / Beast Breath
  let magicFam: SkillMotionFamily = 'magic_projectile';
  let magicProj: SkillProjectileKind = 'energy_orb';
  let magicImp: SkillImpactKind = 'elemental_burst';

  if (isAoe || input.skillType === 'aoe') {
    magicFam = 'magic_aoe';
    magicProj = 'aoe_rain';
    magicImp = 'aoe_circle';
  } else if (el === 'Lôi' || el === 'Quang' || key.includes('tia') || key.includes('quang trụ') || key.includes('lôi')) {
    magicFam = 'magic_beam';
    magicProj = 'beam';
    magicImp = 'elemental_burst';
  } else if (el === 'Thổ' || el === 'Mộc' || key.includes('địa') || key.includes('nham') || key.includes('đằng') || key.includes('chấn')) {
    magicFam = 'magic_eruption';
    magicProj = 'eruption';
    magicImp = 'ground_slam';
  } else if (key.includes('hơi thở') || key.includes('phun') || key.includes('lốc') || el === 'Phong' || el === 'Thủy') {
    magicFam = input.isBeastAction ? 'beast_breath' : 'magic_cone';
    magicProj = 'cone_wave';
    magicImp = 'elemental_burst';
  } else if (key.includes('trói') || key.includes('đoạt') || key.includes('tâm') || key.includes('ma') || el === 'Ám' || input.skillType === 'control') {
    magicFam = 'magic_homing';
    magicProj = 'homing_wisps';
    magicImp = 'elemental_burst';
  } else if (key.includes('cầu') || key.includes('ấn') || el === 'Hỏa') {
    magicFam = 'magic_orb';
    magicProj = 'energy_orb';
    magicImp = 'elemental_burst';
  } else if (key.includes('kiếm') || key.includes('tiễn') || el === 'Kim' || el === 'Băng') {
    magicFam = 'magic_projectile';
    magicProj = el === 'Kim' ? 'sword_fly' : 'spear_lance';
    magicImp = 'pierce_burst';
  }

  return {
    profileId: `${magicFam}_${el.toLowerCase()}`,
    family: magicFam,
    element: el,
    tier: 'magic',
    isPhysical: false,
    isRanged: true,
    isAoe,
    isUltimate: false,
    isCombo: false,
    isSupport: false,
    isPoisonFlavored,
    projectileKind: magicProj,
    impactKind: magicImp,
    signature,
    particleDensity: isAoe || power >= 1.5 ? 'high' : 'medium',
    hitStopMs: power >= 1.5 ? 50 : 30,
    shakeLevel: isAoe || power >= 1.5 ? 2 : 1,
  };
}

