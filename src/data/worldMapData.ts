import type {
  LocationDef,
  LocationType,
  WorldContinentDef,
  WorldRegionDef,
} from '../types/game';
import {
  EXISTING_LOCATION_URBAN_OVERRIDES,
  STAGE11_2_MAJOR_CITY_IDS,
  STAGE11_2_NEW_EDGES,
  STAGE11_2_NEW_LOCATIONS,
} from './stage11_2/worldCitiesData';

export const WORLD_CONTINENTS: WorldContinentDef[] = [
  {
    id: 'chau_dong_lam',
    name: 'Đông Lâm Đại Châu',
    title: 'Thanh Mộc Sơn Hà',
    description: 'Đại châu linh khí ôn hòa, nơi quy tụ tông môn sơ cấp, phàm nhân thành trì và rừng yêu thú xanh thẳm.',
    recommendedRealmMin: 0,
    recommendedRealmMax: 2,
    dominantElements: ['Mộc', 'Thủy', 'Thổ'],
    accentColor: '#4fd1b0',
    regionIds: ['reg_dl_binh_nguyen', 'reg_dl_thanh_van', 'reg_dl_u_minh', 'reg_dl_thach_coc', 'reg_dl_co_phai'],
    anchorX: 28,
    anchorY: 48,
  },
  {
    id: 'chau_bac_huyen',
    name: 'Bắc Huyền Băng Vực',
    title: 'Vạn Cổ Tuyết Nguyên',
    description: 'Vùng đất băng giá quanh năm với hồ băng ngàn năm, cổ tích chìm trong tuyết và những cơn hàn phong dữ dội.',
    recommendedRealmMin: 2,
    recommendedRealmMax: 4,
    dominantElements: ['Băng', 'Thủy', 'Quang'],
    accentColor: '#78b9f0',
    regionIds: ['reg_bh_bang_ho', 'reg_bh_tuyet_son', 'reg_bh_han_coc', 'reg_bh_co_tich', 'reg_bh_cam_bang'],
    anchorX: 48,
    anchorY: 18,
  },
  {
    id: 'chau_nam_viem',
    name: 'Nam Viêm Hỏa Vực',
    title: 'Xích Sa Dung Nham',
    description: 'Hoang mạc đỏ rực cùng dãy núi lửa bất diệt, sản sinh dị hỏa quý hiếm và vô số độc trùng, ma vật.',
    recommendedRealmMin: 2,
    recommendedRealmMax: 5,
    dominantElements: ['Hỏa', 'Thổ', 'Ám'],
    accentColor: '#e59a54',
    regionIds: ['reg_nv_sa_mac', 'reg_nv_hoa_son', 'reg_nv_dung_nham', 'reg_nv_doc_chuong', 'reg_nv_cam_hoa'],
    anchorX: 46,
    anchorY: 82,
  },
  {
    id: 'chau_tay_kim',
    name: 'Tây Kim Chiến Khư',
    title: 'Vạn Kiếm Thiết Lĩnh',
    description: 'Cổ chiến trường ngập tràn kiếm khí và ma khí, nơi rèn đúc thần binh và ẩn giấu vô số hung thú.',
    recommendedRealmMin: 3,
    recommendedRealmMax: 6,
    dominantElements: ['Kim', 'Phong', 'Lôi'],
    accentColor: '#d4a853',
    regionIds: ['reg_tk_kiem_khau', 'reg_tk_thiet_linh', 'reg_tk_huyet_chien', 'reg_tk_co_dien', 'reg_tk_cam_vuc'],
    anchorX: 14,
    anchorY: 66,
  },
  {
    id: 'chau_thuong_hai',
    name: 'Thương Hải Vô Biên',
    title: 'Cửu U Hải Vực',
    description: 'Biển cả mênh mông đầy giông bão lôi kiếp, rạn san hô cổ, quần đảo tu tiên và truyền thuyết tiên giới.',
    recommendedRealmMin: 4,
    recommendedRealmMax: 8,
    dominantElements: ['Thủy', 'Lôi', 'Quang'],
    accentColor: '#6ea8dc',
    regionIds: ['reg_th_quan_dao', 'reg_th_san_ho', 'reg_th_bao_phong', 'reg_th_vuc_sau', 'reg_th_cam_hai'],
    anchorX: 82,
    anchorY: 50,
  },
];

