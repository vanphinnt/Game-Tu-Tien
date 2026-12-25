// ============================================================================
// STAGE 11.4 – PURE DATA CONFIG FOR TECHNIQUE CLASSIFICATION & REALM CAPS
// Zero engine/component imports to maintain strict layer boundaries (SR01b).
// ============================================================================

import type { InheritanceTier, TechniqueDef, TechniqueKind } from '../../types/game';

export const INHERITANCE_TIER_META: Record<
  InheritanceTier,
  { label: string; shortLabel: string; color: string; description: string }
> = {
  nhap_mon: {
    label: 'Công pháp Nhập Môn',
    shortLabel: 'Nhập môn',
    color: '#b8ad9b',
    description: 'Tâm pháp cơ bản phổ biến cho người mới nhập đạo.',
  },
  pho_thong: {
    label: 'Công pháp Phổ Thông',
    shortLabel: 'Phổ thông',
    color: '#eab308',
    description: 'Công pháp lưu truyền tại phường thị, gia tộc và tiểu tông môn.',
  },
  tinh_anh: {
    label: 'Công pháp Tinh Anh',
    shortLabel: 'Tinh anh',
    color: '#2dd4bf',
    description: 'Nội môn chân truyền, hỗ trợ tu sĩ tiến tới trung kỳ đạo lộ.',
  },
  cao_cap: {
    label: 'Công pháp Cao Cấp',
    shortLabel: 'Cao cấp',
    color: '#38bdf8',
    description: 'Bí điển trấn điện, chỉ tìm thấy ở đại tông môn, bí cảnh hoặc đấu giá lớn.',
  },
  co_truyen_thua: {
    label: 'Truyền Thừa Cổ',
    shortLabel: 'Truyền thừa cổ',
    color: '#fb923c',
    description: 'Di sản thượng cổ từ di tích, động phủ tiền nhân và Boss cổ đại.',
  },
  tien_cap: {
    label: 'Tiên Cấp Truyền Thừa',
    shortLabel: 'Tiên cấp',
    color: '#fde68a',
    description: 'Chí tôn đạo điển đủ dẫn lối phá toái hư không, Đăng Tiên.',
  },
};

export const TECHNIQUE_KIND_LABEL: Record<TechniqueKind, string> = {
  cultivation: 'Công pháp tu luyện',
  combat: 'Công pháp chiến đấu',
  secret_art: 'Bí thuật',
};

const EXPLICIT_TECHNIQUE_MAX_REALM: Record<string, number> = {
  // Core 7
  dan_khi_quyet: 1, // Starter: Luyện Khí -> Trúc Cơ viên mãn (KHÔNG thể đột phá Kim Đan!)
  thanh_van_kiem_quyet: 4, // Thanh Vân Tông kiếm pháp -> Hóa Thần
  truong_xuan_cong: 4, // Dưỡng sinh mộc hệ -> Hóa Thần
  chu_tuoc_chan_kinh: 6, // Tàn quyển Chu Tước -> Hợp Thể
  cuu_tieu_loi_phap: 8, // Cửu Tiêu Ngự Lôi -> Độ Kiếp
  thai_co_hon_don_quyet: 9, // Thái Cổ Hỗn Độn -> Đăng Tiên
  van_kiem_quy_nhat_quyet: 9, // Kiếm điển chí cao -> Đăng Tiên

  // Phase 5 (20)
  p5_tu_linh_tam_phap: 2, // Hoàng: Kim Đan
  p5_luu_van_bo: 2, // Hoàng thân pháp: Kim Đan
  p5_chien_than_quyet: 3, // Huyền chiến đấu: Nguyên Anh
  p5_kim_cang_the: 4, // Huyền luyện thể: Hóa Thần
  p5_ngu_thu_bao_dien: 3, // Huyền ngự thú: Nguyên Anh
  p5_dan_dao_chan_giai: 4, // Huyền đan đạo: Hóa Thần
  p5_huyen_bang_phong_an: 3, // Huyền khống chế: Nguyên Anh
  p5_dai_dien_than_hon: 5, // Địa thần hồn: Luyện Hư
  p5_huyen_kiem_quyet: 5, // Địa kiếm quyết: Luyện Hư
  p5_tu_la_dao: 5, // Địa đao quyết: Luyện Hư
  p5_tran_dao_thien_thu: 6, // Địa trận đạo: Hợp Thể
  p5_huyet_linh_cam_thuat: 5, // Bí thuật cấm kỵ: Luyện Hư
  p5_thien_hoa_luyen_tam: 5, // Địa tu luyện: Luyện Hư
  p5_bang_phach_than_quyet: 5, // Địa khống chế: Luyện Hư
  p5_u_minh_than_thuat: 5, // Địa thân pháp: Luyện Hư
  p5_loi_dinh_thien_ton: 7, // Thiên chiến đấu: Đại Thừa
  p5_thanh_moc_truong_sinh: 8, // Thiên tu luyện: Độ Kiếp
  p5_thien_dao_hoa_giai: 8, // Bí thuật Thiên Đạo: Độ Kiếp
  p5_thai_co_than_ma_the: 8, // Thiên luyện thể: Độ Kiếp
  p5_hon_don_tien_kinh: 9, // Tiên cấp chí tôn: Đăng Tiên

  // Stage 9 Hóa Thần (5)
  tech_s9_hoa_than_loi_quyet: 7,
  tech_s9_hoa_than_kiem_tam: 7,
  tech_s9_hoa_than_bang_than: 7,
  tech_s9_hoa_than_hoa_nguyen: 7,
  tech_s9_hoa_than_moc_sinh: 6,
};

