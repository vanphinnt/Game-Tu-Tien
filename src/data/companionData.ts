import type { BeastSkillDef, CompanionComboDef, ElementType } from '../types/game';

export const HARD_MAX_SUMMONS = 3;
export const BASE_MAX_SUMMONS = 1;
export const SUMMON_BASE_MP_COST = 14;
export const COMBO_COOLDOWN_TURNS = 3;

export interface BeastSpeciesCombatMeta {
  beastId: string;
  bloodline: string;
  baseSpd: number;
  baseAccPct: number;
  baseEvaPct: number;
  baseCritPct: number;
  baseResPct: number;
  physAtkRatio: number; // fraction of atkBonus allocated to physical
  magAtkRatio: number;
  physDefRatio: number;
  magDefRatio: number;
  skillIds: string[];
  preferredRole: 'combat' | 'explore';
}

// Executable skills across all 8 required categories
export const BEAST_SKILLS: BeastSkillDef[] = [
  // Xích Hỏa Linh Hồ / Cửu Vĩ Xích Hỏa Hồ
  {
    id: 'bsk_ho_hoa',
    name: 'Hồ Hỏa',
    description: 'Phóng linh hỏa pháp thuật gây sát thương Hỏa và có khả năng thiêu đốt.',
    category: 'phap_thuat',
    element: 'Hỏa',
    mpCost: 16,
    cooldown: 1,
    powerMult: 1.38,
    target: 'enemy',
    minRealm: 0,
    effect: { id: 'burn', name: 'Thiêu đốt', turns: 2, value: 0.06, chance: 0.48, isBuff: false, target: 'enemy' },
  },
  {
    id: 'bsk_me_hon',
    name: 'Mê Hồn',
    description: 'Ảo thuật mê hoặc khiến địch suy yếu, giảm sát thương và chính xác.',
    category: 'khong_che',
    element: 'Hỏa',
    mpCost: 18,
    cooldown: 2,
    powerMult: 0.95,
    target: 'enemy',
    minRealm: 1,
    effect: { id: 'weak', name: 'Suy yếu', turns: 2, value: 0.22, chance: 0.68, isBuff: false, target: 'enemy' },
  },
  {
    id: 'bsk_huyen_anh',
    name: 'Huyễn Ảnh',
    description: 'Tạo ảo ảnh hộ thân, tăng mạnh né tránh cho linh thú.',
    category: 'ho_tro',
    element: 'Phong',
    mpCost: 14,
    cooldown: 2,
    powerMult: 0,
    target: 'self',
    minRealm: 0,
    statBuff: { evaPct: 18, turns: 2 },
  },
  {
    id: 'bsk_cuu_vi_thien_phan',
    name: 'Cửu Vĩ Thiên Phần',
    description: 'Huyết mạch Cửu Vĩ bộc phát, thiêu rụi kẻ địch và hồi nhẹ sinh khí cho chủ nhân.',
    category: 'huyet_mach',
    element: 'Hỏa',
    mpCost: 34,
    cooldown: 3,
    powerMult: 1.85,
    target: 'enemy',
    minRealm: 2,
    isBloodline: true,
    effect: { id: 'burn', name: 'Thiêu đốt', turns: 3, value: 0.08, chance: 0.8, isBuff: false, target: 'enemy' },
  },

  // Huyền Vũ Thạch Quy / Thái Cổ Huyền Vũ
  {
    id: 'bsk_huyen_giap',
    name: 'Huyền Giáp',
    description: 'Ngưng tụ mai giáp kiên cố, tăng mạnh phòng ngự cho bản thân.',
    category: 'phong_thu',
    element: 'Thổ',
    mpCost: 14,
    cooldown: 2,
    powerMult: 0.35,
    target: 'self',
    minRealm: 0,
    effect: { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: 0.35, chance: 1, isBuff: true, target: 'self' },
    statBuff: { defPct: 20, turns: 2 },
  },
  {
    id: 'bsk_thu_ho',
    name: 'Thủ Hộ Chủ Nhân',
    description: 'Truyền linh giáp sang chủ nhân, tạo hộ thuẫn bảo vệ trong 2 lượt.',
    category: 'ho_tro',
    element: 'Thổ',
    mpCost: 18,
    cooldown: 2,
    powerMult: 0.34,
    target: 'owner',
    minRealm: 0,
    effect: { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: 0.34, chance: 1, isBuff: true, target: 'owner' },
  },
  {
    id: 'bsk_thach_tram',
    name: 'Bất Động Sơn Nhạc',
    description: 'Đòn đụng nặng nề bằng mai rùa gây sát thương vật lý và phá giáp địch.',
    category: 'vat_ly',
    element: 'Thổ',
    mpCost: 16,
    cooldown: 1,
    powerMult: 1.25,
    target: 'enemy',
    minRealm: 0,
    effect: { id: 'armor_break', name: 'Phá giáp', turns: 2, value: 0.2, chance: 0.55, isBuff: false, target: 'enemy' },
  },
  {
    id: 'bsk_huyen_minh_tri_lieu',
    name: 'Huyền Minh Hồi Xuân',
    description: 'Kích hoạt thủy linh sinh mệnh, hồi phục HP cho chủ nhân.',
    category: 'hoi_phuc',
    element: 'Thủy',
    mpCost: 24,
    cooldown: 3,
    powerMult: 0.24,
    target: 'owner',
    minRealm: 2,
    effect: { id: 'regen', name: 'Hồi phục', turns: 2, value: 0.06, chance: 1, isBuff: true, target: 'owner' },
  },
  {
    id: 'bsk_thai_co_tran_hai',
    name: 'Huyền Minh Trấn Hải',
    description: 'Huyết mạch Thái Cổ Huyền Vũ giáng áp lực ngàn cân, dễ làm choáng địch.',
    category: 'huyet_mach',
    element: 'Thủy',
    mpCost: 32,
    cooldown: 3,
    powerMult: 1.55,
    target: 'enemy',
    minRealm: 3,
    isBloodline: true,
    effect: { id: 'stun', name: 'Choáng', turns: 1, value: 1, chance: 0.45, isBuff: false, target: 'enemy' },
  },

  // Tử Lôi Kim Điêu / Cửu Thiên Lôi Điêu
  {
    id: 'bsk_loi_kich',
    name: 'Lôi Kích',
    description: 'Phóng tia sét sắc bén gây sát thương pháp thuật hệ Lôi.',
    category: 'phap_thuat',
    element: 'Lôi',
    mpCost: 18,
    cooldown: 1,
    powerMult: 1.45,
    target: 'enemy',
    minRealm: 0,
    effect: { id: 'armor_break', name: 'Phá giáp', turns: 2, value: 0.18, chance: 0.42, isBuff: false, target: 'enemy' },
  },
  {
    id: 'bsk_loi_don',
    name: 'Lôi Độn',
    description: 'Hóa thành hồ quang sấm chớp, tăng né tránh và công kích.',
    category: 'ho_tro',
    element: 'Lôi',
    mpCost: 16,
    cooldown: 2,
    powerMult: 0,
    target: 'self',
    minRealm: 1,
    statBuff: { evaPct: 20, atkPct: 16, turns: 2 },
  },
  {
    id: 'bsk_kim_si_tram',
    name: 'Kim Sí Trảm',
    description: 'Đôi cánh kim sắc chém ngang mục tiêu gây sát thương vật lý chí mạng cao.',
    category: 'vat_ly',
    element: 'Kim',
    mpCost: 22,
    cooldown: 2,
    powerMult: 1.58,
    target: 'enemy',
    minRealm: 1,
  },
  {
    id: 'bsk_van_loi_pha_khong',
    name: 'Vạn Lôi Phá Không',
    description: 'Huyết mạch Cửu Thiên Lôi Điêu triệu hồi thần lôi liên kích.',
    category: 'huyet_mach',
    element: 'Lôi',
    mpCost: 38,
    cooldown: 3,
    powerMult: 2.05,
    target: 'enemy',
    minRealm: 3,
    isBloodline: true,
    effect: { id: 'stun', name: 'Choáng', turns: 1, value: 1, chance: 0.4, isBuff: false, target: 'enemy' },
  },

  // Passive bloodline aura skills (auto-applied in stat computation)
  {
    id: 'bsk_passive_ho_linh',
    name: 'Linh Hồ Mẫn Tiệp',
    description: 'Bị động: tăng nhẹ né tránh và chính xác cho hồ ly.',
    category: 'bi_dong',
    element: 'Hỏa',
    mpCost: 0,
    cooldown: 0,
    powerMult: 0,
    target: 'self',
    minRealm: 0,
    isPassive: true,
  },
  {
    id: 'bsk_passive_quy_giap',
    name: 'Thạch Giáp Hộ Thân',
    description: 'Bị động: tăng phòng ngự vật lý và kháng hiệu ứng.',
    category: 'bi_dong',
    element: 'Thổ',
    mpCost: 0,
    cooldown: 0,
    powerMult: 0,
    target: 'self',
    minRealm: 0,
    isPassive: true,
  },
  {
    id: 'bsk_passive_dieu_toc',
    name: 'Kim Sí Tốc Độ',
    description: 'Bị động: tăng thân pháp và tỷ lệ bạo kích.',
    category: 'bi_dong',
    element: 'Lôi',
    mpCost: 0,
    cooldown: 0,
    powerMult: 0,
    target: 'self',
    minRealm: 0,
    isPassive: true,
  },
];