export const WORLD_REGIONS: WorldRegionDef[] = [
  // Đông Lâm (5)
  { id: 'reg_dl_binh_nguyen', continentId: 'chau_dong_lam', name: 'Thanh Bình Nguyên', theme: 'Thôn trấn & phường thị', description: 'Đồng bằng trù phú nơi tán tu tụ họp giao thương và nhập đạo.', minRealm: 0, maxRealm: 1, dangerMin: 1, dangerMax: 2, dominantElements: ['Thổ', 'Mộc'], locationIds: [], resourceIds: ['w5_lt_thanh_van_thao', 'w5_lt_ngung_lo_hoa', 'w5_lq_thanh_linh_qua', 'w5_ly_suong_tuyen_thuy', 'w5_lm_thanh_tung_moc'], monsterIds: ['w5_m_yt_thanh_ho', 'w5_m_dt_hoang_phong', 'w5_m_tv_truong_dang'], bossIds: ['w5_b_thanh_ho_vuong'], accentColor: '#4fd1b0' },
  { id: 'reg_dl_thanh_van', continentId: 'chau_dong_lam', name: 'Thanh Vân Sơn Mạch', theme: 'Tông môn & linh mạch', description: 'Dãy núi linh khí dồi dào, đại bản doanh của Thanh Vân Tông và các mạch ngọc.', minRealm: 0, maxRealm: 2, dangerMin: 1, dangerMax: 3, dominantElements: ['Mộc', 'Phong'], locationIds: [], resourceIds: ['w5_lt_thanh_van_thao', 'w5_kt_tu_van_ngoc', 'w5_yt_loi_dieu_vu', 'w5_lm_thanh_tung_moc'], monsterIds: ['w5_m_ph_thanh_ung', 'w5_m_yt_thiet_vien', 'w5_m_tv_van_nien_co'], bossIds: ['w5_b_van_linh_thu_linh'], accentColor: '#5ec99a' },
  { id: 'reg_dl_u_minh', continentId: 'chau_dong_lam', name: 'U Minh Yêu Lâm', theme: 'Rừng yêu thú & đầm lầy', description: 'Rừng rậm âm u dày đặc yêu thú sơ trung giai cùng dược thảo quý.', minRealm: 0, maxRealm: 2, dangerMin: 2, dangerMax: 3, dominantElements: ['Mộc', 'Ám'], locationIds: [], resourceIds: ['w5_lt_ngung_lo_hoa', 'w5_lt_huyen_duong_chi', 'w5_lq_chu_duong_tao', 'w5_yt_bi_lang_xa', 'w5_ly_nguyet_hoa_lo', 'w5_lm_thiet_moc_tam'], monsterIds: ['w5_m_yt_u_lang', 'w5_m_dt_luc_giac_trung', 'w5_m_tv_thuc_nhan_hoa', 'w5_m_mv_am_anh_ti'], bossIds: ['w5_b_u_minh_lang_de'], accentColor: '#2da687' },
  { id: 'reg_dl_thach_coc', continentId: 'chau_dong_lam', name: 'Linh Thạch Cốc', theme: 'Khoáng mạch & hang động', description: 'Thung lũng đá nổi tiếng với mạch đồng tinh, ô thiết và hang động ẩn dật.', minRealm: 1, maxRealm: 2, dangerMin: 2, dangerMax: 3, dominantElements: ['Thổ', 'Kim'], locationIds: [], resourceIds: ['w5_kt_thanh_thach', 'w5_kt_huyen_am_thach', 'w5_kl_thanh_dong_tinh', 'w5_kl_o_thiet_tinh'], monsterIds: ['w5_m_ht_giap_quy', 'w5_m_ht_thach_hung', 'w5_m_th_thach_ve'], bossIds: ['w5_b_thach_mach_cu_nhan'], accentColor: '#c4a66a' },
  { id: 'reg_dl_co_phai', continentId: 'chau_dong_lam', name: 'Cổ Phái Di Khư', theme: 'Di tích & bí cảnh sơ cấp', description: 'Phế tích cổ tông để lại nhiều bia đá, đan đỉnh và cấm địa nhập môn.', minRealm: 1, maxRealm: 3, dangerMin: 2, dangerMax: 4, dominantElements: ['Mộc', 'Quang'], locationIds: [], resourceIds: ['w5_tl_tan_bi_phu', 'w5_tl_dong_gian_co', 'w5_lm_duong_lieu_chi', 'w5_ly_nguyet_hoa_lo'], monsterIds: ['w5_m_hn_co_tu_hon', 'w5_m_th_moc_nhan_ve', 'w5_m_mv_co_thi_binh'], bossIds: ['w5_b_co_tong_thu_ho', 'w5_b_huyen_am_chan_nhan'], accentColor: '#a87f31' },

  // Bắc Huyền (5)
  { id: 'reg_bh_bang_ho', continentId: 'chau_bac_huyen', name: 'Thiên Băng Hồ', theme: 'Hồ băng & thủy tộc lạnh', description: 'Mặt hồ đóng băng xanh ngắt ẩn chứa sen băng và thủy yêu lạnh giá.', minRealm: 2, maxRealm: 3, dangerMin: 3, dangerMax: 4, dominantElements: ['Băng', 'Thủy'], locationIds: [], resourceIds: ['w5_lt_bang_tam_lien', 'w5_lq_bang_tinh_qua', 'w5_ly_huyen_bang_tuy', 'w5_li_han_tinh'], monsterIds: ['w5_m_tt_bang_ngan_ngu', 'w5_m_tt_han_giao_con', 'w5_m_yt_tuyet_ho'], bossIds: ['w5_b_bang_ho_giao_chu'], accentColor: '#78b9f0' },
  { id: 'reg_bh_tuyet_son', continentId: 'chau_bac_huyen', name: 'Bắc Minh Tuyết Sơn', theme: 'Sơn mạch băng tuyết', description: 'Đỉnh núi quanh năm bão tuyết, sản sinh tuyết phách sâm và băng ngân.', minRealm: 2, maxRealm: 4, dangerMin: 3, dangerMax: 5, dominantElements: ['Băng', 'Phong'], locationIds: [], resourceIds: ['w5_lt_tuyet_phach_sam', 'w5_kt_han_thiet_thach', 'w5_kl_bang_ngan_tinh', 'w5_yt_bang_giap_phien', 'w5_lm_han_sam_moc'], monsterIds: ['w5_m_ht_bang_nguyen_hung', 'w5_m_ph_tuyet_dieu', 'w5_m_di_suong_tuyet_ky'], bossIds: ['w5_b_tuyet_son_hung_vuong'], accentColor: '#9dd2ff' },
  { id: 'reg_bh_han_coc', continentId: 'chau_bac_huyen', name: 'Hàn Phong Cốc', theme: 'Hẻm núi & hang động băng', description: 'Khe núi hun hút gió lạnh thấu xương, nơi trú ngụ của dị trùng hàn hệ.', minRealm: 2, maxRealm: 4, dangerMin: 3, dangerMax: 5, dominantElements: ['Băng', 'Ám'], locationIds: [], resourceIds: ['w5_kt_huyen_am_thach', 'w5_lq_bang_tinh_qua', 'w5_kl_bang_ngan_tinh', 'w5_li_han_tinh'], monsterIds: ['w5_m_dt_han_nga', 'w5_m_hn_suong_hon', 'w5_m_mv_han_ma'], bossIds: ['w5_b_han_coc_ma_co'], accentColor: '#5c9cd6' },
  { id: 'reg_bh_co_tich', continentId: 'chau_bac_huyen', name: 'Tuyết Vực Cổ Tích', theme: 'Di tích cổ & tinh thạch', description: 'Thành cổ bị chôn vùi dưới lớp băng ngàn năm, cất giấu mảnh bia Bắc Huyền.', minRealm: 3, maxRealm: 4, dangerMin: 4, dangerMax: 5, dominantElements: ['Băng', 'Quang'], locationIds: [], resourceIds: ['w5_tl_bang_bia_manh', 'w5_kt_tinh_ha_ngoc', 'w5_nl_hu_khong_thiet', 'w5_lm_han_sam_moc'], monsterIds: ['w5_m_th_bang_khoi_loi', 'w5_m_hn_tuyet_vu_linh', 'w5_m_di_huyen_bang_linh'], bossIds: ['w5_b_bac_huyen_dien_chu'], accentColor: '#b7e0ff' },
  { id: 'reg_bh_cam_bang', continentId: 'chau_bac_huyen', name: 'Vĩnh Đống Cấm Uyên', theme: 'Cấm địa băng vĩnh cửu', description: 'Vực sâu tuyệt đối đóng băng cả linh lực, chỉ tu sĩ Nguyên Anh trở lên mới dám tiến vào.', minRealm: 3, maxRealm: 5, dangerMin: 5, dangerMax: 6, dominantElements: ['Băng', 'Ám'], locationIds: [], resourceIds: ['w5_dh_han_bang_di_hoa', 'w5_nl_thai_at_ngoc_lo', 'w5_kl_tien_thiet_mau', 'w5_ly_nhat_nguyen_trong_thuy'], monsterIds: ['w5_m_di_bang_tram_thu', 'w5_m_mv_vinh_dong_ma', 'w5_m_hn_co_de_tan_hon'], bossIds: ['w5_b_vinh_dong_co_than'], accentColor: '#4876a8' },

  // Nam Viêm (5)
  { id: 'reg_nv_sa_mac', continentId: 'chau_nam_viem', name: 'Xích Sa Hoang Mạc', theme: 'Sa mạc & ốc đảo', description: 'Biển cát đỏ mênh mông đầy độc trùng và thương đội lữ hành qua ốc đảo.', minRealm: 2, maxRealm: 3, dangerMin: 3, dangerMax: 4, dominantElements: ['Hỏa', 'Thổ'], locationIds: [], resourceIds: ['w5_lq_chu_duong_tao', 'w5_yt_doc_nang_trung', 'w5_li_xich_tinh', 'w5_dh_dia_mach_tinh_hoa'], monsterIds: ['w5_m_dt_xich_hat', 'w5_m_yt_sa_mac_bao', 'w5_m_ph_hoa_yen'], bossIds: ['w5_b_xich_sa_hat_hau'], accentColor: '#e59a54' },
  { id: 'reg_nv_hoa_son', continentId: 'chau_nam_viem', name: 'Phần Thiên Hỏa Sơn', theme: 'Núi lửa & luyện khí', description: 'Chuỗi núi lửa đang hoạt động, thánh địa của luyện khí sư và đan sư hỏa hệ.', minRealm: 2, maxRealm: 4, dangerMin: 3, dangerMax: 5, dominantElements: ['Hỏa', 'Kim'], locationIds: [], resourceIds: ['w5_lt_viem_long_thao', 'w5_kt_xich_nang_thach', 'w5_kl_xich_kim_can', 'w5_lm_phu_tang_chi', 'w5_dh_dia_mach_tinh_hoa'], monsterIds: ['w5_m_yt_xich_diem_sieu', 'w5_m_ht_hoa_viem_sieu', 'w5_m_tv_hoa_linh_thu'], bossIds: ['w5_b_hoa_son_yeu_vuong'], accentColor: '#df6464' },
  { id: 'reg_nv_dung_nham', continentId: 'chau_nam_viem', name: 'Xích Viêm Dung Nham', theme: 'Địa cung dung nham', description: 'Sông lửa ngầm cuồn cuộn chứa dị hỏa thanh liên và cổ thú dung nham.', minRealm: 3, maxRealm: 5, dangerMin: 4, dangerMax: 6, dominantElements: ['Hỏa', 'Lôi'], locationIds: [], resourceIds: ['w5_lq_dia_hoa_dao', 'w5_dh_thanh_lien_tinh_hoa', 'w5_yt_hoa_ky_lan_giac', 'w5_dh_kim_o_tan_diem'], monsterIds: ['w5_m_di_dung_nham_ky', 'w5_m_th_hoa_giap_ve', 'w5_m_mv_viem_ma_binh'], bossIds: ['w5_b_xich_viem_co_long'], accentColor: '#cf4830' },
  { id: 'reg_nv_doc_chuong', continentId: 'chau_nam_viem', name: 'Vạn Độc Chướng Lĩnh', theme: 'Đầm lầy độc khí', description: 'Chướng khí ngũ sắc dày đặc, thiên đường của độc trùng, yêu thực vật và quỷ hỏa.', minRealm: 3, maxRealm: 5, dangerMin: 4, dangerMax: 5, dominantElements: ['Ám', 'Mộc'], locationIds: [], resourceIds: ['w5_lt_xich_huyet_dang', 'w5_yt_doc_nang_trung', 'w5_lm_duong_lieu_chi', 'w5_dh_u_minh_quy_hoa'], monsterIds: ['w5_m_dt_van_doc_thien_cong', 'w5_m_tv_doc_vu_man', 'w5_m_mv_chuong_khi_ma'], bossIds: ['w5_b_van_doc_giao_chu'], accentColor: '#8d6e63' },
  { id: 'reg_nv_co_dien', continentId: 'chau_nam_viem', name: 'Viêm Đế Cổ Điện', theme: 'Di tích hỏa thần', description: 'Quần thể cổ điện thờ Viêm Đế, lưu lại mảnh hỏa văn và truyền thừa đan đạo.', minRealm: 3, maxRealm: 5, dangerMin: 4, dangerMax: 6, dominantElements: ['Hỏa', 'Quang'], locationIds: [], resourceIds: ['w5_tl_hoa_van_thach', 'w5_tl_dong_gian_co', 'w5_dh_thanh_lien_tinh_hoa', 'w5_lq_dia_hoa_dao'], monsterIds: ['w5_m_th_viem_de_ve', 'w5_m_hn_hoa_duong_hon', 'w5_m_ph_kim_o_anh'], bossIds: ['w5_b_viem_de_phan_than'], accentColor: '#f2b866' },
  { id: 'reg_nv_cam_hoa', continentId: 'chau_nam_viem', name: 'Cửu U Hỏa Vực', theme: 'Cấm địa dị hỏa', description: 'Cấm địa nguy hiểm nhất Nam Viêm, nơi sinh ra Kim Ô Tàn Diễm và ma đầu cổ đại.', minRealm: 4, maxRealm: 6, dangerMin: 6, dangerMax: 7, dominantElements: ['Hỏa', 'Ám'], locationIds: [], resourceIds: ['w5_dh_kim_o_tan_diem', 'w5_dh_thai_so_than_hoa', 'w5_yt_ma_huyet_tinh', 'w5_nl_luan_hoi_hoa'], monsterIds: ['w5_m_mv_cuu_u_hoa_ma', 'w5_m_di_thien_hoa_ky', 'w5_m_hn_ma_hoang_hon'], bossIds: ['w5_b_cuu_u_ma_ton'], accentColor: '#9e2a2b' },

  // Tây Kim (5)
  { id: 'reg_tk_kiem_khau', continentId: 'chau_tay_kim', name: 'Vạn Kiếm Khâu', theme: 'Đồi kiếm & kiếm khí', description: 'Hàng vạn thanh kiếm gãy cắm đầy mặt đất, tỏa ra kiếm ý sắc lạnh suốt ngàn năm.', minRealm: 3, maxRealm: 5, dangerMin: 4, dangerMax: 6, dominantElements: ['Kim', 'Phong'], locationIds: [], resourceIds: ['w5_lt_kim_phong_cuc', 'w5_kt_kiem_tinh_thach', 'w5_kl_tinh_than_kim', 'w5_tl_kiem_bi_tan_van'], monsterIds: ['w5_m_hn_kiem_linh_tan', 'w5_m_ph_kim_du_ung', 'w5_m_th_kiem_khoi_loi'], bossIds: ['w5_b_van_kiem_kiem_hon'], accentColor: '#d4a853' },
  { id: 'reg_tk_thiet_linh', continentId: 'chau_tay_kim', name: 'Huyền Thiết Lĩnh', theme: 'Sơn mạch kim loại', description: 'Mạch núi sắt đen khổng lồ, trung tâm khai khoáng và rèn khí của Tây Kim.', minRealm: 3, maxRealm: 5, dangerMin: 4, dangerMax: 5, dominantElements: ['Kim', 'Thổ'], locationIds: [], resourceIds: ['w5_kl_o_thiet_tinh', 'w5_kl_xich_kim_can', 'w5_lq_kim_cuong_hach', 'w5_li_kim_cuong_tinh'], monsterIds: ['w5_m_ht_kim_cuong_te', 'w5_m_th_kiem_khoi_loi', 'w5_m_dt_kim_tuc_trung'], bossIds: ['w5_b_thiet_linh_de_cuong'], accentColor: '#b0a695' },
  { id: 'reg_tk_huyet_chien', continentId: 'chau_tay_kim', name: 'Cổ Huyết Chiến Trường', theme: 'Chiến trường cổ', description: 'Bình nguyên hoang tàn in dấu đại chiến chính ma thời viễn cổ, ma khí chưa tan.', minRealm: 4, maxRealm: 6, dangerMin: 5, dangerMax: 7, dominantElements: ['Ám', 'Lôi'], locationIds: [], resourceIds: ['w5_lt_xich_huyet_dang', 'w5_kl_huyen_loi_kim', 'w5_yt_ma_huyet_tinh', 'w5_dh_u_minh_quy_hoa'], monsterIds: ['w5_m_mv_huyet_chien_ma', 'w5_m_hn_chien_hon_tuong', 'w5_m_ht_huyet_vu_bao'], bossIds: ['w5_b_huyet_sat_ma_tuong'], accentColor: '#a63a3a' },
  { id: 'reg_tk_co_dien', continentId: 'chau_tay_kim', name: 'Thiên Cơ Cổ Điện', theme: 'Thành trì & cơ quan cổ', description: 'Pháo đài cơ quan trận pháp của Thiên Cơ Tông, đầy cạm bẫy và thủ hộ khôi lỗi.', minRealm: 4, maxRealm: 6, dangerMin: 5, dangerMax: 6, dominantElements: ['Kim', 'Quang'], locationIds: [], resourceIds: ['w5_kt_kiem_tinh_thach', 'w5_kl_tinh_than_kim', 'w5_nl_hu_khong_thiet', 'w5_tl_kiem_bi_tan_van'], monsterIds: ['w5_m_th_thien_co_ve', 'w5_m_th_kim_loi_su', 'w5_m_di_co_xa_tu'], bossIds: ['w5_b_thien_co_lao_to'], accentColor: '#e8c474' },
  { id: 'reg_tk_cam_vuc', continentId: 'chau_tay_kim', name: 'Trảm Tiên Cấm Vực', theme: 'Cấm địa tuyệt sát', description: 'Vực sâu xé rách thiên địa bởi tiên kiếm thượng cổ, nguy cơ thập tử nhất sinh.', minRealm: 5, maxRealm: 7, dangerMin: 7, dangerMax: 8, dominantElements: ['Kim', 'Lôi'], locationIds: [], resourceIds: ['w5_kt_hon_don_nguyen_thach', 'w5_kl_tien_thiet_mau', 'w5_nl_luan_hoi_hoa', 'w5_nl_van_dao_thach'], monsterIds: ['w5_m_di_tram_tien_thu', 'w5_m_mv_huyet_de_ma', 'w5_m_hn_kiem_de_y'], bossIds: ['w5_b_tram_tien_kiem_chu'], accentColor: '#f2d99b' },

  // Thương Hải (5)
  { id: 'reg_th_quan_dao', continentId: 'chau_thuong_hai', name: 'Vạn Tinh Quần Đảo', theme: 'Quần đảo & thương cảng', description: 'Hàng chục đảo nhỏ liên kết bằng truyền tống trận, trung tâm giao thương biển lớn.', minRealm: 4, maxRealm: 5, dangerMin: 4, dangerMax: 5, dominantElements: ['Thủy', 'Phong'], locationIds: [], resourceIds: ['w5_lt_hai_van_truc', 'w5_kt_hai_tinh_khoang', 'w5_yt_giao_long_can', 'w5_tl_hai_do_co'], monsterIds: ['w5_m_tt_thanh_lan_ca', 'w5_m_ph_hai_o_dieu', 'w5_m_dt_hai_doc_thuy'], bossIds: ['w5_b_quan_dao_hai_vuong'], accentColor: '#60b5f5' },
  { id: 'reg_th_san_ho', continentId: 'chau_thuong_hai', name: 'Lưu Ly San Hô Vực', theme: 'Biển nông & rạn san hô', description: 'Rừng san hô ngũ sắc dưới đáy biển, quy tụ nhiều thủy tộc và yêu thực vật.', minRealm: 4, maxRealm: 6, dangerMin: 5, dangerMax: 6, dominantElements: ['Thủy', 'Mộc'], locationIds: [], resourceIds: ['w5_lq_huyen_hai_chau_qua', 'w5_ly_bich_hai_tuy', 'w5_li_hai_hon_tinh', 'w5_nl_long_hon_thach'], monsterIds: ['w5_m_tt_san_ho_cua', 'w5_m_tv_hai_tao_quai', 'w5_m_tt_huyen_quy'], bossIds: ['w5_b_san_ho_long_nu'], accentColor: '#48cae4' },
  { id: 'reg_th_bao_phong', continentId: 'chau_thuong_hai', name: 'Lôi Bạo Hải Vực', theme: 'Biển bão & thiên lôi', description: 'Vùng biển giông bão bất tận, sấm sét đánh xuống ngày đêm tạo nên lôi tinh.', minRealm: 5, maxRealm: 6, dangerMin: 6, dangerMax: 7, dominantElements: ['Lôi', 'Phong'], locationIds: [], resourceIds: ['w5_lq_loi_van_qua', 'w5_kl_huyen_loi_kim', 'w5_ly_tu_loi_thuy', 'w5_li_loi_tinh', 'w5_lm_loi_kich_moc'], monsterIds: ['w5_m_ph_loi_bang_dieu', 'w5_m_tt_loi_man_ngu', 'w5_m_ht_cuong_phong_lang'], bossIds: ['w5_b_loi_bao_thuy_long'], accentColor: '#a78bfa' },
  { id: 'reg_th_vuc_sau', continentId: 'chau_thuong_hai', name: 'Cửu U Hải Uyên', theme: 'Biển sâu hắc ám', description: 'Đáy biển sâu vạn trượng không có ánh sáng, nơi trú ngụ của cổ thú và thủy ma.', minRealm: 5, maxRealm: 7, dangerMin: 7, dangerMax: 8, dominantElements: ['Ám', 'Thủy'], locationIds: [], resourceIds: ['w5_lt_thai_hu_lan', 'w5_yt_co_long_lan', 'w5_ly_nhat_nguyen_trong_thuy', 'w5_nl_long_hon_thach'], monsterIds: ['w5_m_tt_tham_hai_ma_ngu', 'w5_m_di_co_hai_con', 'w5_m_mv_vuc_sau_thuy_ma'], bossIds: ['w5_b_tham_hai_co_long'], accentColor: '#4361ee' },
  { id: 'reg_th_cam_hai', continentId: 'chau_thuong_hai', name: 'Bồng Lai Tiên Vực', theme: 'Cấm địa & tiên đảo', description: 'Vùng biển sương mù truyền thuyết có tiên đảo xuất hiện thoáng qua trong thiên hạ.', minRealm: 6, maxRealm: 8, dangerMin: 8, dangerMax: 9, dominantElements: ['Quang', 'Lôi'], locationIds: [], resourceIds: ['w5_lq_cuu_chuyen_dao', 'w5_ly_cam_lo_tien_thuy', 'w5_tl_tien_kinh_tan_quyen', 'w5_nl_tien_van_ngoc'], monsterIds: ['w5_m_di_thien_hai_long', 'w5_m_hn_tien_linh_anh', 'w5_m_tv_tien_lien_ve'], bossIds: ['w5_b_thuong_hai_de_ton', 'w5_b_thien_dao_hoa_than'], accentColor: '#fff1b8' },
];

