import type {
  ElementType,
  EnemyAiStyle,
  EnemyDef,
  ItemDef,
  LocationDef,
  LocationQiStability,
  LocationSpecialTrait,
  MonsterEcosystemGroup,
  SkillDef,
  StatusEffectId,
} from '../../types/game';
import type { GradeTier } from '../tierSystem';
import { computeLocationQiBreakdown } from '../wcbr/worldCultivationBalanceData';

// ============================================================================
// 1. 24 LOOT DIVERSITY ITEMS (Ores, Alchemy/Talisman/Formation Mats, Relics, Treasures)
// Pure data only; valid (grade, quality) pairs guaranteed.
// ============================================================================

interface LootItemSeed {
  id: string;
  name: string;
  category: ItemDef['category'];
  grade: ItemDef['grade'];
  quality: ItemDef['quality'];
  rarity: ItemDef['rarity'];
  gradeTier: GradeTier;
  minRealm: number;
  price: number;
  element?: ElementType;
  completeness?: ItemDef['completeness'];
  description: string;
  sources: string[];
}

const EXTENDED_LOOT_SEEDS: LootItemSeed[] = [
  // A. Nguyên liệu rèn đúc (5)
  {
    id: 's114_quang_huyen_thiet_manh',
    name: 'Mảnh Huyền Thiết Thô',
    category: 'khoang_thach',
    grade: 'pham',
    quality: 'refined',
    rarity: 'Phàm',
    gradeTier: 'pham',
    minRealm: 0,
    price: 28,
    element: 'Kim',
    description: 'Mảnh quặng huyền thiết chưa tinh luyện thu từ sơn tặc và hang mỏ sơ cấp, dùng rèn binh khí hoặc phân giải.',
    sources: ['Quái Luyện Khí tại Đông Lâm', 'Hang mỏ Ô Thiết'],
  },
  {
    id: 's114_quang_tinh_ngan_sa',
    name: 'Tinh Ngân Linh Sa',
    category: 'khoang_thach',
    grade: 'hoang',
    quality: 'mid',
    rarity: 'Hoàng',
    gradeTier: 'hoang',
    minRealm: 1,
    price: 78,
    element: 'Kim',
    description: 'Cát bạc mịn có khả năng dẫn truyền chân khí cực tốt, dùng rèn phi kiếm Hoàng cấp và chế mực phù.',
    sources: ['Yêu thú hệ Kim/Thổ Trúc Cơ', 'Linh Thạch Cốc'],
  },
  {
    id: 's114_quang_xich_dong_tinh',
    name: 'Xích Đồng Tinh Hạch',
    category: 'khoang_thach',
    grade: 'huyen',
    quality: 'mid',
    rarity: 'Huyền',
    gradeTier: 'huyen',
    minRealm: 2,
    price: 185,
    element: 'Hỏa',
    description: 'Lõi đồng đỏ hấp thụ địa hỏa ngàn năm trong lòng núi lửa, thích hợp đúc pháp bảo hộ thân Huyền cấp.',
    sources: ['Quái Nam Viêm', 'Phần Thiên Hỏa Sơn'],
  },
  {
    id: 's114_quang_canh_kim_mau',
    name: 'Canh Kim Nguyên Mẫu',
    category: 'khoang_thach',
    grade: 'dia',
    quality: 'high',
    rarity: 'Địa',
    gradeTier: 'dia',
    minRealm: 4,
    price: 490,
    element: 'Kim',
    description: 'Tinh kim sắc bén ngưng tụ từ kiếm khí cổ chiến trường, vật liệu cốt lõi khi luyện kiếm Địa cấp.',
    sources: ['Hung thú / Khôi lỗi Tây Kim', 'Huyền Thiết Lĩnh'],
  },
  {
    id: 's114_quang_thai_at_tinh_kim',
    name: 'Thái Ất Tinh Kim',
    category: 'khoang_thach',
    grade: 'thien',
    quality: 'high',
    rarity: 'Thiên',
    gradeTier: 'thien',
    minRealm: 6,
    price: 1120,
    element: 'Kim',
    description: 'Thiên kim hiếm gặp hấp thu tinh quang vạn năm, rèn đúc pháp bảo Thiên cấp và gia cố trận cơ.',
    sources: ['Cổ thú / Khôi lỗi Hợp Thể', 'Trảm Tiên Cấm Vực'],
  },

  // B. Nguyên liệu Đan đạo / Phù lục / Trận pháp (9)
  {
    id: 's114_nl_thanh_moc_tuy',
    name: 'Thanh Mộc Linh Tủy',
    category: 'linh_thao',
    grade: 'pham',
    quality: 'ordinary',
    rarity: 'Phàm',
    gradeTier: 'pham',
    minRealm: 0,
    price: 24,
    element: 'Mộc',
    description: 'Nhựa cây cổ thụ chứa sinh cơ ôn hòa, dùng điều hòa dược tính khi luyện đan hồi phục sơ giai.',
    sources: ['Yêu thực vật & xà yêu Đông Lâm'],
  },
  {
    id: 's114_nl_phong_linh_vu',
    name: 'Phong Linh Vũ Dực',
    category: 'khoang_thach',
    grade: 'hoang',
    quality: 'high',
    rarity: 'Hoàng',
    gradeTier: 'hoang',
    minRealm: 1,
    price: 86,
    element: 'Phong',
    description: 'Lông cánh phi hành yêu thú ngự gió tự nhiên, dùng chế độn phù và tăng tốc pháp khí.',
    sources: ['Phi hành yêu thú Thanh Vân & Thương Hải'],
  },
  {
    id: 's114_nl_chu_sa_tinh_hoa',
    name: 'Chu Sa Linh Mặc',
    category: 'khoang_thach',
    grade: 'hoang',
    quality: 'mid',
    rarity: 'Hoàng',
    gradeTier: 'hoang',
    minRealm: 1,
    price: 72,
    element: 'Hỏa',
    description: 'Khoáng mực đỏ rực hòa tan từ linh sa, nguyên liệu chuẩn để vẽ phù lục tấn công và hộ thân.',
    sources: ['Tu sĩ cướp bóc & Độc trùng trung sơ cấp'],
  },
  {
    id: 's114_nl_han_bang_tinh_phien',
    name: 'Hàn Băng Tinh Phiến',
    category: 'khoang_thach',
    grade: 'huyen',
    quality: 'high',
    rarity: 'Huyền',
    gradeTier: 'huyen',
    minRealm: 2,
    price: 210,
    element: 'Băng',
    description: 'Mảnh tinh thể băng trong suốt phát hàn khí dịu, dùng khắc trận hàn hệ hoặc hạ hỏa độc trong lò đan.',
    sources: ['Thủy tộc & Yêu thú Bắc Huyền'],
  },
  {
    id: 's114_nl_tran_van_ngoc_ban',
    name: 'Trận Văn Ngọc Phôi',
    category: 'khoang_thach',
    grade: 'huyen',
    quality: 'mid',
    rarity: 'Huyền',
    gradeTier: 'huyen',
    minRealm: 3,
    price: 295,
    element: 'Thổ',
    description: 'Phôi ngọc khắc sẵn mạch dẫn linh lực, giúp trận sư chế tạo trận bàn nhanh và ổn định hơn.',
    sources: ['Khôi lỗi di tích & Hồn thể Nguyên Anh'],
  },
  {
    id: 's114_nl_loi_van_hach',
    name: 'Tử Lôi Kết Tinh Hạch',
    category: 'khoang_thach',
    grade: 'dia',
    quality: 'high',
    rarity: 'Địa',
    gradeTier: 'dia',
    minRealm: 4,
    price: 540,
    element: 'Lôi',
    description: 'Hạch tâm kết tụ từ thiên lôi giữa Lôi Bạo Hải Vực, dùng chế lôi phù uy lực lớn hoặc rèn kiếm lôi.',
    sources: ['Quái Lôi hệ Hóa Thần+', 'Lôi Bạo Hải Vực'],
  },
  {
    id: 's114_nl_u_minh_hon_thach',
    name: 'U Minh Hồn Thạch',
    category: 'khoang_thach',
    grade: 'dia',
    quality: 'mid',
    rarity: 'Địa',
    gradeTier: 'dia',
    minRealm: 5,
    price: 610,
    element: 'Ám',
    description: 'Hồn thạch lạnh lẽo ngưng tụ âm khí cổ chiến trường, hỗ trợ trận pháp tụ hồn và ổn định thần thức.',
    sources: ['Ma tộc & Hồn thể Luyện Hư+'],
  },
  {
    id: 's114_nl_quang_minh_linh_thach',
    name: 'Thái Dương Quang Tinh',
    category: 'khoang_thach',
    grade: 'thien',
    quality: 'high',
    rarity: 'Thiên',
    gradeTier: 'thien',
    minRealm: 6,
    price: 1180,
    element: 'Quang',
    description: 'Tinh thể chứa thuần dương quang minh chi lực, khắc chế ma chướng và phụ trợ trận pháp hộ kiếp.',
    sources: ['Tinh linh Quang hệ & Cổ điện Hợp Thể+'],
  },
  {
    id: 's114_nl_hon_nguyen_linh_dich',
    name: 'Hỗn Nguyên Ngọc Dịch',
    category: 'linh_thao',
    grade: 'thien',
    quality: 'extreme',
    rarity: 'Thiên',
    gradeTier: 'thien',
    minRealm: 7,
    price: 1450,
    element: 'Vô',
    description: 'Linh dịch ngũ sắc hòa quyện cân bằng âm dương ngũ hành, cực kỳ quý giá trong đan đạo và trận đạo.',
    sources: ['Cấm địa & Cổ thú Đại Thừa+'],
  },

  // C. Mảnh di vật (5)
  {
    id: 's114_dv_co_tong_an_manh',
    name: 'Mảnh Ấn Tín Cổ Tông',
    category: 'di_vat',
    grade: 'hoang',
    quality: 'mid',
    rarity: 'Hoàng',
    gradeTier: 'hoang',
    minRealm: 1,
    price: 115,
    completeness: 'fragment',
    description: 'Mảnh vỡ ấn tín của các cổ tông đã lụi tàn ở Đông Lâm, mang hoa văn trận pháp sơ khai có giá trị sưu tầm cao.',
    sources: ['Di tích & Cổ phái di khư'],
  },
  {
    id: 's114_dv_huyen_am_bia_tan',
    name: 'Tàn Phiến Bia Huyền Âm',
    category: 'di_vat',
    grade: 'huyen',
    quality: 'high',
    rarity: 'Huyền',
    gradeTier: 'huyen',
    minRealm: 2,
    price: 260,
    completeness: 'fragment',
    description: 'Tàn phiến đá khắc cổ văn Huyền Âm Tông, ẩn chứa dư âm hàn khí có thể trao đổi linh thạch tại phường thị.',
    sources: ['Huyền Âm Bí Cảnh & Tuyết Vực Cổ Tích'],
  },
  {
    id: 's114_dv_viem_de_ngoc_phu',
    name: 'Tàn Ngọc Phù Viêm Đế',
    category: 'di_vat',
    grade: 'dia',
    quality: 'high',
    rarity: 'Địa',
    gradeTier: 'dia',
    minRealm: 4,
    price: 580,
    completeness: 'fragment',
    description: 'Mảnh ngọc phù rạn nứt từ Viêm Đế Cổ Điện, lưu giữ tàn ý hỏa đạo thượng cổ.',
    sources: ['Thủ hộ di tích Nam Viêm'],
  },
  {
    id: 's114_dv_kiem_y_cot_bai',
    name: 'Cổ Kiếm Lệnh Bài',
    category: 'di_vat',
    grade: 'dia',
    quality: 'extreme',
    rarity: 'Địa',
    gradeTier: 'dia',
    minRealm: 5,
    price: 760,
    completeness: 'fragment',
    description: 'Lệnh bài sắt đen mang theo một tia kiếm ý sắc bén của kiếm tu viễn cổ.',
    sources: ['Vạn Kiếm Khâu & Trảm Tiên Cấm Vực'],
  },
  {
    id: 's114_dv_tien_gioi_tan_gian',
    name: 'Tiên Vực Tàn Giản',
    category: 'di_vat',
    grade: 'tien',
    quality: 'low',
    rarity: 'Tiên',
    gradeTier: 'tien',
    minRealm: 8,
    price: 2200,
    completeness: 'fragment',
    description: 'Mảnh ngọc giản rạn vỡ trôi dạt từ thượng giới, ghi chép đạo văn phi thăng khó lường.',
    sources: ['Bồng Lai Tiên Vực & Quái Độ Kiếp'],
  },

  // D. Đặc sản khu vực & Thiên tài địa bảo hiếm theo cảnh giới (5)
  {
    id: 's114_tb_thanh_lan_mat',
    name: 'Thanh Lan Linh Mật',
    category: 'linh_thao',
    grade: 'pham',
    quality: 'refined',
    rarity: 'Phàm',
    gradeTier: 'pham',
    minRealm: 0,
    price: 42,
    element: 'Mộc',
    description: 'Đặc sản rừng Thanh Vân: mật hoa linh thảo kết tụ hương thơm thanh khiết, rất được đan sư ưa chuộng.',
    sources: ['Yêu thú & Độc trùng Đông Lâm'],
  },
  {
    id: 's114_tb_bang_tuyen_tuu',
    name: 'Băng Tuyền Ngọc Nhưỡng',
    category: 'linh_thao',
    grade: 'hoang',
    quality: 'high',
    rarity: 'Hoàng',
    gradeTier: 'hoang',
    minRealm: 1,
    price: 120,
    element: 'Băng',
    description: 'Đặc sản Bắc Huyền: tinh hoa nước suối băng kết tụ cùng hoa tuyết, giúp thanh tâm điều tức.',
    sources: ['Yêu thú & Bí cảnh Trúc Cơ'],
  },
  {
    id: 's114_tb_hoa_linh_chi',
    name: 'Xích Diệm Thiên Chi',
    category: 'linh_thao',
    grade: 'huyen',
    quality: 'high',
    rarity: 'Huyền',
    gradeTier: 'huyen',
    minRealm: 2,
    price: 280,
    element: 'Hỏa',
    description: 'Thiên tài địa bảo mọc quanh mạch dung nham Nam Viêm, ẩn chứa hỏa nguyên tinh thuần.',
    sources: ['Quái Kim Đan & Nguyên Anh tại Nam Viêm'],
  },
  {
    id: 's114_tb_ngu_hanh_tinh_qua',
    name: 'Ngũ Hành Tinh Quả',
    category: 'linh_thao',
    grade: 'dia',
    quality: 'high',
    rarity: 'Địa',
    gradeTier: 'dia',
    minRealm: 4,
    price: 690,
    element: 'Vô',
    description: 'Kỳ quả hiếm hội tụ năm luồng linh khí Kim Mộc Thủy Hỏa Thổ, vật phẩm giao dịch đắt giá.',
    sources: ['Quái Hóa Thần / Luyện Hư trong bí cảnh'],
  },
  {
    id: 's114_tb_thai_co_linh_tuy',
    name: 'Thái Cổ Linh Tủy',
    category: 'linh_thao',
    grade: 'thien',
    quality: 'extreme',
    rarity: 'Thiên',
    gradeTier: 'thien',
    minRealm: 6,
    price: 1680,
    element: 'Quang',
    description: 'Thiên tài địa bảo vạn năm kết tinh dưới linh mạch thượng cổ, giá trị liên thành.',
    sources: ['Cổ thú & Boss Hợp Thể trở lên'],
  },
];

