// ============================================================================
// CANONICAL ENTITY TAXONOMY: CHỦNG TỘC (Race) -> LOÀI (Species) -> GIỚI TÍNH (Gender)
// Single source of truth used to organize monsters, bosses, spirit beasts,
// NPCs, and high-detail sprite assets with strict cross-checking.
// ============================================================================

import type { EntityGender, EntityRace, EntitySpecies } from '../types/game';

export interface EntityTaxonomyInfo {
  race: EntityRace;
  species: EntitySpecies;
  gender: EntityGender;
}

export const RACE_ORDER: EntityRace[] = [
  'nhan_toc',
  'yeu_thu',
  'long_toc',
  'thuy_toc',
  'doc_trung',
  'thuc_vat',
  'ma_toc',
  'hon_the',
  'khoi_loi',
  'tien_linh',
];

export const RACE_LABELS: Record<EntityRace, string> = {
  nhan_toc: 'Nhân Tộc',
  yeu_thu: 'Yêu Thú / Linh Thú',
  long_toc: 'Long Tộc / Xà Giao',
  thuy_toc: 'Thủy Tộc',
  doc_trung: 'Độc Trùng / Côn Trùng',
  thuc_vat: 'Thực Vật Yêu / Linh Mộc',
  ma_toc: 'Ma Tộc / Thi Quỷ',
  hon_the: 'Hồn Thể / Tàn Hồn',
  khoi_loi: 'Khôi Lỗi / Cơ Quan',
  tien_linh: 'Tiên Linh / Thiên Đạo',
};

export const GENDER_LABELS: Record<EntityGender, string> = {
  Nam: 'Nam',
  Nữ: 'Nữ',
  'Vô tính': 'Vô tính (Thú / Vật / Linh thể)',
};

export const SPECIES_LABELS: Record<EntitySpecies, string> = {
  // Nhân tộc
  kiem_tu: 'Kiếm tu / Kiếm tiên',
  dao_si: 'Đạo sĩ / Trưởng lão',
  dan_su: 'Đan sư / Dược sư',
  phap_su: 'Pháp sư / Lôi tu',
  tang_nhan: 'Tăng nhân / Phật môn',
  thich_khach: 'Thích khách / Sát thủ',
  son_tac: 'Sơn tặc / Đạo phỉ',
  chien_than: 'Chiến thần / Đế tôn',
  tien_nu: 'Tiên nữ / Thánh nữ',
  thuong_nhan: 'Thương nhân / Chưởng quỹ',
  thanh_chu: 'Thành chủ / Gia chủ',
  luyen_khi_su: 'Luyện khí sư / Thợ rèn',
  tran_su: 'Trận sư',
  tho_san: 'Thợ săn yêu thú',
  ngu_phu: 'Ngư phu',
  // Yêu thú / Linh thú
  ho_ly: 'Hồ ly / Linh hồ',
  lang: 'Lang / Sói',
  ho: 'Hổ',
  bao: 'Báo',
  vien: 'Viên / Vượn',
  hung: 'Hùng / Gấu',
  khuyen: 'Khuyển / Chó săn',
  nguu: 'Ngưu / Trâu',
  te_giac: 'Tê giác / Độc giác thú',
  tru: 'Trư / Lợn rừng',
  tuong: 'Tượng / Voi',
  ky_lan: 'Kỳ lân',
  ung_dieu: 'Ưng / Điêu / Cầm',
  bang_phuong: 'Đại bằng / Kim bằng',
  yen: 'Chim én / Hỏa yến',
  cu_thu: 'Cự thú cổ đại',
  quy: 'Quy / Huyền vũ',
  // Long tộc / Xà giao
  xa_mang: 'Xà / Mãng',
  giao_long: 'Giao long / Ma giao',
  hai_long: 'Hải long / Cổ long',
  long_nu: 'Long nữ',
  // Thủy tộc
  ca_ngu: 'Linh ngư / Hải ngư',
  ca_map: 'Cá mập / Sa ma',
  cua: 'Cua / Cự giải',
  hai_ma: 'Hải mã',
  sua: 'Sứa / Thủy mẫu',
  bach_tuoc: 'Bạch tuộc / Cự chương',
  ngac: 'Cự ngạc / Cá sấu',
  giao_nhan: 'Giao nhân',
  // Độc trùng / Côn trùng
  bo_cap: 'Bọ cạp / Độc hạt',
  nhen: 'Nhện / Tri chu',
  ret: 'Rết / Thiên công',
  ong: 'Ong / Độc phong',
  buom: 'Bướm / Hàn nga',
  trung: 'Trùng / Giáp trùng',
  // Thực vật yêu
  thu_yeu: 'Cổ thụ yêu',
  lieu_yeu: 'Liễu yêu',
  dang_yeu: 'Đằng yêu / Dây leo',
  hoa_yeu: 'Hoa yêu / Ma hoa',
  tao_yeu: 'Tảo yêu / Hải tảo',
  lien_yeu: 'Liên yêu / Sen tiên',
  dao_yeu: 'Đào thụ yêu',
  // Ma tộc
  ma_si: 'Ma sĩ / Ma binh',
  ma_tuong: 'Ma tướng',
  ma_ton: 'Ma tôn / Ma vương',
  ma_co: 'Ma cô (Nữ ma đầu)',
  da_xoa: 'Dạ xoa',
  cuong_thi: 'Cương thi / Thi vương',
  cot_ma: 'Cốt ma / Khô lâu',
  doi_ma: 'Dơi ma / Ám ảnh tý',
  sa_ma: 'Sa ma / Chướng ma',
  bang_ma: 'Băng ma / Cự ma',
  // Hồn thể
  tan_hon: 'Tàn hồn',
  quy_anh: 'Quỷ ảnh / Sương hồn',
  kiem_hon: 'Kiếm hồn / Kiếm ý',
  tien_anh: 'Tiên ảnh / Hồn linh',
  phan_quan: 'Phán quan / Âm linh',
  // Khôi lỗi / Cơ quan
  thach_nhan: 'Thạch nhân / Thạch vệ',
  moc_nhan: 'Mộc nhân / Cơ quan mộc',
  than_tuong: 'Thần tướng thủ hộ',
  tran_linh: 'Trận linh / Chiến vệ',
  te_dan_thu: 'Tế đàn thú / Hỏa vệ',
  co_xa: 'Cơ quan cổ xà',
  kiem_khoi: 'Kiếm khôi lỗi',
  // Tiên linh / Thiên đạo
  nguyen_to_linh: 'Nguyên tố tinh linh',
  thien_dao: 'Thiên đạo / Thiên kiếp',
};

