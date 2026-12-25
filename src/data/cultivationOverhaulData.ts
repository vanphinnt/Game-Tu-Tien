import { CULTIVATION_BALANCE } from './cultivationBalanceConfig';
import type {
  DaoFortuneDef,
  DaoFortuneRarity,
  FoundationPathId,
  ItemDef,
  Rarity,
  SpiritRootQualityId,
  TechniqueTalentModEffect,
} from '../types/game';

/**
 * 10 canonical major realms power budget & stat allocation weights.
 * Used as the single source of truth across player, NPC, enemy, and UI previews.
 */
export const REALM_POWER_BUDGET: readonly number[] = [
  1, // 0: Luyện Khí
  2.4, // 1: Trúc Cơ
  5.5, // 2: Kim Đan
  12, // 3: Nguyên Anh
  26, // 4: Hóa Thần
  55, // 5: Luyện Hư
  115, // 6: Hợp Thể
  240, // 7: Đại Thừa
  500, // 8: Độ Kiếp
  1000, // 9: Đăng Tiên
] as const;

export const REALM_STAT_BUDGET_WEIGHTS = {
  hp: 0.2,
  mp: 0.12,
  atk: 0.25,
  def: 0.2,
  speedAccEva: 0.1,
  resAndOther: 0.13,
} as const;

export const SUB_STAGE_STEP_POWER = 0.035; // M(R,s) = M_R * (1 + 0.035 * (s - 1))
export const SUB_STAGE_STEP_EXP = CULTIVATION_BALANCE.subStageStepExp;
export const EXP_BASE_ZERO = CULTIVATION_BALANCE.expBaseZero;
export const EXP_REALM_RATIO = CULTIVATION_BALANCE.expRealmRatio;

export const SPIRIT_ROOT_QUALITY_ORDER: readonly SpiritRootQualityId[] = [
  'phe',
  'tap',
  'ha',
  'trung',
  'thuong',
  'cuc',
  'tien',
] as const;

export const SPIRIT_ROOT_QUALITY_META: Record<
  SpiritRootQualityId,
  { label: string; color: string; cultMult: number; breakthroughBonus: number; purityBase: number }
> = {
  phe: { label: 'Phế phẩm', color: '#9d8e76', cultMult: 0.8, breakthroughBonus: -6, purityBase: 28 },
  tap: { label: 'Tạp phẩm', color: '#b0a28a', cultMult: 0.92, breakthroughBonus: -2, purityBase: 40 },
  ha: { label: 'Hạ phẩm', color: '#7ee3c7', cultMult: 1.05, breakthroughBonus: 0, purityBase: 52 },
  trung: { label: 'Trung phẩm', color: '#4fd1b0', cultMult: 1.25, breakthroughBonus: 5, purityBase: 65 },
  thuong: { label: 'Thượng phẩm', color: '#60b5f5', cultMult: 1.48, breakthroughBonus: 10, purityBase: 78 },
  cuc: { label: 'Cực phẩm', color: '#d4a853', cultMult: 1.72, breakthroughBonus: 12, purityBase: 89 },
  tien: { label: 'Tiên phẩm', color: '#f2d99b', cultMult: 1.95, breakthroughBonus: 15, purityBase: 97 },
};

export interface FoundationPathDef {
  id: FoundationPathId;
  name: string;
  shortName: string;
  growthMultiplier: number; // Applied ONCE to realm growth delta, never compounded per breakthrough
  breakthroughBonusPct: number; // Applied at Trúc Cơ attempt & slight stability bonus
  failPenaltyScale: number; // Multiplier on failure setback
  survivalBonusPct: number;
  cultivationBonusPct: number;
  qiAbsorptionBonusPct: number;
  enlightenmentBonusPct: number;
  color: string;
  difficultyLabel: string;
  minStability: number;
  minMindset: number;
  minSpiritStones: number;
  recommendedItemId?: string;
  description: string;
  pros: string[];
  cons: string[];
}

