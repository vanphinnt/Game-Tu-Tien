import type {
  CaveBuildingDef,
  CaveBuildingId,
  CaveTemplateDef,
  ForgedAffix,
  ForgedEquipTier,
  FormationScope,
  FormationTypeId,
  HeartDemonState,
  ItemQuality,
  RuinDef,
  SeclusionMode,
  SecretRealmDef,
} from '../types/game';
import { WORLD_RUINS_5D, WORLD_SECRET_REALMS_5D } from './worldContentData';
import { STAGE12_NEW_SECRET_REALMS, STAGE12_REALM_META_BY_ID } from './stage12/explorationData';

export const HERB_FERTILIZE_COST = 15;
export const HERB_TREAT_PEST_COST = 8;
export const CAVE_RENT_EVICTION_DAYS = 90;
export const LINH_THU_VIEN_XP_PER_DAY = 4;
export const LINH_THU_VIEN_HEAL_DAYS = 3;
export const MAX_FORGED_EQUIPMENTS = 100;
export const FORGE_FLAW_DURABILITY_MULT = 0.95;
export const FORGE_FLAW_MP_COST_MULT = 1.15;

export const SECLUSION_MODE_CONFIG: Record<
  SeclusionMode,
  {
    label: string;
    expMult: number;
    stabilityPerDay: number;
    comprehensionBonusPerDay: number;
    breakthroughBoostPerDay: number;
    toxinRiskMult: number;
    summary: string;
  }
> = {
  ngan_han: {
    label: 'Ngắn hạn',
    expMult: 1.08,
    stabilityPerDay: 0.25,
    comprehensionBonusPerDay: 0,
    breakthroughBoostPerDay: 0,
    toxinRiskMult: 0.8,
    summary: '+8% tu vi, +0.25 căn cơ/ngày, ít rủi ro.',
  },
  dai_han: {
    label: 'Dài hạn',
    expMult: 1.24,
    stabilityPerDay: -0.08,
    comprehensionBonusPerDay: 0.04,
    breakthroughBoostPerDay: 0,
    toxinRiskMult: 1.25,
    summary: '+24% tu vi, tốc độ cao nhưng dễ tích tâm ma nếu thiếu căn cơ.',
  },
  on_dinh_can_co: {
    label: 'Ổn định căn cơ',
    expMult: 0.72,
    stabilityPerDay: 0.95,
    comprehensionBonusPerDay: 0.02,
    breakthroughBoostPerDay: 0,
    toxinRiskMult: 0.35,
    summary: '+0.95 căn cơ/ngày, giảm rủi ro tẩu hỏa.',
  },
  dot_pha: {
    label: 'Chuẩn bị đột phá',
    expMult: 1.05,
    stabilityPerDay: 0.45,
    comprehensionBonusPerDay: 0.03,
    breakthroughBoostPerDay: 0.18,
    toxinRiskMult: 0.9,
    summary: '+0.18% đột phá/ngày (tối đa +12%), +0.45 căn cơ/ngày.',
  },
  linh_ngo: {
    label: 'Lĩnh ngộ đạo pháp',
    expMult: 0.82,
    stabilityPerDay: 0.35,
    comprehensionBonusPerDay: 0.12,
    breakthroughBoostPerDay: 0,
    toxinRiskMult: 0.45,
    summary: '+0.12 ngộ tính/ngày (cộng thêm Tàng Kinh Các).',
  },
};

export const CAVE_TEMPLATES: CaveTemplateDef[] = [
  {
    id: 'cave_tinh_vien',
    name: 'Thanh Phong Tĩnh Viện',
    locationId: 'pham_nhan_thanh',
    grade: 1,
    minRealm: 0,
    buyCostStones: 180,
    rentCostPerMonth: 28,
    maintenancePerMonth: 12,
    baseQiBonus: 0.25,
    baseSafety: 62,
    baseSpiritVein: 1,
    baseCapacity: 2,
    description: 'Tiểu viện thanh u ở rìa Bình An Thành, đủ để tránh quấy nhiễu và bắt đầu trồng linh thảo.',
  },
  {
    id: 'cave_thanh_tung',
    name: 'Thanh Tùng Động Phủ',
    locationId: 'dong_phu',
    grade: 2,
    minRealm: 0,
    buyCostStones: 480,
    rentCostPerMonth: 65,
    maintenancePerMonth: 28,
    baseQiBonus: 0.55,
    baseSafety: 72,
    baseSpiritVein: 2,
    baseCapacity: 4,
    description: 'Động phủ thiên nhiên ẩn sau thác nước Thanh Tùng, linh mạch ổn định, rất hợp tán tu xây dựng cơ nghiệp.',
  },
  {
    id: 'cave_lam_uyen',
    name: 'Bích Ngọc Dược Uyển Động',
    locationId: 'lam_gia_trang',
    grade: 3,
    minRealm: 1,
    buyCostStones: 1150,
    rentCostPerMonth: 145,
    maintenancePerMonth: 60,
    baseQiBonus: 0.9,
    baseSafety: 78,
    baseSpiritVein: 3,
    baseCapacity: 6,
    description: 'Linh nhãn đất ấm gần Lâm Gia Trang, cực kỳ thuận lợi cho luyện đan và ươm trồng linh dược quý.',
  },
  {
    id: 'cave_tu_van',
    name: 'Tử Vân Tiên Động',
    locationId: 'thanh_van_tong',
    grade: 4,
    minRealm: 2,
    buyCostStones: 2600,
    rentCostPerMonth: 320,
    maintenancePerMonth: 130,
    baseQiBonus: 1.35,
    baseSafety: 86,
    baseSpiritVein: 4,
    baseCapacity: 8,
    description: 'Động phủ thượng phẩm trên linh phong Thanh Vân, mây tím lượn quanh, thích hợp bế quan kết anh.',
  },
  {
    id: 'cave_thai_hu',
    name: 'Thái Hư Linh Đỉnh Phủ',
    locationId: 'di_tich',
    grade: 5,
    minRealm: 3,
    buyCostStones: 5800,
    rentCostPerMonth: 700,
    maintenancePerMonth: 280,
    baseQiBonus: 1.95,
    baseSafety: 75,
    baseSpiritVein: 5,
    baseCapacity: 10,
    description: 'Linh mạch thượng cổ hội tụ nơi Thái Cổ Di Tích, tốc độ tụ linh nghịch thiên nhưng cần đại trận canh giữ.',
  },
];