// Trim extra region if Nam Viêm has 6 (we only want 5 per continent = 25 total! Let's merge reg_nv_co_dien into reg_nv_dung_nham!)
const TRIMMED_REGIONS = WORLD_REGIONS.filter((r) => r.id !== 'reg_nv_co_dien');
const nvContinent = WORLD_CONTINENTS.find((c) => c.id === 'chau_nam_viem');
if (nvContinent) {
  nvContinent.regionIds = ['reg_nv_sa_mac', 'reg_nv_hoa_son', 'reg_nv_dung_nham', 'reg_nv_doc_chuong', 'reg_nv_cam_hoa'];
}
export { TRIMMED_REGIONS };

interface LocSeed {
  id: string;
  name: string;
  type: LocationType;
  regionId: string;
  desc: string;
  qi: number;
  danger: number;
  travel: number;
  shop?: boolean;
  tp?: boolean;
  forbidden?: boolean;
  res: string[];
  enemies: string[];
  bosses?: string[];
  npcs?: string[];
  events?: string[];
  unlockMinRealm?: number;
  accent?: string;
}

const REGION_COLOR: Record<string, string> = Object.fromEntries(
  TRIMMED_REGIONS.map((r) => [r.id, r.accentColor])
);

const REGION_COORDS: Record<string, { bx: number; by: number }> = {
  reg_dl_binh_nguyen: { bx: 20, by: 46 },
  reg_dl_thanh_van: { bx: 34, by: 36 },
  reg_dl_u_minh: { bx: 32, by: 56 },
  reg_dl_thach_coc: { bx: 18, by: 58 },
  reg_dl_co_phai: { bx: 40, by: 46 },

  reg_bh_bang_ho: { bx: 42, by: 22 },
  reg_bh_tuyet_son: { bx: 54, by: 16 },
  reg_bh_han_coc: { bx: 36, by: 14 },
  reg_bh_co_tich: { bx: 60, by: 24 },
  reg_bh_cam_bang: { bx: 48, by: 10 },

  reg_nv_sa_mac: { bx: 38, by: 78 },
  reg_nv_hoa_son: { bx: 50, by: 74 },
  reg_nv_dung_nham: { bx: 58, by: 82 },
  reg_nv_doc_chuong: { bx: 40, by: 88 },
  reg_nv_cam_hoa: { bx: 52, by: 90 },

  reg_tk_kiem_khau: { bx: 12, by: 62 },
  reg_tk_thiet_linh: { bx: 20, by: 72 },
  reg_tk_huyet_chien: { bx: 10, by: 76 },
  reg_tk_co_dien: { bx: 22, by: 60 },
  reg_tk_cam_vuc: { bx: 8, by: 50 },

  reg_th_quan_dao: { bx: 72, by: 48 },
  reg_th_san_ho: { bx: 80, by: 62 },
  reg_th_bao_phong: { bx: 78, by: 34 },
  reg_th_vuc_sau: { bx: 90, by: 56 },
  reg_th_cam_hai: { bx: 88, by: 28 },
};