export const FOUNDATION_PATHS: readonly FoundationPathDef[] = [
  {
    id: 'nhan',
    name: 'Nhân Đạo Cơ',
    shortName: 'Nhân Đạo',
    growthMultiplier: 1.0,
    breakthroughBonusPct: 12,
    failPenaltyScale: 0.75,
    survivalBonusPct: 10,
    cultivationBonusPct: 0,
    qiAbsorptionBonusPct: 0,
    enlightenmentBonusPct: 0,
    color: '#c8ba9f',
    difficultyLabel: 'Ổn định (Dễ)',
    minStability: 30,
    minMindset: 35,
    minSpiritStones: 0,
    recommendedItemId: 'truc_co_dan',
    description:
      'Thuận theo nhân đạo đúc nền móng vững chãi, dễ thành và không đòi hỏi kỳ vật Boss. Chỉ cần Trúc Cơ Đan và linh thạch để đột phá xác định.',
    pros: [
      'Nguyên liệu Trúc Cơ đơn giản: chỉ cần 1× Trúc Cơ Đan + 150 LT',
      'Không cần săn kỳ vật từ Boss',
      'Giảm 25% hậu quả khi đột phá các cảnh giới sau',
      '+10% hiệu quả sinh tồn & hồi phục HP/MP',
    ],
    cons: [
      'Hệ số tăng trưởng chiến lực cảnh giới: ×1.00',
      'Tiềm năng cực hạn thấp hơn Địa và Thiên Đạo Cơ',
    ],
  },
  {
    id: 'dia',
    name: 'Địa Đạo Cơ',
    shortName: 'Địa Đạo',
    growthMultiplier: 1.08,
    breakthroughBonusPct: 0,
    failPenaltyScale: 1.0,
    survivalBonusPct: 5,
    cultivationBonusPct: 8,
    qiAbsorptionBonusPct: 12,
    enlightenmentBonusPct: 4,
    color: '#4fd1b0',
    difficultyLabel: 'Cân bằng (Trung bình)',
    minStability: 55,
    minMindset: 55,
    minSpiritStones: 0,
    recommendedItemId: 'truc_co_dan',
    description:
      'Dẫn địa mạch linh khí nhập đan điền, cân bằng công thủ lẫn khả năng tích lũy tài nguyên dài lâu. Cần Trúc Cơ Đan và kỳ vật từ 1 Boss cố định.',
    pros: [
      'Hệ số tăng trưởng chiến lực cảnh giới: ×1.08',
      '+12% hiệu suất hấp thu linh khí khu vực',
      '+8% tốc độ tu luyện nền & +4% Ngộ Đạo',
      'Đột phá 100% xác định khi đủ nguyên liệu',
    ],
    cons: [
      'Yêu cầu Căn cơ ≥ 55, Tâm cảnh ≥ 55',
      'Đột phá Trúc Cơ cần: Trúc Cơ Đan + 280 LT + Địa Mạch Linh Tủy (Boss cố định Tùng Phong Cổ Viên)',
    ],
  },
  {
    id: 'thien',
    name: 'Thiên Đạo Cơ',
    shortName: 'Thiên Đạo',
    growthMultiplier: 1.16,
    breakthroughBonusPct: -14,
    failPenaltyScale: 1.45,
    survivalBonusPct: 0,
    cultivationBonusPct: 16,
    qiAbsorptionBonusPct: 20,
    enlightenmentBonusPct: 12,
    color: '#f2d99b',
    difficultyLabel: 'Nghịch thiên (Cực khó)',
    minStability: 75,
    minMindset: 72,
    minSpiritStones: 0,
    recommendedItemId: 'truc_co_dan',
    description:
      'Đoạt tạo hóa thiên địa đúc nên chí cao đạo cơ. Đòi hỏi Trúc Cơ Đan cùng 3 thiên tài địa bảo độc quyền từ 3 Boss riêng biệt (Thanh Hồ Vương, U Minh Lang Đế và Boss lưu động Huyết Văn Thanh Hổ).',
    pros: [
      'Hệ số tăng trưởng chiến lực cảnh giới: ×1.16',
      '+20% hấp thu linh khí, +16% tốc độ tu luyện',
      '+12% Ngộ Đạo & đột phá 100% xác định khi đủ 3 kỳ vật',
    ],
    cons: [
      'Yêu cầu Căn cơ ≥ 75, Tâm cảnh ≥ 72',
      'Đột phá Trúc Cơ cần: Trúc Cơ Đan + 480 LT + 3 kỳ vật từ 3 Boss riêng biệt',
      'Thất bại cảnh giới sau tăng 45% phản phệ căn cơ',
    ],
  },
] as const;

export const FOUNDATION_PATH_MAP: Record<FoundationPathId, FoundationPathDef> = Object.fromEntries(
  FOUNDATION_PATHS.map((p) => [p.id, p])
) as Record<FoundationPathId, FoundationPathDef>;

export interface MajorRealmRequirementDef {
  targetRealmIndex: number;
  title: string;
  minStability: number;
  minMindset: number;
  minSpiritSense: number;
  minEnlightenment: number;
  preferredItemIds: string[];
  preferredItemLabel: string;
  requiresCaveOrFormation?: boolean;
  tribulationWaves: number;
  notes: string;
}

