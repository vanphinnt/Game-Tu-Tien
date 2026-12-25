// ============================================================================
// STAGE 11.2 – 75 SECTS SYSTEM & NON-SECT FACTIONS
// Strict sect quotas per continent (does NOT count clans/guilds/city mansions):
//   - 3 Đại tông môn (dai_tong)  × 5 continents = 15 Đại tông
//   - 5 Trung tông môn (trung_tong) × 5 continents = 25 Trung tông
//   - 7 Tiểu tông môn (tieu_tong) × 5 continents = 35 Tiểu tông
//   Total true sects = 75 (thanh_van counted as Đông Lâm Đại tông #1).
// huyet_nguyet stays in SECTS for legacy compatibility with isNonSectFaction: true.
// ============================================================================

import type { SectDef, SectTier } from '../../types/game';

interface SectSeed {
  id: string;
  name: string;
  continentId: string;
  regionId: string;
  locationId: string;
  tier: SectTier;
  alignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  archetype: string;
  leaderName: string;
  leaderRealm: number;
  discipleCount: number;
  joinMinRealm: number;
  desc: string;
  techs: string[];
  resources: string[];
  industries: string[];
  allies: string[];
  rivals: string[];
  status: 'hung_thinh' | 'on_dinh' | 'suy_yeu' | 'chien_tranh' | 'an_cu';
  shop: { itemId: string; contribCost: number }[];
}

const RANKS_BY_TIER: Record<SectTier, { ranks: string[]; req: number[] }> = {
  dai_tong: {
    ranks: ['Tạp dịch', 'Ngoại môn', 'Nội môn', 'Chân truyền', 'Chấp sự', 'Trưởng lão'],
    req: [0, 80, 260, 620, 1200, 2400],
  },
  trung_tong: {
    ranks: ['Ký danh', 'Ngoại môn', 'Nội môn', 'Thân truyền', 'Trưởng lão'],
    req: [0, 60, 190, 460, 980],
  },
  tieu_tong: {
    ranks: ['Nhập môn', 'Đệ tử', 'Tinh anh', 'Hộ pháp'],
    req: [0, 50, 150, 380],
  },
};