export const EXTENDED_STAGE11_4_LOOT_ITEMS: ItemDef[] = EXTENDED_LOOT_SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  category: s.category,
  grade: s.grade,
  quality: s.quality,
  rarity: s.rarity,
  gradeTier: s.gradeTier,
  minRealm: s.minRealm,
  price: s.price,
  element: s.element,
  completeness: s.completeness,
  tradable: true,
  craftable: false,
  upgradable: false,
  description: s.description,
  acquisitionSources: s.sources,
}));

// ============================================================================
// 2. 26 NEW DISTINCT REGIONAL MONSTERS (INCLUDING ELEMENTAL SPIRITS & ELITES)
// ============================================================================

interface ExtMonsterSpec {
  id: string;
  name: string;
  title: string;
  group: MonsterEcosystemGroup;
  realm: number;
  stage: number;
  element: ElementType;
  ai: EnemyAiStyle;
  habitat: string;
  drop: string;
  effect?: { id: StatusEffectId; name: string; value: number; turns: number; chance: number };
  res?: Partial<Record<ElementType, number>>;
  desc: string;
  hpMult?: number;
  atkMult?: number;
  defMult?: number;
}

const SCALE_BY_REALM = [
  { hp: 140, mp: 60, atk: 20, def: 10, spd: 14, stones: [10, 26], exp: 42 },
  { hp: 310, mp: 130, atk: 44, def: 24, spd: 22, stones: [28, 65], exp: 95 },
  { hp: 680, mp: 260, atk: 96, def: 52, spd: 34, stones: [70, 145], exp: 210 },
  { hp: 1450, mp: 500, atk: 195, def: 112, spd: 50, stones: [155, 290], exp: 440 },
  { hp: 2950, mp: 900, atk: 380, def: 225, spd: 72, stones: [310, 560], exp: 880 },
  { hp: 5900, mp: 1650, atk: 720, def: 420, spd: 105, stones: [580, 980], exp: 1650 },
  { hp: 11500, mp: 2800, atk: 1380, def: 820, spd: 150, stones: [1000, 1650], exp: 3100 },
  { hp: 22000, mp: 4600, atk: 2600, def: 1550, spd: 210, stones: [1700, 2600], exp: 5800 },
  { hp: 39000, mp: 7200, atk: 4600, def: 2700, spd: 285, stones: [2700, 4200], exp: 9800 },
];