export const MAJOR_REALM_REQUIREMENTS: Record<number, MajorRealmRequirementDef> = {
  1: {
    targetRealmIndex: 1,
    title: 'Đúc Đạo Cơ (Trúc Cơ)',
    minStability: 30,
    minMindset: 35,
    minSpiritSense: 10,
    minEnlightenment: 0,
    preferredItemIds: ['truc_co_dan'],
    preferredItemLabel: 'Trúc Cơ Đan (khuyến nghị)',
    tribulationWaves: 0,
    notes: 'Bắt buộc chọn duy nhất 1 lần: Nhân Đạo Cơ, Địa Đạo Cơ hoặc Thiên Đạo Cơ.',
  },
  2: {
    targetRealmIndex: 2,
    title: 'Ngưng Kim Đan',
    minStability: 40,
    minMindset: 40,
    minSpiritSense: 28,
    minEnlightenment: 5,
    preferredItemIds: ['kim_dan_dan', 'p5_dan_dot_pha_kd'],
    preferredItemLabel: 'Kim Đan Đan / linh vật ngũ hành',
    tribulationWaves: 2,
    notes: 'Cần linh lực tinh thuần và chuẩn bị kháng lôi kiếp (2 đạo).',
  },
  3: {
    targetRealmIndex: 3,
    title: 'Phá Đan Thành Anh (Nguyên Anh)',
    minStability: 45,
    minMindset: 48,
    minSpiritSense: 60,
    minEnlightenment: 12,
    preferredItemIds: ['ket_anh_dan', 'p5_dan_dot_pha_na'],
    preferredItemLabel: 'Kết Anh Đan / tài nguyên thần hồn',
    requiresCaveOrFormation: true,
    tribulationWaves: 3,
    notes: 'Khuyến nghị có động phủ hoặc trận pháp hộ thân. Thành công mở khóa mốc Đạo Vận #1.',
  },
  4: {
    targetRealmIndex: 4,
    title: 'Nguyên Anh Hóa Thần',
    minStability: 50,
    minMindset: 55,
    minSpiritSense: 150,
    minEnlightenment: 22,
    preferredItemIds: ['hoa_than_dan', 'p5_dan_dot_pha_ht'],
    preferredItemLabel: 'Hóa Thần Đan / linh vật thần hồn',
    tribulationWaves: 3,
    notes: 'Thần thức và Ngộ Đạo quyết định độ vững khi dung hợp thiên địa chi lực.',
  },
  5: {
    targetRealmIndex: 5,
    title: 'Luyện Hóa Hư Không (Luyện Hư)',
    minStability: 55,
    minMindset: 60,
    minSpiritSense: 360,
    minEnlightenment: 34,
    preferredItemIds: ['p5_dan_du_kiep', 'w5_nl_van_dao_thach'],
    preferredItemLabel: 'Tài nguyên hư không / Độ Kiếp Chân Đan',
    tribulationWaves: 4,
    notes: 'Đạo ý và tinh thuần linh lực cần được giữ ổn định trước 4 đạo lôi kiếp.',
  },
  6: {
    targetRealmIndex: 6,
    title: 'Hợp Thể Quy Nhất',
    minStability: 60,
    minMindset: 65,
    minSpiritSense: 800,
    minEnlightenment: 46,
    preferredItemIds: ['p5_dan_du_kiep'],
    preferredItemLabel: 'Linh vật tương hợp thân – hồn',
    requiresCaveOrFormation: true,
    tribulationWaves: 4,
    notes: 'Yêu cầu thân thể, thần hồn và công pháp hòa hợp. Thành công mở khóa mốc Đạo Vận #2.',
  },
  7: {
    targetRealmIndex: 7,
    title: 'Đại Thừa Viên Mãn',
    minStability: 65,
    minMindset: 70,
    minSpiritSense: 1600,
    minEnlightenment: 60,
    preferredItemIds: ['p5_dan_du_kiep'],
    preferredItemLabel: 'Đạo Quả / Bản nguyên linh vật',
    tribulationWaves: 5,
    notes: 'Cần Đạo Tâm kiên định để ngưng tụ Đạo Quả qua 5 đạo thiên kiếp.',
  },
  8: {
    targetRealmIndex: 8,
    title: 'Bước Vào Độ Kiếp',
    minStability: 70,
    minMindset: 75,
    minSpiritSense: 3200,
    minEnlightenment: 72,
    preferredItemIds: ['p5_dan_du_kiep'],
    preferredItemLabel: 'Pháp bảo & trận pháp hộ kiếp',
    requiresCaveOrFormation: true,
    tribulationWaves: 9,
    notes: 'Chín đạo thiên kiếp liên hoàn! Thành công mở khóa mốc Đạo Vận #3.',
  },
  9: {
    targetRealmIndex: 9,
    title: 'Đăng Tiên (Tiên Kiếp)',
    minStability: 75,
    minMindset: 80,
    minSpiritSense: 6000,
    minEnlightenment: 85,
    preferredItemIds: ['p5_dan_du_kiep'],
    preferredItemLabel: 'Đạo Quả hoàn chỉnh & Tiên bảo hộ kiếp',
    requiresCaveOrFormation: true,
    tribulationWaves: 9,
    notes: 'Tiên kiếp đặc biệt phá toái hư không, thành tựu Đăng Tiên chi cảnh.',
  },
};

export const DAO_FORTUNE_RARITY_COLOR: Record<DaoFortuneRarity, string> = {
  Phàm: '#c8ba9f',
  Linh: '#4fd1b0',
  Bảo: '#60b5f5',
  Đạo: '#d4a853',
  Tiên: '#f2d99b',
};

export const DAO_FORTUNE_RARITY_WEIGHTS: Record<DaoFortuneRarity, number> = {
  Phàm: 42,
  Linh: 30,
  Bảo: 17,
  Đạo: 8,
  Tiên: 3,
};

