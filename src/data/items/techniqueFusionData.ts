// ============================================================================
// STAGE 11.4 EXTENDED REFORGE – TECHNIQUE FUSION RECIPES (DUNG HỢP CÔNG PHÁP)
// Pure data only (zero engine/component imports per SR01b).
// 5 canonical inheritance fusion families:
//   1. Ngũ Hành Quy Nguyên Kinh (Kim + Mộc + Thủy + Hỏa + Thổ)
//   2. Lôi Phong Cực Đạo Kinh (Lôi + Phong)
//   3. Huyền Băng Bích Hải Kinh (Băng + Thủy)
//   4. Thái Cực Quang Ám Kinh (Quang + Ám)
//   5. Âm Dương Luân Chuyển Quyết (Hỏa Chí Dương + Thủy Chí Âm)
// ============================================================================

import type { TechniqueFusionRecipe } from '../../types/game';

export const TECHNIQUE_FUSION_RECIPES: TechniqueFusionRecipe[] = [
  {
    id: 'fusion_ngu_hanh_quy_nguyen',
    familyId: 'ngu_hanh_quy_nguyen',
    name: 'Dung hợp Ngũ Hành Quy Nguyên Kinh',
    description:
      'Hợp nhất năm bộ công pháp Kim · Mộc · Thủy · Hỏa · Thổ thuộc nhánh Ngũ Hành đã đạt Viên Mãn thành chí điển dung hòa ngũ khí.',
    lore: 'Tương truyền Ngũ Hành Tán Nhân từng luyện đủ năm bộ công pháp tương ứng rồi nghịch chuyển luân hồi ngũ hành trong đan điền, khai sáng ra Ngũ Hành Quy Nguyên Kinh.',
    componentTechniqueIds: [
      'tx_fusion_nh_kim',
      'tx_fusion_nh_moc',
      'tx_fusion_nh_thuy',
      'tx_fusion_nh_hoa',
      'tx_fusion_nh_tho',
    ],
    resultTechniqueId: 'tech_fused_ngu_hanh_quy_nguyen',
    minRealm: 1,
    stoneCost: 650,
    requiredItems: [{ itemId: 'bt_ngu_hanh_lo', qty: 2 }],
    previewTraits: [
      'Hỗ trợ cả 5 hệ Ngũ Hành (Kim/Mộc/Thủy/Hỏa/Thổ) không xung khắc',
      'Truyền thừa tối đa: Độ Kiếp (Cảnh giới 8) · Bắt đầu dùng từ Luyện Khí',
      'Kế thừa toàn bộ công pháp nhánh và chiêu thức đã lĩnh ngộ',
    ],
  },
  {
    id: 'fusion_loi_phong_cuc_dao',
    familyId: 'loi_phong_cuc_dao',
    name: 'Dung hợp Lôi Phong Cực Đạo Kinh',
    description:
      'Dung hợp Lôi Minh Ngự Khí Quyết và Tật Phong Tụ Linh Quyết ở cảnh giới Viên Mãn, sinh ra Lôi Phong song hành cực tốc.',
    lore: 'Phong trợ Lôi thế, Lôi dẫn Phong uy. Khi cả hai luồng chân khí dung nhập một mạch, tốc độ hành công và thân pháp đều vượt xa đơn hệ.',
    componentTechniqueIds: ['tx_fusion_lp_loi', 'tx_fusion_lp_phong'],
    resultTechniqueId: 'tech_fused_loi_phong_cuc_dao',
    minRealm: 1,
    stoneCost: 420,
    requiredItems: [
      { itemId: 'loi_kim', qty: 2 },
      { itemId: 'yeu_dan_1', qty: 3 },
    ],
    previewTraits: [
      'Tương hợp đồng thời linh căn hệ Lôi và hệ Phong',
      'Truyền thừa tối đa: Độ Kiếp (Cảnh giới 8) · Bắt đầu dùng từ Luyện Khí',
      'Tăng tốc độ, né tránh và bạo kích khi vận chuyển lôi phong',
    ],
  },
  {
    id: 'fusion_huyen_bang_bich_hai',
    familyId: 'huyen_bang_bich_hai',
    name: 'Dung hợp Huyền Băng Bích Hải Kinh',
    description:
      'Kết tinh Thủy mạch triều tịch cùng Huyền Băng hàn ý thành một bộ tâm pháp công thủ toàn diện.',
    lore: 'Biển biếc ngưng sương, băng tâm bất động. Kẻ tu tập không chỉ hóa giải xung đột thủy-hàn mà còn tích tụ linh lực thâm hậu như hải triều.',
    componentTechniqueIds: ['tx_fusion_hb_bang', 'tx_fusion_hb_thuy'],
    resultTechniqueId: 'tech_fused_huyen_bang_bich_hai',
    minRealm: 1,
    stoneCost: 420,
    requiredItems: [
      { itemId: 'han_ngoc', qty: 2 },
      { itemId: 'yeu_dan_1', qty: 3 },
    ],
    previewTraits: [
      'Tương hợp đồng thời linh căn hệ Băng và hệ Thủy',
      'Truyền thừa tối đa: Độ Kiếp (Cảnh giới 8) · Bắt đầu dùng từ Luyện Khí',
      'Gia tăng mạnh linh lực tối đa, phòng ngự và kháng nguyên tố',
    ],
  },
  {
    id: 'fusion_thai_cuc_quang_am',
    familyId: 'thai_cuc_quang_am',
    name: 'Dung hợp Thái Cực Quang Ám Kinh',
    description:
      'Giao hòa Thái Dương Minh Chiếu Quyết và Thái Âm U Ảnh Quyết thành Thái Cực lưỡng nghi cân bằng tuyệt đối.',
    lore: 'Quang cực sinh Ám, Ám cực phản Quang. Duy chỉ tu sĩ thấu triệt cả hai cực mới có thể dung hợp thành vô thượng Thái Cực đạo điển.',
    componentTechniqueIds: ['tx_fusion_qa_quang', 'tx_fusion_qa_am'],
    resultTechniqueId: 'tech_fused_thai_cuc_quang_am',
    minRealm: 2,
    stoneCost: 780,
    requiredItems: [
      { itemId: 'ngoc_gian_thai_co', qty: 2 },
      { itemId: 'bt_thien_hon_thao', qty: 2 },
    ],
    previewTraits: [
      'Tương hợp đồng thời linh căn hệ Quang và hệ Ám',
      'Truyền thừa tối đa: Đăng Tiên (Cảnh giới 9) · Bắt đầu dùng từ Luyện Khí',
      'Cân bằng công-thủ, tăng ngộ đạo và xuyên kháng pháp thuật',
    ],
  },
  {
    id: 'fusion_am_duong_luan_chuyen',
    familyId: 'am_duong_luan_chuyen',
    name: 'Dung hợp Âm Dương Luân Chuyển Quyết',
    description:
      'Điều hòa Thủy-Hỏa vốn tương khắc thành vòng xoáy Âm Dương sinh khắc tuần hoàn bất tận.',
    lore: 'Thủy Hỏa vốn bất dung, nhưng dưới Âm Dương luân chuyển lại sinh ra thái cực linh khí cuồn cuộn không dứt.',
    componentTechniqueIds: ['tx_fusion_ad_hoa', 'tx_fusion_ad_thuy'],
    resultTechniqueId: 'tech_fused_am_duong_luan_chuyen',
    minRealm: 1,
    stoneCost: 480,
    requiredItems: [
      { itemId: 'bt_hoa_anh_ngoc', qty: 1 },
      { itemId: 'han_ngoc', qty: 2 },
    ],
    previewTraits: [
      'Tương hợp đồng thời linh căn Hỏa và Thủy mà không bị phản phệ tương khắc',
      'Truyền thừa tối đa: Độ Kiếp (Cảnh giới 8) · Bắt đầu dùng từ Luyện Khí',
      'Tăng ổn định căn cơ, hồi phục và tỷ lệ đột phá nhẹ',
    ],
  },
];

export const TECHNIQUE_FUSION_RECIPE_MAP: Record<string, TechniqueFusionRecipe> = Object.fromEntries(
  TECHNIQUE_FUSION_RECIPES.map((r) => [r.id, r])
);

export const FUSION_FAMILY_LABELS: Record<string, string> = {
  ngu_hanh_quy_nguyen: 'Nhánh Ngũ Hành Quy Nguyên',
  loi_phong_cuc_dao: 'Nhánh Lôi Phong Cực Đạo',
  huyen_bang_bich_hai: 'Nhánh Huyền Băng Bích Hải',
  thai_cuc_quang_am: 'Nhánh Thái Cực Quang Ám',
  am_duong_luan_chuyen: 'Nhánh Âm Dương Luân Chuyển',
};
