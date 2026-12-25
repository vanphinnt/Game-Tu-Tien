// ============================================================================
// STAGE 11.2 – MAIN STORY EXPANSION (CHAPTERS 11–15 + 42 MAIN QUESTS)
// Preserves all 10 existing chapters and all 34 existing main quests.
// Brings MAIN_STORY_CHAPTERS to 15 and total type==='main' quests to 76 (in 70..80).
// Every quest uses verified location IDs, canPause: true, and restrained EXP.
// ============================================================================

import type { MainStoryChapterDef, QuestDef } from '../../types/game';
import { computeBalancedQuestRewardsV2 } from '../quests/rewardBalance';

export const STAGE11_2_EXTRA_CHAPTERS: MainStoryChapterDef[] = [
  {
    chapter: 11,
    title: 'Chương 11: Đại Thế Tranh Phong',
    subtitle: 'Ngũ Châu · Liên Minh & Phản Bội',
    eraId: 'hien_dai',
    recommendedRealm: 5,
    continentFocus: 'chau_tay_kim',
    layerId: 'nghich_thien',
    unlockRequirements: 'Hoàn thành Chương 6 hoặc đạt cảnh giới Luyện Hư.',
    summary: 'Bảy mươi lăm tông môn khắp ngũ châu bắt đầu phân hóa thành hai phe: bảo thủ trấn áp hay mạo hiểm phá giải phong ấn. Mọi liên minh của ngươi đều định hình đại cục.',
    questIds: ['q_ms_s112_c11_01', 'q_ms_s112_c11_02', 'q_ms_s112_c11_03', 'q_ms_s112_c11_04'],
  },
  {
    chapter: 12,
    title: 'Chương 12: Dị Biến Thiên Diễn',
    subtitle: 'Ngũ Châu · Linh Mạch Nghịch Lưu',
    eraId: 'dai_kiep',
    recommendedRealm: 6,
    continentFocus: 'chau_bac_huyen',
    layerId: 'thien_dien',
    unlockRequirements: 'Đạt cảnh giới Hợp Thể và nắm giữ manh mối Thiên Diễn.',
    summary: 'Những đợt linh triều bất thường càn quét cả năm đại châu. Các trận nhãn cổ xưa đồng loạt rạn nứt, buộc ngươi phải điều tra tận gốc sự suy yếu của Thiên Diễn Đại Trận.',
    questIds: ['q_ms_s112_c12_01', 'q_ms_s112_c12_02', 'q_ms_s112_c12_03', 'q_ms_s112_c12_04'],
  },
  {
    chapter: 13,
    title: 'Chương 13: Nghịch Thiên & Thủ Thiên',
    subtitle: 'Tây Kim · Lựa Chọn Đạo Tâm',
    eraId: 'thuong_co',
    recommendedRealm: 7,
    continentFocus: 'chau_nam_viem',
    layerId: 'nghich_thien',
    unlockRequirements: 'Đạt cảnh giới Đại Thừa.',
    summary: 'Cuộc đối đầu tư tưởng kéo dài năm vạn năm tái diễn: tiếp tục vá víu chiếc lồng bảo vệ nhân gian hay chặt đứt xiềng xích để chấp nhận rủi ro ngoại giới.',
    questIds: ['q_ms_s112_c13_01', 'q_ms_s112_c13_02', 'q_ms_s112_c13_03', 'q_ms_s112_c13_04'],
  },
  {
    chapter: 14,
    title: 'Chương 14: Ngoại Kiếp Giáng Lâm',
    subtitle: 'Thương Hải · Hộ Giới Đại Chiến',
    eraId: 'thai_co',
    recommendedRealm: 8,
    continentFocus: 'chau_thuong_hai',
    layerId: 'ngoai_kiep',
    unlockRequirements: 'Đạt cảnh giới Độ Kiếp.',
    summary: 'Vết nứt tại Cửu U Hải Uyên xé toạc bức màn thế giới, mang theo khí tức ngoại kiếp ăn mòn cả trời đất. Ngũ đại châu cùng đồng loạt dốc toàn lực trấn thủ.',
    questIds: ['q_ms_s112_c14_01', 'q_ms_s112_c14_02', 'q_ms_s112_c14_03', 'q_ms_s112_c14_04'],
  },
  {
    chapter: 15,
    title: 'Chương 15: Đại Đạo & Trường Sinh',
    subtitle: 'Phi Thăng Đài · Nhân Quả Hợp Nhất',
    eraId: 'hong_mong',
    recommendedRealm: 9,
    continentFocus: 'chau_thuong_hai',
    layerId: 'dai_dao',
    unlockRequirements: 'Đạt cảnh giới Đăng Tiên.',
    summary: 'Hội tụ toàn bộ nhân quả, mối quan hệ và lựa chọn xuyên suốt hành trình dài hàng nghìn năm — viết nên hồi kết độc nhất của riêng ngươi cho Thương Huyền Giới.',
    questIds: ['q_ms_s112_c15_01', 'q_ms_s112_c15_02', 'q_ms_s112_c15_03'],
  },
];