export const DAO_FORTUNES: readonly DaoFortuneDef[] = [
  // Phàm (5)
  {
    id: 'df_pham_thiet_tam',
    name: 'Thiết Tâm Kiên Định',
    rarity: 'Phàm',
    description: 'Tâm trí vững như đá, bớt dao động khi xung kích tiểu cảnh giới.',
    gameplayNote: '+4% tỷ lệ đột phá · -8% tổn thất tu vi khi thất bại.',
    effects: { breakthroughPct: 4, failLossReductionPct: 8 },
  },
  {
    id: 'df_pham_tuc_khi',
    name: 'Tụ Khí Thuận Mạch',
    rarity: 'Phàm',
    description: 'Kinh mạch thông thoáng hơn thường nhân khi thổ nạp.',
    gameplayNote: '+6% tốc độ tu luyện.',
    effects: { cultivationPct: 6 },
  },
  {
    id: 'df_pham_ho_the',
    name: 'Cương Bì Thiết Cốt',
    rarity: 'Phàm',
    description: 'Gân cốt dẻo dai giúp chịu đòn tốt hơn.',
    gameplayNote: '+5% HP tối đa · +4% Phòng ngự.',
    effects: { hpPct: 5, defPct: 4 },
  },
  {
    id: 'df_pham_linh_duoc',
    name: 'Hữu Duyên Dược Thảo',
    rarity: 'Phàm',
    description: 'Dễ nhận biết dược thảo ẩn trong hoang dã.',
    gameplayNote: '+10% sản lượng thu thập · +5% hiệu quả đan dược.',
    effects: { gatherBonusPct: 10, pillEffPct: 5 },
  },
  {
    id: 'df_pham_phong_dao',
    name: 'Tiểu Phong Hành Giả',
    rarity: 'Phàm',
    description: 'Ra đòn linh hoạt và dễ nắm bắt sơ hở.',
    gameplayNote: '+5% Công kích · +2% Bạo kích.',
    effects: { atkPct: 5, critPct: 2 },
  },
  // Linh (5)
  {
    id: 'df_linh_dan_tam',
    name: 'Đan Hỏa Thanh Minh',
    rarity: 'Linh',
    description: 'Dược tính hấp thụ trọn vẹn hơn khi dùng đan dược.',
    gameplayNote: '+14% hiệu quả đan dược · +6% tốc độ tu luyện.',
    effects: { pillEffPct: 14, cultivationPct: 6 },
  },
  {
    id: 'df_linh_kiem_y',
    name: 'Thanh Phong Kiếm Ý',
    rarity: 'Linh',
    description: 'Mỗi chiêu thức ẩn chứa phong mang sắc bén.',
    gameplayNote: '+9% Công kích · +4% Bạo kích.',
    effects: { atkPct: 9, critPct: 4 },
  },
  {
    id: 'df_linh_tinh_than',
    name: 'Tị Lôi Linh Cảm',
    rarity: 'Linh',
    description: 'Nhạy bén với dao động lôi đình thiên địa.',
    gameplayNote: '+10% kháng Thiên Kiếp · +5% Phòng ngự.',
    effects: { tribulationResistPct: 10, defPct: 5 },
  },
  {
    id: 'df_linh_sinh_co',
    name: 'Thanh Mộc Trường Xuân',
    rarity: 'Linh',
    description: 'Sinh cơ tự sinh trong giao tranh dài hơi.',
    gameplayNote: '+8% HP tối đa · +4% hút sinh mệnh.',
    effects: { hpPct: 8, lifestealPct: 4 },
  },
  {
    id: 'df_linh_ngo_dao',
    name: 'Linh Quang Chợt Lóe',
    rarity: 'Linh',
    description: 'Dễ đốn ngộ chân ý khi bế quan và thám hiểm di tích.',
    gameplayNote: '+15% Ngộ Đạo · +5% tỷ lệ đột phá.',
    effects: { enlightenmentPct: 15, breakthroughPct: 5 },
  },
  // Bảo (4)
  {
    id: 'df_bao_tran_dao',
    name: 'Huyền Giáp Bất Phá',
    rarity: 'Bảo',
    description: 'Linh khí tự ngưng hộ thể trước đòn hiểm.',
    gameplayNote: '+12% Phòng ngự · +10% HP · +8% kháng Thiên Kiếp.',
    effects: { defPct: 12, hpPct: 10, tribulationResistPct: 8 },
  },
  {
    id: 'df_bao_khi_van',
    name: 'Phúc Tinh Cao Chiếu',
    rarity: 'Bảo',
    description: 'Hành tẩu đại lục dễ gặp cơ duyên hiếm thấy.',
    gameplayNote: '+10 Khí vận · +18% thu thập · +6% đột phá.',
    effects: { luckBonus: 10, gatherBonusPct: 18, breakthroughPct: 6 },
  },
  {
    id: 'df_bao_thiet_huyet',
    name: 'Huyết Chiến Cuồng Ý',
    rarity: 'Bảo',
    description: 'Chiến ý càng mạnh, công phạt và hồi phục càng sắc nét.',
    gameplayNote: '+14% Công kích · +6% Bạo kích · +5% hút sinh mệnh.',
    effects: { atkPct: 14, critPct: 6, lifestealPct: 5 },
  },
  {
    id: 'df_bao_thien_am',
    name: 'Tĩnh Tâm Đạo Âm',
    rarity: 'Bảo',
    description: 'Thiên địa thanh âm giúp củng cố căn cơ và đột phá.',
    gameplayNote: '+12% tu luyện · +8% đột phá · -14% tổn thất khi thất bại.',
    effects: { cultivationPct: 12, breakthroughPct: 8, failLossReductionPct: 14 },
  },
  // Đạo (4)
  {
    id: 'df_dao_nguyen_so',
    name: 'Quy Nguyên Đạo Thể',
    rarity: 'Đạo',
    description: 'Công thủ viên dung, căn cơ vững như bàn thạch.',
    gameplayNote: '+16% tu luyện · +12% Công/Thủ · +12% kháng Thiên Kiếp.',
    effects: { cultivationPct: 16, atkPct: 12, defPct: 12, tribulationResistPct: 12 },
  },
  {
    id: 'df_dao_pha_kiep',
    name: 'Phá Kiếp Thần Quang',
    rarity: 'Đạo',
    description: 'Trời sinh có một tia khí vận đối kháng thiên uy.',
    gameplayNote: '+20% kháng Thiên Kiếp · +10% đột phá · -20% tổn thất thất bại.',
    effects: { tribulationResistPct: 20, breakthroughPct: 10, failLossReductionPct: 20 },
  },
  {
    id: 'df_dao_vo_thuong',
    name: 'Vô Thượng Ngộ Tâm',
    rarity: 'Đạo',
    description: 'Nhất niệm thông suốt vạn pháp, dễ lĩnh hội đại đạo.',
    gameplayNote: '+28% Ngộ Đạo · +14% tu luyện · +8 Khí vận.',
    effects: { enlightenmentPct: 28, cultivationPct: 14, luckBonus: 8 },
  },
  {
    id: 'df_dao_sat_than',
    name: 'Sát Phạt Đạo Ấn',
    rarity: 'Đạo',
    description: 'Thần thông bá đạo, chuyên phá hộ thể cường địch.',
    gameplayNote: '+20% Công kích · +9% Bạo kích · +6% hút sinh mệnh.',
    effects: { atkPct: 20, critPct: 9, lifestealPct: 6 },
  },
  // Tiên (2)
  {
    id: 'df_tien_hong_mong',
    name: 'Hồng Mông Khí Vận',
    rarity: 'Tiên',
    description: 'Một tia tử khí khai thiên tích địa hộ thân, vạn pháp tương dung.',
    gameplayNote: '+24% tu luyện · +14% đột phá · +16 Khí vận · +16% kháng Thiên Kiếp.',
    effects: { cultivationPct: 24, breakthroughPct: 14, luckBonus: 16, tribulationResistPct: 16, enlightenmentPct: 20 },
  },
  {
    id: 'df_tien_bat_hu',
    name: 'Bất Hủ Đạo Thai',
    rarity: 'Tiên',
    description: 'Cận kề tiên đạo bản nguyên, sinh mệnh và chiến lực siêu phàm.',
    gameplayNote: '+22% HP · +18% Công/Thủ · +10% hút sinh mệnh · +18% kháng Thiên Kiếp.',
    effects: { hpPct: 22, atkPct: 18, defPct: 18, lifestealPct: 10, tribulationResistPct: 18 },
  },
] as const;

