import type {
  BreakthroughMaterialCategory,
  BreakthroughRequirementBundle,
  ElementType,
  FoundationPathId,
  ItemDef,
  Rarity,
} from '../types/game';

export const BREAKTHROUGH_CATEGORY_LABEL: Record<BreakthroughMaterialCategory, string> = {
  linh_vat_ngu_hanh: 'Linh vật ngũ hành',
  linh_thao_hiem: 'Linh thảo hiếm',
  yeu_thu_tinh_hoa: 'Tinh hoa yêu thú',
  boss_linh_hon: 'Linh hồn / Bản nguyên Boss',
  khoang_thach_hiem: 'Khoáng thạch hiếm',
  than_hon_hu_khong: 'Vật phẩm thần hồn / hư không',
  dan_tran_phu_lieu: 'Vật liệu đan / trận / phù',
  tien_nguyen: 'Tiên nguyên / Bản nguyên',
};

interface BtMatSeed {
  id: string;
  name: string;
  category: BreakthroughMaterialCategory;
  rarity: Rarity;
  realmIndex: number; // target realm breakthrough this supports (1..9)
  element: ElementType;
  price: number;
  description: string;
  sources: string[];
  itemCategory?: ItemDef['category'];
}

const SEEDS: BtMatSeed[] = [
  // === TRÚC CƠ (realmIndex = 1) ===
  {
    id: 'bt_tuc_mach_thao',
    name: 'Tức Mạch Thảo',
    category: 'linh_thao_hiem',
    rarity: 'Hoàng',
    realmIndex: 1,
    element: 'Mộc',
    price: 75,
    description: 'Linh thảo thông kinh hoạt lạc, ổn định chân khí khi ngưng tụ Trúc Cơ.',
    sources: ['Thu thập tại Đông Lâm', 'Quán trọ phường thị', 'Nhiệm vụ Luyện Khí', 'Hợp thành'],
    itemCategory: 'linh_thao',
  },
  {
    id: 'bt_ngu_hanh_lo',
    name: 'Ngũ Hành Linh Lộ',
    category: 'linh_vat_ngu_hanh',
    rarity: 'Hoàng',
    realmIndex: 1,
    element: 'Vô',
    price: 90,
    description: 'Giọt sương dung hòa ngũ hành, cần thiết để đúc nền Nhân – Địa – Thiên đạo cơ.',
    sources: ['Hợp thành luyện đan', 'Thương nhân NPC', 'Phần thưởng nhiệm vụ', 'Đấu giá sơ cấp'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_yeu_tinh_so_giai',
    name: 'Sơ Giai Yêu Tinh',
    category: 'yeu_thu_tinh_hoa',
    rarity: 'Hoàng',
    realmIndex: 1,
    element: 'Thổ',
    price: 85,
    description: 'Tinh hoa ngưng kết từ yêu thú trưởng thành ở U Minh Yêu Lâm.',
    sources: ['Săn yêu thú Đông Lâm', 'Boss lưu động Thanh Hổ', 'Phân giải pháp bảo', 'Đổi cống hiến tông môn'],
    itemCategory: 'yeu_dan',
  },

  // === KIM ĐAN (realmIndex = 2) ===
  {
    id: 'bt_kim_tam_tinh',
    name: 'Kim Tâm Tinh Phách',
    category: 'linh_vat_ngu_hanh',
    rarity: 'Huyền',
    realmIndex: 2,
    element: 'Kim',
    price: 240,
    description: 'Linh vật ngưng tụ tinh túy kim hành, giúp phôi đan thành hình bất hủ.',
    sources: ['Khai khoáng Linh Thạch Cốc', 'Hợp thành khoáng thạch', 'Đấu giá phường thị', 'Boss khu vực'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_ngung_dan_chi',
    name: 'Ngưng Đan Huyết Chi',
    category: 'linh_thao_hiem',
    rarity: 'Huyền',
    realmIndex: 2,
    element: 'Hỏa',
    price: 220,
    description: 'Linh chi đỏ mọc quanh mạch lửa, giữ đan hỏa không tắt khi độ kiếp.',
    sources: ['Thu thập Nam Viêm / Cổ Phái', 'Nhiệm vụ Trúc Cơ', 'Trồng dược viên động phủ', 'Hợp thành'],
    itemCategory: 'linh_thao',
  },
  {
    id: 'bt_lan_giap_hon',
    name: 'Linh Thú Bản Hồn',
    category: 'boss_linh_hon',
    rarity: 'Huyền',
    realmIndex: 2,
    element: 'Thủy',
    price: 310,
    description: 'Tàn hồn tinh khiết của Boss lưu động cấp Trúc Cơ – Kim Đan.',
    sources: ['Boss lưu động', 'Bí cảnh Thanh Dược Cốc', 'Đấu giá', 'Hợp thành 3x Yêu Tinh'],
    itemCategory: 'di_vat',
  },

  // === NGUYÊN ANH (realmIndex = 3) ===
  {
    id: 'bt_hoa_anh_ngoc',
    name: 'Hóa Anh Linh Ngọc',
    category: 'khoang_thach_hiem',
    rarity: 'Địa',
    realmIndex: 3,
    element: 'Quang',
    price: 540,
    description: 'Ngọc cổ dưỡng nguyên thần, ngăn thần hồn vỡ tan khi phá đan thành anh.',
    sources: ['Di tích Tuyết Vực', 'Boss lưu động', 'Đấu giá Bắc Huyền', 'Hợp thành'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_thien_hon_thao',
    name: 'Thiên Hồn U Thảo',
    category: 'than_hon_hu_khong',
    rarity: 'Địa',
    realmIndex: 3,
    element: 'Ám',
    price: 580,
    description: 'Linh thảo hiếm nở giữa hàn vụ, bổ dưỡng thần hồn khi đột phá Nguyên Anh.',
    sources: ['Thu thập Hàn Phong Cốc', 'Bí cảnh Tuyết Nữ', 'Hợp thành đan đạo', 'Thương nhân quán trọ cao cấp'],
    itemCategory: 'linh_thao',
  },
  {
    id: 'bt_dan_hoa_tinh',
    name: 'Xích Diễm Đan Tinh',
    category: 'dan_tran_phu_lieu',
    rarity: 'Địa',
    realmIndex: 3,
    element: 'Hỏa',
    price: 520,
    description: 'Tinh chất đan hỏa dùng khắc trận hộ thể khi dẫn động lôi kiếp Nguyên Anh.',
    sources: ['Luyện đan / Hợp thành', 'Phần Thiên Hỏa Sơn', 'Nhiệm vụ Kim Đan', 'Boss lưu động'],
    itemCategory: 'khoang_thach',
  },

  // === HÓA THẦN (realmIndex = 4) ===
  {
    id: 'bt_than_vuc_tinh',
    name: 'Thần Vực Tinh Thạch',
    category: 'than_hon_hu_khong',
    rarity: 'Địa',
    realmIndex: 4,
    element: 'Quang',
    price: 1150,
    description: 'Khoáng tinh chứa mảnh vỡ pháp tắc thần thức, mở đường Hóa Thần.',
    sources: ['Tây Kim Cổ Điện', 'Boss lưu động', 'Đấu giá', 'Hợp thành'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_phuong_hoa_tuy',
    name: 'Phượng Hỏa Linh Tủy',
    category: 'linh_vat_ngu_hanh',
    rarity: 'Địa',
    realmIndex: 4,
    element: 'Hỏa',
    price: 1220,
    description: 'Linh tủy cực dương trong lòng dung nham, rèn thần hồn chống tâm ma.',
    sources: ['Xích Viêm Dung Nham', 'Bí cảnh Thanh Liên Hỏa Trì', 'Hợp thành', 'Boss khu vực'],
    itemCategory: 'linh_thao',
  },
  {
    id: 'bt_ma_tuong_hon',
    name: 'Ma Tướng Chi Hồn',
    category: 'boss_linh_hon',
    rarity: 'Thiên',
    realmIndex: 4,
    element: 'Ám',
    price: 1380,
    description: 'Bản nguyên chiến hồn của cường giả cổ chiến trường Tây Kim.',
    sources: ['Boss lưu động', 'Cổ Huyết Chiến Trường', 'Phân giải mảnh thượng cấp', 'Hợp thành'],
    itemCategory: 'di_vat',
  },

  // === LUYỆN HƯ (realmIndex = 5) ===
  {
    id: 'bt_hu_khong_thiet_tinh',
    name: 'Hư Không Thiết Tinh',
    category: 'khoang_thach_hiem',
    rarity: 'Thiên',
    realmIndex: 5,
    element: 'Phong',
    price: 2400,
    description: 'Kim loại sinh ra tại kẽ nứt không gian, giúp thân thể chịu áp lực hư vô.',
    sources: ['Thiên Cơ Cổ Điện', 'Boss lưu động', 'Hợp thành khoáng thạch', 'Đấu giá'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_thai_hu_linh_diep',
    name: 'Thái Hư Linh Diệp',
    category: 'than_hon_hu_khong',
    rarity: 'Thiên',
    realmIndex: 5,
    element: 'Thủy',
    price: 2650,
    description: 'Lá cổ thụ hấp thu hư không chi khí ngàn năm bên bờ Thương Hải.',
    sources: ['Thu thập Vạn Tinh Quần Đảo', 'Bí cảnh Cơ Xá', 'Nhiệm vụ Hóa Thần', 'Hợp thành'],
    itemCategory: 'linh_thao',
  },
  {
    id: 'bt_tran_van_ban_nguyen',
    name: 'Phá Không Trận Tâm',
    category: 'dan_tran_phu_lieu',
    rarity: 'Thiên',
    realmIndex: 5,
    element: 'Lôi',
    price: 2500,
    description: 'Lõi trận văn thượng cổ, cần thiết để định vị đạo trường Luyện Hư.',
    sources: ['Hợp thành Trận Pháp', 'Cổ tích Tây Kim', 'Boss lưu động', 'Đấu giá'],
    itemCategory: 'tran_ban',
  },

  // === HỢP THỂ (realmIndex = 6) ===
  {
    id: 'bt_dung_dao_ngoc',
    name: 'Dung Đạo Tiên Ngọc',
    category: 'khoang_thach_hiem',
    rarity: 'Thiên',
    realmIndex: 6,
    element: 'Vô',
    price: 4600,
    description: 'Bảo ngọc trung hòa nhục thân và nguyên thần khi hợp nhất thành một.',
    sources: ['Lưu Ly San Hô Vực', 'Boss lưu động', 'Đấu giá', 'Hợp thành'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_co_long_tinh_huyet',
    name: 'Cổ Long Tinh Huyết',
    category: 'yeu_thu_tinh_hoa',
    rarity: 'Thiên',
    realmIndex: 6,
    element: 'Lôi',
    price: 4950,
    description: 'Tinh huyết cổ long tích tụ lôi đình vạn năm dưới đáy Lôi Bạo Hải Vực.',
    sources: ['Boss lưu động', 'Lôi Bạo Hải Vực', 'Hợp thành yêu đan cao giai', 'Đấu giá'],
    itemCategory: 'yeu_dan',
  },
  {
    id: 'bt_linh_van_tam',
    name: 'Hợp Nhất Linh Tâm',
    category: 'boss_linh_hon',
    rarity: 'Thiên',
    realmIndex: 6,
    element: 'Quang',
    price: 5200,
    description: 'Bản nguyên linh hồn từ thủ hộ cấm địa, dung hợp thân – hồn – pháp.',
    sources: ['Boss lưu động', 'Bí cảnh U Minh Hải Tháp', 'Nhiệm vụ Luyện Hư', 'Hợp thành'],
    itemCategory: 'di_vat',
  },

  // === ĐẠI THỪA (realmIndex = 7) ===
  {
    id: 'bt_dai_thua_dao_qua',
    name: 'Đại Thừa Đạo Quả Phiến',
    category: 'tien_nguyen',
    rarity: 'Tiên',
    realmIndex: 7,
    element: 'Quang',
    price: 9200,
    description: 'Mảnh vỡ đạo quả tiền nhân, soi sáng con đường Đại Thừa viên mãn.',
    sources: ['Trảm Tiên Cấm Vực', 'Boss lưu động', 'Hợp thành cổ bảo', 'Đấu giá đỉnh cấp'],
    itemCategory: 'di_vat',
  },
  {
    id: 'bt_cuu_u_huyen_thuy',
    name: 'Cửu U Huyền Thủy',
    category: 'linh_vat_ngu_hanh',
    rarity: 'Tiên',
    realmIndex: 7,
    element: 'Thủy',
    price: 8800,
    description: 'Nước thánh nặng vạn cân nơi Cửu U Hải Uyên, rửa sạch tạp chất đạo cơ.',
    sources: ['Cửu U Hải Uyên', 'Boss lưu động', 'Hợp thành', 'Nhiệm vụ Hợp Thể'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_van_kiep_phu_core',
    name: 'Vạn Kiếp Phù Tâm',
    category: 'dan_tran_phu_lieu',
    rarity: 'Tiên',
    realmIndex: 7,
    element: 'Lôi',
    price: 9500,
    description: 'Lõi phù lục thượng cổ khắc thiên lôi ấn, trấn giữ khí vận Đại Thừa.',
    sources: ['Hợp thành Phù Lục', 'Boss lưu động', 'Di tích Thương Hải', 'Đấu giá'],
    itemCategory: 'phu_luc',
  },

  // === ĐỘ KIẾP (realmIndex = 8) ===
  {
    id: 'bt_thien_kiep_loi_tinh',
    name: 'Thiên Kiếp Lôi Tinh',
    category: 'tien_nguyen',
    rarity: 'Tiên',
    realmIndex: 8,
    element: 'Lôi',
    price: 16500,
    description: 'Tinh thể ngưng tụ từ thiên lôi thật sự, giúp nhục thân chống cửu trọng kiếp.',
    sources: ['Lôi Bạo / Bồng Lai', 'Boss lưu động', 'Hợp thành', 'Đấu giá'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_bat_diet_than_thao',
    name: 'Bất Diệt Thần Thảo',
    category: 'linh_thao_hiem',
    rarity: 'Tiên',
    realmIndex: 8,
    element: 'Mộc',
    price: 17200,
    description: 'Thần thảo nghịch chuyển sinh tử, duy trì sinh cơ giữa cuồng lôi diệt thế.',
    sources: ['Cam Lộ Viên (Bồng Lai)', 'Boss lưu động', 'Hợp thành', 'Nhiệm vụ Đại Thừa'],
    itemCategory: 'linh_thao',
  },
  {
    id: 'bt_hon_don_hon_an',
    name: 'Hỗn Độn Hồn Ấn',
    category: 'boss_linh_hon',
    rarity: 'Tiên',
    realmIndex: 8,
    element: 'Vô',
    price: 18500,
    description: 'Dấu ấn bản nguyên từ cổ thú hỗn độn, cần thiết trước ngưỡng cửa Phi Thăng.',
    sources: ['Boss lưu động', 'Bồng Lai Tiên Vực', 'Hợp thành', 'Nhiệm vụ cốt truyện'],
    itemCategory: 'di_vat',
  },

  // === ĐĂNG TIÊN (realmIndex = 9) ===
  {
    id: 'bt_tien_nguyen_chau',
    name: 'Tiên Nguyên Thánh Châu',
    category: 'tien_nguyen',
    rarity: 'Tiên',
    realmIndex: 9,
    element: 'Quang',
    price: 32000,
    description: 'Châu ngọc chứa tiên khí nguyên thủy, chìa khóa đẩy mở tiên môn.',
    sources: ['Phi Thăng Đài', 'Boss lưu động Đăng Tiên', 'Hợp thành đỉnh cấp', 'Cốt truyện cuối'],
    itemCategory: 'di_vat',
  },
  {
    id: 'bt_thai_so_chi_tinh',
    name: 'Thái Sơ Chi Tinh',
    category: 'than_hon_hu_khong',
    rarity: 'Tiên',
    realmIndex: 9,
    element: 'Vô',
    price: 34000,
    description: 'Tinh hoa khai thiên lập địa, hóa phàm thành tiên không thể thiếu.',
    sources: ['Tiên Kinh Các (Bồng Lai)', 'Boss lưu động Đăng Tiên', 'Hợp thành', 'Đấu giá truyền thuyết'],
    itemCategory: 'khoang_thach',
  },
  {
    id: 'bt_dao_to_ban_nguyen',
    name: 'Đạo Tổ Bản Nguyên',
    category: 'boss_linh_hon',
    rarity: 'Tiên',
    realmIndex: 9,
    element: 'Lôi',
    price: 36000,
    description: 'Mảnh bản nguyên của đại đạo tối thượng, hội tụ đủ là nghịch thiên thành tiên.',
    sources: ['Boss lưu động Đăng Tiên', 'Hợp thành bản nguyên', 'Phần thưởng kết thúc đại kiếp'],
    itemCategory: 'di_vat',
  },
];

export const BREAKTHROUGH_MATERIAL_ITEMS: ItemDef[] = SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  category: s.itemCategory ?? 'khoang_thach',
  rarity: s.rarity,
  price: s.price,
  description: s.description,
  element: s.element,
  minRealm: Math.max(0, s.realmIndex - 1),
  recommendedRealm: s.realmIndex,
  effectiveMaxRealm: Math.min(9, s.realmIndex + 2),
  isBreakthroughMaterial: true,
  breakthroughMatCategory: s.category,
  breakthroughRealmIndex: s.realmIndex,
  acquisitionSources: s.sources,
  unlocksHint: `Nguyên liệu đột phá đại cảnh giới (Cấp ${s.realmIndex}). Nguồn: ${s.sources.join(' · ')}.`,
}));

export const BREAKTHROUGH_MATERIAL_MAP: Record<string, ItemDef> = Object.fromEntries(
  BREAKTHROUGH_MATERIAL_ITEMS.map((item) => [item.id, item])
);

export const BREAKTHROUGH_REQUIREMENT_BUNDLES: Record<number, BreakthroughRequirementBundle> = {
  1: {
    targetRealmIndex: 1,
    spiritStones: 180,
    materials: [
      { itemId: 'bt_tuc_mach_thao', qty: 2 },
      { itemId: 'bt_ngu_hanh_lo', qty: 1 },
      { itemId: 'bt_yeu_tinh_so_giai', qty: 1 },
    ],
    note: 'Đột phá Trúc Cơ yêu cầu linh thạch và 3 linh vật ổn định đạo cơ.',
  },
  2: {
    targetRealmIndex: 2,
    spiritStones: 550,
    materials: [
      { itemId: 'bt_kim_tam_tinh', qty: 2 },
      { itemId: 'bt_ngung_dan_chi', qty: 2 },
      { itemId: 'bt_lan_giap_hon', qty: 1 },
    ],
    note: 'Ngưng tụ Kim Đan cần kim tâm tinh phách, huyết chi và bản hồn linh thú.',
  },
  3: {
    targetRealmIndex: 3,
    spiritStones: 1400,
    materials: [
      { itemId: 'bt_hoa_anh_ngoc', qty: 2 },
      { itemId: 'bt_thien_hon_thao', qty: 2 },
      { itemId: 'bt_dan_hoa_tinh', qty: 1 },
    ],
    note: 'Phá đan thành anh cần ngọc dưỡng hồn, thiên hồn thảo và đan hỏa tinh.',
  },
  4: {
    targetRealmIndex: 4,
    spiritStones: 3200,
    materials: [
      { itemId: 'bt_than_vuc_tinh', qty: 2 },
      { itemId: 'bt_phuong_hoa_tuy', qty: 2 },
      { itemId: 'bt_ma_tuong_hon', qty: 1 },
    ],
    note: 'Hóa Thần đòi hỏi tinh thạch thần vực, linh tủy và chiến hồn cổ tướng.',
  },
  5: {
    targetRealmIndex: 5,
    spiritStones: 7200,
    materials: [
      { itemId: 'bt_hu_khong_thiet_tinh', qty: 2 },
      { itemId: 'bt_thai_hu_linh_diep', qty: 2 },
      { itemId: 'bt_tran_van_ban_nguyen', qty: 1 },
    ],
    note: 'Luyện Hư cần khoáng thiết hư không, thái hư linh diệp và trận tâm.',
  },
  6: {
    targetRealmIndex: 6,
    spiritStones: 14500,
    materials: [
      { itemId: 'bt_dung_dao_ngoc', qty: 2 },
      { itemId: 'bt_co_long_tinh_huyet', qty: 2 },
      { itemId: 'bt_linh_van_tam', qty: 1 },
    ],
    note: 'Hợp Thể đòi hỏi dung đạo tiên ngọc, tinh huyết cổ long và linh tâm.',
  },
  7: {
    targetRealmIndex: 7,
    spiritStones: 28000,
    materials: [
      { itemId: 'bt_dai_thua_dao_qua', qty: 2 },
      { itemId: 'bt_cuu_u_huyen_thuy', qty: 2 },
      { itemId: 'bt_van_kiep_phu_core', qty: 1 },
    ],
    note: 'Đại Thừa cần mảnh đạo quả, cửu u huyền thủy và vạn kiếp phù tâm.',
  },
  8: {
    targetRealmIndex: 8,
    spiritStones: 52000,
    materials: [
      { itemId: 'bt_thien_kiep_loi_tinh', qty: 2 },
      { itemId: 'bt_bat_diet_than_thao', qty: 2 },
      { itemId: 'bt_hon_don_hon_an', qty: 1 },
    ],
    note: 'Độ Kiếp đòi hỏi thiên kiếp lôi tinh, bất diệt thần thảo và hỗn độn hồn ấn.',
  },
  9: {
    targetRealmIndex: 9,
    spiritStones: 95000,
    materials: [
      { itemId: 'bt_tien_nguyen_chau', qty: 2 },
      { itemId: 'bt_thai_so_chi_tinh', qty: 2 },
      { itemId: 'bt_dao_to_ban_nguyen', qty: 1 },
    ],
    note: 'Đăng Tiên thành tiên cần Tiên Nguyên Thánh Châu, Thái Sơ Chi Tinh và Đạo Tổ Bản Nguyên.',
  },
};

export interface FoundationTreasureSeed {
  id: string;
  name: string;
  rarity: Rarity;
  element: ElementType;
  price: number;
  bossId: string;
  bossName: string;
  locationName: string;
  bossKindLabel: string;
  description: string;
  lore: string;
}

const FOUNDATION_TREASURE_SEEDS: FoundationTreasureSeed[] = [
  {
    id: 'bt_dc_dia_mach_linh_tuy',
    name: 'Địa Mạch Linh Tủy',
    rarity: 'Huyền',
    element: 'Thổ',
    price: 180,
    bossId: 'w5_b_van_linh_thu_linh',
    bossName: 'Tùng Phong Cổ Viên',
    locationName: 'Tùng Phong Động · Đông Lâm',
    bossKindLabel: 'Boss cố định',
    description:
      'Tinh tủy địa mạch ngưng tụ trong động phủ cổ viên, kỳ vật độc nhất để dẫn Địa Đạo Cơ khi Trúc Cơ.',
    lore: 'Chỉ rơi khi đánh bại Boss cố định Tùng Phong Cổ Viên tại Tùng Phong Động; không bán ở phường thị.',
  },
  {
    id: 'bt_dc_thanh_ho_linh_hoa',
    name: 'Thanh Hồ Linh Hoa',
    rarity: 'Địa',
    element: 'Mộc',
    price: 240,
    bossId: 'w5_b_thanh_ho_vuong',
    bossName: 'Thanh Hồ Vương',
    locationName: 'Bách Thảo Pha · Đông Lâm',
    bossKindLabel: 'Boss cố định',
    description:
      'Linh hoa mộc khí thanh thuần do Thanh Hồ Vương thủ hộ nhiều năm, một trong ba thiên tài địa bảo đúc Thiên Đạo Cơ.',
    lore: 'Chỉ rơi khi đánh bại Boss cố định Thanh Hồ Vương tại Bách Thảo Pha; không bán ở phường thị.',
  },
  {
    id: 'bt_dc_u_minh_huyet_tinh',
    name: 'U Minh Lang Hồn Tinh',
    rarity: 'Địa',
    element: 'Ám',
    price: 280,
    bossId: 'w5_b_u_minh_lang_de',
    bossName: 'U Minh Lang Đế',
    locationName: 'Huyết Lang Cốc · Đông Lâm',
    bossKindLabel: 'Boss cố định',
    description:
      'Hồn tinh cô đặc từ sát ý vạn lang của U Minh Lang Đế, rèn thần hồn chịu lực cho Thiên Đạo Cơ.',
    lore: 'Chỉ rơi khi đánh bại Boss cố định U Minh Lang Đế tại Huyết Lang Cốc; không bán ở phường thị.',
  },
  {
    id: 'bt_dc_huyet_van_ho_dan',
    name: 'Huyết Văn Hổ Phách Đan',
    rarity: 'Địa',
    element: 'Phong',
    price: 260,
    bossId: 'rb_en_thanh_ho',
    bossName: 'Huyết Văn Thanh Hổ',
    locationName: 'Lưu động Đông Lâm (Dò tin Quán trọ)',
    bossKindLabel: 'Boss lưu động',
    description:
      'Nội đan hổ phách chứa lôi phong chi khí của Huyết Văn Thanh Hổ, mảnh ghép cuối cùng cho Thiên Đạo Cơ.',
    lore: 'Chỉ rơi khi săn Boss lưu động Huyết Văn Thanh Hổ tại Đông Lâm; không bán ở phường thị.',
  },
];

export const FOUNDATION_TREASURE_ITEMS: ItemDef[] = FOUNDATION_TREASURE_SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  category: 'di_vat',
  rarity: s.rarity,
  element: s.element,
  price: s.price,
  sellOnly: true,
  minRealm: 0,
  recommendedRealm: 0,
  completeness: 'complete',
  description: s.description,
  lore: s.lore,
  isBreakthroughMaterial: true,
  isFoundationTreasure: true,
  exclusiveBossId: s.bossId,
  exclusiveBossName: s.bossName,
  exclusiveLocationName: s.locationName,
  breakthroughMatCategory: 'boss_linh_hon',
  breakthroughRealmIndex: 1,
  acquisitionSources: [`${s.bossKindLabel}: ${s.bossName} (${s.locationName})`],
  realmRequirementNote: `Kỳ vật Đạo Cơ Trúc Cơ · Độc quyền từ ${s.bossName} (không bày bán).`,
}));

export const FOUNDATION_TREASURE_MAP: Record<string, ItemDef> = Object.fromEntries(
  FOUNDATION_TREASURE_ITEMS.map((item) => [item.id, item])
);

export interface FoundationBreakthroughBundle extends BreakthroughRequirementBundle {
  foundationPath: FoundationPathId;
  requiredBossIds: string[];
}

export const TRUC_CO_FOUNDATION_BUNDLES: Record<FoundationPathId, FoundationBreakthroughBundle> = {
  nhan: {
    foundationPath: 'nhan',
    targetRealmIndex: 1,
    spiritStones: 150,
    materials: [{ itemId: 'truc_co_dan', qty: 1 }],
    requiredBossIds: [],
    note: 'Nhân Đạo Cơ (Dễ): Cần 1x Trúc Cơ Đan và 150 linh thạch. Không yêu cầu kỳ vật Boss.',
  },
  dia: {
    foundationPath: 'dia',
    targetRealmIndex: 1,
    spiritStones: 280,
    materials: [
      { itemId: 'truc_co_dan', qty: 1 },
      { itemId: 'bt_dc_dia_mach_linh_tuy', qty: 1 },
    ],
    requiredBossIds: ['w5_b_van_linh_thu_linh'],
    note: 'Địa Đạo Cơ (Trung bình): Cần 1x Trúc Cơ Đan, 280 linh thạch và Địa Mạch Linh Tủy từ Boss cố định Tùng Phong Cổ Viên.',
  },
  thien: {
    foundationPath: 'thien',
    targetRealmIndex: 1,
    spiritStones: 480,
    materials: [
      { itemId: 'truc_co_dan', qty: 1 },
      { itemId: 'bt_dc_thanh_ho_linh_hoa', qty: 1 },
      { itemId: 'bt_dc_u_minh_huyet_tinh', qty: 1 },
      { itemId: 'bt_dc_huyet_van_ho_dan', qty: 1 },
    ],
    requiredBossIds: ['w5_b_thanh_ho_vuong', 'w5_b_u_minh_lang_de', 'rb_en_thanh_ho'],
    note: 'Thiên Đạo Cơ (Khó nhất): Cần 1x Trúc Cơ Đan, 480 linh thạch và đủ 3 thiên tài địa bảo từ 3 Boss riêng biệt (Thanh Hồ Vương, U Minh Lang Đế, Huyết Văn Thanh Hổ).',
  },
};

/**
 * Single source of truth for major realm breakthrough requirement bundles.
 * For Trúc Cơ (targetRealmIndex === 1), strictly follows the chosen Foundation Path (Nhân / Địa / Thiên).
 */
export function getBreakthroughRequirementBundle(
  targetRealmIndex: number,
  foundationPath?: FoundationPathId | null
): BreakthroughRequirementBundle | undefined {
  if (targetRealmIndex === 1) {
    return TRUC_CO_FOUNDATION_BUNDLES[foundationPath ?? 'nhan'];
  }
  return BREAKTHROUGH_REQUIREMENT_BUNDLES[targetRealmIndex];
}