const NEW_LOC_SEEDS: LocSeed[] = [
  // === ĐÔNG LÂM: reg_dl_binh_nguyen (4 new, plus legacy pham_nhan_thanh, phuong_thi, lam_gia_trang, dong_phu) ===
  { id: 'loc_dl_binh_an_thon', name: 'Thanh Khê Thôn', type: 'thon_tran', regionId: 'reg_dl_binh_nguyen', desc: 'Ngôi thôn bình yên bên suối trong, nơi người phàm kể truyền thuyết tiên nhân và tán tu sơ nhập đặt chân đầu tiên.', qi: 0.78, danger: 1, travel: 2, shop: true, res: ['w5_lt_thanh_van_thao', 'w5_ly_suong_tuyen_thuy', 'w5_lq_thanh_linh_qua'], enemies: [], npcs: ['w5_npc_01'], events: ['w5_ev_thuong_doi', 'w5_ev_tu_si_thuong'] },
  { id: 'loc_dl_ngoc_mach_ha', name: 'Bích Khê Linh Mạch', type: 'linh_mach', regionId: 'reg_dl_binh_nguyen', desc: 'Mạch linh khí nhỏ chảy dọc bờ khe, phù hợp tán tu mới nhập đạo đả tọa và rèn luyện thực chiến.', qi: 1.05, danger: 1, travel: 3, res: ['w5_lt_ngung_lo_hoa', 'w5_li_ha_linh_tinh', 'w5_ly_suong_tuyen_thuy', 'bt_ngu_hanh_lo'], enemies: ['w5_m_dt_hoang_phong', 'son_tac_pham'], events: ['w5_ev_linh_mach'] },
  { id: 'loc_dl_bach_thao_vien', name: 'Bách Thảo Pha', type: 'thien_tai_bao', regionId: 'reg_dl_binh_nguyen', desc: 'Sườn đồi phủ đầy dược thảo sơ cấp, thường có thợ hái thuốc tụ tập nhưng cũng rình rập yêu thú.', qi: 0.95, danger: 1, travel: 3, res: ['w5_lt_thanh_van_thao', 'w5_lt_ngung_lo_hoa', 'w5_lm_thanh_tung_moc', 'bt_tuc_mach_thao'], enemies: ['w5_m_tv_truong_dang', 'w5_m_yt_thanh_ho', 'hoa_xa'], bosses: ['w5_b_thanh_ho_vuong'], events: ['w5_ev_linh_thao_quy'] },
  { id: 'loc_dl_phong_lam_thanh', name: 'Thanh Lâm Thành', type: 'thanh_tri', regionId: 'reg_dl_binh_nguyen', desc: 'Thành trì biên viễn kết nối các lộ thương đội của Đông Lâm Đại Châu.', qi: 0.85, danger: 1, travel: 4, shop: true, tp: true, res: ['w5_lm_thanh_tung_moc', 'w5_kt_thanh_thach'], enemies: [], npcs: ['w5_npc_02'], events: ['w5_ev_cuop_duong'] },

  // === ĐÔNG LÂM: reg_dl_thanh_van (4 new + legacy thanh_van_tong) ===
  { id: 'loc_dl_van_tuyen_phong', name: 'Vân Tuyền Phong', type: 'son_mach', regionId: 'reg_dl_thanh_van', desc: 'Đỉnh núi mây vờn quanh năm, có suối linh và trận nhãn hộ sơn.', qi: 1.35, danger: 2, travel: 4, res: ['w5_kt_tu_van_ngoc', 'w5_ly_suong_tuyen_thuy', 'w5_lm_thanh_tung_moc'], enemies: ['w5_m_ph_thanh_ung'], npcs: ['w5_npc_03'] },
  { id: 'loc_dl_bach_diep_coc', name: 'Bách Diệp Linh Mạch', type: 'linh_mach', regionId: 'reg_dl_thanh_van', desc: 'Linh mạch phụ của Thanh Vân Tông, nơi trồng thảo dược và nuôi linh cầm.', qi: 1.4, danger: 2, travel: 4, res: ['w5_lt_thanh_van_thao', 'w5_yt_loi_dieu_vu'], enemies: ['w5_m_yt_thiet_vien'] },
  { id: 'loc_dl_thanh_van_phuong', name: 'Thanh Vân Phường', type: 'phuong_thi', regionId: 'reg_dl_thanh_van', desc: 'Phường thị sầm uất dưới chân núi Thanh Vân, chuyên giao dịch đan phù.', qi: 1.1, danger: 1, travel: 3, shop: true, tp: true, res: ['w5_kt_tu_van_ngoc', 'w5_lq_thanh_linh_qua'], enemies: [], npcs: ['w5_npc_04'] },
  { id: 'loc_dl_diep_tieu_dong', name: 'Tùng Phong Động', type: 'hang_dong', regionId: 'reg_dl_thanh_van', desc: 'Hang đá ẩn giữa rừng thông cổ thụ, từng có tán tu trúc cơ bế quan.', qi: 1.3, danger: 2, travel: 5, res: ['w5_li_ha_linh_tinh', 'w5_yt_loi_dieu_vu'], enemies: ['w5_m_tv_van_nien_co'], bosses: ['w5_b_van_linh_thu_linh'], events: ['w5_ev_hang_dong_bi'] },

  // === ĐÔNG LÂM: reg_dl_u_minh (4 new + legacy u_minh_lam) ===
  { id: 'loc_dl_am_vu_dam', name: 'Âm Vụ Đầm Lầy', type: 'dam_lay', regionId: 'reg_dl_u_minh', desc: 'Đầm lầy sương mù xanh đen dày đặc độc trùng và bẫy tự nhiên.', qi: 1.25, danger: 3, travel: 5, res: ['w5_lt_ngung_lo_hoa', 'w5_yt_doc_nang_trung', 'w5_ly_nguyet_hoa_lo'], enemies: ['w5_m_dt_luc_giac_trung', 'w5_m_mv_am_anh_ti'] },
  { id: 'loc_dl_huyet_lang_coc', name: 'Huyết Lang Cốc', type: 'rung_yeu_thu', regionId: 'reg_dl_u_minh', desc: 'Sào huyệt của bầy Huyết Lang, tiếng hú vọng suốt đêm tối.', qi: 1.3, danger: 3, travel: 5, res: ['w5_yt_bi_lang_xa', 'w5_lt_huyen_duong_chi', 'bt_yeu_tinh_so_giai'], enemies: ['w5_m_yt_u_lang'], bosses: ['w5_b_u_minh_lang_de'], events: ['w5_ev_yeu_thu_dot_bien'] },
  { id: 'loc_dl_moc_linh_huyet', name: 'Mộc Linh Hang', type: 'hang_dong', regionId: 'reg_dl_u_minh', desc: 'Hang rễ cây khổng lồ tỏa sáng xanh nhạt, nối thông tới Thanh Mộc Linh Cốc.', qi: 1.4, danger: 2, travel: 5, res: ['w5_lm_thiet_moc_tam', 'w5_li_ha_linh_tinh', 'w5_lq_chu_duong_tao'], enemies: ['w5_m_tv_thuc_nhan_hoa'] },
  { id: 'loc_dl_trung_linh_tran', name: 'Thú Lạp Trấn', type: 'thon_tran', regionId: 'reg_dl_u_minh', desc: 'Thị trấn thợ săn yêu thú ở bìa rừng U Minh, mua bán da và yêu đan.', qi: 0.9, danger: 2, travel: 4, shop: true, res: ['w5_yt_bi_lang_xa', 'w5_lq_chu_duong_tao'], enemies: [], npcs: ['w5_npc_05'] },

  // === ĐÔNG LÂM: reg_dl_thach_coc (4 new) ===
  { id: 'loc_dl_o_thiet_mo', name: 'Ô Thiết Quặng Mỏ', type: 'hang_dong', regionId: 'reg_dl_thach_coc', desc: 'Mỏ quặng sắt đen khai thác từ thời tổ tiên gia tộc Lâm.', qi: 1.2, danger: 2, travel: 5, res: ['w5_kl_thanh_dong_tinh', 'w5_kl_o_thiet_tinh', 'w5_kt_thanh_thach', 'bt_kim_tam_tinh'], enemies: ['w5_m_ht_thach_hung'], npcs: ['w5_npc_06'] },
  { id: 'loc_dl_huyen_thach_son', name: 'Huyền Thạch Sơn', type: 'son_mach', regionId: 'reg_dl_thach_coc', desc: 'Dãy núi đá đen sừng sững, sản xuất Huyền Âm Khoáng quanh năm.', qi: 1.35, danger: 3, travel: 6, res: ['w5_kt_huyen_am_thach', 'w5_lm_thiet_moc_tam'], enemies: ['w5_m_ht_giap_quy'], bosses: ['w5_b_thach_mach_cu_nhan'] },
  { id: 'loc_dl_thach_gia_trang', name: 'Thạch Gia Bảo', type: 'gia_toc', regionId: 'reg_dl_thach_coc', desc: 'Gia tộc luyện khí tiếng tăm tại Tây bộ Đông Lâm Đại Châu.', qi: 1.15, danger: 2, travel: 5, shop: true, tp: true, res: ['w5_kl_thanh_dong_tinh', 'w5_kt_thanh_thach'], enemies: [], npcs: ['w5_npc_07'] },
  { id: 'loc_dl_linh_khoang_vuc', name: 'Linh Khoáng Động Huyệt', type: 'thien_tai_bao', regionId: 'reg_dl_thach_coc', desc: 'Hang sâu ẩn giấu tinh thể thạch khôi lỗi trấn giữ.', qi: 1.45, danger: 3, travel: 6, res: ['w5_kt_huyen_am_thach', 'w5_kl_o_thiet_tinh', 'w5_li_ha_linh_tinh'], enemies: ['w5_m_th_thach_ve'] },

  // === ĐÔNG LÂM: reg_dl_co_phai (4 new + legacy bi_canh, di_tich, cam_dia) ===
  { id: 'loc_dl_co_tong_dai', name: 'Cổ Tông Phế Điện', type: 'di_tich', regionId: 'reg_dl_co_phai', desc: 'Chính điện đổ nát của tông môn ngàn năm trước, còn sót nhiều cổ giản.', qi: 1.65, danger: 3, travel: 7, res: ['w5_tl_tan_bi_phu', 'w5_tl_dong_gian_co'], enemies: ['w5_m_hn_co_tu_hon', 'w5_m_th_moc_nhan_ve'], bosses: ['w5_b_co_tong_thu_ho'], events: ['w5_ev_di_tich_moi'] },
  { id: 'loc_dl_thanh_duoc_coc', name: 'Tàn Dược Bí Cốc', type: 'bi_canh', regionId: 'reg_dl_co_phai', desc: 'Thung lũng ẩn sau trận pháp cổ, sản sinh linh thảo và sương nguyệt hoa.', qi: 1.75, danger: 3, travel: 7, res: ['w5_lm_duong_lieu_chi', 'w5_ly_nguyet_hoa_lo', 'w5_lt_huyen_duong_chi', 'bt_ngung_dan_chi'], enemies: ['w5_m_mv_co_thi_binh'], events: ['w5_ev_truyen_thua_co'] },
  { id: 'loc_dl_co_tran_truong', name: 'Mê Hồn Cổ Trận', type: 'chien_truong_co', regionId: 'reg_dl_co_phai', desc: 'Bãi chiến trường nhỏ xưa kia, cấm chế còn hoạt động từng đợt.', qi: 1.7, danger: 4, travel: 8, res: ['w5_tl_tan_bi_phu', 'w5_kt_tu_van_ngoc'], enemies: ['w5_m_mv_co_thi_binh', 'w5_m_hn_co_tu_hon'], bosses: ['w5_b_huyen_am_chan_nhan'], unlockMinRealm: 1 },
  { id: 'loc_dl_tieu_huyen_thanh', name: 'Huyền Môn Trấn', type: 'phuong_thi', regionId: 'reg_dl_co_phai', desc: 'Điểm dừng chân và dịch trạm truyền tống sang Bắc Huyền Băng Vực.', qi: 1.25, danger: 2, travel: 6, shop: true, tp: true, res: ['w5_tl_dong_gian_co'], enemies: [], npcs: ['w5_npc_08'] },

  // === BẮC HUYỀN: reg_bh_bang_ho (4) ===
  { id: 'loc_bh_bang_ho_bo', name: 'Thiên Băng Hồ Bờ Bắc', type: 'bien_sau', regionId: 'reg_bh_bang_ho', desc: 'Mặt hồ đóng băng xanh biếc, nơi ngư phu tu tiên bắt băng ngư.', qi: 1.8, danger: 3, travel: 10, res: ['w5_lt_bang_tam_lien', 'w5_lq_bang_tinh_qua', 'w5_li_han_tinh'], enemies: ['w5_m_tt_bang_ngan_ngu'], npcs: ['w5_npc_09'], unlockMinRealm: 2 },
  { id: 'loc_bh_han_lien_dao', name: 'Hàn Liên Đảo', type: 'thien_tai_bao', regionId: 'reg_bh_bang_ho', desc: 'Hòn đảo giữa hồ băng mọc đầy Băng Tâm Liên quý giá.', qi: 2.0, danger: 4, travel: 11, res: ['w5_lt_bang_tam_lien', 'w5_ly_huyen_bang_tuy'], enemies: ['w5_m_tt_han_giao_con'], bosses: ['w5_b_bang_ho_giao_chu'], unlockMinRealm: 2 },
  { id: 'loc_bh_tuyet_ngan_thanh', name: 'Băng Ngân Thành', type: 'thanh_tri', regionId: 'reg_bh_bang_ho', desc: 'Đô thành lớn nhất phía nam Bắc Huyền với truyền tống trận liên châu.', qi: 1.65, danger: 2, travel: 9, shop: true, tp: true, res: ['w5_li_han_tinh', 'w5_kt_han_thiet_thach'], enemies: [], npcs: ['w5_npc_10'], unlockMinRealm: 2 },
  { id: 'loc_bh_han_thuy_dong', name: 'Hàn Thủy Long Huyệt', type: 'hang_dong', regionId: 'reg_bh_bang_ho', desc: 'Động băng ngập nước dưới đáy hồ, tỏa hàn khí lạnh thấu tâm can.', qi: 2.1, danger: 4, travel: 12, res: ['w5_ly_huyen_bang_tuy', 'w5_lq_bang_tinh_qua'], enemies: ['w5_m_yt_tuyet_ho', 'w5_m_tt_han_giao_con'], unlockMinRealm: 2 },

  // === BẮC HUYỀN: reg_bh_tuyet_son (4) ===
  { id: 'loc_bh_bac_minh_phong', name: 'Bắc Minh Đỉnh', type: 'son_mach', regionId: 'reg_bh_tuyet_son', desc: 'Đỉnh núi cao nhất Bắc Huyền, quanh năm mây tuyết cuộn trào.', qi: 2.15, danger: 4, travel: 12, res: ['w5_lt_tuyet_phach_sam', 'w5_kl_bang_ngan_tinh'], enemies: ['w5_m_ph_tuyet_dieu'], bosses: ['w5_b_tuyet_son_hung_vuong'], unlockMinRealm: 2 },
  { id: 'loc_bh_huyen_bang_tong', name: 'Huyền Băng Tông', type: 'tong_mon', regionId: 'reg_bh_tuyet_son', desc: 'Đại tông môn tu luyện Băng Pháp nổi danh toàn Bắc Huyền.', qi: 2.05, danger: 3, travel: 11, shop: true, tp: true, res: ['w5_kt_han_thiet_thach', 'w5_lm_han_sam_moc'], enemies: [], npcs: ['w5_npc_11'], unlockMinRealm: 2 },
  { id: 'loc_bh_tuyet_hung_linh', name: 'Tuyết Hùng Lĩnh', type: 'rung_yeu_thu', regionId: 'reg_bh_tuyet_son', desc: 'Sườn núi tuyết trắng đầy dấu chân Băng Nguyên Hùng hung hãn.', qi: 2.0, danger: 4, travel: 12, res: ['w5_yt_bang_giap_phien', 'w5_lt_tuyet_phach_sam'], enemies: ['w5_m_ht_bang_nguyen_hung', 'w5_m_di_suong_tuyet_ky'], unlockMinRealm: 2 },
  { id: 'loc_bh_van_nien_bang_lam', name: 'Vạn Niên Băng Lâm', type: 'linh_mach', regionId: 'reg_bh_tuyet_son', desc: 'Rừng cổ thụ hóa băng, linh khí hàn hệ dày đặc bậc nhất.', qi: 2.2, danger: 4, travel: 12, res: ['w5_lm_han_sam_moc', 'w5_kt_han_thiet_thach'], enemies: ['w5_m_di_suong_tuyet_ky'], unlockMinRealm: 2 },

  // === BẮC HUYỀN: reg_bh_han_coc (4) ===
  { id: 'loc_bh_han_phong_hiep', name: 'Hàn Phong Hạp', type: 'son_mach', regionId: 'reg_bh_han_coc', desc: 'Hẻm núi gió lạnh gào thét như quỷ khóc, dễ gặp dị trùng băng.', qi: 1.95, danger: 4, travel: 11, res: ['w5_kt_huyen_am_thach', 'w5_kl_bang_ngan_tinh'], enemies: ['w5_m_dt_han_nga'], unlockMinRealm: 2 },
  { id: 'loc_bh_suong_hon_dong', name: 'Sương Hồn Quật', type: 'hang_dong', regionId: 'reg_bh_han_coc', desc: 'Hang động u tối đầy hồn thể tu sĩ đóng băng từ ngàn xưa.', qi: 2.1, danger: 5, travel: 13, res: ['w5_li_han_tinh', 'w5_tl_bang_bia_manh', 'bt_thien_hon_thao'], enemies: ['w5_m_hn_suong_hon', 'w5_m_mv_han_ma'], bosses: ['w5_b_han_coc_ma_co'], unlockMinRealm: 2 },
  { id: 'loc_bh_bang_gia_thon', name: 'Tuyết Ẩn Gia Trang', type: 'gia_toc', regionId: 'reg_bh_han_coc', desc: 'Gia tộc ẩn cư tránh chiến loạn, nắm giữ bí pháp ngự hàn.', qi: 1.75, danger: 3, travel: 10, shop: true, res: ['w5_lq_bang_tinh_qua'], enemies: [], npcs: ['w5_npc_12'], unlockMinRealm: 2 },
  { id: 'loc_bh_u_bang_dam', name: 'U Băng Chiểu', type: 'dam_lay', regionId: 'reg_bh_han_coc', desc: 'Đầm bùn nửa băng nửa nước, nơi ma khí hàn vực rò rỉ.', qi: 2.05, danger: 4, travel: 12, res: ['w5_kt_huyen_am_thach', 'w5_ly_huyen_bang_tuy'], enemies: ['w5_m_mv_han_ma'], unlockMinRealm: 2 },

  // === BẮC HUYỀN: reg_bh_co_tich (4) ===
  { id: 'loc_bh_bang_thanh_khuc', name: 'Băng Phong Cổ Thành', type: 'di_tich', regionId: 'reg_bh_co_tich', desc: 'Tòa cổ thành hóa đá băng giữ nguyên hình dáng từ kỷ nguyên trước.', qi: 2.35, danger: 5, travel: 13, res: ['w5_tl_bang_bia_manh', 'w5_kt_tinh_ha_ngoc'], enemies: ['w5_m_th_bang_khoi_loi', 'w5_m_hn_tuyet_vu_linh'], bosses: ['w5_b_bac_huyen_dien_chu'], unlockMinRealm: 3 },
  { id: 'loc_bh_tinh_ha_dai', name: 'Tinh Hà Băng Đài', type: 'linh_mach', regionId: 'reg_bh_co_tich', desc: 'Tế đàn đón ánh sao đêm giữa tuyết nguyên, giàu Tinh Hà Ngọc.', qi: 2.4, danger: 4, travel: 14, res: ['w5_kt_tinh_ha_ngoc', 'w5_nl_hu_khong_thiet', 'bt_hoa_anh_ngoc'], enemies: ['w5_m_di_huyen_bang_linh'], unlockMinRealm: 3 },
  { id: 'loc_bh_co_tuyet_phuong', name: 'Tuyết Vực Phường', type: 'phuong_thi', regionId: 'reg_bh_co_tich', desc: 'Chợ đen trao đổi cổ vật và mảnh bia Bắc Huyền.', qi: 1.85, danger: 3, travel: 11, shop: true, tp: true, res: ['w5_tl_bang_bia_manh'], enemies: [], npcs: ['w5_npc_13'], unlockMinRealm: 2 },
  { id: 'loc_bh_tuyet_nu_bi_canh', name: 'Tuyết Vũ Bí Cốc', type: 'bi_canh', regionId: 'reg_bh_co_tich', desc: 'Không gian ẩn sau cánh cổng băng văn, chứa truyền thừa hàn ngọc.', qi: 2.45, danger: 5, travel: 14, res: ['w5_lt_tuyet_phach_sam', 'w5_nl_hu_khong_thiet'], enemies: ['w5_m_hn_tuyet_vu_linh'], unlockMinRealm: 3 },

  // === BẮC HUYỀN: reg_bh_cam_bang (4 — includes Forbidden Zone #2) ===
  { id: 'loc_bh_vinh_dong_uyen', name: 'Vĩnh Đống Cấm Uyên', type: 'cam_dia', regionId: 'reg_bh_cam_bang', desc: 'Cấm địa đóng băng linh hồn! Gió hàn nơi đây có thể đông cứng Nguyên Anh.', qi: 2.9, danger: 6, travel: 16, forbidden: true, unlockMinRealm: 3, res: ['w5_dh_han_bang_di_hoa', 'w5_nl_thai_at_ngoc_lo', 'w5_ly_nhat_nguyen_trong_thuy', 'bt_hon_don_hon_an'], enemies: ['w5_m_di_bang_tram_thu', 'w5_m_mv_vinh_dong_ma'], bosses: ['w5_b_vinh_dong_co_than'] },
  { id: 'loc_bh_han_ma_dai', name: 'Hàn Ma Cổ Đàn', type: 'chien_truong_co', regionId: 'reg_bh_cam_bang', desc: 'Nơi phong ấn đại ma đầu băng vực, sát khí còn nồng đậm.', qi: 2.7, danger: 6, travel: 15, unlockMinRealm: 3, res: ['w5_dh_han_bang_di_hoa', 'w5_kl_tien_thiet_mau'], enemies: ['w5_m_mv_vinh_dong_ma', 'w5_m_hn_co_de_tan_hon'] },
  { id: 'loc_bh_tien_bia_dong', name: 'Tàn Đế Băng Quật', type: 'di_tich', regionId: 'reg_bh_cam_bang', desc: 'Hang sâu lưu giữ mảnh tiên thiết và kinh văn cổ.', qi: 2.8, danger: 6, travel: 16, unlockMinRealm: 4, res: ['w5_kl_tien_thiet_mau', 'w5_tl_tien_kinh_tan_quyen'], enemies: ['w5_m_hn_co_de_tan_hon'] },
  { id: 'loc_bh_thien_han_thien_tai', name: 'Cực Hàn Ngọc Trì', type: 'thien_tai_bao', regionId: 'reg_bh_cam_bang', desc: 'Ao ngọc kết tinh Âm Hàn Băng Diễm nghìn năm hiếm gặp.', qi: 2.85, danger: 6, travel: 16, unlockMinRealm: 4, res: ['w5_dh_han_bang_di_hoa', 'w5_lq_cuu_chuyen_dao'], enemies: ['w5_m_di_bang_tram_thu'] },

  // === NAM VIÊM: reg_nv_sa_mac (4) ===
  { id: 'loc_nv_oc_dao_thanh', name: 'Xích Sa Ốc Đảo', type: 'thanh_tri', regionId: 'reg_nv_sa_mac', desc: 'Ốc đảo xanh mát giữa hoang mạc đỏ, điểm giao thương Nam Viêm.', qi: 1.7, danger: 2, travel: 10, shop: true, tp: true, res: ['w5_lq_chu_duong_tao', 'w5_li_xich_tinh'], enemies: [], npcs: ['w5_npc_14'], unlockMinRealm: 2 },
  { id: 'loc_nv_hoang_sa_phuong', name: 'Hoàng Sa Phường', type: 'phuong_thi', regionId: 'reg_nv_sa_mac', desc: 'Trạm dừng thương đội buôn bán độc đan và vật liệu hỏa hệ.', qi: 1.65, danger: 3, travel: 10, shop: true, res: ['w5_yt_doc_nang_trung'], enemies: [], npcs: ['w5_npc_15'], unlockMinRealm: 2 },
  { id: 'loc_nv_xich_hat_vuc', name: 'Xích Hạt Sa Khanh', type: 'sa_mac', regionId: 'reg_nv_sa_mac', desc: 'Hố cát đỏ rộng lớn đầy bọ cạp độc ẩn mình dưới lớp cát nóng.', qi: 1.9, danger: 4, travel: 11, res: ['w5_yt_doc_nang_trung', 'w5_dh_dia_mach_tinh_hoa'], enemies: ['w5_m_dt_xich_hat', 'w5_m_yt_sa_mac_bao'], bosses: ['w5_b_xich_sa_hat_hau'], unlockMinRealm: 2 },
  { id: 'loc_nv_van_tinh_sa', name: 'Vẫn Tinh Hoang Mạc', type: 'sa_mac', regionId: 'reg_nv_sa_mac', desc: 'Bãi cát loang lổ dấu tích thiên thạch rơi từ bầu trời.', qi: 2.05, danger: 4, travel: 12, res: ['w5_nl_thien_thach_tuy', 'w5_li_xich_tinh'], enemies: ['w5_m_ph_hoa_yen'], unlockMinRealm: 2 },

  // === NAM VIÊM: reg_nv_hoa_son (4) ===
  { id: 'loc_nv_xich_viem_tong', name: 'Xích Viêm Tông', type: 'tong_mon', regionId: 'reg_nv_hoa_son', desc: 'Tông môn đan đạo và luyện khí hỏa hệ đứng đầu Nam Viêm.', qi: 2.2, danger: 3, travel: 11, shop: true, tp: true, res: ['w5_lt_viem_long_thao', 'w5_lm_phu_tang_chi'], enemies: [], npcs: ['w5_npc_16'], unlockMinRealm: 2 },
  { id: 'loc_nv_phan_thien_dinh', name: 'Phần Thiên Hỏa Đỉnh', type: 'son_mach', regionId: 'reg_nv_hoa_son', desc: 'Miệng núi lửa sôi sục giàu Viêm Long Thảo và Xích Kim.', qi: 2.3, danger: 5, travel: 13, res: ['w5_lt_viem_long_thao', 'w5_kl_xich_kim_can', 'w5_kt_xich_nang_thach', 'bt_ngung_dan_chi'], enemies: ['w5_m_yt_xich_diem_sieu', 'w5_m_ht_hoa_viem_sieu'], bosses: ['w5_b_hoa_son_yeu_vuong'], unlockMinRealm: 2 },
  { id: 'loc_nv_luyen_khi_coc', name: 'Hỏa Mạch Luyện Cốc', type: 'linh_mach', regionId: 'reg_nv_hoa_son', desc: 'Khe núi dẫn trực tiếp địa hỏa cho lò luyện khí đại sư.', qi: 2.25, danger: 4, travel: 12, res: ['w5_dh_dia_mach_tinh_hoa', 'w5_kt_xich_nang_thach', 'bt_dan_hoa_tinh'], enemies: ['w5_m_tv_hoa_linh_thu'], npcs: ['w5_npc_17'], unlockMinRealm: 2 },
  { id: 'loc_nv_phu_tang_lam', name: 'Xích Tang Cổ Lâm', type: 'thien_tai_bao', regionId: 'reg_nv_hoa_son', desc: 'Rừng cây dâu lửa mọc trên tro núi lửa, sinh linh mộc hiếm.', qi: 2.15, danger: 4, travel: 12, res: ['w5_lm_phu_tang_chi', 'w5_yt_hoa_ky_lan_giac'], enemies: ['w5_m_tv_hoa_linh_thu'], unlockMinRealm: 2 },

  // === NAM VIÊM: reg_nv_dung_nham (4) ===
  { id: 'loc_nv_dung_nham_ha', name: 'Xích Viêm Dung Hà', type: 'hang_dong', regionId: 'reg_nv_dung_nham', desc: 'Dòng sông dung nham ngầm cuộn chảy dưới chân núi Phần Thiên.', qi: 2.5, danger: 5, travel: 14, res: ['w5_dh_thanh_lien_tinh_hoa', 'w5_lq_dia_hoa_dao'], enemies: ['w5_m_di_dung_nham_ky', 'w5_m_th_hoa_giap_ve'], unlockMinRealm: 3 },
  { id: 'loc_nv_viem_de_dien', name: 'Viêm Đế Cổ Điện', type: 'di_tich', regionId: 'reg_nv_dung_nham', desc: 'Ngôi đền cổ thờ Viêm Đế giữa biển lửa, lưu giữ mảnh hỏa văn.', qi: 2.6, danger: 5, travel: 15, res: ['w5_tl_hoa_van_thach', 'w5_tl_dong_gian_co'], enemies: ['w5_m_mv_viem_ma_binh'], bosses: ['w5_b_xich_viem_co_long', 'w5_b_viem_de_phan_than'], unlockMinRealm: 3 },
  { id: 'loc_nv_thanh_lien_hoa_tri', name: 'Thanh Liên Hỏa Trì', type: 'bi_canh', regionId: 'reg_nv_dung_nham', desc: 'Hồ lửa xanh ngọc nơi kết tinh dị hỏa Thanh Liên Hỏa Tủy.', qi: 2.65, danger: 6, travel: 15, res: ['w5_dh_thanh_lien_tinh_hoa', 'w5_yt_hoa_ky_lan_giac', 'bt_phuong_hoa_tuy'], enemies: ['w5_m_di_dung_nham_ky'], unlockMinRealm: 3 },
  { id: 'loc_nv_hoa_nguc_tran', name: 'Hỏa Ngục Cổ Trận', type: 'chien_truong_co', regionId: 'reg_nv_dung_nham', desc: 'Trận địa thiêu đốt hàng trăm cao thủ viễn cổ.', qi: 2.55, danger: 5, travel: 14, res: ['w5_kl_xich_kim_can', 'w5_dh_kim_o_tan_diem'], enemies: ['w5_m_mv_viem_ma_binh'], unlockMinRealm: 3 },

  // === NAM VIÊM: reg_nv_doc_chuong (4) ===
  { id: 'loc_nv_chuong_khi_dam', name: 'Ngũ Sắc Độc Đầm', type: 'dam_lay', regionId: 'reg_nv_doc_chuong', desc: 'Đầm lầy chướng khí ăn mòn giáp hộ thân nếu thiếu đan giải độc.', qi: 2.15, danger: 5, travel: 13, res: ['w5_lt_xich_huyet_dang', 'w5_yt_doc_nang_trung'], enemies: ['w5_m_dt_van_doc_thien_cong', 'w5_m_tv_doc_vu_man'], unlockMinRealm: 3 },
  { id: 'loc_nv_quy_hoa_linh', name: 'Quỷ Hỏa Lĩnh', type: 'rung_yeu_thu', regionId: 'reg_nv_doc_chuong', desc: 'Đồi xương khô bập bùng ngọn lửa U Minh Quỷ Hỏa lúc hoàng hôn.', qi: 2.3, danger: 5, travel: 14, res: ['w5_dh_u_minh_quy_hoa', 'w5_lt_xich_huyet_dang'], enemies: ['w5_m_mv_chuong_khi_ma'], bosses: ['w5_b_van_doc_giao_chu'], unlockMinRealm: 3 },
  { id: 'loc_nv_doc_gia_bao', name: 'Độc Cô Gia Trang', type: 'gia_toc', regionId: 'reg_nv_doc_chuong', desc: 'Thế gia dùng độc thần bí nằm sâu trong thung lũng chướng khí.', qi: 2.0, danger: 4, travel: 12, shop: true, res: ['w5_lm_duong_lieu_chi', 'w5_yt_doc_nang_trung'], enemies: [], npcs: ['w5_npc_18'], unlockMinRealm: 2 },
  { id: 'loc_nv_van_xa_coc', name: 'Vạn Xà Quật', type: 'hang_dong', regionId: 'reg_nv_doc_chuong', desc: 'Hang tối hàng vạn độc trùng và xà yêu tụ tập.', qi: 2.2, danger: 5, travel: 13, res: ['w5_yt_doc_nang_trung', 'w5_dh_u_minh_quy_hoa'], enemies: ['w5_m_dt_van_doc_thien_cong'], unlockMinRealm: 3 },

  // === NAM VIÊM: reg_nv_cam_hoa (4 — includes Forbidden Zone #3) ===
  { id: 'loc_nv_cuu_u_hoa_vuc', name: 'Cửu U Hỏa Vực', type: 'cam_dia', regionId: 'reg_nv_cam_hoa', desc: 'Cấm địa hỏa ma Nam Viêm! Kim Ô Tàn Diễm bùng cháy thiêu rụi cả hư không.', qi: 3.15, danger: 7, travel: 18, forbidden: true, unlockMinRealm: 4, res: ['w5_dh_kim_o_tan_diem', 'w5_dh_thai_so_than_hoa', 'w5_nl_luan_hoi_hoa'], enemies: ['w5_m_mv_cuu_u_hoa_ma', 'w5_m_di_thien_hoa_ky'], bosses: ['w5_b_cuu_u_ma_ton'] },
  { id: 'loc_nv_kim_o_to', name: 'Kim Ô Tàn Sào', type: 'thien_tai_bao', regionId: 'reg_nv_cam_hoa', desc: 'Tổ đá cổ trên cột dung nham nơi lưu lại tàn diễm thần điểu.', qi: 3.0, danger: 7, travel: 17, unlockMinRealm: 4, res: ['w5_dh_kim_o_tan_diem', 'w5_yt_phuong_vu_tan'], enemies: ['w5_m_di_thien_hoa_ky'] },
  { id: 'loc_nv_ma_hoang_dien', name: 'Ma Hoàng Tro Điện', type: 'di_tich', regionId: 'reg_nv_cam_hoa', desc: 'Phế điện phủ đầy tro đen, ẩn giấu tinh huyết ma tướng.', qi: 2.95, danger: 7, travel: 17, unlockMinRealm: 4, res: ['w5_yt_ma_huyet_tinh', 'w5_tl_hoa_van_thach'], enemies: ['w5_m_hn_ma_hoang_hon'] },
  { id: 'loc_nv_luan_hoi_huyet', name: 'Luân Hồi Hỏa Khanh', type: 'hang_dong', regionId: 'reg_nv_cam_hoa', desc: 'Hố sâu nung chảy thời gian, tương truyền mọc Luân Hồi Liên Tử.', qi: 3.1, danger: 7, travel: 18, unlockMinRealm: 5, res: ['w5_nl_luan_hoi_hoa', 'w5_dh_thai_so_than_hoa'], enemies: ['w5_m_mv_cuu_u_hoa_ma'] },

  // === TÂY KIM: reg_tk_kiem_khau (4) ===
  { id: 'loc_tk_van_kiem_khau', name: 'Vạn Kiếm Cổ Khâu', type: 'chien_truong_co', regionId: 'reg_tk_kiem_khau', desc: 'Đồi kiếm gãy nhuốm tinh quang, nơi kiếm tu khắp nơi tìm ngộ tính.', qi: 2.45, danger: 5, travel: 13, res: ['w5_lt_kim_phong_cuc', 'w5_kt_kiem_tinh_thach', 'w5_tl_kiem_bi_tan_van'], enemies: ['w5_m_hn_kiem_linh_tan', 'w5_m_th_kiem_khoi_loi'], bosses: ['w5_b_van_kiem_kiem_hon'], unlockMinRealm: 3 },
  { id: 'loc_tk_kiem_tong', name: 'Thiên Kiếm Thành', type: 'thanh_tri', regionId: 'reg_tk_kiem_khau', desc: 'Thành trì kiếm tu hùng mạnh với trận truyền tống trung tâm Tây Kim.', qi: 2.15, danger: 3, travel: 11, shop: true, tp: true, res: ['w5_kt_kiem_tinh_thach'], enemies: [], npcs: ['w5_npc_19'], unlockMinRealm: 3 },
  { id: 'loc_tk_phong_kim_coc', name: 'Phong Kim Cốc', type: 'linh_mach', regionId: 'reg_tk_kiem_khau', desc: 'Hẻm gió kim khí cắt da cắt thịt, giàu Tinh Thần Thái Bạch Kim.', qi: 2.5, danger: 5, travel: 14, res: ['w5_kl_tinh_than_kim', 'w5_lt_kim_phong_cuc'], enemies: ['w5_m_ph_kim_du_ung'], unlockMinRealm: 3 },
  { id: 'loc_tk_kiem_bi_di_tich', name: 'Kiếm Bi Thần Quật', type: 'di_tich', regionId: 'reg_tk_kiem_khau', desc: 'Hầm mộ cổ kiếm tiên để lại vô số tàn văn kiếm ý.', qi: 2.6, danger: 6, travel: 15, res: ['w5_tl_kiem_bi_tan_van', 'w5_nl_thien_thach_tuy'], enemies: ['w5_m_th_kiem_khoi_loi'], npcs: ['w5_npc_20'], unlockMinRealm: 3 },

  // === TÂY KIM: reg_tk_thiet_linh (4) ===
  { id: 'loc_tk_huyen_thiet_dinh', name: 'Huyền Thiết Phong', type: 'son_mach', regionId: 'reg_tk_thiet_linh', desc: 'Núi sắt khổng lồ vang tiếng rèn đúc suốt bốn mùa.', qi: 2.25, danger: 4, travel: 12, res: ['w5_kl_o_thiet_tinh', 'w5_kl_xich_kim_can', 'w5_lq_kim_cuong_hach'], enemies: ['w5_m_ht_kim_cuong_te', 'w5_m_th_kiem_khoi_loi'], bosses: ['w5_b_thiet_linh_de_cuong'], unlockMinRealm: 3 },
  { id: 'loc_tk_than_binh_phuong', name: 'Thần Binh Phường', type: 'phuong_thi', regionId: 'reg_tk_thiet_linh', desc: 'Phường thị vũ khí lớn nhất Tây Kim, đầy rẫy phôi pháp bảo địa giai.', qi: 2.0, danger: 3, travel: 11, shop: true, tp: true, res: ['w5_li_kim_cuong_tinh'], enemies: [], npcs: ['w5_npc_21'], unlockMinRealm: 3 },
  { id: 'loc_tk_kim_tuc_quat', name: 'Kim Túc Khoáng Quật', type: 'hang_dong', regionId: 'reg_tk_thiet_linh', desc: 'Hầm mỏ sâu đầy dị trùng ăn kim loại.', qi: 2.35, danger: 5, travel: 13, res: ['w5_li_kim_cuong_tinh', 'w5_kl_o_thiet_tinh'], enemies: ['w5_m_dt_kim_tuc_trung'], unlockMinRealm: 3 },
  { id: 'loc_tk_duong_kim_gia', name: 'Thiết Huyết Thế Gia', type: 'gia_toc', regionId: 'reg_tk_thiet_linh', desc: 'Thế gia chuyên đúc trọng kiếm và hộ giáp bất hoại.', qi: 2.1, danger: 3, travel: 12, shop: true, res: ['w5_lq_kim_cuong_hach'], enemies: [], npcs: ['w5_npc_22'], unlockMinRealm: 3 },

  // === TÂY KIM: reg_tk_huyet_chien (4) ===
  { id: 'loc_tk_huyet_chien_binh', name: 'Cổ Huyết Bình Nguyên', type: 'chien_truong_co', regionId: 'reg_tk_huyet_chien', desc: 'Cánh đồng máu khô đầy ma tướng lang thang và tinh huyết cổ.', qi: 2.7, danger: 6, travel: 15, res: ['w5_lt_xich_huyet_dang', 'w5_yt_ma_huyet_tinh', 'bt_ma_tuong_hon'], enemies: ['w5_m_mv_huyet_chien_ma', 'w5_m_hn_chien_hon_tuong'], bosses: ['w5_b_huyet_sat_ma_tuong'], unlockMinRealm: 4 },
  { id: 'loc_tk_loi_hon_vuc', name: 'Lôi Hồn Hạp', type: 'son_mach', regionId: 'reg_tk_huyet_chien', desc: 'Hẻm núi lôi điện va chạm ma khí sinh ra Huyền Lôi Mẫu Kim.', qi: 2.8, danger: 6, travel: 16, res: ['w5_kl_huyen_loi_kim', 'w5_li_loi_tinh'], enemies: ['w5_m_ht_huyet_vu_bao'], unlockMinRealm: 4 },
  { id: 'loc_tk_quai_hoa_tram', name: 'Vạn Cốt Dam', type: 'dam_lay', regionId: 'reg_tk_huyet_chien', desc: 'Bãi lầy đầy xương trắng và quỷ hỏa thiêu đốt linh hồn.', qi: 2.65, danger: 6, travel: 15, res: ['w5_dh_u_minh_quy_hoa', 'w5_yt_ma_huyet_tinh'], enemies: ['w5_m_mv_huyet_chien_ma'], unlockMinRealm: 4 },
  { id: 'loc_tk_ma_phong_linh', name: 'Trấn Ma Thành', type: 'thanh_tri', regionId: 'reg_tk_huyet_chien', desc: 'Pháo đài tiền tuyến canh giữ cổ chiến trường suốt ba ngàn năm.', qi: 2.2, danger: 4, travel: 13, shop: true, tp: true, res: ['w5_lt_xich_huyet_dang'], enemies: [], npcs: ['w5_npc_23'], unlockMinRealm: 3 },

  // === TÂY KIM: reg_tk_co_dien (4) ===
  { id: 'loc_tk_thien_co_tong', name: 'Thiên Cơ Phế Thành', type: 'di_tich', regionId: 'reg_tk_co_dien', desc: 'Cơ quan cổ thành khổng lồ với hàng trăm khôi lỗi canh gác.', qi: 2.75, danger: 6, travel: 15, res: ['w5_nl_hu_khong_thiet', 'w5_kl_tinh_than_kim', 'bt_hu_khong_thiet_tinh'], enemies: ['w5_m_th_thien_co_ve', 'w5_m_th_kim_loi_su'], bosses: ['w5_b_thien_co_lao_to'], unlockMinRealm: 4 },
  { id: 'loc_tk_co_xa_bi_canh', name: 'Cơ Quan Bí Cảnh', type: 'bi_canh', regionId: 'reg_tk_co_dien', desc: 'Mê cung cơ quan xoay chuyển theo trận pháp ngũ hành.', qi: 2.8, danger: 6, travel: 16, res: ['w5_kt_kiem_tinh_thach', 'w5_nl_hu_khong_thiet', 'bt_than_vuc_tinh'], enemies: ['w5_m_di_co_xa_tu'], unlockMinRealm: 4 },
  { id: 'loc_tk_linh_van_tran', name: 'Kim Văn Trấn', type: 'thon_tran', regionId: 'reg_tk_co_dien', desc: 'Nơi hậu duệ trận pháp sư Thiên Cơ ẩn cư và giao thương.', qi: 2.25, danger: 3, travel: 13, shop: true, res: ['w5_tl_kiem_bi_tan_van'], enemies: [], npcs: ['w5_npc_24'], unlockMinRealm: 3 },
  { id: 'loc_tk_tinh_quang_bao', name: 'Tinh Quang Bảo Khố', type: 'thien_tai_bao', regionId: 'reg_tk_co_dien', desc: 'Kho chứa linh thạch và kim loại cổ bị phong ấn bởi đạo văn.', qi: 2.85, danger: 6, travel: 16, res: ['w5_kl_tinh_than_kim', 'w5_nl_thien_thach_tuy', 'bt_tran_van_ban_nguyen'], enemies: ['w5_m_th_thien_co_ve'], unlockMinRealm: 4 },

  // === TÂY KIM: reg_tk_cam_vuc (4 — includes Forbidden Zone #4) ===
  { id: 'loc_tk_tram_tien_vuc', name: 'Trảm Tiên Cấm Vực', type: 'cam_dia', regionId: 'reg_tk_cam_vuc', desc: 'Cấm địa tuyệt sát Tây Kim! Kiếm khí vô chủ chém nát cả hư không.', qi: 3.4, danger: 8, travel: 20, forbidden: true, unlockMinRealm: 5, res: ['w5_kt_hon_don_nguyen_thach', 'w5_kl_tien_thiet_mau', 'w5_nl_van_dao_thach', 'bt_dai_thua_dao_qua'], enemies: ['w5_m_di_tram_tien_thu', 'w5_m_mv_huyet_de_ma'], bosses: ['w5_b_tram_tien_kiem_chu'] },
  { id: 'loc_tk_tien_kiem_khe', name: 'Tiên Kiếm Khe Nứt', type: 'chien_truong_co', regionId: 'reg_tk_cam_vuc', desc: 'Vết chém khổng lồ chia cắt hai ngọn núi từ thuở viễn cổ.', qi: 3.25, danger: 7, travel: 19, unlockMinRealm: 5, res: ['w5_kl_tien_thiet_mau', 'w5_nl_luan_hoi_hoa', 'bt_van_kiep_phu_core'], enemies: ['w5_m_hn_kiem_de_y'] },
  { id: 'loc_tk_hon_don_thach_dai', name: 'Hỗn Độn Kiếm Đài', type: 'thien_tai_bao', regionId: 'reg_tk_cam_vuc', desc: 'Bệ đá giữa tâm vực ngưng tụ Hỗn Độn Nguyên Thạch.', qi: 3.35, danger: 8, travel: 20, unlockMinRealm: 6, res: ['w5_kt_hon_don_nguyen_thach', 'w5_nl_van_dao_thach', 'bt_hon_don_hon_an'], enemies: ['w5_m_di_tram_tien_thu'] },
  { id: 'loc_tk_ma_de_co_mo', name: 'Huyết Đế Cổ Mộ', type: 'di_tich', regionId: 'reg_tk_cam_vuc', desc: 'Lăng mộ đại ma đầu bị tiên kiếm trấn áp suốt vạn năm.', qi: 3.3, danger: 8, travel: 20, unlockMinRealm: 5, res: ['w5_nl_luan_hoi_hoa', 'w5_yt_ma_huyet_tinh'], enemies: ['w5_m_mv_huyet_de_ma'] },

  // === THƯƠNG HẢI: reg_th_quan_dao (4) ===
  { id: 'loc_th_van_tinh_cang', name: 'Vạn Tinh Hải Cảng', type: 'thanh_tri', regionId: 'reg_th_quan_dao', desc: 'Thương cảng lớn nhất Thương Hải với truyền tống trận tứ phương.', qi: 2.55, danger: 4, travel: 14, shop: true, tp: true, res: ['w5_kt_hai_tinh_khoang', 'w5_lt_hai_van_truc'], enemies: [], npcs: ['w5_npc_25'], unlockMinRealm: 4 },
  { id: 'loc_th_hai_van_phuong', name: 'Hải Vân Phường Thị', type: 'phuong_thi', regionId: 'reg_th_quan_dao', desc: 'Chợ nổi giao dịch linh châu, hải đồ cổ và yêu đan thủy tộc.', qi: 2.45, danger: 4, travel: 14, shop: true, res: ['w5_tl_hai_do_co'], enemies: [], npcs: ['w5_npc_26'], unlockMinRealm: 4 },
  { id: 'loc_th_thanh_lan_dao', name: 'Thanh Lân Yêu Đảo', type: 'rung_yeu_thu', regionId: 'reg_th_quan_dao', desc: 'Hòn đảo đầy hải yêu và phi cầm săn mồi dọc bờ cát trắng.', qi: 2.7, danger: 5, travel: 15, res: ['w5_yt_giao_long_can', 'w5_lt_hai_van_truc'], enemies: ['w5_m_tt_thanh_lan_ca', 'w5_m_ph_hai_o_dieu'], bosses: ['w5_b_quan_dao_hai_vuong'], unlockMinRealm: 4 },
  { id: 'loc_th_doc_thuy_vinh', name: 'Thủy Mẫu Vịnh', type: 'bien_sau', regionId: 'reg_th_quan_dao', desc: 'Vịnh nước lặng xinh đẹp nhưng ẩn chứa đầy sứa độc biển lớn.', qi: 2.6, danger: 5, travel: 15, res: ['w5_kt_hai_tinh_khoang', 'w5_yt_doc_nang_trung'], enemies: ['w5_m_dt_hai_doc_thuy'], unlockMinRealm: 4 },

  // === THƯƠNG HẢI: reg_th_san_ho (4) ===
  { id: 'loc_th_luu_ly_cung', name: 'Lưu Ly San Hô Vực', type: 'bien_sau', regionId: 'reg_th_san_ho', desc: 'Cung điện san hô rực rỡ dưới đáy biển sâu, tràn đầy linh tủy.', qi: 2.85, danger: 6, travel: 16, res: ['w5_lq_huyen_hai_chau_qua', 'w5_ly_bich_hai_tuy', 'bt_dung_dao_ngoc'], enemies: ['w5_m_tt_san_ho_cua', 'w5_m_tv_hai_tao_quai'], bosses: ['w5_b_san_ho_long_nu'], unlockMinRealm: 4 },
  { id: 'loc_th_hai_tao_lam', name: 'Hải Tảo Cổ Lâm', type: 'linh_mach', regionId: 'reg_th_san_ho', desc: 'Rừng tảo biển cao hàng trăm trượng nuôi dưỡng thủy linh khí.', qi: 2.8, danger: 5, travel: 16, res: ['w5_li_hai_hon_tinh', 'w5_ly_bich_hai_tuy'], enemies: ['w5_m_tv_hai_tao_quai'], unlockMinRealm: 4 },
  { id: 'loc_th_huyen_quy_dao', name: 'Huyền Quy Thánh Đảo', type: 'thien_tai_bao', regionId: 'reg_th_san_ho', desc: 'Lưng rùa khổng lồ hóa thành đảo nhỏ mang theo Long Hồn Thạch.', qi: 2.95, danger: 6, travel: 17, res: ['w5_nl_long_hon_thach', 'w5_li_hai_hon_tinh'], enemies: ['w5_m_tt_huyen_quy'], npcs: ['w5_npc_27'], unlockMinRealm: 4 },
  { id: 'loc_th_giao_nhan_tran', name: 'Giao Nhân Hải Trấn', type: 'thon_tran', regionId: 'reg_th_san_ho', desc: 'Bộ lạc thủy tộc ôn hòa biết buôn bán châu báu biển sâu.', qi: 2.6, danger: 4, travel: 15, shop: true, res: ['w5_lq_huyen_hai_chau_qua'], enemies: [], npcs: ['w5_npc_28'], unlockMinRealm: 4 },

  // === THƯƠNG HẢI: reg_th_bao_phong (4) ===
  { id: 'loc_th_loi_bao_vuc', name: 'Lôi Bạo Trung Tâm', type: 'bien_sau', regionId: 'reg_th_bao_phong', desc: 'Mắt bão lôi điện gầm thét quanh năm, sản sinh Lôi Vân Quả.', qi: 3.1, danger: 7, travel: 18, res: ['w5_lq_loi_van_qua', 'w5_ly_tu_loi_thuy', 'w5_li_loi_tinh', 'bt_co_long_tinh_huyet'], enemies: ['w5_m_ph_loi_bang_dieu', 'w5_m_tt_loi_man_ngu'], bosses: ['w5_b_loi_bao_thuy_long'], unlockMinRealm: 5 },
  { id: 'loc_th_loi_kich_dao', name: 'Lôi Kích Mộc Đảo', type: 'thien_tai_bao', regionId: 'reg_th_bao_phong', desc: 'Hòn đảo duy nhất mọc đầy Lôi Kích Đào Mộc giữa bão tố.', qi: 3.05, danger: 6, travel: 17, res: ['w5_lm_loi_kich_moc', 'w5_kl_huyen_loi_kim'], enemies: ['w5_m_ht_cuong_phong_lang'], unlockMinRealm: 5 },
  { id: 'loc_th_cuong_phong_hiep', name: 'Cuồng Phong Hải Hạp', type: 'son_mach', regionId: 'reg_th_bao_phong', desc: 'Hai vách đá khổng lồ tạo thành hành lang bão xoáy dữ dội.', qi: 2.95, danger: 6, travel: 17, res: ['w5_kl_huyen_loi_kim', 'w5_yt_loi_dieu_vu'], enemies: ['w5_m_ht_cuong_phong_lang'], unlockMinRealm: 5 },
  { id: 'loc_th_tinh_loi_dai', name: 'Tử Lôi Luyện Thể Đài', type: 'linh_mach', regionId: 'reg_th_bao_phong', desc: 'Nền đá cổ hấp dẫn thiên lôi, nơi tu sĩ rèn luyện kim thân.', qi: 3.15, danger: 7, travel: 18, res: ['w5_li_loi_tinh', 'w5_lq_loi_van_qua', 'bt_van_kiep_phu_core'], enemies: ['w5_m_ph_loi_bang_dieu'], npcs: ['w5_npc_29'], unlockMinRealm: 5 },

  // === THƯƠNG HẢI: reg_th_vuc_sau (4) ===
  { id: 'loc_th_cuu_u_uyen', name: 'Cửu U Hải Uyên', type: 'bien_sau', regionId: 'reg_th_vuc_sau', desc: 'Rãnh biển sâu vạn trượng tăm tối, hang ổ cổ long biển sâu.', qi: 3.45, danger: 8, travel: 20, res: ['w5_lt_thai_hu_lan', 'w5_yt_co_long_lan', 'w5_ly_nhat_nguyen_trong_thuy', 'bt_cuu_u_huyen_thuy'], enemies: ['w5_m_tt_tham_hai_ma_ngu', 'w5_m_di_co_hai_con'], bosses: ['w5_b_tham_hai_co_long'], unlockMinRealm: 5 },
  { id: 'loc_th_hai_ma_di_tich', name: 'Thâm Hải Long Mộ', type: 'di_tich', regionId: 'reg_th_vuc_sau', desc: 'Lăng mộ thủy tộc thượng cổ ngập trong Nhất Nguyên Trọng Thủy.', qi: 3.5, danger: 8, travel: 21, res: ['w5_nl_long_hon_thach', 'w5_ly_nhat_nguyen_trong_thuy'], enemies: ['w5_m_mv_vuc_sau_thuy_ma'], unlockMinRealm: 6 },
  { id: 'loc_th_thai_hu_khe', name: 'Thái Hư Hải Khe', type: 'hang_dong', regionId: 'reg_th_vuc_sau', desc: 'Khe nứt không gian dưới đáy đại dương tỏa hào quang hư vô.', qi: 3.55, danger: 8, travel: 21, res: ['w5_lt_thai_hu_lan', 'w5_kt_hon_don_nguyen_thach', 'bt_thai_hu_linh_diep'], enemies: ['w5_m_di_co_hai_con'], unlockMinRealm: 6 },
  { id: 'loc_th_u_minh_hai_thap', name: 'Trấn Uyên Hải Tháp', type: 'bi_canh', regionId: 'reg_th_vuc_sau', desc: 'Ngọn tháp phong ấn vạn năm giữa hắc ám đại dương.', qi: 3.4, danger: 8, travel: 20, res: ['w5_yt_co_long_lan', 'w5_dh_thai_so_than_hoa', 'bt_linh_van_tam'], enemies: ['w5_m_mv_vuc_sau_thuy_ma'], unlockMinRealm: 6 },

  // === THƯƠNG HẢI: reg_th_cam_hai (4 — includes Forbidden Zone #5) ===
  { id: 'loc_th_bong_lai_dao', name: 'Bồng Lai Tiên Vực', type: 'cam_dia', regionId: 'reg_th_cam_hai', desc: 'Cấm địa tối cao Thương Hải! Cửa ngõ truyền thuyết dẫn tới Tiên Giới.', qi: 3.9, danger: 9, travel: 24, forbidden: true, unlockMinRealm: 6, res: ['w5_lq_cuu_chuyen_dao', 'w5_ly_cam_lo_tien_thuy', 'w5_nl_tien_van_ngoc', 'bt_tien_nguyen_chau'], enemies: ['w5_m_di_thien_hai_long', 'w5_m_hn_tien_linh_anh'], bosses: ['w5_b_thuong_hai_de_ton', 'w5_b_thien_dao_hoa_than'] },
  { id: 'loc_th_cam_lo_vien', name: 'Cam Lộ Tiên Viên', type: 'thien_tai_bao', regionId: 'reg_th_cam_hai', desc: 'Vườn thuốc tiên nhân cổ xưa giữa sương mù vàng óng.', qi: 3.8, danger: 8, travel: 23, unlockMinRealm: 6, res: ['w5_lq_cuu_chuyen_dao', 'w5_lm_the_gioi_thu_diep', 'w5_ly_cam_lo_tien_thuy', 'bt_bat_diet_than_thao'], enemies: ['w5_m_tv_tien_lien_ve'] },
  { id: 'loc_th_tien_kinh_cac', name: 'Tiên Kinh Tàn Các', type: 'di_tich', regionId: 'reg_th_cam_hai', desc: 'Tàng kinh các bay lơ lửng giữa mây tiên hải.', qi: 3.85, danger: 9, travel: 24, unlockMinRealm: 7, res: ['w5_tl_tien_kinh_tan_quyen', 'w5_nl_tien_van_ngoc', 'bt_thai_so_chi_tinh'], enemies: ['w5_m_hn_tien_linh_anh'], npcs: ['w5_npc_30'] },
  { id: 'loc_th_phi_thang_dai', name: 'Phi Thăng Cổ Đài', type: 'linh_mach', regionId: 'reg_th_cam_hai', desc: 'Bệ đá đón cửu trọng thiên kiếp cho bậc Độ Kiếp đại năng.', qi: 4.0, danger: 9, travel: 25, unlockMinRealm: 7, res: ['w5_li_tien_gioi_linh_tinh', 'w5_nl_van_dao_thach', 'bt_thien_kiep_loi_tinh', 'bt_dao_to_ban_nguyen'], enemies: ['w5_m_di_thien_hai_long'], npcs: ['w5_npc_31', 'w5_npc_32'] },
];