const EXPLICIT_TECHNIQUE_KIND: Record<string, TechniqueKind> = {
  dan_khi_quyet: 'cultivation',
  thanh_van_kiem_quyet: 'combat',
  truong_xuan_cong: 'cultivation',
  chu_tuoc_chan_kinh: 'cultivation',
  cuu_tieu_loi_phap: 'cultivation',
  thai_co_hon_don_quyet: 'cultivation',
  van_kiem_quy_nhat_quyet: 'cultivation',
  p5_tu_linh_tam_phap: 'cultivation',
  p5_chien_than_quyet: 'combat',
  p5_kim_cang_the: 'combat',
  p5_dai_dien_than_hon: 'cultivation',
  p5_luu_van_bo: 'combat',
  p5_huyen_kiem_quyet: 'combat',
  p5_tu_la_dao: 'combat',
  p5_ngu_thu_bao_dien: 'combat',
  p5_tran_dao_thien_thu: 'cultivation',
  p5_dan_dao_chan_giai: 'cultivation',
  p5_huyen_bang_phong_an: 'combat',
  p5_huyet_linh_cam_thuat: 'secret_art',
  p5_loi_dinh_thien_ton: 'combat',
  p5_thien_hoa_luyen_tam: 'cultivation',
  p5_thanh_moc_truong_sinh: 'cultivation',
  p5_bang_phach_than_quyet: 'combat',
  p5_thien_dao_hoa_giai: 'secret_art',
  p5_thai_co_than_ma_the: 'combat',
  p5_u_minh_than_thuat: 'combat',
  p5_hon_don_tien_kinh: 'cultivation',
  tech_s9_hoa_than_loi_quyet: 'cultivation',
  tech_s9_hoa_than_kiem_tam: 'combat',
  tech_s9_hoa_than_bang_than: 'cultivation',
  tech_s9_hoa_than_hoa_nguyen: 'cultivation',
  tech_s9_hoa_than_moc_sinh: 'cultivation',
};

export function inferTechniqueKind(
  tech: Pick<TechniqueDef, 'id' | 'role' | 'categoryTag' | 'techniqueKind'>
): TechniqueKind {
  if (tech.techniqueKind) return tech.techniqueKind;
  if (EXPLICIT_TECHNIQUE_KIND[tech.id]) return EXPLICIT_TECHNIQUE_KIND[tech.id];
  if (tech.role === 'bi_thuat' || tech.categoryTag === 'cam_ky') return 'secret_art';
  if (
    tech.categoryTag === 'chien_dau' ||
    tech.categoryTag === 'kiem_quyet' ||
    tech.categoryTag === 'dao_quyet' ||
    tech.categoryTag === 'than_phap' ||
    tech.categoryTag === 'luyen_the' ||
    tech.categoryTag === 'khong_che' ||
    tech.categoryTag === 'ngu_thu'
  ) {
    return 'combat';
  }
  return 'cultivation';
}