function buildExtSkills(m: ExtMonsterSpec): SkillDef[] {
  const isMag = m.ai === 'mage' || m.ai === 'control' || m.group === 'hon_the' || m.group === 'yeu_thuc_vat';
  return [
    {
      id: `${m.id}_s1`,
      name: isMag ? 'Nguyên Tố Xung Kích' : 'Dã Tính Công Kích',
      type: isMag ? 'spell' : 'attack',
      mpCost: 0,
      powerMult: 1.0,
      element: isMag ? m.element : 'Vô',
      isPhysical: !isMag,
      cooldown: 0,
      description: `Chiêu thức thường ngày của ${m.name}.`,
    },
    {
      id: `${m.id}_s2`,
      name: `${m.element} Linh Bộc Phát`,
      type: m.ai === 'control' ? 'control' : m.ai === 'defensive' || m.ai === 'guardian' ? 'defense' : 'elemental',
      mpCost: Math.max(12, 12 + m.realm * 8),
      powerMult: m.ai === 'defensive' ? 0 : 1.38,
      element: m.element,
      isPhysical: m.ai === 'aggressive' && m.group !== 'hon_the',
      cooldown: 2,
      description: `Tuyệt kỹ ${m.element} của ${m.name}.`,
      effect: m.effect
        ? {
            id: m.effect.id,
            name: m.effect.name,
            turns: m.effect.turns,
            value: m.effect.value,
            chance: m.effect.chance,
            isBuff: false,
            target: 'enemy',
          }
        : undefined,
    },
  ];
}

const EXT_MONSTER_SPECS: ExtMonsterSpec[] = [
  // Elemental Spirits (9: Kim, Mộc, Thủy, Hỏa, Thổ, Lôi, Phong, Quang, Ám)
  { id: 'w5_m_el_moc_linh', name: 'Thanh Mộc Tinh Linh', title: 'Tinh linh Mộc hệ', group: 'yeu_thuc_vat', realm: 0, stage: 5, element: 'Mộc', ai: 'survival', habitat: 'reg_dl_thanh_van', drop: 's114_nl_thanh_moc_tuy', effect: { id: 'root', name: 'Trói buộc', value: 1, turns: 2, chance: 0.35 }, res: { Mộc: 25 }, desc: 'Tinh linh sinh ra dưới rễ linh thụ ngàn năm ở Thanh Vân Sơn Mạch.' },
  { id: 'w5_m_el_tho_linh', name: 'Hậu Thổ Nham Linh', title: 'Tinh linh Thổ hệ', group: 'thu_ho_di_tich', realm: 1, stage: 4, element: 'Thổ', ai: 'guardian', habitat: 'reg_dl_thach_coc', drop: 's114_quang_huyen_thiet_manh', res: { Thổ: 30 }, defMult: 1.2, desc: 'Thể đá kết tinh từ linh mạch hậu thổ trong Linh Thạch Cốc.' },
  { id: 'w5_m_el_phong_linh', name: 'Thanh Phong Linh Cầm', title: 'Tinh linh Phong hệ', group: 'phi_hanh', realm: 1, stage: 6, element: 'Phong', ai: 'cunning', habitat: 'reg_dl_thanh_van', drop: 's114_nl_phong_linh_vu', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.2, turns: 2, chance: 0.35 }, res: { Phong: 25 }, desc: 'Linh điểu ngưng tụ từ thanh phong giữa đỉnh Vân Tuyền Phong.' },
  { id: 'w5_m_el_thuy_linh', name: 'Bích Thủy Linh Mẫu', title: 'Tinh linh Thủy hệ', group: 'thuy_toc', realm: 2, stage: 5, element: 'Thủy', ai: 'mage', habitat: 'reg_bh_bang_ho', drop: 's114_nl_han_bang_tinh_phien', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.22, turns: 2, chance: 0.4 }, res: { Thủy: 30 }, desc: 'Thủy linh kết tụ từ nước hồ tinh khiết dưới đáy Thiên Băng Hồ.' },
  { id: 'w5_m_el_hoa_linh', name: 'Xích Diễm Hỏa Linh', title: 'Tinh linh Hỏa hệ', group: 'di_thu_co', realm: 3, stage: 5, element: 'Hỏa', ai: 'mage', habitat: 'reg_nv_hoa_son', drop: 's114_quang_xich_dong_tinh', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.06, turns: 2, chance: 0.45 }, res: { Hỏa: 35 }, desc: 'Tinh linh hỏa diễm sinh trưởng ngay bên miệng núi lửa Phần Thiên.' },
  { id: 'w5_m_el_kim_linh', name: 'Canh Kim Kiếm Linh', title: 'Tinh linh Kim hệ', group: 'thu_ho_di_tich', realm: 4, stage: 4, element: 'Kim', ai: 'tactical', habitat: 'reg_tk_kiem_khau', drop: 's114_quang_canh_kim_mau', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.2, turns: 2, chance: 0.4 }, res: { Kim: 35 }, desc: 'Canh kim chi tinh ngưng tụ hình dáng, mỗi đòn mang kiếm khí sắc lẹm.' },
  { id: 'w5_m_el_am_linh', name: 'U Minh Ám Ảnh Linh', title: 'Tinh linh Ám hệ', group: 'hon_the', realm: 4, stage: 5, element: 'Ám', ai: 'control', habitat: 'reg_nv_doc_chuong', drop: 's114_nl_u_minh_hon_thach', effect: { id: 'heart_demon', name: 'Tâm ma', value: 0.16, turns: 2, chance: 0.38 }, res: { Ám: 35 }, desc: 'Linh thể âm u tụ tập từ chướng khí và tàn niệm cổ tu.' },
  { id: 'w5_m_el_loi_linh', name: 'Cửu Tiêu Lôi Tinh Linh', title: 'Tinh linh Lôi hệ', group: 'di_thu_co', realm: 5, stage: 4, element: 'Lôi', ai: 'mage', habitat: 'reg_th_bao_phong', drop: 's114_nl_loi_van_hach', effect: { id: 'paralyze', name: 'Tê liệt', value: 0.35, turns: 2, chance: 0.42 }, res: { Lôi: 40 }, desc: 'Tinh linh sinh ra ngay giữa tâm bão sấm sét Lôi Bạo Hải Vực.' },
  { id: 'w5_m_el_quang_linh', name: 'Thái Dương Quang Linh', title: 'Tinh linh Quang hệ', group: 'di_thu_co', realm: 6, stage: 5, element: 'Quang', ai: 'mage', habitat: 'reg_th_cam_hai', drop: 's114_nl_quang_minh_linh_thach', effect: { id: 'weak', name: 'Suy yếu', value: 0.2, turns: 2, chance: 0.4 }, res: { Quang: 40 }, desc: 'Tinh linh ánh sáng thuần khiết chỉ hiện thân quanh các tiên đảo.' },

  // Regional Variants, Elites, Mutated & Pack Leaders (17)
  { id: 'w5_m_ex_lang_tinh_anh', name: 'Huyết Lang Tinh Anh', title: 'Yêu thú tinh anh', group: 'yeu_thu', realm: 0, stage: 7, element: 'Hỏa', ai: 'aggressive', habitat: 'reg_dl_u_minh', drop: 's114_tb_thanh_lan_mat', hpMult: 1.18, atkMult: 1.15, effect: { id: 'heavy_wound', name: 'Trọng thương', value: 0.35, turns: 2, chance: 0.3 }, desc: 'Con sói đầu đàn hung dữ tuần tra bìa rừng U Minh Yêu Lâm.' },
  { id: 'w5_m_ex_ho_vuong_thu_linh', name: 'Thanh Hồ Thủ Lĩnh', title: 'Thủ lĩnh bầy đàn', group: 'yeu_thu', realm: 0, stage: 8, element: 'Mộc', ai: 'cunning', habitat: 'reg_dl_binh_nguyen', drop: 's114_tb_thanh_lan_mat', hpMult: 1.2, effect: { id: 'weak', name: 'Suy yếu', value: 0.16, turns: 2, chance: 0.4 }, desc: 'Hồ ly chín màu sảo quyệt dẫn dắt bầy Thanh Văn Hồ ở Bách Thảo Pha.' },
  { id: 'w5_m_ex_doc_xa_bien_di', name: 'Lục Lân Độc Mãng Biến Dị', title: 'Yêu thú biến dị', group: 'yeu_thu', realm: 1, stage: 4, element: 'Mộc', ai: 'tactical', habitat: 'reg_dl_u_minh', drop: 's114_nl_thanh_moc_tuy', hpMult: 1.15, effect: { id: 'poison', name: 'Trúng độc', value: 0.06, turns: 3, chance: 0.5 }, desc: 'Mãng xà ăn phải độc thảo biến dị trong Âm Vụ Đầm Lầy.' },
  { id: 'w5_m_ex_thach_tinh_ve', name: 'Huyền Thạch Tinh Vệ', title: 'Thủ vệ tinh anh', group: 'thu_ho_di_tich', realm: 1, stage: 8, element: 'Thổ', ai: 'guardian', habitat: 'reg_dl_thach_coc', drop: 's114_dv_co_tong_an_manh', defMult: 1.25, hpMult: 1.2, res: { Thổ: 30 }, desc: 'Khôi lỗi đá được gia cố bằng tinh kim cổ đại trấn giữ khoáng uyên.' },
  { id: 'w5_m_ex_bao_tuyet_tinh', name: 'Bạch Tuyết Linh Báo', title: 'Yêu thú hàn vực', group: 'yeu_thu', realm: 2, stage: 5, element: 'Băng', ai: 'aggressive', habitat: 'reg_bh_tuyet_son', drop: 's114_tb_bang_tuyen_tuu', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.25, turns: 2, chance: 0.4 }, desc: 'Báo tuyết săn mồi cực nhanh giữa sườn núi Tuyết Hùng Lĩnh.' },
  { id: 'w5_m_ex_sa_bao_thu_linh', name: 'Xích Sa Báo Thủ Lĩnh', title: 'Thủ lĩnh hoang mạc', group: 'yeu_thu', realm: 2, stage: 8, element: 'Hỏa', ai: 'aggressive', habitat: 'reg_nv_sa_mac', drop: 's114_nl_chu_sa_tinh_hoa', hpMult: 1.22, atkMult: 1.18, effect: { id: 'burn', name: 'Thiêu đốt', value: 0.06, turns: 2, chance: 0.45 }, desc: 'Báo vương thống trị vùng cát nóng quanh Xích Hạt Sa Khanh.' },
  { id: 'w5_m_ex_han_giao_bien_di', name: 'Hàn Sương Ác Giao', title: 'Long duệ biến dị', group: 'thuy_toc', realm: 3, stage: 3, element: 'Băng', ai: 'tactical', habitat: 'reg_bh_bang_ho', drop: 's114_dv_huyen_am_bia_tan', hpMult: 1.2, effect: { id: 'freeze', name: 'Đóng băng', value: 1, turns: 1, chance: 0.3 }, res: { Băng: 30, Thủy: 25 }, desc: 'Ác giao hấp thụ tinh khí hàn băng đột biến dưới đáy hồ.' },
  { id: 'w5_m_ex_hoa_ky_tinh_anh', name: 'Viêm Linh Kỳ Lân Tinh Anh', title: 'Dị thú hỏa mạch', group: 'di_thu_co', realm: 3, stage: 6, element: 'Hỏa', ai: 'balanced', habitat: 'reg_nv_hoa_son', drop: 's114_tb_hoa_linh_chi', hpMult: 1.25, effect: { id: 'burn', name: 'Thiêu đốt', value: 0.07, turns: 2, chance: 0.5 }, res: { Hỏa: 35 }, desc: 'Dị thú mang huyết mạch kỳ lân lửa ẩn cư trong mạch dung nham.' },
  { id: 'w5_m_ex_doc_chu_bien_di', name: 'Ngũ Sắc Độc Tri Chu', title: 'Độc trùng biến dị', group: 'doc_trung', realm: 3, stage: 7, element: 'Ám', ai: 'control', habitat: 'reg_nv_doc_chuong', drop: 's114_nl_chu_sa_tinh_hoa', effect: { id: 'poison', name: 'Trúng độc', value: 0.07, turns: 3, chance: 0.55 }, desc: 'Nhện độc khổng lồ giăng tơ ẩn mình giữa Ngũ Sắc Độc Đầm.' },
  { id: 'w5_m_ex_kim_ho_tinh_anh', name: 'Canh Kim Thần Hổ', title: 'Hung thú tinh anh', group: 'hung_thu', realm: 4, stage: 4, element: 'Kim', ai: 'aggressive', habitat: 'reg_tk_thiet_linh', drop: 's114_quang_canh_kim_mau', hpMult: 1.22, atkMult: 1.18, effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.22, turns: 2, chance: 0.45 }, res: { Kim: 30 }, desc: 'Hổ vằn kim loại xé nát hộ thuẫn tu sĩ chỉ bằng một trảo.' },
  { id: 'w5_m_ex_hai_sa_thu_linh', name: 'Huyết Sa Hải Tướng', title: 'Thủ lĩnh thủy tộc', group: 'thuy_toc', realm: 4, stage: 6, element: 'Thủy', ai: 'aggressive', habitat: 'reg_th_quan_dao', drop: 's114_tb_ngu_hanh_tinh_qua', hpMult: 1.2, effect: { id: 'heavy_wound', name: 'Trọng thương', value: 0.45, turns: 2, chance: 0.35 }, desc: 'Cá mập yêu khổng lồ thống lĩnh hải tặc dưới vùng biển Vạn Tinh.' },
  { id: 'w5_m_ex_kiem_hon_thu_linh', name: 'Vạn Kiếm Hồn Tướng', title: 'Hồn thể thủ lĩnh', group: 'hon_the', realm: 4, stage: 7, element: 'Kim', ai: 'tactical', habitat: 'reg_tk_kiem_khau', drop: 's114_dv_kiem_y_cot_bai', hpMult: 1.22, effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.22, turns: 2, chance: 0.45 }, desc: 'Kiếm hồn tướng lĩnh ngưng tụ từ hàng trăm thanh danh kiếm gãy.' },
  { id: 'w5_m_ex_cua_san_ho_vuong', name: 'San Hô Thiết Giải Vương', title: 'Thủ hộ san hô', group: 'thuy_toc', realm: 5, stage: 2, element: 'Thổ', ai: 'defensive', habitat: 'reg_th_san_ho', drop: 's114_nl_tran_van_ngoc_ban', defMult: 1.3, hpMult: 1.22, res: { Thủy: 25, Thổ: 30 }, desc: 'Cua khổng lồ mang vỏ san hô cứng như thiên thiết.' },
  { id: 'w5_m_ex_loi_ho_bien_di', name: 'Tử Lôi Liệt Hổ', title: 'Hung thú lôi biến dị', group: 'hung_thu', realm: 5, stage: 3, element: 'Lôi', ai: 'aggressive', habitat: 'reg_tk_huyet_chien', drop: 's114_nl_loi_van_hach', atkMult: 1.2, effect: { id: 'paralyze', name: 'Tê liệt', value: 0.35, turns: 2, chance: 0.4 }, res: { Lôi: 35 }, desc: 'Lôi hổ cuồng bạo hấp thu lôi kiếp trên cổ chiến trường.' },
  { id: 'w5_m_ex_tham_hai_cua_chuong', name: 'U Minh Hải Chương', title: 'Cổ thú vực sâu', group: 'thuy_toc', realm: 6, stage: 4, element: 'Ám', ai: 'control', habitat: 'reg_th_vuc_sau', drop: 's114_nl_u_minh_hon_thach', hpMult: 1.25, effect: { id: 'mp_seal', name: 'Phong ấn linh lực', value: 1, turns: 1, chance: 0.35 }, desc: 'Bạch tuộc khổng lồ ẩn nấp dưới rãnh sâu Cửu U Hải Uyên.' },
  { id: 'w5_m_ex_tien_dao_linh_hac', name: 'Bồng Lai Tiên Hạc', title: 'Linh cầm tiên vực', group: 'phi_hanh', realm: 7, stage: 3, element: 'Phong', ai: 'cunning', habitat: 'reg_th_cam_hai', drop: 's114_tb_thai_co_linh_tuy', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.25, turns: 2, chance: 0.45 }, res: { Phong: 35, Quang: 25 }, desc: 'Tiên hạc sải cánh giữa mây mù tiên đảo, thân pháp khó lường.' },
  { id: 'w5_m_ex_hon_don_tien_ve', name: 'Hỗn Nguyên Thiên Vệ', title: 'Thủ vệ tiên các', group: 'thu_ho_di_tich', realm: 7, stage: 7, element: 'Quang', ai: 'guardian', habitat: 'reg_th_cam_hai', drop: 's114_dv_tien_gioi_tan_gian', hpMult: 1.28, defMult: 1.25, res: { Quang: 35, Kim: 25 }, desc: 'Thần tướng hộ vệ trước cổng Tiên Kinh Tàn Các tại Bồng Lai Tiên Vực.' },
];