const REGION_TO_CONT: Record<string, string> = Object.fromEntries(
  TRIMMED_REGIONS.map((r) => [r.id, r.continentId])
);

const BASE_EXPANSION_LOCATIONS: LocationDef[] = NEW_LOC_SEEDS.map((s, idx) => {
  const bc = REGION_COORDS[s.regionId] ?? { bx: 50, by: 50 };
  const ox = ((idx % 4) - 1.5) * 3.2;
  const oy = (Math.floor(idx % 4 / 2) - 0.5) * 3.8;
  const urbanOverride = EXISTING_LOCATION_URBAN_OVERRIDES[s.id] ?? {};
  return {
    id: s.id,
    name: s.name,
    type: s.type,
    description: s.desc,
    x: Math.max(4, Math.min(96, Math.round((bc.bx + ox) * 10) / 10)),
    y: Math.max(6, Math.min(94, Math.round((bc.by + oy) * 10) / 10)),
    qiDensity: s.qi,
    dangerLevel: s.danger,
    travelDaysBase: s.travel,
    hasShop: Boolean(s.shop),
    hasTeleportArray: Boolean(s.tp),
    isForbiddenZone: Boolean(s.forbidden),
    gatherPool: s.res.map((itemId, rIdx) => ({
      itemId,
      weight: Math.max(10, 35 - rIdx * 6),
      minQty: 1,
      maxQty: rIdx === 0 ? 3 : 2,
    })),
    enemyIds: s.enemies,
    bossIds: s.bosses,
    npcIds: s.npcs,
    specialEventIds: s.events,
    accentColor: s.accent ?? REGION_COLOR[s.regionId] ?? '#d4a853',
    continentId: REGION_TO_CONT[s.regionId],
    regionId: s.regionId,
    recommendedRealm: Math.max(0, s.danger - 1),
    unlockMinRealm: s.unlockMinRealm,
    resourceRegenDays: 4 + s.danger * 2,
    ...urbanOverride,
  };
});

