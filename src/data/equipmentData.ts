import type {
  CoreStats,
  ElementType,
  EquipSlot,
  EquipmentQuality9,
  EquipmentSpecialEffect,
  ExtendedStats,
  ItemDef,
  Rarity,
  WeaponArchetype,
} from '../types/game';

export interface EquipSlotMeta {
  slot: EquipSlot;
  label: string;
  shortLabel: string;
  iconKey: string;
  order: number;
  acceptsDualRing?: boolean;
}

export const EQUIP_SLOTS_12: EquipSlotMeta[] = [
  { slot: 'weapon', label: 'Vũ khí chính', shortLabel: 'Vũ khí', iconKey: 'sword', order: 1 },
  { slot: 'offhand', label: 'Vũ khí phụ / Khiên', shortLabel: 'Phụ thủ', iconKey: 'shield', order: 2 },
  { slot: 'helmet', label: 'Mũ / Đạo quan', shortLabel: 'Mũ', iconKey: 'crown', order: 3 },
  { slot: 'armor', label: 'Áo giáp / Đạo bào', shortLabel: 'Áo giáp', iconKey: 'shirt', order: 4 },
  { slot: 'gloves', label: 'Bao tay / Hộ uyển', shortLabel: 'Bao tay', iconKey: 'hand', order: 5 },
  { slot: 'pants', label: 'Quần / Hạ trang', shortLabel: 'Quần', iconKey: 'layers', order: 6 },
  { slot: 'boots', label: 'Giày / Bộ ngoa', shortLabel: 'Giày', iconKey: 'footprints', order: 7 },
  { slot: 'necklace', label: 'Dây chuyền / Hạng liên', shortLabel: 'Dây chuyền', iconKey: 'gem', order: 8 },
  { slot: 'ring_left', label: 'Nhẫn trái', shortLabel: 'Nhẫn T', iconKey: 'circle', order: 9, acceptsDualRing: true },
  { slot: 'ring_right', label: 'Nhẫn phải', shortLabel: 'Nhẫn P', iconKey: 'circle', order: 10, acceptsDualRing: true },
  { slot: 'jade', label: 'Ngọc bội', shortLabel: 'Ngọc bội', iconKey: 'sparkles', order: 11 },
  { slot: 'treasure', label: 'Hộ thân pháp bảo', shortLabel: 'Pháp bảo', iconKey: 'sun', order: 12 },
];

export const EQUIP_SLOT_ORDER: EquipSlot[] = EQUIP_SLOTS_12.map((s) => s.slot);
export const EQUIP_SLOT_META: Record<EquipSlot, EquipSlotMeta> = Object.fromEntries(
  EQUIP_SLOTS_12.map((s) => [s.slot, s])
) as Record<EquipSlot, EquipSlotMeta>;

export const QUALITY_9_ORDER: EquipmentQuality9[] = [
  'pham_pham',
  'ha_pham',
  'trung_pham',
  'thuong_pham',
  'cuc_pham',
  'linh_khi',
  'bao_khi',
  'dao_khi',
  'tien_khi',
];

export const QUALITY_9_META: Record<
  EquipmentQuality9,
  { label: string; color: string; statMult: number; enhanceCap: number; rarity: Rarity }
> = {
  pham_pham: { label: 'Phàm phẩm', color: '#9d8e76', statMult: 0.9, enhanceCap: 6, rarity: 'Phàm' },
  ha_pham: { label: 'Hạ phẩm', color: '#c8ba9f', statMult: 1.0, enhanceCap: 7, rarity: 'Phàm' },
  trung_pham: { label: 'Trung phẩm', color: '#7ee3c7', statMult: 1.12, enhanceCap: 8, rarity: 'Hoàng' },
  thuong_pham: { label: 'Thượng phẩm', color: '#60b5f5', statMult: 1.25, enhanceCap: 9, rarity: 'Huyền' },
  cuc_pham: { label: 'Cực phẩm', color: '#d4a853', statMult: 1.4, enhanceCap: 10, rarity: 'Huyền' },
  linh_khi: { label: 'Linh khí', color: '#4fd1b0', statMult: 1.55, enhanceCap: 10, rarity: 'Địa' },
  bao_khi: { label: 'Bảo khí', color: '#e59a54', statMult: 1.75, enhanceCap: 11, rarity: 'Địa' },
  dao_khi: { label: 'Đạo khí', color: '#df6464', statMult: 2.0, enhanceCap: 12, rarity: 'Thiên' },
  tien_khi: { label: 'Tiên khí', color: '#f2d99b', statMult: 2.35, enhanceCap: 12, rarity: 'Tiên' },
};