export const BEAST_SKILL_MAP: Record<string, BeastSkillDef> = Object.fromEntries(
  BEAST_SKILLS.map((s) => [s.id, s])
);

export const BEAST_SPECIES_META: Record<string, BeastSpeciesCombatMeta> = {
  xich_hoa_ho: {
    beastId: 'xich_hoa_ho',
    bloodline: 'Xích Hỏa Hồ Tộc',
    baseSpd: 18,
    baseAccPct: 88,
    baseEvaPct: 14,
    baseCritPct: 10,
    baseResPct: 10,
    physAtkRatio: 0.72,
    magAtkRatio: 1.05,
    physDefRatio: 0.85,
    magDefRatio: 1.05,
    skillIds: ['bsk_ho_hoa', 'bsk_me_hon', 'bsk_huyen_anh', 'bsk_passive_ho_linh'],
    preferredRole: 'explore',
  },
  cuu_vi_hoa_ho: {
    beastId: 'cuu_vi_hoa_ho',
    bloodline: 'Thượng Cổ Cửu Vĩ',
    baseSpd: 28,
    baseAccPct: 92,
    baseEvaPct: 20,
    baseCritPct: 15,
    baseResPct: 18,
    physAtkRatio: 0.8,
    magAtkRatio: 1.15,
    physDefRatio: 0.9,
    magDefRatio: 1.15,
    skillIds: ['bsk_ho_hoa', 'bsk_me_hon', 'bsk_huyen_anh', 'bsk_cuu_vi_thien_phan', 'bsk_passive_ho_linh'],
    preferredRole: 'explore',
  },
  huyen_vu_quy: {
    beastId: 'huyen_vu_quy',
    bloodline: 'Huyền Vũ Thạch Mạch',
    baseSpd: 11,
    baseAccPct: 85,
    baseEvaPct: 5,
    baseCritPct: 6,
    baseResPct: 20,
    physAtkRatio: 1.05,
    magAtkRatio: 0.85,
    physDefRatio: 1.2,
    magDefRatio: 1.1,
    skillIds: ['bsk_thach_tram', 'bsk_huyen_giap', 'bsk_thu_ho', 'bsk_passive_quy_giap'],
    preferredRole: 'combat',
  },
  thai_co_huyen_vu: {
    beastId: 'thai_co_huyen_vu',
    bloodline: 'Thái Cổ Huyền Vũ',
    baseSpd: 16,
    baseAccPct: 89,
    baseEvaPct: 8,
    baseCritPct: 9,
    baseResPct: 30,
    physAtkRatio: 1.05,
    magAtkRatio: 1.0,
    physDefRatio: 1.25,
    magDefRatio: 1.2,
    skillIds: ['bsk_thach_tram', 'bsk_huyen_giap', 'bsk_thu_ho', 'bsk_huyen_minh_tri_lieu', 'bsk_thai_co_tran_hai', 'bsk_passive_quy_giap'],
    preferredRole: 'combat',
  },
  tu_loi_dieu: {
    beastId: 'tu_loi_dieu',
    bloodline: 'Tử Lôi Điêu Tộc',
    baseSpd: 26,
    baseAccPct: 91,
    baseEvaPct: 16,
    baseCritPct: 16,
    baseResPct: 12,
    physAtkRatio: 1.05,
    magAtkRatio: 1.0,
    physDefRatio: 0.9,
    magDefRatio: 0.95,
    skillIds: ['bsk_loi_kich', 'bsk_loi_don', 'bsk_kim_si_tram', 'bsk_passive_dieu_toc'],
    preferredRole: 'combat',
  },
  cuu_thien_loi_dieu: {
    beastId: 'cuu_thien_loi_dieu',
    bloodline: 'Cửu Thiên Thần Điêu',
    baseSpd: 36,
    baseAccPct: 95,
    baseEvaPct: 22,
    baseCritPct: 22,
    baseResPct: 22,
    physAtkRatio: 1.1,
    magAtkRatio: 1.12,
    physDefRatio: 1.0,
    magDefRatio: 1.05,
    skillIds: ['bsk_loi_kich', 'bsk_loi_don', 'bsk_kim_si_tram', 'bsk_van_loi_pha_khong', 'bsk_passive_dieu_toc'],
    preferredRole: 'combat',
  },
};