export const CAVE_TEMPLATE_MAP = Object.fromEntries(CAVE_TEMPLATES.map((t) => [t.id, t]));

export const CAVE_BUILDINGS: CaveBuildingDef[] = [
  {
    id: 'tu_linh_tran',
    name: 'Tụ Linh Trận Nhãn',
    description: 'Dẫn thiên địa linh khí hội tụ vào động phủ, tăng tốc độ tu luyện khi ở động phủ hoặc bế quan.',
    maxLevel: 5,
    baseCostStones: 90,
    baseMaterials: [{ itemId: 'han_ngoc', qty: 1 }, { itemId: 'tinh_thiet', qty: 2 }],
    baseBuildDays: 4,
    minRealm: 0,
    effectPerLevel: '+14% tốc độ tu luyện / cấp',
  },
  {
    id: 'tinh_that',
    name: 'Bế Quan Tĩnh Thất',
    description: 'Không gian tĩnh tâm cách âm tuyệt đối, tăng tỷ lệ ổn định tâm ma và ngộ đạo khi bế quan.',
    maxLevel: 5,
    baseCostStones: 80,
    baseMaterials: [{ itemId: 'thanh_tam_thao', qty: 2 }, { itemId: 'tinh_thiet', qty: 1 }],
    baseBuildDays: 3,
    minRealm: 0,
    effectPerLevel: '+4% đột phá, +6% ổn định căn cơ / cấp',
  },
  {
    id: 'dan_phong',
    name: 'Linh Hỏa Đan Phòng',
    description: 'Phòng luyện đan dẫn địa mạch chân hỏa, nâng cao tỷ lệ thành đan và phẩm chất đan dược.',
    maxLevel: 5,
    baseCostStones: 110,
    baseMaterials: [{ itemId: 'tinh_thiet', qty: 2 }, { itemId: 'xich_linh_chi', qty: 1 }],
    baseBuildDays: 4,
    minRealm: 0,
    effectPerLevel: '+5% thành đan, +6% phẩm chất / cấp',
  },
  {
    id: 'khi_phong',
    name: 'Thiên Công Khí Phòng',
    description: 'Lò rèn linh khí chuyên dụng, tăng phẩm chất pháp bảo rèn đúc và giảm tỷ lệ phế phẩm.',
    maxLevel: 5,
    baseCostStones: 115,
    baseMaterials: [{ itemId: 'tinh_thiet', qty: 3 }, { itemId: 'han_ngoc', qty: 1 }],
    baseBuildDays: 4,
    minRealm: 0,
    effectPerLevel: '+5% rèn khí, tăng xác suất từ tố / cấp',
  },
  {
    id: 'duoc_vien',
    name: 'Bách Thảo Dược Viên',
    description: 'Mở rộng ô trồng linh thảo, rút ngắn ngày sinh trưởng và tăng tỷ lệ đột biến dược tính.',
    maxLevel: 5,
    baseCostStones: 75,
    baseMaterials: [{ itemId: 'linh_cuc_thao', qty: 3 }, { itemId: 'thanh_tam_thao', qty: 1 }],
    baseBuildDays: 3,
    minRealm: 0,
    effectPerLevel: 'Mở thêm ô đất (+1 ô mỗi cấp, tối đa 6 ô) & +6% tốc độ mọc',
  },
  {
    id: 'linh_thu_vien',
    name: 'Ngự Thú Linh Viên',
    description: 'Chăm dưỡng linh thú trong động phủ, giúp linh thú tự hồi thương và nhận kinh nghiệm mỗi ngày.',
    maxLevel: 5,
    baseCostStones: 95,
    baseMaterials: [{ itemId: 'yeu_dan_1', qty: 1 }, { itemId: 'linh_cuc_thao', qty: 2 }],
    baseBuildDays: 4,
    minRealm: 0,
    effectPerLevel: '+4 EXP linh thú/ngày & giữ trung thành / cấp',
  },
  {
    id: 'tang_kinh_cac',
    name: 'Tàng Kinh Các',
    description: 'Lưu giữ điển tịch và ngọc giản cảm ngộ, gia tăng tốc độ lĩnh ngộ đạo pháp và ngộ tính.',
    maxLevel: 5,
    baseCostStones: 130,
    baseMaterials: [{ itemId: 'phu_chi', qty: 4 }, { itemId: 'han_ngoc', qty: 1 }],
    baseBuildDays: 5,
    minRealm: 1,
    effectPerLevel: '+8% tốc độ lĩnh ngộ bế quan & +1 Ngộ tính thực chiến / cấp',
  },
  {
    id: 'ho_phu_dai_tran',
    name: 'Hộ Phủ Đại Trận',
    description: 'Trận pháp bảo vệ động phủ trước yêu thú và ma tu tập kích trong lúc bế quan dài ngày.',
    maxLevel: 5,
    baseCostStones: 125,
    baseMaterials: [{ itemId: 'tran_ky_co_ban', qty: 2 }, { itemId: 'han_ngoc', qty: 1 }],
    baseBuildDays: 4,
    minRealm: 0,
    effectPerLevel: '+8 An toàn động phủ & đẩy lùi tập kích / cấp',
  },
  {
    id: 'linh_tuyen',
    name: 'Thanh Ngọc Linh Tuyền',
    description: 'Suối linh thủy tinh thuần giúp tẩy sạch đan độc và hồi phục khí huyết khi ở động phủ.',
    maxLevel: 5,
    baseCostStones: 140,
    baseMaterials: [{ itemId: 'han_ngoc', qty: 2 }, { itemId: 'thanh_tam_thao', qty: 2 }],
    baseBuildDays: 5,
    minRealm: 1,
    effectPerLevel: '-1.2 đan độc/ngày & +4% hồi phục HP/MP / cấp',
  },
  {
    id: 'kho_tang',
    name: 'Tụ Bảo Khố Tàng',
    description: 'Kho chứa linh thạch và bảo vật có cấm chế bảo vệ, giảm tổn thất khi gặp biến cố và tăng sản lượng.',
    maxLevel: 5,
    baseCostStones: 100,
    baseMaterials: [{ itemId: 'tinh_thiet', qty: 3 }, { itemId: 'phu_chi', qty: 2 }],
    baseBuildDays: 3,
    minRealm: 0,
    effectPerLevel: '+6% linh thu nhập động phủ & giữ an toàn tài nguyên / cấp',
  },
];