export const WORLD_EXPANSION_LOCATIONS: LocationDef[] = [
  ...BASE_EXPANSION_LOCATIONS,
  ...STAGE11_2_NEW_LOCATIONS,
];

// Wire locationIds onto each region + build connected graph across all legacy + expansion + Stage 11.2 sites
export const LEGACY_LOCATION_META: Record<
  string,
  Partial<LocationDef> & { continentId: string; regionId: string; recommendedRealm: number }
> = {
  pham_nhan_thanh: {
    continentId: 'chau_dong_lam',
    regionId: 'reg_dl_binh_nguyen',
    recommendedRealm: 0,
    unlockMinRealm: 0,
    hasTeleportArray: true,
    ...(EXISTING_LOCATION_URBAN_OVERRIDES.pham_nhan_thanh ?? {}),
  },
  phuong_thi: {
    continentId: 'chau_dong_lam',
    regionId: 'reg_dl_binh_nguyen',
    recommendedRealm: 0,
    unlockMinRealm: 0,
    hasTeleportArray: true,
    ...(EXISTING_LOCATION_URBAN_OVERRIDES.phuong_thi ?? {}),
  },
  lam_gia_trang: { continentId: 'chau_dong_lam', regionId: 'reg_dl_binh_nguyen', recommendedRealm: 0, unlockMinRealm: 0 },
  dong_phu: { continentId: 'chau_dong_lam', regionId: 'reg_dl_binh_nguyen', recommendedRealm: 0, unlockMinRealm: 0 },
  thanh_van_tong: { continentId: 'chau_dong_lam', regionId: 'reg_dl_thanh_van', recommendedRealm: 1, unlockMinRealm: 0, hasTeleportArray: true },
  u_minh_lam: { continentId: 'chau_dong_lam', regionId: 'reg_dl_u_minh', recommendedRealm: 1, unlockMinRealm: 0 },
  bi_canh: { continentId: 'chau_dong_lam', regionId: 'reg_dl_co_phai', recommendedRealm: 2, unlockMinRealm: 1 },
  di_tich: { continentId: 'chau_dong_lam', regionId: 'reg_dl_co_phai', recommendedRealm: 2, unlockMinRealm: 2 },
  cam_dia: { continentId: 'chau_dong_lam', regionId: 'reg_dl_co_phai', recommendedRealm: 4, unlockMinRealm: 4, isForbiddenZone: true },
};

