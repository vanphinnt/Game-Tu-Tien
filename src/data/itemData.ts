import type { ItemDef } from '../types/game';
import { PHASE5_EQUIPMENTS, SOCKETABLE_STONES } from './equipmentData';
import { PHASE5_FORMATIONS } from './formationExpansionData';
import { PHASE5_PILLS } from './pillData';
import { PHASE5_TALISMANS } from './talismanData';

// Special relics, ancient shards, beast bloodlines, quest & boss materials
export const PHASE5_SPECIAL_ITEMS: ItemDef[] = [
  {
    id: 'p5_manh_co_bao',
    name: 'Mảnh Cổ Bảo Thượng Cổ',
    category: 'di_vat',
    rarity: 'Địa',
    price: 180,
    description: 'Mảnh vỡ pháp bảo thượng cổ chứa đạo vận tàn dư, dùng luyện chế và giám định.',
    isSpecialRelic: true,
  },
  {
    id: 'p5_huyet_mach_giao',
    name: 'Huyết Mạch Thanh Giao',
    category: 'yeu_dan',
    rarity: 'Địa',
    price: 260,
    description: 'Tinh huyết hiếm của giao long, dùng thức tỉnh linh thú thủy hệ.',
    element: 'Thủy',
    isSpecialRelic: true,
    unlocksHint: 'Hỗ trợ tiến hóa linh thú (5B)',
  },
  {
    id: 'p5_ngoc_gian_bi_canh',
    name: 'Ngọc Giản Bí Cảnh Cổ',
    category: 'di_vat',
    rarity: 'Huyền',
    price: 140,
    description: 'Ngọc giản khắc địa đồ mờ của di tích thất lạc.',
    isSpecialRelic: true,
    unlocksHint: 'Manh mối khu vực mới (5D)',
  },
  {
    id: 'p5_tan_quyen_kiem',
    name: 'Tàn Quyển Kiếm Đạo',
    category: 'cong_phap',
    rarity: 'Huyền',
    price: 190,
    description: 'Trang sách rách ghi tâm pháp kiếm quyết thất truyền.',
    isSpecialRelic: true,
  },
  {
    id: 'p5_tinh_thach_hon_don',
    name: 'Hỗn Độn Linh Tinh',
    category: 'khoang_thach',
    rarity: 'Thiên',
    price: 420,
    description: 'Linh tinh kết tụ từ hư không, nguyên liệu tối thượng tinh luyện Đạo khí.',
    element: 'Vô',
    isSpecialRelic: true,
  },
  {
    id: 'p5_loi_cot_boss',
    name: 'Lôi Minh Yêu Cốt',
    category: 'yeu_dan',
    rarity: 'Địa',
    price: 310,
    description: 'Xương yêu vương tích tụ lôi điện ngàn năm.',
    element: 'Lôi',
    isSpecialRelic: true,
  },
  {
    id: 'p5_han_tam_tinh',
    name: 'Hàn Tâm Băng Tinh',
    category: 'khoang_thach',
    rarity: 'Huyền',
    price: 165,
    description: 'Tinh thể băng ngàn năm tại Hàn Băng Cốc.',
    element: 'Băng',
    isSpecialRelic: true,
  },
  {
    id: 'p5_viem_ma_hach',
    name: 'Viêm Ma Hạch Tâm',
    category: 'yeu_dan',
    rarity: 'Địa',
    price: 330,
    description: 'Hạch tâm rực lửa lấy từ thủ lĩnh địa quật.',
    element: 'Hỏa',
    isSpecialRelic: true,
  },
];

export const PHASE5_ALL_ITEMS: ItemDef[] = [
  ...PHASE5_EQUIPMENTS,
  ...SOCKETABLE_STONES,
  ...PHASE5_PILLS,
  ...PHASE5_TALISMANS,
  ...PHASE5_FORMATIONS,
  ...PHASE5_SPECIAL_ITEMS,
];

export const PHASE5_ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(
  PHASE5_ALL_ITEMS.map((item) => [item.id, item])
);