export const EXTENDED_STAGE11_4_MONSTERS: EnemyDef[] = EXT_MONSTER_SPECS.map((m) => {
  const s = SCALE_BY_REALM[Math.min(SCALE_BY_REALM.length - 1, Math.max(0, m.realm))];
  const stageMult = 1 + (m.stage - 1) * 0.08;
  return {
    id: m.id,
    name: m.name,
    title: m.title,
    realmIndex: m.realm,
    stage: m.stage,
    element: m.element,
    elements: [m.element],
    baseHp: Math.round(s.hp * stageMult * (m.hpMult ?? 1)),
    baseMp: Math.round(s.mp * stageMult),
    baseAtk: Math.round(s.atk * stageMult * (m.atkMult ?? 1)),
    baseDef: Math.round(s.def * stageMult * (m.defMult ?? 1)),
    baseSpd: Math.round(s.spd * (1 + (m.stage - 1) * 0.03)),
    aiStyle: m.ai,
    skills: buildExtSkills(m),
    loot: [{ itemId: m.drop, chance: 0.6, minQty: 1, maxQty: 2 }],
    spiritStoneMin: Math.round(s.stones[0] * stageMult),
    spiritStoneMax: Math.round(s.stones[1] * stageMult),
    expReward: Math.round(s.exp * stageMult),
    description: m.desc,
    elementResMap: m.res,
    monsterGroup: m.group,
    level: m.realm * 10 + m.stage,
    habitatIds: [m.habitat],
    spawnWeight: 18,
  };
});

// ============================================================================
// 3. EXPLICIT ENVIRONMENTAL PROFILES FOR ALL 223 LOCATIONS
// ============================================================================

export interface LocationEnvProfile {
  dominantElement: ElementType;
  secondaryElement?: ElementType;
  qiStability: LocationQiStability;
  specialTrait: LocationSpecialTrait;
  specialTraitLabel: string;
  envCultivationNote: string;
}