// Populate region locationIds cleanly
for (const reg of TRIMMED_REGIONS) {
  const legacyInReg = Object.entries(LEGACY_LOCATION_META)
    .filter(([, meta]) => meta.regionId === reg.id)
    .map(([id]) => id);
  const newInReg = WORLD_EXPANSION_LOCATIONS.filter((l) => l.regionId === reg.id).map((l) => l.id);
  reg.locationIds = [...legacyInReg, ...newInReg];
}

// Compute connectedLocationIds: explicit symmetric road topology inside each region
// (hub-and-branch roads instead of blind all-to-all cliques) + gateway bridges.
export function buildWorldConnectivityMap(): Record<string, string[]> {
  const graph: Record<string, Set<string>> = {};
  const link = (a: string, b: string) => {
    if (a === b) return;
    if (!graph[a]) graph[a] = new Set();
    if (!graph[b]) graph[b] = new Set();
    graph[a].add(b);
    graph[b].add(a);
  };

  // Explicit organic topology for Đông Lâm regions so starter paths feel real
  // and no location mysteriously connects straight across a region or skips border towns.
  const dlEdges: [string, string][] = [
    // Thanh Bình Nguyên (starter plain)
    ['pham_nhan_thanh', 'phuong_thi'],
    ['pham_nhan_thanh', 'dong_phu'],
    ['pham_nhan_thanh', 'loc_dl_binh_an_thon'],
    ['phuong_thi', 'lam_gia_trang'],
    ['loc_dl_binh_an_thon', 'loc_dl_bach_thao_vien'],
    ['loc_dl_binh_an_thon', 'loc_dl_ngoc_mach_ha'],
    ['loc_dl_bach_thao_vien', 'loc_dl_ngoc_mach_ha'],
    ['loc_dl_ngoc_mach_ha', 'loc_dl_phong_lam_thanh'],
    ['pham_nhan_thanh', 'loc_dl_phong_lam_thanh'],

    // Thanh Vân Sơn Mạch
    ['phuong_thi', 'loc_dl_thanh_van_phuong'],
    ['loc_dl_thanh_van_phuong', 'thanh_van_tong'],
    ['thanh_van_tong', 'loc_dl_van_tuyen_phong'],
    ['thanh_van_tong', 'loc_dl_bach_diep_coc'],
    ['loc_dl_van_tuyen_phong', 'loc_dl_diep_tieu_dong'],
    ['loc_dl_bach_diep_coc', 'loc_dl_diep_tieu_dong'],

    // U Minh Yêu Lâm (entered via border hunter town Thú Lạp Trấn!)
    ['loc_dl_phong_lam_thanh', 'loc_dl_trung_linh_tran'],
    ['loc_dl_trung_linh_tran', 'u_minh_lam'],
    ['loc_dl_trung_linh_tran', 'loc_dl_moc_linh_huyet'],
    ['loc_dl_moc_linh_huyet', 'u_minh_lam'],
    ['u_minh_lam', 'loc_dl_am_vu_dam'],
    ['loc_dl_am_vu_dam', 'loc_dl_huyet_lang_coc'],
    ['u_minh_lam', 'loc_dl_huyet_lang_coc'],

    // Linh Thạch Cốc
    ['lam_gia_trang', 'loc_dl_thach_gia_trang'],
    ['pham_nhan_thanh', 'loc_dl_thach_gia_trang'],
    ['loc_dl_thach_gia_trang', 'loc_dl_o_thiet_mo'],
    ['loc_dl_o_thiet_mo', 'loc_dl_huyen_thach_son'],
    ['loc_dl_huyen_thach_son', 'loc_dl_linh_khoang_vuc'],

    // Cổ Phái Di Khư (east border hub Huyền Môn Trấn connects outward)
    ['loc_dl_thanh_van_phuong', 'loc_dl_tieu_huyen_thanh'],
    ['loc_dl_moc_linh_huyet', 'loc_dl_thanh_duoc_coc'],
    ['loc_dl_tieu_huyen_thanh', 'loc_dl_co_tong_dai'],
    ['loc_dl_tieu_huyen_thanh', 'bi_canh'],
    ['loc_dl_co_tong_dai', 'loc_dl_thanh_duoc_coc'],
    ['loc_dl_co_tong_dai', 'di_tich'],
    ['loc_dl_co_tong_dai', 'loc_dl_co_tran_truong'],
    ['di_tich', 'loc_dl_co_tran_truong'],
    ['loc_dl_co_tran_truong', 'cam_dia'],
    ['di_tich', 'cam_dia'],
  ];
  for (const [a, b] of dlEdges) {
    link(a, b);
  }

  // Outer-continent regions: hub-and-chain road topology (NO all-to-all cliques)
  const dlRegionIds = new Set([
    'reg_dl_binh_nguyen',
    'reg_dl_thanh_van',
    'reg_dl_u_minh',
    'reg_dl_thach_coc',
    'reg_dl_co_phai',
  ]);
  for (const reg of TRIMMED_REGIONS) {
    if (dlRegionIds.has(reg.id)) continue;
    const ids = reg.locationIds.filter((id) => !id.startsWith('loc_') || BASE_EXPANSION_LOCATIONS.some((b) => b.id === id));
    if (ids.length === 0) continue;
    // Choose the hub node (teleport array or shop or first location)
    const locLookup = new Map(WORLD_EXPANSION_LOCATIONS.map((l) => [l.id, l]));
    const hubId =
      ids.find((id) => locLookup.get(id)?.hasTeleportArray) ??
      ids.find((id) => locLookup.get(id)?.hasShop) ??
      ids[0];
    const others = ids
      .filter((id) => id !== hubId)
      .sort((a, b) => (locLookup.get(a)?.unlockMinRealm ?? 0) - (locLookup.get(b)?.unlockMinRealm ?? 0));
    // Connect hub to first two nodes and chain the rest sequentially in ascending realm order
    if (others.length > 0) link(hubId, others[0]);
    if (others.length > 1) link(hubId, others[1]);
    for (let i = 0; i < others.length - 1; i += 1) {
      link(others[i], others[i + 1]);
    }
  }

  // Inter-continent & intra-continent region bridges (border towns & teleport hubs)
  const bridges: [string, string][] = [
    // Đông Lâm <-> Bắc Huyền
    ['loc_dl_tieu_huyen_thanh', 'loc_bh_tuyet_ngan_thanh'],
    // Bắc Huyền internal
    ['loc_bh_tuyet_ngan_thanh', 'loc_bh_huyen_bang_tong'],
    ['loc_bh_tuyet_ngan_thanh', 'loc_bh_bang_gia_thon'],
    ['loc_bh_huyen_bang_tong', 'loc_bh_co_tuyet_phuong'],
    ['loc_bh_co_tuyet_phuong', 'loc_bh_vinh_dong_uyen'],
    // Đông Lâm <-> Nam Viêm
    ['loc_dl_phong_lam_thanh', 'loc_nv_oc_dao_thanh'],
    ['loc_dl_trung_linh_tran', 'loc_nv_hoang_sa_phuong'],
    // Nam Viêm internal
    ['loc_nv_oc_dao_thanh', 'loc_nv_xich_viem_tong'],
    ['loc_nv_hoang_sa_phuong', 'loc_nv_doc_gia_bao'],
    ['loc_nv_xich_viem_tong', 'loc_nv_dung_nham_ha'],
    ['loc_nv_dung_nham_ha', 'loc_nv_cuu_u_hoa_vuc'],
    // Đông Lâm <-> Tây Kim
    ['loc_dl_thach_gia_trang', 'loc_tk_than_binh_phuong'],
    ['loc_dl_phong_lam_thanh', 'loc_tk_kiem_tong'],
    // Tây Kim internal
    ['loc_tk_kiem_tong', 'loc_tk_than_binh_phuong'],
    ['loc_tk_kiem_tong', 'loc_tk_ma_phong_linh'],
    ['loc_tk_than_binh_phuong', 'loc_tk_linh_van_tran'],
    ['loc_tk_ma_phong_linh', 'loc_tk_tram_tien_vuc'],
    ['loc_tk_ma_phong_linh', 'loc_tk_tien_kiem_khe'],
    // Đông Lâm / Nam Viêm / Bắc Huyền <-> Thương Hải
    ['loc_dl_tieu_huyen_thanh', 'loc_th_van_tinh_cang'],
    ['loc_nv_oc_dao_thanh', 'loc_th_van_tinh_cang'],
    ['loc_bh_tuyet_ngan_thanh', 'loc_th_van_tinh_cang'],
    // Thương Hải internal
    ['loc_th_van_tinh_cang', 'loc_th_giao_nhan_tran'],
    ['loc_th_van_tinh_cang', 'loc_th_loi_bao_vuc'],
    ['loc_th_giao_nhan_tran', 'loc_th_cuu_u_uyen'],
    ['loc_th_loi_bao_vuc', 'loc_th_bong_lai_dao'],
    ['loc_th_cuu_u_uyen', 'loc_th_bong_lai_dao'],
    ['loc_th_cuu_u_uyen', 'loc_th_cam_lo_vien'],
  ];
  for (const [a, b] of bridges) {
    link(a, b);
  }
  for (const [a, b] of STAGE11_2_NEW_EDGES) {
    link(a, b);
  }

  return Object.fromEntries(
    Object.entries(graph).map(([id, set]) => [id, Array.from(set)])
  );
}