export interface HiddenAffixDef {
  id: string;
  name: string;
  description: string;
  statBonus?: Partial<CoreStats>;
  extended?: ExtendedStats;
}

export const EQUIPMENT_HIDDEN_AFFIXES: HiddenAffixDef[] = [
  { id: 'aff_skill_dmg', name: 'Đạo Vận', description: '+6% sát thương kỹ năng', extended: { skillDmgPct: 6 } },
  { id: 'aff_elem_dmg', name: 'Ngũ Hành Thông', description: '+8% sát thương ngũ hành', extended: { elementDmgPct: 8 } },
  { id: 'aff_lifesteal', name: 'Huyết Phệ', description: '+4% hút sinh mệnh', extended: { lifestealPct: 4 } },
  { id: 'aff_mp_drain', name: 'Hấp Linh', description: '+4% hút linh lực', extended: { mpDrainPct: 4 } },
  { id: 'aff_status_res', name: 'Bất Xâm', description: '+8% kháng hiệu ứng', extended: { statusResPct: 8 } },
  { id: 'aff_crit', name: 'Phá Không', description: '+5% tỷ lệ bạo kích', extended: { critPct: 5 } },
  { id: 'aff_beast_dmg', name: 'Trảm Yêu', description: '+10% sát thương lên yêu thú', extended: { beastDmgPct: 10 } },
  { id: 'aff_trib_res', name: 'Tị Lôi', description: '+6% giảm sát thương Thiên Kiếp', extended: { tribulationResistPct: 6 } },
  { id: 'aff_pill_eff', name: 'Đan Dược Hưởng', description: '+8% hiệu quả đan dược', extended: { pillEffPct: 8 } },
  { id: 'aff_detect', name: 'Thấu Thị', description: '+10% phát hiện địch & bẫy', extended: { detectPct: 10 } },
];

export const EQUIPMENT_HIDDEN_AFFIX_MAP: Record<string, HiddenAffixDef> = Object.fromEntries(
  EQUIPMENT_HIDDEN_AFFIXES.map((a) => [a.id, a])
);

export const ENHANCE_MAX_LEVEL = 12;
export const REFINE_MAX_LEVEL = 5;
export const APPRAISE_COST_BASE = 25;
export const SOCKET_COST_STONES = 15;
export const UNSOCKET_COST_STONES = 10;

export function getEnhanceRule(nextLevel: number): { stoneCost: number; successPct: number; riskDowngrade: boolean } {
  const lv = Math.max(1, Math.min(ENHANCE_MAX_LEVEL, nextLevel));
  return {
    stoneCost: Math.round(25 * Math.pow(1.48, lv - 1)),
    successPct: Math.max(22, Math.round(98 - (lv - 1) * 7.2)),
    riskDowngrade: lv >= 6,
  };
}

export function getRefineRule(nextLevel: number): { stoneCost: number; oreCost: number } {
  const lv = Math.max(1, Math.min(REFINE_MAX_LEVEL, nextLevel));
  return {
    stoneCost: Math.round(60 * Math.pow(1.75, lv - 1)),
    oreCost: lv,
  };
}

export const SOCKETABLE_STONES: ItemDef[] = [
  {
    id: 'kham_kim_tinh',
    name: 'Kim Tinh Thạch',
    category: 'khoang_thach',
    rarity: 'Hoàng',
    price: 95,
    description: 'Linh thạch khảm trang bị: +6 ATK, +4% xuyên giáp.',
    element: 'Kim',
    socketStoneStats: { atk: 6 },
    socketStoneExtended: { armorPenPct: 4 },
  },
  {
    id: 'kham_moc_tam',
    name: 'Mộc Tâm Ngọc',
    category: 'khoang_thach',
    rarity: 'Hoàng',
    price: 95,
    description: 'Linh thạch khảm trang bị: +45 HP, +5% hiệu quả đan dược.',
    element: 'Mộc',
    socketStoneStats: { maxHp: 45 },
    socketStoneExtended: { pillEffPct: 5 },
  },
  {
    id: 'kham_thuy_phach',
    name: 'Thủy Phách Châu',
    category: 'khoang_thach',
    rarity: 'Huyền',
    price: 120,
    description: 'Linh thạch khảm trang bị: +35 MP, +3% hút linh lực.',
    element: 'Thủy',
    socketStoneStats: { maxMp: 35 },
    socketStoneExtended: { mpDrainPct: 3 },
  },
  {
    id: 'kham_hoa_hon',
    name: 'Hỏa Hồn Thạch',
    category: 'khoang_thach',
    rarity: 'Huyền',
    price: 130,
    description: 'Linh thạch khảm trang bị: +8 ATK, +4% bạo kích.',
    element: 'Hỏa',
    socketStoneStats: { atk: 8 },
    socketStoneExtended: { critPct: 4 },
  },
  {
    id: 'kham_tho_huyen',
    name: 'Huyền Thổ Tinh',
    category: 'khoang_thach',
    rarity: 'Huyền',
    price: 120,
    description: 'Linh thạch khảm trang bị: +7 DEF, +5% kháng hiệu ứng.',
    element: 'Thổ',
    socketStoneStats: { def: 7 },
    socketStoneExtended: { statusResPct: 5 },
  },
  {
    id: 'kham_loi_linh',
    name: 'Lôi Linh Thạch',
    category: 'khoang_thach',
    rarity: 'Địa',
    price: 220,
    description: 'Linh thạch khảm trang bị: +5 SPD, +6% giảm sát thương Thiên Kiếp.',
    element: 'Lôi',
    socketStoneStats: { spd: 5 },
    socketStoneExtended: { tribulationResistPct: 6 },
  },
];

