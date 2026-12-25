// ============================================================================
// STAGE 11.2 – WORLD SYNC DATA: 36 EXTRA INNS (50/50 CITIES) & STATIC ROSTER
// Keeps autonomous daily NPC simulation fast (does NOT bloat INITIAL_NPCS)
// while guaranteeing every city has an Inn + functional NPCs and every sect
// has its leader/elder roster accessible in the UI.
// ============================================================================

import type { InnDef } from '../../types/game';

const BASIC_SHOP_LIMITED = ['hoi_xuan_dan', 'tu_khi_dan', 'linh_cuc_thao', 'thanh_tam_thao', 'bt_tuc_mach_thao'];
const BASIC_SHOP_FULL = [
  'hoi_xuan_dan',
  'tu_khi_dan',
  'linh_cuc_thao',
  'thanh_tam_thao',
  'tinh_thiet',
  'bt_tuc_mach_thao',
  'bt_ngu_hanh_lo',
];

interface ExtraInnSeed {
  locId: string;
  innId: string;
  name: string;
  tier: 'full' | 'limited';
  cost: number;
  hp: number;
  mp: number;
  desc: string;
  keeperName: string;
  keeperRole: string;
  greeting: string;
  rumor: string;
}

const EXTRA_INN_SEEDS: ExtraInnSeed[] = [
  // Đông Lâm (4 missing)
  {
    locId: 'loc_dl_tieu_huyen_thanh', innId: 'inn_dl_tieu_huyen_thanh', name: 'Huyền Môn Dịch Quán', tier: 'full', cost: 11, hp: 0.44, mp: 0.48,
    desc: 'Dịch quán đông bắc Đông Lâm đón khách đi Cổ Phái Di Khư và Bắc Huyền.',
    keeperName: 'Mạc Chưởng Quỹ', keeperRole: 'Chủ dịch quán', greeting: 'Đạo hữu dừng chân uống chén linh trà trước khi lên đường phương bắc.', rumor: 'Gần đây Cổ Tông Phế Điện thường phát ra linh quang lúc nửa đêm.',
  },
  {
    locId: 'loc_dl_thanh_moc_de_thanh', innId: 'inn_dl_thanh_moc_de_thanh', name: 'Thanh Mộc Đế Lâu', tier: 'full', cost: 16, hp: 0.5, mp: 0.54,
    desc: 'Đại tửu lâu ngay cạnh đại trận truyền tống liên châu Thanh Mộc Đế Thành.',
    keeperName: 'Lâm Thanh Dao', keeperRole: 'Đại chưởng quỹ', greeting: 'Mọi tin tức từ đại trận liên châu đều ghé qua Đế Lâu này.', rumor: 'Các tuyến truyền tống sang Thương Hải có đoạn cần tu bổ.',
  },
  {
    locId: 'loc_dl_van_thuong_thanh', innId: 'inn_dl_van_thuong_thanh', name: 'Vạn Thương Khách Sạn', tier: 'full', cost: 12, hp: 0.45, mp: 0.48,
    desc: 'Khách sạn thương đội lớn nhất Đông Lâm, tấp nập thương nhân ngũ châu.',
    keeperName: 'Phú Tài Lão', keeperRole: 'Quản sự thương đội', greeting: 'Có linh thạch là có tin tức, có kiên nhẫn là có cơ duyên!', rumor: 'Dược liệu Đông Lâm đang được thương hội Nam Viêm thu mua mạnh.',
  },
  {
    locId: 'loc_dl_ngoc_khe_thanh', innId: 'inn_dl_ngoc_khe_thanh', name: 'Ngọc Khê Thanh Quán', tier: 'full', cost: 11, hp: 0.44, mp: 0.48,
    desc: 'Quán nghỉ thanh nhã bên suối ngọc, nơi tụ tập luyện khí sư và thợ mỏ.',
    keeperName: 'Bạch Thạch Công', keeperRole: 'Chủ quán', greeting: 'Nước suối ngọc pha trà hồi phục thần thức rất tốt.', rumor: 'Linh Thạch Cốc mới lộ thêm mạch quặng sâu phía tây.',
  },

  // Bắc Huyền (8 missing)
  {
    locId: 'loc_bh_bac_huyen_than_thanh', innId: 'inn_bh_bac_huyen_than_thanh', name: 'Bắc Thần Băng Cung Quán', tier: 'full', cost: 22, hp: 0.5, mp: 0.55,
    desc: 'Khách cung nguy nga bên cạnh đại trận liên châu Bắc Huyền Thần Thành.',
    keeperName: 'Tuyết Quân', keeperRole: 'Cung chủ khách quán', greeting: 'Bước qua phong tuyết vạn dặm, mời đạo hữu vào sưởi ấm thần hồn.', rumor: 'Tuyến truyền tống sang Thương Hải Đế Cảng vẫn bị Trận Ấn phong tỏa.',
  },
  {
    locId: 'loc_bh_han_ngoc_thanh', innId: 'inn_bh_han_ngoc_thanh', name: 'Hàn Ngọc Lữ Quán', tier: 'full', cost: 17, hp: 0.46, mp: 0.5,
    desc: 'Lữ quán chạm khắc từ hàn ngọc xanh biếc, giữ linh khí ôn hòa.',
    keeperName: 'Lãnh Ngọc Nhi', keeperRole: 'Chưởng quỹ', greeting: 'Rượu băng tuyết một chén giúp tĩnh tâm ngưng thần.', rumor: 'Vĩnh Đống Cấm Uyên có dị tượng khí hàn dâng cao.',
  },
  {
    locId: 'loc_bh_tuyet_phong_thanh', innId: 'inn_bh_tuyet_phong_thanh', name: 'Tuyết Phong Dịch Lâu', tier: 'full', cost: 16, hp: 0.46, mp: 0.5,
    desc: 'Điểm nghỉ chân của kiếm tu và đệ tử tông môn miền bắc tuyết sơn.',
    keeperName: 'Phong Hàn Lão', keeperRole: 'Chủ quán', greeting: 'Trên núi bão tuyết lớn, nghỉ một đêm dưỡng sức rồi hãy đi tiếp.', rumor: 'Đệ tử Huyền Băng Tông thường tụ tập luận đạo tại đây.',
  },
  {
    locId: 'loc_bh_tinh_ha_thanh', innId: 'inn_bh_tinh_ha_thanh', name: 'Tinh Hà Vọng Lâu', tier: 'full', cost: 18, hp: 0.47, mp: 0.52,
    desc: 'Lầu cao ngắm ánh sao giữa tuyết nguyên, nổi tiếng với trận sư ghé thăm.',
    keeperName: 'Tinh Trận Tử', keeperRole: 'Chủ lầu', greeting: 'Ngắm tinh quang trên tuyết, ngộ tính tự nhiên thông suốt.', rumor: 'Cổ thành băng phong vừa xuất hiện mảnh bia lạ.',
  },
  {
    locId: 'loc_bh_bang_khe_tran', innId: 'inn_bh_bang_khe_tran', name: 'Băng Khê Tiểu Điếm', tier: 'limited', cost: 12, hp: 0.38, mp: 0.42,
    desc: 'Quán gỗ ấm áp bên khe suối băng nóng.',
    keeperName: 'A Băng', keeperRole: 'Chủ quán', greeting: 'Mùa đông lạnh buốt, vào uống bát canh linh tuyền nhé!', rumor: 'Dưới hồ băng thỉnh thoảng thấy bóng giao long lướt qua.',
  },
  {
    locId: 'loc_bh_bach_tuyet_tran', innId: 'inn_bh_bach_tuyet_tran', name: 'Bạch Tuyết Trạm', tier: 'limited', cost: 12, hp: 0.38, mp: 0.42,
    desc: 'Dịch trạm nhỏ dành cho thợ săn yêu thú tuyết nguyên.',
    keeperName: 'Hàn Liệp', keeperRole: 'Thợ săn lão luyện', greeting: 'Tuyết Hùng hung hãn lắm, nhớ kiểm tra hộ giáp trước khi rời trấn.', rumor: 'Đêm trăng sáng có tuyết sâm nở hoa ở sườn bắc.',
  },
  {
    locId: 'loc_bh_suong_lam_tran', innId: 'inn_bh_suong_lam_tran', name: 'Sương Lâm Quán', tier: 'limited', cost: 13, hp: 0.39, mp: 0.43,
    desc: 'Quán trọ sưởi bằng hỏa thạch ở rìa rừng thông băng.',
    keeperName: 'Lâm Sương', keeperRole: 'Chủ quán', greeting: 'Ngủ sớm giữ linh lực, gió đêm ở đây lạnh thấu xương đấy.', rumor: 'Hàn Phong Cốc gần đây xuất hiện nhiều dị trùng lạ.',
  },
  {
    locId: 'loc_bh_vinh_bang_phuong', innId: 'inn_bh_vinh_bang_phuong', name: 'Vĩnh Băng Trà Quán', tier: 'limited', cost: 14, hp: 0.4, mp: 0.44,
    desc: 'Phường nhỏ cận kề Vĩnh Đống Uyên, nơi trao đổi bảo vật chống hàn.',
    keeperName: 'Trầm Băng', keeperRole: 'Người giữ kho', greeting: 'Không đủ đan giữ ấm thì chớ dại bước sâu vào cấm uyên.', rumor: 'Nhiều cao thủ Nguyên Anh vừa kéo về đây dò tìm dị hỏa.',
  },

  // Nam Viêm (8 missing)
  {
    locId: 'loc_nv_xich_viem_do_thanh', innId: 'inn_nv_xich_viem_do_thanh', name: 'Xích Viêm Hoàng Lâu', tier: 'full', cost: 22, hp: 0.5, mp: 0.55,
    desc: 'Đệ nhất khách lâu Nam Viêm đặt ngay gần đại trận liên châu Xích Viêm Đô Thành.',
    keeperName: 'Viêm Chưởng Quỹ', keeperRole: 'Chủ lâu', greeting: 'Đạo hữu từ xa đến, nơi đây đan dược hỏa hệ đủ cả!', rumor: 'Dược sư khắp nơi đang tranh đoạt dị hỏa trong Phần Thiên Sơn.',
  },
  {
    locId: 'loc_nv_dan_hoa_thanh', innId: 'inn_nv_dan_hoa_thanh', name: 'Đan Hỏa Khách Điếm', tier: 'full', cost: 17, hp: 0.46, mp: 0.5,
    desc: 'Khách điếm gần khu lò luyện đan công cộng, thoang thoảng mùi linh dược.',
    keeperName: 'Dược Viêm Tử', keeperRole: 'Đan đồng nghỉ hưu', greeting: 'Dừng chân dưỡng thần trước khi khai lò luyện đan nào.', rumor: 'Đan sư Xích Viêm đang tìm trợ thủ thu thập Viêm Long Thảo.',
  },
  {
    locId: 'loc_nv_dung_tinh_thanh', innId: 'inn_nv_dung_tinh_thanh', name: 'Dung Tinh Lâu', tier: 'full', cost: 18, hp: 0.47, mp: 0.52,
    desc: 'Lữ quán đúc từ đá hắc diệu chịu nhiệt cao bên rìa sông dung nham.',
    keeperName: 'Xích Tinh', keeperRole: 'Chủ quán', greeting: 'Phòng nghỉ có trận pháp cách nhiệt, giúp ngủ yên giữa biển lửa.', rumor: 'Dưới Viêm Đế Cổ Điện nghe nói có cổ trận vừa tái khởi.',
  },
  {
    locId: 'loc_nv_doc_trach_thanh', innId: 'inn_nv_doc_trach_thanh', name: 'Bách Thảo Giải Độc Quán', tier: 'full', cost: 17, hp: 0.46, mp: 0.5,
    desc: 'Nơi nghỉ chân có hương thảo giải độc đốt suốt ngày đêm ở Vạn Dược Độc Thành.',
    keeperName: 'Độc Cơ', keeperRole: 'Dược sư', greeting: 'Chướng khí bên ngoài rất nặng, vào trong hít chút thanh hương đi.', rumor: 'Vạn Độc Giáo đang ráo riết thu gom yêu đan độc trùng.',
  },
  {
    locId: 'loc_nv_xich_sa_tran', innId: 'inn_nv_xich_sa_tran', name: 'Xích Sa Lữ Điếm', tier: 'limited', cost: 12, hp: 0.38, mp: 0.42,
    desc: 'Dịch trạm đất nung mát lạnh giữa nắng gắt hoang mạc.',
    keeperName: 'Sa Mạc Lang', keeperRole: 'Dẫn đường', greeting: 'Mùa bão cát đừng quên mang đủ nước linh tuyền.', rumor: 'Thương đội phía nam vừa thoát khỏi bầy bọ cạp đỏ.',
  },
  {
    locId: 'loc_nv_hoa_thach_tran', innId: 'inn_nv_hoa_thach_tran', name: 'Hỏa Thạch Quán', tier: 'limited', cost: 13, hp: 0.39, mp: 0.43,
    desc: 'Quán nghỉ cạnh xưởng rèn phôi sắt ở chân núi lửa.',
    keeperName: 'Lão Thiết Viêm', keeperRole: 'Thợ rèn', greeting: 'Ngọn lửa ở đây không bao giờ tắt, nghỉ ngơi rồi hãy đi săn quặng.', rumor: 'Trên đỉnh Phần Thiên mới xuất hiện dấu chân hỏa yêu.',
  },
  {
    locId: 'loc_nv_chuong_duoc_tran', innId: 'inn_nv_chuong_duoc_tran', name: 'Chướng Dược Tiểu Quán', tier: 'limited', cost: 13, hp: 0.39, mp: 0.43,
    desc: 'Trạm nghỉ của các tán tu hái thuốc độc bên đầm lầy ngũ sắc.',
    keeperName: 'Thanh Thảo Bà', keeperRole: 'Chủ quán', greeting: 'Nếm chén trà thanh nhiệt giải độc nhé đạo hữu.', rumor: 'Trong đầm có một cây xích huyết đằng sắp chín.',
  },
  {
    locId: 'loc_nv_cuu_u_phuong', innId: 'inn_nv_cuu_u_phuong', name: 'Tro Tàn Quán', tier: 'limited', cost: 15, hp: 0.4, mp: 0.45,
    desc: 'Phường nhỏ ngoài rìa Cửu U Hỏa Vực, nơi các tu sĩ chuẩn bị đối mặt ma hỏa.',
    keeperName: 'Hắc Tro Tử', keeperRole: 'Quản sự', greeting: 'Chưa đủ Hóa Thần thì chớ nhìn sâu vào vực lửa!', rumor: 'Có người thấy Kim Ô Tàn Diễm bùng lên đêm qua.',
  },

  // Tây Kim (8 missing)
  {
    locId: 'loc_tk_ma_phong_linh', innId: 'inn_tk_ma_phong_linh', name: 'Trấn Ma Quân Quán', tier: 'full', cost: 20, hp: 0.48, mp: 0.52,
    desc: 'Quán nghỉ chiến địa ngay trong pháo đài Trấn Ma Thành.',
    keeperName: 'Vệ Trấn Nam', keeperRole: 'Quân nhu quan', greeting: 'Nghỉ ngơi giữ kiếm tâm vững vàng, ma khí ngoài thành rất dữ!', rumor: 'Cổ Huyết Bình Nguyên sắp có đợt bộc phát oán hồn.',
  },
  {
    locId: 'loc_tk_linh_van_tran', innId: 'inn_tk_linh_van_tran', name: 'Kim Văn Trà Lâu', tier: 'limited', cost: 16, hp: 0.42, mp: 0.46,
    desc: 'Trà lâu treo đầy trận kỳ cổ tại Kim Văn Trấn.',
    keeperName: 'Văn Mặc', keeperRole: 'Học đồ trận đạo', greeting: 'Chén trà tĩnh tâm giúp đạo hữu giải mã cơ quan cổ dễ hơn.', rumor: 'Cơ Quan Bí Cảnh xoay hướng trận pháp mỗi tuần.',
  },
  {
    locId: 'loc_tk_thiet_thien_de_thanh', innId: 'inn_tk_thiet_thien_de_thanh', name: 'Thiết Thiên Đế Quán', tier: 'full', cost: 24, hp: 0.5, mp: 0.55,
    desc: 'Đại quán trọ tráng lệ cạnh đại trận truyền tống liên châu Thiết Thiên Đế Thành.',
    keeperName: 'Thiên Thiết Hầu', keeperRole: 'Đại chưởng quỹ', greeting: 'Tất cả danh kiếm và tin chiến sự Tây Kim đều ghé qua đây.', rumor: 'Tuyến truyền tống sang Thương Hải Đế Cảng đang bị kiếm khí đánh nứt.',
  },
  {
    locId: 'loc_tk_kim_phong_thanh', innId: 'inn_tk_kim_phong_thanh', name: 'Kim Phong Kiếm Lâu', tier: 'full', cost: 19, hp: 0.47, mp: 0.51,
    desc: 'Kiếm lâu nổi tiếng nơi kiếm tu bốn phương hẹn đấu luận kiếm.',
    keeperName: 'Bạch Kiếm Sinh', keeperRole: 'Chủ lầu', greeting: 'Rửa kiếm, uống trà, luận đạo — đời tu sĩ còn gì thú bằng?', rumor: 'Tàn văn kiếm ý mới lộ diện tại Kiếm Bi Thần Quật.',
  },
  {
    locId: 'loc_tk_co_xa_thanh', innId: 'inn_tk_co_xa_thanh', name: 'Cơ Xảo Khách Sạn', tier: 'full', cost: 20, hp: 0.48, mp: 0.52,
    desc: 'Khách sạn tự động vận hành bằng khôi lỗi cổ Thiên Cơ.',
    keeperName: 'Cơ Tử Minh', keeperRole: 'Trận sư chủ quán', greeting: 'Đạo hữu đừng ngại mấy con khôi lỗi dọn phòng nhé!', rumor: 'Có người tìm được mảnh bản đồ bảo khố Tinh Quang.',
  },
  {
    locId: 'loc_tk_kiem_khau_tran', innId: 'inn_tk_kiem_khau_tran', name: 'Đoạn Kiếm Tiểu Điếm', tier: 'limited', cost: 15, hp: 0.4, mp: 0.44,
    desc: 'Quán nhỏ giữa đồi kiếm gãy, nơi bán đá mài và phù lục.',
    keeperName: 'Đoạn Phong', keeperRole: 'Thợ kiếm cũ', greeting: 'Mỗi thanh kiếm gãy ngoài kia đều kể một câu chuyện xưa.', rumor: 'Đêm nay kiếm ý ở Vạn Kiếm Khâu tăng vọt.',
  },
  {
    locId: 'loc_tk_thiet_mo_tran', innId: 'inn_tk_thiet_mo_tran', name: 'Thiết Mỏ Quán', tier: 'limited', cost: 15, hp: 0.4, mp: 0.44,
    desc: 'Quán trọ mộc mạc của thợ khai khoáng Huyền Thiết Lĩnh.',
    keeperName: 'Thạch Cương', keeperRole: 'Đội trưởng mỏ', greeting: 'Ăn no uống đủ rồi mới đủ sức xuống hầm mỏ!', rumor: 'Dị trùng ăn kim loại mới gặm thủng tầng mỏ thứ ba.',
  },
  {
    locId: 'loc_tk_chien_hon_phuong', innId: 'inn_tk_chien_hon_phuong', name: 'Chiến Hồn Dịch Trạm', tier: 'limited', cost: 17, hp: 0.41, mp: 0.46,
    desc: 'Phường nhỏ ngoài rìa cổ chiến trường huyết sát.',
    keeperName: 'Huyết Nhận', keeperRole: 'Quản trạm', greeting: 'Trong này an toàn, ra khỏi cửa nhớ giương hộ thân phù.', rumor: 'Trảm Tiên Cấm Vực vừa phát ra một đạo kiếm minh chấn động.',
  },

  // Thương Hải (8 missing)
  {
    locId: 'loc_th_hai_van_phuong', innId: 'inn_th_hai_van_phuong', name: 'Hải Vân Thủy Lâu', tier: 'limited', cost: 20, hp: 0.44, mp: 0.48,
    desc: 'Nhà hàng nổi trên mặt biển xanh, trao đổi châu báu và hải đồ.',
    keeperName: 'Vân Hải', keeperRole: 'Thuyền chủ', greeting: 'Sóng nhẹ gió êm, mời đạo hữu vào nghỉ tránh bão đêm.', rumor: 'Có tàu buôn vừa vớt được mảnh hải đồ cổ.',
  },
  {
    locId: 'loc_th_thuong_hai_de_cang', innId: 'inn_th_thuong_hai_de_cang', name: 'Thương Hải Đế Lâu', tier: 'full', cost: 30, hp: 0.52, mp: 0.58,
    desc: 'Siêu khách lâu sang trọng bậc nhất ngũ châu ngay cạnh đại trận Thương Hải Đế Cảng.',
    keeperName: 'Thương Đế Sứ', keeperRole: 'Tổng quản', greeting: 'Đạo hữu đến từ đại lục nào? Nơi đây đón tiếp tất cả!', rumor: 'Bồng Lai Tiên Vực sắp vào kỳ mây tan mở lối.',
  },
  {
    locId: 'loc_th_loi_dao_thanh', innId: 'inn_th_loi_dao_thanh', name: 'Lôi Đảo Khách Quán', tier: 'full', cost: 24, hp: 0.49, mp: 0.54,
    desc: 'Quán nghỉ xây bằng đá tránh sét giữa trung tâm đảo lôi.',
    keeperName: 'Lôi Chấn', keeperRole: 'Chưởng quỹ', greeting: 'Tiếng sấm ngoài kia rất hợp cho tu sĩ luyện thể lắng nghe.', rumor: 'Mùa giông năm nay Lôi Vân Quả kết nhiều lạ thường.',
  },
  {
    locId: 'loc_th_hai_tinh_thanh', innId: 'inn_th_hai_tinh_thanh', name: 'Hải Tinh Bảo Lâu', tier: 'full', cost: 23, hp: 0.48, mp: 0.52,
    desc: 'Khách lâu thương cảng sầm uất đón tàu từ quần đảo Vạn Tinh.',
    keeperName: 'Tinh Hải Nữ', keeperRole: 'Chưởng lâu', greeting: 'Mời dùng trà linh tảo để thanh lọc hải độc.', rumor: 'Thợ lặn mới báo thấy bóng cổ long quanh rạn san hô.',
  },
  {
    locId: 'loc_th_tham_uyen_thanh', innId: 'inn_th_tham_uyen_thanh', name: 'Trấn Uyên Hải Quán', tier: 'full', cost: 26, hp: 0.5, mp: 0.55,
    desc: 'Pháo đài khách quán canh giữ cửa ngõ Cửu U Hải Uyên.',
    keeperName: 'Uyên Hải Vương', keeperRole: 'Quản thành', greeting: 'Muốn lặn xuống vực sâu, hãy để lại lời nhắn phòng bất trắc.', rumor: 'Trấn Uyên Hải Tháp phát ra ánh sáng tím suốt ba đêm liền.',
  },
  {
    locId: 'loc_th_bich_hai_tran', innId: 'inn_th_bich_hai_tran', name: 'Bích Hải Tiểu Quán', tier: 'limited', cost: 19, hp: 0.42, mp: 0.46,
    desc: 'Quán nghỉ bình dị bên rạn san hô ngũ sắc.',
    keeperName: 'Bích San', keeperRole: 'Chủ quán', greeting: 'Nước biển hôm nay trong lắm, thích hợp đi thu hoạch ngọc.', rumor: 'Hải Tảo Cổ Lâm có thủy linh khí tăng nhẹ.',
  },
  {
    locId: 'loc_th_cuong_phong_tran', innId: 'inn_th_cuong_phong_tran', name: 'Phong Ba Quán', tier: 'limited', cost: 20, hp: 0.43, mp: 0.47,
    desc: 'Điểm tránh bão nổi tiếng của giới hải tu.',
    keeperName: 'Cuồng Ba', keeperRole: 'Lão thủy thủ', greeting: 'Cứ ở yên trong quán chờ dứt cơn lốc xoáy rồi hãy nhổ neo.', rumor: 'Có đạo hữu tìm thấy Lôi Kích Mộc sau đợt sét đánh lớn.',
  },
  {
    locId: 'loc_th_bong_lai_phuong', innId: 'inn_th_bong_lai_phuong', name: 'Vọng Tiên Lâu', tier: 'limited', cost: 26, hp: 0.46, mp: 0.52,
    desc: 'Phường nhỏ cuối cùng trước khi tiến vào sương mù Bồng Lai Tiên Vực.',
    keeperName: 'Vọng Tiên Lão', keeperRole: 'Ẩn sĩ', greeting: 'Ngàn năm chờ đợi tiên môn khai mở, đạo hữu hãy chuẩn bị kỹ càng.', rumor: 'Trên Phi Thăng Cổ Đài có dư ba thiên kiếp cổ xưa.',
  },
];

export const STAGE11_2_EXTRA_INNS: InnDef[] = EXTRA_INN_SEEDS.map((s) => ({
  id: s.innId,
  name: s.name,
  locationId: s.locId,
  serviceTier: s.tier,
  description: s.desc,
  restCostPerDay: s.cost,
  restHpPct: s.hp,
  restMpPct: s.mp,
  shopItemIds: s.tier === 'full' ? BASIC_SHOP_FULL : BASIC_SHOP_LIMITED,
  npcs: [
    {
      id: `inn_npc_${s.innId}`,
      name: s.keeperName,
      role: s.keeperRole,
      greeting: s.greeting,
      rumorHint: s.rumor,
    },
  ],
}));

export interface StaticWorldNpcMeta {
  id: string;
  name: string;
  role: string;
  locationId: string;
  factionId?: string;
}

export const STAGE11_2_STATIC_CITY_NPCS: StaticWorldNpcMeta[] = EXTRA_INN_SEEDS.map((s) => ({
  id: `s112_npc_${s.innId}`,
  name: s.keeperName,
  role: s.keeperRole,
  locationId: s.locId,
}));