interface S112MainQuestSeed {
  id: string;
  title: string;
  chapter: number;
  realm: number;
  diff: 'easy' | 'normal' | 'hard' | 'boss' | 'legendary';
  goalType: QuestDef['goalType'];
  targetId?: string;
  targetCount: number;
  locId: string;
  desc: string;
  choiceHint?: string;
  itemReward?: { itemId: string; qty: number };
}

const SEEDS: S112MainQuestSeed[] = [
  // Extra quests for Ch 1–3 (Phàm nhân cầu đạo — 6 new)
  { id: 'q_ms_s112_c01_04', title: 'Sổ Tay Linh Dược Đông Lâm', chapter: 1, realm: 0, diff: 'easy', goalType: 'visit', targetId: 'loc_dl_van_thuong_thanh', targetCount: 1, locId: 'loc_dl_van_thuong_thanh', desc: 'Tới Vạn Thương Thành hỏi thăm giá dược liệu và dấu vết các thương đội từ biên giới trở về.', choiceHint: 'Lựa chọn chia sẻ tin tức sẽ giúp tăng thiện cảm thương hội Đông Lâm.' },
  { id: 'q_ms_s112_c01_05', title: 'Ánh Đèn Thanh Mộc Đế Thành', chapter: 1, realm: 0, diff: 'normal', goalType: 'visit', targetId: 'loc_dl_thanh_moc_de_thanh', targetCount: 1, locId: 'loc_dl_thanh_moc_de_thanh', desc: 'Chiêm ngưỡng đại trận truyền tống liên châu tại Thanh Mộc Đế Thành — cửa ngõ nối liền năm đại châu.', choiceHint: 'Cầu vấn trận sư mở ra kiến thức ban đầu về truyền tống liên châu.' },
  { id: 'q_ms_s112_c02_03', title: 'Mạch Ngọc Bị Chặn', chapter: 2, realm: 1, diff: 'normal', goalType: 'visit', targetId: 'loc_dl_ngoc_khe_thanh', targetCount: 1, locId: 'loc_dl_ngoc_khe_thanh', desc: 'Điều tra hiện tượng nước linh tuyền đổi màu tại Ngọc Khê Thành trước khi lan sang Linh Thạch Cốc.' },
  { id: 'q_ms_s112_c02_04', title: 'Tông Môn Chi Đạo', chapter: 2, realm: 1, diff: 'normal', goalType: 'combat_win', targetCount: 3, locId: 'loc_dl_huyen_thach_son', desc: 'Đánh lui 3 toán yêu thú xâm nhập đường vận chuyển linh thạch giữa Thanh Vân và Ngọc Khê.', itemReward: { itemId: 'tu_khi_dan', qty: 3 } },
  { id: 'q_ms_s112_c03_03', title: 'Gió Bắc Báo Điềm Lành', chapter: 3, realm: 2, diff: 'normal', goalType: 'visit', targetId: 'loc_bh_han_ngoc_thanh', targetCount: 1, locId: 'loc_bh_han_ngoc_thanh', desc: 'Qua đại trận liên châu tới Hàn Ngọc Thành, xác minh lời đồn về hàn khí rò rỉ từ Vĩnh Đống Uyên.' },
  { id: 'q_ms_s112_c03_04', title: 'Thử Thách Tuyết Phong', chapter: 3, realm: 2, diff: 'hard', goalType: 'visit', targetId: 'loc_bh_tuyet_phong_thanh', targetCount: 1, locId: 'loc_bh_tuyet_phong_thanh', desc: 'Gặp gỡ trưởng lão Bắc Huyền tại Tuyết Phong Thành để thu thập mảnh ghi chép thời Đại Kiếp.', choiceHint: 'Giúp đỡ tán tu hay đứng về đại tông sẽ ảnh hưởng danh vọng Bắc Huyền.' },

  // Extra quests for Ch 4–5 (Đứng vững trong tu tiên giới — 4 new)
  { id: 'q_ms_s112_c04_03', title: 'Khói Lửa Đan Hỏa Thành', chapter: 4, realm: 3, diff: 'normal', goalType: 'visit', targetId: 'loc_nv_dan_hoa_thanh', targetCount: 1, locId: 'loc_nv_dan_hoa_thanh', desc: 'Tới Đan Hỏa Thành quan sát biến động địa hỏa ảnh hưởng hàng loạt lò luyện đan Nam Viêm.' },
  { id: 'q_ms_s112_c04_04', title: 'Hương Giải Độc Giữa Chướng Khí', chapter: 4, realm: 3, diff: 'hard', goalType: 'visit', targetId: 'loc_nv_doc_trach_thanh', targetCount: 1, locId: 'loc_nv_doc_trach_thanh', desc: 'Liên hệ dược sư tại Vạn Dược Độc Thành để tìm phương thuốc kìm hãm chướng độc đang lan rộng.', itemReward: { itemId: 'bt_tuc_mach_thao', qty: 2 } },
  { id: 'q_ms_s112_c05_03', title: 'Tiếng Kiếm Kim Phong', chapter: 5, realm: 4, diff: 'normal', goalType: 'visit', targetId: 'loc_tk_kim_phong_thanh', targetCount: 1, locId: 'loc_tk_kim_phong_thanh', desc: 'Tham gia buổi luận kiếm tại Kim Phong Thành để giải mã văn tự cổ khắc trên kiếm bia.' },
  { id: 'q_ms_s112_c05_04', title: 'Khôi Lỗi Thành Cơ Xảo', chapter: 5, realm: 4, diff: 'hard', goalType: 'visit', targetId: 'loc_tk_co_xa_thanh', targetCount: 1, locId: 'loc_tk_co_xa_thanh', desc: 'Khám phá xưởng cơ quan tại Cơ Xảo Thành, tìm hiểu cách cổ nhân xây dựng đại trận liên châu.' },

  // Extra quests for Ch 6–7 (Mở rộng sang đại thế giới — 4 new)
  { id: 'q_ms_s112_c06_03', title: 'Hải Đăng Hải Tinh', chapter: 6, realm: 5, diff: 'normal', goalType: 'visit', targetId: 'loc_th_hai_tinh_thanh', targetCount: 1, locId: 'loc_th_hai_tinh_thanh', desc: 'Đặt chân tới Hải Tinh Thành, tìm dấu tích các thương thuyền mất tích gần biển bão.' },
  { id: 'q_ms_s112_c06_04', title: 'Khôi Phục Trận Ấn Bắc Hải', chapter: 6, realm: 5, diff: 'hard', goalType: 'visit', targetId: 'loc_bh_bac_huyen_than_thanh', targetCount: 1, locId: 'loc_bh_bac_huyen_than_thanh', desc: 'Kết nối lại mạch linh lực giữa Bắc Huyền Thần Thành và Thương Hải Đế Cảng để mở tuyến truyền tống bí mật.', choiceHint: 'Hoàn thành giúp mở khóa mạng lưới liên thông Bắc Hải.' },
  { id: 'q_ms_s112_c07_03', title: 'Sóng Sấm Lôi Đảo Thành', chapter: 7, realm: 6, diff: 'hard', goalType: 'visit', targetId: 'loc_th_loi_dao_thanh', targetCount: 1, locId: 'loc_th_loi_dao_thanh', desc: 'Mượn lôi lực tại Lôi Đảo Thành tôi luyện thần thức để đọc được trang cấm thư Thiên Diễn.' },
  { id: 'q_ms_s112_c07_04', title: 'Lời Thề Trấn Uyên', chapter: 7, realm: 6, diff: 'boss', goalType: 'visit', targetId: 'loc_th_tham_uyen_thanh', targetCount: 1, locId: 'loc_th_tham_uyen_thanh', desc: 'Đối diện dòng hải lưu tối tăm bên ngoài Trấn Uyên Hải Thành, xác nhận nguồn rò rỉ Ngoại Kiếp.' },

  // Extra quests for Ch 8–9 (Bí mật thượng cổ & chuẩn bị đại biến — 5 new)
  { id: 'q_ms_s112_c08_03', title: 'Di Cảo Thiết Thiên Đế Thành', chapter: 8, realm: 7, diff: 'hard', goalType: 'visit', targetId: 'loc_tk_thiet_thien_de_thanh', targetCount: 1, locId: 'loc_tk_thiet_thien_de_thanh', desc: 'Thu thập bảng khắc cổ về trận chiến vạn năm trước từ kho lưu trữ Thiết Thiên Đế Thành.' },
  { id: 'q_ms_s112_c08_04', title: 'Tàn Hỏa Xích Viêm Đô Thành', chapter: 8, realm: 7, diff: 'hard', goalType: 'visit', targetId: 'loc_nv_xich_viem_do_thanh', targetCount: 1, locId: 'loc_nv_xich_viem_do_thanh', desc: 'Gặp gỡ đại trưởng lão Nam Viêm xác nhận thời khắc linh triều suy thoái.' },
  { id: 'q_ms_s112_c08_05', title: 'Vọng Về Tinh Hà', chapter: 8, realm: 7, diff: 'normal', goalType: 'visit', targetId: 'loc_bh_tinh_ha_thanh', targetCount: 1, locId: 'loc_bh_tinh_ha_thanh', desc: 'Từ đài quan tinh tại Tinh Hà Thành, ghi nhận vị trí năm đại trận nhãn đang suy yếu.' },
  { id: 'q_ms_s112_c09_03', title: 'Chính Đạo & Ma Đạo Tụ Hội', chapter: 9, realm: 8, diff: 'hard', goalType: 'visit', targetId: 'loc_th_thuong_hai_de_cang', targetCount: 1, locId: 'loc_th_thuong_hai_de_cang', desc: 'Triệu tập sứ giả các tông môn tại Thương Hải Đế Cảng trước thềm đại kiếp.' },
  { id: 'q_ms_s112_c09_04', title: 'Đêm Tĩnh Trước Cơn Bão', chapter: 9, realm: 8, diff: 'normal', goalType: 'visit', targetId: 'loc_th_bong_lai_phuong', targetCount: 1, locId: 'loc_th_bong_lai_phuong', desc: 'Dừng chân tại Vọng Tiên Phường, nhìn lại chặng đường tu hành dài hàng ngàn năm.' },

  // Extra quest for Ch 10 (1 new)
  { id: 'q_ms_s112_c10_02', title: 'Hồi Âm Năm Đại Châu', chapter: 10, realm: 9, diff: 'legendary', goalType: 'visit', targetId: 'pham_nhan_thanh', targetCount: 1, locId: 'pham_nhan_thanh', desc: 'Quay lại điểm khởi đầu Phàm Nhân Thành để lắng nghe tâm nguyện của chúng sinh trước giờ khắc cuối.' },

  // Chapter 11 — Đại Thế Tranh Phong (4)
  { id: 'q_ms_s112_c11_01', title: 'Hội Nghị Ngũ Châu', chapter: 11, realm: 5, diff: 'normal', goalType: 'visit', targetId: 'loc_dl_thanh_moc_de_thanh', targetCount: 1, locId: 'loc_dl_thanh_moc_de_thanh', desc: 'Tham dự nghị sự của các Đại tông tại Thanh Mộc Đế Thành về nguy cơ trận nhãn suy yếu.', choiceHint: 'Chọn lập trường ủng hộ cải cách hay bảo toàn trật tự cũ.' },
  { id: 'q_ms_s112_c11_02', title: 'Ám Lưu Trong Liên Minh', chapter: 11, realm: 5, diff: 'hard', goalType: 'combat_win', targetCount: 5, locId: 'loc_tk_ma_phong_linh', desc: 'Ngăn chặn âm mưu phá hoại tuyến truyền vận quân nhu gần Trấn Ma Thành.', itemReward: { itemId: 'bt_kim_tam_tinh', qty: 1 } },
  { id: 'q_ms_s112_c11_03', title: 'Tranh Đoạt Tài Nguyên Bắc Huyền', chapter: 11, realm: 5, diff: 'hard', goalType: 'visit', targetId: 'loc_bh_tuyet_ngan_thanh', targetCount: 1, locId: 'loc_bh_tuyet_ngan_thanh', desc: 'Điều giải mâu thuẫn khoáng mạch giữa các tông môn trung – tiểu tại Tuyết Ngân Thành.' },
  { id: 'q_ms_s112_c11_04', title: 'Khế Ước Nam Viêm', chapter: 11, realm: 5, diff: 'hard', goalType: 'visit', targetId: 'loc_nv_dung_tinh_thanh', targetCount: 1, locId: 'loc_nv_dung_tinh_thanh', desc: 'Ký kết thỏa thuận cung ứng đan dược cứu thương giữa Dung Tinh Thành và liên minh ngũ châu.' },

  // Chapter 12 — Dị Biến Thiên Diễn (4)
  { id: 'q_ms_s112_c12_01', title: 'Vết Nứt Tại Đông Lâm', chapter: 12, realm: 6, diff: 'hard', goalType: 'visit', targetId: 'cam_dia', targetCount: 1, locId: 'cam_dia', desc: 'Kiểm chứng sự rò rỉ linh khí ngược tại cấm địa cổ Đông Lâm.' },
  { id: 'q_ms_s112_c12_02', title: 'Băng Phong Chấn Động', chapter: 12, realm: 6, diff: 'boss', goalType: 'visit', targetId: 'loc_bh_vinh_dong_uyen', targetCount: 1, locId: 'loc_bh_vinh_dong_uyen', desc: 'Thâm nhập Vĩnh Đống Cấm Uyên để ghi nhận tốc độ tiêu hao của trận nhãn băng hệ.' },
  { id: 'q_ms_s112_c12_03', title: 'Biển Lửa Bất Thường', chapter: 12, realm: 6, diff: 'hard', goalType: 'visit', targetId: 'loc_nv_cuu_u_hoa_vuc', targetCount: 1, locId: 'loc_nv_cuu_u_hoa_vuc', desc: 'Trấn áp một đợt bộc phát hỏa mạch tại Cửu U Hỏa Vực.' },
  { id: 'q_ms_s112_c12_04', title: 'Bản Đồ Đại Trận Toàn Cảnh', chapter: 12, realm: 6, diff: 'hard', goalType: 'visit', targetId: 'loc_th_tien_kinh_cac', targetCount: 1, locId: 'loc_th_tien_kinh_cac', desc: 'Tổng hợp dữ liệu ba châu tại Tiên Kinh Tàn Các để hoàn thiện đồ hình Thiên Diễn Đại Trận.' },

  // Chapter 13 — Nghịch Thiên & Thủ Thiên (4)
  { id: 'q_ms_s112_c13_01', title: 'Tâm Pháp Thủ Thiên Giả', chapter: 13, realm: 7, diff: 'hard', goalType: 'visit', targetId: 'loc_dl_van_tuyen_phong', targetCount: 1, locId: 'loc_dl_van_tuyen_phong', desc: 'Lắng nghe lý lẽ của phái Thủ Thiên: giữ lồng vững chắc để phàm nhân an hưởng thái bình.' },
  { id: 'q_ms_s112_c13_02', title: 'Di Ngôn Nghịch Thiên Giả', chapter: 13, realm: 7, diff: 'hard', goalType: 'visit', targetId: 'loc_nv_viem_de_dien', targetCount: 1, locId: 'loc_nv_viem_de_dien', desc: 'Đọc bia đá đẫm máu tại Viêm Đế Cổ Điện: tự do đích thực không thể sống sau xiềng xích.' },
  { id: 'q_ms_s112_c13_03', title: 'Cán Cân Tại Tây Kim', chapter: 13, realm: 7, diff: 'boss', goalType: 'combat_win', targetCount: 6, locId: 'loc_tk_tram_tien_vuc', desc: 'Vượt qua khảo nghiệm kiếm ý tại Trảm Tiên Cấm Vực để khẳng định đạo tâm bản thân.', choiceHint: 'Mọi trận thắng đều củng cố ý chí cải tạo hay bảo vệ thiên đạo.' },
  { id: 'q_ms_s112_c13_04', title: 'Lời Tuyên Chiến Của Thời Đại', chapter: 13, realm: 7, diff: 'hard', goalType: 'visit', targetId: 'loc_tk_kiem_tong', targetCount: 1, locId: 'loc_tk_kiem_tong', desc: 'Công bố con đường ngươi lựa chọn trước quần hùng Thiên Kiếm Thành.' },

  // Chapter 14 — Ngoại Kiếp Giáng Lâm (4)
  { id: 'q_ms_s112_c14_01', title: 'Tín Hiệu Từ Biển Sâu', chapter: 14, realm: 8, diff: 'hard', goalType: 'visit', targetId: 'loc_th_cuu_u_uyen', targetCount: 1, locId: 'loc_th_cuu_u_uyen', desc: 'Phát hiện khe nứt không gian đang mở rộng dần dưới đáy Cửu U Hải Uyên.' },
  { id: 'q_ms_s112_c14_02', title: 'Củng Cố Phòng Tuyến Đế Cảng', chapter: 14, realm: 8, diff: 'boss', goalType: 'combat_win', targetCount: 8, locId: 'loc_th_loi_bao_vuc', desc: 'Đánh tan đợt tiên phong hải thú biến dị tại Lôi Bạo Trung Tâm.' },
  { id: 'q_ms_s112_c14_03', title: 'Tiếp Viện Bốn Đại Lục', chapter: 14, realm: 8, diff: 'hard', goalType: 'visit', targetId: 'loc_dl_thanh_moc_de_thanh', targetCount: 1, locId: 'loc_dl_thanh_moc_de_thanh', desc: 'Kích hoạt nguồn dự trữ từ các đại trận liên châu để chi viện mặt trận Thương Hải.' },
  { id: 'q_ms_s112_c14_04', title: 'Đứng Vững Trước Ngoại Kiếp', chapter: 14, realm: 8, diff: 'legendary', goalType: 'visit', targetId: 'loc_th_bong_lai_dao', targetCount: 1, locId: 'loc_th_bong_lai_dao', desc: 'Hợp lực cùng cường giả ngũ châu dựng lại lá chắn tại Bồng Lai Tiên Vực.' },

  // Chapter 15 — Đại Đạo & Trường Sinh (3)
  { id: 'q_ms_s112_c15_01', title: 'Hồi Ức Ngàn Năm', chapter: 15, realm: 9, diff: 'normal', goalType: 'visit', targetId: 'loc_dl_binh_an_thon', targetCount: 1, locId: 'loc_dl_binh_an_thon', desc: 'Thăm lại Thanh Khê Thôn năm xưa — cảm nhận dòng chảy trường sinh giữa phàm trần và tiên lộ.' },
  { id: 'q_ms_s112_c15_02', title: 'Hợp Nhất Ngũ Châu Đạo Ấn', chapter: 15, realm: 9, diff: 'legendary', goalType: 'visit', targetId: 'loc_th_cam_lo_vien', targetCount: 1, locId: 'loc_th_cam_lo_vien', desc: 'Ngưng tụ tinh hoa ngũ đại châu tại Cam Lộ Tiên Viên trước khi bước lên đài phi thăng.' },
  { id: 'q_ms_s112_c15_03', title: 'Quyết Định Trường Sinh Lộ', chapter: 15, realm: 9, diff: 'legendary', goalType: 'visit', targetId: 'loc_th_phi_thang_dai', targetCount: 1, locId: 'loc_th_phi_thang_dai', desc: 'Đặt dấu chấm hết cho đại kiếp và mở ra kỷ nguyên mới thông qua 8 kết cục hiện có của Thương Huyền Giới.', choiceHint: 'Kết cục phụ thuộc vào nhân quả, lập trường và lựa chọn trong toàn bộ hành trình.' },

  // 3 more bridge quests to hit 42 new quests -> 34 + 42 = 76 total main quests!
  { id: 'q_ms_s112_c02_05', title: 'Dấu Tích Biên Thành', chapter: 2, realm: 1, diff: 'easy', goalType: 'visit', targetId: 'loc_dl_phong_lam_thanh', targetCount: 1, locId: 'loc_dl_phong_lam_thanh', desc: 'Ghé Phong Lâm Thành nghe thương đội kể chuyện đường mòn sang Tây Kim và Nam Viêm.' },
  { id: 'q_ms_s112_c03_05', title: 'Ánh Lửa Đêm Đông', chapter: 3, realm: 2, diff: 'normal', goalType: 'visit', targetId: 'loc_bh_bang_khe_tran', targetCount: 1, locId: 'loc_bh_bang_khe_tran', desc: 'Nghỉ chân tại Băng Khê Trấn, tìm hiểu cách cư dân Bắc Huyền thích nghi với linh triều hàn hệ.' },
  { id: 'q_ms_s112_c04_05', title: 'Tro Tàn Cửu U', chapter: 4, realm: 3, diff: 'normal', goalType: 'visit', targetId: 'loc_nv_cuu_u_phuong', targetCount: 1, locId: 'loc_nv_cuu_u_phuong', desc: 'Do thám biên giới Tro Tàn Phường, chuẩn bị hành trang đối mặt hỏa ma về sau.' },
];

export const STAGE11_2_EXTRA_MAIN_QUESTS: QuestDef[] = SEEDS.map((s, idx) => ({
  id: s.id,
  title: s.title,
  type: 'main',
  category: 'main_story',
  difficulty: s.diff,
  mainChapter: s.chapter,
  chainId: 'main_story_s112',
  chainStep: idx + 1,
  minRealm: s.realm,
  canPause: true,
  retroactive: true,
  goalType: s.goalType,
  targetId: s.targetId,
  targetCount: s.targetCount,
  fallbackLocationId: s.locId,
  description: s.desc,
  choicesHint: s.choiceHint,
  rewards: {
    ...computeBalancedQuestRewardsV2(s.realm, { category: 'main_story', difficulty: s.diff }),
    items: s.itemReward ? [s.itemReward] : undefined,
  },
}));