export function inferMaxCultivationRealmIndex(
  tech: Pick<TechniqueDef, 'id' | 'gradeTier' | 'grade' | 'rarity' | 'minRealm' | 'maxCultivationRealmIndex'>
): number {
  if (typeof tech.maxCultivationRealmIndex === 'number' && Number.isFinite(tech.maxCultivationRealmIndex)) {
    return Math.max(0, Math.min(9, Math.round(tech.maxCultivationRealmIndex)));
  }
  if (EXPLICIT_TECHNIQUE_MAX_REALM[tech.id] !== undefined) {
    return EXPLICIT_TECHNIQUE_MAX_REALM[tech.id];
  }
  const isVariant1 = tech.id.startsWith('tx_') && tech.id.endsWith('_2');
  const tier = tech.gradeTier ?? tech.grade ?? 'pham';
  switch (tier) {
    case 'pham':
      return isVariant1 ? 2 : 1; // Trúc Cơ / Kim Đan
    case 'hoang':
      return isVariant1 ? 3 : 2; // Kim Đan / Nguyên Anh
    case 'huyen':
      return isVariant1 ? 4 : 3; // Nguyên Anh / Hóa Thần
    case 'dia':
      return isVariant1 ? 6 : 5; // Luyện Hư / Hợp Thể
    case 'thien':
      return 7; // Đại Thừa (KHÔNG tự động đạt Đăng Tiên!)
    case 'thanh':
    case 'than':
      return 8; // Độ Kiếp
    case 'tien':
      return 9; // Đăng Tiên
    default:
      return Math.min(9, (tech.minRealm ?? 0) + 2);
  }
}

export function inferInheritanceTier(
  tech: Pick<TechniqueDef, 'id' | 'gradeTier' | 'grade' | 'rarity' | 'minRealm' | 'inheritanceTier' | 'maxCultivationRealmIndex'>
): InheritanceTier {
  if (tech.inheritanceTier) return tech.inheritanceTier;
  if (tech.id === 'dan_khi_quyet') return 'nhap_mon';
  const maxR = inferMaxCultivationRealmIndex(tech);
  const tier = tech.gradeTier ?? tech.grade ?? 'pham';
  if (tier === 'tien' || maxR >= 9) return 'tien_cap';
  if (tier === 'thanh' || tier === 'than' || maxR >= 8) return 'co_truyen_thua';
  if (tier === 'dia' || tier === 'thien' || maxR >= 5) return 'cao_cap';
  if (tier === 'huyen' || maxR >= 3) return 'tinh_anh';
  if (tier === 'hoang' || maxR >= 2) return 'pho_thong';
  return 'nhap_mon';
}

export function inferTechniqueSources(
  tech: Pick<
    TechniqueDef,
    'id' | 'gradeTier' | 'grade' | 'rarity' | 'minRealm' | 'inheritanceTier' | 'maxCultivationRealmIndex' | 'worldSources' | 'specialMeta'
  >
): string[] {
  if (tech.worldSources && tech.worldSources.length > 0) return tech.worldSources;
  if (tech.specialMeta?.worldSources && tech.specialMeta.worldSources.length > 0) {
    return tech.specialMeta.worldSources;
  }
  const tier = inferInheritanceTier(tech);
  switch (tier) {
    case 'nhap_mon':
      return ['Công pháp khởi đầu', 'Phường thị sơ cấp', 'Tạp dịch tông môn'];
    case 'pho_thong':
      return ['Phường thị thành trì', 'Tàng Kinh Các ngoại môn', 'Nhiệm vụ sơ cấp'];
    case 'tinh_anh':
      return ['Tàng Kinh Các nội môn', 'Bí cảnh sơ-trung cấp', 'Boss khu vực', 'Đấu giá'];
    case 'cao_cap':
      return ['Tàng Kinh Các chân truyền', 'Bí cảnh Địa cấp', 'Di tích thượng cổ', 'Đấu giá lớn'];
    case 'co_truyen_thua':
      return ['Động phủ tiền nhân', 'Di tích cổ tông', 'Boss thế giới', 'Truyền thừa ẩn', 'Phục hồi tàn quyển'];
    case 'tien_cap':
      return ['Truyền thừa Tiên giới', 'Di tích tối cổ', 'Thủ lĩnh tối thượng', 'Nhiệm vụ kết thúc cốt truyện'];
  }
}