const SECT_SEEDS_74: SectSeed[] = [
  // =========================================================================
  // ĐÔNG LÂM (thanh_van is Đại #1 -> add 2 Đại, 5 Trung, 7 Tiểu = 15 total!)
  // =========================================================================
  {
    id: 'sect_dl_d2_bach_thao',
    name: 'Bách Thảo Cốc',
    continentId: 'chau_dong_lam',
    regionId: 'reg_dl_binh_nguyen',
    locationId: 'loc_dl_bach_thao_coc_hq',
    tier: 'dai_tong',
    alignment: 'Chính đạo',
    archetype: 'Đan đạo',
    leaderName: 'Dược Trần Lão Nhân',
    leaderRealm: 3,
    discipleCount: 2400,
    joinMinRealm: 0,
    desc: 'Thánh địa luyện đan lớn nhất Đông Lâm Đại Châu, nắm giữ hàng chục vườn linh thảo cổ.',
    techs: ['truong_xuan_cong', 'p5_dan_dao_chan_giai'],
    resources: ['w5_lt_thanh_van_thao', 'w5_lt_huyen_duong_chi', 'w5_lq_thanh_linh_qua'],
    industries: ['Dược viên', 'Luyện đan', 'Chữa trị'],
    allies: ['thanh_van'],
    rivals: ['sect_dl_m5_u_anh'],
    status: 'hung_thinh',
    shop: [
      { itemId: 'hoi_xuan_dan', contribCost: 20 },
      { itemId: 'tu_khi_dan', contribCost: 35 },
      { itemId: 'thanh_doc_dan', contribCost: 40 },
      { itemId: 'truc_co_dan', contribCost: 140 },
    ],
  },
  {
    id: 'sect_dl_d3_thien_co_dl',
    name: 'Đông Lâm Trận Các',
    continentId: 'chau_dong_lam',
    regionId: 'reg_dl_co_phai',
    locationId: 'loc_dl_thien_co_cac_hq',
    tier: 'dai_tong',
    alignment: 'Trung lập',
    archetype: 'Trận pháp',
    leaderName: 'Bạch Lão Trận Sư',
    leaderRealm: 3,
    discipleCount: 1850,
    joinMinRealm: 1,
    desc: 'Đại tông trận pháp và khảo cổ cổ trận, duy trì nhiều truyền tống trận nội châu Đông Lâm.',
    techs: ['p5_tran_dao_thien_thu', 'p5_dai_dien_than_hon'],
    resources: ['w5_kt_tu_van_ngoc', 'w5_tl_tan_bi_phu'],
    industries: ['Bày trận', 'Tu sửa truyền tống', 'Bán trận bàn'],
    allies: ['thanh_van', 'sect_dl_d2_bach_thao'],
    rivals: [],
    status: 'on_dinh',
    shop: [
      { itemId: 'don_phu', contribCost: 45 },
      { itemId: 'hoa_dan_phu', contribCost: 30 },
      { itemId: 'tu_khi_dan', contribCost: 40 },
    ],
  },
  { id: 'sect_dl_t1_thanh_moc', name: 'Thanh Mộc Viện', continentId: 'chau_dong_lam', regionId: 'reg_dl_u_minh', locationId: 'loc_dl_sect_hq_t1', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Ngũ hành', leaderName: 'Mộc Thanh Hà', leaderRealm: 2, discipleCount: 920, joinMinRealm: 0, desc: 'Trung tông dưỡng mộc linh khí và chế dược sinh cơ.', techs: ['truong_xuan_cong'], resources: ['w5_lm_thiet_moc_tam'], industries: ['Gỗ linh', 'Linh trà'], allies: ['sect_dl_d2_bach_thao'], rivals: ['sect_dl_m5_u_anh'], status: 'on_dinh', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 22 }, { itemId: 'tu_khi_dan', contribCost: 38 }] },
  { id: 'sect_dl_t2_tu_ha', name: 'Tử Hà Kiếm Môn', continentId: 'chau_dong_lam', regionId: 'reg_dl_thanh_van', locationId: 'loc_dl_sect_hq_t2', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Kiếm tu', leaderName: 'Tử Hà Chân Nhân', leaderRealm: 2, discipleCount: 1050, joinMinRealm: 0, desc: 'Trung tông kiếm đạo thanh thoát nhưng tranh chấp linh mạch với Thanh Vân.', techs: ['thanh_van_kiem_quyet'], resources: ['w5_kt_tu_van_ngoc'], industries: ['Kiếm thuật', 'Hộ tiêu'], allies: [], rivals: ['thanh_van'], status: 'on_dinh', shop: [{ itemId: 'tu_khi_dan', contribCost: 36 }, { itemId: 'hoa_dan_phu', contribCost: 28 }] },
  { id: 'sect_dl_t3_xich_thach', name: 'Xích Thạch Khí Tông', continentId: 'chau_dong_lam', regionId: 'reg_dl_thach_coc', locationId: 'loc_dl_sect_hq_t3', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Thạch Khôi', leaderRealm: 2, discipleCount: 840, joinMinRealm: 0, desc: 'Trung tông khai khoáng và rèn đúc pháp khí sơ trung giai.', techs: ['p5_kim_cang_the'], resources: ['w5_kl_o_thiet_tinh'], industries: ['Khai khoáng', 'Luyện khí'], allies: ['sect_dl_m6_thach_dinh'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'tinh_thiet', contribCost: 25 }, { itemId: 'hoi_xuan_dan', contribCost: 25 }] },
  { id: 'sect_dl_t4_ngu_linh', name: 'Ngự Linh Cốc', continentId: 'chau_dong_lam', regionId: 'reg_dl_u_minh', locationId: 'loc_dl_sect_hq_t4', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Ngự thú', leaderName: 'Bạch Hổ Sư', leaderRealm: 2, discipleCount: 780, joinMinRealm: 0, desc: 'Trung tông thu phục linh thú rừng U Minh làm bạn chiến đấu.', techs: ['p5_ngu_thu_bao_dien'], resources: ['w5_yt_bi_lang_xa'], industries: ['Linh thú', 'Săn yêu'], allies: [], rivals: ['sect_dl_t1_thanh_moc'], status: 'on_dinh', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 24 }, { itemId: 'thanh_doc_dan', contribCost: 35 }] },
  { id: 'sect_dl_t5_huyen_phu', name: 'Huyền Phù Quán', continentId: 'chau_dong_lam', regionId: 'reg_dl_co_phai', locationId: 'loc_dl_sect_hq_t5', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Phù đạo', leaderName: 'Phù Không Đạo Trưởng', leaderRealm: 2, discipleCount: 690, joinMinRealm: 0, desc: 'Trung tông chuyên chế tạo phù lục công – thủ – độn thổ.', techs: ['p5_luu_van_bo'], resources: ['w5_tl_tan_bi_phu'], industries: ['Chế phù', 'Tình báo'], allies: ['sect_dl_d3_thien_co_dl'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoa_dan_phu', contribCost: 25 }, { itemId: 'don_phu', contribCost: 42 }] },
  { id: 'sect_dl_m1_luc_truc', name: 'Lục Trúc Sơn Trang', continentId: 'chau_dong_lam', regionId: 'reg_dl_binh_nguyen', locationId: 'loc_dl_sect_hq_m1', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Ngũ hành', leaderName: 'Lục Tùng', leaderRealm: 1, discipleCount: 280, joinMinRealm: 0, desc: 'Tiểu tông hiền hòa dẫn dắt tán tu mới nhập đạo.', techs: ['dan_khi_quyet'], resources: ['w5_lm_thanh_tung_moc'], industries: ['Linh trúc'], allies: ['thanh_van'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 20 }] },
  { id: 'sect_dl_m2_lac_nhat', name: 'Lạc Nhật Đao Phái', continentId: 'chau_dong_lam', regionId: 'reg_dl_thach_coc', locationId: 'loc_dl_sect_hq_m2', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Thể tu', leaderName: 'Thiết Đao', leaderRealm: 1, discipleCount: 310, joinMinRealm: 0, desc: 'Tiểu tông thể tu và đao pháp cương liệt.', techs: ['p5_kim_cang_the'], resources: ['w5_kl_thanh_dong_tinh'], industries: ['Hộ vệ'], allies: [], rivals: [], status: 'suy_yeu', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 22 }] },
  { id: 'sect_dl_m3_bich_thuy', name: 'Bích Thủy Đường', continentId: 'chau_dong_lam', regionId: 'reg_dl_binh_nguyen', locationId: 'loc_dl_sect_hq_m3', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Ngũ hành', leaderName: 'Thủy Vân Cô', leaderRealm: 1, discipleCount: 240, joinMinRealm: 0, desc: 'Tiểu tông tinh luyện linh tuyền và thanh tâm trà.', techs: ['p5_tu_linh_tam_phap'], resources: ['w5_ly_suong_tuyen_thuy'], industries: ['Linh tuyền'], allies: ['sect_dl_d2_bach_thao'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoan_linh_dan', contribCost: 24 }] },
  { id: 'sect_dl_m4_tung_hac', name: 'Tùng Hạc Phái', continentId: 'chau_dong_lam', regionId: 'reg_dl_thanh_van', locationId: 'loc_dl_sect_hq_m4', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Âm dương', leaderName: 'Hạc Ông', leaderRealm: 1, discipleCount: 220, joinMinRealm: 0, desc: 'Tiểu tông dưỡng sinh an cư bên Thanh Vân Phường.', techs: ['truong_xuan_cong'], resources: ['w5_lt_thanh_van_thao'], industries: ['Dược thảo'], allies: ['thanh_van'], rivals: [], status: 'an_cu', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 18 }] },
  { id: 'sect_dl_m5_u_anh', name: 'U Ảnh Các', continentId: 'chau_dong_lam', regionId: 'reg_dl_u_minh', locationId: 'loc_dl_sect_hq_m5', tier: 'tieu_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Ảnh Ma', leaderRealm: 2, discipleCount: 350, joinMinRealm: 0, desc: 'Tiểu tông ma đạo chuyên ám sát và thu thập độc dược.', techs: ['p5_luu_van_bo'], resources: ['w5_lt_huyen_duong_chi'], industries: ['Ám vệ', 'Độc dược'], allies: [], rivals: ['thanh_van', 'sect_dl_d2_bach_thao'], status: 'chien_tranh', shop: [{ itemId: 'hoa_dan_phu', contribCost: 24 }] },
  { id: 'sect_dl_m6_thach_dinh', name: 'Thạch Đỉnh Tông', continentId: 'chau_dong_lam', regionId: 'reg_dl_thach_coc', locationId: 'loc_dl_sect_hq_m6', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Đỉnh Lão', leaderRealm: 1, discipleCount: 290, joinMinRealm: 0, desc: 'Tiểu tông rèn giáp và khai thác đá linh.', techs: ['p5_kim_cang_the'], resources: ['w5_kt_huyen_am_thach'], industries: ['Khoáng thạch'], allies: ['sect_dl_t3_xich_thach'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'tinh_thiet', contribCost: 22 }] },
  { id: 'sect_dl_m7_co_gian', name: 'Cổ Giản Viện', continentId: 'chau_dong_lam', regionId: 'reg_dl_co_phai', locationId: 'loc_dl_sect_hq_m7', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Cổ tu', leaderName: 'Giản Thư Sinh', leaderRealm: 1, discipleCount: 190, joinMinRealm: 0, desc: 'Tiểu tông sao chép và giải mã cổ giản thời Tàn Cổ.', techs: ['dan_khi_quyet'], resources: ['w5_tl_dong_gian_co'], industries: ['Khảo cổ'], allies: ['sect_dl_d3_thien_co_dl'], rivals: [], status: 'an_cu', shop: [{ itemId: 'tu_khi_dan', contribCost: 34 }] },

  // =========================================================================
  // BẮC HUYỀN (3 Đại, 5 Trung, 7 Tiểu = 15)
  // =========================================================================
  { id: 'sect_bh_d1_huyen_bang', name: 'Huyền Băng Tông', continentId: 'chau_bac_huyen', regionId: 'reg_bh_tuyet_son', locationId: 'loc_bh_huyen_bang_tong', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Băng pháp', leaderName: 'Tuyết Linh Tiên Tử', leaderRealm: 4, discipleCount: 3200, joinMinRealm: 2, desc: 'Đệ nhất đại tông Bắc Huyền, trấn thủ biên giới Vĩnh Đống Cấm Uyên.', techs: ['tech_s9_hoa_than_bang_than', 'p5_tu_linh_tam_phap'], resources: ['w5_kt_han_thiet_thach', 'w5_lt_bang_tam_lien'], industries: ['Hàn thiết', 'Băng đan'], allies: ['thanh_van', 'sect_bh_t1_bang_ho_cung'], rivals: ['sect_bh_t5_suong_hon'], status: 'hung_thinh', shop: [{ itemId: 'ket_dan_dan', contribCost: 120 }, { itemId: 'thanh_doc_dan', contribCost: 40 }, { itemId: 'p5_dan_tinh_hai_mp', contribCost: 85 }] },
  { id: 'sect_bh_d2_bac_minh', name: 'Bắc Minh Thần Giáo', continentId: 'chau_bac_huyen', regionId: 'reg_bh_tuyet_son', locationId: 'loc_bh_sect_hq_d2', tier: 'dai_tong', alignment: 'Trung lập', archetype: 'Âm dương', leaderName: 'Bắc Minh Tôn Giả', leaderRealm: 4, discipleCount: 2700, joinMinRealm: 2, desc: 'Đại tông hàn – thủy bá đạo đối trọng cùng Huyền Băng Tông.', techs: ['tech_s9_hoa_than_bang_than', 'p5_thien_dao_hoa_giai'], resources: ['w5_ly_huyen_bang_tuy'], industries: ['Thủy linh', 'Luyện khí hàn'], allies: ['sect_bh_t4_han_thiet'], rivals: ['sect_bh_d1_huyen_bang'], status: 'on_dinh', shop: [{ itemId: 'p5_dan_tinh_hai_mp', contribCost: 90 }, { itemId: 'bo_huyet_dan', contribCost: 75 }] },
  { id: 'sect_bh_d3_tinh_ha_cac', name: 'Tinh Hà Đạo Các', continentId: 'chau_bac_huyen', regionId: 'reg_bh_co_tich', locationId: 'loc_bh_sect_hq_d3', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Trận pháp', leaderName: 'Tinh Hà Chân Quân', leaderRealm: 4, discipleCount: 2100, joinMinRealm: 2, desc: 'Đại tông tinh tú trận pháp quản lý khảo cổ Tuyết Vực Cổ Tích.', techs: ['p5_dai_dien_than_hon', 'p5_tran_dao_thien_thu'], resources: ['w5_kt_tinh_ha_ngoc', 'w5_nl_hu_khong_thiet'], industries: ['Trận pháp', 'Khảo cổ'], allies: ['sect_bh_d1_huyen_bang'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'co_ban_dan', contribCost: 95 }, { itemId: 'kim_cang_phu', contribCost: 70 }] },
  { id: 'sect_bh_t1_bang_ho_cung', name: 'Băng Hồ Cung', continentId: 'chau_bac_huyen', regionId: 'reg_bh_bang_ho', locationId: 'loc_bh_sect_hq_t1', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Băng pháp', leaderName: 'Băng Hồ Cung Chủ', leaderRealm: 3, discipleCount: 1100, joinMinRealm: 2, desc: 'Trung tông nữ tu thanh tao trấn trên Thiên Băng Hồ.', techs: ['p5_tu_linh_tam_phap'], resources: ['w5_lt_bang_tam_lien'], industries: ['Linh liên', 'Chữa trị'], allies: ['sect_bh_d1_huyen_bang'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_tinh_hai_mp', contribCost: 80 }] },
  { id: 'sect_bh_t2_han_phong_mon', name: 'Hàn Phong Môn', continentId: 'chau_bac_huyen', regionId: 'reg_bh_han_coc', locationId: 'loc_bh_sect_hq_t2', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Kiếm tu', leaderName: 'Phong Hàn', leaderRealm: 3, discipleCount: 980, joinMinRealm: 2, desc: 'Trung tông phong – băng nhanh nhẹn giữa hẻm gió lạnh.', techs: ['p5_huyen_kiem_quyet'], resources: ['w5_kl_bang_ngan_tinh'], industries: ['Hộ tiêu'], allies: [], rivals: ['sect_bh_t5_suong_hon'], status: 'on_dinh', shop: [{ itemId: 'bo_huyet_dan', contribCost: 70 }] },
  { id: 'sect_bh_t3_tuyet_kiem', name: 'Tuyết Kiếm Tông', continentId: 'chau_bac_huyen', regionId: 'reg_bh_tuyet_son', locationId: 'loc_bh_sect_hq_t3', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Kiếm tu', leaderName: 'Tuyết Vô Ngân', leaderRealm: 3, discipleCount: 1200, joinMinRealm: 2, desc: 'Trung tông kiếm tu lấy băng tuyết rèn tâm cảnh.', techs: ['van_kiem_quy_nhat_quyet'], resources: ['w5_kl_bang_ngan_tinh'], industries: ['Kiếm thuật'], allies: ['sect_bh_d1_huyen_bang'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 65 }] },
  { id: 'sect_bh_t4_han_thiet', name: 'Hàn Thiết Bảo', continentId: 'chau_bac_huyen', regionId: 'reg_bh_tuyet_son', locationId: 'loc_bh_sect_hq_t4', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Thiết Hàn Tử', leaderRealm: 3, discipleCount: 950, joinMinRealm: 2, desc: 'Trung tông rèn đúc thần binh hàn thiết Bắc Huyền.', techs: ['p5_kim_cang_the'], resources: ['w5_kt_han_thiet_thach'], industries: ['Luyện khí hàn'], allies: ['sect_bh_d2_bac_minh'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'tinh_thiet', contribCost: 30 }] },
  { id: 'sect_bh_t5_suong_hon', name: 'Sương Hồn Tông', continentId: 'chau_bac_huyen', regionId: 'reg_bh_han_coc', locationId: 'loc_bh_sect_hq_t5', tier: 'trung_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Sương Ma Tử', leaderRealm: 3, discipleCount: 880, joinMinRealm: 2, desc: 'Trung tông ma đạo chuyên ngưng tụ hàn hồn từ người chết cóng.', techs: ['p5_dai_dien_than_hon'], resources: ['w5_li_han_tinh'], industries: ['Hồn khí'], allies: [], rivals: ['sect_bh_d1_huyen_bang', 'sect_bh_t2_han_phong_mon'], status: 'chien_tranh', shop: [{ itemId: 'co_ban_dan', contribCost: 90 }] },
  { id: 'sect_bh_m1_lam_bang', name: 'Lam Băng Phái', continentId: 'chau_bac_huyen', regionId: 'reg_bh_bang_ho', locationId: 'loc_bh_sect_hq_m1', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Băng pháp', leaderName: 'Lam Y', leaderRealm: 2, discipleCount: 310, joinMinRealm: 2, desc: 'Tiểu tông ven hồ Thiên Băng chuyên thu hái băng quả.', techs: ['p5_tu_linh_tam_phap'], resources: ['w5_lq_bang_tinh_qua'], industries: ['Thu thập'], allies: ['sect_bh_t1_bang_ho_cung'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 22 }] },
  { id: 'sect_bh_m2_tuyet_lien', name: 'Tuyết Liên Cốc', continentId: 'chau_bac_huyen', regionId: 'reg_bh_bang_ho', locationId: 'loc_bh_sect_hq_m2', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Đan đạo', leaderName: 'Liên Tâm', leaderRealm: 2, discipleCount: 270, joinMinRealm: 2, desc: 'Tiểu tông luyện đan giải hàn độc và dưỡng sinh.', techs: ['p5_dan_dao_chan_giai'], resources: ['w5_lt_bang_tam_lien'], industries: ['Luyện đan'], allies: ['sect_bh_t1_bang_ho_cung'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'thanh_doc_dan', contribCost: 35 }] },
  { id: 'sect_bh_m3_han_lang', name: 'Hàn Lang Bang', continentId: 'chau_bac_huyen', regionId: 'reg_bh_tuyet_son', locationId: 'loc_bh_sect_hq_m3', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Ngự thú', leaderName: 'Lang Bắc', leaderRealm: 2, discipleCount: 340, joinMinRealm: 2, desc: 'Tiểu tông ngự thú huấn luyện tuyết lang hộ vệ.', techs: ['p5_ngu_thu_bao_dien'], resources: ['w5_yt_bang_giap_phien'], industries: ['Ngự thú'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'bo_huyet_dan', contribCost: 65 }] },
  { id: 'sect_bh_m4_ngoc_suong', name: 'Ngọc Sương Đường', continentId: 'chau_bac_huyen', regionId: 'reg_bh_han_coc', locationId: 'loc_bh_sect_hq_m4', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Phù đạo', leaderName: 'Sương Tử', leaderRealm: 2, discipleCount: 260, joinMinRealm: 2, desc: 'Tiểu tông vẽ phù hộ thân chống bão tuyết.', techs: ['p5_luu_van_bo'], resources: ['w5_li_han_tinh'], industries: ['Chế phù'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'don_phu', contribCost: 42 }] },
  { id: 'sect_bh_m5_co_nguyet', name: 'Cô Nguyệt Am', continentId: 'chau_bac_huyen', regionId: 'reg_bh_co_tich', locationId: 'loc_bh_sect_hq_m5', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Âm dương', leaderName: 'Cô Nguyệt Sư Thái', leaderRealm: 2, discipleCount: 210, joinMinRealm: 2, desc: 'Tiểu tông nữ tu thanh tịnh ẩn cư giữa cổ tích.', techs: ['p5_tu_linh_tam_phap'], resources: ['w5_kt_tinh_ha_ngoc'], industries: ['Thiền định'], allies: ['sect_bh_d3_tinh_ha_cac'], rivals: [], status: 'an_cu', shop: [{ itemId: 'co_ban_dan', contribCost: 85 }] },
  { id: 'sect_bh_m6_huyen_co', name: 'Huyền Cổ Phái', continentId: 'chau_bac_huyen', regionId: 'reg_bh_co_tich', locationId: 'loc_bh_sect_hq_m6', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Cổ tu', leaderName: 'Cổ Lão', leaderRealm: 3, discipleCount: 240, joinMinRealm: 2, desc: 'Tiểu tông khai quật di tích băng cổ đại.', techs: ['p5_tran_dao_thien_thu'], resources: ['w5_tl_bang_bia_manh'], industries: ['Khảo cổ'], allies: ['sect_bh_d3_tinh_ha_cac'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_tinh_hai_mp', contribCost: 82 }] },
  { id: 'sect_bh_m7_tran_uyen', name: 'Trấn Uyên Vệ', continentId: 'chau_bac_huyen', regionId: 'reg_bh_cam_bang', locationId: 'loc_bh_sect_hq_m7', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Thể tu', leaderName: 'Vệ Bắc Minh', leaderRealm: 3, discipleCount: 380, joinMinRealm: 3, desc: 'Tiểu tông thể tu kiên cường trấn gác Vĩnh Đống.', techs: ['p5_kim_cang_the'], resources: ['w5_kt_han_thiet_thach'], industries: ['Phòng thủ'], allies: ['sect_bh_d1_huyen_bang'], rivals: ['sect_bh_t5_suong_hon'], status: 'chien_tranh', shop: [{ itemId: 'kim_cang_phu', contribCost: 65 }] },

  // =========================================================================
  // NAM VIÊM (3 Đại, 5 Trung, 7 Tiểu = 15)
  // =========================================================================
  { id: 'sect_nv_d1_xich_viem', name: 'Xích Viêm Tông', continentId: 'chau_nam_viem', regionId: 'reg_nv_hoa_son', locationId: 'loc_nv_xich_viem_tong', tier: 'dai_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Viêm Chấn Thiên', leaderRealm: 5, discipleCount: 3400, joinMinRealm: 2, desc: 'Đại tông hỏa hệ hùng mạnh nhất Nam Viêm, thống lĩnh cả luyện khí lẫn đan hỏa.', techs: ['tech_s9_hoa_than_hoa_nguyen', 'chu_tuoc_chan_kinh'], resources: ['w5_lt_viem_long_thao', 'w5_kl_xich_kim_can'], industries: ['Luyện khí hỏa', 'Dị hỏa'], allies: ['sect_nv_d2_phan_thien_dan'], rivals: ['sect_nv_d3_van_doc'], status: 'hung_thinh', shop: [{ itemId: 'ket_dan_dan', contribCost: 115 }, { itemId: 'bo_huyet_dan', contribCost: 65 }, { itemId: 'dien_tho_dan', contribCost: 420 }] },
  { id: 'sect_nv_d2_phan_thien_dan', name: 'Phần Thiên Đan Tông', continentId: 'chau_nam_viem', regionId: 'reg_nv_hoa_son', locationId: 'loc_nv_sect_hq_d2', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Đan đạo', leaderName: 'Đan Hỏa Đế Sư', leaderRealm: 4, discipleCount: 2800, joinMinRealm: 2, desc: 'Thánh địa đan đạo bậc cao dùng địa hỏa núi lửa luyện chế thần đan.', techs: ['p5_dan_dao_chan_giai', 'tech_s9_hoa_than_hoa_nguyen'], resources: ['w5_dh_dia_mach_tinh_hoa', 'w5_lt_viem_long_thao'], industries: ['Luyện đan', 'Bán đan phương'], allies: ['sect_nv_d1_xich_viem'], rivals: ['sect_nv_d3_van_doc'], status: 'hung_thinh', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 180 }, { itemId: 'p5_dan_thien_nguyen_mp', contribCost: 180 }, { itemId: 'dien_tho_dan', contribCost: 390 }] },
  { id: 'sect_nv_d3_van_doc', name: 'Vạn Độc Thánh Giáo', continentId: 'chau_nam_viem', regionId: 'reg_nv_doc_chuong', locationId: 'loc_nv_sect_hq_d3', tier: 'dai_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Độc Tôn Vạn Kiếp', leaderRealm: 5, discipleCount: 2950, joinMinRealm: 3, desc: 'Đại tông ma đạo khống chế đầm lầy chướng khí và vạn loại cổ trùng.', techs: ['p5_tu_la_dao'], resources: ['w5_yt_doc_nang_trung', 'w5_dh_u_minh_quy_hoa'], industries: ['Độc dược', 'Cổ trùng'], allies: ['sect_nv_t5_xa_vuong', 'sect_nv_m6_quy_hoa'], rivals: ['sect_nv_d1_xich_viem', 'sect_nv_d2_phan_thien_dan'], status: 'chien_tranh', shop: [{ itemId: 'thanh_doc_dan', contribCost: 30 }, { itemId: 'bo_huyet_dan', contribCost: 68 }] },
  { id: 'sect_nv_t1_hoa_lo', name: 'Hỏa Lô Luyện Khí Tông', continentId: 'chau_nam_viem', regionId: 'reg_nv_hoa_son', locationId: 'loc_nv_sect_hq_t1', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Thiết Hỏa Đại Sư', leaderRealm: 3, discipleCount: 1150, joinMinRealm: 2, desc: 'Trung tông chuyên đúc pháp bảo hệ hỏa và đan lô.', techs: ['chu_tuoc_chan_kinh'], resources: ['w5_kl_xich_kim_can'], industries: ['Đan lô', 'Pháp bảo'], allies: ['sect_nv_d1_xich_viem'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'tinh_thiet', contribCost: 26 }] },
  { id: 'sect_nv_t2_thanh_lien_coc', name: 'Thanh Liên Hỏa Cốc', continentId: 'chau_nam_viem', regionId: 'reg_nv_dung_nham', locationId: 'loc_nv_sect_hq_t2', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Trận pháp', leaderName: 'Thanh Liên Chân Nhân', leaderRealm: 4, discipleCount: 1020, joinMinRealm: 3, desc: 'Trung tông thuần phục Thanh Liên dị hỏa trong lòng sông dung nham.', techs: ['p5_tran_dao_thien_thu'], resources: ['w5_dh_thanh_lien_tinh_hoa'], industries: ['Hỏa trận'], allies: ['sect_nv_d2_phan_thien_dan'], rivals: ['sect_nv_d3_van_doc'], status: 'on_dinh', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 175 }] },
  { id: 'sect_nv_t3_xich_sa_kiem', name: 'Xích Sa Kiếm Phái', continentId: 'chau_nam_viem', regionId: 'reg_nv_sa_mac', locationId: 'loc_nv_sect_hq_t3', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Kiếm tu', leaderName: 'Sa Hoàng Kiếm', leaderRealm: 3, discipleCount: 940, joinMinRealm: 2, desc: 'Trung tông kiếm tu sa mạc lấy cuồng phong lửa rèn kiếm ý.', techs: ['p5_tu_la_dao'], resources: ['w5_li_xich_tinh'], industries: ['Hộ tiêu'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoa_dan_phu', contribCost: 26 }] },
  { id: 'sect_nv_t4_viem_de_dien', name: 'Viêm Đế Hộ Điện', continentId: 'chau_nam_viem', regionId: 'reg_nv_dung_nham', locationId: 'loc_nv_sect_hq_t4', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Cổ tu', leaderName: 'Viêm Hộ Pháp', leaderRealm: 4, discipleCount: 890, joinMinRealm: 3, desc: 'Trung tông bảo vệ cổ điện thờ Viêm Đế thượng cổ.', techs: ['tech_s9_hoa_than_hoa_nguyen'], resources: ['w5_tl_hoa_van_thach'], industries: ['Khảo cổ'], allies: ['sect_nv_d1_xich_viem'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_thien_nguyen_mp', contribCost: 175 }] },
  { id: 'sect_nv_t5_xa_vuong', name: 'Xà Vương Động', continentId: 'chau_nam_viem', regionId: 'reg_nv_doc_chuong', locationId: 'loc_nv_sect_hq_t5', tier: 'trung_tong', alignment: 'Ma đạo', archetype: 'Ngự thú', leaderName: 'Xà Mẫu', leaderRealm: 4, discipleCount: 960, joinMinRealm: 3, desc: 'Trung tông ngự thú nuôi dưỡng vạn xà trong chướng khí.', techs: ['p5_ngu_thu_bao_dien'], resources: ['w5_yt_doc_nang_trung'], industries: ['Cổ thú', 'Độc nang'], allies: ['sect_nv_d3_van_doc'], rivals: ['sect_nv_d2_phan_thien_dan'], status: 'chien_tranh', shop: [{ itemId: 'thanh_doc_dan', contribCost: 32 }] },
  { id: 'sect_nv_m1_hong_sa', name: 'Hồng Sa Bang', continentId: 'chau_nam_viem', regionId: 'reg_nv_sa_mac', locationId: 'loc_nv_sect_hq_m1', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Thể tu', leaderName: 'Hồng Sa Chủ', leaderRealm: 2, discipleCount: 360, joinMinRealm: 2, desc: 'Tiểu tông hộ tống thương đội xuyên hoang mạc.', techs: ['p5_kim_cang_the'], resources: ['w5_lq_chu_duong_tao'], industries: ['Hộ tiêu'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoi_xuan_dan', contribCost: 22 }] },
  { id: 'sect_nv_m2_chu_duong', name: 'Chu Dương Dược Phái', continentId: 'chau_nam_viem', regionId: 'reg_nv_sa_mac', locationId: 'loc_nv_sect_hq_m2', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Đan đạo', leaderName: 'Chu Dược Sư', leaderRealm: 2, discipleCount: 250, joinMinRealm: 2, desc: 'Tiểu tông trồng thảo dược chịu nhiệt quanh ốc đảo.', techs: ['p5_dan_dao_chan_giai'], resources: ['w5_lq_chu_duong_tao'], industries: ['Dược thảo'], allies: ['sect_nv_d2_phan_thien_dan'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'tu_khi_dan', contribCost: 36 }] },
  { id: 'sect_nv_m3_xich_tang', name: 'Xích Tang Đường', continentId: 'chau_nam_viem', regionId: 'reg_nv_hoa_son', locationId: 'loc_nv_sect_hq_m3', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Ngũ hành', leaderName: 'Tang Lão', leaderRealm: 2, discipleCount: 280, joinMinRealm: 2, desc: 'Tiểu tông chăm giữ rừng dâu lửa Xích Tang.', techs: ['truong_xuan_cong'], resources: ['w5_lm_phu_tang_chi'], industries: ['Linh mộc'], allies: ['sect_nv_d1_xich_viem'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'hoa_dan_phu', contribCost: 25 }] },
  { id: 'sect_nv_m4_viem_the', name: 'Viêm Thể Môn', continentId: 'chau_nam_viem', regionId: 'reg_nv_hoa_son', locationId: 'loc_nv_sect_hq_m4', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Thể tu', leaderName: 'Viêm Cốt', leaderRealm: 3, discipleCount: 330, joinMinRealm: 2, desc: 'Tiểu tông lấy hơi nóng địa mạch rèn luyện thân thể.', techs: ['p5_thai_co_than_ma_the'], resources: ['w5_kl_xich_kim_can'], industries: ['Chiến vệ'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'bo_huyet_dan', contribCost: 65 }] },
  { id: 'sect_nv_m5_dung_nham_tran', name: 'Dung Nham Trận Quán', continentId: 'chau_nam_viem', regionId: 'reg_nv_dung_nham', locationId: 'loc_nv_sect_hq_m5', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Trận pháp', leaderName: 'Hỏa Trận Tử', leaderRealm: 3, discipleCount: 240, joinMinRealm: 3, desc: 'Tiểu tông trận pháp chuyên dựng trận tị hỏa.', techs: ['p5_tran_dao_thien_thu'], resources: ['w5_dh_dia_mach_tinh_hoa'], industries: ['Trận bàn'], allies: ['sect_nv_t2_thanh_lien_coc'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 68 }] },
  { id: 'sect_nv_m6_quy_hoa', name: 'Quỷ Hỏa Am', continentId: 'chau_nam_viem', regionId: 'reg_nv_doc_chuong', locationId: 'loc_nv_sect_hq_m6', tier: 'tieu_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Quỷ Hỏa Bà', leaderRealm: 3, discipleCount: 290, joinMinRealm: 3, desc: 'Tiểu tông ma đạo thu gom U Minh Quỷ Hỏa.', techs: ['p5_tu_la_dao'], resources: ['w5_dh_u_minh_quy_hoa'], industries: ['Quỷ hỏa'], allies: ['sect_nv_d3_van_doc'], rivals: [], status: 'chien_tranh', shop: [{ itemId: 'thanh_doc_dan', contribCost: 34 }] },
  { id: 'sect_nv_m7_hoa_o', name: 'Hỏa Ô Giáo', continentId: 'chau_nam_viem', regionId: 'reg_nv_cam_hoa', locationId: 'loc_nv_sect_hq_m7', tier: 'tieu_tong', alignment: 'Ma đạo', archetype: 'Cổ tu', leaderName: 'Kim Ô Sứ', leaderRealm: 4, discipleCount: 310, joinMinRealm: 4, desc: 'Tiểu tông cuồng tín tôn thờ Kim Ô cổ thần.', techs: ['tech_s9_hoa_than_hoa_nguyen'], resources: ['w5_dh_kim_o_tan_diem'], industries: ['Dị hỏa'], allies: [], rivals: ['sect_nv_d2_phan_thien_dan'], status: 'an_cu', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 170 }] },

  // =========================================================================
  // TÂY KIM (3 Đại, 5 Trung, 7 Tiểu = 15)
  // =========================================================================
  { id: 'sect_tk_d1_van_kiem', name: 'Vạn Kiếm Thánh Tông', continentId: 'chau_tay_kim', regionId: 'reg_tk_kiem_khau', locationId: 'loc_tk_sect_hq_d1', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Kiếm tu', leaderName: 'Kiếm Vô Ngân', leaderRealm: 5, discipleCount: 3600, joinMinRealm: 3, desc: 'Đại tông kiếm đạo tối cao Tây Kim Chiến Khư, kế thừa một phần Kiếm Bi thượng cổ.', techs: ['van_kiem_quy_nhat_quyet', 'tech_s9_hoa_than_kiem_tam'], resources: ['w5_kt_kiem_tinh_thach', 'w5_tl_kiem_bi_tan_van'], industries: ['Kiếm thuật', 'Rèn kiếm'], allies: ['sect_tk_d2_tram_ma', 'sect_tk_t1_bach_kim'], rivals: ['sect_tk_t4_huyet_sat'], status: 'hung_thinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 60 }, { itemId: 'loi_kich_phu', contribCost: 120 }, { itemId: 'dien_tho_dan', contribCost: 420 }] },
  { id: 'sect_tk_d2_tram_ma', name: 'Trảm Ma Chiến Điện', continentId: 'chau_tay_kim', regionId: 'reg_tk_huyet_chien', locationId: 'loc_tk_sect_hq_d2', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Thể tu', leaderName: 'Chiến Thần Phá Thiên', leaderRealm: 5, discipleCount: 3100, joinMinRealm: 3, desc: 'Đại tông chiến tu – thể tu trấn giữ chiến trường cổ khỏi ma triều.', techs: ['p5_thai_co_than_ma_the', 'p5_chien_than_quyet'], resources: ['w5_kl_huyen_loi_kim'], industries: ['Phòng tuyến', 'Chiến giáp'], allies: ['sect_tk_d1_van_kiem'], rivals: ['sect_tk_t4_huyet_sat', 'sect_tk_m5_van_cot'], status: 'chien_tranh', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 175 }, { itemId: 'loi_kich_phu', contribCost: 115 }] },
  { id: 'sect_tk_d3_thien_co', name: 'Thiên Cơ Cổ Tông', continentId: 'chau_tay_kim', regionId: 'reg_tk_co_dien', locationId: 'loc_tk_sect_hq_d3', tier: 'dai_tong', alignment: 'Trung lập', archetype: 'Trận pháp', leaderName: 'Thiên Cơ Lão Tổ', leaderRealm: 5, discipleCount: 2500, joinMinRealm: 3, desc: 'Đại tông cơ quan khôi lỗi và đại trận cổ lưu truyền từ Thượng Cổ Kỷ.', techs: ['p5_tran_dao_thien_thu', 'p5_dai_dien_than_hon'], resources: ['w5_nl_hu_khong_thiet', 'w5_kl_tinh_than_kim'], industries: ['Khôi lỗi', 'Truyền tống'], allies: ['sect_tk_t3_co_quan_mon'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'don_phu', contribCost: 40 }, { itemId: 'p5_dan_thien_nguyen_mp', contribCost: 175 }] },
  { id: 'sect_tk_t1_bach_kim', name: 'Bạch Kim Kiếm Các', continentId: 'chau_tay_kim', regionId: 'reg_tk_kiem_khau', locationId: 'loc_tk_sect_hq_t1', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Kiếm tu', leaderName: 'Bạch Kim Tử', leaderRealm: 4, discipleCount: 1180, joinMinRealm: 3, desc: 'Trung tông chuyên kiếm ý sắc bén xuyên giáp.', techs: ['p5_huyen_kiem_quyet'], resources: ['w5_kl_tinh_than_kim'], industries: ['Kiếm thuật'], allies: ['sect_tk_d1_van_kiem'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 62 }] },
  { id: 'sect_tk_t2_than_thiet', name: 'Thần Thiết Môn', continentId: 'chau_tay_kim', regionId: 'reg_tk_thiet_linh', locationId: 'loc_tk_sect_hq_t2', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Thiết Đế', leaderRealm: 4, discipleCount: 1320, joinMinRealm: 3, desc: 'Trung tông luyện khí chế tạo trọng binh và hộ giáp.', techs: ['p5_kim_cang_the'], resources: ['w5_kl_o_thiet_tinh'], industries: ['Luyện khí', 'Khai khoáng'], allies: ['sect_tk_m4_o_thiet'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'tinh_thiet', contribCost: 24 }] },
  { id: 'sect_tk_t3_co_quan_mon', name: 'Cơ Quan Thánh Môn', continentId: 'chau_tay_kim', regionId: 'reg_tk_co_dien', locationId: 'loc_tk_sect_hq_t3', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Cơ Xảo Công', leaderRealm: 4, discipleCount: 960, joinMinRealm: 3, desc: 'Trung tông chế tạo khôi lỗi chiến đấu và trận pháp bảo vệ.', techs: ['p5_tran_dao_thien_thu'], resources: ['w5_nl_hu_khong_thiet'], industries: ['Khôi lỗi'], allies: ['sect_tk_d3_thien_co'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 68 }] },
  { id: 'sect_tk_t4_huyet_sat', name: 'Huyết Sát Ma Tông', continentId: 'chau_tay_kim', regionId: 'reg_tk_huyet_chien', locationId: 'loc_tk_sect_hq_t4', tier: 'trung_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Huyết Sát Quân', leaderRealm: 4, discipleCount: 1250, joinMinRealm: 4, desc: 'Trung tông ma đạo hấp thu sát khí cổ chiến trường.', techs: ['p5_tu_la_dao'], resources: ['w5_yt_ma_huyet_tinh'], industries: ['Ma binh'], allies: ['sect_tk_m5_van_cot'], rivals: ['sect_tk_d1_van_kiem', 'sect_tk_d2_tram_ma'], status: 'chien_tranh', shop: [{ itemId: 'bo_huyet_dan', contribCost: 65 }] },
  { id: 'sect_tk_t5_loi_thiet', name: 'Lôi Thiết Tông', continentId: 'chau_tay_kim', regionId: 'reg_tk_huyet_chien', locationId: 'loc_tk_sect_hq_t5', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Lôi tu', leaderName: 'Lôi Thiết Tướng', leaderRealm: 4, discipleCount: 1080, joinMinRealm: 3, desc: 'Trung tông kim – lôi phối hợp tuần tiễu Lôi Hồn Hạp.', techs: ['cuu_tieu_loi_phap'], resources: ['w5_kl_huyen_loi_kim'], industries: ['Phù lôi', 'Hộ vệ'], allies: ['sect_tk_d2_tram_ma'], rivals: ['sect_tk_t4_huyet_sat'], status: 'on_dinh', shop: [{ itemId: 'loi_kich_phu', contribCost: 110 }] },
  { id: 'sect_tk_m1_kim_cuong', name: 'Kim Cương Viện', continentId: 'chau_tay_kim', regionId: 'reg_tk_thiet_linh', locationId: 'loc_tk_sect_hq_m1', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Thể tu', leaderName: 'Kim Cương Tăng', leaderRealm: 3, discipleCount: 310, joinMinRealm: 3, desc: 'Tiểu tông rèn thể bất hoại giữa Huyền Thiết Lĩnh.', techs: ['p5_kim_cang_the'], resources: ['w5_lq_kim_cuong_hach'], industries: ['Hộ pháp'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 60 }] },
  { id: 'sect_tk_m2_lac_phong', name: 'Lạc Phong Kiếm Phái', continentId: 'chau_tay_kim', regionId: 'reg_tk_kiem_khau', locationId: 'loc_tk_sect_hq_m2', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Kiếm tu', leaderName: 'Phong Lạc', leaderRealm: 3, discipleCount: 280, joinMinRealm: 3, desc: 'Tiểu tông kiếm nhanh theo phong – kim.', techs: ['p5_huyen_kiem_quyet'], resources: ['w5_lt_kim_phong_cuc'], industries: ['Ám sát'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'don_phu', contribCost: 42 }] },
  { id: 'sect_tk_m3_tan_kiem', name: 'Tàn Kiếm Đường', continentId: 'chau_tay_kim', regionId: 'reg_tk_kiem_khau', locationId: 'loc_tk_sect_hq_m3', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Cổ tu', leaderName: 'Kiếm Cũ Lão', leaderRealm: 3, discipleCount: 240, joinMinRealm: 3, desc: 'Tiểu tông phục chế cổ kiếm và bia văn.', techs: ['van_kiem_quy_nhat_quyet'], resources: ['w5_tl_kiem_bi_tan_van'], industries: ['Phục chế'], allies: ['sect_tk_d1_van_kiem'], rivals: [], status: 'an_cu', shop: [{ itemId: 'co_ban_dan', contribCost: 85 }] },
  { id: 'sect_tk_m4_o_thiet', name: 'Ô Thiết Lò', continentId: 'chau_tay_kim', regionId: 'reg_tk_thiet_linh', locationId: 'loc_tk_sect_hq_m4', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Lò Chủ Vương', leaderRealm: 3, discipleCount: 360, joinMinRealm: 3, desc: 'Tiểu tông rèn khí dân dụng và phôi kiếm.', techs: ['p5_kim_cang_the'], resources: ['w5_kl_o_thiet_tinh'], industries: ['Rèn khí'], allies: ['sect_tk_t2_than_thiet'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'tinh_thiet', contribCost: 22 }] },
  { id: 'sect_tk_m5_van_cot', name: 'Vạn Cốt Phái', continentId: 'chau_tay_kim', regionId: 'reg_tk_huyet_chien', locationId: 'loc_tk_sect_hq_m5', tier: 'tieu_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Cốt Ma', leaderRealm: 4, discipleCount: 320, joinMinRealm: 4, desc: 'Tiểu tông ma đạo luyện cốt khôi lỗi.', techs: ['p5_tu_la_dao'], resources: ['w5_dh_u_minh_quy_hoa'], industries: ['Cốt binh'], allies: ['sect_tk_t4_huyet_sat'], rivals: ['sect_tk_d2_tram_ma'], status: 'chien_tranh', shop: [{ itemId: 'bo_huyet_dan', contribCost: 66 }] },
  { id: 'sect_tk_m6_tinh_quang', name: 'Tinh Quang Quán', continentId: 'chau_tay_kim', regionId: 'reg_tk_co_dien', locationId: 'loc_tk_sect_hq_m6', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Phù đạo', leaderName: 'Tinh Quang Đạo Nhân', leaderRealm: 3, discipleCount: 260, joinMinRealm: 3, desc: 'Tiểu tông khắc phù lục tinh quang phòng ngự.', techs: ['p5_tran_dao_thien_thu'], resources: ['w5_kl_tinh_than_kim'], industries: ['Chế phù'], allies: ['sect_tk_d3_thien_co'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'kim_cang_phu', contribCost: 60 }] },
  { id: 'sect_tk_m7_tram_tien_tram', name: 'Trảm Tiên Tiền Trạm', continentId: 'chau_tay_kim', regionId: 'reg_tk_cam_vuc', locationId: 'loc_tk_sect_hq_m7', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Kiếm tu', leaderName: 'Thủ Vực Lão Nhân', leaderRealm: 5, discipleCount: 210, joinMinRealm: 5, desc: 'Tiểu tông canh ranh giới cấm địa Trảm Tiên Cấm Vực.', techs: ['tech_s9_hoa_than_kiem_tam'], resources: ['w5_kl_tien_thiet_mau'], industries: ['Canh gác'], allies: ['sect_tk_d1_van_kiem'], rivals: [], status: 'an_cu', shop: [{ itemId: 'cuu_chuyen_dan', contribCost: 900 }] },

  // =========================================================================
  // THƯƠNG HẢI (3 Đại, 5 Trung, 7 Tiểu = 15)
  // =========================================================================
  { id: 'sect_th_d1_van_tinh', name: 'Vạn Tinh Hải Tông', continentId: 'chau_thuong_hai', regionId: 'reg_th_quan_dao', locationId: 'loc_th_sect_hq_d1', tier: 'dai_tong', alignment: 'Trung lập', archetype: 'Ngũ hành', leaderName: 'Hải Vân Đạo Trưởng', leaderRealm: 6, discipleCount: 4200, joinMinRealm: 4, desc: 'Đệ nhất đại tông hải đạo Thương Hải, bảo trợ Vạn Tinh Quần Đảo.', techs: ['p5_hon_don_tien_kinh', 'p5_tu_linh_tam_phap'], resources: ['w5_kt_hai_tinh_khoang', 'w5_tl_hai_do_co'], industries: ['Hàng hải', 'Thương cảng'], allies: ['sect_th_d2_san_ho_de', 'sect_th_t2_thanh_lan_tong'], rivals: ['sect_th_m6_hac_trieu'], status: 'hung_thinh', shop: [{ itemId: 'dien_tho_dan', contribCost: 380 }, { itemId: 'cuu_chuyen_dan', contribCost: 850 }, { itemId: 'p5_dan_thien_nguyen_mp', contribCost: 165 }] },
  { id: 'sect_th_d2_san_ho_de', name: 'Lưu Ly Long Tông', continentId: 'chau_thuong_hai', regionId: 'reg_th_san_ho', locationId: 'loc_th_sect_hq_d2', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Thể tu', leaderName: 'Long Nữ Lưu Ly', leaderRealm: 6, discipleCount: 3500, joinMinRealm: 4, desc: 'Đại tông kết minh cùng thủy tộc và huyết mạch long tộc.', techs: ['p5_thai_co_than_ma_the', 'p5_thien_dao_hoa_giai'], resources: ['w5_nl_long_hon_thach', 'w5_ly_bich_hai_tuy'], industries: ['Châu báu biển', 'Đan thủy'], allies: ['sect_th_d1_van_tinh', 'sect_th_t1_san_ho_cung'], rivals: ['sect_th_m6_hac_trieu'], status: 'hung_thinh', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 165 }, { itemId: 'cuu_chuyen_dan', contribCost: 820 }] },
  { id: 'sect_th_d3_loi_hai_dien', name: 'Cửu Tiêu Lôi Hải Điện', continentId: 'chau_thuong_hai', regionId: 'reg_th_bao_phong', locationId: 'loc_th_sect_hq_d3', tier: 'dai_tong', alignment: 'Chính đạo', archetype: 'Lôi tu', leaderName: 'Lôi Đế Thương Hải', leaderRealm: 6, discipleCount: 2900, joinMinRealm: 5, desc: 'Đại tông lôi tu đỉnh cao, chuyên dẫn thiên lôi rèn luyện đạo quả.', techs: ['tech_s9_hoa_than_loi_quyet', 'p5_loi_dinh_thien_ton'], resources: ['w5_lq_loi_van_qua', 'w5_ly_tu_loi_thuy'], industries: ['Kháng lôi', 'Lôi phù'], allies: ['sect_th_t3_tu_loi_thuyen'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'loi_kich_phu', contribCost: 105 }, { itemId: 'cuu_chuyen_dan', contribCost: 840 }] },
  { id: 'sect_th_t1_san_ho_cung', name: 'San Hô Thủy Cung', continentId: 'chau_thuong_hai', regionId: 'reg_th_san_ho', locationId: 'loc_th_sect_hq_t1', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Đan đạo', leaderName: 'San Hô Tiên Cô', leaderRealm: 5, discipleCount: 1240, joinMinRealm: 4, desc: 'Trung tông đan đạo thủy hệ thân thiết với Giao Nhân Hải Trấn.', techs: ['p5_dan_dao_chan_giai'], resources: ['w5_lq_huyen_hai_chau_qua'], industries: ['Luyện đan thủy'], allies: ['sect_th_d2_san_ho_de'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_thien_nguyen_mp', contribCost: 160 }] },
  { id: 'sect_th_t2_thanh_lan_tong', name: 'Thanh Lân Hải Tông', continentId: 'chau_thuong_hai', regionId: 'reg_th_quan_dao', locationId: 'loc_th_sect_hq_t2', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Ngự thú', leaderName: 'Thanh Lân Sứ', leaderRealm: 5, discipleCount: 1180, joinMinRealm: 4, desc: 'Trung tông ngự thú huấn luyện thủy thú và giao long nhỏ.', techs: ['p5_ngu_thu_bao_dien'], resources: ['w5_yt_giao_long_can'], industries: ['Hải thú'], allies: ['sect_th_d1_van_tinh'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 165 }] },
  { id: 'sect_th_t3_tu_loi_thuyen', name: 'Tử Lôi Thuyền Môn', continentId: 'chau_thuong_hai', regionId: 'reg_th_bao_phong', locationId: 'loc_th_sect_hq_t3', tier: 'trung_tong', alignment: 'Trung lập', archetype: 'Luyện khí', leaderName: 'Thuyền Chủ Tử Lôi', leaderRealm: 5, discipleCount: 1090, joinMinRealm: 5, desc: 'Trung tông luyện khí đóng phi thuyền kháng bão biển.', techs: ['cuu_tieu_loi_phap'], resources: ['w5_lm_loi_kich_moc'], industries: ['Đóng thuyền'], allies: ['sect_th_d3_loi_hai_dien'], rivals: [], status: 'hung_thinh', shop: [{ itemId: 'loi_kich_phu', contribCost: 112 }] },
  { id: 'sect_th_t4_tham_hai_mon', name: 'Thâm Hải Trấn Môn', continentId: 'chau_thuong_hai', regionId: 'reg_th_vuc_sau', locationId: 'loc_th_sect_hq_t4', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Trận pháp', leaderName: 'Trấn Uyên Tướng Quân', leaderRealm: 6, discipleCount: 1400, joinMinRealm: 5, desc: 'Trung tông bảo vệ trận ấn đáy biển trước mối họa Ngoại Kiếp.', techs: ['p5_tran_dao_thien_thu'], resources: ['w5_ly_nhat_nguyen_trong_thuy'], industries: ['Trấn thủ'], allies: ['sect_th_d1_van_tinh'], rivals: ['sect_th_m6_hac_trieu'], status: 'chien_tranh', shop: [{ itemId: 'dien_tho_dan', contribCost: 390 }] },
  { id: 'sect_th_t5_tien_hai_kiem', name: 'Tiên Hải Kiếm Các', continentId: 'chau_thuong_hai', regionId: 'reg_th_cam_hai', locationId: 'loc_th_sect_hq_t5', tier: 'trung_tong', alignment: 'Chính đạo', archetype: 'Kiếm tu', leaderName: 'Vọng Tiên Kiếm', leaderRealm: 7, discipleCount: 920, joinMinRealm: 6, desc: 'Trung tông kiếm tu đỉnh cao chờ thời cơ tiến vào Bồng Lai.', techs: ['tech_s9_hoa_than_kiem_tam'], resources: ['w5_nl_tien_van_ngoc'], industries: ['Kiếm thuật'], allies: [], rivals: [], status: 'an_cu', shop: [{ itemId: 'cuu_chuyen_dan', contribCost: 800 }] },
  { id: 'sect_th_m1_hai_van', name: 'Hải Vân Bang', continentId: 'chau_thuong_hai', regionId: 'reg_th_quan_dao', locationId: 'loc_th_sect_hq_m1', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Ngũ hành', leaderName: 'Hải Vân Chủ', leaderRealm: 4, discipleCount: 420, joinMinRealm: 4, desc: 'Tiểu tông buôn bán hải đồ và linh trúc.', techs: ['p5_luu_van_bo'], resources: ['w5_lt_hai_van_truc'], industries: ['Thương mại'], allies: ['sect_th_d1_van_tinh'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'don_phu', contribCost: 40 }] },
  { id: 'sect_th_m2_thuy_mau', name: 'Thủy Mẫu Đường', continentId: 'chau_thuong_hai', regionId: 'reg_th_quan_dao', locationId: 'loc_th_sect_hq_m2', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Độc đạo', leaderName: 'Thủy Mẫu Cô', leaderRealm: 4, discipleCount: 310, joinMinRealm: 4, desc: 'Tiểu tông luyện độc từ sứa biển sâu.', techs: ['p5_tu_linh_tam_phap'], resources: ['w5_yt_doc_nang_trung'], industries: ['Độc dược'], allies: [], rivals: [], status: 'on_dinh', shop: [{ itemId: 'thanh_doc_dan', contribCost: 30 }] },
  { id: 'sect_th_m3_hai_tao', name: 'Hải Tảo Dược Viện', continentId: 'chau_thuong_hai', regionId: 'reg_th_san_ho', locationId: 'loc_th_sect_hq_m3', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Đan đạo', leaderName: 'Dược Hải Ông', leaderRealm: 4, discipleCount: 280, joinMinRealm: 4, desc: 'Tiểu tông nuôi trồng tảo linh đáy biển.', techs: ['p5_dan_dao_chan_giai'], resources: ['w5_li_hai_hon_tinh'], industries: ['Dược thảo biển'], allies: ['sect_th_t1_san_ho_cung'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_thien_nguyen_mp', contribCost: 165 }] },
  { id: 'sect_th_m4_bich_trieu', name: 'Bích Triều Phái', continentId: 'chau_thuong_hai', regionId: 'reg_th_san_ho', locationId: 'loc_th_sect_hq_m4', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Âm dương', leaderName: 'Triều Sinh Tử', leaderRealm: 4, discipleCount: 300, joinMinRealm: 4, desc: 'Tiểu tông thuận theo thủy triều điều hòa âm dương.', techs: ['p5_tu_linh_tam_phap'], resources: ['w5_ly_bich_hai_tuy'], industries: ['Thủy triều'], allies: ['sect_th_d2_san_ho_de'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'p5_dan_phuong_huyet_hp', contribCost: 165 }] },
  { id: 'sect_th_m5_phong_loi', name: 'Phong Lôi Đảo', continentId: 'chau_thuong_hai', regionId: 'reg_th_bao_phong', locationId: 'loc_th_sect_hq_m5', tier: 'tieu_tong', alignment: 'Trung lập', archetype: 'Phù đạo', leaderName: 'Phong Lôi Sư', leaderRealm: 5, discipleCount: 340, joinMinRealm: 5, desc: 'Tiểu tông chế tạo phù kháng sét trên biển bão.', techs: ['cuu_tieu_loi_phap'], resources: ['w5_li_loi_tinh'], industries: ['Chế phù'], allies: ['sect_th_d3_loi_hai_dien'], rivals: [], status: 'on_dinh', shop: [{ itemId: 'loi_kich_phu', contribCost: 108 }] },
  { id: 'sect_th_m6_hac_trieu', name: 'Hắc Triều Giáo', continentId: 'chau_thuong_hai', regionId: 'reg_th_vuc_sau', locationId: 'loc_th_sect_hq_m6', tier: 'tieu_tong', alignment: 'Ma đạo', archetype: 'Ma đạo', leaderName: 'Hắc Triều Ma', leaderRealm: 5, discipleCount: 410, joinMinRealm: 5, desc: 'Tiểu tông ma đạo lẩn khuất dưới vực sâu Cửu U.', techs: ['p5_tu_la_dao'], resources: ['w5_lt_thai_hu_lan'], industries: ['Cướp biển'], allies: [], rivals: ['sect_th_d1_van_tinh', 'sect_th_t4_tham_hai_mon'], status: 'chien_tranh', shop: [{ itemId: 'dien_tho_dan', contribCost: 395 }] },
  { id: 'sect_th_m7_cam_lo', name: 'Cam Lộ Am', continentId: 'chau_thuong_hai', regionId: 'reg_th_cam_hai', locationId: 'loc_th_sect_hq_m7', tier: 'tieu_tong', alignment: 'Chính đạo', archetype: 'Đan đạo', leaderName: 'Cam Lộ Tiên Cô', leaderRealm: 6, discipleCount: 190, joinMinRealm: 6, desc: 'Tiểu tông canh giữ vườn linh dược ngoại vi Bồng Lai.', techs: ['p5_dan_dao_chan_giai'], resources: ['w5_ly_cam_lo_tien_thuy'], industries: ['Tiên dược'], allies: ['sect_th_t5_tien_hai_kiem'], rivals: [], status: 'an_cu', shop: [{ itemId: 'cuu_chuyen_dan', contribCost: 810 }] },
];

const REGION_RECRUIT_HUB: Record<string, string[]> = {
  reg_dl_binh_nguyen: ['phuong_thi', 'loc_dl_phong_lam_thanh'],
  reg_dl_thanh_van: ['loc_dl_thanh_van_phuong', 'loc_dl_thanh_moc_de_thanh'],
  reg_dl_u_minh: ['loc_dl_trung_linh_tran', 'loc_dl_ngoc_khe_thanh'],
  reg_dl_co_phai: ['loc_dl_tieu_huyen_thanh'],
  reg_dl_thach_coc: ['loc_dl_van_thuong_thanh'],
  reg_bh_bang_ho: ['loc_bh_bang_khe_tran', 'loc_bh_han_ngoc_thanh'],
  reg_bh_tuyet_son: ['loc_bh_bach_tuyet_tran', 'loc_bh_bac_huyen_than_thanh'],
  reg_bh_han_coc: ['loc_bh_suong_lam_tran', 'loc_bh_tuyet_phong_thanh'],
  reg_bh_co_tich: ['loc_bh_co_tuyet_phuong', 'loc_bh_tinh_ha_thanh'],
  reg_bh_cam_bang: ['loc_bh_vinh_bang_phuong'],
  reg_nv_sa_mac: ['loc_nv_hoang_sa_phuong', 'loc_nv_xich_sa_tran'],
  reg_nv_hoa_son: ['loc_nv_hoa_thach_tran', 'loc_nv_dan_hoa_thanh'],
  reg_nv_dung_nham: ['loc_nv_dung_tinh_thanh'],
  reg_nv_doc_chuong: ['loc_nv_chuong_duoc_tran', 'loc_nv_doc_trach_thanh'],
  reg_nv_cam_hoa: ['loc_nv_cuu_u_phuong'],
  reg_tk_kiem_khau: ['loc_tk_kiem_khau_tran', 'loc_tk_kim_phong_thanh'],
  reg_tk_thiet_linh: ['loc_tk_than_binh_phuong', 'loc_tk_thiet_mo_tran'],
  reg_tk_huyet_chien: ['loc_tk_chien_hon_phuong', 'loc_tk_ma_phong_linh'],
  reg_tk_co_dien: ['loc_tk_linh_van_tran', 'loc_tk_co_xa_thanh'],
  reg_tk_cam_vuc: ['loc_tk_chien_hon_phuong', 'loc_tk_kiem_tong'],
  reg_th_quan_dao: ['loc_th_hai_van_phuong', 'loc_th_hai_tinh_thanh'],
  reg_th_san_ho: ['loc_th_bich_hai_tran', 'loc_th_giao_nhan_tran'],
  reg_th_bao_phong: ['loc_th_cuong_phong_tran', 'loc_th_loi_dao_thanh'],
  reg_th_vuc_sau: ['loc_th_tham_uyen_thanh'],
  reg_th_cam_hai: ['loc_th_bong_lai_phuong'],
};

const REGION_CONTROLLED_HUB: Record<string, string[]> = {
  reg_dl_binh_nguyen: ['loc_dl_bach_thao_vien', 'loc_dl_ngoc_mach_ha'],
  reg_dl_thanh_van: ['loc_dl_van_tuyen_phong', 'loc_dl_bach_diep_coc'],
  reg_dl_u_minh: ['u_minh_lam', 'loc_dl_am_vu_dam'],
  reg_dl_co_phai: ['loc_dl_co_tong_dai', 'loc_dl_thanh_duoc_coc'],
  reg_dl_thach_coc: ['loc_dl_o_thiet_mo', 'loc_dl_huyen_thach_son'],
  reg_bh_bang_ho: ['loc_bh_bang_ho_bo', 'loc_bh_han_lien_dao'],
  reg_bh_tuyet_son: ['loc_bh_bac_minh_phong', 'loc_bh_van_nien_bang_lam'],
  reg_bh_han_coc: ['loc_bh_han_phong_hiep', 'loc_bh_suong_hon_dong'],
  reg_bh_co_tich: ['loc_bh_bang_thanh_khuc', 'loc_bh_tinh_ha_dai'],
  reg_bh_cam_bang: ['loc_bh_vinh_dong_uyen', 'loc_bh_han_ma_dai'],
  reg_nv_sa_mac: ['loc_nv_xich_hat_vuc', 'loc_nv_van_tinh_sa'],
  reg_nv_hoa_son: ['loc_nv_phan_thien_dinh', 'loc_nv_luyen_khi_coc'],
  reg_nv_dung_nham: ['loc_nv_dung_nham_ha', 'loc_nv_viem_de_dien'],
  reg_nv_doc_chuong: ['loc_nv_chuong_khi_dam', 'loc_nv_van_xa_coc'],
  reg_nv_cam_hoa: ['loc_nv_cuu_u_hoa_vuc', 'loc_nv_kim_o_to'],
  reg_tk_kiem_khau: ['loc_tk_van_kiem_khau', 'loc_tk_phong_kim_coc'],
  reg_tk_thiet_linh: ['loc_tk_huyen_thiet_dinh', 'loc_tk_kim_tuc_quat'],
  reg_tk_huyet_chien: ['loc_tk_huyet_chien_binh', 'loc_tk_loi_hon_vuc'],
  reg_tk_co_dien: ['loc_tk_thien_co_tong', 'loc_tk_co_xa_bi_canh'],
  reg_tk_cam_vuc: ['loc_tk_tram_tien_vuc', 'loc_tk_tien_kiem_khe'],
  reg_th_quan_dao: ['loc_th_thanh_lan_dao', 'loc_th_doc_thuy_vinh'],
  reg_th_san_ho: ['loc_th_luu_ly_cung', 'loc_th_hai_tao_lam'],
  reg_th_bao_phong: ['loc_th_loi_bao_vuc', 'loc_th_tinh_loi_dai'],
  reg_th_vuc_sau: ['loc_th_cuu_u_uyen', 'loc_th_hai_ma_di_tich'],
  reg_th_cam_hai: ['loc_th_bong_lai_dao', 'loc_th_tien_kinh_cac'],
};

function archetypeRootRecommendation(archetype: string): { roots: string[]; bestRootOrPhysique: string } {
  const lower = archetype.toLowerCase();
  if (lower.includes('kiếm')) {
    return {
      roots: ['Kim Linh Căn', 'Phong Linh Căn', 'Kiếm Linh Căn'],
      bestRootOrPhysique: 'Thiên/Song Linh Căn hệ Kim – Phong hoặc Kiếm Tâm Thông Minh Thể',
    };
  }
  if (lower.includes('đan') || lower.includes('ngũ hành')) {
    return {
      roots: ['Mộc Linh Căn', 'Hỏa Linh Căn', 'Mộc Hỏa Song Linh Căn'],
      bestRootOrPhysique: 'Mộc – Hỏa Song Linh Căn hoặc Thanh Mộc Đạo Thể',
    };
  }
  if (lower.includes('băng')) {
    return {
      roots: ['Băng Biến Dị Căn', 'Thủy Linh Căn'],
      bestRootOrPhysique: 'Băng Biến Dị Linh Căn hoặc Huyền Âm Băng Thể',
    };
  }
  if (lower.includes('lôi')) {
    return {
      roots: ['Lôi Biến Dị Căn', 'Kim Linh Căn'],
      bestRootOrPhysique: 'Lôi Biến Dị Linh Căn hoặc Lôi Phạt Chiến Thể',
    };
  }
  if (lower.includes('khí') || lower.includes('thể')) {
    return {
      roots: ['Hỏa Linh Căn', 'Kim Linh Căn', 'Thổ Linh Căn'],
      bestRootOrPhysique: 'Kim – Hỏa Song Linh Căn hoặc Thái Cổ Thần Ma Thể',
    };
  }
  if (lower.includes('trận') || lower.includes('phù') || lower.includes('cổ')) {
    return {
      roots: ['Thủy Linh Căn', 'Thổ Linh Căn', 'Âm Dương Linh Căn'],
      bestRootOrPhysique: 'Ngộ tính cao + Minh Tâm Đạo Thể / Tinh Thần Thể',
    };
  }
  if (lower.includes('ma') || lower.includes('độc')) {
    return {
      roots: ['Ám Linh Căn', 'Độc Linh Căn', 'Huyết Sát Căn'],
      bestRootOrPhysique: 'U Minh Ma Thể / Huyết Ma Đạo Thể',
    };
  }
  if (lower.includes('thú')) {
    return {
      roots: ['Mộc Linh Căn', 'Thổ Linh Căn'],
      bestRootOrPhysique: 'Mộc – Thổ Song Linh Căn hoặc Thú Linh Thân Hòa Thể',
    };
  }
  return {
    roots: ['Song Linh Căn', 'Ngũ Hành Linh Căn'],
    bestRootOrPhysique: 'Song Linh Căn trở lên với căn cơ ổn định',
  };
}

function buildSectDossierFields(input: {
  id: string;
  name: string;
  locationId: string;
  continentId: string;
  regionId: string;
  tier: SectTier;
  alignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  archetype: string;
  leaderRealm: number;
  joinMinRealm: number;
  ranks: string[];
  industries: string[];
  rivals: string[];
  status: 'hung_thinh' | 'on_dinh' | 'suy_yeu' | 'chien_tranh' | 'an_cu';
}): Partial<SectDef> {
  const recruitHubs = REGION_RECRUIT_HUB[input.regionId] ?? [];
  const controlledNodes = REGION_CONTROLLED_HUB[input.regionId] ?? [];
  const recruitmentLocationIds = Array.from(
    new Set([input.locationId, ...(input.tier === 'tieu_tong' ? recruitHubs.slice(0, 1) : recruitHubs)])
  );
  const controlledLocationIds = Array.from(
    new Set([
      input.locationId,
      ...(input.tier === 'dai_tong' ? controlledNodes : input.tier === 'trung_tong' ? controlledNodes.slice(0, 1) : []),
    ])
  );
  const elderRealm = Math.max(1, input.leaderRealm - 1);
  const eliteDiscipleRealm = Math.max(0, input.leaderRealm - 2);

  const aptitudeRequirement =
    input.tier === 'dai_tong'
      ? Math.min(68, 45 + input.joinMinRealm * 4)
      : input.tier === 'trung_tong'
        ? Math.min(58, 36 + input.joinMinRealm * 3)
        : Math.min(48, 25 + input.joinMinRealm * 3);

  const entryStones =
    input.tier === 'dai_tong'
      ? 40 + input.joinMinRealm * 45
      : input.tier === 'trung_tong'
        ? 30 + input.joinMinRealm * 25
        : 15 + input.joinMinRealm * 15;

  const periodicStones =
    input.tier === 'dai_tong' ? 15 + input.joinMinRealm * 5 : input.tier === 'trung_tong' ? 10 : 0;

  const cultBonus = input.tier === 'dai_tong' ? 22 : input.tier === 'trung_tong' ? 15 : 10;
  const shopDiscount = input.tier === 'dai_tong' ? 15 : input.tier === 'trung_tong' ? 12 : 8;
  const monthlyStonesBase = input.tier === 'dai_tong' ? 20 : input.tier === 'trung_tong' ? 14 : 10;
  const monthlyContribBase = input.tier === 'dai_tong' ? 10 : input.tier === 'trung_tong' ? 7 : 5;
  const caveArrayBonusPct = input.tier === 'dai_tong' ? 15 : input.tier === 'trung_tong' ? 10 : 6;

  const rootRec = archetypeRootRecommendation(input.archetype);

  const rules =
    input.alignment === 'Chính đạo'
      ? [
          'Cấm tàn sát phàm nhân vô tội hoặc phản bội đồng môn trong cùng trận doanh.',
          `Tuân thủ điều lệ tuần mạch và bảo vệ linh sản (${input.industries[0] ?? input.archetype}) của sơn môn.`,
          'Đệ tử nội môn trở lên phải hoàn thành định mức công vụ hoặc nộp cống hiến định kỳ.',
        ]
      : input.alignment === 'Ma đạo'
        ? [
            'Mạnh được yếu thua: không được biểu hiện nhu nhược làm mất uy thế tông môn.',
            'Nghiêm cấm tiết lộ bí pháp huyết tế / độc phương ra ngoài cho chính đạo.',
            'Khi có chiến sự với phe đối địch phải ưu tiên tham chiến hoặc nộp tài nguyên.',
          ]
        : [
            'Giữ trung lập trong phân tranh lớn trừ khi có lệnh triệu tập của Trưởng lão đường.',
            'Giao dịch sòng phẳng trong Tàng Bảo Các, không tự ý đoạt khoáng mạch của đồng minh.',
            'Hoàn thành kỳ hạn nhiệm vụ ngoại vụ hoặc đóng góp duy trì linh trận tông môn.',
          ];

  const punishments =
    input.alignment === 'Ma đạo'
      ? [
          'Vi phạm nhẹ: tịch thu cống hiến, phạt đan dược trấn áp ma khí.',
          'Phản bội giữa chừng: trục xuất vĩnh viễn khỏi sơn môn và treo lệnh truy sát toàn châu.',
          'Cấp trưởng lão phản xuất: thế lực đồng minh đồng loạt địch hóa, truy nã giá trị cao.',
        ]
      : [
          'Bỏ bê công vụ hoặc rời tông hòa bình: thu hồi 100% cống hiến, khóa tái gia nhập nhiều ngày.',
          'Phản bội khi đang giữ chức vụ cao hoặc nợ nhiệm vụ: cắt đứt quan hệ, phạt thanh danh.',
          'Bị trục xuất do phạm giới: vĩnh viễn cấm bái nhập lại và suy giảm thiện cảm các tông đồng minh.',
        ];

  const fameLevel =
    input.tier === 'dai_tong'
      ? 'Uy chấn Đại Châu · Đại phái chính thống'
      : input.tier === 'trung_tong'
        ? 'Danh tiếng khu vực · Thế lực trung kiên'
        : 'Tiểu phái bản địa · Tự chủ an cư';

  const dangerRating =
    input.status === 'chien_tranh'
      ? 'Cao (Đang chiến tranh / Xung đột biên giới)'
      : input.alignment === 'Ma đạo'
        ? 'Khá cao (Nội bộ cạnh tranh khốc liệt & thù địch Chính đạo)'
        : input.joinMinRealm >= 4
          ? 'Trung bình – Cao (Khu vực linh áp mạnh)'
          : 'An toàn – Ổn định';

  const difficultyLabel: SectDef['difficultyLabel'] =
    input.tier === 'dai_tong' && input.joinMinRealm >= 3
      ? 'Rất khó'
      : input.tier === 'dai_tong' || input.alignment === 'Ma đạo' || input.joinMinRealm >= 2
        ? 'Khó'
        : input.tier === 'trung_tong'
          ? 'Trung bình'
          : 'Dễ';

  const pros = [
    `Tăng +${cultBonus}% tốc độ tu luyện tại sơn môn và +${Math.round(cultBonus * 0.5)}% trong lãnh thổ trực thuộc.`,
    `Giảm ${shopDiscount}% chi phí trao đổi Tàng Bảo Các cùng bổng lộc ${monthlyStonesBase}+ LT/tháng.`,
    `Truyền thừa trực tiếp hệ ${input.archetype} với công pháp đặc trưng và chỉ điểm từ trưởng lão.`,
  ];

  const cons = [
    `Yêu cầu căn cơ tối thiểu ${aptitudeRequirement}/100 và lễ nhập môn ${entryStones} linh thạch.`,
    input.rivals.length > 0
      ? `Có quan hệ đối địch với ${input.rivals.length} thế lực khác, dễ bị cuốn vào xung đột.`
      : 'Rời tông môn sẽ mất toàn bộ điểm cống hiến và chịu thời gian kiêng kỵ gia nhập lại.',
    periodicStones > 0
      ? `Quy củ khắt khe, đòi hỏi cống hiến công vụ đều đặn (duy trì tương đương ${periodicStones} LT/tháng).`
      : 'Quy mô tài nguyên vừa phải, cần tự săn tìm thêm kỳ vật cao giai bên ngoài.',
  ];

  return {
    headquartersLocationId: input.locationId,
    recruitmentLocationIds,
    controlledLocationIds,
    elderRealm,
    eliteDiscipleRealm,
    aptitudeRequirement,
    recommendedRoots: rootRec.roots,
    entryCost: {
      spiritStones: entryStones,
      note: `Nộp lễ nhập môn ${entryStones} linh thạch tại trụ sở hoặc điểm tuyển nhận.`,
    },
    periodicCost: {
      spiritStones: periodicStones,
      duties:
        input.tier === 'dai_tong'
          ? 'Hoàn thành nhiệm vụ tông môn định kỳ và tuân thủ lệnh điều động bảo vệ linh mạch.'
          : 'Đóng góp nhiệm vụ ngoại môn và tham gia hộ vệ khu vực trực thuộc.',
    },
    rules,
    punishments,
    fameLevel,
    dangerRating,
    benefitsDetail: {
      cultivationBonusPct: cultBonus,
      shopDiscountPct: shopDiscount,
      monthlyStonesBase,
      monthlyContribBase,
      secretRealmAccess:
        input.tier === 'dai_tong'
          ? 'Ưu tiên nhận mật chỉ và danh ngạch khảo nghiệm bí cảnh trong đại châu.'
          : 'Được hỗ trợ tình báo tài nguyên và đạo lữ hộ pháp cấp khu vực.',
      elderGuidanceNote: `Trưởng lão ${input.archetype} định kỳ giảng đạo, hỗ trợ củng cố căn cơ và công pháp.`,
      caveArrayBonusPct,
      rankPerks: [
        `${input.ranks[0] ?? 'Nhập môn'}: Mở Tàng Bảo Các cơ bản & bổng lộc tháng.`,
        `${input.ranks[1] ?? 'Ngoại môn'}: Tăng bổng lộc & giảm phí trao đổi công pháp.`,
        `${input.ranks[Math.min(2, input.ranks.length - 1)]}: Mở quyền đổi đan/bí tịch trung cao giai.`,
        `${input.ranks[input.ranks.length - 1]}: Bổng lộc tối đa, ưu đãi cao nhất toàn tông môn.`,
      ],
    },
    pros,
    cons,
    bestArchetype: input.archetype,
    bestRootOrPhysique: rootRec.bestRootOrPhysique,
    biggestBenefit: `+${cultBonus}% tốc độ tu luyện tại sơn môn & giảm ${shopDiscount}% Tàng Bảo Các (${input.archetype}).`,
    biggestDrawback:
      input.rivals.length > 0
        ? `Căng thẳng đối địch (${input.rivals.length} phe) & cần căn cơ ${aptitudeRequirement}/100.`
        : `Yêu cầu căn cơ ${aptitudeRequirement}/100 và mất toàn bộ cống hiến nếu rời tông.`,
    difficultyLabel,
  };
}

export const STAGE11_2_SECTS: SectDef[] = SECT_SEEDS_74.map((s) => {
  const rk = RANKS_BY_TIER[s.tier];
  const tierLabel = s.tier === 'dai_tong' ? 'Đại tông môn' : s.tier === 'trung_tong' ? 'Trung tông môn' : 'Tiểu tông môn';
  const dossier = buildSectDossierFields({
    id: s.id,
    name: s.name,
    locationId: s.locationId,
    continentId: s.continentId,
    regionId: s.regionId,
    tier: s.tier,
    alignment: s.alignment,
    archetype: s.archetype,
    leaderRealm: s.leaderRealm,
    joinMinRealm: s.joinMinRealm,
    ranks: rk.ranks,
    industries: s.industries,
    rivals: s.rivals,
    status: s.status,
  });
  return {
    id: s.id,
    name: s.name,
    locationId: s.locationId,
    alignment: s.alignment,
    description: s.desc,
    ranks: [...rk.ranks],
    rankReqContrib: [...rk.req],
    joinMinRealm: s.joinMinRealm,
    perks: `${tierLabel} · Chuyên tu ${s.archetype} · +${dossier.benefitsDetail?.cultivationBonusPct ?? 12}% tu luyện tại sơn môn · Giảm ${dossier.benefitsDetail?.shopDiscountPct ?? 10}% Tàng Bảo Các.`,
    shopItems: s.shop,
    continentId: s.continentId,
    regionId: s.regionId,
    tier: s.tier,
    archetype: s.archetype,
    leaderName: s.leaderName,
    leaderRealm: s.leaderRealm,
    elders: [
      { name: `Đại Trưởng Lão ${s.name}`, role: 'Trưởng lão truyền công', realmIndex: Math.max(1, s.leaderRealm - 1) },
      { name: `Chấp Sự ${s.name}`, role: 'Trưởng lão ngoại vụ', realmIndex: Math.max(1, s.leaderRealm - 1) },
    ],
    discipleCount: s.discipleCount,
    signatureTechniques: s.techs,
    resources: s.resources,
    industries: s.industries,
    allies: s.allies,
    rivals: s.rivals,
    developmentStatus: s.status,
    questHooks: [`Nhiệm vụ đóng góp ${s.name}`, `Khảo nghiệm ${s.archetype}`],
    ...dossier,
  };
});

export interface NonSectFactionDef {
  id: string;
  name: string;
  kind: 'thanh_chu_phu' | 'gia_toc' | 'thuong_hoi';
  continentId: string;
  hqLocationId: string;
  leaderName: string;
  description: string;
}

/**
 * Separate non-sect factions (City Lord Mansions, Clans, Merchant Guilds)
 * — explicitly NOT counted toward the 75-sect quota.
 */
export const NON_SECT_FACTIONS: NonSectFactionDef[] = [
  // 10 Thành chủ phủ (one per Major City)
  { id: 'city_dl_binh_an', name: 'Bình An Thành Chủ Phủ', kind: 'thanh_chu_phu', continentId: 'chau_dong_lam', hqLocationId: 'pham_nhan_thanh', leaderName: 'Thành Chủ Lý Hạo', description: 'Cơ quan trị an và quản lý đại trận truyền tống liên châu tại Bình An Thành (Đại thành trung tâm Đông Lâm).' },
  { id: 'city_dl_thanh_moc', name: 'Thanh Mộc Thành Chủ Phủ', kind: 'thanh_chu_phu', continentId: 'chau_dong_lam', hqLocationId: 'loc_dl_thanh_moc_de_thanh', leaderName: 'Thành Chủ Mộc Trình', description: 'Giám sát dược lộ và đại trận liên châu Thanh Mộc Đế Thành.' },
  { id: 'city_bh_tuyet_ngan', name: 'Tuyết Ngân Thành Chủ Phủ', kind: 'thanh_chu_phu', continentId: 'chau_bac_huyen', hqLocationId: 'loc_bh_tuyet_ngan_thanh', leaderName: 'Băng Vô Trần', description: 'Quản lý thương cảng băng và đại trận liên châu phía nam Bắc Huyền.' },
  { id: 'city_bh_bac_huyen', name: 'Bắc Huyền Thần Thành Phủ', kind: 'thanh_chu_phu', continentId: 'chau_bac_huyen', hqLocationId: 'loc_bh_bac_huyen_than_thanh', leaderName: 'Bắc Phong Tôn', description: 'Trung tâm hành chính tối cao của Bắc Huyền Băng Vực.' },
  { id: 'city_nv_oc_dao', name: 'Xích Sa Ốc Đảo Phủ', kind: 'thanh_chu_phu', continentId: 'chau_nam_viem', hqLocationId: 'loc_nv_oc_dao_thanh', leaderName: 'Ốc Đảo Chủ Sa Hải', description: 'Bảo vệ nguồn nước linh và thuế thương đội Nam Viêm.' },
  { id: 'city_nv_xich_viem', name: 'Xích Viêm Đô Thành Phủ', kind: 'thanh_chu_phu', continentId: 'chau_nam_viem', hqLocationId: 'loc_nv_xich_viem_do_thanh', leaderName: 'Thành Chủ Hỏa Liệt', description: 'Quản lý địa hỏa công cộng và truyền tống liên châu Nam Viêm.' },
  { id: 'city_tk_thien_kiem', name: 'Thiên Kiếm Thành Chủ Phủ', kind: 'thanh_chu_phu', continentId: 'chau_tay_kim', hqLocationId: 'loc_tk_kiem_tong', leaderName: 'Kiếm Hầu Vô Tịch', description: 'Duy trì trật tự lôi đài và truyền tống liên châu Thiên Kiếm Thành.' },
  { id: 'city_tk_thiet_thien', name: 'Thiết Thiên Thành Chủ Phủ', kind: 'thanh_chu_phu', continentId: 'chau_tay_kim', hqLocationId: 'loc_tk_thiet_thien_de_thanh', leaderName: 'Thành Chủ Thiết Cương', description: 'Trung tâm điều phối khoáng thạch toàn Tây Kim Chiến Khư.' },
  { id: 'city_th_van_tinh', name: 'Vạn Tinh Hải Cảng Phủ', kind: 'thanh_chu_phu', continentId: 'chau_thuong_hai', hqLocationId: 'loc_th_van_tinh_cang', leaderName: 'Cảng Chủ Hải Vân', description: 'Quản lý bến cảng và đại trận liên châu Vạn Tinh.' },
  { id: 'city_th_de_cang', name: 'Thương Hải Đế Cảng Phủ', kind: 'thanh_chu_phu', continentId: 'chau_thuong_hai', hqLocationId: 'loc_th_thuong_hai_de_cang', leaderName: 'Đế Cảng Chủ Thương Lan', description: 'Chưởng quản giao thương thủy tộc và hải lộ liên châu.' },
  // 5 Gia tộc
  { id: 'clan_dl_lam_gia', name: 'Lâm Gia Trang', kind: 'gia_toc', continentId: 'chau_dong_lam', hqLocationId: 'lam_gia_trang', leaderName: 'Lâm Tộc Trưởng', description: 'Gia tộc tu tiên lâu đời bên phường thị Đông Lâm.' },
  { id: 'clan_dl_thach_gia', name: 'Thạch Gia Bảo', kind: 'gia_toc', continentId: 'chau_dong_lam', hqLocationId: 'loc_dl_thach_gia_trang', leaderName: 'Thạch Bá Thiên', description: 'Thế gia khai khoáng và rèn đúc ô thiết Đông Lâm.' },
  { id: 'clan_bh_tuyet_an', name: 'Tuyết Ẩn Gia', kind: 'gia_toc', continentId: 'chau_bac_huyen', hqLocationId: 'loc_bh_bang_gia_thon', leaderName: 'Tuyết Lão Tổ', description: 'Gia tộc ẩn cư nắm bí pháp ngự hàn.' },
  { id: 'clan_nv_doc_co', name: 'Độc Cô Gia', kind: 'gia_toc', continentId: 'chau_nam_viem', hqLocationId: 'loc_nv_doc_gia_bao', leaderName: 'Độc Cô Sầu', description: 'Thế gia dùng độc bí truyền vùng chướng khí Nam Viêm.' },
  { id: 'clan_tk_thiet_huyet', name: 'Thiết Huyết Thế Gia', kind: 'gia_toc', continentId: 'chau_tay_kim', hqLocationId: 'loc_tk_duong_kim_gia', leaderName: 'Thiết Huyết Hầu', description: 'Thế gia rèn trọng kiếm bất hoại Tây Kim.' },
  // 4 Thương hội
  { id: 'guild_dl_huyet_nguyet', name: 'Huyết Nguyệt Minh', kind: 'thuong_hoi', continentId: 'chau_dong_lam', hqLocationId: 'phuong_thi', leaderName: 'Chu Chưởng Quầy (Minh chủ ẩn diện)', description: 'Mạng lưới thương hội ngầm, đấu giá và tình báo lớn nhất Đông Lâm.' },
  { id: 'guild_bh_hac_thi', name: 'Hắc Thị Bắc Huyền', kind: 'thuong_hoi', continentId: 'chau_bac_huyen', hqLocationId: 'loc_bh_co_tuyet_phuong', leaderName: 'Mạc Chưởng Quầy', description: 'Chợ đen buôn mảnh bia và cổ vật băng nguyên.' },
  { id: 'guild_nv_xich_sa', name: 'Xích Sa Thương Hội', kind: 'thuong_hoi', continentId: 'chau_nam_viem', hqLocationId: 'loc_nv_hoang_sa_phuong', leaderName: 'Sa Đại Phú', description: 'Liên minh thương đội xuyên hoang mạc Xích Sa.' },
  { id: 'guild_th_van_tinh', name: 'Hải Vân Thương Hội', kind: 'thuong_hoi', continentId: 'chau_thuong_hai', hqLocationId: 'loc_th_hai_van_phuong', leaderName: 'Hải Lão Phú', description: 'Hội buôn hải đồ, ngọc trai và tài nguyên biển sâu.' },
];

export const THANH_VAN_STAGE11_2_META: Partial<SectDef> = {
  ...buildSectDossierFields({
    id: 'thanh_van',
    name: 'Thanh Vân Tông',
    locationId: 'thanh_van_tong',
    continentId: 'chau_dong_lam',
    regionId: 'reg_dl_thanh_van',
    tier: 'dai_tong',
    alignment: 'Chính đạo',
    archetype: 'Kiếm tu',
    leaderRealm: 3,
    joinMinRealm: 0,
    ranks: ['Ngoại môn đệ tử', 'Nội môn đệ tử', 'Chân truyền đệ tử', 'Chấp sự trưởng lão', 'Thái thượng trưởng lão'],
    industries: ['Kiếm đạo', 'Hộ mạch linh sơn', 'Phường thị Thanh Vân'],
    rivals: ['huyet_nguyet', 'sect_dl_t2_tu_ha', 'sect_dl_m5_u_anh'],
    status: 'hung_thinh',
  }),
  continentId: 'chau_dong_lam',
  regionId: 'reg_dl_thanh_van',
  tier: 'dai_tong',
  archetype: 'Kiếm tu',
  leaderName: 'Diệp Phong Lão Tổ',
  leaderRealm: 3,
  elders: [
    { name: 'Diệp Phong', role: 'Thái thượng trưởng lão', realmIndex: 3 },
    { name: 'Liễu Như Yên', role: 'Chấp sự ngoại môn', realmIndex: 1 },
  ],
  discipleCount: 2800,
  signatureTechniques: ['thanh_van_kiem_quyet', 'van_kiem_quy_nhat_quyet'],
  resources: ['w5_kt_tu_van_ngoc', 'w5_lt_thanh_van_thao'],
  industries: ['Kiếm đạo', 'Hộ mạch linh sơn', 'Phường thị Thanh Vân'],
  allies: ['sect_dl_d2_bach_thao', 'sect_dl_d3_thien_co_dl', 'sect_bh_d1_huyen_bang'],
  rivals: ['huyet_nguyet', 'sect_dl_t2_tu_ha', 'sect_dl_m5_u_anh'],
  developmentStatus: 'hung_thinh',
  questHooks: ['Giữ vững linh mạch Thanh Vân', 'Điều tra cổ ước Đông Lâm'],
  headquartersLocationId: 'thanh_van_tong',
  recruitmentLocationIds: ['thanh_van_tong', 'loc_dl_thanh_van_phuong', 'phuong_thi'],
  controlledLocationIds: ['thanh_van_tong', 'loc_dl_van_tuyen_phong', 'loc_dl_bach_diep_coc', 'loc_dl_thanh_van_phuong'],
  aptitudeRequirement: 35,
  entryCost: {
    spiritStones: 30,
    note: 'Nộp 30 linh thạch lễ nhập môn tại Sơn Môn Thanh Vân, Thanh Vân Phường hoặc Phường Thị Bình An.',
  },
  difficultyLabel: 'Trung bình',
};