export const CAVE_BUILDING_MAP: Record<CaveBuildingId, CaveBuildingDef> = Object.fromEntries(
  CAVE_BUILDINGS.map((b) => [b.id, b])
) as Record<CaveBuildingId, CaveBuildingDef>;

export interface HerbSeedDef {
  seedItemId: string;
  herbItemId: string;
  mutationItemId?: string;
  mutationChance: number; // base chance (0..1)
  requiredDays: number;
  minGardenLevel: number;
  minQty: number;
  maxQty: number;
  qiLoad: number;
}

export const HERB_SEEDS: HerbSeedDef[] = [
  {
    seedItemId: 'hat_linh_cuc',
    herbItemId: 'linh_cuc_thao',
    mutationItemId: 'thanh_tam_thao',
    mutationChance: 0.08,
    requiredDays: 4,
    minGardenLevel: 1,
    minQty: 2,
    maxQty: 4,
    qiLoad: 1,
  },
  {
    seedItemId: 'hat_thanh_tam',
    herbItemId: 'thanh_tam_thao',
    mutationItemId: 'xich_linh_chi',
    mutationChance: 0.1,
    requiredDays: 6,
    minGardenLevel: 1,
    minQty: 2,
    maxQty: 3,
    qiLoad: 1,
  },
  {
    seedItemId: 'hat_xich_linh',
    herbItemId: 'xich_linh_chi',
    mutationItemId: 'bien_di_linh_hoa',
    mutationChance: 0.12,
    requiredDays: 10,
    minGardenLevel: 2,
    minQty: 1,
    maxQty: 3,
    qiLoad: 2,
  },
  {
    seedItemId: 'hat_huyen_sam',
    herbItemId: 'thien_nien_sam',
    mutationItemId: 'bien_di_linh_hoa',
    mutationChance: 0.16,
    requiredDays: 16,
    minGardenLevel: 3,
    minQty: 1,
    maxQty: 2,
    qiLoad: 3,
  },
  {
    seedItemId: 'hat_linh_thao_bien_di',
    herbItemId: 'xich_linh_chi',
    mutationItemId: 'bien_di_linh_hoa',
    mutationChance: 0.45,
    requiredDays: 14,
    minGardenLevel: 3,
    minQty: 1,
    maxQty: 2,
    qiLoad: 3,
  },
];

export const HERB_SEED_MAP = Object.fromEntries(HERB_SEEDS.map((s) => [s.seedItemId, s]));

export interface FurnaceDef {
  itemId: string;
  tier: number;
  name: string;
  successBonus: number;
  qualityBonus: number;
  toxinReducePct: number;
}

export const FURNACES: FurnaceDef[] = [
  { itemId: 'lo_tho_nhat_pham', tier: 1, name: 'Thổ Hỏa Đan Lô', successBonus: 6, qualityBonus: 5, toxinReducePct: 5 },
  { itemId: 'lo_thanh_dong', tier: 2, name: 'Thanh Đồng Linh Đỉnh', successBonus: 12, qualityBonus: 12, toxinReducePct: 12 },
  { itemId: 'lo_xich_viem', tier: 3, name: 'Xích Viêm Địa Hỏa Đỉnh', successBonus: 18, qualityBonus: 20, toxinReducePct: 20 },
  { itemId: 'lo_bat_quai_thien_dinh', tier: 4, name: 'Bát Quái Thiên Hỏa Đỉnh', successBonus: 26, qualityBonus: 32, toxinReducePct: 32 },
];

export const FURNACE_MAP = Object.fromEntries(FURNACES.map((f) => [f.itemId, f]));

export const ITEM_QUALITY_ORDER: ItemQuality[] = ['ha_pham', 'trung_pham', 'thuong_pham', 'cuc_pham', 'hoan_my'];

export const ITEM_QUALITY_META: Record<
  ItemQuality,
  { label: string; potencyMult: number; toxinMult: number; priceMult: number; statMult: number; color: string }
> = {
  ha_pham: { label: 'Hạ phẩm', potencyMult: 0.88, toxinMult: 1.3, priceMult: 0.85, statMult: 0.9, color: '#9d8e76' },
  trung_pham: { label: 'Trung phẩm', potencyMult: 1.0, toxinMult: 1.0, priceMult: 1.0, statMult: 1.0, color: '#c8ba9f' },
  thuong_pham: { label: 'Thượng phẩm', potencyMult: 1.22, toxinMult: 0.65, priceMult: 1.35, statMult: 1.18, color: '#4fd1b0' },
  cuc_pham: { label: 'Cực phẩm', potencyMult: 1.48, toxinMult: 0, priceMult: 1.8, statMult: 1.32, color: '#6ea8dc' },
  hoan_my: { label: 'Hoàn mỹ', potencyMult: 1.75, toxinMult: 0, priceMult: 2.4, statMult: 1.48, color: '#f2d99b' },
};