export const SPECIES_ORDER = Object.keys(SPECIES_LABELS) as EntitySpecies[];

export const GENDER_ORDER: EntityGender[] = ['Nam', 'Nữ', 'Vô tính'];

export function getTaxonomySortTuple(info?: EntityTaxonomyInfo): [number, number, number] {
  if (!info) return [999, 999, 999];
  const r = RACE_ORDER.indexOf(info.race);
  const s = SPECIES_ORDER.indexOf(info.species);
  const g = GENDER_ORDER.indexOf(info.gender);
  return [r === -1 ? 999 : r, s === -1 ? 999 : s, g === -1 ? 999 : g];
}

export function compareTaxonomyKeys(a?: EntityTaxonomyInfo, b?: EntityTaxonomyInfo): number {
  const [ar, as, ag] = getTaxonomySortTuple(a);
  const [br, bs, bg] = getTaxonomySortTuple(b);
  if (ar !== br) return ar - br;
  if (as !== bs) return as - bs;
  return ag - bg;
}

export function sortByTaxonomy<T>(
  items: T[],
  getInfo: (item: T) => EntityTaxonomyInfo | undefined,
  tieBreaker?: (a: T, b: T) => number
): T[] {
  return [...items].sort((a, b) => {
    const diff = compareTaxonomyKeys(getInfo(a), getInfo(b));
    if (diff !== 0) return diff;
    return tieBreaker ? tieBreaker(a, b) : 0;
  });
}

