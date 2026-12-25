// ============================================================================
// STAGE 11.2 – WORLD CITIES, SECT GROUNDS & 5-CONTINENT LOCATION EXPANSION
// Preserves ALL 109 canonical legacy location IDs untouched.
// Strict urban quotas per continent (real cities/towns ONLY):
//   - 2 Đại thành thị (dai_thanh, isMajorCity, hasInterContinentTeleport) = 10 total
//   - 3 Trung thành thị (trung_thanh)                                     = 15 total
//   - 5 Tiểu thành thị / thị trấn (tieu_thanh)                            = 25 total
//   Total urban centers: 10 per continent = 50 total.
// Plus dedicated sect HQ grounds, mines, ports & wild zones -> ~224 total locations.
// ============================================================================

import type { LocationDef, LocationType, UrbanTier } from '../../types/game';

export interface ExistingLocationOverride {
  urbanTier?: UrbanTier;
  isMajorCity?: boolean;
  hasInterContinentTeleport?: boolean;
  economyTrait?: string;
  influencingFactionIds?: string[];
  tradeGoods?: string[];
  serviceTags?: string[];
  innId?: string;
}

/**
 * Tags existing urban locations with their canonical Stage 11.2 urban tier.
 * NOTE: Non-major cities keep their existing intra-continent `hasTeleportArray`
 * intact, while ONLY `dai_thanh` get `hasInterContinentTeleport: true`.
 */
