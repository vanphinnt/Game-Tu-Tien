import type { FormationExpansionMeta, ItemDef, Rarity } from '../types/game';

function mkFrm(
  id: string,
  name: string,
  rarity: Rarity,
  price: number,
  description: string,
  formationMeta: FormationExpansionMeta
): ItemDef {
  return {
    id,
    name,
    category: 'tran_ban',
    rarity,
    price,
    description,
    formationMeta,
  };
}

// 15 distinct Phase 5A formation variants clearly distinguishing dong_phu / ho_than / chien_dau scopes
export const PHASE5_FORMATIONS: ItemDef[] = [
  mkFrm('p5_tran_xich_sat', 'Xích Sát Công Kích Trận Bàn', 'Hoàng', 140, 'Trận bàn chiến đấu tăng 12% sát thương công kích.', { group: 'cong_kich', scope: 'chien_dau', stackGroup: 'combat_atk', durationDays: 15, power: 100, minRealm: 0, maintenanceStones: 10, combatAtkPct: 12 }),
  mkFrm('p5_tran_thien_la', 'Thiên La Kiếm Trận Bàn', 'Địa', 420, 'Đại trận kiếm khí tăng 22% công kích trong chiến đấu.', { group: 'cong_kich', scope: 'chien_dau', stackGroup: 'combat_atk', durationDays: 25, power: 220, minRealm: 2, maintenanceStones: 25, combatAtkPct: 22 }),
  mkFrm('p5_tran_huyen_giap', 'Huyền Giáp Thủ Ngự Trận Bàn', 'Hoàng', 135, 'Tăng 14% phòng ngự cho chủ nhân.', { group: 'phong_ngu', scope: 'ho_than', stackGroup: 'guard_def', durationDays: 20, power: 95, minRealm: 0, maintenanceStones: 10, combatDefPct: 14 }),
  mkFrm('p5_tran_kim_cang_pn', 'Kim Cang Bất Bại Trận Bàn', 'Địa', 410, 'Hộ thân kiên cố, +24% phòng ngự.', { group: 'phong_ngu', scope: 'ho_than', stackGroup: 'guard_def', durationDays: 28, power: 230, minRealm: 2, maintenanceStones: 24, combatDefPct: 24 }),
  mkFrm('p5_tran_tu_linh_1', 'Tiểu Tụ Linh Động Phủ Trận', 'Hoàng', 160, 'Tăng 18% linh khí tại động phủ/bế quan.', { group: 'tu_linh', scope: 'dong_phu', stackGroup: 'cave_qi', durationDays: 30, power: 110, minRealm: 0, maintenanceStones: 15, qiBonus: 0.18 }),
  mkFrm('p5_tran_tu_linh_2', 'Thái Ất Tụ Linh Đại Trận', 'Địa', 520, 'Hội tụ linh mạch mạnh mẽ (+36% linh khí động phủ).', { group: 'tu_linh', scope: 'dong_phu', stackGroup: 'cave_qi', durationDays: 45, power: 260, minRealm: 2, maintenanceStones: 35, qiBonus: 0.36 }),
  mkFrm('p5_tran_tu_hon', 'Tụ Hồn Dưỡng Thức Trận', 'Huyền', 280, 'Tăng hiệu suất lĩnh ngộ và bảo vệ thức hải tại động phủ.', { group: 'tu_hon', scope: 'dong_phu', stackGroup: 'cave_soul', durationDays: 30, power: 160, minRealm: 1, maintenanceStones: 18, qiBonus: 0.12 }),
  mkFrm('p5_tran_me_tung', 'Cửu Khúc Mê Tung Trận', 'Huyền', 260, 'Che giấu tung tích, +20% ẩn thân.', { group: 'me_tung', scope: 'dong_phu', stackGroup: 'cave_stealth', durationDays: 30, power: 150, minRealm: 1, maintenanceStones: 16, stealthPct: 20 }),
  mkFrm('p5_tran_khon_dich', 'Tỏa Linh Khốn Địch Trận', 'Huyền', 270, 'Trận chiến đấu kìm hãm địch nhân (+10% ATK, +10% DEF).', { group: 'khon_dich', scope: 'chien_dau', stackGroup: 'combat_control', durationDays: 18, power: 155, minRealm: 1, maintenanceStones: 16, combatAtkPct: 10, combatDefPct: 10 }),
  mkFrm('p5_tran_ngu_hanh_1', 'Tiểu Ngũ Hành Hỗ Trợ Trận', 'Huyền', 310, 'Điều hòa ngũ hành (+12% linh khí, +8% kháng Thiên Kiếp).', { group: 'ngu_hanh', scope: 'ho_than', stackGroup: 'five_elem', durationDays: 22, power: 170, minRealm: 2, maintenanceStones: 20, qiBonus: 0.12, tribulationResistPct: 8 }),
  mkFrm('p5_tran_ngu_hanh_2', 'Hỗn Nguyên Ngũ Hành Đại Trận', 'Thiên', 780, 'Dung hợp ngũ hành tối thượng (+20% ATK/DEF, +16% kháng Thiên Kiếp).', { group: 'ngu_hanh', scope: 'ho_than', stackGroup: 'five_elem', durationDays: 30, power: 360, minRealm: 4, maintenanceStones: 48, combatAtkPct: 20, combatDefPct: 20, tribulationResistPct: 16 }),
  mkFrm('p5_tran_ho_the_loi', 'Bát Quái Tị Lôi Hộ Thể Trận', 'Địa', 440, 'Chuyên giảm uy lực Thiên Kiếp (+18% kháng kiếp).', { group: 'ho_the', scope: 'ho_than', stackGroup: 'body_ward', durationDays: 20, power: 240, minRealm: 2, maintenanceStones: 24, tribulationResistPct: 18 }),
  mkFrm('p5_tran_linh_thu_1', 'Ngự Linh Hợp Kích Trận', 'Huyền', 240, 'Hỗ trợ linh thú đồng hành tăng 15% chỉ số.', { group: 'linh_thu', scope: 'chien_dau', stackGroup: 'beast_support', durationDays: 20, power: 145, minRealm: 1, maintenanceStones: 14, beastStatPct: 15 }),
  mkFrm('p5_tran_linh_thu_2', 'Vạn Thú Triều Tông Trận', 'Thiên', 720, 'Khuếch đại linh thú đồng hành +28% chỉ số.', { group: 'linh_thu', scope: 'chien_dau', stackGroup: 'beast_support', durationDays: 28, power: 330, minRealm: 3, maintenanceStones: 38, beastStatPct: 28 }),
  mkFrm('p5_tran_ho_son', 'Thái Nhạc Hộ Sơn Đại Trận', 'Thiên', 850, 'Trận pháp động phủ tối cường, +32% phòng ngự và bảo vệ động phủ.', { group: 'phong_ngu', scope: 'dong_phu', stackGroup: 'cave_guard', durationDays: 45, power: 400, minRealm: 3, maintenanceStones: 50, combatDefPct: 32, stealthPct: 15 }),
];