export const SOCKETABLE_STONE_MAP: Record<string, ItemDef> = Object.fromEntries(
  SOCKETABLE_STONES.map((s) => [s.id, s])
);

function mkEq(
  id: string,
  name: string,
  equipSlot: EquipSlot,
  weaponArchetype: WeaponArchetype,
  quality9: EquipmentQuality9,
  element: ElementType,
  minRealm: number,
  price: number,
  statBonus: Partial<CoreStats>,
  extendedStats: ExtendedStats,
  description: string,
  opts?: {
    reqRootBone?: number;
    reqElement?: ElementType;
    acceptDualRing?: boolean;
    maxDurability?: number;
    maxSockets?: number;
    specialEffectDesc?: string;
    specialEffects?: EquipmentSpecialEffect[];
  }
): ItemDef {
  const qMeta = QUALITY_9_META[quality9];
  return {
    id,
    name,
    category: 'phap_bao',
    rarity: qMeta.rarity,
    price,
    description,
    equipSlot,
    acceptDualRing: opts?.acceptDualRing ?? (equipSlot === 'ring_left' || equipSlot === 'ring_right'),
    weaponArchetype,
    equipmentQuality9: quality9,
    element,
    minRealm,
    reqRootBone: opts?.reqRootBone,
    reqElement: opts?.reqElement,
    maxDurability: opts?.maxDurability ?? 80 + minRealm * 25,
    maxSockets: opts?.maxSockets ?? (minRealm >= 4 ? 2 : 1),
    statBonus,
    extendedStats,
    specialEffectDesc: opts?.specialEffectDesc,
    specialEffects: opts?.specialEffects,
  };
}