// ============================================================================
// EXPLICIT TAXONOMY FOR ALL 162 ENTITIES
// - 6 Spirit Beasts (BEASTS)
// - 11 Core Enemies (ENEMIES)
// - 75 World Monsters (WORLD_MONSTERS_5D + EXTRA_MONSTER_ALIASES)
// - 28 World Bosses (WORLD_BOSSES_5D)
// - 42 Human/Humanoid NPCs (10 core + 32 world)
// ============================================================================
export const ENTITY_TAXONOMY: Record<string, EntityTaxonomyInfo> = {
  // ── 1. LINH THÚ ĐỒNG HÀNH (6) ─────────────────────────────────────────────
  xich_hoa_ho: { race: 'yeu_thu', species: 'ho_ly', gender: 'Vô tính' },
  cuu_vi_hoa_ho: { race: 'yeu_thu', species: 'ho_ly', gender: 'Vô tính' },
  huyen_vu_quy: { race: 'yeu_thu', species: 'quy', gender: 'Vô tính' },
  thai_co_huyen_vu: { race: 'yeu_thu', species: 'quy', gender: 'Vô tính' },
  tu_loi_dieu: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  cuu_thien_loi_dieu: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },

  // ── 2. KẺ ĐỊCH & BOSS CỐT LÕI (11) ────────────────────────────────────────
  // Nhân tộc
  son_tac_pham: { race: 'nhan_toc', species: 'son_tac', gender: 'Nam' },
  tan_tu_cuop: { race: 'nhan_toc', species: 'son_tac', gender: 'Nam' },
  ngoai_mon_khieu_chien: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  huyen_am_lao_quai: { race: 'nhan_toc', species: 'dan_su', gender: 'Nam' },
  // Yêu thú
  huyet_lang: { race: 'yeu_thu', species: 'lang', gender: 'Vô tính' },
  thiet_giap_hung: { race: 'yeu_thu', species: 'hung', gender: 'Vô tính' },
  // Long tộc / Xà
  hoa_xa: { race: 'long_toc', species: 'xa_mang', gender: 'Vô tính' },
  // Ma tộc
  co_thi_tu: { race: 'ma_toc', species: 'cuong_thi', gender: 'Nam' },
  xich_diem_yeu_vuong: { race: 'ma_toc', species: 'ma_ton', gender: 'Nam' },
  van_kiep_ma_ton: { race: 'ma_toc', species: 'ma_ton', gender: 'Nam' },
  // Khôi lỗi
  thach_khoi_loi: { race: 'khoi_loi', species: 'thach_nhan', gender: 'Vô tính' },

  // ── 3. QUÁI THƯỜNG THẾ GIỚI (75) ──────────────────────────────────────────
  // 3a. Yêu thú (yeu_thu)
  w5_m_yt_thanh_ho: { race: 'yeu_thu', species: 'ho_ly', gender: 'Vô tính' },
  w5_m_yt_tuyet_ho: { race: 'yeu_thu', species: 'ho_ly', gender: 'Vô tính' },
  w5_m_yt_u_lang: { race: 'yeu_thu', species: 'lang', gender: 'Vô tính' },
  w5_m_ht_cuong_phong_lang: { race: 'yeu_thu', species: 'lang', gender: 'Vô tính' },
  w5_m_yt_sa_mac_bao: { race: 'yeu_thu', species: 'bao', gender: 'Vô tính' },
  w5_m_ht_huyet_vu_bao: { race: 'yeu_thu', species: 'bao', gender: 'Vô tính' },
  w5_m_yt_thiet_vien: { race: 'yeu_thu', species: 'vien', gender: 'Vô tính' },
  w5_m_ht_thach_hung: { race: 'yeu_thu', species: 'hung', gender: 'Vô tính' },
  w5_m_ht_bang_nguyen_hung: { race: 'yeu_thu', species: 'hung', gender: 'Vô tính' },
  w5_m_yt_xich_diem_sieu: { race: 'yeu_thu', species: 'nguu', gender: 'Vô tính' },
  w5_m_ht_hoa_viem_sieu: { race: 'yeu_thu', species: 'tru', gender: 'Vô tính' },
  w5_m_ht_kim_cuong_te: { race: 'yeu_thu', species: 'te_giac', gender: 'Vô tính' },
  w5_m_ht_giap_quy: { race: 'yeu_thu', species: 'quy', gender: 'Vô tính' },
  w5_m_ph_thanh_ung: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  w5_m_ph_tuyet_dieu: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  w5_m_ph_hoa_yen: { race: 'yeu_thu', species: 'yen', gender: 'Vô tính' },
  w5_m_ph_kim_du_ung: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  w5_m_ph_hai_o_dieu: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  w5_m_ph_loi_bang_dieu: { race: 'yeu_thu', species: 'bang_phuong', gender: 'Vô tính' },
  w5_m_di_suong_tuyet_ky: { race: 'yeu_thu', species: 'ky_lan', gender: 'Vô tính' },
  w5_m_di_dung_nham_ky: { race: 'yeu_thu', species: 'ky_lan', gender: 'Vô tính' },
  w5_m_di_thien_hoa_ky: { race: 'yeu_thu', species: 'ky_lan', gender: 'Vô tính' },
  w5_m_di_bang_tram_thu: { race: 'yeu_thu', species: 'cu_thu', gender: 'Vô tính' },
  w5_m_di_tram_tien_thu: { race: 'yeu_thu', species: 'cu_thu', gender: 'Vô tính' },
  w5_m_di_co_hai_con: { race: 'yeu_thu', species: 'bang_phuong', gender: 'Vô tính' },

  // 3b. Long tộc / Giao xà (long_toc)
  w5_m_tt_han_giao_con: { race: 'long_toc', species: 'giao_long', gender: 'Vô tính' },
  w5_m_di_thien_hai_long: { race: 'long_toc', species: 'hai_long', gender: 'Vô tính' },

  // 3c. Thủy tộc (thuy_toc)
  w5_m_tt_bang_ngan_ngu: { race: 'thuy_toc', species: 'ca_ngu', gender: 'Vô tính' },
  w5_m_tt_thanh_lan_ca: { race: 'thuy_toc', species: 'ca_ngu', gender: 'Vô tính' },
  w5_m_tt_loi_man_ngu: { race: 'thuy_toc', species: 'ca_ngu', gender: 'Vô tính' },
  w5_m_tt_tham_hai_ma_ngu: { race: 'thuy_toc', species: 'ca_map', gender: 'Vô tính' },
  w5_m_tt_san_ho_cua: { race: 'thuy_toc', species: 'cua', gender: 'Vô tính' },
  w5_m_tt_huyen_quy: { race: 'thuy_toc', species: 'quy', gender: 'Vô tính' },
  w5_m_dt_hai_doc_thuy: { race: 'thuy_toc', species: 'sua', gender: 'Vô tính' },

  // 3d. Độc trùng / Côn trùng (doc_trung)
  w5_m_dt_hoang_phong: { race: 'doc_trung', species: 'ong', gender: 'Vô tính' },
  w5_m_dt_luc_giac_trung: { race: 'doc_trung', species: 'trung', gender: 'Vô tính' },
  w5_m_dt_han_nga: { race: 'doc_trung', species: 'buom', gender: 'Vô tính' },
  w5_m_dt_xich_hat: { race: 'doc_trung', species: 'bo_cap', gender: 'Vô tính' },
  w5_m_dt_van_doc_thien_cong: { race: 'doc_trung', species: 'ret', gender: 'Vô tính' },
  w5_m_dt_kim_tuc_trung: { race: 'doc_trung', species: 'trung', gender: 'Vô tính' },

  // 3e. Thực vật yêu (thuc_vat)
  w5_m_tv_truong_dang: { race: 'thuc_vat', species: 'dang_yeu', gender: 'Vô tính' },
  w5_m_tv_van_nien_co: { race: 'thuc_vat', species: 'thu_yeu', gender: 'Vô tính' },
  w5_m_tv_thuc_nhan_hoa: { race: 'thuc_vat', species: 'hoa_yeu', gender: 'Vô tính' },
  w5_m_tv_hoa_linh_thu: { race: 'thuc_vat', species: 'thu_yeu', gender: 'Vô tính' },
  w5_m_tv_doc_vu_man: { race: 'thuc_vat', species: 'dang_yeu', gender: 'Vô tính' },
  w5_m_tv_hai_tao_quai: { race: 'thuc_vat', species: 'tao_yeu', gender: 'Vô tính' },
  w5_m_tv_tien_lien_ve: { race: 'thuc_vat', species: 'lien_yeu', gender: 'Nữ' },

  // 3f. Ma tộc (ma_toc)
  w5_m_mv_am_anh_ti: { race: 'ma_toc', species: 'doi_ma', gender: 'Vô tính' },
  w5_m_mv_co_thi_binh: { race: 'ma_toc', species: 'cuong_thi', gender: 'Vô tính' },
  w5_m_mv_han_ma: { race: 'ma_toc', species: 'bang_ma', gender: 'Vô tính' },
  w5_m_mv_vinh_dong_ma: { race: 'ma_toc', species: 'bang_ma', gender: 'Vô tính' },
  w5_m_mv_viem_ma_binh: { race: 'ma_toc', species: 'ma_si', gender: 'Vô tính' },
  w5_m_mv_huyet_chien_ma: { race: 'ma_toc', species: 'ma_si', gender: 'Vô tính' },
  w5_m_mv_cuu_u_hoa_ma: { race: 'ma_toc', species: 'ma_ton', gender: 'Vô tính' },
  w5_m_mv_chuong_khi_ma: { race: 'ma_toc', species: 'sa_ma', gender: 'Vô tính' },
  w5_m_mv_huyet_de_ma: { race: 'ma_toc', species: 'ma_si', gender: 'Vô tính' },
  w5_m_mv_vuc_sau_thuy_ma: { race: 'ma_toc', species: 'ma_si', gender: 'Vô tính' },

  // 3g. Hồn thể (hon_the)
  w5_m_hn_co_tu_hon: { race: 'hon_the', species: 'tan_hon', gender: 'Nam' },
  w5_m_hn_suong_hon: { race: 'hon_the', species: 'quy_anh', gender: 'Vô tính' },
  w5_m_hn_tuyet_vu_linh: { race: 'hon_the', species: 'tien_anh', gender: 'Nữ' },
  w5_m_hn_kiem_linh_tan: { race: 'hon_the', species: 'kiem_hon', gender: 'Vô tính' },
  w5_m_hn_chien_hon_tuong: { race: 'hon_the', species: 'phan_quan', gender: 'Nam' },
  w5_m_hn_tien_linh_anh: { race: 'hon_the', species: 'tien_anh', gender: 'Nữ' },
  w5_m_hn_co_de_tan_hon: { race: 'hon_the', species: 'tan_hon', gender: 'Nam' },
  w5_m_hn_ma_hoang_hon: { race: 'hon_the', species: 'tan_hon', gender: 'Nam' },
  w5_m_hn_kiem_de_y: { race: 'hon_the', species: 'kiem_hon', gender: 'Nam' },

  // 3h. Khôi lỗi / Cơ quan (khoi_loi)
  w5_m_th_thach_ve: { race: 'khoi_loi', species: 'than_tuong', gender: 'Vô tính' },
  w5_m_th_moc_nhan_ve: { race: 'khoi_loi', species: 'moc_nhan', gender: 'Vô tính' },
  w5_m_th_bang_khoi_loi: { race: 'khoi_loi', species: 'thach_nhan', gender: 'Vô tính' },
  w5_m_th_hoa_giap_ve: { race: 'khoi_loi', species: 'te_dan_thu', gender: 'Vô tính' },
  w5_m_th_kiem_khoi_loi: { race: 'khoi_loi', species: 'kiem_khoi', gender: 'Vô tính' },
  w5_m_th_thien_co_ve: { race: 'khoi_loi', species: 'tran_linh', gender: 'Vô tính' },
  w5_m_di_co_xa_tu: { race: 'khoi_loi', species: 'co_xa', gender: 'Vô tính' },

  // 3i. Tiên linh / Nguyên tố (tien_linh)
  w5_m_di_huyen_bang_linh: { race: 'tien_linh', species: 'nguyen_to_linh', gender: 'Vô tính' },
  w5_m_th_kim_loi_su: { race: 'tien_linh', species: 'nguyen_to_linh', gender: 'Vô tính' },
  w5_m_el_kim_linh: { race: 'tien_linh', species: 'nguyen_to_linh', gender: 'Vô tính' },
  w5_m_el_hoa_linh: { race: 'tien_linh', species: 'nguyen_to_linh', gender: 'Vô tính' },
  w5_m_el_loi_linh: { race: 'tien_linh', species: 'nguyen_to_linh', gender: 'Vô tính' },
  w5_m_el_quang_linh: { race: 'tien_linh', species: 'nguyen_to_linh', gender: 'Vô tính' },

  // 3j. Quái mở rộng khu vực & biến dị (Stage 11.4 Extended Reforge)
  w5_m_ex_ho_vuong_thu_linh: { race: 'yeu_thu', species: 'ho_ly', gender: 'Vô tính' },
  w5_m_ex_lang_tinh_anh: { race: 'yeu_thu', species: 'lang', gender: 'Vô tính' },
  w5_m_ex_bao_tuyet_tinh: { race: 'yeu_thu', species: 'bao', gender: 'Vô tính' },
  w5_m_ex_sa_bao_thu_linh: { race: 'yeu_thu', species: 'bao', gender: 'Vô tính' },
  w5_m_ex_kim_ho_tinh_anh: { race: 'yeu_thu', species: 'ho', gender: 'Vô tính' },
  w5_m_ex_loi_ho_bien_di: { race: 'yeu_thu', species: 'ho', gender: 'Vô tính' },
  w5_m_el_phong_linh: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  w5_m_ex_tien_dao_linh_hac: { race: 'yeu_thu', species: 'ung_dieu', gender: 'Vô tính' },
  w5_m_ex_hoa_ky_tinh_anh: { race: 'yeu_thu', species: 'ky_lan', gender: 'Vô tính' },
  w5_m_ex_doc_xa_bien_di: { race: 'long_toc', species: 'xa_mang', gender: 'Vô tính' },
  w5_m_ex_han_giao_bien_di: { race: 'long_toc', species: 'giao_long', gender: 'Vô tính' },
  w5_m_el_thuy_linh: { race: 'thuy_toc', species: 'sua', gender: 'Vô tính' },
  w5_m_ex_hai_sa_thu_linh: { race: 'thuy_toc', species: 'ca_map', gender: 'Vô tính' },
  w5_m_ex_cua_san_ho_vuong: { race: 'thuy_toc', species: 'cua', gender: 'Vô tính' },
  w5_m_ex_tham_hai_cua_chuong: { race: 'thuy_toc', species: 'bach_tuoc', gender: 'Vô tính' },
  w5_m_ex_doc_chu_bien_di: { race: 'doc_trung', species: 'nhen', gender: 'Vô tính' },
  w5_m_el_moc_linh: { race: 'thuc_vat', species: 'thu_yeu', gender: 'Vô tính' },
  w5_m_el_am_linh: { race: 'hon_the', species: 'quy_anh', gender: 'Vô tính' },
  w5_m_ex_kiem_hon_thu_linh: { race: 'hon_the', species: 'kiem_hon', gender: 'Nam' },
  w5_m_el_tho_linh: { race: 'khoi_loi', species: 'thach_nhan', gender: 'Vô tính' },
  w5_m_ex_thach_tinh_ve: { race: 'khoi_loi', species: 'thach_nhan', gender: 'Vô tính' },
  w5_m_ex_hon_don_tien_ve: { race: 'khoi_loi', species: 'than_tuong', gender: 'Vô tính' },

  // ── 4. BOSS THẾ GIỚI (28) ─────────────────────────────────────────────────
  // Nhân tộc (Boss tu sĩ / kiếm chủ / đế tôn)
  w5_b_van_doc_giao_chu: { race: 'nhan_toc', species: 'dan_su', gender: 'Nam' },
  w5_b_bac_huyen_dien_chu: { race: 'nhan_toc', species: 'phap_su', gender: 'Nam' },
  w5_b_tram_tien_kiem_chu: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  rb_en_tram_tien: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  w5_b_thuong_hai_de_ton: { race: 'nhan_toc', species: 'chien_than', gender: 'Nam' },
  // Yêu thú (Boss thú vương)
  w5_b_thanh_ho_vuong: { race: 'yeu_thu', species: 'ho_ly', gender: 'Vô tính' },
  w5_b_van_linh_thu_linh: { race: 'yeu_thu', species: 'vien', gender: 'Vô tính' },
  w5_b_u_minh_lang_de: { race: 'yeu_thu', species: 'lang', gender: 'Vô tính' },
  w5_b_tuyet_son_hung_vuong: { race: 'yeu_thu', species: 'hung', gender: 'Vô tính' },
  w5_b_thiet_linh_de_cuong: { race: 'yeu_thu', species: 'cu_thu', gender: 'Vô tính' },
  rb_en_thanh_ho: { race: 'yeu_thu', species: 'ho', gender: 'Vô tính' },
  rb_en_xich_viem: { race: 'yeu_thu', species: 'ky_lan', gender: 'Vô tính' },
  rb_en_hon_don: { race: 'yeu_thu', species: 'cu_thu', gender: 'Vô tính' },
  // Long tộc
  w5_b_bang_ho_giao_chu: { race: 'long_toc', species: 'giao_long', gender: 'Vô tính' },
  rb_en_han_suong: { race: 'long_toc', species: 'giao_long', gender: 'Vô tính' },
  w5_b_xich_viem_co_long: { race: 'long_toc', species: 'giao_long', gender: 'Vô tính' },
  w5_b_loi_bao_thuy_long: { race: 'long_toc', species: 'giao_long', gender: 'Vô tính' },
  w5_b_tham_hai_co_long: { race: 'long_toc', species: 'hai_long', gender: 'Vô tính' },
  rb_en_co_long: { race: 'long_toc', species: 'hai_long', gender: 'Vô tính' },
  w5_b_quan_dao_hai_vuong: { race: 'long_toc', species: 'hai_long', gender: 'Vô tính' },
  w5_b_san_ho_long_nu: { race: 'long_toc', species: 'long_nu', gender: 'Nữ' },
  // Độc trùng
  w5_b_xich_sa_hat_hau: { race: 'doc_trung', species: 'bo_cap', gender: 'Nữ' },
  // Ma tộc
  w5_b_han_coc_ma_co: { race: 'ma_toc', species: 'ma_co', gender: 'Nữ' },
  w5_b_hoa_son_yeu_vuong: { race: 'ma_toc', species: 'ma_ton', gender: 'Nam' },
  w5_b_cuu_u_ma_ton: { race: 'ma_toc', species: 'ma_ton', gender: 'Nam' },
  rb_en_xich_sa: { race: 'ma_toc', species: 'ma_ton', gender: 'Nam' },
  w5_b_huyet_sat_ma_tuong: { race: 'ma_toc', species: 'ma_tuong', gender: 'Nam' },
  // Hồn thể
  w5_b_huyen_am_chan_nhan: { race: 'hon_the', species: 'tan_hon', gender: 'Nam' },
  w5_b_viem_de_phan_than: { race: 'hon_the', species: 'tien_anh', gender: 'Nam' },
  w5_b_van_kiem_kiem_hon: { race: 'hon_the', species: 'kiem_hon', gender: 'Nam' },
  rb_en_kiem_hon: { race: 'hon_the', species: 'kiem_hon', gender: 'Nam' },
  // Khôi lỗi / Cổ thần
  w5_b_thach_mach_cu_nhan: { race: 'khoi_loi', species: 'thach_nhan', gender: 'Vô tính' },
  w5_b_co_tong_thu_ho: { race: 'khoi_loi', species: 'than_tuong', gender: 'Vô tính' },
  w5_b_vinh_dong_co_than: { race: 'khoi_loi', species: 'than_tuong', gender: 'Vô tính' },
  w5_b_thien_co_lao_to: { race: 'khoi_loi', species: 'tran_linh', gender: 'Vô tính' },
  // Tiên linh / Thiên đạo
  w5_b_thien_dao_hoa_than: { race: 'tien_linh', species: 'thien_dao', gender: 'Vô tính' },
  rb_en_thien_dao: { race: 'tien_linh', species: 'thien_dao', gender: 'Vô tính' },

  // ── 5. NPC CỐT LÕI (10) & THẾ GIỚI (32) ───────────────────────────────────
  // 5a. Nhân tộc — Nam
  npc_luc_han: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  npc_tieu_viem: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  npc_tran_lao: { race: 'nhan_toc', species: 'thuong_nhan', gender: 'Nam' },
  npc_diep_phong: { race: 'nhan_toc', species: 'dao_si', gender: 'Nam' },
  npc_mac_van: { race: 'nhan_toc', species: 'thich_khach', gender: 'Nam' },
  npc_vuong_ba: { race: 'nhan_toc', species: 'son_tac', gender: 'Nam' },
  npc_co_thanh: { race: 'nhan_toc', species: 'phap_su', gender: 'Nam' },
  w5_npc_01: { race: 'nhan_toc', species: 'dan_su', gender: 'Nam' },
  w5_npc_02: { race: 'nhan_toc', species: 'thanh_chu', gender: 'Nam' },
  w5_npc_04: { race: 'nhan_toc', species: 'thuong_nhan', gender: 'Nam' },
  w5_npc_06: { race: 'nhan_toc', species: 'luyen_khi_su', gender: 'Nam' },
  w5_npc_07: { race: 'nhan_toc', species: 'thanh_chu', gender: 'Nam' },
  w5_npc_08: { race: 'nhan_toc', species: 'tran_su', gender: 'Nam' },
  w5_npc_09: { race: 'nhan_toc', species: 'ngu_phu', gender: 'Nam' },
  w5_npc_10: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  w5_npc_12: { race: 'nhan_toc', species: 'dao_si', gender: 'Nam' },
  w5_npc_14: { race: 'nhan_toc', species: 'thuong_nhan', gender: 'Nam' },
  w5_npc_16: { race: 'nhan_toc', species: 'chien_than', gender: 'Nam' },
  w5_npc_17: { race: 'nhan_toc', species: 'luyen_khi_su', gender: 'Nam' },
  w5_npc_19: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  w5_npc_20: { race: 'nhan_toc', species: 'dao_si', gender: 'Nam' },
  w5_npc_21: { race: 'nhan_toc', species: 'luyen_khi_su', gender: 'Nam' },
  w5_npc_22: { race: 'nhan_toc', species: 'dao_si', gender: 'Nam' },
  w5_npc_23: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nam' },
  w5_npc_24: { race: 'nhan_toc', species: 'luyen_khi_su', gender: 'Nam' },
  w5_npc_27: { race: 'nhan_toc', species: 'dao_si', gender: 'Nam' },
  w5_npc_29: { race: 'nhan_toc', species: 'phap_su', gender: 'Nam' },
  w5_npc_31: { race: 'nhan_toc', species: 'dao_si', gender: 'Nam' },
  // 5b. Nhân tộc — Nữ
  npc_lam_tuyet: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nữ' },
  npc_su_nu: { race: 'nhan_toc', species: 'tien_nu', gender: 'Nữ' },
  npc_to_nga: { race: 'nhan_toc', species: 'tran_su', gender: 'Nữ' },
  w5_npc_03: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nữ' },
  w5_npc_05: { race: 'nhan_toc', species: 'tho_san', gender: 'Nữ' },
  w5_npc_11: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nữ' },
  w5_npc_13: { race: 'nhan_toc', species: 'thuong_nhan', gender: 'Nữ' },
  w5_npc_15: { race: 'nhan_toc', species: 'dan_su', gender: 'Nữ' },
  w5_npc_18: { race: 'nhan_toc', species: 'dan_su', gender: 'Nữ' },
  w5_npc_25: { race: 'nhan_toc', species: 'tien_nu', gender: 'Nữ' },
  w5_npc_26: { race: 'nhan_toc', species: 'thuong_nhan', gender: 'Nữ' },
  w5_npc_30: { race: 'nhan_toc', species: 'tien_nu', gender: 'Nữ' },
  w5_npc_32: { race: 'nhan_toc', species: 'kiem_tu', gender: 'Nữ' },
  // 5c. Thủy tộc — Nữ
  w5_npc_28: { race: 'thuy_toc', species: 'giao_nhan', gender: 'Nữ' },
};