export interface GraphAuditResult {
  valid: boolean;
  nodeCount: number;
  edgeCount: number;
  selfLoops: string[];
  danglingRefs: Array<{ from: string; to: string }>;
  asymmetricEdges: Array<{ from: string; to: string }>;
  unreachableFromOrigin: string[];
}

export function validateWorldGraph(
  locations: LocationDef[],
  originId = 'pham_nhan_thanh'
): GraphAuditResult {
  const byId = new Map(locations.map((l) => [l.id, l]));
  const selfLoops: string[] = [];
  const danglingRefs: Array<{ from: string; to: string }> = [];
  const asymmetricEdges: Array<{ from: string; to: string }> = [];
  let edgeCount = 0;

  for (const loc of locations) {
    for (const targetId of loc.connectedLocationIds ?? []) {
      edgeCount += 1;
      if (targetId === loc.id) selfLoops.push(loc.id);
      const target = byId.get(targetId);
      if (!target) {
        danglingRefs.push({ from: loc.id, to: targetId });
        continue;
      }
      if (!(target.connectedLocationIds ?? []).includes(loc.id)) {
        asymmetricEdges.push({ from: loc.id, to: targetId });
      }
    }
  }

  const visited = new Set<string>();
  if (byId.has(originId)) {
    const queue = [originId];
    visited.add(originId);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const curLoc = byId.get(cur);
      for (const nextId of curLoc?.connectedLocationIds ?? []) {
        if (!visited.has(nextId) && byId.has(nextId)) {
          visited.add(nextId);
          queue.push(nextId);
        }
      }
    }
  }
  const unreachableFromOrigin = locations
    .map((l) => l.id)
    .filter((id) => !visited.has(id));

  return {
    valid:
      selfLoops.length === 0 &&
      danglingRefs.length === 0 &&
      asymmetricEdges.length === 0 &&
      unreachableFromOrigin.length === 0,
    nodeCount: locations.length,
    edgeCount: Math.round(edgeCount / 2),
    selfLoops,
    danglingRefs,
    asymmetricEdges,
    unreachableFromOrigin,
  };
}

const MAJOR_CITY_ID_SET = new Set<string>(STAGE11_2_MAJOR_CITY_IDS);
const REAL_URBAN_TYPES = new Set<LocationDef['type']>(['thanh_tri', 'thon_tran', 'phuong_thi', 'pham_nhan']);

/**
 * Canonical location normalization so urbanTier, inter-continent teleport,
 * safe-city monster rules, realm recommendations, and faction control stay 100% consistent.
 */
export function normalizeLocationDef(loc: LocationDef): LocationDef {
  const isUrban = Boolean(loc.urbanTier) && REAL_URBAN_TYPES.has(loc.type);
  const isMajor = MAJOR_CITY_ID_SET.has(loc.id);
  const region = loc.regionId ? WORLD_REGION_MAP[loc.regionId] : undefined;
  const minAccess = Math.max(0, loc.unlockMinRealm ?? 0);
  const recMin = Math.max(minAccess, loc.recommendedRealm ?? region?.minRealm ?? minAccess);
  const recMax = Math.max(recMin, region?.maxRealm ?? Math.min(9, recMin + 1));
  const dangerRealm = loc.dangerLevel <= 2 ? 0 : Math.min(9, loc.dangerLevel - 1);
  const controllingFactionId =
    loc.controllingFactionId ??
    loc.canJoinSect ??
    loc.influencingFactionIds?.[0];

  return {
    ...loc,
    urbanTier: isUrban ? loc.urbanTier : undefined,
    isMajorCity: isMajor ? true : undefined,
    hasInterContinentTeleport: isMajor,
    enemyIds: isUrban ? [] : [...(loc.enemyIds ?? [])],
    bossIds: isUrban ? undefined : loc.bossIds,
    recommendedMinRealm: recMin,
    recommendedMaxRealm: recMax,
    dangerRealm,
    controllingFactionId,
  };
}

export const WORLD_CONNECTIVITY_MAP = buildWorldConnectivityMap();
export const WORLD_CONTINENT_MAP = Object.fromEntries(WORLD_CONTINENTS.map((c) => [c.id, c]));
export const WORLD_REGION_MAP = Object.fromEntries(TRIMMED_REGIONS.map((r) => [r.id, r]));
export { TRIMMED_REGIONS as WORLD_REGIONS_CLEAN };