export const DAO_FORTUNE_MAP: Record<string, DaoFortuneDef> = Object.fromEntries(
  DAO_FORTUNES.map((d) => [d.id, d])
);

/**
 * Synchronized character creation probability tables.
 * High-tier results are genuinely rare; normal results remain playable and improvable.
 */
export const SYNC_TALENT_ROOT_WEIGHTS: ReadonlyArray<{ id: string; weight: number }> = [
  { id: 'ngu_linh_can', weight: 44 },
  { id: 'tu_linh_can', weight: 32 },
  { id: 'tam_linh_can', weight: 48 },
  { id: 'tho_kim_linh_can', weight: 18 },
  { id: 'song_linh_can', weight: 20 },
  { id: 'thien_kim_can', weight: 5 },
  { id: 'thien_moc_can', weight: 5 },
  { id: 'thien_thuy_can', weight: 5 },
  { id: 'thien_hoa_can', weight: 5 },
  { id: 'thien_tho_can', weight: 5 },
  { id: 'bang_di_can', weight: 4 },
  { id: 'phong_di_can', weight: 4 },
  { id: 'loi_di_can', weight: 4 },
  { id: 'hon_don_can', weight: 1 },
];

export const SYNC_TALENT_PHYSIQUE_WEIGHTS: ReadonlyArray<{ id: string; weight: number }> = [
  { id: 'pham_the', weight: 96 },
  { id: 'ban_thach_the', weight: 18 },
  { id: 'thanh_moc_dao_the', weight: 18 },
  { id: 'huyen_thuy_the', weight: 18 },
  { id: 'han_bang_the', weight: 14 },
  { id: 'bach_ho_chien_the', weight: 7 },
  { id: 'chu_tuoc_the', weight: 7 },
  { id: 'kiem_tam_the', weight: 7 },
  { id: 'u_minh_the', weight: 7 },
  { id: 'loi_phat_the', weight: 3 },
  { id: 'cuu_khieu_linh_the', weight: 3 },
  { id: 'tien_co_the', weight: 2 },
];

export const SYNC_TALENT_WEIGHTS: ReadonlyArray<{ id: string; weight: number }> = [
  { id: 'duoc_tinh_thong', weight: 20 },
  { id: 'thuong_co_khi_van', weight: 20 },
  { id: 'tho_san_yeu_thu', weight: 20 },
  { id: 'hoang_co_tam', weight: 22 },
  { id: 'truong_sinh', weight: 22 },
  { id: 'ngu_thu_chi_tam', weight: 18 },
  { id: 'dan_dao_ky_tai', weight: 11 },
  { id: 'kiem_tam', weight: 11 },
  { id: 'khi_dao_dai_su', weight: 11 },
  { id: 'phu_dao_ky_tai', weight: 11 },
  { id: 'tran_phap_ky_tai', weight: 11 },
  { id: 'nghich_canh_cuong_hoa', weight: 11 },
  { id: 'ngo_tinh_nghich_thien', weight: 7 },
  { id: 'thien_menh', weight: 5 },
];