export const FORGING_TIER_META: Record<ForgedEquipTier, { label: string; statMult: number; affixCount: number }> = {
  pham_khi: { label: 'Phàm khí', statMult: 1.0, affixCount: 1 },
  linh_khi: { label: 'Linh khí', statMult: 1.22, affixCount: 1 },
  phap_bao: { label: 'Pháp bảo', statMult: 1.48, affixCount: 2 },
  co_bao: { label: 'Cổ bảo', statMult: 1.82, affixCount: 3 },
};

export const FORGED_AFFIXES: ForgedAffix[] = [
  { id: 'affix_ho_kiep', name: 'Ngự Lôi Văn', description: 'Giảm 8% sát thương Thiên Kiếp.', tribulationResistPct: 8 },
  { id: 'affix_sat_phat', name: 'Phá Quân Duệ', description: 'Tăng 6% bạo kích trong chiến đấu.', critPct: 6 },
  { id: 'affix_tu_linh', name: 'Dẫn Linh Mạch', description: 'Tăng 8% hiệu suất tu luyện.', qiBonusPct: 8 },
  { id: 'affix_xuyen_giap', name: 'Liệt Giáp Trận', description: 'Xuyên thấu 8% phòng ngự địch.', armorPenPct: 8 },
  { id: 'affix_thai_co', name: 'Thái Cổ Linh Ấn', description: 'Giảm 12% sát thương Thiên Kiếp & +5% tu luyện.', tribulationResistPct: 12, qiBonusPct: 5 },
];

export const FORGE_FLAWS: string[] = [
  'Khí mạch hơi tắc (-5% độ bền tối đa)',
  'Linh văn lệch nhẹ (tiêu hao linh khí cao hơn khi kích hoạt)',
];

export interface FormationTypeDef {
  id: FormationTypeId;
  name: string;
  defaultScope: FormationScope;
  allowedScopes: FormationScope[];
  minRealm: number;
  grade: number;
  durationDays: number;
  maintenanceStones: number;
  requiredItems: { itemId: string; qty: number }[];
  qiBonus: number;
  breakthroughBonus: number;
  combatAtkPct: number;
  combatDefPct: number;
  tribulationResistPct: number;
  stealthPct: number;
  travelSpeedPct: number;
  caveSafetyBonus: number;
  description: string;
}

export const FORMATION_DEFS: FormationTypeDef[] = [
  {
    id: 'tu_linh',
    name: 'Ngũ Hành Tụ Linh Trận',
    defaultScope: 'dong_phu',
    allowedScopes: ['dong_phu', 'ho_than'],
    minRealm: 0,
    grade: 1,
    durationDays: 120,
    maintenanceStones: 18,
    requiredItems: [{ itemId: 'tu_linh_tran', qty: 1 }, { itemId: 'tran_ky_co_ban', qty: 1 }],
    qiBonus: 0.45,
    breakthroughBonus: 4,
    combatAtkPct: 0,
    combatDefPct: 0,
    tribulationResistPct: 0,
    stealthPct: 0,
    travelSpeedPct: 0,
    caveSafetyBonus: 4,
    description: 'Tụ tập linh khí thiên địa, tăng +45% tốc độ tu luyện và +4% đột phá.',
  },
  {
    id: 'phong_ngu',
    name: 'Huyền Quy Bất Động Trận',
    defaultScope: 'ho_than',
    allowedScopes: ['dong_phu', 'ho_than'],
    minRealm: 0,
    grade: 2,
    durationDays: 90,
    maintenanceStones: 24,
    requiredItems: [{ itemId: 'tran_ky_co_ban', qty: 2 }, { itemId: 'han_ngoc', qty: 1 }],
    qiBonus: 0.05,
    breakthroughBonus: 5,
    combatAtkPct: 0,
    combatDefPct: 18,
    tribulationResistPct: 12,
    stealthPct: 0,
    travelSpeedPct: 0,
    caveSafetyBonus: 14,
    description: 'Tăng +18% phòng ngự thực chiến, giảm 12% sát thương thiên kiếp và tăng an toàn động phủ.',
  },
  {
    id: 'sat_phat',
    name: 'Thiên Canh Kiếm Sát Trận',
    defaultScope: 'ho_than',
    allowedScopes: ['ho_than', 'dong_phu'],
    minRealm: 1,
    grade: 2,
    durationDays: 75,
    maintenanceStones: 30,
    requiredItems: [{ itemId: 'tran_ky_co_ban', qty: 2 }, { itemId: 'tinh_thiet', qty: 3 }],
    qiBonus: 0,
    breakthroughBonus: 0,
    combatAtkPct: 20,
    combatDefPct: 5,
    tribulationResistPct: 0,
    stealthPct: 0,
    travelSpeedPct: 0,
    caveSafetyBonus: 12,
    description: 'Sát trận hung hãn tăng +20% công kích thực chiến và trấn áp tập kích.',
  },
  {
    id: 'me_tung',
    name: 'Vân Vụ Mê Tung Trận',
    defaultScope: 'dong_phu',
    allowedScopes: ['dong_phu', 'ho_than'],
    minRealm: 0,
    grade: 1,
    durationDays: 100,
    maintenanceStones: 16,
    requiredItems: [{ itemId: 'tran_ky_co_ban', qty: 1 }, { itemId: 'phu_chi', qty: 3 }],
    qiBonus: 0,
    breakthroughBonus: 0,
    combatAtkPct: 0,
    combatDefPct: 10,
    tribulationResistPct: 0,
    stealthPct: 22,
    travelSpeedPct: 0,
    caveSafetyBonus: 18,
    description: 'Che lấp phương vị và làm rối loạn địch nhân: +22% thoát hiểm, +18 an toàn động phủ.',
  },
  {
    id: 'khon_tran',
    name: 'Kim Tỏa Khốn Linh Trận',
    defaultScope: 'ho_than',
    allowedScopes: ['ho_than'],
    minRealm: 1,
    grade: 2,
    durationDays: 80,
    maintenanceStones: 28,
    requiredItems: [{ itemId: 'tran_ky_co_ban', qty: 2 }, { itemId: 'yeu_dan_1', qty: 1 }],
    qiBonus: 0,
    breakthroughBonus: 0,
    combatAtkPct: 12,
    combatDefPct: 12,
    tribulationResistPct: 0,
    stealthPct: 10,
    travelSpeedPct: 0,
    caveSafetyBonus: 8,
    description: 'Khốn địch đoạt tiên cơ: +12% công & thủ, tăng khả năng áp chế yêu thú.',
  },
  {
    id: 'an_nac',
    name: 'Liễm Tức Ẩn Nặc Trận',
    defaultScope: 'ho_than',
    allowedScopes: ['ho_than', 'dong_phu'],
    minRealm: 1,
    grade: 2,
    durationDays: 110,
    maintenanceStones: 20,
    requiredItems: [{ itemId: 'tran_ky_co_ban', qty: 1 }, { itemId: 'thanh_tam_thao', qty: 2 }],
    qiBonus: 0.1,
    breakthroughBonus: 3,
    combatAtkPct: 0,
    combatDefPct: 6,
    tribulationResistPct: 6,
    stealthPct: 30,
    travelSpeedPct: 0,
    caveSafetyBonus: 16,
    description: 'Ẩn giấu khí tức trước cường địch và cảm ứng bí cảnh: +30% ẩn nặc & né cạm bẫy.',
  },
  {
    id: 'ho_son',
    name: 'Cửu Cung Hộ Sơn Đại Trận',
    defaultScope: 'dong_phu',
    allowedScopes: ['dong_phu', 'ho_than'],
    minRealm: 2,
    grade: 4,
    durationDays: 150,
    maintenanceStones: 65,
    requiredItems: [{ itemId: 'ho_kiep_tran', qty: 1 }, { itemId: 'tran_ky_co_ban', qty: 2 }],
    qiBonus: 0.65,
    breakthroughBonus: 15,
    combatAtkPct: 10,
    combatDefPct: 22,
    tribulationResistPct: 22,
    stealthPct: 10,
    travelSpeedPct: 0,
    caveSafetyBonus: 28,
    description: 'Trấn sơn đại trận cấp cao: +65% tụ linh, +15% đột phá và giảm 22% sát thương thiên kiếp.',
  },
  {
    id: 'truyen_tong',
    name: 'Tiểu Na Di Truyền Tống Trận',
    defaultScope: 'ho_than',
    allowedScopes: ['ho_than', 'dong_phu'],
    minRealm: 2,
    grade: 3,
    durationDays: 90,
    maintenanceStones: 45,
    requiredItems: [{ itemId: 'han_ngoc', qty: 2 }, { itemId: 'loi_kim', qty: 1 }],
    qiBonus: 0,
    breakthroughBonus: 0,
    combatAtkPct: 0,
    combatDefPct: 0,
    tribulationResistPct: 0,
    stealthPct: 15,
    travelSpeedPct: 35,
    caveSafetyBonus: 5,
    description: 'Rút ngắn 35% số ngày di chuyển giữa các vùng và tăng cơ hội rút lui an toàn khỏi bí cảnh.',
  },
];