const STABILITY_LABEL: Record<LocationQiStability, string> = {
  stable: 'Ổn định',
  fluctuating: 'Dao động',
  chaotic: 'Hỗn loạn',
};

const EXPLICIT_LANDMARK_ENVS: Record<string, LocationEnvProfile> = {
  pham_nhan_thanh: {
    dominantElement: 'Thổ',
    secondaryElement: 'Vô',
    qiStability: 'stable',
    specialTrait: 'tho_linh_dia',
    specialTraitLabel: 'Thành trì bình nguyên ổn định',
    envCultivationNote: 'Linh khí loãng nhưng rất ổn định, an toàn nghỉ ngơi và tụ khí nền tảng.',
  },
  phuong_thi: {
    dominantElement: 'Kim',
    secondaryElement: 'Thổ',
    qiStability: 'stable',
    specialTrait: 'ngu_hanh_dia',
    specialTraitLabel: 'Phường thị tụ linh đa hệ',
    envCultivationNote: 'Linh mạch nhân tạo điều hòa Ngũ Hành phục vụ giao thương và đan khí.',
  },
  thanh_van_tong: {
    dominantElement: 'Mộc',
    secondaryElement: 'Phong',
    qiStability: 'stable',
    specialTrait: 'dong_phu_linh_mach',
    specialTraitLabel: 'Linh mạch sơn môn Thanh Vân',
    envCultivationNote: 'Thanh Mộc linh khí kết hợp gió núi giúp tăng tốc độ tu luyện hệ Mộc/Phong.',
  },
  lam_gia_trang: {
    dominantElement: 'Mộc',
    secondaryElement: 'Thủy',
    qiStability: 'stable',
    specialTrait: 'moc_linh_dia',
    specialTraitLabel: 'Dược viên thế gia Thủy Mộc',
    envCultivationNote: 'Thủy sinh Mộc ôn hòa, cực kỳ thích hợp dưỡng thương, luyện đan và tu luyện Thủy/Mộc.',
  },
  u_minh_lam: {
    dominantElement: 'Mộc',
    secondaryElement: 'Ám',
    qiStability: 'fluctuating',
    specialTrait: 'moc_linh_dia',
    specialTraitLabel: 'Yêu lâm cổ mộc âm u',
    envCultivationNote: 'Linh khí Mộc dày đặc pha lẫn yêu khí Ám, tu luyện tăng nhanh nhưng dễ chạm tâm ma nếu thiếu ổn định.',
  },
  dong_phu: {
    dominantElement: 'Thủy',
    secondaryElement: 'Mộc',
    qiStability: 'stable',
    specialTrait: 'dong_phu_linh_mach',
    specialTraitLabel: 'Động phủ linh tuyền Ngũ Hành',
    envCultivationNote: 'Linh mạch động phủ thanh tĩnh, ổn định cao, thích hợp bế quan dài ngày và đột phá.',
  },
  bi_canh: {
    dominantElement: 'Ám',
    secondaryElement: 'Thủy',
    qiStability: 'fluctuating',
    specialTrait: 'am_vuc',
    specialTraitLabel: 'Bí cảnh Huyền Âm cổ mạch',
    envCultivationNote: 'Âm hàn linh khí nồng đậm x2.6 nhưng dao động mạnh theo chu kỳ mở cửa bí cảnh.',
  },
  di_tich: {
    dominantElement: 'Kim',
    secondaryElement: 'Thổ',
    qiStability: 'fluctuating',
    specialTrait: 'kim_linh_dia',
    specialTraitLabel: 'Cổ chiến trường tàn trận',
    envCultivationNote: 'Kiếm ý và kim linh khí tích tụ dày đặc quanh tàn trận cổ xưa.',
  },
  cam_dia: {
    dominantElement: 'Ám',
    secondaryElement: 'Lôi',
    qiStability: 'chaotic',
    specialTrait: 'cam_dia_hon_loan',
    specialTraitLabel: 'Tuyệt địa linh khí cuồng bạo',
    envCultivationNote: 'Linh khí nồng độ cực cao (×4.0) nhưng hỗn loạn, dễ phản phệ nếu công pháp nghịch hệ.',
  },
  loc_dl_ngoc_mach_ha: {
    dominantElement: 'Thủy',
    secondaryElement: 'Mộc',
    qiStability: 'stable',
    specialTrait: 'linh_tuyen',
    specialTraitLabel: 'Linh tuyền Bích Khê',
    envCultivationNote: 'Dòng linh thủy mát lành nuôi dưỡng sinh cơ, hợp công pháp Thủy và Mộc.',
  },
  loc_dl_bach_thao_vien: {
    dominantElement: 'Mộc',
    secondaryElement: 'Thổ',
    qiStability: 'stable',
    specialTrait: 'moc_linh_dia',
    specialTraitLabel: 'Dược pha thanh mộc',
    envCultivationNote: 'Thảo mộc linh khí dồi dào, rất hợp tu sĩ Mộc linh căn tụ khí.',
  },
};

const REGION_DEFAULT_ENV: Record<
  string,
  { dominant: ElementType; secondary?: ElementType; trait: LocationSpecialTrait; label: string }
> = {
  reg_dl_binh_nguyen: { dominant: 'Thổ', secondary: 'Mộc', trait: 'ngu_hanh_dia', label: 'Bình nguyên Ngũ Hành ôn hòa' },
  reg_dl_thanh_van: { dominant: 'Mộc', secondary: 'Phong', trait: 'moc_linh_dia', label: 'Sơn mạch Thanh Mộc' },
  reg_dl_u_minh: { dominant: 'Mộc', secondary: 'Ám', trait: 'am_vuc', label: 'Rừng sâu yêu khí' },
  reg_dl_thach_coc: { dominant: 'Thổ', secondary: 'Kim', trait: 'tho_linh_dia', label: 'Khoáng mạch Thổ Kim' },
  reg_dl_co_phai: { dominant: 'Mộc', secondary: 'Quang', trait: 'bi_canh_hon_hop', label: 'Cổ tích linh khí giao hội' },

  reg_bh_bang_ho: { dominant: 'Băng', secondary: 'Thủy', trait: 'bang_vuc', label: 'Hồ băng hàn linh địa' },
  reg_bh_tuyet_son: { dominant: 'Băng', secondary: 'Phong', trait: 'bang_vuc', label: 'Tuyết sơn hàn phong' },
  reg_bh_han_coc: { dominant: 'Băng', secondary: 'Ám', trait: 'bang_vuc', label: 'Hàn cốc âm phong' },
  reg_bh_co_tich: { dominant: 'Băng', secondary: 'Quang', trait: 'bang_vuc', label: 'Cổ thành tinh quang băng' },
  reg_bh_cam_bang: { dominant: 'Băng', secondary: 'Ám', trait: 'cam_dia_hon_loan', label: 'Cấm uyên băng vĩnh cửu' },

  reg_nv_sa_mac: { dominant: 'Hỏa', secondary: 'Thổ', trait: 'hoa_mach', label: 'Hoang mạc xích sa dương nhiệt' },
  reg_nv_hoa_son: { dominant: 'Hỏa', secondary: 'Kim', trait: 'hoa_mach', label: 'Địa hỏa dung luyện sơn mạch' },
  reg_nv_dung_nham: { dominant: 'Hỏa', secondary: 'Lôi', trait: 'hoa_mach', label: 'Dung nham hỏa lôi mạch' },
  reg_nv_doc_chuong: { dominant: 'Ám', secondary: 'Mộc', trait: 'am_vuc', label: 'Chướng khí độc đầm' },
  reg_nv_cam_hoa: { dominant: 'Hỏa', secondary: 'Ám', trait: 'cam_dia_hon_loan', label: 'Cấm địa dị hỏa cuồng bạo' },

  reg_tk_kiem_khau: { dominant: 'Kim', secondary: 'Phong', trait: 'kim_linh_dia', label: 'Kiếm khâu canh kim khí' },
  reg_tk_thiet_linh: { dominant: 'Kim', secondary: 'Thổ', trait: 'kim_linh_dia', label: 'Thiết lĩnh khoáng kim mạch' },
  reg_tk_huyet_chien: { dominant: 'Ám', secondary: 'Lôi', trait: 'am_vuc', label: 'Cổ chiến trường sát khí' },
  reg_tk_co_dien: { dominant: 'Kim', secondary: 'Quang', trait: 'kim_linh_dia', label: 'Cổ điện cơ quan trận văn' },
  reg_tk_cam_vuc: { dominant: 'Kim', secondary: 'Lôi', trait: 'cam_dia_hon_loan', label: 'Cấm vực trảm tiên lôi kim' },

  reg_th_quan_dao: { dominant: 'Thủy', secondary: 'Phong', trait: 'thuy_linh_dia', label: 'Quần đảo hải phong' },
  reg_th_san_ho: { dominant: 'Thủy', secondary: 'Mộc', trait: 'linh_tuyen', label: 'San hô thủy linh uyên' },
  reg_th_bao_phong: { dominant: 'Lôi', secondary: 'Phong', trait: 'loi_vuc', label: 'Lôi bạo hải vực' },
  reg_th_vuc_sau: { dominant: 'Ám', secondary: 'Thủy', trait: 'am_vuc', label: 'Hải uyên hắc ám áp lực cao' },
  reg_th_cam_hai: { dominant: 'Quang', secondary: 'Lôi', trait: 'quang_dia', label: 'Tiên vực tinh quang lôi đài' },
};