export const TALENT_MOD_ITEMS: ItemDef[] = [
  {
    id: 'tm_tay_tuy_linh_lo',
    name: 'Tẩy Tủy Linh Lộ',
    category: 'dan_duoc',
    rarity: 'Huyền',
    price: 900,
    minRealm: 1,
    description: 'Linh dịch ngưng tụ ngàn năm trong cổ tuyền, gột rửa tạp chất kinh mạch và nâng nhẹ căn cơ.',
    specialEffectDesc: 'Cải thiện căn cơ (+6 điểm), tối đa 3 lần.',
    talentModMeta: {
      kind: 'improve_root_aptitude',
      targetLabel: 'Căn cơ nhân vật',
      successRatePct: 72,
      maxUses: 3,
      cooldownDays: 30,
      minRealm: 1,
      worldSources: ['Bí cảnh sơ-trung cấp', 'Di tích cổ tông', 'Đấu giá hội'],
      effectDesc: 'Tăng +6 điểm căn cơ và +4% độ tinh thuần linh lực.',
      sideEffectDesc: 'Giảm 8 độ ổn định kinh mạch, tăng +12 đan độc; thất bại gây thương thế nhẹ.',
      sideEffectMeridianLoss: 8,
      sideEffectToxin: 12,
      sideEffectStabilityLoss: 4,
      sideEffectInjury: 1,
      aptitudeGain: 6,
    },
    consumable: {},
  },
  {
    id: 'tm_bo_can_linh_qua',
    name: 'Bổ Căn Linh Quả',
    category: 'linh_thao',
    rarity: 'Địa',
    price: 2200,
    minRealm: 2,
    description: 'Linh quả hiếm hấp thụ tinh hoa địa mạch, nâng cao phẩm chất linh căn chủ đạo.',
    specialEffectDesc: 'Nâng 1 bậc phẩm chất linh căn, tối đa 2 lần.',
    talentModMeta: {
      kind: 'improve_spirit_root_quality',
      targetLabel: 'Phẩm chất linh căn',
      successRatePct: 58,
      maxUses: 2,
      cooldownDays: 60,
      minRealm: 2,
      worldSources: ['Bí cảnh Địa cấp', 'Boss khu vực', 'Đấu giá hội đặc biệt'],
      effectDesc: 'Nâng 1 bậc phẩm chất của linh căn thấp nhất (Phế→Tạp→Hạ→Trung→Thượng→Cực→Tiên).',
      sideEffectDesc: 'Linh lực hỗn loạn 10 ngày, giảm 10 ổn định căn cơ, +18 đan độc.',
      sideEffectStabilityLoss: 10,
      sideEffectMeridianLoss: 12,
      sideEffectToxin: 18,
      sideEffectInjury: 1,
      qualitySteps: 1,
    },
    consumable: {},
  },
  {
    id: 'tm_hoa_linh_dan',
    name: 'Ngũ Hành Điều Hòa Đan',
    category: 'dan_duoc',
    rarity: 'Địa',
    price: 1800,
    minRealm: 2,
    description: 'Điều hòa xung khắc giữa nhiều hệ linh căn, gia tăng tốc độ hấp thu linh khí.',
    specialEffectDesc: 'Tăng +18% độ tương hợp linh căn, tối đa 3 lần.',
    talentModMeta: {
      kind: 'improve_harmony',
      targetLabel: 'Độ tương hợp linh căn',
      successRatePct: 76,
      maxUses: 3,
      cooldownDays: 40,
      minRealm: 2,
      worldSources: ['Luyện đan Địa cấp', 'Tàng Bảo Các tông môn lớn', 'Bí cảnh trung cấp'],
      effectDesc: 'Tăng +18% độ tương hợp linh căn (tối đa 100%).',
      sideEffectDesc: 'Tăng +10 đan độc; thất bại giảm 6 ổn định kinh mạch.',
      sideEffectToxin: 10,
      sideEffectMeridianLoss: 6,
      harmonyGain: 18,
    },
    consumable: {},
  },
  {
    id: 'tm_loi_van_di_tinh',
    name: 'Lôi Văn Dị Tinh',
    category: 'di_vat',
    rarity: 'Thiên',
    price: 4500,
    minRealm: 3,
    description: 'Tinh thể lôi kiếp thượng cổ, ẩn chứa khả năng kích phát biến dị linh căn sang hệ Lôi.',
    specialEffectDesc: 'Biến dị 1 linh căn thành Lôi Dị Căn (rủi ro cao).',
    talentModMeta: {
      kind: 'mutate_spirit_root',
      targetLabel: 'Biến dị linh căn → Lôi',
      successRatePct: 45,
      maxUses: 1,
      cooldownDays: 90,
      minRealm: 3,
      worldSources: ['Cấm địa lôi vực', 'Thủ lĩnh thế giới', 'Truyền thừa cổ đại'],
      effectDesc: 'Biến dị linh căn chủ đạo mang thuộc tính Lôi, tăng mạnh tinh thuần và uy lực.',
      sideEffectDesc: 'Rủi ro rất cao: -16 ổn định kinh mạch, -12 thần hồn, -3 năm thọ nguyên nếu thất bại.',
      sideEffectMeridianLoss: 16,
      sideEffectSoulLoss: 12,
      sideEffectStabilityLoss: 14,
      sideEffectLifespanLoss: 3,
      sideEffectInjury: 1,
      mutateToElement: 'Lôi',
    },
    consumable: {},
  },
  {
    id: 'tm_ngu_hanh_dao_chung',
    name: 'Ngũ Hành Đạo Chủng',
    category: 'di_vat',
    rarity: 'Thiên',
    price: 5200,
    minRealm: 4,
    description: 'Hạt giống linh khí dung hợp vạn tượng, có thể bổ sung linh căn Mộc hoặc dung hòa linh căn.',
    specialEffectDesc: 'Bổ sung 1 linh căn mới (nếu chưa đủ 5 hệ).',
    talentModMeta: {
      kind: 'add_spirit_root',
      targetLabel: 'Bổ sung linh căn mới',
      successRatePct: 50,
      maxUses: 1,
      cooldownDays: 90,
      minRealm: 4,
      worldSources: ['Di tích thượng cổ', 'Bí cảnh Hóa Thần', 'Sự kiện thế giới đặc biệt'],
      effectDesc: 'Khai thông thêm 1 linh căn mới giúp đa dạng hóa công pháp tương thích.',
      sideEffectDesc: 'Giảm 12 độ tương hợp tạm thời, -10 ổn định căn cơ.',
      sideEffectStabilityLoss: 10,
      sideEffectMeridianLoss: 10,
      addElement: 'Mộc',
    },
    consumable: {},
  },
  {
    id: 'tm_quy_nhat_tien_phu',
    name: 'Quy Nhất Linh Dịch',
    category: 'dan_duoc',
    rarity: 'Thiên',
    price: 6800,
    minRealm: 4,
    description: 'Dung hợp tạp chất của nhiều linh căn thành nguồn linh lực tinh thuần hơn.',
    specialEffectDesc: 'Dung hợp linh căn, nâng mạnh phẩm chất & tương hợp.',
    talentModMeta: {
      kind: 'fuse_spirit_root',
      targetLabel: 'Dung hợp linh căn',
      successRatePct: 48,
      maxUses: 2,
      cooldownDays: 120,
      minRealm: 4,
      worldSources: ['Cấm địa Hóa Thần+', 'Boss thế giới', 'Đấu giá Thiên cấp'],
      effectDesc: 'Loại bớt 1 hệ yếu (nếu >1 hệ), nâng +1 bậc phẩm chất & +15% tương hợp.',
      sideEffectDesc: '-14 ổn định căn cơ, -14 kinh mạch, +22 đan độc.',
      sideEffectStabilityLoss: 14,
      sideEffectMeridianLoss: 14,
      sideEffectToxin: 22,
      sideEffectInjury: 1,
      qualitySteps: 1,
      harmonyGain: 15,
    },
    consumable: {},
  },
  {
    id: 'tm_chu_tuoc_huyet_tinh',
    name: 'Chu Tước Huyết Tinh',
    category: 'yeu_dan',
    rarity: 'Thiên',
    price: 5800,
    minRealm: 3,
    description: 'Một giọt tinh huyết thần thú Nam Viêm, cải tạo phàm thể thành Chu Tước Viêm Thể.',
    specialEffectDesc: 'Cải tạo thể chất → Chu Tước Viêm Thể.',
    talentModMeta: {
      kind: 'modify_physique',
      targetLabel: 'Thể chất → Chu Tước Viêm Thể',
      successRatePct: 46,
      maxUses: 1,
      cooldownDays: 120,
      minRealm: 3,
      worldSources: ['Nam Viêm Hỏa Vực (Cấm địa)', 'Boss Hỏa hệ', 'Truyền thừa cổ thú'],
      effectDesc: 'Thay đổi thể chất thành Chu Tước Viêm Thể (+ATK/SPD/HP).',
      sideEffectDesc: 'Chân hỏa thiêu đốt kinh mạch: -16 ổn định kinh mạch, -2 năm thọ nguyên nếu phản phệ.',
      sideEffectMeridianLoss: 16,
      sideEffectStabilityLoss: 12,
      sideEffectLifespanLoss: 2,
      sideEffectInjury: 2,
      targetPhysiqueId: 'chu_tuoc_the',
    },
    consumable: {},
  },
  {
    id: 'tm_huyen_thuy_cot_ngoc',
    name: 'Huyền Thủy Cốt Ngọc',
    category: 'khoang_thach',
    rarity: 'Địa',
    price: 2900,
    minRealm: 2,
    description: 'Ngọc tủy hàn tuyền ngàn năm, đánh thức Huyền Thủy Linh Thể tiềm ẩn.',
    specialEffectDesc: 'Đánh thức thể chất → Huyền Thủy Linh Thể.',
    talentModMeta: {
      kind: 'awaken_physique',
      targetLabel: 'Thể chất → Huyền Thủy Linh Thể',
      successRatePct: 60,
      maxUses: 1,
      cooldownDays: 75,
      minRealm: 2,
      worldSources: ['Bắc Huyền Băng Vực', 'Bí cảnh thủy vực', 'Di tích cổ'],
      effectDesc: 'Đánh thức Huyền Thủy Linh Thể (+MP/DEF/HP).',
      sideEffectDesc: 'Hàn khí nhập thể: -10 kinh mạch, thương thế nhẹ nếu thất bại.',
      sideEffectMeridianLoss: 10,
      sideEffectStabilityLoss: 6,
      sideEffectInjury: 1,
      targetPhysiqueId: 'huyen_thuy_the',
    },
    consumable: {},
  },
  {
    id: 'tm_tien_co_ban_nguyen',
    name: 'Bất Diệt Đạo Tủy',
    category: 'di_vat',
    rarity: 'Tiên',
    price: 15000,
    minRealm: 6,
    description: 'Bảo vật Tiên phẩm ẩn chứa sinh cơ bất diệt, đúc lại thân xác hướng tới Bất Diệt Đạo Thể.',
    specialEffectDesc: 'Cải tạo thể chất → Bất Diệt Đạo Thể (Tiên phẩm).',
    talentModMeta: {
      kind: 'modify_physique',
      targetLabel: 'Thể chất → Bất Diệt Đạo Thể',
      successRatePct: 38,
      maxUses: 1,
      cooldownDays: 180,
      minRealm: 6,
      worldSources: ['Thương Hải Cấm Hải', 'Boss Hợp Thể+', 'Truyền thừa Tiên giới'],
      effectDesc: 'Đúc thành Bất Diệt Đạo Thể (HP ×1.24, DEF ×1.20, +Căn cốt).',
      sideEffectDesc: 'Cực kỳ hung hiểm: -20 căn cơ, -18 thần hồn, -5 năm thọ nguyên khi thất bại.',
      sideEffectStabilityLoss: 20,
      sideEffectSoulLoss: 18,
      sideEffectMeridianLoss: 18,
      sideEffectLifespanLoss: 5,
      sideEffectInjury: 2,
      targetPhysiqueId: 'tien_co_the',
    },
    consumable: {},
  },
  {
    id: 'tm_co_nguyen_linh_dan',
    name: 'Cố Nguyên Hồi Mạch Đan',
    category: 'dan_duoc',
    rarity: 'Địa',
    price: 1400,
    minRealm: 1,
    description: 'Chuyên chữa trị căn cơ rạn nứt, kinh mạch tổn thương và dao động thần hồn sau đột phá hoặc Nghịch Thiên.',
    specialEffectDesc: 'Hồi phục +26 Căn cơ, +24 Kinh mạch, +20 Thần hồn.',
    talentModMeta: {
      kind: 'repair_foundation',
      targetLabel: 'Phục hồi căn cơ & kinh mạch',
      successRatePct: 92,
      maxUses: 8,
      cooldownDays: 20,
      minRealm: 1,
      worldSources: ['Luyện đan Địa cấp', 'Tàng Bảo Các tông môn', 'Đấu giá hội'],
      effectDesc: 'Khôi phục +26 ổn định căn cơ, +24 kinh mạch, +20 thần hồn và giảm 1 mức thương thế.',
      sideEffectDesc: 'Tăng nhẹ +6 đan độc.',
      sideEffectToxin: 6,
      repairAmount: 26,
    },
    consumable: {},
  },
];