// 60+ distinct equipment definitions across all 12 slots & archetypes
export const PHASE5_EQUIPMENTS: ItemDef[] = [
  // === WEAPON (12 items covering sword, blade, spear, halberd, bow, flying sword, staff) ===
  mkEq('eq_w_tiet_kiem', 'Thiết Tích Kiếm', 'weapon', 'kiem', 'pham_pham', 'Kim', 0, 75, { atk: 10, spd: 2 }, { accPct: 4 }, 'Kiếm sắt cân bằng, dễ điều khiển cho tán tu mới nhập môn.'),
  mkEq('eq_w_xich_dao', 'Xích Phong Đao', 'weapon', 'dao', 'ha_pham', 'Hỏa', 0, 95, { atk: 14, def: 1 }, { critPct: 3 }, 'Đao nặng lưỡi đỏ, chém mạnh nhưng hơi chậm.'),
  mkEq('eq_w_linh_thuong', 'Linh Văn Thương', 'weapon', 'thuong', 'trung_pham', 'Kim', 1, 165, { atk: 20, spd: 2 }, { armorPenPct: 8 }, 'Thương dài khắc linh văn xuyên giáp.'),
  mkEq('eq_w_ba_kich', 'Huyền Thiết Chiến Kích', 'weapon', 'kich', 'thuong_pham', 'Thổ', 1, 220, { atk: 26, maxHp: 35 }, { armorPenPct: 10, beastDmgPct: 8 }, 'Chiến kích nặng ngàn cân, khắc chế yêu thú da dày.'),
  mkEq('eq_w_van_cung', 'Lạc Vân Cung', 'weapon', 'cung', 'trung_pham', 'Phong', 1, 195, { atk: 19, spd: 5 }, { accPct: 10, critPct: 5 }, 'Cung gỗ gió nhẹ, bắn tên tầm xa cực chuẩn.'),
  mkEq('eq_w_thanh_lien_pk', 'Thanh Liên Phi Kiếm', 'weapon', 'phi_kiem', 'cuc_pham', 'Mộc', 2, 420, { atk: 38, spd: 6, spiritSense: 5 }, { skillDmgPct: 8, accPct: 8 }, 'Phi kiếm ngự không linh động của đệ tử tinh anh.'),
  mkEq('eq_w_thuy_nguyet_tr', 'Thủy Nguyệt Pháp Trượng', 'weapon', 'phap_truong', 'linh_khi', 'Thủy', 2, 460, { atk: 34, maxMp: 85, comprehension: 4 }, { elementDmgPct: 12, mpDrainPct: 4 }, 'Pháp trượng khuếch đại pháp thuật ngũ hành.'),
  mkEq('eq_w_tieu_loi_kiem', 'Tử Lôi Thần Kiếm', 'weapon', 'kiem', 'linh_khi', 'Lôi', 3, 760, { atk: 62, spd: 8 }, { critPct: 8, elementDmgPct: 10 }, 'Kiếm khí kèm theo lôi điện, chấn áp ma đạo.', { reqRootBone: 14 }),
  mkEq('eq_w_huyet_tram_dao', 'Huyết Trảm Cuồng Đao', 'weapon', 'dao', 'bao_khi', 'Hỏa', 3, 880, { atk: 78, maxHp: 90 }, { lifestealPct: 7, critPct: 6 }, 'Ma đao hút huyết nuôi lưỡi, càng chiến càng hăng.', {
    reqRootBone: 15,
    specialEffectDesc: 'Huyết Chiến: +14% ST khi HP dưới 40%',
    specialEffects: [{ id: 'fx_lowhp_huyet_tram', label: 'Huyết Chiến', description: '+14% sát thương khi HP dưới 40%', kind: 'low_hp_dmg', value: 14, condition: 'HP < 40%', stackGroup: 'low_hp_dmg' }],
  }),
  mkEq('eq_w_han_bang_cung', 'Hàn Băng Tuyệt Cung', 'weapon', 'cung', 'bao_khi', 'Băng', 4, 1350, { atk: 98, spd: 12 }, { accPct: 14, armorPenPct: 10 }, 'Mỗi mũi tên đóng băng linh mạch đối thủ.'),
  mkEq('eq_w_thai_at_pk', 'Thái Ất Chân Kiếm', 'weapon', 'phi_kiem', 'dao_khi', 'Kim', 5, 2400, { atk: 155, spd: 16, spiritSense: 12 }, { skillDmgPct: 16, armorPenPct: 14 }, 'Đạo khí ngự kiếm vạn dặm không rơi.', {
    specialEffectDesc: 'Trảm Tướng: +15% ST lên Boss & Thủ lĩnh',
    specialEffects: [{ id: 'fx_boss_thai_at', label: 'Trảm Tướng', description: '+15% sát thương lên Boss', kind: 'boss_dmg', value: 15, condition: 'Mục tiêu Boss', stackGroup: 'boss_dmg' }],
  }),
  mkEq('eq_w_hon_don_tr', 'Hỗn Độn Tiên Trượng', 'weapon', 'phap_truong', 'tien_khi', 'Vô', 6, 4800, { atk: 230, maxMp: 320, comprehension: 14 }, { elementDmgPct: 24, skillDmgPct: 18 }, 'Tiên khí thượng cổ, điều khiển vạn pháp quy tông.'),

  // === OFFHAND (5 items) ===
  mkEq('eq_o_moc_khien', 'Thiết Mộc Khiên', 'offhand', 'khien', 'pham_pham', 'Mộc', 0, 65, { def: 8, maxHp: 25 }, { critResPct: 4 }, 'Khiên gỗ bọc sắt cản đòn cận chiến.'),
  mkEq('eq_o_huyen_giap_k', 'Huyền Quy Trọng Khiên', 'offhand', 'khien', 'thuong_pham', 'Thủy', 1, 190, { def: 18, maxHp: 65 }, { statusResPct: 6, critResPct: 6 }, 'Phòng ngự kiên cố, giảm nguy cơ choáng và độc.', {
    specialEffectDesc: 'Quy Giáp: -8% sát thương nhận vào',
    specialEffects: [{ id: 'fx_dr_huyen_quy', label: 'Quy Giáp', description: 'Giảm 8% sát thương nhận vào', kind: 'dmg_reduction', value: 8, stackGroup: 'dmg_reduction' }],
  }),
  mkEq('eq_o_song_doan_pk', 'Tử Mẫu Đoản Kiếm', 'offhand', 'phi_kiem', 'cuc_pham', 'Kim', 2, 340, { atk: 22, spd: 5 }, { critPct: 5, accPct: 5 }, 'Đoản kiếm phụ trợ liên kích và đỡ đòn.'),
  mkEq('eq_o_van_linh_phien', 'Vạn Linh Pháp Phiến', 'offhand', 'phap_bao', 'bao_khi', 'Phong', 3, 690, { atk: 28, def: 24, maxMp: 110 }, { elementDmgPct: 10, evaPct: 6 }, 'Quạt pháp bảo vừa công vừa thủ.'),
  mkEq('eq_o_can_khon_k', 'Càn Khôn Linh Khiên', 'offhand', 'khien', 'dao_khi', 'Thổ', 4, 1500, { def: 62, maxHp: 260 }, { critResPct: 12, statusResPct: 12 }, 'Phản chấn khí lực, hộ vệ thân thể trước đại kiếp.', {
    specialEffectDesc: 'Phản Chấn: phản 10% sát thương & giảm 10% ST nhận',
    specialEffects: [
      { id: 'fx_ref_can_khon', label: 'Phản Chấn', description: 'Phản lại 10% sát thương địch gây ra', kind: 'reflect', value: 10, stackGroup: 'reflect' },
      { id: 'fx_dr_can_khon', label: 'Càn Khôn Hộ Thể', description: 'Giảm 10% sát thương nhận vào', kind: 'dmg_reduction', value: 10, stackGroup: 'dmg_reduction' },
    ],
  }),

  // === HELMET (5 items) ===
  mkEq('eq_h_vai_quan', 'Thanh Bố Đạo Quan', 'helmet', 'giap', 'pham_pham', 'Vô', 0, 50, { def: 4, maxMp: 15 }, { detectPct: 3 }, 'Mũ đạo sĩ giản dị giúp ngưng thần.'),
  mkEq('eq_h_linh_duc_m', 'Linh Dực Mũ Sắt', 'helmet', 'giap', 'trung_pham', 'Kim', 1, 130, { def: 9, spiritSense: 3 }, { accPct: 4, detectPct: 6 }, 'Mũ chiến khắc phù hộ não.'),
  mkEq('eq_h_ngung_hon_q', 'Ngưng Hồn Kim Quan', 'helmet', 'giap', 'cuc_pham', 'Lôi', 2, 320, { def: 15, spiritSense: 8, maxMp: 60 }, { statusResPct: 8, critResPct: 5 }, 'Định tâm thần, kháng mê hoặc và tâm ma.'),
  mkEq('eq_h_phung_vu_m', 'Phụng Vũ Thần Mạo', 'helmet', 'giap', 'bao_khi', 'Hỏa', 3, 640, { def: 26, spiritSense: 12, comprehension: 5 }, { elementDmgPct: 8, detectPct: 10 }, 'Tỏa ra nhiệt huyết, soi thấu sát khí xung quanh.'),
  mkEq('eq_h_thai_hu_q', 'Thái Hư Đạo Quan', 'helmet', 'giap', 'dao_khi', 'Vô', 5, 1900, { def: 48, spiritSense: 22, maxMp: 190 }, { statusResPct: 15, tribulationResistPct: 8 }, 'Thần thức bao trùm phương viên trăm dặm.'),

  // === ARMOR (6 items) ===
  mkEq('eq_a_thanh_bao', 'Thanh Vân Đạo Bào', 'armor', 'giap', 'ha_pham', 'Mộc', 0, 85, { def: 9, maxHp: 40 }, { statusResPct: 2 }, 'Đạo bào dệt từ sợi linh ma bền chắc.'),
  mkEq('eq_a_thiet_giap', 'Huyền Thiết Lân Giáp', 'armor', 'giap', 'trung_pham', 'Thổ', 1, 185, { def: 18, maxHp: 90 }, { critResPct: 5 }, 'Áo giáp vảy sắt phòng ngự vững chãi.'),
  mkEq('eq_a_kim_ti_giap', 'Kim Ti Nhuyễn Giáp', 'armor', 'giap', 'cuc_pham', 'Kim', 2, 410, { def: 29, maxHp: 150, spd: 3 }, { evaPct: 5, critResPct: 7 }, 'Áo lót tơ vàng nhẹ như không mà đao thương bất nhập.'),
  mkEq('eq_a_huyen_vu_b', 'Huyền Vũ Bảo Giáp', 'armor', 'giap', 'linh_khi', 'Thủy', 3, 790, { def: 48, maxHp: 260 }, { statusResPct: 10, tribulationResistPct: 6 }, 'Ngưng tụ khí huyền vũ chống lôi kiếp.'),
  mkEq('eq_a_phuong_hoang_y', 'Chu Tước Liệt Diễm Y', 'armor', 'giap', 'bao_khi', 'Hỏa', 4, 1450, { def: 68, maxHp: 390, atk: 18 }, { elementDmgPct: 9, pillEffPct: 8 }, 'Lửa thiêng hộ thân, xua tan hàn độc.'),
  mkEq('eq_a_bat_diet_giap', 'Bất Diệt Tiên Y', 'armor', 'giap', 'tien_khi', 'Vô', 6, 4200, { def: 135, maxHp: 820, maxMp: 240 }, { critResPct: 16, tribulationResistPct: 14 }, 'Tiên y dệt từ ráng chiều cửu thiên.'),

  // === GLOVES (4 items) ===
  mkEq('eq_g_da_yeu_t', 'Bì Yêu Thủ Sáo', 'gloves', 'giap', 'pham_pham', 'Thổ', 0, 55, { atk: 4, def: 4 }, { accPct: 3 }, 'Bao tay da yêu thú giúp cầm binh khí chắc chắn.'),
  mkEq('eq_g_thiet_quyen', 'Thiết Quyền Hộ Uyển', 'gloves', 'giap', 'trung_pham', 'Kim', 1, 140, { atk: 10, def: 8 }, { critPct: 4, armorPenPct: 3 }, 'Gia cố lực chưởng và sát thương cận chiến.'),
  mkEq('eq_g_han_ngoc_g', 'Hàn Ngọc Luyện Thủ', 'gloves', 'giap', 'linh_khi', 'Băng', 2, 330, { atk: 18, def: 13, comprehension: 3 }, { pillEffPct: 8, skillDmgPct: 5 }, 'Ổn định hỏa hầu luyện đan và phát chiêu chuẩn xác.'),
  mkEq('eq_g_long_trao_g', 'Chân Long Trảo Uyển', 'gloves', 'giap', 'dao_khi', 'Lôi', 4, 1280, { atk: 46, def: 32 }, { critPct: 8, armorPenPct: 10 }, 'Tích tụ lôi kình nơi đầu ngón tay.'),

  // === PANTS (4 items) ===
  mkEq('eq_p_hanh_trang', 'Luyện Võ Hạ Trang', 'pants', 'giap', 'pham_pham', 'Vô', 0, 55, { def: 5, maxHp: 30 }, { evaPct: 2 }, 'Quần vải linh bền chắc cho hành trình xa.'),
  mkEq('eq_p_phong_ho_p', 'Phong Hổ Hộ Thối', 'pants', 'giap', 'thuong_pham', 'Phong', 1, 160, { def: 12, maxHp: 65, spd: 3 }, { evaPct: 5 }, 'Gọn nhẹ, hỗ trợ thân pháp linh hoạt.'),
  mkEq('eq_p_thuy_long_p', 'Thủy Long Chiến Khố', 'pants', 'giap', 'linh_khi', 'Thủy', 3, 620, { def: 32, maxHp: 190, spd: 5 }, { statusResPct: 7, evaPct: 6 }, 'Chống lầy lội, băng độc và trói buộc.'),
  mkEq('eq_p_huyen_thien_p', 'Huyền Thiên Chiến Quần', 'pants', 'giap', 'bao_khi', 'Thổ', 4, 1200, { def: 52, maxHp: 320 }, { critResPct: 9, beastDmgPct: 8 }, 'Thế đứng bất động như núi.'),

  // === BOOTS (5 items) ===
  mkEq('eq_b_thao_ngo', 'Thanh Phong Thảo Ngoa', 'boots', 'giap', 'pham_pham', 'Phong', 0, 60, { spd: 4, def: 2 }, { evaPct: 3 }, 'Giày nhẹ bước trên núi dốc.'),
  mkEq('eq_b_van_hanh_b', 'Vân Hành Ngoa', 'boots', 'giap', 'trung_pham', 'Phong', 1, 155, { spd: 8, def: 6 }, { evaPct: 6 }, 'Khắc trận gia tốc sơ cấp dưới đế.'),
  mkEq('eq_b_bang_tam_b', 'Băng Tâm Bộ Ngoa', 'boots', 'giap', 'cuc_pham', 'Băng', 2, 360, { spd: 13, def: 10 }, { evaPct: 9, detectPct: 5 }, 'Đạp tuyết vô thanh, dễ thoát thân hiểm cảnh.'),
  mkEq('eq_b_loi_quang_b', 'Lôi Quang Thần Ngoa', 'boots', 'giap', 'bao_khi', 'Lôi', 3, 720, { spd: 21, def: 18 }, { evaPct: 12, accPct: 5 }, 'Lướt đi như tia chớp giữa chiến trường.'),
  mkEq('eq_b_hu_khong_b', 'Hư Không Đạp Thiên Ngoa', 'boots', 'giap', 'dao_khi', 'Vô', 5, 1980, { spd: 34, def: 32 }, { evaPct: 16, critPct: 6 }, 'Mỗi bước vượt ngang linh khí hư không.'),

  // === NECKLACE (4 items) ===
  mkEq('eq_n_linh_châu', 'Thanh Tâm Hạng Liên', 'necklace', 'phap_bao', 'ha_pham', 'Thủy', 0, 80, { maxMp: 35, spiritSense: 2 }, { statusResPct: 3 }, 'Chuỗi hạt mát lạnh giữ tâm cảnh ổn định.'),
  mkEq('eq_n_huyet_ngoc_n', 'Huyết Ngọc Hạng Liên', 'necklace', 'phap_bao', 'thuong_pham', 'Hỏa', 1, 210, { maxHp: 85, atk: 8 }, { lifestealPct: 4 }, 'Hút chút tinh huyết khi tấn công.'),
  mkEq('eq_n_tu_than_n', 'Tụ Thần Phù Liên', 'necklace', 'phap_bao', 'linh_khi', 'Lôi', 3, 660, { maxMp: 160, spiritSense: 10 }, { skillDmgPct: 8, detectPct: 8 }, 'Phóng đại thần thức và uy lực pháp quyết.'),
  mkEq('eq_n_thai_duong_n', 'Thái Dương Thánh Liên', 'necklace', 'phap_bao', 'tien_khi', 'Hỏa', 5, 2900, { maxHp: 380, maxMp: 280, atk: 35 }, { elementDmgPct: 15, tribulationResistPct: 10 }, 'Tia sáng chí dương đốt cháy mọi tà chướng.'),

  // === RINGS (6 items – usable in ring_left or ring_right!) ===
  mkEq('eq_r_thanh_dong', 'Thanh Đồng Giới Chỉ', 'ring_left', 'nhan', 'pham_pham', 'Kim', 0, 60, { atk: 3, maxMp: 15 }, { accPct: 2 }, 'Nhẫn đồng cũ khắc phù tụ khí nhỏ.', { acceptDualRing: true }),
  mkEq('eq_r_xich_diem', 'Xích Diễm Linh Giới', 'ring_right', 'nhan', 'trung_pham', 'Hỏa', 1, 175, { atk: 9, maxMp: 35 }, { critPct: 4, elementDmgPct: 4 }, 'Tăng uy lực hỏa công và sát thương chí mạng.', { acceptDualRing: true }),
  mkEq('eq_r_thanh_van_r', 'Thanh Vân Ngự Linh Giới', 'ring_left', 'nhan', 'thuong_pham', 'Mộc', 1, 220, { spiritSense: 5, luck: 3 }, { beastDmgPct: 8, pillEffPct: 5 }, 'Hỗ trợ điều khiển linh thú và cảm ứng dược thảo.', { acceptDualRing: true }),
  mkEq('eq_r_huyen_am_r', 'Huyền Âm Hút Hồn Giới', 'ring_right', 'nhan', 'cuc_pham', 'Thủy', 2, 410, { maxMp: 90, atk: 12 }, { mpDrainPct: 6, lifestealPct: 3 }, 'Hút linh lực đối phương trong mỗi đòn đánh.', { acceptDualRing: true }),
  mkEq('eq_r_kim_cang_r', 'Kim Cang Bất Hoại Giới', 'ring_left', 'nhan', 'bao_khi', 'Thổ', 3, 780, { def: 24, maxHp: 180 }, { critResPct: 8, statusResPct: 8 }, 'Giảm mạnh chấn thương khi bị tập kích.', { acceptDualRing: true }),
  mkEq('eq_r_van_dao_r', 'Vạn Đạo Tiên Giới', 'ring_right', 'nhan', 'dao_khi', 'Vô', 5, 2200, { atk: 42, def: 32, luck: 8, comprehension: 8 }, { skillDmgPct: 12, critPct: 8 }, 'Tượng trưng cho đạo hạnh uyên thâm.', { acceptDualRing: true }),

  // === JADE (4 items) ===
  mkEq('eq_j_an_than', 'An Thần Bạch Ngọc', 'jade', 'ngoc_boi', 'ha_pham', 'Thủy', 0, 80, { comprehension: 2, maxMp: 25 }, { statusResPct: 4 }, 'Ngọc bội ôn nhuận dưỡng thần.'),
  mkEq('eq_j_ngu_hanh_j', 'Ngũ Hành Linh Bội', 'jade', 'ngoc_boi', 'thuong_pham', 'Vô', 1, 240, { atk: 7, def: 7, comprehension: 4 }, { elementDmgPct: 7, cultivationPct: 5 }, 'Cân bằng ngũ hành tăng nhẹ tốc độ tu luyện.', {
    specialEffectDesc: 'Thông Minh: +10% Ngộ Đạo',
    specialEffects: [{ id: 'fx_enl_ngu_hanh', label: 'Thông Minh', description: '+10% Ngộ Đạo nhận được', kind: 'enlightenment_bonus', value: 10, stackGroup: 'enlightenment' }],
  }),
  mkEq('eq_j_dan_su_j', 'Đan Sư Dược Ngọc', 'jade', 'ngoc_boi', 'linh_khi', 'Mộc', 2, 440, { maxHp: 110, luck: 5 }, { pillEffPct: 14, statusResPct: 6 }, 'Khuếch đại dược tính đan dược.'),
  mkEq('eq_j_thien_co_j', 'Thiên Cơ Cổ Bội', 'jade', 'ngoc_boi', 'bao_khi', 'Vô', 4, 1480, { spiritSense: 18, luck: 10, comprehension: 10 }, { detectPct: 16, tribulationResistPct: 8 }, 'Cảm ứng thiên cơ, né tránh hiểm họa.', {
    specialEffectDesc: '+16% cảm tri & +5% đột phá',
    specialEffects: [{ id: 'fx_bt_thien_co', label: 'Thiên Cơ Hộ Đạo', description: '+5% tỷ lệ đột phá', kind: 'breakthrough_bonus', value: 5, stackGroup: 'breakthrough_gear' }],
  }),

  // === TREASURE (5 items) ===
  mkEq('eq_t_dong_kinh', 'Chiếu Yêu Đồng Kính', 'treasure', 'ho_than', 'ha_pham', 'Kim', 0, 95, { spiritSense: 4, def: 4 }, { detectPct: 8, beastDmgPct: 5 }, 'Kính đồng soi rõ yêu khí quanh thân.'),
  mkEq('eq_t_ho_tam_b', 'Hộ Tâm Cổ Bài', 'treasure', 'ho_than', 'trung_pham', 'Thổ', 1, 210, { maxHp: 120, def: 12 }, { tribulationResistPct: 5 }, 'Chặn bớt sát thương sinh tử khi gặp nạn.'),
  mkEq('eq_t_bat_quai_l', 'Bát Quái Tị Lôi Luân', 'treasure', 'ho_than', 'linh_khi', 'Lôi', 2, 520, { def: 22, maxMp: 110 }, { tribulationResistPct: 12, statusResPct: 8 }, 'Chuyên dụng giảm uy lực lôi kiếp khi đột phá.', {
    specialEffectDesc: 'Tị Lôi: +6% tỷ lệ đột phá',
    specialEffects: [{ id: 'fx_bt_bat_quai', label: 'Bát Quái Trấn Tâm', description: '+6% tỷ lệ đột phá', kind: 'breakthrough_bonus', value: 6, stackGroup: 'breakthrough_gear' }],
  }),
  mkEq('eq_t_son_ha_a', 'Sơn Hà Ấn Ký', 'treasure', 'ho_than', 'bao_khi', 'Thổ', 4, 1650, { atk: 44, def: 44, maxHp: 280 }, { beastDmgPct: 14, armorPenPct: 8 }, 'Trấn áp quần yêu bằng trọng thế núi sông.', {
    specialEffectDesc: 'Trấn Sơn: +12% ST lên Boss',
    specialEffects: [{ id: 'fx_boss_son_ha', label: 'Trấn Sơn', description: '+12% sát thương lên Boss', kind: 'boss_dmg', value: 12, stackGroup: 'boss_dmg' }],
  }),
  mkEq('eq_t_hon_don_chung', 'Hỗn Độn Hộ Đạo Chung', 'treasure', 'ho_than', 'tien_khi', 'Vô', 6, 5200, { maxHp: 680, def: 110, spiritSense: 20 }, { tribulationResistPct: 22, statusResPct: 16 }, 'Tiên khí trấn thế, chuông vang cản vạn kiếp.', {
    specialEffectDesc: 'Hộ Đạo: -12% ST nhận & phản 10% ST',
    specialEffects: [
      { id: 'fx_dr_hon_don', label: 'Hộ Đạo Chung Ảnh', description: 'Giảm 12% sát thương nhận vào', kind: 'dmg_reduction', value: 12, stackGroup: 'dmg_reduction' },
      { id: 'fx_ref_hon_don', label: 'Chung Chấn', description: 'Phản 10% sát thương nhận vào', kind: 'reflect', value: 10, stackGroup: 'reflect' },
    ],
  }),
];