export const FORMATION_DEF_MAP: Record<FormationTypeId, FormationTypeDef> = Object.fromEntries(
  FORMATION_DEFS.map((f) => [f.id, f])
) as Record<FormationTypeId, FormationTypeDef>;

export const SECRET_REALMS: SecretRealmDef[] = [
  {
    id: 'sr_thanh_moc',
    name: 'Thanh Mộc Linh Cốc',
    locationId: 'u_minh_lam',
    minRealm: 0,
    dangerTier: 1,
    maxFloors: 3,
    entryFeeStones: 35,
    openDurationDays: 45,
    cooldownDays: 60,
    description: 'Thung lũng cổ tích tụ linh khí mộc hệ, thích hợp tu sĩ Luyện Khí – Trúc Cơ tìm hạt giống và thảo dược.',
    bossEnemyId: 'thiet_giap_hung',
    enemyPool: ['hoa_xa', 'huyet_lang'],
    rareRewards: [
      { id: 'opp_moc_linh_tuyen', itemId: 'hat_xich_linh', qty: 2, label: 'Linh Tuyền Cổ Mộc' },
      { id: 'opp_thanh_moc_dan', itemId: 'truc_co_dan', qty: 1, label: 'Di Bảo Đan Sư Tiền Nhân' },
      { id: 'opp_sr_bt_tuc_mach', itemId: 'bt_tuc_mach_thao', qty: 1, label: 'Tức Mạch Thảo Hoang Dã' },
      { id: 'opp_sr_bt_ngu_hanh', itemId: 'bt_ngu_hanh_lo', qty: 1, label: 'Giọt Ngũ Hành Linh Lộ' },
    ],
  },
  {
    id: 'sr_huyen_am',
    name: 'Huyền Âm Bí Cảnh',
    locationId: 'bi_canh',
    minRealm: 1,
    dangerTier: 3,
    maxFloors: 4,
    entryFeeStones: 120,
    openDurationDays: 90,
    cooldownDays: 120,
    description: 'Không gian cổ xưa mở theo chu kỳ, ẩn chứa tàn hồn, ma thi và kỳ bảo Trúc Cơ – Kim Đan.',
    bossEnemyId: 'huyen_am_lao_quai',
    enemyPool: ['huyet_lang', 'co_thi_tu'],
    rareRewards: [
      { id: 'opp_am_han_ngoc', itemId: 'han_ngoc', qty: 3, label: 'Mạch Băng Phách Hàn Ngọc' },
      { id: 'opp_huyen_am_lenh', itemId: 'lenh_bai_co_tong', qty: 1, label: 'Tàn Lệnh Cổ Tông' },
      { id: 'opp_sr_bt_ngung_dan', itemId: 'bt_ngung_dan_chi', qty: 1, label: 'Huyết Chi Hầm Đá' },
      { id: 'opp_sr_bt_lan_giap', itemId: 'bt_lan_giap_hon', qty: 1, label: 'Tàn Hồn Yêu Vương' },
    ],
  },
  {
    id: 'sr_liet_hoa_dia_cung',
    name: 'Liệt Hỏa Địa Cung',
    locationId: 'di_tich',
    minRealm: 2,
    dangerTier: 4,
    maxFloors: 4,
    entryFeeStones: 260,
    openDurationDays: 60,
    cooldownDays: 140,
    description: 'Địa cung dung nham dưới lòng Thái Cổ Di Tích, bảo lưu đan đỉnh cổ và hỏa tinh khoáng.',
    bossEnemyId: 'xich_diem_yeu_vuong',
    enemyPool: ['co_thi_tu', 'thach_khoi_loi'],
    rareRewards: [
      { id: 'opp_dia_hoa_dinh', itemId: 'lo_xich_viem', qty: 1, label: 'Xích Viêm Cổ Đỉnh' },
      { id: 'opp_hu_ngoc_gian', itemId: 'ngoc_gian_thai_co', qty: 1, label: 'Ngọc Giản Dung Nham' },
    ],
  },
  {
    id: 'sr_van_kiem_vien',
    name: 'Thái Cổ Kiếm Vực',
    locationId: 'cam_dia',
    minRealm: 3,
    dangerTier: 6,
    maxFloors: 5,
    entryFeeStones: 600,
    openDurationDays: 50,
    cooldownDays: 180,
    description: 'Vực thẳm kiếm ý gần Vạn Kiếp Cấm Địa. Kẻ vượt ải cuối có cơ hội đoạt cổ bảo và tiên kinh.',
    bossEnemyId: 'van_kiep_ma_ton',
    enemyPool: ['thach_khoi_loi', 'xich_diem_yeu_vuong'],
    rareRewards: [
      { id: 'opp_thien_dinh', itemId: 'lo_bat_quai_thien_dinh', qty: 1, label: 'Bát Quái Thần Đỉnh Tàn Tích' },
      { id: 'opp_cuu_chuyen', itemId: 'cuu_chuyen_dan', qty: 1, label: 'Hộp Ngọc Cửu Chuyển' },
    ],
  },
  ...WORLD_SECRET_REALMS_5D,
  ...STAGE12_NEW_SECRET_REALMS,
].map((realm) => ({
  ...realm,
  ...(STAGE12_REALM_META_BY_ID[realm.id] ?? {}),
}));