/**
 * High-tier technique-based talent reform rules keyed by existing technique IDs.
 * Allows reforming aptitude, purity, harmony, or spirit root quality through disciplined practice.
 */
export const TECHNIQUE_TALENT_MOD_MAP: Record<string, TechniqueTalentModEffect> = {
  thanh_van_kiem_quyet: {
    kind: 'improve_root_aptitude',
    targetLabel: 'Củng cố căn cơ kiếm tu',
    reqRealm: 1,
    reqMindset: 55,
    reqComprehension: 14,
    requiredDays: 20,
    stoneCost: 200,
    cooldownDays: 60,
    successRatePct: 68,
    note: 'Dùng kiếm khí rèn luyện kinh mạch, nâng nhẹ +4 điểm căn cơ và +4% tinh thuần linh lực.',
    sideEffectNote: 'Tiêu hao 20 ngày bế quan; thất bại giảm 8 độ ổn định kinh mạch.',
    aptitudeGain: 4,
    purityGain: 4,
  },
  huyen_bang_tam_kinh: {
    kind: 'improve_harmony',
    targetLabel: 'Điều hòa linh căn băng thủy',
    reqRealm: 2,
    reqMindset: 60,
    reqComprehension: 18,
    requiredDays: 25,
    stoneCost: 380,
    cooldownDays: 75,
    successRatePct: 64,
    note: 'Hàn tâm tĩnh khí giúp dung hợp linh căn, tăng +12% độ tương hợp và +5% tinh thuần.',
    sideEffectNote: 'Hàn khí dễ làm chậm khí huyết nếu thất bại.',
    harmonyGain: 12,
    purityGain: 5,
  },
  thai_co_hon_nguyen: {
    kind: 'improve_spirit_root_quality',
    targetLabel: 'Hỗn nguyên tái tạo linh căn',
    reqRealm: 4,
    reqMindset: 72,
    reqComprehension: 28,
    requiredDays: 45,
    stoneCost: 1500,
    cooldownDays: 120,
    successRatePct: 48,
    note: 'Vận chuyển hỗn nguyên linh lực tẩy luyện linh căn, có thể thăng 1 bậc phẩm chất linh căn.',
    sideEffectNote: 'Rủi ro linh lực hỗn loạn, giảm căn cơ & kinh mạch nếu thất bại.',
    qualitySteps: 1,
    purityGain: 8,
  },
};

export const QI_DENSITY_TIER_INFO = [
  { max: 0.85, mult: 0.75, label: 'Linh khí kém' },
  { max: 1.15, mult: 1.0, label: 'Bình thường' },
  { max: 1.45, mult: 1.15, label: 'Linh địa' },
  { max: 2.1, mult: 1.3, label: 'Động thiên' },
  { max: 99, mult: 1.5, label: 'Bí cảnh đặc biệt' },
] as const;

export function getRegionalQiTier(qiDensity: number): { mult: number; label: string } {
  for (const tier of QI_DENSITY_TIER_INFO) {
    if (qiDensity <= tier.max) return { mult: tier.mult, label: tier.label };
  }
  return { mult: 1.5, label: 'Bí cảnh đặc biệt' };
}

export function getTalentRarityLabel(rarity: Rarity): string {
  return `${rarity} phẩm`;
}
