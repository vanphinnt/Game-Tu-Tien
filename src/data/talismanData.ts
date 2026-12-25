import type { ItemDef, Rarity, TalismanMeta } from '../types/game';

function mkTal(
  id: string,
  name: string,
  rarity: Rarity,
  price: number,
  description: string,
  talismanMeta: TalismanMeta,
  consumable: NonNullable<ItemDef['consumable']>,
  minRealm?: number
): ItemDef {
  return {
    id,
    name,
    category: 'phu_luc',
    rarity,
    price,
    description,
    talismanMeta,
    consumable,
    ...(minRealm !== undefined ? { minRealm } : {}),
  };
}

// 20 distinct Phase 5A talismans across all 12 groups
export const PHASE5_TALISMANS: ItemDef[] = [
  // Hỏa
  mkTal('p5_phu_hoa_cau', 'Xích Hỏa Cầu Phù', 'Phàm', 22, 'Phóng quả cầu lửa thiêu đốt địch (chỉ dùng trong chiến đấu).', { group: 'hoa', scope: 'combat', target: 'enemy', element: 'Hỏa', powerMult: 1.2 }, { combatDmg: 65 }),
  mkTal('p5_phu_viem_long', 'Viêm Long Phần Thiên Phù', 'Huyền', 95, 'Hỏa long bùng cháy gây sát thương lớn (chiến đấu).', { group: 'hoa', scope: 'combat', target: 'enemy', element: 'Hỏa', powerMult: 1.8, statusId: 'burn', statusTurns: 2 }, { combatDmg: 240 }),
  // Lôi
  mkTal('p5_phu_loi_kích', 'Thanh Lôi Kích Phù', 'Hoàng', 55, 'Đánh sét đơn thể gây choáng nhẹ (chiến đấu).', { group: 'loi', scope: 'combat', target: 'enemy', element: 'Lôi', powerMult: 1.5, statusId: 'stun', statusTurns: 1 }, { combatDmg: 130, stunTurns: 1 }, 1),
  mkTal('p5_phu_cuu_tieu_loi', 'Cửu Tiêu Thần Lôi Phù', 'Địa', 210, 'Triệu hồi thiên lôi hạng nặng (chiến đấu).', { group: 'loi', scope: 'combat', target: 'enemy', element: 'Lôi', powerMult: 2.3 }, { combatDmg: 480, stunTurns: 1 }),
  // Băng
  mkTal('p5_phu_bang_ti', 'Hàn Băng Tiễn Phù', 'Hoàng', 48, 'Bắn mũi băng giảm tốc địch (chiến đấu).', { group: 'bang', scope: 'combat', target: 'enemy', element: 'Băng', powerMult: 1.35 }, { combatDmg: 115 }),
  mkTal('p5_phu_bang_phong', 'Băng Phong Vạn Lý Phù', 'Huyền', 120, 'Đóng băng linh lực đối phương (chiến đấu).', { group: 'bang', scope: 'combat', target: 'enemy', element: 'Băng', statusId: 'stun', statusTurns: 1 }, { combatDmg: 190, stunTurns: 1 }),
  // Kim
  mkTal('p5_phu_kim_nhan', 'Kim Nhận Phá Giáp Phù', 'Hoàng', 52, 'Phóng lưỡi kiếm kim sắc xuyên giáp (chiến đấu).', { group: 'kim', scope: 'combat', target: 'enemy', element: 'Kim', powerMult: 1.4 }, { combatDmg: 135 }, 1),
  mkTal('p5_phu_van_kiem', 'Vạn Kiếm Quy Tông Phù', 'Địa', 235, 'Mưa kiếm kim khí sát thương cực cao (chiến đấu).', { group: 'kim', scope: 'combat', target: 'enemy', element: 'Kim', powerMult: 2.4 }, { combatDmg: 520 }),
  // Phòng ngự
  mkTal('p5_phu_kim_cang_pn', 'Kim Cang Bích Lũy Phù', 'Hoàng', 45, 'Tạo hộ thuẫn giảm 38% sát thương trong 2 lượt (chiến đấu).', { group: 'phong_ngu', scope: 'combat', target: 'self' }, { shield: 0.38 }),
  mkTal('p5_phu_huyen_vu_pn', 'Huyền Vũ Thần Thuẫn Phù', 'Huyền', 110, 'Hộ thuẫn dày đặc giảm 52% sát thương trong 2 lượt (chiến đấu).', { group: 'phong_ngu', scope: 'combat', target: 'self' }, { shield: 0.52 }),
  // Tốc hành
  mkTal('p5_phu_than_hanh', 'Thần Hành Độn Tốc Phù', 'Hoàng', 40, 'Tăng mạnh khả năng rút lui khỏi trận (chiến đấu).', { group: 'toc_hanh', scope: 'combat', target: 'self' }, { fleeBonus: 35 }),
  mkTal('p5_phu_thanh_phong', 'Thanh Phong Lưu Ảnh Phù', 'Huyền', 88, 'Thoát thân khẩn cấp khỏi yêu thú mạnh (chiến đấu).', { group: 'toc_hanh', scope: 'combat', target: 'self' }, { fleeBonus: 60 }),
  // Truy tung
  mkTal('p5_phu_truy_linh', 'Truy Linh Tầm Tung Phù', 'Hoàng', 45, 'Định vị dấu vết địch và tăng phát hiện (chiến đấu).', { group: 'truy_tung', scope: 'combat', target: 'enemy' }, { combatDmg: 60 }),
  // Phong ấn
  mkTal('p5_phu_tran_yeu', 'Trấn Yêu Phong Ấn Phù', 'Huyền', 115, 'Phong ấn khiến kẻ địch mất lượt (chiến đấu).', { group: 'phong_an', scope: 'combat', target: 'enemy', statusId: 'stun', statusTurns: 1 }, { stunTurns: 1, combatDmg: 85 }),
  mkTal('p5_phu_khoa_hon', 'Khóa Hồn Cấm Thuật Phù', 'Địa', 220, 'Phong ấn mạnh mẽ kèm sát thương linh hồn (chiến đấu).', { group: 'phong_an', scope: 'combat', target: 'enemy', statusId: 'stun', statusTurns: 2 }, { stunTurns: 2, combatDmg: 220 }),
  // Truyền tống
  mkTal('p5_phu_tieu_na_di', 'Tiểu Na Di Truyền Tống Phù', 'Huyền', 135, 'Giúp rút lui chắc chắn hơn trong hiểm cảnh (chiến đấu).', { group: 'truyen_tong', scope: 'combat', target: 'self' }, { fleeBonus: 80 }),
  // Hộ thân
  mkTal('p5_phu_ho_tam', 'Hộ Tâm Bất Hoại Phù', 'Huyền', 120, 'Tạo lá chắn dày giảm 58% sát thương trong 2 lượt (chiến đấu).', { group: 'ho_than', scope: 'combat', target: 'self' }, { shield: 0.58 }),
  // Triệu hồi
  mkTal('p5_phu_khoi_loi', 'Kim Giáp Khôi Lỗi Phù', 'Địa', 200, 'Triệu hồi khôi lỗi tấn công thay chủ và giảm 40% sát thương (chiến đấu).', { group: 'trieu_hoi', scope: 'combat', target: 'enemy', powerMult: 1.9 }, { combatDmg: 390, shield: 0.4 }),
  // Hỗ trợ linh thú
  mkTal('p5_phu_cuong_thu', 'Kích Linh Cuồng Thú Phù', 'Hoàng', 50, 'Tạm kích phát hung tính linh thú gây thêm sát thương và hộ thuẫn 25% (chiến đấu).', { group: 'linh_thu', scope: 'combat', target: 'beast' }, { combatDmg: 95, shield: 0.25 }),
  mkTal('p5_phu_ho_thu', 'Linh Thú Đồng Sinh Phù', 'Huyền', 95, 'Liên kết hộ thuẫn 42% giữa chủ nhân và linh thú (chiến đấu).', { group: 'linh_thu', scope: 'combat', target: 'beast' }, { shield: 0.42 }),
];