export const DEFAULT_SPECIES_META: BeastSpeciesCombatMeta = {
  beastId: 'default',
  bloodline: 'Yêu Thú Linh Mạch',
  baseSpd: 14,
  baseAccPct: 86,
  baseEvaPct: 8,
  baseCritPct: 8,
  baseResPct: 8,
  physAtkRatio: 1,
  magAtkRatio: 1,
  physDefRatio: 1,
  magDefRatio: 1,
  skillIds: ['bsk_thach_tram', 'bsk_huyen_giap'],
  preferredRole: 'combat',
};

export const COMPANION_COMBOS: CompanionComboDef[] = [
  {
    id: 'combo_loi_kiem',
    name: 'Lôi Kiếm Hợp Kích',
    description: 'Chủ nhân dẫn kiếm ý phối hợp lôi dực linh thú đánh xuyên phòng ngự địch.',
    reqBeastElement: 'Lôi',
    playerMpCost: 22,
    beastMpCost: 20,
    cooldown: COMBO_COOLDOWN_TURNS,
    powerMult: 2.15,
    effect: { id: 'armor_break', name: 'Phá giáp', turns: 2, value: 0.25, chance: 0.85, isBuff: false, target: 'enemy' },
  },
  {
    id: 'combo_viem_vuc',
    name: 'Viêm Vực Hợp Kích',
    description: 'Hồ hỏa cộng hưởng linh lực chủ nhân tạo thành biển lửa thiêu đốt mục tiêu.',
    reqBeastElement: 'Hỏa',
    playerMpCost: 20,
    beastMpCost: 18,
    cooldown: COMBO_COOLDOWN_TURNS,
    powerMult: 2.05,
    effect: { id: 'burn', name: 'Thiêu đốt', turns: 3, value: 0.08, chance: 0.9, isBuff: false, target: 'enemy' },
  },
  {
    id: 'combo_huyen_thuy_ho_the',
    name: 'Huyền Thủy Hộ Thể',
    description: 'Chủ nhân và linh thú hệ Thổ/Thủy dựng đại thuẫn kiên cố và phản kích.',
    reqBeastElement: 'Thổ',
    playerMpCost: 18,
    beastMpCost: 18,
    cooldown: COMBO_COOLDOWN_TURNS,
    powerMult: 1.45,
    shieldValue: 0.42,
  },
  {
    id: 'combo_dong_tam',
    name: 'Đồng Tâm Hợp Kích',
    description: 'Chủ tớ tâm linh tương thông, tung đòn liên kích phối hợp.',
    playerMpCost: 18,
    beastMpCost: 16,
    cooldown: COMBO_COOLDOWN_TURNS,
    powerMult: 1.75,
  },
];

export function findComboForBeast(
  beastElement: ElementType,
  playerElement?: ElementType
): CompanionComboDef {
  return (
    COMPANION_COMBOS.find(
      (c) => c.reqBeastElement === beastElement && (!c.reqPlayerElement || c.reqPlayerElement === playerElement)
    ) ?? COMPANION_COMBOS[COMPANION_COMBOS.length - 1]
  );
}