export function getEntityTaxonomy(id: string): EntityTaxonomyInfo | undefined {
  return ENTITY_TAXONOMY[id];
}

export function compareTaxonomy(
  entity: EntityTaxonomyInfo,
  sprite: EntityTaxonomyInfo
): {
  status: 'exact' | 'gender_mismatch' | 'species_mismatch' | 'race_mismatch';
  raceMatch: boolean;
  speciesMatch: boolean;
  genderMatch: boolean;
  reason?: string;
} {
  const raceMatch = entity.race === sprite.race;
  const speciesMatch = entity.species === sprite.species;
  // Gender mismatch triggers when the entity has a specific biological gender (Nam/Nữ)
  // and the sprite depicts a DIFFERENT gender (including Vô tính for a gendered humanoid boss/NPC,
  // or Nữ sprite for Nam character).
  const genderMatch =
    entity.gender === sprite.gender ||
    (entity.gender === 'Vô tính' && sprite.gender === 'Vô tính');

  if (!raceMatch) {
    return {
      status: 'race_mismatch',
      raceMatch,
      speciesMatch,
      genderMatch,
      reason: `Lệch chủng tộc: cần ${RACE_LABELS[entity.race]} nhưng asset là ${RACE_LABELS[sprite.race]}`,
    };
  }
  if (!genderMatch) {
    return {
      status: 'gender_mismatch',
      raceMatch,
      speciesMatch,
      genderMatch,
      reason: `Lệch giới tính: cần ${entity.gender} nhưng asset là ${sprite.gender}`,
    };
  }
  if (!speciesMatch) {
    return {
      status: 'species_mismatch',
      raceMatch,
      speciesMatch,
      genderMatch,
      reason: `Lệch loài: cần ${SPECIES_LABELS[entity.species]} nhưng asset là ${SPECIES_LABELS[sprite.species]}`,
    };
  }
  return {
    status: 'exact',
    raceMatch: true,
    speciesMatch: true,
    genderMatch: true,
  };
}