export const SECRET_REALM_MAP = Object.fromEntries(SECRET_REALMS.map((r) => [r.id, r]));

export const ANCIENT_RUINS: RuinDef[] = [
  {
    id: 'ruin_co_tong',
    name: 'Phế Tích Thanh Dương Cổ Tông',
    archetype: 'co_tong',
    locationId: 'thanh_van_tong',
    minRealm: 0,
    dangerTier: 1,
    description: 'Tàng thư các sụp đổ của một kiếm tông trước thời Thanh Vân.',
    puzzle: {
      id: 'puz_co_tong',
      prompt: 'Cửa đá khắc kiếm trận bảy sao, cần thần thức hoặc Lệnh Bài Cổ Tông để khai mở.',
      statCheck: 'spiritSense',
      reqStat: 24,
      altItemId: 'lenh_bai_co_tong',
      solveDesc: 'Đạo văn kiếm trận tự động tách mở nhường lối vào nội điện.',
      failDamagePct: 12,
    },
    guardianEnemyId: 'ngoai_mon_khieu_chien',
    inheritanceId: 'inh_co_tong',
    inheritanceTitle: 'Kiếm Ý Khai Môn Cổ Tông',
    inheritanceMinRealm: 0,
    inheritanceMinSense: 20,
    rewards: {
      exp: 240,
      spiritStones: 180,
      items: [{ itemId: 'sach_thanh_van_kiem', qty: 1 }, { itemId: 'lenh_bai_co_tong', qty: 1 }],
      unlockClueId: 'clue_thai_co_chien_truong',
      statBonus: { atk: 6, spiritSense: 5 },
    },
  },
  {
    id: 'ruin_dan_khi',
    name: 'Đan Đỉnh Cốc Di Chỉ',
    archetype: 'dan_khi',
    locationId: 'lam_gia_trang',
    minRealm: 1,
    dangerTier: 2,
    description: 'Lò luyện đan dưới lòng đất của một vị Đan Tôn thất lạc từ năm trăm năm trước.',
    puzzle: {
      id: 'puz_dan_khi',
      prompt: 'Hương lô đá đặt theo bát quái Ngũ Hành, cần ngộ tính để điều phối hỏa hầu.',
      statCheck: 'comprehension',
      reqStat: 20,
      solveDesc: 'Linh hỏa xanh bùng lên ôn hòa, mở ra hầm cất giữ đan phương.',
      failDamagePct: 15,
    },
    guardianEnemyId: 'thiet_giap_hung',
    inheritanceId: 'inh_dan_khi',
    inheritanceTitle: 'Bách Thảo Đan Tôn Tâm Đắc',
    inheritanceMinRealm: 1,
    inheritanceMinSense: 32,
    rewards: {
      exp: 420,
      spiritStones: 260,
      items: [{ itemId: 'lo_thanh_dong', qty: 1 }, { itemId: 'hat_linh_thao_bien_di', qty: 1 }],
      unlockClueId: 'clue_tien_co_luyen_dan',
      statBonus: { comprehension: 4, maxMp: 60 },
    },
  },
  {
    id: 'ruin_tran_phap',
    name: 'Bát Quái Cổ Trận Đài',
    archetype: 'tran_phap',
    locationId: 'dong_phu',
    minRealm: 1,
    dangerTier: 2,
    description: 'Trận đài bị bỏ hoang phía sau dãy núi Thanh Tùng, vẫn lưu giữ biến hóa thiên địa.',
    puzzle: {
      id: 'puz_tran_phap',
      prompt: 'Tám cột trận văn bị đảo lộn phương vị, cần thần thức sắc bén để quy vị.',
      statCheck: 'spiritSense',
      reqStat: 38,
      solveDesc: 'Trận quang dịu xuống, lộ ra trận bàn cổ và tâm đắc bố trận.',
      failDamagePct: 18,
    },
    guardianEnemyId: 'huyet_lang',
    inheritanceId: 'inh_tran_phap',
    inheritanceTitle: 'Chân Truyền Cổ Trận Đạo',
    inheritanceMinRealm: 1,
    inheritanceMinSense: 36,
    rewards: {
      exp: 480,
      spiritStones: 300,
      items: [{ itemId: 'tu_linh_tran', qty: 1 }, { itemId: 'tran_ky_co_ban', qty: 3 }],
      unlockClueId: 'clue_ho_son_bi_quyet',
      statBonus: { def: 8, spiritSense: 8 },
    },
  },
  {
    id: 'ruin_yeu_toc',
    name: 'Thánh Điện Yêu Tộc Hoang Cổ',
    archetype: 'yeu_toc',
    locationId: 'u_minh_lam',
    minRealm: 2,
    dangerTier: 3,
    description: 'Điện thờ đá đen ẩn sâu trong U Minh Yêu Lâm, thấm đẫm huyết khí thượng cổ.',
    puzzle: {
      id: 'puz_yeu_toc',
      prompt: 'Huyết ấn yêu tộc khảo nghiệm căn cốt người bước vào.',
      statCheck: 'rootBone',
      reqStat: 30,
      solveDesc: 'Thánh trụ đá phát ra tiếng ngân trầm, mở thông đạo tới yêu cốt đàn.',
      failDamagePct: 20,
    },
    guardianEnemyId: 'co_thi_tu',
    inheritanceId: 'inh_yeu_toc',
    inheritanceTitle: 'Yêu Hoàng Bất Khuất Chiến Ý',
    inheritanceMinRealm: 2,
    inheritanceMinSense: 55,
    rewards: {
      exp: 880,
      spiritStones: 520,
      items: [{ itemId: 'yeu_dan_3', qty: 1 }, { itemId: 'trung_huyen_quy', qty: 1 }],
      statBonus: { maxHp: 220, atk: 18 },
    },
  },
  {
    id: 'ruin_chien_truong',
    name: 'Thái Cổ Chiến Trường Vô Danh',
    archetype: 'chien_truong',
    locationId: 'di_tich',
    minRealm: 2,
    dangerTier: 4,
    description: 'Nơi hàng trăm tu sĩ Kim Đan và Nguyên Anh ngã xuống trong đại chiến viễn cổ.',
    clueRequired: 'clue_thai_co_chien_truong',
    puzzle: {
      id: 'puz_chien_truong',
      prompt: 'Sát khí tàn dư hóa thành huyễn trận, cần khí vận hoặc mảnh ngọc giản thái cổ để hóa giải.',
      statCheck: 'luck',
      reqStat: 26,
      altItemId: 'ngoc_gian_thai_co',
      solveDesc: 'Lớp sương máu tan ra, hiển lộ tế đàn kiếm cốt.',
      failDamagePct: 22,
    },
    guardianEnemyId: 'thach_khoi_loi',
    inheritanceId: 'inh_chien_truong',
    inheritanceTitle: 'Thái Cổ Hỗn Độn Tàn Quyển',
    inheritanceMinRealm: 2,
    inheritanceMinSense: 75,
    rewards: {
      exp: 1400,
      spiritStones: 850,
      items: [{ itemId: 'sach_hon_don_quyet', qty: 1 }, { itemId: 'loi_kim', qty: 2 }],
      teachTechniqueId: 'thai_co_hon_don_quyet',
      statBonus: { atk: 24, def: 24 },
    },
  },
  {
    id: 'ruin_dai_nang',
    name: 'Linh Đài Đại Năng Ẩn Thế',
    archetype: 'dai_nang',
    locationId: 'bi_canh',
    minRealm: 2,
    dangerTier: 4,
    description: 'Động phủ tọa hóa của một vị Nguyên Anh đại năng, lưu lại truyền thừa chính thống.',
    puzzle: {
      id: 'puz_dai_nang',
      prompt: 'Bia ngọc đặt ra câu hỏi về bản tâm đạo lộ, cần ngộ tính cao thâm để đối đáp.',
      statCheck: 'comprehension',
      reqStat: 32,
      solveDesc: 'Bia ngọc phát ánh sáng nhu hòa, công nhận tư chất của ngươi.',
      failDamagePct: 20,
    },
    guardianEnemyId: 'huyen_am_lao_quai',
    inheritanceId: 'inh_dai_nang',
    inheritanceTitle: 'Nguyên Anh Tâm Ấn Truyền Thừa',
    inheritanceMinRealm: 2,
    inheritanceMinSense: 85,
    inheritanceMinKarma: -20,
    rewards: {
      exp: 1650,
      spiritStones: 950,
      items: [{ itemId: 'ket_dan_dan', qty: 1 }, { itemId: 'ho_kiep_tran', qty: 1 }],
      unlockClueId: 'clue_van_kiem_tien_gioi',
      statBonus: { spiritSense: 24, maxMp: 160 },
    },
  },
  {
    id: 'ruin_tien_gioi',
    name: 'Tiên Giới Toái Phiến — Vạn Kiếm Đàn',
    archetype: 'tien_gioi',
    locationId: 'cam_dia',
    minRealm: 3,
    dangerTier: 6,
    description: 'Mảnh vỡ rơi xuống từ thượng giới giữa Vạn Kiếp Cấm Địa, chứa kiếm đạo chí cao.',
    clueRequired: 'clue_van_kiem_tien_gioi',
    puzzle: {
      id: 'puz_tien_gioi',
      prompt: 'Cấm chế tiên văn gào thét, chỉ người có thần thức cực mạnh mới chịu nổi uy áp.',
      statCheck: 'spiritSense',
      reqStat: 160,
      altItemId: 'ngoc_gian_thai_co',
      solveDesc: 'Tiên quang hạ xuống, mở đường lên đỉnh Vạn Kiếm Đàn.',
      failDamagePct: 26,
    },
    guardianEnemyId: 'van_kiep_ma_ton',
    inheritanceId: 'inh_tien_gioi',
    inheritanceTitle: 'Vạn Kiếm Quy Nhất Chân Truyền',
    inheritanceMinRealm: 3,
    inheritanceMinSense: 180,
    rewards: {
      exp: 4200,
      spiritStones: 2400,
      items: [{ itemId: 'sach_van_kiem', qty: 1 }, { itemId: 'hon_don_chau', qty: 1 }],
      teachTechniqueId: 'van_kiem_quy_nhat_quyet',
      statBonus: { atk: 65, spiritSense: 45, comprehension: 8 },
    },
  },
  ...WORLD_RUINS_5D,
];