export function resolveExplicitLocationEnv(loc: LocationDef): LocationEnvProfile {
  const manual = EXPLICIT_LANDMARK_ENVS[loc.id];
  if (manual) return manual;

  const regDef = loc.regionId ? REGION_DEFAULT_ENV[loc.regionId] : undefined;
  const hay = `${loc.id} ${loc.name} ${loc.description}`.toLowerCase();

  let dominantElement: ElementType = regDef?.dominant ?? 'Thổ';
  let secondaryElement: ElementType | undefined = regDef?.secondary;
  let specialTrait: LocationSpecialTrait = regDef?.trait ?? 'tho_linh_dia';
  let specialTraitLabel = regDef?.label ?? 'Địa mạch linh khí';

  if (hay.includes('lôi') || hay.includes('sấm') || hay.includes('tử lôi')) {
    dominantElement = 'Lôi';
    specialTrait = 'loi_vuc';
    specialTraitLabel = 'Lôi mạch tụ điện';
  } else if (hay.includes('băng') || hay.includes('tuyết') || hay.includes('hàn')) {
    dominantElement = 'Băng';
    secondaryElement = secondaryElement ?? 'Thủy';
    specialTrait = 'bang_vuc';
    specialTraitLabel = 'Hàn băng linh địa';
  } else if (hay.includes('hỏa') || hay.includes('viêm') || hay.includes('dung') || hay.includes('kim ô')) {
    dominantElement = 'Hỏa';
    specialTrait = 'hoa_mach';
    specialTraitLabel = 'Địa hỏa linh mạch';
  } else if (hay.includes('quang') || hay.includes('tinh') || hay.includes('cam lộ') || hay.includes('tiên')) {
    if (loc.continentId === 'chau_thuong_hai' || loc.type === 'thien_tai_bao' || loc.type === 'di_tich') {
      dominantElement = loc.regionId === 'reg_th_san_ho' ? 'Thủy' : 'Quang';
      specialTrait = dominantElement === 'Quang' ? 'quang_dia' : 'linh_tuyen';
      specialTraitLabel = dominantElement === 'Quang' ? 'Tiên quang chiếu rọi' : 'Linh tuyền san hô';
    }
  } else if (hay.includes('phong') && !hay.includes('băng phong') && !hay.includes('thanh phong')) {
    dominantElement = 'Phong';
    specialTrait = 'phong_vuc';
    specialTraitLabel = 'Phong mạch lưu chuyển';
  } else if (hay.includes('kiếm') || hay.includes('thiết') || hay.includes('canh kim')) {
    dominantElement = 'Kim';
    specialTrait = 'kim_linh_dia';
    specialTraitLabel = 'Kiếm khí kim mạch';
  }

  if (loc.type === 'dong_phu') {
    specialTrait = 'dong_phu_linh_mach';
    specialTraitLabel = 'Động phủ linh mạch';
  } else if (loc.type === 'phuong_thi' || loc.type === 'thanh_tri') {
    if (loc.urbanTier === 'dai_thanh' || loc.type === 'phuong_thi') {
      specialTrait = 'ngu_hanh_dia';
      specialTraitLabel = 'Ngũ hành điều hòa thị trấn';
    }
  } else if (loc.type === 'bi_canh' && !loc.isForbiddenZone) {
    specialTrait = 'bi_canh_hon_hop';
    specialTraitLabel = `Bí cảnh ${dominantElement} giao hội`;
  } else if (loc.isForbiddenZone || loc.type === 'cam_dia') {
    specialTrait = 'cam_dia_hon_loan';
    specialTraitLabel = `Cấm địa ${dominantElement} hỗn loạn`;
  }

  const qiStability: LocationQiStability =
    loc.isForbiddenZone || loc.type === 'cam_dia'
      ? 'chaotic'
      : loc.type === 'bi_canh' ||
          loc.type === 'di_tich' ||
          loc.type === 'chien_truong_co' ||
          loc.dangerLevel >= 6
        ? 'fluctuating'
        : 'stable';

  const envCultivationNote = `${specialTraitLabel}: linh khí chủ đạo hệ ${dominantElement}${
    secondaryElement && secondaryElement !== dominantElement ? ` (phụ ${secondaryElement})` : ''
  }, trạng thái ${STABILITY_LABEL[qiStability].toLowerCase()}.`;

  return {
    dominantElement,
    secondaryElement,
    qiStability,
    specialTrait,
    specialTraitLabel,
    envCultivationNote,
  };
}

// ============================================================================
// 4. EXPANDED MONSTER ENCOUNTER POOLS FOR ALL 92 WILD / DANGER LOCATIONS
// Guarantees 3-5 monsters per wild/hunting/danger location, 0 on urban cities.
// ============================================================================

export const WILD_LOCATION_TYPES = new Set<LocationDef['type']>([
  'rung_yeu_thu',
  'bi_canh',
  'di_tich',
  'cam_dia',
  'linh_mach',
  'thien_tai_bao',
  'son_mach',
  'hang_dong',
  'dam_lay',
  'chien_truong_co',
  'bien_sau',
  'sa_mac',
]);

