import type { ItemDef, PillMeta, Rarity } from '../types/game';

function mkPill(
  id: string,
  name: string,
  rarity: Rarity,
  price: number,
  description: string,
  pillMeta: PillMeta,
  consumable?: ItemDef['consumable'],
  minRealm?: number
): ItemDef {
  return {
    id,
    name,
    category: 'dan_duoc',
    rarity,
    price,
    description,
    pillMeta,
    consumable: consumable ?? { hp: 0 },
    ...(minRealm !== undefined ? { minRealm } : {}),
  };
}

// 25 distinct Phase 5A pills across all 12 pill categories with cooldowns, durations, toxins & stackGroups
export const PHASE5_PILLS: ItemDef[] = [
  // Hồi HP
  mkPill('p5_dan_thanh_linh_hp', 'Thanh Linh Dưỡng Huyết Đan', 'Phàm', 28, 'Hồi 140 HP tức thì, ít tạp chất.', { group: 'hoi_hp', toxinGain: 2, cooldownDays: 0 }, { hp: 140 }),
  mkPill('p5_dan_ngoc_lo_hp', 'Ngọc Lộ Sinh Cơ Đan', 'Hoàng', 65, 'Hồi 340 HP tức thì.', { group: 'hoi_hp', toxinGain: 3, cooldownDays: 0 }, { hp: 340 }),
  mkPill('p5_dan_phuong_huyet_hp', 'Phượng Huyết Hoàn Dương Đan', 'Địa', 260, 'Hồi 1100 HP và trị nhẹ nội thương.', { group: 'hoi_hp', toxinGain: 4, cooldownDays: 1 }, { hp: 1100, healInjury: true }),
  // Hồi MP
  mkPill('p5_dan_bo_linh_mp', 'Bổ Linh Tụ Khí Đan', 'Phàm', 28, 'Hồi 90 MP tức thì.', { group: 'hoi_mp', toxinGain: 2 }, { mp: 90 }),
  mkPill('p5_dan_tinh_hai_mp', 'Tinh Hải Ngưng Lộ Đan', 'Huyền', 115, 'Hồi 280 MP tức thì.', { group: 'hoi_mp', toxinGain: 3 }, { mp: 280 }),
  mkPill('p5_dan_thien_nguyen_mp', 'Thiên Nguyên Chân Dịch Đan', 'Địa', 290, 'Hồi 760 MP tức thì.', { group: 'hoi_mp', toxinGain: 4 }, { mp: 760 }),
  // Hồi thương
  mkPill('p5_dan_lien_cot', 'Liên Cốt Tục Mạch Đan', 'Hoàng', 75, 'Chữa lành 1 bậc thương thế, hồi 180 HP.', { group: 'hoi_thuong', toxinGain: 4, cooldownDays: 1 }, { hp: 180, healInjury: true }),
  mkPill('p5_dan_cuu_chuyen_ht', 'Cửu Chuyển Hồi Thương Đan', 'Địa', 340, 'Trị thương thế nặng, hồi 600 HP và 180 MP.', { group: 'hoi_thuong', toxinGain: 3, cooldownDays: 2 }, { hp: 600, mp: 180, healInjury: true }),
  // Giải độc
  mkPill('p5_dan_thanh_doc', 'Thanh Độc Dược Hoàn', 'Phàm', 32, 'Thanh trừ 18 điểm đan độc.', { group: 'giai_doc', detoxAmount: 18, cooldownDays: 1 }),
  mkPill('p5_dan_bang_tam_gd', 'Băng Tâm Tịnh Độc Đan', 'Huyền', 120, 'Thanh trừ 40 điểm đan độc, hồi nhẹ đạo tâm.', { group: 'giai_doc', detoxAmount: 40, cooldownDays: 2 }),
  // Tu luyện
  mkPill('p5_dan_tu_khi_cao', 'Ngưng Khí Bồi Nguyên Đan', 'Hoàng', 95, 'Tăng 18% tốc độ tu luyện trong 15 ngày (không cộng dồn nhóm tu_luyen).', { group: 'tu_luyen', stackGroup: 'cultivation_speed', durationDays: 15, cooldownDays: 10, toxinGain: 6, cultivationMultBonus: 0.18 }),
  mkPill('p5_dan_tu_linh_tl', 'Tử Linh Quy Nhất Đan', 'Địa', 320, 'Tăng 32% tốc độ tu luyện trong 20 ngày.', { group: 'tu_luyen', stackGroup: 'cultivation_speed', durationDays: 20, cooldownDays: 15, toxinGain: 7, cultivationMultBonus: 0.32 }),
  // Ngộ tính
  mkPill('p5_dan_khai_ngo', 'Khai Ngộ Trà Đan', 'Huyền', 160, 'Tăng +1 Ngộ tính vĩnh viễn (hồi chiêu 30 ngày, độc tính cao).', { group: 'ngo_tinh', stackGroup: 'comprehension_buff', cooldownDays: 30, toxinGain: 8, comprehensionPerm: 1 }),
  mkPill('p5_dan_minh_tam_nt', 'Minh Tâm Ngộ Đạo Đan', 'Địa', 420, 'Tăng +6 Ngộ tính trong 12 ngày.', { group: 'ngo_tinh', stackGroup: 'comprehension_buff', durationDays: 12, cooldownDays: 12, toxinGain: 5, buffStats: { comprehension: 6 } }),
  // Căn cốt tạm thời
  mkPill('p5_dan_thiet_cot', 'Thiết Cốt Cường Thân Đan', 'Hoàng', 85, 'Tăng +5 Căn cốt trong 10 ngày.', { group: 'can_cot', stackGroup: 'rootbone_buff', durationDays: 10, cooldownDays: 8, toxinGain: 5, rootBoneTemp: 5 }),
  mkPill('p5_dan_long_tuy_cc', 'Long Tủy Đoán Cốt Đan', 'Địa', 350, 'Tăng +10 Căn cốt và +120 HP tối đa trong 15 ngày.', { group: 'can_cot', stackGroup: 'rootbone_buff', durationDays: 15, cooldownDays: 12, toxinGain: 7, rootBoneTemp: 10, buffStats: { maxHp: 120 } }),
  // Đột phá (Stage 11.4: không độc tố, không cộng dồn, chỉ +tỷ lệ cho 1 lần đột phá)
  mkPill('p5_dan_pha_binh', 'Phá Bình Đan', 'Hoàng', 140, 'Đan dược trợ đột phá (+10% tỷ lệ cho 1 lần đột phá, không độc tố, không cộng dồn).', { group: 'dot_pha', primaryGroup: 'breakthrough', durationType: 'next_breakthrough', noToxin: true, stackGroup: 'breakthrough_pill', cooldownDays: 0, toxinGain: 0 }, { breakthroughBonus: 10 }),
  mkPill('p5_dan_hoa_anh_dp', 'Hóa Anh Định Thần Đan', 'Địa', 520, 'Đan dược trợ đột phá (+16% tỷ lệ cho 1 lần đột phá, không độc tố, không cộng dồn).', { group: 'dot_pha', primaryGroup: 'breakthrough', durationType: 'next_breakthrough', noToxin: true, stackGroup: 'breakthrough_pill', cooldownDays: 0, toxinGain: 0 }, { breakthroughBonus: 16 }, 3),
  // Chiến đấu
  mkPill('p5_dan_cuong_bao', 'Cuồng Bạo Khí Huyết Đan', 'Hoàng', 90, 'Tăng +18 ATK, +5% bạo kích trong 6 ngày.', { group: 'chien_dau', stackGroup: 'combat_atk', durationDays: 6, cooldownDays: 6, toxinGain: 6, buffStats: { atk: 18 }, buffExtended: { critPct: 5 } }),
  mkPill('p5_dan_kim_cang_cd', 'Kim Cang Hộ Thể Đan', 'Huyền', 150, 'Tăng +22 DEF, +8% kháng hiệu ứng trong 8 ngày.', { group: 'chien_dau', stackGroup: 'combat_def', durationDays: 8, cooldownDays: 8, toxinGain: 5, buffStats: { def: 22 }, buffExtended: { statusResPct: 8 } }),
  // Linh thú
  mkPill('p5_dan_duong_thu', 'Dưỡng Thú Linh Hoàn', 'Phàm', 40, 'Tăng +65 EXP cho linh thú đang xuất chiến.', { group: 'linh_thu', beastExpGain: 65, cooldownDays: 1 }),
  mkPill('p5_dan_hoi_linh_thu', 'Hồi Linh Thú Nguyên Đan', 'Huyền', 110, 'Chữa thương linh thú và tăng +140 EXP.', { group: 'linh_thu', beastExpGain: 140, beastHeal: 1, cooldownDays: 1 }),
  // Chống Thiên Kiếp
  mkPill('p5_dan_ti_loi', 'Tị Lôi Hộ Đạo Đan', 'Huyền', 210, 'Giảm 12% sát thương Thiên Kiếp trong 10 ngày.', { group: 'thien_kiep', stackGroup: 'tribulation_ward', durationDays: 10, cooldownDays: 10, toxinGain: 5, tribulationResistPct: 12 }),
  mkPill('p5_dan_du_kiep', 'Độ Kiếp Chân Đan', 'Thiên', 680, 'Giảm 22% sát thương Thiên Kiếp trong 15 ngày.', { group: 'thien_kiep', stackGroup: 'tribulation_ward', durationDays: 15, cooldownDays: 15, toxinGain: 6, tribulationResistPct: 22 }, undefined, 5),
  // Đặc biệt & hiếm
  mkPill('p5_dan_tinh_than_db', 'Thái Cổ Tinh Thần Đan', 'Thiên', 760, 'Tăng +200 EXP tu vi, +10 Thần thức trong 12 ngày, không đan độc.', { group: 'dac_biet', stackGroup: 'special_star', durationDays: 12, cooldownDays: 15, toxinGain: 0, buffStats: { spiritSense: 10 } }, { exp: 200 }),
];