export const ANCIENT_RUIN_MAP = Object.fromEntries(ANCIENT_RUINS.map((r) => [r.id, r]));

export function buildHeartDemonScenario(source: HeartDemonState['source'], severity: number): HeartDemonState {
  if (source === 'dan_doc') {
    return {
      id: 'hd_dan_doc',
      title: 'Đan Độc Công Tâm',
      source,
      severity,
      description: 'Tạp chất đan dược tích tụ lâu ngày bộc phát trong kinh mạch, kéo theo ảo ảnh tham vọng và sợ hãi.',
      choices: [
        { id: 'sense', label: 'Vận thần thức phong tỏa độc mạch', hint: 'Kiểm tra Thần thức. Thành công hóa giải độc khí.', mode: 'spiritSense' },
        { id: 'mind', label: 'Tọa thiền thủ tâm thanh tĩnh', hint: 'Kiểm tra Đạo tâm. Ổn định lại căn cơ.', mode: 'mindset' },
        { id: 'embrace', label: 'Cưỡng ép luyện hóa tạp khí', hint: 'Nguy hiểm cao: hoặc tăng tu vi, hoặc bị tẩu hỏa.', mode: 'embrace' },
      ],
    };
  }
  if (source === 'nghiep_luc') {
    return {
      id: 'hd_nghiep_luc',
      title: 'Nghiệp Chướng Tâm Ma',
      source,
      severity,
      description: 'Sát nghiệp và oán niệm nhân quả hóa thành tâm ma gầm thét trong thức hải trước lúc chuyển cảnh.',
      choices: [
        { id: 'karma', label: 'Chính tâm đối diện nhân quả', hint: 'Dựa vào Nhân quả thiện lương & Đạo tâm để độ hóa.', mode: 'karma' },
        { id: 'sense', label: 'Dùng thần thức trảm diệt huyễn tượng', hint: 'Kiểm tra Thần thức để cưỡng phá tâm ma.', mode: 'spiritSense' },
        { id: 'embrace', label: 'Lấy ma nhập đạo, phóng túng sát ý', hint: 'Giảm Nhân quả, tăng mạnh công kích nhưng hao tổn căn cơ.', mode: 'embrace' },
      ],
    };
  }
  if (source === 'be_quan') {
    return {
      id: 'hd_be_quan',
      title: 'Tâm Ma Giữa Kỳ Bế Quan',
      source,
      severity,
      description: 'Bế quan dài ngày khiến linh khí lưu chuyển quá nhanh, dục vọng chấp niệm bỗng trỗi dậy trong thức hải.',
      choices: [
        { id: 'mind', label: 'Quy tâm nhất niệm, buông bỏ chấp niệm', hint: 'Dựa vào Đạo tâm. Thành công tăng Căn cơ & Đạo tâm.', mode: 'mindset' },
        { id: 'sense', label: 'Ngưng tụ thần thức trấn áp thức hải', hint: 'Dựa vào Thần thức để giữ mạch tu luyện.', mode: 'spiritSense' },
        { id: 'embrace', label: 'Thuận theo dòng khí cuồng bạo', hint: 'Rủi ro tẩu hỏa hoặc ngộ đạo đột xuất.', mode: 'embrace' },
      ],
    };
  }
  return {
    id: 'hd_dot_pha',
    title: 'Đột Phá Tâm Ma Kiếp',
    source: 'dot_pha',
    severity,
    description: 'Ngay khoảnh khắc trùng kích bình cảnh, thiên địa uy áp khơi dậy nỗi sợ sâu kín nhất trong đạo tâm ngươi.',
    choices: [
      { id: 'mind', label: 'Kiên định đạo tâm nghịch thiên tiến bước', hint: 'Kiểm tra Đạo tâm & Căn cơ để vượt qua.', mode: 'mindset' },
      { id: 'sense', label: 'Phân tách thần niệm chém đứt tâm ma', hint: 'Kiểm tra Thần thức.', mode: 'spiritSense' },
      { id: 'karma', label: 'Nhờ công đức nhân quả hộ tâm', hint: 'Hiệu quả cao nếu Nhân quả chính trực (>= 10).', mode: 'karma' },
      { id: 'embrace', label: 'Bất chấp phản phệ, cưỡng hành xung kích', hint: 'Khả năng vượt ải nhanh nhưng dễ suy yếu nếu thất bại.', mode: 'embrace' },
    ],
  };
}