export const LOCATION_EXTRA_ENEMIES: Record<string, string[]> = {
  // Legacy wild zones
  u_minh_lam: ['hoa_xa', 'huyet_lang', 'thiet_giap_hung', 'tan_tu_cuop', 'w5_m_ex_lang_tinh_anh'],
  bi_canh: ['huyet_lang', 'co_thi_tu', 'huyen_am_lao_quai', 'w5_m_mv_co_thi_binh'],
  di_tich: ['co_thi_tu', 'thach_khoi_loi', 'xich_diem_yeu_vuong', 'w5_m_th_thach_ve'],
  cam_dia: ['xich_diem_yeu_vuong', 'van_kiep_ma_ton', 'w5_m_mv_huyet_de_ma', 'w5_m_el_am_linh'],

  // Đông Lâm: reg_dl_binh_nguyen
  loc_dl_ngoc_mach_ha: ['w5_m_dt_hoang_phong', 'son_tac_pham', 'hoa_xa', 'w5_m_el_moc_linh'],
  loc_dl_bach_thao_vien: ['w5_m_tv_truong_dang', 'w5_m_yt_thanh_ho', 'hoa_xa', 'w5_m_ex_ho_vuong_thu_linh'],

  // Đông Lâm: reg_dl_thanh_van
  loc_dl_van_tuyen_phong: ['w5_m_ph_thanh_ung', 'w5_m_el_phong_linh', 'w5_m_yt_thiet_vien', 'w5_m_el_moc_linh'],
  loc_dl_bach_diep_coc: ['w5_m_yt_thiet_vien', 'w5_m_tv_van_nien_co', 'w5_m_el_moc_linh', 'w5_m_ph_thanh_ung'],
  loc_dl_diep_tieu_dong: ['w5_m_tv_van_nien_co', 'w5_m_yt_thiet_vien', 'w5_m_el_tho_linh'],
  loc_dl_thanh_moc_lam: ['w5_m_yt_thanh_ho', 'w5_m_tv_truong_dang', 'w5_m_el_moc_linh', 'w5_m_ex_ho_vuong_thu_linh'],

  // Đông Lâm: reg_dl_u_minh
  loc_dl_am_vu_dam: ['w5_m_dt_luc_giac_trung', 'w5_m_mv_am_anh_ti', 'w5_m_ex_doc_xa_bien_di', 'w5_m_tv_thuc_nhan_hoa'],
  loc_dl_huyet_lang_coc: ['w5_m_yt_u_lang', 'huyet_lang', 'w5_m_ex_lang_tinh_anh', 'w5_m_mv_am_anh_ti'],
  loc_dl_moc_linh_huyet: ['w5_m_tv_thuc_nhan_hoa', 'w5_m_el_moc_linh', 'w5_m_ex_doc_xa_bien_di', 'w5_m_dt_luc_giac_trung'],

  // Đông Lâm: reg_dl_thach_coc
  loc_dl_o_thiet_mo: ['w5_m_ht_thach_hung', 'w5_m_el_tho_linh', 'w5_m_ht_giap_quy', 'thiet_giap_hung'],
  loc_dl_huyen_thach_son: ['w5_m_ht_giap_quy', 'w5_m_ht_thach_hung', 'w5_m_ex_thach_tinh_ve', 'w5_m_el_tho_linh'],
  loc_dl_linh_khoang_vuc: ['w5_m_th_thach_ve', 'w5_m_ex_thach_tinh_ve', 'w5_m_el_tho_linh', 'w5_m_ht_giap_quy'],
  loc_dl_suong_tuyen_huyet: ['w5_m_ht_giap_quy', 'w5_m_ht_thach_hung', 'w5_m_th_thach_ve', 'w5_m_ex_thach_tinh_ve'],

  // Đông Lâm: reg_dl_co_phai
  loc_dl_co_tong_dai: ['w5_m_hn_co_tu_hon', 'w5_m_th_moc_nhan_ve', 'w5_m_mv_co_thi_binh', 'w5_m_ex_thach_tinh_ve'],
  loc_dl_thanh_duoc_coc: ['w5_m_mv_co_thi_binh', 'w5_m_tv_thuc_nhan_hoa', 'w5_m_el_moc_linh', 'w5_m_hn_co_tu_hon'],
  loc_dl_co_tran_truong: ['w5_m_mv_co_thi_binh', 'w5_m_hn_co_tu_hon', 'w5_m_th_moc_nhan_ve', 'co_thi_tu'],

  // Bắc Huyền: reg_bh_bang_ho
  loc_bh_bang_ho_bo: ['w5_m_tt_bang_ngan_ngu', 'w5_m_yt_tuyet_ho', 'w5_m_el_thuy_linh'],
  loc_bh_han_lien_dao: ['w5_m_tt_han_giao_con', 'w5_m_tt_bang_ngan_ngu', 'w5_m_el_thuy_linh', 'w5_m_ex_han_giao_bien_di'],
  loc_bh_han_thuy_dong: ['w5_m_yt_tuyet_ho', 'w5_m_tt_han_giao_con', 'w5_m_el_thuy_linh', 'w5_m_ex_han_giao_bien_di'],

  // Bắc Huyền: reg_bh_tuyet_son
  loc_bh_bac_minh_phong: ['w5_m_ph_tuyet_dieu', 'w5_m_ht_bang_nguyen_hung', 'w5_m_ex_bao_tuyet_tinh', 'w5_m_di_suong_tuyet_ky'],
  loc_bh_tuyet_hung_linh: ['w5_m_ht_bang_nguyen_hung', 'w5_m_di_suong_tuyet_ky', 'w5_m_ex_bao_tuyet_tinh', 'w5_m_ph_tuyet_dieu'],
  loc_bh_van_nien_bang_lam: ['w5_m_di_suong_tuyet_ky', 'w5_m_ex_bao_tuyet_tinh', 'w5_m_th_bang_khoi_loi', 'w5_m_ph_tuyet_dieu'],
  loc_bh_han_tuyet_mo: ['w5_m_ht_bang_nguyen_hung', 'w5_m_th_bang_khoi_loi', 'w5_m_di_suong_tuyet_ky', 'w5_m_ex_bao_tuyet_tinh'],

  // Bắc Huyền: reg_bh_han_coc
  loc_bh_han_phong_hiep: ['w5_m_dt_han_nga', 'w5_m_mv_han_ma', 'w5_m_ex_bao_tuyet_tinh'],
  loc_bh_suong_hon_dong: ['w5_m_hn_suong_hon', 'w5_m_mv_han_ma', 'w5_m_dt_han_nga', 'w5_m_di_huyen_bang_linh'],
  loc_bh_u_bang_dam: ['w5_m_mv_han_ma', 'w5_m_dt_han_nga', 'w5_m_hn_suong_hon', 'w5_m_tt_han_giao_con'],

  // Bắc Huyền: reg_bh_co_tich
  loc_bh_bang_thanh_khuc: ['w5_m_th_bang_khoi_loi', 'w5_m_hn_tuyet_vu_linh', 'w5_m_di_huyen_bang_linh', 'w5_m_ex_han_giao_bien_di'],
  loc_bh_tinh_ha_dai: ['w5_m_di_huyen_bang_linh', 'w5_m_hn_tuyet_vu_linh', 'w5_m_th_bang_khoi_loi'],
  loc_bh_tuyet_nu_bi_canh: ['w5_m_hn_tuyet_vu_linh', 'w5_m_di_huyen_bang_linh', 'w5_m_di_suong_tuyet_ky', 'w5_m_th_bang_khoi_loi'],
  loc_bh_tinh_quang_ho: ['w5_m_di_huyen_bang_linh', 'w5_m_hn_tuyet_vu_linh', 'w5_m_ex_han_giao_bien_di'],

  // Bắc Huyền: reg_bh_cam_bang
  loc_bh_vinh_dong_uyen: ['w5_m_di_bang_tram_thu', 'w5_m_mv_vinh_dong_ma', 'w5_m_hn_co_de_tan_hon', 'w5_m_ex_han_giao_bien_di'],
  loc_bh_han_ma_dai: ['w5_m_mv_vinh_dong_ma', 'w5_m_hn_co_de_tan_hon', 'w5_m_di_bang_tram_thu'],
  loc_bh_tien_bia_dong: ['w5_m_hn_co_de_tan_hon', 'w5_m_di_bang_tram_thu', 'w5_m_mv_vinh_dong_ma', 'w5_m_th_bang_khoi_loi'],
  loc_bh_thien_han_thien_tai: ['w5_m_di_bang_tram_thu', 'w5_m_hn_co_de_tan_hon', 'w5_m_mv_vinh_dong_ma'],

  // Nam Viêm: reg_nv_sa_mac
  loc_nv_xich_hat_vuc: ['w5_m_dt_xich_hat', 'w5_m_yt_sa_mac_bao', 'w5_m_ex_sa_bao_thu_linh', 'w5_m_ph_hoa_yen'],
  loc_nv_van_tinh_sa: ['w5_m_ph_hoa_yen', 'w5_m_yt_sa_mac_bao', 'w5_m_dt_xich_hat', 'w5_m_ex_sa_bao_thu_linh'],

  // Nam Viêm: reg_nv_hoa_son
  loc_nv_phan_thien_dinh: ['w5_m_yt_xich_diem_sieu', 'w5_m_ht_hoa_viem_sieu', 'w5_m_el_hoa_linh', 'w5_m_ex_hoa_ky_tinh_anh'],
  loc_nv_luyen_khi_coc: ['w5_m_tv_hoa_linh_thu', 'w5_m_el_hoa_linh', 'w5_m_yt_xich_diem_sieu', 'w5_m_ht_hoa_viem_sieu'],
  loc_nv_phu_tang_lam: ['w5_m_tv_hoa_linh_thu', 'w5_m_yt_xich_diem_sieu', 'w5_m_el_hoa_linh', 'w5_m_ph_hoa_yen'],
  loc_nv_xich_kim_mo: ['w5_m_yt_xich_diem_sieu', 'w5_m_ht_hoa_viem_sieu', 'w5_m_el_hoa_linh', 'w5_m_th_hoa_giap_ve'],

  // Nam Viêm: reg_nv_dung_nham
  loc_nv_dung_nham_ha: ['w5_m_di_dung_nham_ky', 'w5_m_th_hoa_giap_ve', 'w5_m_ex_hoa_ky_tinh_anh', 'w5_m_mv_viem_ma_binh'],
  loc_nv_viem_de_dien: ['w5_m_mv_viem_ma_binh', 'w5_m_th_hoa_giap_ve', 'w5_m_di_dung_nham_ky', 'w5_m_el_hoa_linh'],
  loc_nv_thanh_lien_hoa_tri: ['w5_m_di_dung_nham_ky', 'w5_m_el_hoa_linh', 'w5_m_ex_hoa_ky_tinh_anh', 'w5_m_th_hoa_giap_ve'],
  loc_nv_hoa_nguc_tran: ['w5_m_mv_viem_ma_binh', 'w5_m_th_hoa_giap_ve', 'w5_m_di_dung_nham_ky'],
  loc_nv_hoa_lien_coc: ['w5_m_di_dung_nham_ky', 'w5_m_th_hoa_giap_ve', 'w5_m_el_hoa_linh', 'w5_m_ex_hoa_ky_tinh_anh'],

  // Nam Viêm: reg_nv_doc_chuong
  loc_nv_chuong_khi_dam: ['w5_m_dt_van_doc_thien_cong', 'w5_m_tv_doc_vu_man', 'w5_m_ex_doc_chu_bien_di', 'w5_m_mv_chuong_khi_ma'],
  loc_nv_quy_hoa_linh: ['w5_m_mv_chuong_khi_ma', 'w5_m_el_am_linh', 'w5_m_ex_doc_chu_bien_di', 'w5_m_tv_doc_vu_man'],
  loc_nv_van_xa_coc: ['w5_m_dt_van_doc_thien_cong', 'w5_m_ex_doc_chu_bien_di', 'w5_m_tv_doc_vu_man', 'w5_m_mv_chuong_khi_ma'],

  // Nam Viêm: reg_nv_cam_hoa
  loc_nv_cuu_u_hoa_vuc: ['w5_m_mv_cuu_u_hoa_ma', 'w5_m_di_thien_hoa_ky', 'w5_m_hn_ma_hoang_hon', 'w5_m_el_hoa_linh'],
  loc_nv_kim_o_to: ['w5_m_di_thien_hoa_ky', 'w5_m_mv_cuu_u_hoa_ma', 'w5_m_ex_hoa_ky_tinh_anh'],
  loc_nv_ma_hoang_dien: ['w5_m_hn_ma_hoang_hon', 'w5_m_mv_cuu_u_hoa_ma', 'w5_m_el_am_linh', 'w5_m_di_thien_hoa_ky'],
  loc_nv_luan_hoi_huyet: ['w5_m_mv_cuu_u_hoa_ma', 'w5_m_hn_ma_hoang_hon', 'w5_m_di_thien_hoa_ky'],

  // Tây Kim: reg_tk_kiem_khau
  loc_tk_van_kiem_khau: ['w5_m_hn_kiem_linh_tan', 'w5_m_th_kiem_khoi_loi', 'w5_m_el_kim_linh', 'w5_m_ex_kiem_hon_thu_linh'],
  loc_tk_phong_kim_coc: ['w5_m_ph_kim_du_ung', 'w5_m_el_kim_linh', 'w5_m_hn_kiem_linh_tan', 'w5_m_ex_kiem_hon_thu_linh'],
  loc_tk_kiem_bi_di_tich: ['w5_m_th_kiem_khoi_loi', 'w5_m_hn_kiem_linh_tan', 'w5_m_ex_kiem_hon_thu_linh', 'w5_m_el_kim_linh'],
  loc_tk_co_chien_khe: ['w5_m_hn_kiem_linh_tan', 'w5_m_th_kiem_khoi_loi', 'w5_m_ex_kiem_hon_thu_linh', 'w5_m_ph_kim_du_ung'],

  // Tây Kim: reg_tk_thiet_linh
  loc_tk_huyen_thiet_dinh: ['w5_m_ht_kim_cuong_te', 'w5_m_th_kiem_khoi_loi', 'w5_m_ex_kim_ho_tinh_anh', 'w5_m_el_kim_linh'],
  loc_tk_kim_tuc_quat: ['w5_m_dt_kim_tuc_trung', 'w5_m_ht_kim_cuong_te', 'w5_m_ex_kim_ho_tinh_anh'],
  loc_tk_thiet_khoang_vuc: ['w5_m_ht_kim_cuong_te', 'w5_m_dt_kim_tuc_trung', 'w5_m_ex_kim_ho_tinh_anh', 'w5_m_el_kim_linh'],

  // Tây Kim: reg_tk_huyet_chien
  loc_tk_huyet_chien_binh: ['w5_m_mv_huyet_chien_ma', 'w5_m_hn_chien_hon_tuong', 'w5_m_ex_loi_ho_bien_di', 'w5_m_el_am_linh'],
  loc_tk_loi_hon_vuc: ['w5_m_ht_huyet_vu_bao', 'w5_m_ex_loi_ho_bien_di', 'w5_m_el_loi_linh', 'w5_m_hn_chien_hon_tuong'],
  loc_tk_quai_hoa_tram: ['w5_m_mv_huyet_chien_ma', 'w5_m_hn_chien_hon_tuong', 'w5_m_el_am_linh'],

  // Tây Kim: reg_tk_co_dien
  loc_tk_thien_co_tong: ['w5_m_th_thien_co_ve', 'w5_m_th_kim_loi_su', 'w5_m_di_co_xa_tu', 'w5_m_el_kim_linh'],
  loc_tk_co_xa_bi_canh: ['w5_m_di_co_xa_tu', 'w5_m_th_thien_co_ve', 'w5_m_th_kim_loi_su'],
  loc_tk_tinh_quang_bao: ['w5_m_th_thien_co_ve', 'w5_m_th_kim_loi_su', 'w5_m_el_kim_linh', 'w5_m_ex_kiem_hon_thu_linh'],

  // Tây Kim: reg_tk_cam_vuc
  loc_tk_tram_tien_vuc: ['w5_m_di_tram_tien_thu', 'w5_m_mv_huyet_de_ma', 'w5_m_hn_kiem_de_y', 'w5_m_el_loi_linh'],
  loc_tk_tien_kiem_khe: ['w5_m_hn_kiem_de_y', 'w5_m_di_tram_tien_thu', 'w5_m_ex_kiem_hon_thu_linh'],
  loc_tk_hon_don_thach_dai: ['w5_m_di_tram_tien_thu', 'w5_m_hn_kiem_de_y', 'w5_m_mv_huyet_de_ma'],
  loc_tk_ma_de_co_mo: ['w5_m_mv_huyet_de_ma', 'w5_m_hn_kiem_de_y', 'w5_m_di_tram_tien_thu', 'w5_m_ex_loi_ho_bien_di'],

  // Thương Hải: reg_th_quan_dao
  loc_th_thanh_lan_dao: ['w5_m_tt_thanh_lan_ca', 'w5_m_ph_hai_o_dieu', 'w5_m_ex_hai_sa_thu_linh', 'w5_m_dt_hai_doc_thuy'],
  loc_th_doc_thuy_vinh: ['w5_m_dt_hai_doc_thuy', 'w5_m_tt_thanh_lan_ca', 'w5_m_ex_hai_sa_thu_linh'],

  // Thương Hải: reg_th_san_ho
  loc_th_luu_ly_cung: ['w5_m_tt_san_ho_cua', 'w5_m_tv_hai_tao_quai', 'w5_m_ex_cua_san_ho_vuong', 'w5_m_tt_huyen_quy'],
  loc_th_hai_tao_lam: ['w5_m_tv_hai_tao_quai', 'w5_m_tt_san_ho_cua', 'w5_m_ex_cua_san_ho_vuong'],
  loc_th_huyen_quy_dao: ['w5_m_tt_huyen_quy', 'w5_m_tt_san_ho_cua', 'w5_m_ex_cua_san_ho_vuong', 'w5_m_tv_hai_tao_quai'],
  loc_th_san_ho_huyet: ['w5_m_tt_san_ho_cua', 'w5_m_tt_huyen_quy', 'w5_m_ex_cua_san_ho_vuong'],

  // Thương Hải: reg_th_bao_phong
  loc_th_loi_bao_vuc: ['w5_m_ph_loi_bang_dieu', 'w5_m_tt_loi_man_ngu', 'w5_m_el_loi_linh', 'w5_m_ht_cuong_phong_lang'],
  loc_th_loi_kich_dao: ['w5_m_ht_cuong_phong_lang', 'w5_m_ph_loi_bang_dieu', 'w5_m_el_loi_linh'],
  loc_th_cuong_phong_hiep: ['w5_m_ht_cuong_phong_lang', 'w5_m_ph_loi_bang_dieu', 'w5_m_tt_loi_man_ngu'],
  loc_th_tinh_loi_dai: ['w5_m_ph_loi_bang_dieu', 'w5_m_el_loi_linh', 'w5_m_tt_loi_man_ngu', 'w5_m_ex_loi_ho_bien_di'],
  loc_th_loi_tuyen_hai: ['w5_m_tt_loi_man_ngu', 'w5_m_ph_loi_bang_dieu', 'w5_m_el_loi_linh'],

  // Thương Hải: reg_th_vuc_sau
  loc_th_cuu_u_uyen: ['w5_m_tt_tham_hai_ma_ngu', 'w5_m_di_co_hai_con', 'w5_m_ex_tham_hai_cua_chuong', 'w5_m_mv_vuc_sau_thuy_ma'],
  loc_th_hai_ma_di_tich: ['w5_m_mv_vuc_sau_thuy_ma', 'w5_m_ex_tham_hai_cua_chuong', 'w5_m_tt_tham_hai_ma_ngu'],
  loc_th_thai_hu_khe: ['w5_m_di_co_hai_con', 'w5_m_ex_tham_hai_cua_chuong', 'w5_m_tt_tham_hai_ma_ngu', 'w5_m_mv_vuc_sau_thuy_ma'],
  loc_th_u_minh_hai_thap: ['w5_m_mv_vuc_sau_thuy_ma', 'w5_m_tt_tham_hai_ma_ngu', 'w5_m_ex_tham_hai_cua_chuong'],

  // Thương Hải: reg_th_cam_hai
  loc_th_bong_lai_dao: ['w5_m_di_thien_hai_long', 'w5_m_hn_tien_linh_anh', 'w5_m_ex_tien_dao_linh_hac', 'w5_m_ex_hon_don_tien_ve'],
  loc_th_cam_lo_vien: ['w5_m_tv_tien_lien_ve', 'w5_m_el_quang_linh', 'w5_m_ex_tien_dao_linh_hac'],
  loc_th_tien_kinh_cac: ['w5_m_hn_tien_linh_anh', 'w5_m_ex_hon_don_tien_ve', 'w5_m_el_quang_linh', 'w5_m_di_thien_hai_long'],
  loc_th_phi_thang_dai: ['w5_m_di_thien_hai_long', 'w5_m_ex_hon_don_tien_ve', 'w5_m_el_quang_linh', 'w5_m_hn_tien_linh_anh'],
};

const CITY_URBAN_TIERS = new Set<string>(['dai_thanh', 'trung_thanh', 'tieu_thanh']);

export function enrichLocationStage114(loc: LocationDef): LocationDef {
  const env = resolveExplicitLocationEnv(loc);
  const isUrbanSafe = Boolean(loc.urbanTier && CITY_URBAN_TIERS.has(loc.urbanTier));
  const extraEnemies = !isUrbanSafe ? LOCATION_EXTRA_ENEMIES[loc.id] : undefined;
  const mergedEnemies = isUrbanSafe
    ? []
    : extraEnemies
      ? Array.from(new Set([...(loc.enemyIds ?? []), ...extraEnemies]))
      : [...(loc.enemyIds ?? [])];

  const qiBalanced = computeLocationQiBreakdown(loc);
  return {
    ...loc,
    qiDensity: qiBalanced.qiDensity,
    qiBreakdown: qiBalanced.qiBreakdown,
    dominantElement: env.dominantElement,
    secondaryElement: env.secondaryElement,
    qiStability: env.qiStability,
    specialTrait: env.specialTrait,
    specialTraitLabel: env.specialTraitLabel,
    envCultivationNote: env.envCultivationNote,
    enemyIds: mergedEnemies,
  };
}