export const EXISTING_LOCATION_URBAN_OVERRIDES: Record<string, ExistingLocationOverride> = {
  // === ĐÔNG LÂM (existing urban: 1 đại, 1 trung, 5 tiểu = 7) ===
  pham_nhan_thanh: {
    urbanTier: 'dai_thanh',
    isMajorCity: true,
    hasInterContinentTeleport: true,
    economyTrait: 'Đại thành trung tâm Thanh Bình Nguyên — hội tụ giao thương liên châu, đấu giá và phường thị',
    influencingFactionIds: ['thanh_van', 'huyet_nguyet', 'city_dl_binh_an'],
    tradeGoods: ['w5_lt_thanh_van_thao', 'w5_lm_thanh_tung_moc', 'w5_kt_thanh_thach'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Nhiệm vụ'],
    innId: 'inn_pham_nhan_thanh',
  },
  loc_dl_phong_lam_thanh: {
    urbanTier: 'trung_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Thành trì biên viễn kết nối lộ thương Đông Lâm – Nam Viêm – Tây Kim',
    influencingFactionIds: ['thanh_van', 'huyet_nguyet'],
    tradeGoods: ['w5_lm_thanh_tung_moc', 'w5_yt_bi_lang_xa', 'w5_kt_thanh_thach'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Truyền tống nội châu', 'Thương hội'],
    innId: 'inn_phong_lam_thanh',
  },
  phuong_thi: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Phường thị tán tu sầm uất, nơi Huyết Nguyệt Minh nắm mạng lưới thông tin',
    influencingFactionIds: ['huyet_nguyet'],
    tradeGoods: ['w5_lt_ngung_lo_hoa', 'w5_lq_thanh_linh_qua'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Tình báo'],
    innId: 'inn_phuong_thi',
  },
  loc_dl_thanh_van_phuong: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Phường thị dưới chân núi Thanh Vân, nhộn nhịp đan phù và đệ tử ngoại môn',
    influencingFactionIds: ['thanh_van'],
    tradeGoods: ['w5_kt_tu_van_ngoc', 'w5_lq_thanh_linh_qua'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đan phù'],
    innId: 'inn_thanh_van_phuong',
  },
  loc_dl_tieu_huyen_thanh: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Dịch trấn đông bắc giao tiếp với cổ phái di khư và đường sang Bắc Huyền',
    influencingFactionIds: ['thanh_van'],
    tradeGoods: ['w5_tl_dong_gian_co', 'w5_tl_tan_bi_phu'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Truyền tống nội châu'],
    innId: 'inn_dl_tieu_huyen_thanh',
  },
  loc_dl_binh_an_thon: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Thôn trấn khởi đầu ven suối trong lành, cung cấp vật tư sơ cấp và dẫn lối sang Bình An Thành',
    influencingFactionIds: ['city_dl_binh_an'],
    tradeGoods: ['w5_lt_thanh_van_thao', 'w5_ly_suong_tuyen_thuy'],
    serviceTags: ['Khách điếm', 'Phường thị', 'Y quán', 'Nhiệm vụ sơ nhập'],
    innId: 'inn_binh_an_thon',
  },
  loc_dl_trung_linh_tran: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Thị trấn thợ săn yêu thú bìa rừng U Minh, giàu vật liệu thú đan',
    influencingFactionIds: ['huyet_nguyet'],
    tradeGoods: ['w5_yt_bi_lang_xa', 'w5_lq_chu_duong_tao'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Săn yêu thú'],
    innId: 'inn_trung_linh_tran',
  },

  // === BẮC HUYỀN (existing urban: 1 đại, 0 trung, 1 tiểu = 2) ===
  loc_bh_tuyet_ngan_thanh: {
    urbanTier: 'dai_thanh',
    isMajorCity: true,
    hasInterContinentTeleport: true,
    economyTrait: 'Thủ phủ thương mại băng nguyên, trạm truyền tống liên châu lớn nhất Bắc Huyền',
    influencingFactionIds: ['sect_bh_d1_huyen_bang', 'city_bh_tuyet_ngan'],
    tradeGoods: ['w5_li_han_tinh', 'w5_kt_han_thiet_thach', 'w5_lt_bang_tam_lien'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Luyện khí hàn'],
    innId: 'inn_tuyet_ngan_thanh',
  },
  loc_bh_co_tuyet_phuong: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Chợ đen cổ vật và mảnh bia Bắc Huyền, giáp ranh Vĩnh Đống',
    influencingFactionIds: ['guild_bh_hac_thi'],
    tradeGoods: ['w5_tl_bang_bia_manh', 'w5_kt_tinh_ha_ngoc'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Chợ đen', 'Truyền tống nội châu'],
    innId: 'inn_co_tuyet_phuong',
  },

  // === NAM VIÊM (existing urban: 1 đại, 0 trung, 1 tiểu = 2) ===
  loc_nv_oc_dao_thanh: {
    urbanTier: 'dai_thanh',
    isMajorCity: true,
    hasInterContinentTeleport: true,
    economyTrait: 'Ốc đảo thủ phủ giữa biển cát Xích Sa, đầu mối linh thảo – dị hỏa Nam Viêm',
    influencingFactionIds: ['sect_nv_d1_xich_viem', 'city_nv_oc_dao'],
    tradeGoods: ['w5_lq_chu_duong_tao', 'w5_li_xich_tinh', 'w5_dh_dia_mach_tinh_hoa'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Đan đạo'],
    innId: 'inn_oc_dao_thanh',
  },
  loc_nv_hoang_sa_phuong: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Trạm dừng thương đội buôn độc đan và da yêu sa mạc',
    influencingFactionIds: ['guild_nv_xich_sa'],
    tradeGoods: ['w5_yt_doc_nang_trung', 'w5_li_xich_tinh'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Thương đội'],
    innId: 'inn_hoang_sa_phuong',
  },

  // === TÂY KIM (existing urban: 1 đại, 1 trung, 2 tiểu = 4) ===
  loc_tk_kiem_tong: {
    urbanTier: 'dai_thanh',
    isMajorCity: true,
    hasInterContinentTeleport: true,
    economyTrait: 'Đế đô kiếm tu Tây Kim, hội tụ kiếm bia và đại trận truyền tống liên châu',
    influencingFactionIds: ['sect_tk_d1_van_kiem', 'city_tk_thien_kiem'],
    tradeGoods: ['w5_kt_kiem_tinh_thach', 'w5_kl_tinh_than_kim', 'w5_tl_kiem_bi_tan_van'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Luận kiếm'],
    innId: 'inn_kiem_tong_thanh',
  },
  loc_tk_ma_phong_linh: {
    urbanTier: 'trung_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Pháo đài tiền tuyến canh cổ chiến trường, nhu cầu đan trị thương và vũ khí cực cao',
    influencingFactionIds: ['sect_tk_d2_tram_ma', 'clan_tk_thiet_huyet'],
    tradeGoods: ['w5_lt_xich_huyet_dang', 'w5_kl_huyen_loi_kim'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Truyền tống nội châu', 'Quân nhu'],
    innId: 'inn_tk_ma_phong_linh',
  },
  loc_tk_than_binh_phuong: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Phường rèn thần binh nổi tiếng với phôi kiếm và khoáng tinh địa giai',
    influencingFactionIds: ['sect_tk_d3_thien_co', 'clan_tk_thiet_huyet'],
    tradeGoods: ['w5_li_kim_cuong_tinh', 'w5_kl_o_thiet_tinh'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Luyện khí', 'Truyền tống nội châu'],
    innId: 'inn_than_binh_phuong',
  },
  loc_tk_linh_van_tran: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Trấn nhỏ hậu duệ trận sư Thiên Cơ, bán phù lục và trận bàn tinh xảo',
    influencingFactionIds: ['sect_tk_d3_thien_co'],
    tradeGoods: ['w5_tl_kiem_bi_tan_van', 'w5_kl_tinh_than_kim'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Trận pháp'],
    innId: 'inn_tk_linh_van_tran',
  },

  // === THƯƠNG HẢI (existing urban: 1 đại, 0 trung, 2 tiểu = 3) ===
  loc_th_van_tinh_cang: {
    urbanTier: 'dai_thanh',
    isMajorCity: true,
    hasInterContinentTeleport: true,
    economyTrait: 'Thương cảng lớn nhất ngũ đại châu, giao lưu hàng hải và truyền tống liên châu',
    influencingFactionIds: ['sect_th_d1_van_tinh', 'city_th_van_tinh'],
    tradeGoods: ['w5_kt_hai_tinh_khoang', 'w5_lt_hai_van_truc', 'w5_tl_hai_do_co'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Hải cảng'],
    innId: 'inn_van_tinh_cang',
  },
  loc_th_hai_van_phuong: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Chợ nổi giao dịch linh châu, hải đồ cổ và yêu đan thủy tộc',
    influencingFactionIds: ['guild_th_van_tinh'],
    tradeGoods: ['w5_tl_hai_do_co', 'w5_yt_giao_long_can'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Chợ nổi'],
    innId: 'inn_th_hai_van_phuong',
  },
  loc_th_giao_nhan_tran: {
    urbanTier: 'tieu_thanh',
    hasInterContinentTeleport: false,
    economyTrait: 'Bộ lạc thủy tộc ôn hòa buôn bán châu báu san hô và bích hải tủy',
    influencingFactionIds: ['sect_th_t1_san_ho_cung'],
    tradeGoods: ['w5_lq_huyen_hai_chau_qua', 'w5_ly_bich_hai_tuy'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Thủy tộc'],
    innId: 'inn_giao_nhan_tran',
  },
};

interface S112LocSeed {
  id: string;
  name: string;
  type: LocationType;
  regionId: string;
  continentId: string;
  x: number;
  y: number;
  qi: number;
  danger: number;
  travel: number;
  desc?: string;
  shop?: boolean;
  tp?: boolean;
  urbanTier?: UrbanTier;
  isMajorCity?: boolean;
  hasInterContinentTeleport?: boolean;
  economyTrait?: string;
  factions?: string[];
  tradeGoods?: string[];
  serviceTags?: string[];
  res: string[];
  enemies: string[];
  bosses?: string[];
  unlockMinRealm?: number;
  accent: string;
  connects: string[];
}

const CITY_AND_SITE_SEEDS: S112LocSeed[] = [
  // =========================================================================
  // 1. ĐÔNG LÂM ĐẠI CHÂU — Add: 1 Đại, 2 Trung (total 2 Đại, 3 Trung, 5 Tiểu = 10!)
  //    Plus 11 sect HQs / resource sites
  // =========================================================================
  {
    id: 'loc_dl_thanh_moc_de_thanh',
    name: 'Thanh Mộc Đế Thành',
    type: 'thanh_tri',
    regionId: 'reg_dl_thanh_van',
    continentId: 'chau_dong_lam',
    x: 29, y: 31, qi: 1.55, danger: 1, travel: 5,
    shop: true, tp: true, urbanTier: 'dai_thanh', isMajorCity: true, hasInterContinentTeleport: true,
    economyTrait: 'Cổ đô mộc hệ đông nam, trung tâm dược liệu – trận pháp và truyền tống liên châu thứ hai của Đông Lâm',
    factions: ['sect_dl_d2_bach_thao', 'city_dl_thanh_moc'],
    tradeGoods: ['w5_lt_thanh_van_thao', 'w5_lt_huyen_duong_chi', 'w5_lm_thanh_tung_moc'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Đan viện'],
    res: ['w5_lt_thanh_van_thao', 'w5_lm_thanh_tung_moc'], enemies: [], accent: '#4fd1b0',
    connects: ['loc_dl_thanh_van_phuong', 'loc_dl_van_tuyen_phong', 'loc_dl_tieu_huyen_thanh'],
  },
  {
    id: 'loc_dl_van_thuong_thanh',
    name: 'Vạn Thương Thành',
    type: 'thanh_tri',
    regionId: 'reg_dl_thach_coc',
    continentId: 'chau_dong_lam',
    x: 14, y: 54, qi: 1.15, danger: 2, travel: 5,
    shop: true, tp: true, urbanTier: 'trung_thanh',
    economyTrait: 'Thành buôn khoáng thạch và pháp khí trung cấp lớn nhất phía tây Đông Lâm',
    factions: ['sect_dl_d3_thien_co_dl', 'clan_dl_thach_gia'],
    tradeGoods: ['w5_kl_thanh_dong_tinh', 'w5_kl_o_thiet_tinh', 'w5_kt_huyen_am_thach'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Luyện khí', 'Truyền tống nội châu'],
    res: ['w5_kt_thanh_thach', 'w5_kl_thanh_dong_tinh'], enemies: [], accent: '#c4a66a',
    connects: ['loc_dl_thach_gia_trang', 'loc_dl_o_thiet_mo', 'pham_nhan_thanh'],
  },
  {
    id: 'loc_dl_ngoc_khe_thanh',
    name: 'Ngọc Khê Thành',
    type: 'thanh_tri',
    regionId: 'reg_dl_u_minh',
    continentId: 'chau_dong_lam',
    x: 37, y: 61, qi: 1.25, danger: 2, travel: 5,
    shop: true, tp: false, urbanTier: 'trung_thanh',
    economyTrait: 'Thành phố giáp ranh đầm lầy và rừng yêu, chuyên thu mua yêu đan và linh thảo hiếm',
    factions: ['sect_dl_t1_thanh_moc'],
    tradeGoods: ['w5_yt_bi_lang_xa', 'w5_ly_nguyet_hoa_lo', 'w5_lt_ngung_lo_hoa'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Nhiệm vụ săn thú'],
    res: ['w5_lt_ngung_lo_hoa', 'w5_ly_suong_tuyen_thuy'], enemies: [], accent: '#2da687',
    connects: ['loc_dl_trung_linh_tran', 'loc_dl_am_vu_dam', 'loc_dl_moc_linh_huyet'],
  },
  // Đông Lâm Sect HQs & supporting sites (14)
  { id: 'loc_dl_bach_thao_coc_hq', name: 'Bách Thảo Cốc', type: 'tong_mon', regionId: 'reg_dl_binh_nguyen', continentId: 'chau_dong_lam', x: 24, y: 40, qi: 1.35, danger: 1, travel: 4, shop: true, desc: 'Thung lũng dược hương ngào ngạt, tổng đàn Bách Thảo Cốc nổi danh đan đạo Đông Lâm.', res: ['w5_lt_thanh_van_thao', 'w5_lt_huyen_duong_chi', 'w5_lq_thanh_linh_qua'], enemies: [], accent: '#5ec99a', connects: ['loc_dl_bach_thao_vien', 'loc_dl_thanh_moc_de_thanh'] },
  { id: 'loc_dl_thien_co_cac_hq', name: 'Thanh Lâm Trận Viện', type: 'tong_mon', regionId: 'reg_dl_co_phai', continentId: 'chau_dong_lam', x: 43, y: 42, qi: 1.48, danger: 2, travel: 5, shop: true, desc: 'Đại bản doanh Đông Lâm Trận Các, nơi dựng nhiều trận bàn sơ trung giai.', res: ['w5_kt_tu_van_ngoc', 'w5_tl_tan_bi_phu'], enemies: [], accent: '#a87f31', connects: ['loc_dl_tieu_huyen_thanh', 'loc_dl_co_tong_dai'] },
  { id: 'loc_dl_sect_hq_t1', name: 'Thanh Mộc Viện', type: 'tong_mon', regionId: 'reg_dl_u_minh', continentId: 'chau_dong_lam', x: 35, y: 52, qi: 1.3, danger: 2, travel: 4, shop: true, desc: 'Sơn môn Thanh Mộc Viện ẩn giữa rừng thông cổ thụ.', res: ['w5_lm_thiet_moc_tam', 'w5_lt_thanh_van_thao'], enemies: [], accent: '#4fd1b0', connects: ['loc_dl_ngoc_khe_thanh', 'u_minh_lam'] },
  { id: 'loc_dl_sect_hq_t2', name: 'Tử Hà Kiếm Môn', type: 'tong_mon', regionId: 'reg_dl_thanh_van', continentId: 'chau_dong_lam', x: 38, y: 34, qi: 1.32, danger: 2, travel: 4, shop: true, desc: 'Trung tông kiếm tu đối trọng với một số chi phái Thanh Vân.', res: ['w5_kt_tu_van_ngoc', 'w5_yt_loi_dieu_vu'], enemies: [], accent: '#5ec99a', connects: ['loc_dl_van_tuyen_phong', 'loc_dl_thanh_moc_de_thanh'] },
  { id: 'loc_dl_sect_hq_t3', name: 'Xích Thạch Khí Tông', type: 'tong_mon', regionId: 'reg_dl_thach_coc', continentId: 'chau_dong_lam', x: 16, y: 61, qi: 1.28, danger: 2, travel: 4, shop: true, desc: 'Trung tông luyện khí dựng ngay trên mạch ô thiết cổ.', res: ['w5_kl_o_thiet_tinh', 'w5_kl_thanh_dong_tinh'], enemies: [], accent: '#c4a66a', connects: ['loc_dl_van_thuong_thanh', 'loc_dl_huyen_thach_son'] },
  { id: 'loc_dl_sect_hq_t4', name: 'Ngự Linh Cốc', type: 'tong_mon', regionId: 'reg_dl_u_minh', continentId: 'chau_dong_lam', x: 28, y: 58, qi: 1.3, danger: 2, travel: 5, shop: true, desc: 'Trung tông ngự thú thu phục linh lang và độc trùng sơ cấp.', res: ['w5_yt_bi_lang_xa', 'w5_lq_chu_duong_tao'], enemies: [], accent: '#2da687', connects: ['loc_dl_huyet_lang_coc', 'loc_dl_ngoc_khe_thanh'] },
  { id: 'loc_dl_sect_hq_t5', name: 'Huyền Phù Quán', type: 'tong_mon', regionId: 'reg_dl_co_phai', continentId: 'chau_dong_lam', x: 42, y: 50, qi: 1.35, danger: 2, travel: 5, shop: true, desc: 'Trung tông phù đạo chuyên vẽ phù lục trinh sát và độn thổ.', res: ['w5_tl_tan_bi_phu', 'w5_tl_dong_gian_co'], enemies: [], accent: '#a87f31', connects: ['loc_dl_tieu_huyen_thanh', 'loc_dl_thanh_duoc_coc'] },
  { id: 'loc_dl_sect_hq_m1', name: 'Lục Trúc Sơn Trang', type: 'tong_mon', regionId: 'reg_dl_binh_nguyen', continentId: 'chau_dong_lam', x: 22, y: 49, qi: 1.0, danger: 1, travel: 3, desc: 'Tiểu tông ẩn giữa rừng trúc, đào tạo tán tu mới nhập môn.', res: ['w5_lm_thanh_tung_moc', 'w5_lt_thanh_van_thao'], enemies: [], accent: '#4fd1b0', connects: ['loc_dl_binh_an_thon', 'pham_nhan_thanh'] },
  { id: 'loc_dl_sect_hq_m2', name: 'Lạc Nhật Đao Phái', type: 'tong_mon', regionId: 'reg_dl_thach_coc', continentId: 'chau_dong_lam', x: 19, y: 53, qi: 1.08, danger: 2, travel: 4, desc: 'Tiểu tông thể tu và đao pháp cương mãnh phía tây.', res: ['w5_kt_thanh_thach', 'w5_kl_thanh_dong_tinh'], enemies: [], accent: '#c4a66a', connects: ['loc_dl_van_thuong_thanh', 'loc_dl_thach_gia_trang'] },
  { id: 'loc_dl_sect_hq_m3', name: 'Bích Thủy Đường', type: 'tong_mon', regionId: 'reg_dl_binh_nguyen', continentId: 'chau_dong_lam', x: 17, y: 43, qi: 1.05, danger: 1, travel: 3, desc: 'Tiểu tông thủy – mộc điều hòa, chuyên tinh chế linh tuyền.', res: ['w5_ly_suong_tuyen_thuy', 'w5_lq_thanh_linh_qua'], enemies: [], accent: '#4fd1b0', connects: ['loc_dl_ngoc_mach_ha', 'pham_nhan_thanh'] },
  { id: 'loc_dl_sect_hq_m4', name: 'Tùng Hạc Phái', type: 'tong_mon', regionId: 'reg_dl_thanh_van', continentId: 'chau_dong_lam', x: 31, y: 39, qi: 1.15, danger: 1, travel: 4, desc: 'Tiểu tông thanh tu dưỡng sinh gắn bó với Thanh Vân Phường.', res: ['w5_lt_thanh_van_thao', 'w5_lm_thanh_tung_moc'], enemies: [], accent: '#5ec99a', connects: ['loc_dl_thanh_van_phuong', 'loc_dl_bach_diep_coc'] },
  { id: 'loc_dl_sect_hq_m5', name: 'U Ảnh Các', type: 'tong_mon', regionId: 'reg_dl_u_minh', continentId: 'chau_dong_lam', x: 31, y: 63, qi: 1.2, danger: 3, travel: 5, desc: 'Tiểu tông ám đạo và độc dược hoạt động bí mật sát U Minh Lâm.', res: ['w5_lt_huyen_duong_chi', 'w5_yt_bi_lang_xa'], enemies: [], accent: '#2da687', connects: ['loc_dl_ngoc_khe_thanh', 'loc_dl_am_vu_dam'] },
  { id: 'loc_dl_sect_hq_m6', name: 'Thạch Đỉnh Tông', type: 'tong_mon', regionId: 'reg_dl_thach_coc', continentId: 'chau_dong_lam', x: 21, y: 63, qi: 1.18, danger: 2, travel: 4, desc: 'Tiểu tông thổ hệ chuyên rèn giáp và khai thác đá linh.', res: ['w5_kt_huyen_am_thach', 'w5_kt_thanh_thach'], enemies: [], accent: '#c4a66a', connects: ['loc_dl_huyen_thach_son', 'loc_dl_linh_khoang_vuc'] },
  { id: 'loc_dl_sect_hq_m7', name: 'Cổ Giản Viện', type: 'tong_mon', regionId: 'reg_dl_co_phai', continentId: 'chau_dong_lam', x: 45, y: 45, qi: 1.22, danger: 2, travel: 5, desc: 'Tiểu tông khảo cổ giải mã bia đá và tàn quyển thời Tàn Cổ.', res: ['w5_tl_dong_gian_co', 'w5_tl_tan_bi_phu'], enemies: [], accent: '#a87f31', connects: ['loc_dl_thien_co_cac_hq', 'loc_dl_co_tran_truong'] },
  // 2 Đông Lâm wild/outpost nodes
  { id: 'loc_dl_thanh_moc_lam', name: 'Thanh Mộc Cổ Lâm', type: 'rung_yeu_thu', regionId: 'reg_dl_thanh_van', continentId: 'chau_dong_lam', x: 26, y: 34, qi: 1.22, danger: 2, travel: 4, desc: 'Cánh rừng cổ thụ ngàn năm ven Thanh Mộc Đế Thành.', res: ['w5_lm_thanh_tung_moc', 'w5_lm_thiet_moc_tam', 'w5_lt_thanh_van_thao'], enemies: ['w5_m_yt_thanh_ho', 'w5_m_tv_truong_dang'], accent: '#4fd1b0', connects: ['loc_dl_thanh_moc_de_thanh', 'loc_dl_bach_thao_vien'] },
  { id: 'loc_dl_suong_tuyen_huyet', name: 'Linh Tuyền Thạch Huyệt', type: 'hang_dong', regionId: 'reg_dl_thach_coc', continentId: 'chau_dong_lam', x: 13, y: 59, qi: 1.32, danger: 3, travel: 5, desc: 'Hang đá chứa suối linh tuyền và quặng đồng tinh hiếm.', res: ['w5_ly_suong_tuyen_thuy', 'w5_kl_thanh_dong_tinh', 'w5_kt_huyen_am_thach'], enemies: ['w5_m_ht_giap_quy', 'w5_m_ht_thach_hung'], bosses: ['w5_b_thach_mach_cu_nhan'], accent: '#c4a66a', connects: ['loc_dl_van_thuong_thanh', 'loc_dl_o_thiet_mo'] },

  // =========================================================================
  // 2. BẮC HUYỀN BĂNG VỰC — Add: 1 Đại, 3 Trung, 4 Tiểu (total 2 Đại, 3 Trung, 5 Tiểu = 10!)
  //    Plus 14 sect HQs + 2 wild nodes
  // =========================================================================
  {
    id: 'loc_bh_bac_huyen_than_thanh',
    name: 'Bắc Huyền Thần Thành',
    type: 'thanh_tri',
    regionId: 'reg_bh_tuyet_son',
    continentId: 'chau_bac_huyen',
    x: 52, y: 12, qi: 2.25, danger: 3, travel: 11,
    shop: true, tp: true, urbanTier: 'dai_thanh', isMajorCity: true, hasInterContinentTeleport: true, unlockMinRealm: 2,
    economyTrait: 'Đô thành tối cao phía bắc, hội tụ đại trận liên châu và kho tàng hàn thiết toàn châu',
    factions: ['sect_bh_d1_huyen_bang', 'city_bh_bac_huyen'],
    tradeGoods: ['w5_kt_han_thiet_thach', 'w5_kl_bang_ngan_tinh', 'w5_lt_tuyet_phach_sam'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Tàng bảo'],
    res: ['w5_kt_han_thiet_thach'], enemies: [], accent: '#78b9f0',
    connects: ['loc_bh_huyen_bang_tong', 'loc_bh_bac_minh_phong', 'loc_bh_tuyet_ngan_thanh'],
  },
  {
    id: 'loc_bh_han_ngoc_thanh',
    name: 'Hàn Ngọc Thành',
    type: 'thanh_tri',
    regionId: 'reg_bh_bang_ho',
    continentId: 'chau_bac_huyen',
    x: 40, y: 26, qi: 1.85, danger: 2, travel: 10,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 2,
    economyTrait: 'Trung thành bên bờ nam Thiên Băng Hồ, giao thương băng tâm liên và thủy sản linh',
    factions: ['sect_bh_t1_bang_ho_cung'],
    tradeGoods: ['w5_lt_bang_tam_lien', 'w5_lq_bang_tinh_qua', 'w5_li_han_tinh'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Truyền tống nội châu'],
    res: ['w5_lq_bang_tinh_qua'], enemies: [], accent: '#78b9f0',
    connects: ['loc_bh_tuyet_ngan_thanh', 'loc_bh_bang_ho_bo'],
  },
  {
    id: 'loc_bh_tuyet_phong_thanh',
    name: 'Tuyết Phong Thành',
    type: 'thanh_tri',
    regionId: 'reg_bh_han_coc',
    continentId: 'chau_bac_huyen',
    x: 33, y: 18, qi: 1.9, danger: 3, travel: 11,
    shop: true, tp: false, urbanTier: 'trung_thanh', unlockMinRealm: 2,
    economyTrait: 'Thành trì phòng tuyến gió hàn, nơi rèn giáp chống lạnh và tuyển thám hiểm giả',
    factions: ['sect_bh_t2_han_phong_mon'],
    tradeGoods: ['w5_kt_huyen_am_thach', 'w5_kl_bang_ngan_tinh'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Luyện khí'],
    res: ['w5_kl_bang_ngan_tinh'], enemies: [], accent: '#5c9cd6',
    connects: ['loc_bh_han_phong_hiep', 'loc_bh_bang_gia_thon', 'loc_bh_tuyet_ngan_thanh'],
  },
  {
    id: 'loc_bh_tinh_ha_thanh',
    name: 'Tinh Hà Thành',
    type: 'thanh_tri',
    regionId: 'reg_bh_co_tich',
    continentId: 'chau_bac_huyen',
    x: 63, y: 20, qi: 2.1, danger: 3, travel: 12,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 2,
    economyTrait: 'Thành trì học giả khảo cổ cổ tích băng nguyên, mua bán tinh hà ngọc và bia văn',
    factions: ['sect_bh_d3_tinh_ha_cac'],
    tradeGoods: ['w5_kt_tinh_ha_ngoc', 'w5_tl_bang_bia_manh'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Truyền tống nội châu', 'Khảo cổ'],
    res: ['w5_kt_tinh_ha_ngoc'], enemies: [], accent: '#b7e0ff',
    connects: ['loc_bh_co_tuyet_phuong', 'loc_bh_tinh_ha_dai'],
  },
  { id: 'loc_bh_bang_khe_tran', name: 'Băng Khê Trấn', type: 'thon_tran', regionId: 'reg_bh_bang_ho', continentId: 'chau_bac_huyen', x: 45, y: 25, qi: 1.65, danger: 2, travel: 9, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 2, economyTrait: 'Thị trấn ngư dân bắt băng ngân ngư ven hồ', res: ['w5_lt_bang_tam_lien'], enemies: [], accent: '#78b9f0', connects: ['loc_bh_han_ngoc_thanh', 'loc_bh_tuyet_ngan_thanh'] },
  { id: 'loc_bh_bach_tuyet_tran', name: 'Bạch Tuyết Trấn', type: 'thon_tran', regionId: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', x: 57, y: 14, qi: 1.85, danger: 3, travel: 10, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 2, economyTrait: 'Trạm nghỉ chân lên đỉnh Bắc Minh Tuyết Sơn', res: ['w5_lt_tuyet_phach_sam'], enemies: [], accent: '#9dd2ff', connects: ['loc_bh_bac_huyen_than_thanh', 'loc_bh_tuyet_hung_linh'] },
  { id: 'loc_bh_suong_lam_tran', name: 'Sương Lâm Trấn', type: 'thon_tran', regionId: 'reg_bh_han_coc', continentId: 'chau_bac_huyen', x: 35, y: 11, qi: 1.8, danger: 3, travel: 10, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 2, economyTrait: 'Thị trấn hái sâm tuyết và bẫy dị trùng hàn hệ', res: ['w5_li_han_tinh'], enemies: [], accent: '#5c9cd6', connects: ['loc_bh_tuyet_phong_thanh', 'loc_bh_u_bang_dam'] },
  { id: 'loc_bh_vinh_bang_phuong', name: 'Vĩnh Băng Phường', type: 'phuong_thi', regionId: 'reg_bh_cam_bang', continentId: 'chau_bac_huyen', x: 46, y: 13, qi: 2.2, danger: 4, travel: 13, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 3, economyTrait: 'Tiền đồn giao dịch trước thềm Vĩnh Đống Cấm Uyên', res: ['w5_kt_han_thiet_thach'], enemies: [], accent: '#4876a8', connects: ['loc_bh_bac_huyen_than_thanh', 'loc_bh_vinh_dong_uyen'] },
  // Bắc Huyền Sect HQs (14 new + loc_bh_huyen_bang_tong existing = 15)
  { id: 'loc_bh_sect_hq_d2', name: 'Bắc Minh Thần Giáo', type: 'tong_mon', regionId: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', x: 51, y: 17, qi: 2.3, danger: 3, travel: 12, shop: true, unlockMinRealm: 2, desc: 'Đại tông Bắc Minh tu luyện thủy – băng chí hàn.', res: ['w5_ly_huyen_bang_tuy', 'w5_lt_tuyet_phach_sam'], enemies: [], accent: '#78b9f0', connects: ['loc_bh_bac_huyen_than_thanh', 'loc_bh_van_nien_bang_lam'] },
  { id: 'loc_bh_sect_hq_d3', name: 'Tinh Hà Đạo Các', type: 'tong_mon', regionId: 'reg_bh_co_tich', continentId: 'chau_bac_huyen', x: 64, y: 24, qi: 2.35, danger: 3, travel: 13, shop: true, unlockMinRealm: 2, desc: 'Đại tông trận pháp – tinh tú trấn giữ phía đông Bắc Huyền.', res: ['w5_kt_tinh_ha_ngoc', 'w5_nl_hu_khong_thiet'], enemies: [], accent: '#b7e0ff', connects: ['loc_bh_tinh_ha_thanh', 'loc_bh_bang_thanh_khuc'] },
  { id: 'loc_bh_sect_hq_t1', name: 'Băng Hồ Cung', type: 'tong_mon', regionId: 'reg_bh_bang_ho', continentId: 'chau_bac_huyen', x: 43, y: 21, qi: 2.0, danger: 3, travel: 11, shop: true, unlockMinRealm: 2, desc: 'Trung tông nữ tu ngự băng nổi danh trên Thiên Băng Hồ.', res: ['w5_lt_bang_tam_lien', 'w5_ly_huyen_bang_tuy'], enemies: [], accent: '#78b9f0', connects: ['loc_bh_han_ngoc_thanh', 'loc_bh_han_lien_dao'] },
  { id: 'loc_bh_sect_hq_t2', name: 'Hàn Phong Môn', type: 'tong_mon', regionId: 'reg_bh_han_coc', continentId: 'chau_bac_huyen', x: 38, y: 15, qi: 2.05, danger: 3, travel: 11, shop: true, unlockMinRealm: 2, desc: 'Trung tông phong – băng tung hoành giữa khe gió lạnh.', res: ['w5_kl_bang_ngan_tinh', 'w5_kt_huyen_am_thach'], enemies: [], accent: '#5c9cd6', connects: ['loc_bh_tuyet_phong_thanh', 'loc_bh_han_phong_hiep'] },
  { id: 'loc_bh_sect_hq_t3', name: 'Tuyết Kiếm Tông', type: 'tong_mon', regionId: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', x: 56, y: 19, qi: 2.15, danger: 3, travel: 12, shop: true, unlockMinRealm: 2, desc: 'Trung tông kiếm tu lấy hàn ý rèn kiếm tâm thanh lãnh.', res: ['w5_kl_bang_ngan_tinh', 'w5_kt_han_thiet_thach'], enemies: [], accent: '#9dd2ff', connects: ['loc_bh_bach_tuyet_tran', 'loc_bh_bac_minh_phong'] },
  { id: 'loc_bh_sect_hq_t4', name: 'Hàn Thiết Bảo', type: 'tong_mon', regionId: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', x: 49, y: 20, qi: 2.1, danger: 3, travel: 11, shop: true, unlockMinRealm: 2, desc: 'Trung tông luyện khí hàn thiết số một Bắc Huyền.', res: ['w5_kt_han_thiet_thach', 'w5_lm_han_sam_moc'], enemies: [], accent: '#9dd2ff', connects: ['loc_bh_huyen_bang_tong', 'loc_bh_tuyet_ngan_thanh'] },
  { id: 'loc_bh_sect_hq_t5', name: 'Sương Hồn Tông', type: 'tong_mon', regionId: 'reg_bh_han_coc', continentId: 'chau_bac_huyen', x: 32, y: 14, qi: 2.12, danger: 4, travel: 12, shop: true, unlockMinRealm: 2, desc: 'Trung tông âm dương – hồn tu nghiên cứu tàn hồn băng vực.', res: ['w5_li_han_tinh', 'w5_tl_bang_bia_manh'], enemies: [], accent: '#5c9cd6', connects: ['loc_bh_suong_lam_tran', 'loc_bh_suong_hon_dong'] },
  { id: 'loc_bh_sect_hq_m1', name: 'Lam Băng Phái', type: 'tong_mon', regionId: 'reg_bh_bang_ho', continentId: 'chau_bac_huyen', x: 46, y: 27, qi: 1.75, danger: 2, travel: 10, unlockMinRealm: 2, desc: 'Tiểu tông thủy – băng nhỏ ven hồ Thiên Băng.', res: ['w5_lq_bang_tinh_qua'], enemies: [], accent: '#78b9f0', connects: ['loc_bh_bang_khe_tran'] },
  { id: 'loc_bh_sect_hq_m2', name: 'Tuyết Liên Cốc', type: 'tong_mon', regionId: 'reg_bh_bang_ho', continentId: 'chau_bac_huyen', x: 39, y: 23, qi: 1.82, danger: 2, travel: 10, unlockMinRealm: 2, desc: 'Tiểu tông đan đạo chuyên luyện đan giải hàn độc.', res: ['w5_lt_bang_tam_lien'], enemies: [], accent: '#78b9f0', connects: ['loc_bh_han_ngoc_thanh'] },
  { id: 'loc_bh_sect_hq_m3', name: 'Hàn Lang Bang', type: 'tong_mon', regionId: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', x: 58, y: 16, qi: 1.9, danger: 3, travel: 11, unlockMinRealm: 2, desc: 'Tiểu tông ngự thú huấn luyện tuyết lang và băng hùng.', res: ['w5_yt_bang_giap_phien'], enemies: [], accent: '#9dd2ff', connects: ['loc_bh_bach_tuyet_tran'] },
  { id: 'loc_bh_sect_hq_m4', name: 'Ngọc Sương Đường', type: 'tong_mon', regionId: 'reg_bh_han_coc', continentId: 'chau_bac_huyen', x: 37, y: 12, qi: 1.88, danger: 3, travel: 11, unlockMinRealm: 2, desc: 'Tiểu tông phù đạo khắc băng phù bảo hộ thợ săn.', res: ['w5_li_han_tinh'], enemies: [], accent: '#5c9cd6', connects: ['loc_bh_suong_lam_tran'] },
  { id: 'loc_bh_sect_hq_m5', name: 'Cô Nguyệt Am', type: 'tong_mon', regionId: 'reg_bh_co_tich', continentId: 'chau_bac_huyen', x: 61, y: 27, qi: 1.95, danger: 3, travel: 12, unlockMinRealm: 2, desc: 'Tiểu tông tĩnh tu theo tâm pháp thanh quang lạnh lẽo.', res: ['w5_kt_tinh_ha_ngoc'], enemies: [], accent: '#b7e0ff', connects: ['loc_bh_tinh_ha_thanh'] },
  { id: 'loc_bh_sect_hq_m6', name: 'Huyền Cổ Phái', type: 'tong_mon', regionId: 'reg_bh_co_tich', continentId: 'chau_bac_huyen', x: 58, y: 22, qi: 2.0, danger: 3, travel: 12, unlockMinRealm: 2, desc: 'Tiểu tông lưu giữ bí pháp khai quật cổ thành băng.', res: ['w5_tl_bang_bia_manh'], enemies: [], accent: '#b7e0ff', connects: ['loc_bh_co_tuyet_phuong'] },
  { id: 'loc_bh_sect_hq_m7', name: 'Trấn Uyên Vệ', type: 'tong_mon', regionId: 'reg_bh_cam_bang', continentId: 'chau_bac_huyen', x: 44, y: 9, qi: 2.25, danger: 4, travel: 14, unlockMinRealm: 3, desc: 'Tiểu tông thể tu kiên cường canh gác lối vào Vĩnh Đống.', res: ['w5_kt_han_thiet_thach'], enemies: [], accent: '#4876a8', connects: ['loc_bh_vinh_bang_phuong'] },
  // 2 Bắc Huyền wild nodes
  { id: 'loc_bh_han_tuyet_mo', name: 'Hàn Thiết Tuyết Quật', type: 'hang_dong', regionId: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', x: 53, y: 21, qi: 2.18, danger: 4, travel: 12, unlockMinRealm: 2, desc: 'Hầm mỏ băng giàu Hàn Thiết Thạch và Băng Ngân Tinh.', res: ['w5_kt_han_thiet_thach', 'w5_kl_bang_ngan_tinh', 'w5_li_han_tinh'], enemies: ['w5_m_ht_bang_nguyen_hung', 'w5_m_th_bang_khoi_loi'], accent: '#9dd2ff', connects: ['loc_bh_sect_hq_t4', 'loc_bh_tuyet_hung_linh'] },
  { id: 'loc_bh_tinh_quang_ho', name: 'Tinh Quang Băng Trì', type: 'linh_mach', regionId: 'reg_bh_co_tich', continentId: 'chau_bac_huyen', x: 66, y: 22, qi: 2.42, danger: 5, travel: 14, unlockMinRealm: 3, desc: 'Hồ nhỏ phản chiếu tinh tú cổ đại, nguồn Tinh Hà Ngọc dồi dào.', res: ['w5_kt_tinh_ha_ngoc', 'w5_nl_hu_khong_thiet', 'w5_ly_huyen_bang_tuy'], enemies: ['w5_m_di_huyen_bang_linh', 'w5_m_hn_tuyet_vu_linh'], bosses: ['w5_b_bac_huyen_dien_chu'], accent: '#b7e0ff', connects: ['loc_bh_sect_hq_d3', 'loc_bh_tinh_ha_dai'] },

  // =========================================================================
  // 3. NAM VIÊM HỎA VỰC — Add: 1 Đại, 3 Trung, 4 Tiểu (total 2 Đại, 3 Trung, 5 Tiểu = 10!)
  //    Plus 14 sect HQs + 2 wild nodes
  // =========================================================================
  {
    id: 'loc_nv_xich_viem_do_thanh',
    name: 'Xích Viêm Đô Thành',
    type: 'thanh_tri',
    regionId: 'reg_nv_hoa_son',
    continentId: 'chau_nam_viem',
    x: 53, y: 71, qi: 2.45, danger: 3, travel: 12,
    shop: true, tp: true, urbanTier: 'dai_thanh', isMajorCity: true, hasInterContinentTeleport: true, unlockMinRealm: 2,
    economyTrait: 'Thánh đô hỏa hệ xây quanh miệng núi lửa tĩnh, sở hữu đại trận liên châu thứ hai của Nam Viêm',
    factions: ['sect_nv_d1_xich_viem', 'city_nv_xich_viem'],
    tradeGoods: ['w5_lt_viem_long_thao', 'w5_kt_xich_nang_thach', 'w5_kl_xich_kim_can'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Đan – Khí hội'],
    res: ['w5_kt_xich_nang_thach'], enemies: [], accent: '#df6464',
    connects: ['loc_nv_xich_viem_tong', 'loc_nv_oc_dao_thanh', 'loc_nv_luyen_khi_coc'],
  },
  {
    id: 'loc_nv_dan_hoa_thanh',
    name: 'Đan Hỏa Thành',
    type: 'thanh_tri',
    regionId: 'reg_nv_hoa_son',
    continentId: 'chau_nam_viem',
    x: 47, y: 77, qi: 2.15, danger: 3, travel: 11,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 2,
    economyTrait: 'Thành phố đan sư tấp nập với hàng trăm địa hỏa đan phòng cho thuê',
    factions: ['sect_nv_d2_phan_thien_dan'],
    tradeGoods: ['w5_lt_viem_long_thao', 'w5_lm_phu_tang_chi', 'w5_dh_dia_mach_tinh_hoa'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Luyện đan', 'Truyền tống nội châu'],
    res: ['w5_dh_dia_mach_tinh_hoa'], enemies: [], accent: '#e59a54',
    connects: ['loc_nv_xich_viem_do_thanh', 'loc_nv_phan_thien_dinh'],
  },
  {
    id: 'loc_nv_dung_tinh_thanh',
    name: 'Dung Tinh Thành',
    type: 'thanh_tri',
    regionId: 'reg_nv_dung_nham',
    continentId: 'chau_nam_viem',
    x: 61, y: 80, qi: 2.25, danger: 4, travel: 13,
    shop: true, tp: false, urbanTier: 'trung_thanh', unlockMinRealm: 3,
    economyTrait: 'Thành trì xây trên nền đá bazan, chuyên khai thác dị hỏa và xích kim',
    factions: ['sect_nv_t2_thanh_lien_coc'],
    tradeGoods: ['w5_dh_thanh_lien_tinh_hoa', 'w5_kl_xich_kim_can'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Luyện khí'],
    res: ['w5_kl_xich_kim_can'], enemies: [], accent: '#cf4830',
    connects: ['loc_nv_dung_nham_ha', 'loc_nv_hoa_nguc_tran'],
  },
  {
    id: 'loc_nv_doc_trach_thanh',
    name: 'Vạn Dược Độc Thành',
    type: 'thanh_tri',
    regionId: 'reg_nv_doc_chuong',
    continentId: 'chau_nam_viem',
    x: 42, y: 85, qi: 2.05, danger: 4, travel: 12,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 3,
    economyTrait: 'Trung thành chướng khí buôn bán cả độc dược lẫn linh đan giải độc bậc cao',
    factions: ['sect_nv_d3_van_doc', 'clan_nv_doc_co'],
    tradeGoods: ['w5_lt_xich_huyet_dang', 'w5_yt_doc_nang_trung', 'w5_dh_u_minh_quy_hoa'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Giải độc', 'Truyền tống nội châu'],
    res: ['w5_yt_doc_nang_trung'], enemies: [], accent: '#8d6e63',
    connects: ['loc_nv_doc_gia_bao', 'loc_nv_chuong_khi_dam'],
  },
  { id: 'loc_nv_xich_sa_tran', name: 'Xích Sa Trấn', type: 'thon_tran', regionId: 'reg_nv_sa_mac', continentId: 'chau_nam_viem', x: 35, y: 80, qi: 1.65, danger: 3, travel: 10, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 2, economyTrait: 'Trấn nhỏ ven biên sa mạc đón thương đội từ Đông Lâm', res: ['w5_lq_chu_duong_tao'], enemies: [], accent: '#e59a54', connects: ['loc_nv_oc_dao_thanh', 'loc_nv_xich_hat_vuc'] },
  { id: 'loc_nv_hoa_thach_tran', name: 'Hỏa Thạch Trấn', type: 'thon_tran', regionId: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', x: 55, y: 76, qi: 1.85, danger: 3, travel: 11, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 2, economyTrait: 'Thị trấn thợ mỏ khai thác Xích Năng Thạch', res: ['w5_kt_xich_nang_thach'], enemies: [], accent: '#df6464', connects: ['loc_nv_xich_viem_do_thanh', 'loc_nv_phu_tang_lam'] },
  { id: 'loc_nv_chuong_duoc_tran', name: 'Chướng Dược Trấn', type: 'thon_tran', regionId: 'reg_nv_doc_chuong', continentId: 'chau_nam_viem', x: 37, y: 89, qi: 1.88, danger: 4, travel: 12, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 3, economyTrait: 'Thị trấn thu mua xà đan và thảo dược độc', res: ['w5_lt_xich_huyet_dang'], enemies: [], accent: '#8d6e63', connects: ['loc_nv_doc_trach_thanh', 'loc_nv_van_xa_coc'] },
  { id: 'loc_nv_cuu_u_phuong', name: 'Tro Tàn Phường', type: 'phuong_thi', regionId: 'reg_nv_cam_hoa', continentId: 'chau_nam_viem', x: 55, y: 88, qi: 2.55, danger: 5, travel: 15, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 4, economyTrait: 'Trạm giao dịch mạo hiểm giả sát ranh giới Cửu U Hỏa Vực', res: ['w5_dh_kim_o_tan_diem'], enemies: [], accent: '#9e2a2b', connects: ['loc_nv_dung_tinh_thanh', 'loc_nv_cuu_u_hoa_vuc'] },
  // Nam Viêm Sect HQs (14 new + loc_nv_xich_viem_tong existing = 15)
  { id: 'loc_nv_sect_hq_d2', name: 'Phần Thiên Đan Tông', type: 'tong_mon', regionId: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', x: 49, y: 72, qi: 2.4, danger: 3, travel: 12, shop: true, unlockMinRealm: 2, desc: 'Đại tông đan đạo hàng đầu Nam Viêm.', res: ['w5_lt_viem_long_thao', 'w5_dh_dia_mach_tinh_hoa'], enemies: [], accent: '#df6464', connects: ['loc_nv_dan_hoa_thanh', 'loc_nv_xich_viem_do_thanh'] },
  { id: 'loc_nv_sect_hq_d3', name: 'Vạn Độc Thánh Giáo', type: 'tong_mon', regionId: 'reg_nv_doc_chuong', continentId: 'chau_nam_viem', x: 44, y: 90, qi: 2.42, danger: 5, travel: 14, shop: true, unlockMinRealm: 3, desc: 'Đại tông ma đạo thao túng cổ trùng và ngũ sắc chướng khí.', res: ['w5_yt_doc_nang_trung', 'w5_dh_u_minh_quy_hoa'], enemies: [], accent: '#8d6e63', connects: ['loc_nv_doc_trach_thanh', 'loc_nv_quy_hoa_linh'] },
  { id: 'loc_nv_sect_hq_t1', name: 'Hỏa Lô Luyện Khí Tông', type: 'tong_mon', regionId: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', x: 52, y: 76, qi: 2.2, danger: 3, travel: 12, shop: true, unlockMinRealm: 2, desc: 'Trung tông luyện khí tận dụng địa mạch dung nham.', res: ['w5_kl_xich_kim_can', 'w5_kt_xich_nang_thach'], enemies: [], accent: '#df6464', connects: ['loc_nv_hoa_thach_tran', 'loc_nv_luyen_khi_coc'] },
  { id: 'loc_nv_sect_hq_t2', name: 'Thanh Liên Hỏa Cốc', type: 'tong_mon', regionId: 'reg_nv_dung_nham', continentId: 'chau_nam_viem', x: 60, y: 84, qi: 2.35, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Trung tông nghiên cứu dị hỏa thanh liên và trận hỏa.', res: ['w5_dh_thanh_lien_tinh_hoa', 'w5_lq_dia_hoa_dao'], enemies: [], accent: '#cf4830', connects: ['loc_nv_dung_tinh_thanh', 'loc_nv_thanh_lien_hoa_tri'] },
  { id: 'loc_nv_sect_hq_t3', name: 'Xích Sa Kiếm Phái', type: 'tong_mon', regionId: 'reg_nv_sa_mac', continentId: 'chau_nam_viem', x: 36, y: 76, qi: 2.0, danger: 3, travel: 11, shop: true, unlockMinRealm: 2, desc: 'Trung tông kiếm tu sa mạc với kiếm pháp nhanh như bão cát.', res: ['w5_li_xich_tinh', 'w5_lq_chu_duong_tao'], enemies: [], accent: '#e59a54', connects: ['loc_nv_xich_sa_tran', 'loc_nv_van_tinh_sa'] },
  { id: 'loc_nv_sect_hq_t4', name: 'Viêm Đế Hộ Điện', type: 'tong_mon', regionId: 'reg_nv_dung_nham', continentId: 'chau_nam_viem', x: 56, y: 81, qi: 2.3, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Trung tông giữ truyền thừa Viêm Đế Cổ Điện.', res: ['w5_tl_hoa_van_thach', 'w5_tl_dong_gian_co'], enemies: [], accent: '#f2b866', connects: ['loc_nv_viem_de_dien', 'loc_nv_dung_tinh_thanh'] },
  { id: 'loc_nv_sect_hq_t5', name: 'Xà Vương Động', type: 'tong_mon', regionId: 'reg_nv_doc_chuong', continentId: 'chau_nam_viem', x: 39, y: 86, qi: 2.15, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Trung tông ngự thú nuôi độc xà và rết ngàn chân.', res: ['w5_yt_doc_nang_trung', 'w5_lt_xich_huyet_dang'], enemies: [], accent: '#8d6e63', connects: ['loc_nv_chuong_duoc_tran', 'loc_nv_doc_trach_thanh'] },
  { id: 'loc_nv_sect_hq_m1', name: 'Hồng Sa Bang', type: 'tong_mon', regionId: 'reg_nv_sa_mac', continentId: 'chau_nam_viem', x: 40, y: 80, qi: 1.72, danger: 3, travel: 10, unlockMinRealm: 2, desc: 'Tiểu tông hộ tống thương đội xuyên hoang mạc.', res: ['w5_lq_chu_duong_tao'], enemies: [], accent: '#e59a54', connects: ['loc_nv_oc_dao_thanh'] },
  { id: 'loc_nv_sect_hq_m2', name: 'Chu Dương Dược Phái', type: 'tong_mon', regionId: 'reg_nv_sa_mac', continentId: 'chau_nam_viem', x: 34, y: 83, qi: 1.78, danger: 3, travel: 10, unlockMinRealm: 2, desc: 'Tiểu tông trồng Chu Dương Tảo quanh mạch nước ngầm.', res: ['w5_lq_chu_duong_tao'], enemies: [], accent: '#e59a54', connects: ['loc_nv_xich_sa_tran'] },
  { id: 'loc_nv_sect_hq_m3', name: 'Xích Tang Đường', type: 'tong_mon', regionId: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', x: 54, y: 78, qi: 1.9, danger: 3, travel: 11, unlockMinRealm: 2, desc: 'Tiểu tông giữ rừng dâu lửa Xích Tang.', res: ['w5_lm_phu_tang_chi'], enemies: [], accent: '#df6464', connects: ['loc_nv_hoa_thach_tran'] },
  { id: 'loc_nv_sect_hq_m4', name: 'Viêm Thể Môn', type: 'tong_mon', regionId: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', x: 46, y: 74, qi: 2.0, danger: 3, travel: 11, unlockMinRealm: 2, desc: 'Tiểu tông thể tu tôi luyện nhục thân giữa hơi nóng núi lửa.', res: ['w5_kl_xich_kim_can'], enemies: [], accent: '#df6464', connects: ['loc_nv_dan_hoa_thanh'] },
  { id: 'loc_nv_sect_hq_m5', name: 'Dung Nham Trận Quán', type: 'tong_mon', regionId: 'reg_nv_dung_nham', continentId: 'chau_nam_viem', x: 63, y: 82, qi: 2.15, danger: 4, travel: 13, unlockMinRealm: 3, desc: 'Tiểu tông trận pháp chế tạo phù tránh hỏa và trận giữ nhiệt.', res: ['w5_dh_dia_mach_tinh_hoa'], enemies: [], accent: '#cf4830', connects: ['loc_nv_dung_tinh_thanh'] },
  { id: 'loc_nv_sect_hq_m6', name: 'Quỷ Hỏa Am', type: 'tong_mon', regionId: 'reg_nv_doc_chuong', continentId: 'chau_nam_viem', x: 43, y: 92, qi: 2.1, danger: 4, travel: 13, unlockMinRealm: 3, desc: 'Tiểu tông ma đạo thu thập âm hỏa từ đầm chướng.', res: ['w5_dh_u_minh_quy_hoa'], enemies: [], accent: '#8d6e63', connects: ['loc_nv_chuong_duoc_tran'] },
  { id: 'loc_nv_sect_hq_m7', name: 'Hỏa Ô Giáo', type: 'tong_mon', regionId: 'reg_nv_cam_hoa', continentId: 'chau_nam_viem', x: 56, y: 90, qi: 2.6, danger: 5, travel: 15, unlockMinRealm: 4, desc: 'Tiểu tông sùng bái Kim Ô cổ đại ngay rìa Cửu U.', res: ['w5_dh_kim_o_tan_diem'], enemies: [], accent: '#9e2a2b', connects: ['loc_nv_cuu_u_phuong'] },
  // 2 Nam Viêm wild nodes
  { id: 'loc_nv_xich_kim_mo', name: 'Xích Kim Hỏa Khoáng', type: 'hang_dong', regionId: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', x: 57, y: 73, qi: 2.32, danger: 4, travel: 12, unlockMinRealm: 2, desc: 'Mỏ Xích Kim nằm sâu trong sườn núi lửa phía đông.', res: ['w5_kl_xich_kim_can', 'w5_kt_xich_nang_thach', 'w5_li_xich_tinh'], enemies: ['w5_m_yt_xich_diem_sieu', 'w5_m_ht_hoa_viem_sieu'], accent: '#df6464', connects: ['loc_nv_hoa_thach_tran', 'loc_nv_xich_viem_do_thanh'] },
  { id: 'loc_nv_hoa_lien_coc', name: 'Hỏa Liên Thâm Cốc', type: 'thien_tai_bao', regionId: 'reg_nv_dung_nham', continentId: 'chau_nam_viem', x: 62, y: 78, qi: 2.68, danger: 5, travel: 14, unlockMinRealm: 3, desc: 'Hẻm núi nóng rực sản sinh Địa Hỏa Đào và Thanh Liên Tinh Hoa.', res: ['w5_dh_thanh_lien_tinh_hoa', 'w5_lq_dia_hoa_dao', 'w5_yt_hoa_ky_lan_giac'], enemies: ['w5_m_di_dung_nham_ky', 'w5_m_th_hoa_giap_ve'], bosses: ['w5_b_xich_viem_co_long'], accent: '#cf4830', connects: ['loc_nv_dung_tinh_thanh', 'loc_nv_thanh_lien_hoa_tri'] },

  // =========================================================================
  // 4. TÂY KIM CHIẾN KHƯ — Add: 1 Đại, 2 Trung, 3 Tiểu (total 2 Đại, 3 Trung, 5 Tiểu = 10!)
  //    Plus 15 sect HQs + 2 wild nodes
  // =========================================================================
  {
    id: 'loc_tk_thiet_thien_de_thanh',
    name: 'Thiết Thiên Đế Thành',
    type: 'thanh_tri',
    regionId: 'reg_tk_thiet_linh',
    continentId: 'chau_tay_kim',
    x: 24, y: 74, qi: 2.48, danger: 3, travel: 12,
    shop: true, tp: true, urbanTier: 'dai_thanh', isMajorCity: true, hasInterContinentTeleport: true, unlockMinRealm: 3,
    economyTrait: 'Đô thành công nghiệp luyện khí lớn nhất Tây Kim, đặt đại trận truyền tống liên châu thứ hai',
    factions: ['sect_tk_d3_thien_co', 'city_tk_thiet_thien'],
    tradeGoods: ['w5_kl_o_thiet_tinh', 'w5_kl_xich_kim_can', 'w5_li_kim_cuong_tinh'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Thần binh các'],
    res: ['w5_kl_o_thiet_tinh'], enemies: [], accent: '#b0a695',
    connects: ['loc_tk_than_binh_phuong', 'loc_tk_huyen_thiet_dinh', 'loc_tk_kiem_tong'],
  },
  {
    id: 'loc_tk_kim_phong_thanh',
    name: 'Kim Phong Thành',
    type: 'thanh_tri',
    regionId: 'reg_tk_kiem_khau',
    continentId: 'chau_tay_kim',
    x: 9, y: 65, qi: 2.32, danger: 4, travel: 12,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 3,
    economyTrait: 'Trung thành trên sườn đồi kiếm khí, tụ điểm tỷ thí và mua bán kiếm tinh',
    factions: ['sect_tk_d1_van_kiem'],
    tradeGoods: ['w5_lt_kim_phong_cuc', 'w5_kt_kiem_tinh_thach'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Luận kiếm', 'Truyền tống nội châu'],
    res: ['w5_lt_kim_phong_cuc'], enemies: [], accent: '#d4a853',
    connects: ['loc_tk_van_kiem_khau', 'loc_tk_phong_kim_coc'],
  },
  {
    id: 'loc_tk_co_xa_thanh',
    name: 'Cơ Xảo Thành',
    type: 'thanh_tri',
    regionId: 'reg_tk_co_dien',
    continentId: 'chau_tay_kim',
    x: 24, y: 58, qi: 2.45, danger: 4, travel: 13,
    shop: true, tp: false, urbanTier: 'trung_thanh', unlockMinRealm: 3,
    economyTrait: 'Thành trì cơ quan và khôi lỗi, trung tâm chế tạo trận bàn chiến đấu',
    factions: ['sect_tk_t3_co_quan_mon'],
    tradeGoods: ['w5_kl_tinh_than_kim', 'w5_nl_hu_khong_thiet'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Cơ quan – Trận pháp'],
    res: ['w5_kl_tinh_than_kim'], enemies: [], accent: '#e8c474',
    connects: ['loc_tk_linh_van_tran', 'loc_tk_thien_co_tong'],
  },
  { id: 'loc_tk_kiem_khau_tran', name: 'Đoạn Kiếm Trấn', type: 'thon_tran', regionId: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', x: 15, y: 60, qi: 2.15, danger: 3, travel: 11, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 3, economyTrait: 'Thị trấn thợ mài và săn kiếm tinh ven đồi kiếm', res: ['w5_kt_kiem_tinh_thach'], enemies: [], accent: '#d4a853', connects: ['loc_tk_kiem_tong', 'loc_tk_kiem_bi_di_tich'] },
  { id: 'loc_tk_thiet_mo_tran', name: 'Thiết Mỏ Trấn', type: 'thon_tran', regionId: 'reg_tk_thiet_linh', continentId: 'chau_tay_kim', x: 18, y: 76, qi: 2.18, danger: 4, travel: 12, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 3, economyTrait: 'Thị trấn công nhân khoáng mạch Huyền Thiết Lĩnh', res: ['w5_kl_o_thiet_tinh'], enemies: [], accent: '#b0a695', connects: ['loc_tk_thiet_thien_de_thanh', 'loc_tk_kim_tuc_quat'] },
  { id: 'loc_tk_chien_hon_phuong', name: 'Chiến Hồn Phường', type: 'phuong_thi', regionId: 'reg_tk_huyet_chien', continentId: 'chau_tay_kim', x: 13, y: 79, qi: 2.45, danger: 5, travel: 14, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 4, economyTrait: 'Phường thị mạo hiểm sát Cổ Huyết Bình Nguyên', res: ['w5_yt_ma_huyet_tinh'], enemies: [], accent: '#a63a3a', connects: ['loc_tk_ma_phong_linh', 'loc_tk_huyet_chien_binh'] },
  // Tây Kim Sect HQs (15 new!)
  { id: 'loc_tk_sect_hq_d1', name: 'Vạn Kiếm Thánh Tông', type: 'tong_mon', regionId: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', x: 11, y: 63, qi: 2.7, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Đại tông kiếm đạo tối cao của Tây Kim Chiến Khư.', res: ['w5_kt_kiem_tinh_thach', 'w5_tl_kiem_bi_tan_van'], enemies: [], accent: '#d4a853', connects: ['loc_tk_kim_phong_thanh', 'loc_tk_van_kiem_khau'] },
  { id: 'loc_tk_sect_hq_d2', name: 'Trảm Ma Chiến Điện', type: 'tong_mon', regionId: 'reg_tk_huyet_chien', continentId: 'chau_tay_kim', x: 11, y: 74, qi: 2.72, danger: 5, travel: 14, shop: true, unlockMinRealm: 3, desc: 'Đại tông thể tu – chiến tu canh giữ chiến trường cổ.', res: ['w5_kl_huyen_loi_kim', 'w5_lt_xich_huyet_dang'], enemies: [], accent: '#a63a3a', connects: ['loc_tk_ma_phong_linh', 'loc_tk_loi_hon_vuc'] },
  { id: 'loc_tk_sect_hq_d3', name: 'Thiên Cơ Cổ Tông', type: 'tong_mon', regionId: 'reg_tk_co_dien', continentId: 'chau_tay_kim', x: 25, y: 62, qi: 2.78, danger: 5, travel: 14, shop: true, unlockMinRealm: 3, desc: 'Đại tông cơ quan, khôi lỗi và đại trận cổ Tây Kim.', res: ['w5_nl_hu_khong_thiet', 'w5_kl_tinh_than_kim'], enemies: [], accent: '#e8c474', connects: ['loc_tk_co_xa_thanh', 'loc_tk_thiet_thien_de_thanh'] },
  { id: 'loc_tk_sect_hq_t1', name: 'Bạch Kim Kiếm Các', type: 'tong_mon', regionId: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', x: 14, y: 64, qi: 2.5, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Trung tông kiếm tu theo đuổi sát phạt tinh thuần.', res: ['w5_kl_tinh_than_kim'], enemies: [], accent: '#d4a853', connects: ['loc_tk_kiem_khau_tran'] },
  { id: 'loc_tk_sect_hq_t2', name: 'Thần Thiết Môn', type: 'tong_mon', regionId: 'reg_tk_thiet_linh', continentId: 'chau_tay_kim', x: 22, y: 71, qi: 2.45, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Trung tông rèn trọng binh và pháp bảo phòng ngự.', res: ['w5_kl_o_thiet_tinh', 'w5_lq_kim_cuong_hach'], enemies: [], accent: '#b0a695', connects: ['loc_tk_thiet_thien_de_thanh'] },
  { id: 'loc_tk_sect_hq_t3', name: 'Cơ Quan Thánh Môn', type: 'tong_mon', regionId: 'reg_tk_co_dien', continentId: 'chau_tay_kim', x: 23, y: 55, qi: 2.58, danger: 4, travel: 13, shop: true, unlockMinRealm: 3, desc: 'Trung tông chế tạo khôi lỗi chiến đấu và trận bàn.', res: ['w5_nl_hu_khong_thiet'], enemies: [], accent: '#e8c474', connects: ['loc_tk_co_xa_thanh'] },
  { id: 'loc_tk_sect_hq_t4', name: 'Huyết Sát Ma Tông', type: 'tong_mon', regionId: 'reg_tk_huyet_chien', continentId: 'chau_tay_kim', x: 8, y: 78, qi: 2.65, danger: 5, travel: 15, shop: true, unlockMinRealm: 4, desc: 'Trung tông ma đạo hấp thu sát khí chiến trường cổ.', res: ['w5_yt_ma_huyet_tinh', 'w5_dh_u_minh_quy_hoa'], enemies: [], accent: '#a63a3a', connects: ['loc_tk_chien_hon_phuong'] },
  { id: 'loc_tk_sect_hq_t5', name: 'Lôi Thiết Tông', type: 'tong_mon', regionId: 'reg_tk_huyet_chien', continentId: 'chau_tay_kim', x: 16, y: 73, qi: 2.55, danger: 4, travel: 14, shop: true, unlockMinRealm: 3, desc: 'Trung tông lôi tu – kim tu trấn áp hẻm Lôi Hồn.', res: ['w5_kl_huyen_loi_kim', 'w5_li_loi_tinh'], enemies: [], accent: '#a63a3a', connects: ['loc_tk_ma_phong_linh', 'loc_tk_loi_hon_vuc'] },
  { id: 'loc_tk_sect_hq_m1', name: 'Kim Cương Viện', type: 'tong_mon', regionId: 'reg_tk_thiet_linh', continentId: 'chau_tay_kim', x: 19, y: 79, qi: 2.3, danger: 3, travel: 12, unlockMinRealm: 3, desc: 'Tiểu tông thể tu tôi luyện Kim Cương Bất Hoại.', res: ['w5_lq_kim_cuong_hach'], enemies: [], accent: '#b0a695', connects: ['loc_tk_thiet_mo_tran'] },
  { id: 'loc_tk_sect_hq_m2', name: 'Lạc Phong Kiếm Phái', type: 'tong_mon', regionId: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', x: 7, y: 61, qi: 2.35, danger: 4, travel: 13, unlockMinRealm: 3, desc: 'Tiểu tông phong – kiếm tốc chiến phía tây.', res: ['w5_lt_kim_phong_cuc'], enemies: [], accent: '#d4a853', connects: ['loc_tk_kim_phong_thanh'] },
  { id: 'loc_tk_sect_hq_m3', name: 'Tàn Kiếm Đường', type: 'tong_mon', regionId: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', x: 16, y: 57, qi: 2.32, danger: 3, travel: 12, unlockMinRealm: 3, desc: 'Tiểu tông chuyên phục chế cổ kiếm gãy.', res: ['w5_tl_kiem_bi_tan_van'], enemies: [], accent: '#d4a853', connects: ['loc_tk_kiem_khau_tran'] },
  { id: 'loc_tk_sect_hq_m4', name: 'Ô Thiết Lò', type: 'tong_mon', regionId: 'reg_tk_thiet_linh', continentId: 'chau_tay_kim', x: 26, y: 76, qi: 2.28, danger: 3, travel: 12, unlockMinRealm: 3, desc: 'Tiểu tông rèn khí dân dụng và hộ giáp tu sĩ.', res: ['w5_kl_o_thiet_tinh'], enemies: [], accent: '#b0a695', connects: ['loc_tk_thiet_thien_de_thanh'] },
  { id: 'loc_tk_sect_hq_m5', name: 'Vạn Cốt Phái', type: 'tong_mon', regionId: 'reg_tk_huyet_chien', continentId: 'chau_tay_kim', x: 14, y: 82, qi: 2.52, danger: 5, travel: 14, unlockMinRealm: 4, desc: 'Tiểu tông ma đạo luyện chế cốt khôi lỗi.', res: ['w5_dh_u_minh_quy_hoa'], enemies: [], accent: '#a63a3a', connects: ['loc_tk_chien_hon_phuong'] },
  { id: 'loc_tk_sect_hq_m6', name: 'Tinh Quang Quán', type: 'tong_mon', regionId: 'reg_tk_co_dien', continentId: 'chau_tay_kim', x: 26, y: 56, qi: 2.5, danger: 4, travel: 13, unlockMinRealm: 3, desc: 'Tiểu tông phù đạo khắc trận văn phòng hộ.', res: ['w5_kl_tinh_than_kim'], enemies: [], accent: '#e8c474', connects: ['loc_tk_co_xa_thanh'] },
  { id: 'loc_tk_sect_hq_m7', name: 'Trảm Tiên Tiền Trạm', type: 'tong_mon', regionId: 'reg_tk_cam_vuc', continentId: 'chau_tay_kim', x: 6, y: 53, qi: 2.95, danger: 6, travel: 17, unlockMinRealm: 5, desc: 'Tiểu tông ẩn cư canh ranh giới Trảm Tiên Cấm Vực.', res: ['w5_kl_tien_thiet_mau'], enemies: [], accent: '#f2d99b', connects: ['loc_tk_tram_tien_vuc'] },
  // 2 Tây Kim wild nodes
  { id: 'loc_tk_thiet_khoang_vuc', name: 'Kim Cương Khoáng Uyên', type: 'hang_dong', regionId: 'reg_tk_thiet_linh', continentId: 'chau_tay_kim', x: 21, y: 78, qi: 2.52, danger: 5, travel: 13, unlockMinRealm: 3, desc: 'Hố mỏ kim loại sâu hun hút giàu Kim Cương Tinh và Ô Thiết.', res: ['w5_li_kim_cuong_tinh', 'w5_kl_o_thiet_tinh', 'w5_lq_kim_cuong_hach'], enemies: ['w5_m_ht_kim_cuong_te', 'w5_m_dt_kim_tuc_trung'], bosses: ['w5_b_thiet_linh_de_cuong'], accent: '#b0a695', connects: ['loc_tk_thiet_mo_tran', 'loc_tk_kim_tuc_quat'] },
  { id: 'loc_tk_co_chien_khe', name: 'Vạn Kiếm Hạp Cốc', type: 'chien_truong_co', regionId: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', x: 10, y: 69, qi: 2.68, danger: 6, travel: 14, unlockMinRealm: 4, desc: 'Khe núi lưu giữ vô số tàn kiếm sắc bén và kiếm hồn lang thang.', res: ['w5_kt_kiem_tinh_thach', 'w5_tl_kiem_bi_tan_van', 'w5_kl_tinh_than_kim'], enemies: ['w5_m_hn_kiem_linh_tan', 'w5_m_th_kiem_khoi_loi'], bosses: ['w5_b_van_kiem_kiem_hon'], accent: '#d4a853', connects: ['loc_tk_kim_phong_thanh', 'loc_tk_van_kiem_khau'] },

  // =========================================================================
  // 5. THƯƠNG HẢI VÔ BIÊN — Add: 1 Đại, 3 Trung, 3 Tiểu (total 2 Đại, 3 Trung, 5 Tiểu = 10!)
  //    Plus 15 sect HQs + 2 wild nodes
  // =========================================================================
  {
    id: 'loc_th_thuong_hai_de_cang',
    name: 'Thương Hải Đế Cảng',
    type: 'thanh_tri',
    regionId: 'reg_th_san_ho',
    continentId: 'chau_thuong_hai',
    x: 84, y: 58, qi: 2.95, danger: 4, travel: 16,
    shop: true, tp: true, urbanTier: 'dai_thanh', isMajorCity: true, hasInterContinentTeleport: true, unlockMinRealm: 4,
    economyTrait: 'Hải đô huy hoàng xây trên rạn san hô vạn năm, đặt đại trận truyền tống liên châu thứ hai của Thương Hải',
    factions: ['sect_th_d2_san_ho_de', 'city_th_de_cang'],
    tradeGoods: ['w5_lq_huyen_hai_chau_qua', 'w5_ly_bich_hai_tuy', 'w5_nl_long_hon_thach'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đấu giá', 'Truyền tống liên châu', 'Hải cảng'],
    res: ['w5_lq_huyen_hai_chau_qua'], enemies: [], accent: '#48cae4',
    connects: ['loc_th_van_tinh_cang', 'loc_th_luu_ly_cung', 'loc_th_giao_nhan_tran'],
  },
  {
    id: 'loc_th_loi_dao_thanh',
    name: 'Lôi Đảo Thành',
    type: 'thanh_tri',
    regionId: 'reg_th_bao_phong',
    continentId: 'chau_thuong_hai',
    x: 75, y: 36, qi: 2.85, danger: 5, travel: 16,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 4,
    economyTrait: 'Thành đảo dựng bằng lôi kích mộc, trung tâm buôn lôi tinh và đan kháng lôi kiếp',
    factions: ['sect_th_d3_loi_hai_dien'],
    tradeGoods: ['w5_lq_loi_van_qua', 'w5_li_loi_tinh', 'w5_kl_huyen_loi_kim'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Kháng lôi', 'Truyền tống nội châu'],
    res: ['w5_li_loi_tinh'], enemies: [], accent: '#a78bfa',
    connects: ['loc_th_van_tinh_cang', 'loc_th_loi_bao_vuc', 'loc_th_loi_kich_dao'],
  },
  {
    id: 'loc_th_hai_tinh_thanh',
    name: 'Hải Tinh Thành',
    type: 'thanh_tri',
    regionId: 'reg_th_quan_dao',
    continentId: 'chau_thuong_hai',
    x: 69, y: 52, qi: 2.65, danger: 4, travel: 15,
    shop: true, tp: false, urbanTier: 'trung_thanh', unlockMinRealm: 4,
    economyTrait: 'Thành đảo thương hội phía tây quần đảo, đóng tàu linh lực xuyên bão',
    factions: ['sect_th_t2_thanh_lan_tong'],
    tradeGoods: ['w5_kt_hai_tinh_khoang', 'w5_lt_hai_van_truc'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Đóng thuyền'],
    res: ['w5_kt_hai_tinh_khoang'], enemies: [], accent: '#60b5f5',
    connects: ['loc_th_van_tinh_cang', 'loc_th_doc_thuy_vinh'],
  },
  {
    id: 'loc_th_tham_uyen_thanh',
    name: 'Trấn Uyên Hải Thành',
    type: 'thanh_tri',
    regionId: 'reg_th_vuc_sau',
    continentId: 'chau_thuong_hai',
    x: 88, y: 52, qi: 3.0, danger: 6, travel: 18,
    shop: true, tp: true, urbanTier: 'trung_thanh', unlockMinRealm: 5,
    economyTrait: 'Pháo đài hải vực canh giữ lối xuống Cửu U Hải Uyên và Ngoại Kiếp',
    factions: ['sect_th_t4_tham_hai_mon'],
    tradeGoods: ['w5_lt_thai_hu_lan', 'w5_ly_nhat_nguyen_trong_thuy'],
    serviceTags: ['Phường thị', 'Khách điếm', 'Truyền tống nội châu', 'Phòng tuyến'],
    res: ['w5_lt_thai_hu_lan'], enemies: [], accent: '#4361ee',
    connects: ['loc_th_cuu_u_uyen', 'loc_th_u_minh_hai_thap', 'loc_th_thuong_hai_de_cang'],
  },
  { id: 'loc_th_bich_hai_tran', name: 'Bích Hải Trấn', type: 'thon_tran', regionId: 'reg_th_san_ho', continentId: 'chau_thuong_hai', x: 82, y: 65, qi: 2.55, danger: 4, travel: 15, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 4, economyTrait: 'Làng chài tu sĩ thu hoạch tảo linh và san hô', res: ['w5_ly_bich_hai_tuy'], enemies: [], accent: '#48cae4', connects: ['loc_th_thuong_hai_de_cang', 'loc_th_hai_tao_lam'] },
  { id: 'loc_th_cuong_phong_tran', name: 'Phong Ba Trấn', type: 'thon_tran', regionId: 'reg_th_bao_phong', continentId: 'chau_thuong_hai', x: 79, y: 31, qi: 2.7, danger: 5, travel: 16, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 5, economyTrait: 'Trạm tránh bão và mua bán vũ khí lôi hệ', res: ['w5_kl_huyen_loi_kim'], enemies: [], accent: '#a78bfa', connects: ['loc_th_loi_dao_thanh', 'loc_th_cuong_phong_hiep'] },
  { id: 'loc_th_bong_lai_phuong', name: 'Vọng Tiên Phường', type: 'phuong_thi', regionId: 'reg_th_cam_hai', continentId: 'chau_thuong_hai', x: 86, y: 32, qi: 3.25, danger: 6, travel: 20, shop: true, urbanTier: 'tieu_thanh', unlockMinRealm: 6, economyTrait: 'Chợ nổi tiên hải nơi các bậc Hóa Thần – Đại Thừa trao đổi cơ duyên Bồng Lai', res: ['w5_tl_tien_kinh_tan_quyen'], enemies: [], accent: '#fff1b8', connects: ['loc_th_bong_lai_dao', 'loc_th_cuong_phong_tran'] },
  // Thương Hải Sect HQs (15 new!)
  { id: 'loc_th_sect_hq_d1', name: 'Vạn Tinh Hải Tông', type: 'tong_mon', regionId: 'reg_th_quan_dao', continentId: 'chau_thuong_hai', x: 71, y: 44, qi: 2.9, danger: 4, travel: 15, shop: true, unlockMinRealm: 4, desc: 'Đại tông hải đạo thống lĩnh Vạn Tinh Quần Đảo.', res: ['w5_kt_hai_tinh_khoang', 'w5_tl_hai_do_co'], enemies: [], accent: '#60b5f5', connects: ['loc_th_van_tinh_cang', 'loc_th_hai_tinh_thanh'] },
  { id: 'loc_th_sect_hq_d2', name: 'Lưu Ly Long Tông', type: 'tong_mon', regionId: 'reg_th_san_ho', continentId: 'chau_thuong_hai', x: 86, y: 61, qi: 3.05, danger: 5, travel: 17, shop: true, unlockMinRealm: 4, desc: 'Đại tông giao hảo với thủy tộc và long huyết.', res: ['w5_nl_long_hon_thach', 'w5_ly_bich_hai_tuy'], enemies: [], accent: '#48cae4', connects: ['loc_th_thuong_hai_de_cang', 'loc_th_huyen_quy_dao'] },
  { id: 'loc_th_sect_hq_d3', name: 'Cửu Tiêu Lôi Hải Điện', type: 'tong_mon', regionId: 'reg_th_bao_phong', continentId: 'chau_thuong_hai', x: 76, y: 39, qi: 3.15, danger: 6, travel: 18, shop: true, unlockMinRealm: 5, desc: 'Đại tông lôi tu mượn thiên lôi biển bão tôi luyện đạo quả.', res: ['w5_lq_loi_van_qua', 'w5_ly_tu_loi_thuy'], enemies: [], accent: '#a78bfa', connects: ['loc_th_loi_dao_thanh', 'loc_th_tinh_loi_dai'] },
  { id: 'loc_th_sect_hq_t1', name: 'San Hô Thủy Cung', type: 'tong_mon', regionId: 'reg_th_san_ho', continentId: 'chau_thuong_hai', x: 78, y: 64, qi: 2.8, danger: 5, travel: 16, shop: true, unlockMinRealm: 4, desc: 'Trung tông thủy tu – đan đạo dưới vịnh san hô.', res: ['w5_lq_huyen_hai_chau_qua'], enemies: [], accent: '#48cae4', connects: ['loc_th_giao_nhan_tran', 'loc_th_bich_hai_tran'] },
  { id: 'loc_th_sect_hq_t2', name: 'Thanh Lân Hải Tông', type: 'tong_mon', regionId: 'reg_th_quan_dao', continentId: 'chau_thuong_hai', x: 68, y: 47, qi: 2.75, danger: 4, travel: 15, shop: true, unlockMinRealm: 4, desc: 'Trung tông ngự thú huấn luyện hải âu và giao long.', res: ['w5_yt_giao_long_can'], enemies: [], accent: '#60b5f5', connects: ['loc_th_hai_tinh_thanh', 'loc_th_thanh_lan_dao'] },
  { id: 'loc_th_sect_hq_t3', name: 'Tử Lôi Thuyền Môn', type: 'tong_mon', regionId: 'reg_th_bao_phong', continentId: 'chau_thuong_hai', x: 81, y: 36, qi: 2.95, danger: 5, travel: 17, shop: true, unlockMinRealm: 5, desc: 'Trung tông luyện khí chế tạo chiến thuyền kháng bão.', res: ['w5_lm_loi_kich_moc', 'w5_kl_huyen_loi_kim'], enemies: [], accent: '#a78bfa', connects: ['loc_th_cuong_phong_tran'] },
  { id: 'loc_th_sect_hq_t4', name: 'Thâm Hải Trấn Môn', type: 'tong_mon', regionId: 'reg_th_vuc_sau', continentId: 'chau_thuong_hai', x: 92, y: 54, qi: 3.15, danger: 6, travel: 19, shop: true, unlockMinRealm: 5, desc: 'Trung tông trấn thủ rãnh biển Cửu U khỏi ma ngư.', res: ['w5_yt_co_long_lan', 'w5_ly_nhat_nguyen_trong_thuy'], enemies: [], accent: '#4361ee', connects: ['loc_th_tham_uyen_thanh'] },
  { id: 'loc_th_sect_hq_t5', name: 'Tiên Hải Kiếm Các', type: 'tong_mon', regionId: 'reg_th_cam_hai', continentId: 'chau_thuong_hai', x: 90, y: 30, qi: 3.4, danger: 7, travel: 21, shop: true, unlockMinRealm: 6, desc: 'Trung tông kiếm tu tìm ngộ tính giữa sương mù Bồng Lai.', res: ['w5_nl_tien_van_ngoc', 'w5_tl_tien_kinh_tan_quyen'], enemies: [], accent: '#fff1b8', connects: ['loc_th_bong_lai_phuong', 'loc_th_tien_kinh_cac'] },
  { id: 'loc_th_sect_hq_m1', name: 'Hải Vân Bang', type: 'tong_mon', regionId: 'reg_th_quan_dao', continentId: 'chau_thuong_hai', x: 74, y: 51, qi: 2.55, danger: 4, travel: 14, unlockMinRealm: 4, desc: 'Tiểu tông buôn hải đồ và linh trúc.', res: ['w5_lt_hai_van_truc'], enemies: [], accent: '#60b5f5', connects: ['loc_th_hai_van_phuong'] },
  { id: 'loc_th_sect_hq_m2', name: 'Thủy Mẫu Đường', type: 'tong_mon', regionId: 'reg_th_quan_dao', continentId: 'chau_thuong_hai', x: 67, y: 54, qi: 2.6, danger: 4, travel: 15, unlockMinRealm: 4, desc: 'Tiểu tông độc đạo tinh chế nọc độc thủy mẫu.', res: ['w5_yt_doc_nang_trung'], enemies: [], accent: '#60b5f5', connects: ['loc_th_hai_tinh_thanh'] },
  { id: 'loc_th_sect_hq_m3', name: 'Hải Tảo Dược Viện', type: 'tong_mon', regionId: 'reg_th_san_ho', continentId: 'chau_thuong_hai', x: 84, y: 67, qi: 2.68, danger: 4, travel: 15, unlockMinRealm: 4, desc: 'Tiểu tông đan đạo chuyên luyện đan thủy hệ.', res: ['w5_li_hai_hon_tinh'], enemies: [], accent: '#48cae4', connects: ['loc_th_bich_hai_tran'] },
  { id: 'loc_th_sect_hq_m4', name: 'Bích Triều Phái', type: 'tong_mon', regionId: 'reg_th_san_ho', continentId: 'chau_thuong_hai', x: 87, y: 56, qi: 2.72, danger: 4, travel: 16, unlockMinRealm: 4, desc: 'Tiểu tông âm dương – thủy triều ven biển sâu.', res: ['w5_ly_bich_hai_tuy'], enemies: [], accent: '#48cae4', connects: ['loc_th_thuong_hai_de_cang'] },
  { id: 'loc_th_sect_hq_m5', name: 'Phong Lôi Đảo', type: 'tong_mon', regionId: 'reg_th_bao_phong', continentId: 'chau_thuong_hai', x: 73, y: 32, qi: 2.8, danger: 5, travel: 16, unlockMinRealm: 5, desc: 'Tiểu tông phù đạo khắc lôi phù phá sóng.', res: ['w5_li_loi_tinh'], enemies: [], accent: '#a78bfa', connects: ['loc_th_loi_dao_thanh'] },
  { id: 'loc_th_sect_hq_m6', name: 'Hắc Triều Giáo', type: 'tong_mon', regionId: 'reg_th_vuc_sau', continentId: 'chau_thuong_hai', x: 93, y: 59, qi: 3.05, danger: 6, travel: 18, unlockMinRealm: 5, desc: 'Tiểu tông ma đạo ẩn thân trong vực tối đại dương.', res: ['w5_lt_thai_hu_lan'], enemies: [], accent: '#4361ee', connects: ['loc_th_tham_uyen_thanh'] },
  { id: 'loc_th_sect_hq_m7', name: 'Cam Lộ Am', type: 'tong_mon', regionId: 'reg_th_cam_hai', continentId: 'chau_thuong_hai', x: 85, y: 26, qi: 3.3, danger: 6, travel: 20, unlockMinRealm: 6, desc: 'Tiểu tông giữ vườn thuốc ngoại vi Bồng Lai.', res: ['w5_ly_cam_lo_tien_thuy'], enemies: [], accent: '#fff1b8', connects: ['loc_th_bong_lai_phuong', 'loc_th_cam_lo_vien'] },
  // 2 Thương Hải wild nodes
  { id: 'loc_th_san_ho_huyet', name: 'Long Hồn San Hô Huyệt', type: 'hang_dong', regionId: 'reg_th_san_ho', continentId: 'chau_thuong_hai', x: 88, y: 63, qi: 2.98, danger: 6, travel: 17, unlockMinRealm: 4, desc: 'Hang san hô sâu thẳm giàu Long Hồn Thạch và Hải Hồn Tinh.', res: ['w5_nl_long_hon_thach', 'w5_li_hai_hon_tinh', 'w5_ly_bich_hai_tuy'], enemies: ['w5_m_tt_san_ho_cua', 'w5_m_tt_huyen_quy'], bosses: ['w5_b_san_ho_long_nu'], accent: '#48cae4', connects: ['loc_th_sect_hq_d2', 'loc_th_luu_ly_cung'] },
  { id: 'loc_th_loi_tuyen_hai', name: 'Tử Lôi Hải Tuyền', type: 'thien_tai_bao', regionId: 'reg_th_bao_phong', continentId: 'chau_thuong_hai', x: 77, y: 33, qi: 3.18, danger: 7, travel: 18, unlockMinRealm: 5, desc: 'Mạch linh thủy nạp đầy lôi điện giữa lòng biển bão.', res: ['w5_ly_tu_loi_thuy', 'w5_lq_loi_van_qua', 'w5_li_loi_tinh'], enemies: ['w5_m_tt_loi_man_ngu', 'w5_m_ph_loi_bang_dieu'], bosses: ['w5_b_loi_bao_thuy_long'], accent: '#a78bfa', connects: ['loc_th_cuong_phong_tran', 'loc_th_loi_bao_vuc'] },
];

export const STAGE11_2_NEW_LOCATIONS: LocationDef[] = CITY_AND_SITE_SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  type: s.type,
  description: s.desc ?? s.economyTrait ?? `${s.name} tại ${s.continentId}.`,
  x: s.x,
  y: s.y,
  qiDensity: s.qi,
  dangerLevel: s.danger,
  travelDaysBase: s.travel,
  hasShop: Boolean(s.shop),
  hasTeleportArray: Boolean(s.tp),
  isForbiddenZone: false,
  gatherPool: s.res.map((itemId, idx) => ({
    itemId,
    weight: Math.max(10, 35 - idx * 7),
    minQty: 1,
    maxQty: idx === 0 ? 3 : 2,
  })),
  enemyIds: s.enemies,
  bossIds: s.bosses,
  accentColor: s.accent,
  continentId: s.continentId,
  regionId: s.regionId,
  connectedLocationIds: [...s.connects],
  recommendedRealm: Math.max(0, s.danger - 1),
  unlockMinRealm: s.unlockMinRealm ?? 0,
  resourceRegenDays: 4 + s.danger * 2,
  urbanTier: s.urbanTier,
  isMajorCity: Boolean(s.isMajorCity),
  hasInterContinentTeleport: Boolean(s.hasInterContinentTeleport),
  economyTrait: s.economyTrait,
  influencingFactionIds: s.factions,
  tradeGoods: s.tradeGoods,
  serviceTags: s.serviceTags,
}));

export const STAGE11_2_NEW_EDGES: Array<[string, string]> = CITY_AND_SITE_SEEDS.flatMap((s) =>
  s.connects.map((targetId) => [s.id, targetId] as [string, string])
);

export const STAGE11_2_MAJOR_CITY_IDS: string[] = [
  'pham_nhan_thanh',
  'loc_dl_thanh_moc_de_thanh',
  'loc_bh_tuyet_ngan_thanh',
  'loc_bh_bac_huyen_than_thanh',
  'loc_nv_oc_dao_thanh',
  'loc_nv_xich_viem_do_thanh',
  'loc_tk_kiem_tong',
  'loc_tk_thiet_thien_de_thanh',
  'loc_th_van_tinh_cang',
  'loc_th_thuong_hai_de_cang',
];
