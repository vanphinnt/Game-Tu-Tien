import type {
  ItemCategory,
  ItemDef,
  Rarity,
  ResourceUsageTag,
  WorldResourceType,
} from '../types/game';

interface RawResourceSpec {
  id: string;
  name: string;
  type: WorldResourceType;
  category: ItemCategory;
  rarity: Rarity;
  price: number;
  minRealm: number;
  regenDays: number;
  regionIds: string[];
  usageTags: ResourceUsageTag[];
  desc: string;
}

const RAW_RESOURCES: RawResourceSpec[] = [
  // === 1. LINH THẢO (10) ===
  { id: 'w5_lt_thanh_van_thao', name: 'Thanh Vân Thảo', type: 'linh_thao', category: 'linh_thao', rarity: 'Phàm', price: 18, minRealm: 0, regenDays: 4, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_thanh_van'], usageTags: ['luyen_dan', 'che_tao', 'nhiem_vu'], desc: 'Cỏ linh khí mọc quanh sườn núi Thanh Vân, dùng luyện đan dẫn khí.' },
  { id: 'w5_lt_ngung_lo_hoa', name: 'Ngưng Lộ Hoa', type: 'linh_thao', category: 'linh_thao', rarity: 'Phàm', price: 24, minRealm: 0, regenDays: 5, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_u_minh'], usageTags: ['luyen_dan', 'dong_phu'], desc: 'Hoa đọng linh lộ tinh khiết lúc bình minh, hỗ trợ hồi phục linh lực.' },
  { id: 'w5_lt_huyen_duong_chi', name: 'Huyền Dương Chi', type: 'linh_thao', category: 'linh_thao', rarity: 'Hoàng', price: 58, minRealm: 1, regenDays: 7, regionIds: ['reg_dl_u_minh', 'reg_nv_hoa_son'], usageTags: ['luyen_dan', 'nhiem_vu'], desc: 'Nấm linh hấp thu dương khí giữa rừng rậm và sườn núi lửa.' },
  { id: 'w5_lt_bang_tam_lien', name: 'Băng Tâm Liên', type: 'linh_thao', category: 'linh_thao', rarity: 'Huyền', price: 145, minRealm: 2, regenDays: 10, regionIds: ['reg_bh_bang_ho', 'reg_bh_tuyet_son'], usageTags: ['luyen_dan', 'tran_phap', 'dau_gia'], desc: 'Sen băng mọc giữa hồ lạnh vạn năm, trấn định tâm ma hiệu quả.' },
  { id: 'w5_lt_tuyet_phach_sam', name: 'Tuyết Phách Sâm', type: 'linh_thao', category: 'linh_thao', rarity: 'Huyền', price: 168, minRealm: 2, regenDays: 12, regionIds: ['reg_bh_tuyet_son', 'reg_bh_co_tich'], usageTags: ['luyen_dan', 'dong_phu'], desc: 'Nhân sâm hút hàn khí ngàn năm, dược tính ôn nhuận kéo dài thọ nguyên.' },
  { id: 'w5_lt_viem_long_thao', name: 'Viêm Long Thảo', type: 'linh_thao', category: 'linh_thao', rarity: 'Huyền', price: 155, minRealm: 2, regenDays: 11, regionIds: ['reg_nv_hoa_son', 'reg_nv_dung_nham'], usageTags: ['luyen_dan', 'che_tao'], desc: 'Linh thảo đỏ rực như vảy rồng lửa, chuyên luyện đan hỏa hệ.' },
  { id: 'w5_lt_xich_huyet_dang', name: 'Xích Huyết Đằng', type: 'linh_thao', category: 'linh_thao', rarity: 'Địa', price: 290, minRealm: 3, regenDays: 14, regionIds: ['reg_nv_doc_chuong', 'reg_tk_huyet_chien'], usageTags: ['luyen_dan', 'luyen_khi'], desc: 'Dây leo nhuốm huyết khí cổ chiến trường, cường hóa thể phách.' },
  { id: 'w5_lt_kim_phong_cuc', name: 'Kim Phong Cúc', type: 'linh_thao', category: 'linh_thao', rarity: 'Địa', price: 320, minRealm: 3, regenDays: 15, regionIds: ['reg_tk_kiem_khau', 'reg_tk_thiet_linh'], usageTags: ['luyen_dan', 'tran_phap'], desc: 'Cánh hoa sắc như kiếm khí, phụ trợ ngộ đạo kim phong.' },
  { id: 'w5_lt_hai_van_truc', name: 'Hải Vân Trúc Diệp', type: 'linh_thao', category: 'linh_thao', rarity: 'Thiên', price: 620, minRealm: 4, regenDays: 18, regionIds: ['reg_th_quan_dao', 'reg_th_bao_phong'], usageTags: ['luyen_dan', 'dau_gia'], desc: 'Lá trúc mọc giữa mây biển sâu, thanh lọc đan độc rất mạnh.' },
  { id: 'w5_lt_thai_hu_lan', name: 'Thái Hư U Lan', type: 'linh_thao', category: 'linh_thao', rarity: 'Tiên', price: 1150, minRealm: 6, regenDays: 28, regionIds: ['reg_th_vuc_sau', 'reg_tk_cam_vuc'], usageTags: ['luyen_dan', 'dau_gia', 'nhiem_vu'], desc: 'Thánh thảo sinh ra ở khe nứt hư không, quý hiếm vô song.' },

  // === 2. LINH QUẢ (8) ===
  { id: 'w5_lq_thanh_linh_qua', name: 'Thanh Linh Quả', type: 'linh_qua', category: 'linh_thao', rarity: 'Phàm', price: 22, minRealm: 0, regenDays: 6, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_thanh_van'], usageTags: ['luyen_dan', 'dong_phu'], desc: 'Quả mọng vị thanh mát, bồi dưỡng khí huyết cho tu sĩ nhập môn.' },
  { id: 'w5_lq_chu_duong_tao', name: 'Chu Dương Táo', type: 'linh_qua', category: 'linh_thao', rarity: 'Hoàng', price: 62, minRealm: 1, regenDays: 8, regionIds: ['reg_dl_u_minh', 'reg_nv_sa_mac'], usageTags: ['luyen_dan', 'nhiem_vu'], desc: 'Táo đỏ chín dưới nắng gắt, chứa tinh hoa hỏa linh ôn hòa.' },
  { id: 'w5_lq_bang_tinh_qua', name: 'Băng Tinh Quả', type: 'linh_qua', category: 'linh_thao', rarity: 'Huyền', price: 150, minRealm: 2, regenDays: 10, regionIds: ['reg_bh_bang_ho', 'reg_bh_han_coc'], usageTags: ['luyen_dan', 'che_tao'], desc: 'Quả trong suốt như pha lê băng, làm mát kinh mạch khi đột phá.' },
  { id: 'w5_lq_kim_cuong_hach', name: 'Kim Cương Linh Hạch', type: 'linh_qua', category: 'linh_thao', rarity: 'Địa', price: 310, minRealm: 3, regenDays: 14, regionIds: ['reg_tk_thiet_linh', 'reg_tk_kiem_khau'], usageTags: ['luyen_dan', 'luyen_khi'], desc: 'Hạt quả cứng như sắt nguội, tăng cường nhục thân và căn cốt.' },
  { id: 'w5_lq_dia_hoa_dao', name: 'Địa Hỏa Tiên Đào', type: 'linh_qua', category: 'linh_thao', rarity: 'Địa', price: 355, minRealm: 3, regenDays: 16, regionIds: ['reg_nv_dung_nham', 'reg_nv_co_dien'], usageTags: ['luyen_dan', 'dau_gia'], desc: 'Đào lửa sinh cạnh mạch dung nham, hương thơm lan xa chục dặm.' },
  { id: 'w5_lq_loi_van_qua', name: 'Lôi Vân Quả', type: 'linh_qua', category: 'linh_thao', rarity: 'Thiên', price: 590, minRealm: 4, regenDays: 18, regionIds: ['reg_th_bao_phong', 'reg_tk_cam_vuc'], usageTags: ['luyen_dan', 'tran_phap'], desc: 'Kết trái sau mỗi cơn lôi kiếp trên biển bão, chứa lôi văn tự nhiên.' },
  { id: 'w5_lq_huyen_hai_chau_qua', name: 'Huyền Hải Châu Quả', type: 'linh_qua', category: 'linh_thao', rarity: 'Thiên', price: 680, minRealm: 5, regenDays: 20, regionIds: ['reg_th_san_ho', 'reg_th_vuc_sau'], usageTags: ['luyen_dan', 'dau_gia'], desc: 'Linh quả đáy biển tỏa ánh lam nhẹ, trợ ích lớn khi kết anh hóa thần.' },
  { id: 'w5_lq_cuu_chuyen_dao', name: 'Cửu Chuyển Thiên Đào', type: 'linh_qua', category: 'linh_thao', rarity: 'Tiên', price: 1280, minRealm: 6, regenDays: 30, regionIds: ['reg_th_tien_dao', 'reg_bh_cam_bang'], usageTags: ['luyen_dan', 'dau_gia', 'nhiem_vu'], desc: 'Trăm năm mới trổ hoa một lần, ẩn chứa đạo vận thiên địa.' },

  // === 3. KHOÁNG THẠCH (9) ===
  { id: 'w5_kt_thanh_thach', name: 'Thanh Linh Thạch Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Phàm', price: 20, minRealm: 0, regenDays: 5, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_thach_coc'], usageTags: ['luyen_khi', 'tran_phap', 'dong_phu'], desc: 'Đá khoáng cơ bản có vân linh khí, dùng xây dựng động phủ và trận cơ.' },
  { id: 'w5_kt_huyen_am_thach', name: 'Huyền Âm Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Hoàng', price: 64, minRealm: 1, regenDays: 7, regionIds: ['reg_dl_thach_coc', 'reg_bh_han_coc'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Khoáng thạch âm hàn, thích hợp chế tạo hộ thuẫn và trận bàn phòng ngự.' },
  { id: 'w5_kt_tu_van_ngoc', name: 'Tử Vân Ngọc Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Hoàng', price: 72, minRealm: 1, regenDays: 8, regionIds: ['reg_dl_thanh_van', 'reg_dl_co_phai'], usageTags: ['luyen_khi', 'dong_phu', 'nhiem_vu'], desc: 'Ngọc tím tỏa hơi ấm dịu, hay dùng khảm trận nhãn.' },
  { id: 'w5_kt_han_thiet_thach', name: 'Băng Phách Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Huyền', price: 162, minRealm: 2, regenDays: 10, regionIds: ['reg_bh_tuyet_son', 'reg_bh_bang_ho'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Đá lạnh ngàn năm, độ cứng vượt trội sắt thường gấp nhiều lần.' },
  { id: 'w5_kt_xich_nang_thach', name: 'Xích Nham Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Huyền', price: 158, minRealm: 2, regenDays: 10, regionIds: ['reg_nv_hoa_son', 'reg_nv_dung_nham'], usageTags: ['luyen_khi', 'che_tao'], desc: 'Khoáng thạch kết tinh từ dung nham nguội, tích trữ nhiệt năng.' },
  { id: 'w5_kt_kiem_tinh_thach', name: 'Kiếm Tinh Thạch', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Địa', price: 330, minRealm: 3, regenDays: 13, regionIds: ['reg_tk_kiem_khau', 'reg_tk_thiet_linh'], usageTags: ['luyen_khi', 'dau_gia'], desc: 'Đá khoáng mang sát khí kim hệ sắc bén của cổ kiếm.' },
  { id: 'w5_kt_hai_tinh_khoang', name: 'Lam Hải Tinh Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Địa', price: 340, minRealm: 3, regenDays: 14, regionIds: ['reg_th_quan_dao', 'reg_th_san_ho'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Tinh khoáng đáy biển không sợ nước ăn mòn.' },
  { id: 'w5_kt_tinh_ha_ngoc', name: 'Tinh Hà Ngọc Khoáng', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Thiên', price: 660, minRealm: 5, regenDays: 20, regionIds: ['reg_bh_co_tich', 'reg_th_tien_dao'], usageTags: ['luyen_khi', 'tran_phap', 'dau_gia'], desc: 'Ngọc thạch lấp lánh ánh sao, dùng khắc trận truyền tống cao cấp.' },
  { id: 'w5_kt_hon_don_nguyen_thach', name: 'Hỗn Độn Nguyên Thạch', type: 'khoang_thach', category: 'khoang_thach', rarity: 'Tiên', price: 1320, minRealm: 7, regenDays: 30, regionIds: ['reg_tk_cam_vuc', 'reg_th_vuc_sau'], usageTags: ['luyen_khi', 'tran_phap', 'dau_gia'], desc: 'Đá gốc mang khí tức hỗn độn sơ khai, nguyên liệu đúc tiên khí.' },

  // === 4. KIM LOẠI LUYỆN KHÍ (7) ===
  { id: 'w5_kl_thanh_dong_tinh', name: 'Thanh Đồng Linh Tinh', type: 'kim_loai', category: 'khoang_thach', rarity: 'Phàm', price: 26, minRealm: 0, regenDays: 5, regionIds: ['reg_dl_thach_coc', 'reg_dl_binh_nguyen'], usageTags: ['luyen_khi', 'che_tao'], desc: 'Đồng tinh dẻo dai, dùng rèn pháp khí sơ giai.' },
  { id: 'w5_kl_o_thiet_tinh', name: 'Ô Thiết Tinh Kim', type: 'kim_loai', category: 'khoang_thach', rarity: 'Hoàng', price: 78, minRealm: 1, regenDays: 8, regionIds: ['reg_dl_thach_coc', 'reg_tk_thiet_linh'], usageTags: ['luyen_khi', 'che_tao'], desc: 'Kim loại đen nặng trĩu, truyền dẫn linh lực kim hệ tốt.' },
  { id: 'w5_kl_bang_ngan_tinh', name: 'Băng Ngân Tinh', type: 'kim_loai', category: 'khoang_thach', rarity: 'Huyền', price: 175, minRealm: 2, regenDays: 11, regionIds: ['reg_bh_tuyet_son', 'reg_bh_han_coc'], usageTags: ['luyen_khi', 'dau_gia'], desc: 'Bạc lạnh phát ra sương trắng, khắc tinh của hỏa độc.' },
  { id: 'w5_kl_xich_kim_can', name: 'Xích Kim Đan Thiết', type: 'kim_loai', category: 'khoang_thach', rarity: 'Địa', price: 365, minRealm: 3, regenDays: 14, regionIds: ['reg_nv_hoa_son', 'reg_tk_thiet_linh'], usageTags: ['luyen_khi', 'che_tao'], desc: 'Thiết kim đỏ rực chịu được dị hỏa thiêu đốt.' },
  { id: 'w5_kl_huyen_loi_kim', name: 'Huyền Lôi Mẫu Kim', type: 'kim_loai', category: 'khoang_thach', rarity: 'Thiên', price: 710, minRealm: 4, regenDays: 18, regionIds: ['reg_tk_huyet_chien', 'reg_th_bao_phong'], usageTags: ['luyen_khi', 'dau_gia'], desc: 'Kim loại tôi luyện qua sấm sét tự nhiên, uy lực bén nhọn.' },
  { id: 'w5_kl_tinh_than_kim', name: 'Tinh Thần Thái Bạch Kim', type: 'kim_loai', category: 'khoang_thach', rarity: 'Thiên', price: 790, minRealm: 5, regenDays: 21, regionIds: ['reg_tk_kiem_khau', 'reg_bh_co_tich'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Kim loại hấp thu tinh quang vạn năm, cực phẩm rèn phi kiếm.' },
  { id: 'w5_kl_tien_thiet_mau', name: 'Cổ Tiên Thiết Mẫu', type: 'kim_loai', category: 'khoang_thach', rarity: 'Tiên', price: 1420, minRealm: 7, regenDays: 32, regionIds: ['reg_tk_cam_vuc', 'reg_bh_cam_bang'], usageTags: ['luyen_khi', 'dau_gia', 'nhiem_vu'], desc: 'Mảnh tiên thiết thất lạc từ thượng cổ đại chiến.' },

  // === 5. YÊU THÚ TÀI LIỆU (9) ===
  { id: 'w5_yt_bi_lang_xa', name: 'Da Huyết Lang', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Phàm', price: 25, minRealm: 0, regenDays: 4, regionIds: ['reg_dl_u_minh', 'reg_dl_binh_nguyen'], usageTags: ['luyen_khi', 'che_tao'], desc: 'Da sói dẻo dai kháng gió lạnh, may chiến giáp sơ cấp.' },
  { id: 'w5_yt_doc_nang_trung', name: 'Túi Độc Xích Hạt', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Hoàng', price: 66, minRealm: 1, regenDays: 6, regionIds: ['reg_nv_sa_mac', 'reg_nv_doc_chuong'], usageTags: ['luyen_dan', 'che_tao', 'nhiem_vu'], desc: 'Nọc độc bọ cạp đỏ, dùng luyện độc đan và phù lục ăn mòn.' },
  { id: 'w5_yt_bang_giap_phien', name: 'Phiến Giáp Băng Hùng', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Huyền', price: 165, minRealm: 2, regenDays: 9, regionIds: ['reg_bh_tuyet_son', 'reg_bh_bang_ho'], usageTags: ['luyen_khi', 'che_tao'], desc: 'Mảnh giáp xương gấu băng có khả năng giảm sát thương vật lý.' },
  { id: 'w5_yt_loi_dieu_vu', name: 'Lông Cánh Lôi Điêu', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Huyền', price: 185, minRealm: 2, regenDays: 10, regionIds: ['reg_dl_thanh_van', 'reg_th_bao_phong'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Lông chim chứa tĩnh điện nhẹ, tăng tốc phi hành và phù độn.' },
  { id: 'w5_yt_giao_long_can', name: 'Gân Giao Long Biển Sâu', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Địa', price: 375, minRealm: 3, regenDays: 14, regionIds: ['reg_th_quan_dao', 'reg_th_san_ho'], usageTags: ['luyen_khi', 'dau_gia'], desc: 'Gân yêu thú thủy tộc cực kỳ dai, dùng chế dây cung và pháp bảo.' },
  { id: 'w5_yt_hoa_ky_lan_giac', name: 'Sừng Xích Viêm Thú', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Địa', price: 390, minRealm: 4, regenDays: 15, regionIds: ['reg_nv_dung_nham', 'reg_nv_hoa_son'], usageTags: ['luyen_dan', 'luyen_khi'], desc: 'Sừng thú lửa nung chảy hàn băng, dược liệu chủ đạo đan hỏa.' },
  { id: 'w5_yt_ma_huyet_tinh', name: 'Tinh Huyết Ma Tướng', type: 'yeu_thu_lieu', category: 'yeu_dan', rarity: 'Thiên', price: 690, minRealm: 5, regenDays: 18, regionIds: ['reg_tk_huyet_chien', 'reg_nv_cam_hoa'], usageTags: ['luyen_dan', 'dau_gia', 'nhiem_vu'], desc: 'Tinh huyết cô đặc của ma vật cao giai, uy lực cực lớn.' },
  { id: 'w5_yt_phuong_vu_tan', name: 'Tàn Vũ Cổ Điểu', type: 'yeu_thu_lieu', category: 'khoang_thach', rarity: 'Thiên', price: 740, minRealm: 5, regenDays: 20, regionIds: ['reg_tk_kiem_khau', 'reg_th_tien_dao'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Chiếc lông tàn còn vương hỏa đạo thượng cổ.' },
  { id: 'w5_yt_co_long_lan', name: 'Vảy Thương Hải Cổ Long', type: 'yeu_thu_lieu', category: 'yeu_dan', rarity: 'Tiên', price: 1450, minRealm: 7, regenDays: 30, regionIds: ['reg_th_vuc_sau', 'reg_th_cam_hai'], usageTags: ['luyen_khi', 'dau_gia', 'nhiem_vu'], desc: 'Vảy rồng cổ bất hoại, bảo vật hàng đầu đúc giáp tiên.' },

  // === 6. LINH THỦY (7) ===
  { id: 'w5_ly_suong_tuyen_thuy', name: 'Thanh Tuyền Linh Thủy', type: 'linh_thuy', category: 'linh_thao', rarity: 'Phàm', price: 24, minRealm: 0, regenDays: 4, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_thanh_van'], usageTags: ['luyen_dan', 'dong_phu'], desc: 'Nước suối đầu nguồn ngọt lành, tăng tỷ lệ thành đan.' },
  { id: 'w5_ly_nguyet_hoa_lo', name: 'Nguyệt Hoa Lộ', type: 'linh_thuy', category: 'linh_thao', rarity: 'Hoàng', price: 74, minRealm: 1, regenDays: 7, regionIds: ['reg_dl_u_minh', 'reg_dl_co_phai'], usageTags: ['luyen_dan', 'dong_phu'], desc: 'Sương đêm tụ dưới trăng tròn, tưới linh điền cực tốt.' },
  { id: 'w5_ly_huyen_bang_tuy', name: 'Huyền Băng Tủy Thủy', type: 'linh_thuy', category: 'linh_thao', rarity: 'Huyền', price: 180, minRealm: 2, regenDays: 11, regionIds: ['reg_bh_bang_ho', 'reg_bh_han_coc'], usageTags: ['luyen_dan', 'tran_phap'], desc: 'Tinh hoa băng tuyền ngàn năm, dập tắt tâm hỏa khi đột phá.' },
  { id: 'w5_ly_tu_loi_thuy', name: 'Tử Lôi Thần Thủy', type: 'linh_thuy', category: 'linh_thao', rarity: 'Địa', price: 360, minRealm: 3, regenDays: 14, regionIds: ['reg_th_bao_phong', 'reg_tk_huyet_chien'], usageTags: ['luyen_dan', 'luyen_khi'], desc: 'Nước mưa hứng trong lôi vân, mang tinh lực tôi thể.' },
  { id: 'w5_ly_bich_hai_tuy', name: 'Bích Hải Linh Tủy', type: 'linh_thuy', category: 'linh_thao', rarity: 'Địa', price: 385, minRealm: 4, regenDays: 15, regionIds: ['reg_th_san_ho', 'reg_th_quan_dao'], usageTags: ['luyen_dan', 'dong_phu'], desc: 'Linh thủy tinh khiết dưới đáy rạn san hô cổ.' },
  { id: 'w5_ly_cam_lo_tien_thuy', name: 'Cam Lộ Ngọc Dịch', type: 'linh_thuy', category: 'linh_thao', rarity: 'Thiên', price: 760, minRealm: 5, regenDays: 22, regionIds: ['reg_th_tien_dao', 'reg_dl_co_phai'], usageTags: ['luyen_dan', 'dau_gia'], desc: 'Ngọc dịch hội tụ linh khí thiên địa, hồi phục thương thế nặng.' },
  { id: 'w5_ly_nhat_nguyen_trong_thuy', name: 'Nhất Nguyên Trọng Thủy', type: 'linh_thuy', category: 'khoang_thach', rarity: 'Tiên', price: 1380, minRealm: 7, regenDays: 30, regionIds: ['reg_th_vuc_sau', 'reg_bh_cam_bang'], usageTags: ['luyen_khi', 'tran_phap', 'dau_gia'], desc: 'Một giọt nặng tựa sơn nhạc, chí bảo luyện trận thủy hệ.' },

  // === 7. LINH MỘC (7) ===
  { id: 'w5_lm_thanh_tung_moc', name: 'Thanh Tùng Linh Mộc', type: 'linh_moc', category: 'khoang_thach', rarity: 'Phàm', price: 22, minRealm: 0, regenDays: 5, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_thanh_van'], usageTags: ['tran_phap', 'dong_phu', 'che_tao'], desc: 'Gỗ thông linh khí thơm nhẹ, làm khung phù và trụ động phủ.' },
  { id: 'w5_lm_thiet_moc_tam', name: 'Thiết Mộc Tâm', type: 'linh_moc', category: 'khoang_thach', rarity: 'Hoàng', price: 68, minRealm: 1, regenDays: 7, regionIds: ['reg_dl_u_minh', 'reg_dl_thach_coc'], usageTags: ['luyen_khi', 'dong_phu'], desc: 'Lõi cây cứng như thép, chịu va đập bền bỉ.' },
  { id: 'w5_lm_duong_lieu_chi', name: 'Dương Liễu Thần Chi', type: 'linh_moc', category: 'khoang_thach', rarity: 'Huyền', price: 170, minRealm: 2, regenDays: 10, regionIds: ['reg_dl_co_phai', 'reg_nv_doc_chuong'], usageTags: ['tran_phap', 'che_tao'], desc: 'Cành liễu dẻo dai tích tụ sinh cơ, thích hợp làm trận kỳ.' },
  { id: 'w5_lm_han_sam_moc', name: 'Hàn Sâm Cổ Mộc', type: 'linh_moc', category: 'khoang_thach', rarity: 'Địa', price: 325, minRealm: 3, regenDays: 14, regionIds: ['reg_bh_tuyet_son', 'reg_bh_co_tich'], usageTags: ['luyen_khi', 'dong_phu'], desc: 'Gỗ cổ thụ băng nguyên ngàn năm không mục nát.' },
  { id: 'w5_lm_phu_tang_chi', name: 'Xích Tang Linh Mộc', type: 'linh_moc', category: 'khoang_thach', rarity: 'Địa', price: 350, minRealm: 3, regenDays: 15, regionIds: ['reg_nv_hoa_son', 'reg_nv_co_dien'], usageTags: ['luyen_khi', 'tran_phap'], desc: 'Gỗ dâu lửa chứa nhiệt ý bền vững, tuyệt hảo chế đan lô.' },
  { id: 'w5_lm_loi_kich_moc', name: 'Lôi Kích Đào Mộc', type: 'linh_moc', category: 'khoang_thach', rarity: 'Thiên', price: 640, minRealm: 4, regenDays: 19, regionIds: ['reg_tk_kiem_khau', 'reg_th_bao_phong'], usageTags: ['tran_phap', 'che_tao', 'dau_gia'], desc: 'Gỗ cây bị thiên lôi đánh trúng mà vẫn sống, khắc chế tà ma.' },
  { id: 'w5_lm_the_gioi_thu_diep', name: 'Thụ Diệp Cổ Mộc', type: 'linh_moc', category: 'linh_thao', rarity: 'Tiên', price: 1260, minRealm: 6, regenDays: 28, regionIds: ['reg_th_tien_dao', 'reg_dl_co_phai'], usageTags: ['tran_phap', 'dong_phu', 'dau_gia'], desc: 'Lá cổ thụ mang theo quy tắc sinh trưởng của trời đất.' },

  // === 8. DỊ HỎA (6) ===
  { id: 'w5_dh_dia_mach_tinh_hoa', name: 'Địa Mạch Hỏa Chủng', type: 'di_hoa', category: 'khoang_thach', rarity: 'Hoàng', price: 95, minRealm: 1, regenDays: 10, regionIds: ['reg_nv_hoa_son', 'reg_nv_sa_mac'], usageTags: ['luyen_dan', 'luyen_khi'], desc: 'Mầm lửa từ mạch đất sâu, tăng nhiệt ổn định cho lò đan.' },
  { id: 'w5_dh_thanh_lien_tinh_hoa', name: 'Thanh Liên Hỏa Tủy', type: 'di_hoa', category: 'khoang_thach', rarity: 'Huyền', price: 240, minRealm: 2, regenDays: 14, regionIds: ['reg_nv_dung_nham', 'reg_nv_co_dien'], usageTags: ['luyen_dan', 'luyen_khi', 'dau_gia'], desc: 'Ngọn lửa xanh như cánh sen, thanh lọc tạp chất rất tốt.' },
  { id: 'w5_dh_han_bang_di_hoa', name: 'Âm Hàn Băng Diễm', type: 'di_hoa', category: 'khoang_thach', rarity: 'Địa', price: 460, minRealm: 3, regenDays: 18, regionIds: ['reg_bh_cam_bang', 'reg_bh_bang_ho'], usageTags: ['luyen_dan', 'luyen_khi', 'dau_gia'], desc: 'Ngọn lửa lạnh buốt xương tủy, kỳ vật giữa Nam Viêm và Bắc Huyền.' },
  { id: 'w5_dh_u_minh_quy_hoa', name: 'U Minh Quỷ Hỏa', type: 'di_hoa', category: 'khoang_thach', rarity: 'Địa', price: 490, minRealm: 4, regenDays: 19, regionIds: ['reg_nv_doc_chuong', 'reg_tk_huyet_chien'], usageTags: ['luyen_dan', 'tran_phap'], desc: 'Hỏa diễm ám hệ thiêu đốt thần hồn kẻ địch.' },
  { id: 'w5_dh_kim_o_tan_diem', name: 'Kim Ô Tàn Diễm', type: 'di_hoa', category: 'khoang_thach', rarity: 'Thiên', price: 920, minRealm: 5, regenDays: 25, regionIds: ['reg_nv_cam_hoa', 'reg_nv_dung_nham'], usageTags: ['luyen_dan', 'luyen_khi', 'dau_gia'], desc: 'Tia lửa thái dương truyền thuyết, uy lực kinh thiên.' },
  { id: 'w5_dh_thai_so_than_hoa', name: 'Thái Sơ Thần Hỏa', type: 'di_hoa', category: 'khoang_thach', rarity: 'Tiên', price: 1650, minRealm: 7, regenDays: 35, regionIds: ['reg_nv_cam_hoa', 'reg_th_vuc_sau'], usageTags: ['luyen_dan', 'luyen_khi', 'dau_gia'], desc: 'Thần hỏa khai thiên tích địa, có thể luyện chế tiên đan.' },

  // === 9. LINH TINH (7) ===
  { id: 'w5_li_ha_linh_tinh', name: 'Thanh Mộc Linh Tinh', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Phàm', price: 32, minRealm: 0, regenDays: 6, regionIds: ['reg_dl_binh_nguyen', 'reg_dl_u_minh'], usageTags: ['tran_phap', 'dong_phu', 'nhiem_vu'], desc: 'Tinh thể linh khí mộc hệ ngưng tụ dưới gốc cây cổ.' },
  { id: 'w5_li_han_tinh', name: 'Hàn Băng Linh Tinh', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Hoàng', price: 88, minRealm: 1, regenDays: 8, regionIds: ['reg_bh_bang_ho', 'reg_bh_han_coc'], usageTags: ['tran_phap', 'dong_phu'], desc: 'Nguồn năng lượng sạch duy trì trận pháp băng hệ.' },
  { id: 'w5_li_xich_tinh', name: 'Xích Viêm Linh Tinh', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Huyền', price: 195, minRealm: 2, regenDays: 11, regionIds: ['reg_nv_hoa_son', 'reg_nv_sa_mac'], usageTags: ['tran_phap', 'luyen_khi'], desc: 'Tinh thạch đỏ rực tỏa nhiệt, dùng nạp năng lượng hỏa trận.' },
  { id: 'w5_li_kim_cuong_tinh', name: 'Canh Kim Linh Tinh', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Địa', price: 380, minRealm: 3, regenDays: 14, regionIds: ['reg_tk_kiem_khau', 'reg_tk_thiet_linh'], usageTags: ['tran_phap', 'luyen_khi'], desc: 'Tinh thạch kim hệ cô đặc sắc bén.' },
  { id: 'w5_li_loi_tinh', name: 'Tử Lôi Linh Tinh', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Địa', price: 410, minRealm: 4, regenDays: 15, regionIds: ['reg_th_bao_phong', 'reg_tk_huyet_chien'], usageTags: ['tran_phap', 'dau_gia'], desc: 'Lõi tinh lôi điện nạp cho đại trận hộ sơn.' },
  { id: 'w5_li_hai_hon_tinh', name: 'Thương Hải Tinh Hạch', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Thiên', price: 820, minRealm: 5, regenDays: 22, regionIds: ['reg_th_san_ho', 'reg_th_vuc_sau'], usageTags: ['tran_phap', 'dau_gia'], desc: 'Tinh hạch đáy biển tỏa hào quang lam thẳm.' },
  { id: 'w5_li_tien_gioi_linh_tinh', name: 'Cửu Thiên Tiên Tinh', type: 'linh_tinh', category: 'khoang_thach', rarity: 'Tiên', price: 1520, minRealm: 7, regenDays: 32, regionIds: ['reg_th_tien_dao', 'reg_tk_cam_vuc'], usageTags: ['tran_phap', 'dong_phu', 'dau_gia'], desc: 'Linh tinh chứa tiên linh khí thuần khiết bậc nhất.' },

  // === 10. TÀI LIỆU CỔ (7) ===
  { id: 'w5_tl_tan_bi_phu', name: 'Tàn Phiến Đá Cổ', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Hoàng', price: 84, minRealm: 1, regenDays: 9, regionIds: ['reg_dl_co_phai', 'reg_bh_co_tich'], usageTags: ['tran_phap', 'nhiem_vu', 'dau_gia'], desc: 'Mảnh đá khắc đạo văn mờ nhạt của cổ tông đã mất.' },
  { id: 'w5_tl_dong_gian_co', name: 'Độc Mộc Cổ Giản', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Hoàng', price: 96, minRealm: 1, regenDays: 10, regionIds: ['reg_dl_co_phai', 'reg_nv_co_dien'], usageTags: ['che_tao', 'nhiem_vu'], desc: 'Thẻ gỗ ghi chép phương thuốc và trận đồ cổ xưa.' },
  { id: 'w5_tl_bang_bia_manh', name: 'Mảnh Bia Bắc Huyền', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Huyền', price: 210, minRealm: 2, regenDays: 13, regionIds: ['reg_bh_co_tich', 'reg_bh_han_coc'], usageTags: ['tran_phap', 'nhiem_vu', 'dau_gia'], desc: 'Bia băng khắc bí pháp trấn áp tâm ma thượng cổ.' },
  { id: 'w5_tl_hoa_van_thach', name: 'Mảnh Hỏa Văn Cổ Bích', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Địa', price: 420, minRealm: 3, regenDays: 16, regionIds: ['reg_nv_co_dien', 'reg_nv_cam_hoa'], usageTags: ['luyen_dan', 'nhiem_vu'], desc: 'Mảnh tường đền cổ lưu giữ bí truyền luyện khí.' },
  { id: 'w5_tl_kiem_bi_tan_van', name: 'Kiếm Bi Tàn Văn', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Địa', price: 455, minRealm: 4, regenDays: 18, regionIds: ['reg_tk_kiem_khau', 'reg_tk_huyet_chien'], usageTags: ['luyen_khi', 'nhiem_vu', 'dau_gia'], desc: 'Tàn bia lưu lại kiếm ý của cổ kiếm tiên.' },
  { id: 'w5_tl_hai_do_co', name: 'Hải Đồ Thượng Cổ', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Thiên', price: 860, minRealm: 5, regenDays: 24, regionIds: ['reg_th_quan_dao', 'reg_th_tien_dao'], usageTags: ['nhiem_vu', 'dau_gia'], desc: 'Bản đồ da giao long chỉ dẫn lối vào các cấm địa biển sâu.' },
  { id: 'w5_tl_tien_kinh_tan_quyen', name: 'Tiên Kinh Tàn Quyển', type: 'tai_lieu_co', category: 'di_vat', rarity: 'Tiên', price: 1580, minRealm: 7, regenDays: 35, regionIds: ['reg_th_tien_dao', 'reg_bh_cam_bang'], usageTags: ['che_tao', 'dau_gia', 'nhiem_vu'], desc: 'Trang kinh bằng ngọc vàng ẩn chứa chân lý phi thăng.' },

  // === 11. NGUYÊN LIỆU HIẾM (7) ===
  { id: 'w5_nl_hu_khong_thiet', name: 'Hư Không Tinh Sa', type: 'nguyen_lieu_hiem', category: 'khoang_thach', rarity: 'Huyền', price: 230, minRealm: 2, regenDays: 14, regionIds: ['reg_bh_co_tich', 'reg_tk_cam_vuc'], usageTags: ['luyen_khi', 'tran_phap', 'dau_gia'], desc: 'Cát bạc óng ánh dùng chế túi trữ vật và trận truyền tống.' },
  { id: 'w5_nl_thien_thach_tuy', name: 'Thiên Ngoại Vẫn Tinh', type: 'nguyen_lieu_hiem', category: 'khoang_thach', rarity: 'Địa', price: 480, minRealm: 4, regenDays: 18, regionIds: ['reg_tk_kiem_khau', 'reg_nv_sa_mac'], usageTags: ['luyen_khi', 'dau_gia'], desc: 'Mảnh thiên thạch rơi xuống từ vực ngoại tinh không.' },
  { id: 'w5_nl_long_hon_thach', name: 'Long Hồn Thạch', type: 'nguyen_lieu_hiem', category: 'yeu_dan', rarity: 'Thiên', price: 890, minRealm: 5, regenDays: 24, regionIds: ['reg_th_vuc_sau', 'reg_th_san_ho'], usageTags: ['luyen_dan', 'luyen_khi', 'dau_gia'], desc: 'Đá lưu giữ tàn hồn long tộc cổ đại.' },
  { id: 'w5_nl_thai_at_ngoc_lo', name: 'Thái Ất Huyền Châu', type: 'nguyen_lieu_hiem', category: 'khoang_thach', rarity: 'Thiên', price: 960, minRealm: 5, regenDays: 25, regionIds: ['reg_th_cam_hai', 'reg_bh_cam_bang'], usageTags: ['luyen_dan', 'tran_phap', 'dau_gia'], desc: 'Châu ngọc thiên địa sinh thành trăm năm mới hiện thế.' },
  { id: 'w5_nl_luan_hoi_hoa', name: 'Luân Hồi Liên Tử', type: 'nguyen_lieu_hiem', category: 'linh_thao', rarity: 'Tiên', price: 1480, minRealm: 6, regenDays: 30, regionIds: ['reg_nv_cam_hoa', 'reg_tk_cam_vuc'], usageTags: ['luyen_dan', 'dau_gia', 'nhiem_vu'], desc: 'Hạt sen luân hồi trợ giúp tái tạo đạo cơ bị tổn thương.' },
  { id: 'w5_nl_van_dao_thach', name: 'Vạn Đạo Cảm Ngộ Thạch', type: 'nguyen_lieu_hiem', category: 'di_vat', rarity: 'Tiên', price: 1620, minRealm: 7, regenDays: 34, regionIds: ['reg_th_tien_dao', 'reg_tk_cam_vuc'], usageTags: ['tran_phap', 'dau_gia', 'nhiem_vu'], desc: 'Linh thạch ngàn năm thấm nhuần đại đạo chi ý.' },
  { id: 'w5_nl_tien_van_ngoc', name: 'Tiên Văn Cổ Ngọc', type: 'nguyen_lieu_hiem', category: 'di_vat', rarity: 'Tiên', price: 1750, minRealm: 8, regenDays: 38, regionIds: ['reg_th_cam_hai', 'reg_th_tien_dao'], usageTags: ['luyen_khi', 'tran_phap', 'dau_gia'], desc: 'Cổ ngọc khắc trọn vẹn một đạo tiên văn hoàn chỉnh.' },
];

export const WORLD_RESOURCES_5D: ItemDef[] = RAW_RESOURCES.map((r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  rarity: r.rarity,
  price: r.price,
  description: r.desc,
  resourceMeta: {
    resourceType: r.type,
    regionIds: r.regionIds,
    minRealm: r.minRealm,
    regenDays: r.regenDays,
    usageTags: r.usageTags,
  },
}));

export const WORLD_RESOURCE_MAP_5D = Object.fromEntries(
  WORLD_RESOURCES_5D.map((item) => [item.id, item])
);
