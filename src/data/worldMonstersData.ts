import type {
  BossCategory,
  ElementType,
  EnemyAiStyle,
  EnemyDef,
  MonsterEcosystemGroup,
  SkillDef,
  StatusEffectId,
} from '../types/game';
import {
  ENTITY_TAXONOMY,
  getEntityTaxonomy,
  sortByTaxonomy,
} from './entityTaxonomy';

interface MonsterSpec {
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
  immunities?: ElementType[];
  desc: string;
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

function buildSkillsForMonster(m: MonsterSpec): SkillDef[] {
  const isMag = m.ai === 'mage' || m.ai === 'control' || m.group === 'hon_the' || m.group === 'yeu_thuc_vat';
  const baseStrike: SkillDef = {
    id: `${m.id}_s1`,
    name: isMag ? 'Linh Ấn Kích' : 'Hung Trảo Phác',
    type: isMag ? 'spell' : 'attack',
    mpCost: 0,
    powerMult: 1.0,
    element: isMag ? m.element : 'Vô',
    isPhysical: !isMag,
    cooldown: 0,
    description: `Chiêu thức cơ bản của ${m.name}.`,
  };
  const sig: SkillDef = {
    id: `${m.id}_s2`,
    name: `${m.element} Phá Thế`,
    type: m.ai === 'control' ? 'control' : m.ai === 'defensive' || m.ai === 'guardian' ? 'defense' : 'elemental',
    mpCost: Math.max(12, 12 + m.realm * 8),
    powerMult: m.ai === 'defensive' ? 0 : 1.35,
    element: m.element,
    isPhysical: m.ai === 'aggressive' && m.group !== 'hon_the',
    cooldown: 2,
    description: `Tuyệt chiêu nguyên tố ${m.element} của ${m.name}.`,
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
      : {
          id: 'weak',
          name: 'Suy yếu',
          turns: 2,
          value: 0.16,
          chance: 0.35,
          isBuff: false,
          target: 'enemy',
        },
  };
  const extra: SkillDef[] = [];
  if (m.ai === 'survival' || m.ai === 'balanced' || m.group === 'yeu_thuc_vat') {
    extra.push({
      id: `${m.id}_s3`,
      name: 'Hồi Sinh Khí',
      type: 'heal',
      mpCost: Math.max(16, 14 + m.realm * 9),
      powerMult: 0.25,
      cooldown: 4,
      description: 'Tự khôi phục sinh lực giữa trận.',
    });
  } else if (m.ai === 'defensive' || m.ai === 'guardian') {
    extra.push({
      id: `${m.id}_s3`,
      name: 'Hộ Thể Kết Giới',
      type: 'defense',
      mpCost: Math.max(14, 12 + m.realm * 8),
      powerMult: 0,
      cooldown: 3,
      description: 'Tạo lớp hộ thuẫn giảm sát thương.',
    });
  }
  return [baseStrike, sig, ...extra];
}

// 60 DISTINCT REGULAR MONSTERS (6 per ecosystem group across all 10 groups)
const MONSTER_SPECS: MonsterSpec[] = [
  // 1. Yêu thú thông thường (6)
  { id: 'w5_m_yt_thanh_ho', name: 'Thanh Văn Hồ', title: 'Yêu thú linh mẫn', group: 'yeu_thu', realm: 0, stage: 2, element: 'Mộc', ai: 'cunning', habitat: 'reg_dl_binh_nguyen', drop: 'w5_lt_thanh_van_thao', effect: { id: 'weak', name: 'Suy yếu', value: 0.15, turns: 2, chance: 0.35 }, desc: 'Loài cáo xanh nhanh nhẹn ẩn nấp sau bụi cỏ.' },
  { id: 'w5_m_yt_thiet_vien', name: 'Thiết Tý Viên', title: 'Yêu thú sơn lâm', group: 'yeu_thu', realm: 1, stage: 3, element: 'Thổ', ai: 'aggressive', habitat: 'reg_dl_thanh_van', drop: 'w5_lm_thanh_tung_moc', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.15, turns: 2, chance: 0.35 }, desc: 'Vượn tay sắt chuyên đập vỡ đá núi.' },
  { id: 'w5_m_yt_u_lang', name: 'U Minh Yêu Lang', title: 'Yêu thú săn đêm', group: 'yeu_thu', realm: 1, stage: 5, element: 'Ám', ai: 'aggressive', habitat: 'reg_dl_u_minh', drop: 'w5_yt_bi_lang_xa', effect: { id: 'heavy_wound', name: 'Trọng thương', value: 0.4, turns: 2, chance: 0.3 }, desc: 'Sói rừng mắt đỏ hoạt động theo bầy trong sương tối.' },
  { id: 'w5_m_yt_tuyet_ho', name: 'Băng Nguyên Tuyết Hồ', title: 'Yêu thú hàn vực', group: 'yeu_thu', realm: 2, stage: 4, element: 'Băng', ai: 'cunning', habitat: 'reg_bh_bang_ho', drop: 'w5_lq_bang_tinh_qua', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.22, turns: 2, chance: 0.45 }, res: { Băng: 25 }, desc: 'Cáo tuyết trắng xóa ẩn mình giữa bão băng.' },
  { id: 'w5_m_yt_sa_mac_bao', name: 'Xích Sa Phi Báo', title: 'Yêu thú sa mạc', group: 'yeu_thu', realm: 2, stage: 6, element: 'Hỏa', ai: 'aggressive', habitat: 'reg_nv_sa_mac', drop: 'w5_li_xich_tinh', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.05, turns: 2, chance: 0.4 }, res: { Hỏa: 20 }, desc: 'Báo cát di chuyển như tia lửa trên cồn đỏ.' },
  { id: 'w5_m_yt_xich_diem_sieu', name: 'Xích Diễm Hỏa Ngưu', title: 'Yêu thú núi lửa', group: 'yeu_thu', realm: 3, stage: 3, element: 'Hỏa', ai: 'balanced', habitat: 'reg_nv_hoa_son', drop: 'w5_yt_hoa_ky_lan_giac', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.06, turns: 2, chance: 0.45 }, res: { Hỏa: 30 }, desc: 'Trâu rừng thân rực lửa, húc đổ vách đá nóng.' },

  // 2. Hung thú (6)
  { id: 'w5_m_ht_giap_quy', name: 'Thiết Giáp Quy', title: 'Hung thú phòng thủ', group: 'hung_thu', realm: 1, stage: 4, element: 'Thổ', ai: 'defensive', habitat: 'reg_dl_thach_coc', drop: 'w5_kt_huyen_am_thach', res: { Thổ: 25 }, desc: 'Rùa mai sắt cực kỳ khó phá phòng ngự.' },
  { id: 'w5_m_ht_thach_hung', name: 'Thạch Khôi Hùng', title: 'Hung thú cuồng bạo', group: 'hung_thu', realm: 1, stage: 6, element: 'Thổ', ai: 'aggressive', habitat: 'reg_dl_thach_coc', drop: 'w5_kl_o_thiet_tinh', effect: { id: 'stun', name: 'Choáng', value: 1, turns: 1, chance: 0.25 }, desc: 'Gấu đá sống sâu trong hang mỏ ô thiết.' },
  { id: 'w5_m_ht_bang_nguyen_hung', name: 'Băng Nguyên Cự Hùng', title: 'Hung thú tuyết sơn', group: 'hung_thu', realm: 3, stage: 2, element: 'Băng', ai: 'guardian', habitat: 'reg_bh_tuyet_son', drop: 'w5_yt_bang_giap_phien', effect: { id: 'freeze', name: 'Đóng băng', value: 1, turns: 1, chance: 0.25 }, res: { Băng: 35 }, desc: 'Gấu khổng lồ mang giáp băng dày ba tấc.' },
  { id: 'w5_m_ht_hoa_viem_sieu', name: 'Dung Nham Hung Trư', title: 'Hung thú bạo nộ', group: 'hung_thu', realm: 3, stage: 4, element: 'Hỏa', ai: 'aggressive', habitat: 'reg_nv_hoa_son', drop: 'w5_kt_xich_nang_thach', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.06, turns: 2, chance: 0.45 }, desc: 'Lợn rừng dung nham điên cuồng lao thẳng vào con mồi.' },
  { id: 'w5_m_ht_kim_cuong_te', name: 'Kim Cương Độc Giác Tê', title: 'Hung thú thiết lĩnh', group: 'hung_thu', realm: 4, stage: 2, element: 'Kim', ai: 'defensive', habitat: 'reg_tk_thiet_linh', drop: 'w5_lq_kim_cuong_hach', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.18, turns: 2, chance: 0.4 }, res: { Kim: 30 }, desc: 'Tê giác sừng kim loại không sợ đao kiếm thường.' },
  { id: 'w5_m_ht_huyet_vu_bao', name: 'Lôi Huyết Ma Báo', title: 'Hung thú chiến trường', group: 'hung_thu', realm: 5, stage: 2, element: 'Lôi', ai: 'aggressive', habitat: 'reg_tk_huyet_chien', drop: 'w5_kl_huyen_loi_kim', effect: { id: 'paralyze', name: 'Tê liệt', value: 0.35, turns: 2, chance: 0.35 }, desc: 'Hung thú uống tinh huyết cổ chiến trường biến dị.' },
  // 2b (bonus cuong phong lang moved to group 2? Wait let's keep exact 6 per group or put extra in habitats!)

  // 3. Độc trùng (6)
  { id: 'w5_m_dt_hoang_phong', name: 'Hoàng Kim Độc Phong', title: 'Độc trùng đàn', group: 'doc_trung', realm: 0, stage: 3, element: 'Phong', ai: 'cunning', habitat: 'reg_dl_binh_nguyen', drop: 'w5_lt_ngung_lo_hoa', effect: { id: 'poison', name: 'Trúng độc', value: 0.04, turns: 2, chance: 0.45 }, desc: 'Ong vàng mang nọc tê nhẹ bảo vệ sườn hoa.' },
  { id: 'w5_m_dt_luc_giac_trung', name: 'Lục Giác Độc Trùng', title: 'Độc trùng đầm lầy', group: 'doc_trung', realm: 1, stage: 5, element: 'Mộc', ai: 'control', habitat: 'reg_dl_u_minh', drop: 'w5_yt_doc_nang_trung', effect: { id: 'poison', name: 'Trúng độc', value: 0.05, turns: 3, chance: 0.5 }, desc: 'Côn trùng sáu chân phun dịch độc xanh lục.' },
  { id: 'w5_m_dt_han_nga', name: 'Hàn Phong Băng Nga', title: 'Độc trùng hàn hệ', group: 'doc_trung', realm: 2, stage: 5, element: 'Băng', ai: 'control', habitat: 'reg_bh_han_coc', drop: 'w5_li_han_tinh', effect: { id: 'freeze', name: 'Đóng băng', value: 1, turns: 1, chance: 0.28 }, desc: 'Bướm băng rắc bụi lạnh làm tê cứng kinh mạch.' },
  { id: 'w5_m_dt_xich_hat', name: 'Xích Sa Độc Hạt', title: 'Độc trùng hoang mạc', group: 'doc_trung', realm: 2, stage: 6, element: 'Hỏa', ai: 'tactical', habitat: 'reg_nv_sa_mac', drop: 'w5_yt_doc_nang_trung', effect: { id: 'poison', name: 'Trúng độc', value: 0.05, turns: 3, chance: 0.5 }, desc: 'Bọ cạp đỏ nọc độc kịch liệt ẩn dưới cát nóng.' },
  { id: 'w5_m_dt_van_doc_thien_cong', name: 'Vạn Độc Thiên Công', title: 'Độc trùng chướng lĩnh', group: 'doc_trung', realm: 3, stage: 6, element: 'Ám', ai: 'control', habitat: 'reg_nv_doc_chuong', drop: 'w5_dh_u_minh_quy_hoa', effect: { id: 'heal_ban', name: 'Cấm hồi phục', value: 1, turns: 2, chance: 0.35 }, desc: 'Rết ngàn chân sống trong ngũ sắc độc đầm.' },
  { id: 'w5_m_dt_kim_tuc_trung', name: 'Phệ Kim Túc Trùng', title: 'Độc trùng ăn kim loại', group: 'doc_trung', realm: 4, stage: 3, element: 'Kim', ai: 'tactical', habitat: 'reg_tk_thiet_linh', drop: 'w5_li_kim_cuong_tinh', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.18, turns: 2, chance: 0.5 }, desc: 'Loài trùng gặm nhấm cả giáp pháp bảo địa giai.' },

  // 4. Yêu thực vật (6)
  { id: 'w5_m_tv_truong_dang', name: 'Thanh Đằng Yêu', title: 'Yêu thực vật sơ giai', group: 'yeu_thuc_vat', realm: 0, stage: 4, element: 'Mộc', ai: 'control', habitat: 'reg_dl_binh_nguyen', drop: 'w5_lt_thanh_van_thao', effect: { id: 'root', name: 'Trói buộc', value: 1, turns: 2, chance: 0.35 }, desc: 'Dây leo xanh tự động siết chặt kẻ đi qua.' },
  { id: 'w5_m_tv_van_nien_co', name: 'Tùng Phong Thụ Yêu', title: 'Yêu thực vật phòng thủ', group: 'yeu_thuc_vat', realm: 1, stage: 6, element: 'Mộc', ai: 'survival', habitat: 'reg_dl_thanh_van', drop: 'w5_lm_thiet_moc_tam', effect: { id: 'root', name: 'Trói buộc', value: 1, turns: 2, chance: 0.35 }, desc: 'Cổ thụ thành tinh hấp thụ linh khí núi rừng.' },
  { id: 'w5_m_tv_thuc_nhan_hoa', name: 'Thực Nhân Linh Hoa', title: 'Yêu thực vật săn mồi', group: 'yeu_thuc_vat', realm: 2, stage: 2, element: 'Mộc', ai: 'survival', habitat: 'reg_dl_u_minh', drop: 'w5_lt_huyen_duong_chi', effect: { id: 'poison', name: 'Trúng độc', value: 0.05, turns: 2, chance: 0.45 }, desc: 'Bông hoa lớn tỏa hương mê hoặc con mồi.' },
  { id: 'w5_m_tv_hoa_linh_thu', name: 'Xích Tang Hỏa Thụ', title: 'Yêu thực vật hỏa mộc', group: 'yeu_thuc_vat', realm: 3, stage: 3, element: 'Hỏa', ai: 'mage', habitat: 'reg_nv_hoa_son', drop: 'w5_lm_phu_tang_chi', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.06, turns: 2, chance: 0.4 }, res: { Hỏa: 20 }, desc: 'Cây dâu lửa tự bốc cháy để xua đuổi tu sĩ.' },
  { id: 'w5_m_tv_doc_vu_man', name: 'Độc Vụ Mạn Đà', title: 'Yêu thực vật độc chướng', group: 'yeu_thuc_vat', realm: 4, stage: 2, element: 'Ám', ai: 'control', habitat: 'reg_nv_doc_chuong', drop: 'w5_lt_xich_huyet_dang', effect: { id: 'heart_demon', name: 'Tâm ma', value: 0.16, turns: 2, chance: 0.35 }, desc: 'Dây leo nhả phấn hoa gây ảo giác và tâm ma.' },
  { id: 'w5_m_tv_hai_tao_quai', name: 'Bích Hải Tảo Yêu', title: 'Yêu thực vật biển sâu', group: 'yeu_thuc_vat', realm: 5, stage: 2, element: 'Thủy', ai: 'survival', habitat: 'reg_th_san_ho', drop: 'w5_ly_bich_hai_tuy', effect: { id: 'root', name: 'Trói buộc', value: 1, turns: 2, chance: 0.4 }, desc: 'Tảo biển ngàn năm cuốn chặt thủy yêu lẫn tu sĩ.' },

  // 5. Thủy tộc (6)
  { id: 'w5_m_tt_bang_ngan_ngu', name: 'Băng Ngân Linh Ngư', title: 'Thủy tộc hồ băng', group: 'thuy_toc', realm: 2, stage: 3, element: 'Băng', ai: 'balanced', habitat: 'reg_bh_bang_ho', drop: 'w5_li_han_tinh', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.2, turns: 2, chance: 0.4 }, desc: 'Cá bạc bơi nhanh dưới lớp băng dày ba thước.' },
  { id: 'w5_m_tt_han_giao_con', name: 'Tiểu Hàn Giao', title: 'Thủy tộc long duệ', group: 'thuy_toc', realm: 2, stage: 6, element: 'Thủy', ai: 'tactical', habitat: 'reg_bh_bang_ho', drop: 'w5_ly_huyen_bang_tuy', effect: { id: 'freeze', name: 'Đóng băng', value: 1, turns: 1, chance: 0.28 }, res: { Thủy: 25, Băng: 20 }, desc: 'Hậu duệ giao long ẩn mình trong đáy hồ lạnh.' },
  { id: 'w5_m_tt_thanh_lan_ca', name: 'Thanh Lân Hải Yêu', title: 'Thủy tộc quần đảo', group: 'thuy_toc', realm: 4, stage: 3, element: 'Thủy', ai: 'balanced', habitat: 'reg_th_quan_dao', drop: 'w5_yt_giao_long_can', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.2, turns: 2, chance: 0.35 }, desc: 'Chiến binh vảy xanh tuần tra ngoài khơi.' },
  { id: 'w5_m_tt_san_ho_cua', name: 'Lưu Ly Cự Giải', title: 'Thủy tộc giáp dày', group: 'thuy_toc', realm: 4, stage: 5, element: 'Thổ', ai: 'defensive', habitat: 'reg_th_san_ho', drop: 'w5_kt_hai_tinh_khoang', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.16, turns: 2, chance: 0.35 }, desc: 'Cua san hô khổng lồ với càng sắc như đao.' },
  { id: 'w5_m_tt_huyen_quy', name: 'Thâm Hải Huyền Quy', title: 'Thủy tộc phòng ngự', group: 'thuy_toc', realm: 5, stage: 3, element: 'Thủy', ai: 'guardian', habitat: 'reg_th_san_ho', drop: 'w5_nl_long_hon_thach', res: { Thủy: 35 }, desc: 'Linh quy nghìn năm mang nặng hải linh khí.' },
  { id: 'w5_m_tt_tham_hai_ma_ngu', name: 'Thâm Hải Ma Ngư', title: 'Thủy tộc vực sâu', group: 'thuy_toc', realm: 6, stage: 2, element: 'Ám', ai: 'aggressive', habitat: 'reg_th_vuc_sau', drop: 'w5_yt_co_long_lan', effect: { id: 'heal_ban', name: 'Cấm hồi phục', value: 1, turns: 2, chance: 0.35 }, desc: 'Thủy quái ăn thịt sinh tồn dưới rãnh biển tối đen.' },

  // 6. Phi hành yêu thú (6)
  { id: 'w5_m_ph_thanh_ung', name: 'Thanh Phong Ưng', title: 'Phi hành tốc độ', group: 'phi_hanh', realm: 1, stage: 3, element: 'Phong', ai: 'cunning', habitat: 'reg_dl_thanh_van', drop: 'w5_yt_loi_dieu_vu', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.2, turns: 2, chance: 0.3 }, desc: 'Ưng xanh lướt gió cực nhanh giữa các ngọn núi.' },
  { id: 'w5_m_ph_tuyet_dieu', name: 'Tuyết Vũ Thần Điêu', title: 'Phi hành hàn phong', group: 'phi_hanh', realm: 2, stage: 6, element: 'Băng', ai: 'aggressive', habitat: 'reg_bh_tuyet_son', drop: 'w5_kl_bang_ngan_tinh', effect: { id: 'freeze', name: 'Đóng băng', value: 1, turns: 1, chance: 0.25 }, desc: 'Đại điêu sải cánh băng qua bão tuyết Bắc Huyền.' },
  { id: 'w5_m_ph_hoa_yen', name: 'Xích Sa Hỏa Yến', title: 'Phi hành hỏa vũ', group: 'phi_hanh', realm: 2, stage: 5, element: 'Hỏa', ai: 'mage', habitat: 'reg_nv_sa_mac', drop: 'w5_dh_dia_mach_tinh_hoa', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.05, turns: 2, chance: 0.45 }, desc: 'Chim én đỏ rải mưa lửa khắp bầu trời sa mạc.' },
  { id: 'w5_m_ph_kim_du_ung', name: 'Kim Vũ Kiếm Ưng', title: 'Phi hành kim khí', group: 'phi_hanh', realm: 3, stage: 6, element: 'Kim', ai: 'aggressive', habitat: 'reg_tk_kiem_khau', drop: 'w5_lt_kim_phong_cuc', effect: { id: 'heavy_wound', name: 'Trọng thương', value: 0.45, turns: 2, chance: 0.35 }, desc: 'Mỗi chiếc lông vũ của nó sắc bén như phi kiếm.' },
  { id: 'w5_m_ph_hai_o_dieu', name: 'Thương Hải Hải Điêu', title: 'Phi hành biển cả', group: 'phi_hanh', realm: 4, stage: 4, element: 'Phong', ai: 'tactical', habitat: 'reg_th_quan_dao', drop: 'w5_lt_hai_van_truc', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.2, turns: 2, chance: 0.35 }, desc: 'Loài chim biển sải cánh vượt bão nghìn dặm.' },
  { id: 'w5_m_ph_loi_bang_dieu', name: 'Lôi Bạo Bằng Điêu', title: 'Phi hành lôi đình', group: 'phi_hanh', realm: 5, stage: 5, element: 'Lôi', ai: 'mage', habitat: 'reg_th_bao_phong', drop: 'w5_lq_loi_van_qua', effect: { id: 'paralyze', name: 'Tê liệt', value: 0.35, turns: 2, chance: 0.4 }, res: { Lôi: 30 }, desc: 'Chim bằng hấp thu sấm sét giữa mắt bão Thương Hải.' },

  // 7. Dị thú cổ đại (6)
  { id: 'w5_m_di_suong_tuyet_ky', name: 'Sương Tuyết Cổ Kỳ', title: 'Dị thú tuyết vực', group: 'di_thu_co', realm: 3, stage: 4, element: 'Băng', ai: 'balanced', habitat: 'reg_bh_tuyet_son', drop: 'w5_lt_tuyet_phach_sam', effect: { id: 'freeze', name: 'Đóng băng', value: 1, turns: 1, chance: 0.3 }, desc: 'Cổ thú mang huyết mạch kỳ lân tuyết mờ nhạt.' },
  { id: 'w5_m_di_dung_nham_ky', name: 'Dung Nham Cổ Thú', title: 'Dị thú hỏa mạch', group: 'di_thu_co', realm: 4, stage: 2, element: 'Hỏa', ai: 'aggressive', habitat: 'reg_nv_dung_nham', drop: 'w5_dh_thanh_lien_tinh_hoa', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.07, turns: 2, chance: 0.5 }, res: { Hỏa: 35 }, desc: 'Sinh vật cổ đại ngủ say dưới hồ dung nham.' },
  { id: 'w5_m_di_bang_tram_thu', name: 'Vĩnh Đống Băng Thú', title: 'Dị thú cấm uyên', group: 'di_thu_co', realm: 5, stage: 3, element: 'Băng', ai: 'control', habitat: 'reg_bh_cam_bang', drop: 'w5_dh_han_bang_di_hoa', effect: { id: 'mp_seal', name: 'Phong ấn linh lực', value: 1, turns: 1, chance: 0.3 }, res: { Băng: 40 }, desc: 'Cổ thú có thể đóng băng cả linh lực đối thủ.' },
  { id: 'w5_m_di_co_xa_tu', name: 'Cơ Quan Cổ Xà', title: 'Dị thú lai khôi lỗi', group: 'di_thu_co', realm: 5, stage: 2, element: 'Kim', ai: 'tactical', habitat: 'reg_tk_co_dien', drop: 'w5_nl_hu_khong_thiet', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.2, turns: 2, chance: 0.4 }, desc: 'Xà cổ được Thiên Cơ Tông cải tạo bằng linh kim.' },
  { id: 'w5_m_di_tram_tien_thu', name: 'Trảm Tiên Huyền Thú', title: 'Dị thú cấm vực', group: 'di_thu_co', realm: 6, stage: 4, element: 'Kim', ai: 'aggressive', habitat: 'reg_tk_cam_vuc', drop: 'w5_kt_hon_don_nguyen_thach', effect: { id: 'heavy_wound', name: 'Trọng thương', value: 0.45, turns: 2, chance: 0.45 }, res: { Kim: 35 }, desc: 'Hung thú cổ đại nuốt kiếm khí để trưởng thành.' },
  { id: 'w5_m_di_thien_hai_long', name: 'Thiên Hải Cổ Long', title: 'Dị thú tiên vực', group: 'di_thu_co', realm: 7, stage: 5, element: 'Quang', ai: 'balanced', habitat: 'reg_th_cam_hai', drop: 'w5_nl_tien_van_ngoc', effect: { id: 'paralyze', name: 'Tê liệt', value: 0.35, turns: 2, chance: 0.4 }, res: { Quang: 30, Thủy: 30 }, desc: 'Long thú hộ vệ vùng biển quanh Bồng Lai Tiên Vực.' },

  // 8. Ma vật (6)
  { id: 'w5_m_mv_am_anh_ti', name: 'Ám Ảnh Ma Tý', title: 'Ma vật sơ giai', group: 'ma_vat', realm: 1, stage: 4, element: 'Ám', ai: 'cunning', habitat: 'reg_dl_u_minh', drop: 'w5_kt_huyen_am_thach', effect: { id: 'weak', name: 'Suy yếu', value: 0.18, turns: 2, chance: 0.4 }, desc: 'Bóng ma thấp thoáng giữa sương đêm đầm lầy.' },
  { id: 'w5_m_mv_co_thi_binh', name: 'Cổ Thi Ma Binh', title: 'Ma vật cổ trận', group: 'ma_vat', realm: 2, stage: 3, element: 'Ám', ai: 'aggressive', habitat: 'reg_dl_co_phai', drop: 'w5_tl_tan_bi_phu', effect: { id: 'poison', name: 'Trúng độc', value: 0.05, turns: 2, chance: 0.4 }, desc: 'Xác tu sĩ cổ bị ma khí ăn mòn sống dậy.' },
  { id: 'w5_m_mv_han_ma', name: 'Hàn Uyên Ma Sĩ', title: 'Ma vật băng vực', group: 'ma_vat', realm: 3, stage: 4, element: 'Ám', ai: 'mage', habitat: 'reg_bh_han_coc', drop: 'w5_li_han_tinh', effect: { id: 'mp_seal', name: 'Phong ấn linh lực', value: 1, turns: 1, chance: 0.25 }, desc: 'Ma tu sa ngã trong gió lạnh Hàn Phong Cốc.' },
  { id: 'w5_m_mv_viem_ma_binh', name: 'Viêm Ngục Ma Binh', title: 'Ma vật dung nham', group: 'ma_vat', realm: 4, stage: 3, element: 'Hỏa', ai: 'aggressive', habitat: 'reg_nv_dung_nham', drop: 'w5_kl_xich_kim_can', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.07, turns: 2, chance: 0.45 }, res: { Hỏa: 30 }, desc: 'Lính gác ma đạo đúc từ tro tàn dung nham.' },
  { id: 'w5_m_mv_huyet_chien_ma', name: 'Huyết Sát Ma Sĩ', title: 'Ma vật chiến trường', group: 'ma_vat', realm: 5, stage: 2, element: 'Ám', ai: 'aggressive', habitat: 'reg_tk_huyet_chien', drop: 'w5_yt_ma_huyet_tinh', effect: { id: 'heal_ban', name: 'Cấm hồi phục', value: 1, turns: 2, chance: 0.35 }, desc: 'Tinh binh ma tộc chưa tan oán khí sau ngàn năm.' },
  { id: 'w5_m_mv_cuu_u_hoa_ma', name: 'Cửu U Hỏa Ma', title: 'Ma vật cấm địa', group: 'ma_vat', realm: 6, stage: 3, element: 'Hỏa', ai: 'mage', habitat: 'reg_nv_cam_hoa', drop: 'w5_dh_kim_o_tan_diem', effect: { id: 'burn', name: 'Thiêu đốt', value: 0.08, turns: 3, chance: 0.5 }, res: { Hỏa: 40, Ám: 25 }, desc: 'Ma đầu cấp thấp sinh ra trong Cửu U Hỏa Vực.' },

  // 9. Hồn thể (6)
  { id: 'w5_m_hn_co_tu_hon', name: 'Cổ Tu Tàn Hồn', title: 'Hồn thể phế điện', group: 'hon_the', realm: 1, stage: 6, element: 'Ám', ai: 'mage', habitat: 'reg_dl_co_phai', drop: 'w5_tl_dong_gian_co', effect: { id: 'heart_demon', name: 'Tâm ma', value: 0.14, turns: 2, chance: 0.35 }, desc: 'Chấp niệm còn sót lại của tiền nhân cổ tông.' },
  { id: 'w5_m_hn_suong_hon', name: 'Sương Hồn Quỷ Ảnh', title: 'Hồn thể băng quật', group: 'hon_the', realm: 3, stage: 3, element: 'Băng', ai: 'control', habitat: 'reg_bh_han_coc', drop: 'w5_tl_bang_bia_manh', effect: { id: 'heart_demon', name: 'Tâm ma', value: 0.16, turns: 2, chance: 0.4 }, desc: 'Linh hồn lạnh buốt xâm nhập thức hải kẻ yếu.' },
  { id: 'w5_m_hn_tuyet_vu_linh', name: 'Tuyết Vũ Hồn Linh', title: 'Hồn thể cổ thành', group: 'hon_the', realm: 3, stage: 6, element: 'Quang', ai: 'mage', habitat: 'reg_bh_co_tich', drop: 'w5_kt_tinh_ha_ngoc', effect: { id: 'slow', name: 'Giảm tốc độ', value: 0.25, turns: 2, chance: 0.45 }, desc: 'Hồn linh thủ hộ tinh quang giữa thành cổ băng.' },
  { id: 'w5_m_hn_kiem_linh_tan', name: 'Vạn Kiếm Tàn Hồn', title: 'Hồn thể kiếm khâu', group: 'hon_the', realm: 4, stage: 3, element: 'Kim', ai: 'tactical', habitat: 'reg_tk_kiem_khau', drop: 'w5_tl_kiem_bi_tan_van', effect: { id: 'armor_break', name: 'Giảm phòng ngự', value: 0.18, turns: 2, chance: 0.4 }, desc: 'Kiếm ý ngưng tụ thành hình dáng kiếm sĩ.' },
  { id: 'w5_m_hn_chien_hon_tuong', name: 'Cổ Chiến Oán Hồn', title: 'Hồn thể tướng lĩnh', group: 'hon_the', realm: 5, stage: 3, element: 'Ám', ai: 'control', habitat: 'reg_tk_huyet_chien', drop: 'w5_dh_u_minh_quy_hoa', effect: { id: 'heart_demon', name: 'Tâm ma', value: 0.2, turns: 2, chance: 0.45 }, desc: 'Anh linh tử trận biến thành oán hồn bất diệt.' },
  { id: 'w5_m_hn_tien_linh_anh', name: 'Tiên Linh Hư Ảnh', title: 'Hồn thể tiên các', group: 'hon_the', realm: 7, stage: 4, element: 'Quang', ai: 'mage', habitat: 'reg_th_cam_hai', drop: 'w5_tl_tien_kinh_tan_quyen', effect: { id: 'mp_seal', name: 'Phong ấn linh lực', value: 1, turns: 1, chance: 0.3 }, res: { Quang: 40 }, desc: 'Hư ảnh ghi chép đạo pháp trong Tiên Kinh Tàn Các.' },

  // 10. Thủ hộ giả di tích (6)
  { id: 'w5_m_th_thach_ve', name: 'Huyền Thạch Thủ Vệ', title: 'Khôi lỗi khoáng động', group: 'thu_ho_di_tich', realm: 1, stage: 6, element: 'Thổ', ai: 'guardian', habitat: 'reg_dl_thach_coc', drop: 'w5_kt_huyen_am_thach', res: { Thổ: 25 }, desc: 'Tượng đá trấn giữ cửa mỏ linh khoáng.' },
  { id: 'w5_m_th_moc_nhan_ve', name: 'Cổ Mộc Cơ Quan Nhân', title: 'Khôi lỗi phế điện', group: 'thu_ho_di_tich', realm: 2, stage: 2, element: 'Mộc', ai: 'defensive', habitat: 'reg_dl_co_phai', drop: 'w5_lm_duong_lieu_chi', res: { Mộc: 25 }, desc: 'Khôi lỗi gỗ vận hành bằng trận văn sơ cấp.' },
  { id: 'w5_m_th_bang_khoi_loi', name: 'Băng Tinh Khôi Lỗi', title: 'Khôi lỗi cổ thành', group: 'thu_ho_di_tich', realm: 3, stage: 5, element: 'Băng', ai: 'guardian', habitat: 'reg_bh_co_tich', drop: 'w5_kl_bang_ngan_tinh', res: { Băng: 30 }, desc: 'Chiến giáp băng tự động kích hoạt khi có khách lạ.' },
  { id: 'w5_m_th_hoa_giap_ve', name: 'Xích Giáp Hỏa Vệ', title: 'Khôi lỗi địa cung', group: 'thu_ho_di_tich', realm: 4, stage: 2, element: 'Hỏa', ai: 'defensive', habitat: 'reg_nv_dung_nham', drop: 'w5_tl_hoa_van_thach', res: { Hỏa: 30 }, desc: 'Thủ vệ Viêm Đế điện không biết đau đớn.' },
  { id: 'w5_m_th_kiem_khoi_loi', name: 'Thiết Kiếm Khôi Lỗi', title: 'Khôi lỗi kiếm mộ', group: 'thu_ho_di_tich', realm: 4, stage: 4, element: 'Kim', ai: 'tactical', habitat: 'reg_tk_kiem_khau', drop: 'w5_kt_kiem_tinh_thach', res: { Kim: 30 }, desc: 'Khôi lỗi mô phỏng kiếm chiêu cổ kiếm tiên.' },
  { id: 'w5_m_th_thien_co_ve', name: 'Thiên Cơ Chiến Vệ', title: 'Khôi lỗi tối cao', group: 'thu_ho_di_tich', realm: 5, stage: 4, element: 'Quang', ai: 'guardian', habitat: 'reg_tk_co_dien', drop: 'w5_kl_tinh_than_kim', res: { Kim: 25, Quang: 25 }, desc: 'Kiệt tác trận pháp của Thiên Cơ Tông thượng cổ.' },
];

const RAW_WORLD_MONSTERS_5D: EnemyDef[] = MONSTER_SPECS.map((m) => {
  const s = SCALE_BY_REALM[Math.min(SCALE_BY_REALM.length - 1, Math.max(0, m.realm))];
  const stageMult = 1 + (m.stage - 1) * 0.08;
  const tax = getEntityTaxonomy(m.id);
  return {
    id: m.id,
    name: m.name,
    title: m.title,
    realmIndex: m.realm,
    stage: m.stage,
    element: m.element,
    elements: [m.element],
    baseHp: Math.round(s.hp * stageMult),
    baseMp: Math.round(s.mp * stageMult),
    baseAtk: Math.round(s.atk * stageMult),
    baseDef: Math.round(s.def * stageMult),
    baseSpd: Math.round(s.spd * (1 + (m.stage - 1) * 0.03)),
    aiStyle: m.ai,
    skills: buildSkillsForMonster(m),
    loot: [{ itemId: m.drop, chance: 0.65, minQty: 1, maxQty: 2 }],
    spiritStoneMin: Math.round(s.stones[0] * stageMult),
    spiritStoneMax: Math.round(s.stones[1] * stageMult),
    expReward: Math.round(s.exp * stageMult),
    description: m.desc,
    elementResMap: m.res,
    immunities: m.immunities,
    monsterGroup: m.group,
    level: m.realm * 10 + m.stage,
    habitatIds: [m.habitat],
    spawnWeight: 20,
    race: tax?.race,
    species: tax?.species,
    entityGender: tax?.gender,
  };
});

const RAW_MONSTER_MAP = Object.fromEntries(RAW_WORLD_MONSTERS_5D.map((m) => [m.id, m]));
const cloneMonsterTemplate = (
  templateId: string,
  overrides: Partial<EnemyDef> & { id: string; name: string }
): EnemyDef => {
  const tax = getEntityTaxonomy(overrides.id);
  return {
    ...RAW_MONSTER_MAP[templateId],
    ...overrides,
    race: tax?.race ?? overrides.race,
    species: tax?.species ?? overrides.species,
    entityGender: tax?.gender ?? overrides.entityGender,
  };
};

// Extra aliases for regional monsters referenced in worldMapData
const EXTRA_MONSTER_ALIASES: EnemyDef[] = [
  cloneMonsterTemplate('w5_m_dt_hoang_phong', { id: 'w5_m_di_huyen_bang_linh', name: 'Huyền Băng Tinh Linh', monsterGroup: 'di_thu_co', habitatIds: ['reg_bh_co_tich'] }),
  cloneMonsterTemplate('w5_m_hn_suong_hon', { id: 'w5_m_mv_vinh_dong_ma', name: 'Vĩnh Đống Băng Ma', monsterGroup: 'ma_vat', realmIndex: 5, habitatIds: ['reg_bh_cam_bang'] }),
  cloneMonsterTemplate('w5_m_hn_tien_linh_anh', { id: 'w5_m_hn_co_de_tan_hon', name: 'Băng Đế Tàn Hồn', monsterGroup: 'hon_the', realmIndex: 5, habitatIds: ['reg_bh_cam_bang'] }),
  cloneMonsterTemplate('w5_m_mv_viem_ma_binh', { id: 'w5_m_mv_chuong_khi_ma', name: 'Chướng Khí Độc Ma', monsterGroup: 'ma_vat', realmIndex: 4, habitatIds: ['reg_nv_doc_chuong'] }),
  cloneMonsterTemplate('w5_m_di_co_xa_tu', { id: 'w5_m_di_thien_hoa_ky', name: 'Thiên Hỏa Cổ Thú', monsterGroup: 'di_thu_co', realmIndex: 6, habitatIds: ['reg_nv_cam_hoa'] }),
  cloneMonsterTemplate('w5_m_hn_kiem_linh_tan', { id: 'w5_m_hn_ma_hoang_hon', name: 'Ma Hoàng Tàn Hồn', monsterGroup: 'hon_the', realmIndex: 6, habitatIds: ['reg_nv_cam_hoa'] }),
  cloneMonsterTemplate('w5_m_th_hoa_giap_ve', { id: 'w5_m_th_kim_loi_su', name: 'Cổ Kim Lôi Sư', monsterGroup: 'thu_ho_di_tich', realmIndex: 5, habitatIds: ['reg_tk_co_dien'] }),
  cloneMonsterTemplate('w5_m_mv_cuu_u_hoa_ma', { id: 'w5_m_mv_huyet_de_ma', name: 'Huyết Đế Tàn Ma', monsterGroup: 'ma_vat', realmIndex: 6, habitatIds: ['reg_tk_cam_vuc'] }),
  cloneMonsterTemplate('w5_m_hn_chien_hon_tuong', { id: 'w5_m_hn_kiem_de_y', name: 'Kiếm Đế Tàn Ý', monsterGroup: 'hon_the', realmIndex: 6, habitatIds: ['reg_tk_cam_vuc'] }),
  cloneMonsterTemplate('w5_m_dt_xich_hat', { id: 'w5_m_dt_hai_doc_thuy', name: 'Thủy Mẫu Độc Sứa', monsterGroup: 'doc_trung', realmIndex: 4, habitatIds: ['reg_th_quan_dao'] }),
  cloneMonsterTemplate('w5_m_tt_tham_hai_ma_ngu', { id: 'w5_m_tt_loi_man_ngu', name: 'Lôi Mãn Hải Ngư', monsterGroup: 'thuy_toc', realmIndex: 5, habitatIds: ['reg_th_bao_phong'] }),
  cloneMonsterTemplate('w5_m_ht_kim_cuong_te', { id: 'w5_m_ht_cuong_phong_lang', name: 'Cuồng Phong Hải Lang', monsterGroup: 'hung_thu', realmIndex: 5, habitatIds: ['reg_th_bao_phong'] }),
  cloneMonsterTemplate('w5_m_di_tram_tien_thu', { id: 'w5_m_di_co_hai_con', name: 'Cổ Hải Côn Bằng', monsterGroup: 'di_thu_co', realmIndex: 6, habitatIds: ['reg_th_vuc_sau'] }),
  cloneMonsterTemplate('w5_m_mv_huyet_chien_ma', { id: 'w5_m_mv_vuc_sau_thuy_ma', name: 'Uyên Hải Thủy Ma', monsterGroup: 'ma_vat', realmIndex: 6, habitatIds: ['reg_th_vuc_sau'] }),
  cloneMonsterTemplate('w5_m_tv_hai_tao_quai', { id: 'w5_m_tv_tien_lien_ve', name: 'Tiên Liên Hộ Vệ', monsterGroup: 'yeu_thuc_vat', realmIndex: 7, habitatIds: ['reg_th_cam_hai'] }),
];

export const WORLD_MONSTERS_5D: EnemyDef[] = sortByTaxonomy(
  RAW_WORLD_MONSTERS_5D,
  (m) => ENTITY_TAXONOMY[m.id],
  (a, b) => a.realmIndex - b.realmIndex || a.id.localeCompare(b.id)
);

// 20 DISTINCT BOSSES (multi-phase ready, firstKillRewards vs repeatRewards, respawnCooldownDays)
interface BossSpec {
  id: string;
  name: string;
  title: string;
  category: BossCategory;
  realm: number;
  stage: number;
  element: ElementType;
  elements?: ElementType[];
  ai: EnemyAiStyle;
  locationId: string;
  origin: string;
  mechanic: string;
  firstItem: string;
  repeatItem: string;
  btDrop?: string;
  dcDrop?: string;
  cooldownDays: number;
}

const BOSS_SPECS: BossSpec[] = [
  { id: 'w5_b_thanh_ho_vuong', name: 'Thanh Hồ Vương', title: 'Yêu thú thống lĩnh', category: 'yeu_thu_thong_linh', realm: 0, stage: 8, element: 'Mộc', ai: 'cunning', locationId: 'loc_dl_bach_thao_vien', origin: 'Thủ lĩnh đàn Thanh Văn Hồ chiếm cứ Bách Thảo Pha.', mechanic: 'Gọi phân thân và tăng tốc ở giai đoạn 2.', firstItem: 'w5_lt_huyen_duong_chi', repeatItem: 'w5_lt_thanh_van_thao', btDrop: 'bt_tuc_mach_thao', dcDrop: 'bt_dc_thanh_ho_linh_hoa', cooldownDays: 20 },
  { id: 'w5_b_van_linh_thu_linh', name: 'Tùng Phong Cổ Viên', title: 'Boss khu vực Thanh Vân', category: 'boss_khu_vuc', realm: 1, stage: 7, element: 'Thổ', ai: 'guardian', locationId: 'loc_dl_diep_tieu_dong', origin: 'Cổ viên hấp thụ linh tuyền suốt ba trăm năm.', mechanic: 'Tạo hộ thuẫn dày khi máu dưới 35%.', firstItem: 'w5_kt_tu_van_ngoc', repeatItem: 'w5_lm_thiet_moc_tam', btDrop: 'bt_ngu_hanh_lo', dcDrop: 'bt_dc_dia_mach_linh_tuy', cooldownDays: 25 },
  { id: 'w5_b_u_minh_lang_de', name: 'U Minh Lang Đế', title: 'Yêu thú thống lĩnh U Minh', category: 'yeu_thu_thong_linh', realm: 1, stage: 9, element: 'Ám', ai: 'aggressive', locationId: 'loc_dl_huyet_lang_coc', origin: 'Lang vương thống trị toàn bộ vùng phía tây rừng U Minh.', mechanic: 'Cuồng bạo tăng sát thương & gây trọng thương.', firstItem: 'w5_lt_huyen_duong_chi', repeatItem: 'w5_yt_bi_lang_xa', btDrop: 'bt_yeu_tinh_so_giai', dcDrop: 'bt_dc_u_minh_huyet_tinh', cooldownDays: 28 },
  { id: 'w5_b_thach_mach_cu_nhan', name: 'Thạch Mạch Cự Nhân', title: 'Boss khu vực Thạch Cốc', category: 'boss_khu_vuc', realm: 2, stage: 3, element: 'Thổ', ai: 'defensive', locationId: 'loc_dl_huyen_thach_son', origin: 'Cự linh đá ngưng tụ từ long mạch Huyền Thạch.', mechanic: 'Giảm sát thương vật lý và phá giáp.', firstItem: 'w5_kl_o_thiet_tinh', repeatItem: 'w5_kt_huyen_am_thach', btDrop: 'bt_kim_tam_tinh', cooldownDays: 30 },
  { id: 'w5_b_co_tong_thu_ho', name: 'Cổ Tông Thủ Hộ Giả', title: 'Thủ hộ di tích Cổ Phái', category: 'thu_ho_di_tich', realm: 2, stage: 5, element: 'Quang', ai: 'guardian', locationId: 'loc_dl_co_tong_dai', origin: 'Đại khôi lỗi trấn điện ngàn năm không nghỉ.', mechanic: 'Chuyển giai đoạn kích hoạt hộ thuẫn và lôi quang.', firstItem: 'w5_tl_tan_bi_phu', repeatItem: 'w5_tl_dong_gian_co', cooldownDays: 35 },
  { id: 'w5_b_huyen_am_chan_nhan', name: 'Huyền Âm Tàn Hồn', title: 'Thủ hộ bí cảnh sơ cấp', category: 'thu_ho_bi_canh', realm: 2, stage: 8, element: 'Ám', ai: 'control', locationId: 'loc_dl_co_tran_truong', origin: 'Chấp niệm của chân nhân Huyền Âm còn vương cổ trận.', mechanic: 'Phong ấn linh lực và gieo tâm ma.', firstItem: 'w5_tl_bang_bia_manh', repeatItem: 'w5_kt_huyen_am_thach', btDrop: 'bt_lan_giap_hon', cooldownDays: 35 },
  { id: 'w5_b_bang_ho_giao_chu', name: 'Thiên Băng Giao Chủ', title: 'Yêu thú thống lĩnh Bắc Huyền', category: 'yeu_thu_thong_linh', realm: 3, stage: 3, element: 'Băng', elements: ['Băng', 'Thủy'], ai: 'tactical', locationId: 'loc_bh_han_lien_dao', origin: 'Lão giao thống trị đáy Thiên Băng Hồ.', mechanic: 'Đóng băng diện rộng và tăng kháng hàn.', firstItem: 'w5_lt_bang_tam_lien', repeatItem: 'w5_ly_huyen_bang_tuy', btDrop: 'bt_thien_hon_thao', cooldownDays: 40 },
  { id: 'w5_b_tuyet_son_hung_vuong', name: 'Bắc Minh Hùng Vương', title: 'Boss khu vực Tuyết Sơn', category: 'boss_khu_vuc', realm: 3, stage: 5, element: 'Băng', ai: 'aggressive', locationId: 'loc_bh_bac_minh_phong', origin: 'Cự hùng thống trị đỉnh Bắc Minh suốt ngàn năm.', mechanic: 'Choáng và hộ thuẫn băng dày.', firstItem: 'w5_lt_tuyet_phach_sam', repeatItem: 'w5_yt_bang_giap_phien', cooldownDays: 40 },
  { id: 'w5_b_han_coc_ma_co', name: 'Hàn Cốc Ma Cô', title: 'Ma đầu Hàn Phong', category: 'ma_dau', realm: 3, stage: 7, element: 'Ám', elements: ['Ám', 'Băng'], ai: 'control', locationId: 'loc_bh_suong_hon_dong', origin: 'Nữ tu bị phản phệ hóa thành ma đầu hút linh hồn.', mechanic: 'Cấm hồi phục & tâm ma liên hoàn.', firstItem: 'w5_dh_han_bang_di_hoa', repeatItem: 'w5_tl_bang_bia_manh', btDrop: 'bt_thien_hon_thao', cooldownDays: 45 },
  { id: 'w5_b_bac_huyen_dien_chu', name: 'Bắc Huyền Điện Chủ', title: 'Thủ hộ di tích Tuyết Vực', category: 'thu_ho_di_tich', realm: 4, stage: 2, element: 'Quang', elements: ['Quang', 'Băng'], ai: 'mage', locationId: 'loc_bh_bang_thanh_khuc', origin: 'Phân thần của Điện Chủ Bắc Huyền cổ thành.', mechanic: 'Triệu hồi hồn ảnh và bộc phát quang băng.', firstItem: 'w5_kt_tinh_ha_ngoc', repeatItem: 'w5_tl_bang_bia_manh', btDrop: 'bt_hoa_anh_ngoc', cooldownDays: 45 },
  { id: 'w5_b_vinh_dong_co_than', name: 'Vĩnh Đống Cổ Thần', title: 'Cổ thú cấm uyên', category: 'co_thu', realm: 4, stage: 8, element: 'Băng', elements: ['Băng', 'Ám'], ai: 'guardian', locationId: 'loc_bh_vinh_dong_uyen', origin: 'Thần thú bị phong ấn nơi cực hàn Bắc Huyền.', mechanic: 'Kháng băng cao, triệu hồi hộ vệ ảnh.', firstItem: 'w5_nl_thai_at_ngoc_lo', repeatItem: 'w5_dh_han_bang_di_hoa', btDrop: 'bt_hon_don_hon_an', cooldownDays: 55 },
  { id: 'w5_b_xich_sa_hat_hau', name: 'Xích Sa Hạt Hậu', title: 'Boss khu vực Sa Mạc', category: 'boss_khu_vuc', realm: 3, stage: 2, element: 'Hỏa', elements: ['Hỏa', 'Thổ'], ai: 'control', locationId: 'loc_nv_xich_hat_vuc', origin: 'Nữ hoàng độc hạt thống trị hố cát đỏ.', mechanic: 'Cộng dồn kịch độc & thiêu đốt.', firstItem: 'w5_dh_dia_mach_tinh_hoa', repeatItem: 'w5_yt_doc_nang_trung', btDrop: 'bt_ngung_dan_chi', cooldownDays: 38 },
  { id: 'w5_b_hoa_son_yeu_vuong', name: 'Phần Thiên Viêm Vương', title: 'Yêu thú thống lĩnh Hỏa Sơn', category: 'yeu_thu_thong_linh', realm: 4, stage: 2, element: 'Hỏa', ai: 'aggressive', locationId: 'loc_nv_phan_thien_dinh', origin: 'Yêu vương sinh trưởng giữa miệng núi lửa Phần Thiên.', mechanic: 'Thiêu đốt cường độ cao & tăng công cuồng bạo.', firstItem: 'w5_yt_hoa_ky_lan_giac', repeatItem: 'w5_kt_xich_nang_thach', btDrop: 'bt_dan_hoa_tinh', cooldownDays: 42 },
  { id: 'w5_b_xich_viem_co_long', name: 'Xích Viêm Cổ Long', title: 'Cổ thú dung nham', category: 'co_thu', realm: 4, stage: 6, element: 'Hỏa', elements: ['Hỏa', 'Lôi'], ai: 'mage', locationId: 'loc_nv_viem_de_dien', origin: 'Giao long cổ đại lột xác trong biển lửa.', mechanic: 'Chuyển giai đoạn tung mưa lửa lôi.', firstItem: 'w5_dh_thanh_lien_tinh_hoa', repeatItem: 'w5_lq_dia_hoa_dao', btDrop: 'bt_phuong_hoa_tuy', cooldownDays: 50 },
  { id: 'w5_b_van_doc_giao_chu', name: 'Vạn Độc Giáo Chủ', title: 'Ma đầu Chướng Lĩnh', category: 'ma_dau', realm: 4, stage: 5, element: 'Ám', elements: ['Ám', 'Mộc'], ai: 'tactical', locationId: 'loc_nv_quy_hoa_linh', origin: 'Tà tu sáng lập Vạn Độc Giáo khét tiếng Nam Viêm.', mechanic: 'Cấm hồi phục & hút máu liên tục.', firstItem: 'w5_dh_u_minh_quy_hoa', repeatItem: 'w5_lt_xich_huyet_dang', cooldownDays: 48 },
  { id: 'w5_b_viem_de_phan_than', name: 'Viêm Đế Hỏa Ảnh', title: 'Thủ hộ di tích Viêm Đế', category: 'thu_ho_di_tich', realm: 5, stage: 2, element: 'Hỏa', elements: ['Hỏa', 'Quang'], ai: 'mage', locationId: 'loc_nv_viem_de_dien', origin: 'Hỏa ảnh còn sót lại của Viêm Đế cổ đại.', mechanic: 'Bùng nổ dị hỏa hai giai đoạn.', firstItem: 'w5_dh_kim_o_tan_diem', repeatItem: 'w5_tl_hoa_van_thach', cooldownDays: 55 },
  { id: 'w5_b_cuu_u_ma_ton', name: 'Cửu U Ma Tôn', title: 'Ma đầu cấm địa Nam Viêm', category: 'ma_dau', realm: 5, stage: 8, element: 'Ám', elements: ['Hỏa', 'Ám'], ai: 'aggressive', locationId: 'loc_nv_cuu_u_hoa_vuc', origin: 'Cự ma thống trị Cửu U Hỏa Vực suốt vạn năm.', mechanic: 'Cuồng bạo 3 giai đoạn & triệu hồi ma ảnh.', firstItem: 'w5_nl_luan_hoi_hoa', repeatItem: 'w5_yt_ma_huyet_tinh', cooldownDays: 60 },
  { id: 'w5_b_van_kiem_kiem_hon', name: 'Vạn Kiếm Kiếm Hồn', title: 'Thủ hộ bí cảnh Kiếm Khâu', category: 'thu_ho_bi_canh', realm: 5, stage: 3, element: 'Kim', elements: ['Kim', 'Phong'], ai: 'tactical', locationId: 'loc_tk_van_kiem_khau', origin: 'Hội tụ kiếm ý của vạn danh kiếm thượng cổ.', mechanic: 'Phá giáp liên kích & phản kích sắc bén.', firstItem: 'w5_kl_tinh_than_kim', repeatItem: 'w5_tl_kiem_bi_tan_van', btDrop: 'bt_than_vuc_tinh', cooldownDays: 50 },
  { id: 'w5_b_thiet_linh_de_cuong', name: 'Huyền Thiết Cự Tôn', title: 'Boss khu vực Thiết Lĩnh', category: 'boss_khu_vuc', realm: 4, stage: 7, element: 'Kim', elements: ['Kim', 'Thổ'], ai: 'defensive', locationId: 'loc_tk_huyen_thiet_dinh', origin: 'Yêu vương da sắt chiếm cứ mạch huyền thiết.', mechanic: 'Tăng giáp & phản kích vật lý mạnh.', firstItem: 'w5_lq_kim_cuong_hach', repeatItem: 'w5_kl_xich_kim_can', cooldownDays: 45 },
  { id: 'w5_b_huyet_sat_ma_tuong', name: 'Huyết Sát Ma Tướng', title: 'Boss sự kiện cổ chiến trường', category: 'boss_su_kien', realm: 5, stage: 5, element: 'Ám', elements: ['Ám', 'Lôi'], ai: 'aggressive', locationId: 'loc_tk_huyet_chien_binh', origin: 'Ma tướng bất tử giữa Cổ Huyết Bình Nguyên.', mechanic: 'Gọi ma binh & giảm hồi máu đối thủ.', firstItem: 'w5_kl_huyen_loi_kim', repeatItem: 'w5_yt_ma_huyet_tinh', btDrop: 'bt_ma_tuong_hon', cooldownDays: 55 },
  { id: 'w5_b_thien_co_lao_to', name: 'Thiên Cơ Khôi Đế', title: 'Thủ hộ di tích Thiên Cơ', category: 'thu_ho_di_tich', realm: 5, stage: 7, element: 'Quang', elements: ['Kim', 'Quang'], ai: 'guardian', locationId: 'loc_tk_thien_co_tong', origin: 'Lõi trận pháp trung tâm của Thiên Cơ Phế Thành.', mechanic: 'Hộ thuẫn luân hồi và laser quang kim.', firstItem: 'w5_nl_hu_khong_thiet', repeatItem: 'w5_kl_tinh_than_kim', btDrop: 'bt_hu_khong_thiet_tinh', cooldownDays: 55 },
  { id: 'w5_b_tram_tien_kiem_chu', name: 'Trảm Tiên Kiếm Chủ', title: 'Boss thế giới Tây Kim', category: 'boss_the_gioi', realm: 6, stage: 8, element: 'Kim', elements: ['Kim', 'Lôi'], ai: 'tactical', locationId: 'loc_tk_tram_tien_vuc', origin: 'Tàn niệm vô thượng kiếm chủ trấn giữ khe nứt tiên giới.', mechanic: 'Ba giai đoạn trảm tiên liên hoàn.', firstItem: 'w5_kt_hon_don_nguyen_thach', repeatItem: 'w5_kl_tien_thiet_mau', btDrop: 'bt_dai_thua_dao_qua', cooldownDays: 70 },
  { id: 'w5_b_quan_dao_hai_vuong', name: 'Vạn Tinh Hải Vương', title: 'Boss khu vực Quần Đảo', category: 'boss_khu_vuc', realm: 5, stage: 2, element: 'Thủy', elements: ['Thủy', 'Phong'], ai: 'balanced', locationId: 'loc_th_thanh_lan_dao', origin: 'Hải yêu xưng vương khắp Vạn Tinh Quần Đảo.', mechanic: 'Làm chậm và tấn công thủy triều.', firstItem: 'w5_tl_hai_do_co', repeatItem: 'w5_yt_giao_long_can', btDrop: 'bt_thai_hu_linh_diep', cooldownDays: 50 },
  { id: 'w5_b_san_ho_long_nu', name: 'Lưu Ly Long Nữ', title: 'Thủ hộ bí cảnh San Hô', category: 'thu_ho_bi_canh', realm: 5, stage: 6, element: 'Thủy', elements: ['Thủy', 'Mộc'], ai: 'survival', locationId: 'loc_th_luu_ly_cung', origin: 'Long nữ canh giữ cung điện san hô cổ.', mechanic: 'Hồi phục theo lượt & trói buộc.', firstItem: 'w5_nl_long_hon_thach', repeatItem: 'w5_ly_bich_hai_tuy', btDrop: 'bt_linh_van_tam', cooldownDays: 55 },
  { id: 'w5_b_loi_bao_thuy_long', name: 'Lôi Bạo Thủy Long', title: 'Cổ thú biển bão', category: 'co_thu', realm: 6, stage: 4, element: 'Lôi', elements: ['Lôi', 'Thủy'], ai: 'mage', locationId: 'loc_th_loi_bao_vuc', origin: 'Cự long hấp thu thiên lôi giữa mắt bão.', mechanic: 'Tê liệt liên tục & bão sấm diện rộng.', firstItem: 'w5_lq_loi_van_qua', repeatItem: 'w5_li_loi_tinh', btDrop: 'bt_co_long_tinh_huyet', cooldownDays: 60 },
  { id: 'w5_b_tham_hai_co_long', name: 'Thâm Hải Cổ Long', title: 'Cổ thú Cửu U Hải Uyên', category: 'co_thu', realm: 7, stage: 2, element: 'Ám', elements: ['Thủy', 'Ám'], ai: 'guardian', locationId: 'loc_th_cuu_u_uyen', origin: 'Cổ long bất tử ẩn mình dưới đáy đại dương tối.', mechanic: 'Phá giáp, cấm hồi phục & hộ thuẫn trọng thủy.', firstItem: 'w5_yt_co_long_lan', repeatItem: 'w5_ly_nhat_nguyen_trong_thuy', btDrop: 'bt_cuu_u_huyen_thuy', cooldownDays: 65 },
  { id: 'w5_b_thuong_hai_de_ton', name: 'Thương Hải Đế Tôn', title: 'Boss thế giới Thương Hải', category: 'boss_the_gioi', realm: 7, stage: 7, element: 'Quang', elements: ['Thủy', 'Quang'], ai: 'tactical', locationId: 'loc_th_bong_lai_dao', origin: 'Cựu chủ nhân Bồng Lai Tiên Vực trấn giữ tiên môn.', mechanic: 'Triệu hồi tiên ảnh & phòng ngự đa tầng.', firstItem: 'w5_nl_tien_van_ngoc', repeatItem: 'w5_ly_cam_lo_tien_thuy', btDrop: 'bt_tien_nguyen_chau', cooldownDays: 75 },
  { id: 'w5_b_thien_dao_hoa_than', name: 'Thiên Đạo Lôi Hóa', title: 'Boss thế giới tối thượng', category: 'boss_the_gioi', realm: 8, stage: 6, element: 'Lôi', elements: ['Lôi', 'Quang'], ai: 'control', locationId: 'loc_th_bong_lai_dao', origin: 'Ý chí thiên đạo giáng lâm thử thách kẻ sắp phi thăng.', mechanic: 'Ba giai đoạn thiên kiếp kết hợp toàn bộ hiệu ứng.', firstItem: 'w5_nl_van_dao_thach', repeatItem: 'w5_lq_cuu_chuyen_dao', btDrop: 'bt_dao_to_ban_nguyen', cooldownDays: 90 },
];

const RAW_WORLD_BOSSES_5D: EnemyDef[] = BOSS_SPECS.map((b) => {
  const s = SCALE_BY_REALM[Math.min(SCALE_BY_REALM.length - 1, Math.max(0, b.realm))];
  const mult = 2.15 + (b.stage - 1) * 0.08;
  const tax = getEntityTaxonomy(b.id);
  return {
    id: b.id,
    name: b.name,
    title: b.title,
    realmIndex: b.realm,
    stage: b.stage,
    element: b.element,
    elements: b.elements ?? [b.element],
    baseHp: Math.round(s.hp * mult),
    baseMp: Math.round(s.mp * 1.8),
    baseAtk: Math.round(s.atk * (1.28 + b.stage * 0.04)),
    baseDef: Math.round(s.def * (1.25 + b.stage * 0.03)),
    baseSpd: Math.round(s.spd * 1.12),
    aiStyle: b.ai,
    isBoss: true,
    bossCategory: b.category,
    originStory: b.origin,
    specialMechanic: b.mechanic,
    unlockMinRealm: Math.max(0, b.realm - 1),
    unlockLocationId: b.locationId,
    phaseThresholds: [60, 30],
    respawnCooldownDays: b.cooldownDays,
    elementResMap: { [b.element]: 25 },
    race: tax?.race,
    species: tax?.species,
    entityGender: tax?.gender,
    skills: [
      {
        id: `${b.id}_s1`,
        name: `${b.element} Trảm`,
        type: 'attack',
        mpCost: 0,
        powerMult: 1.05,
        element: 'Vô',
        isPhysical: true,
        description: 'Đòn tấn công uy lực cơ bản.',
      },
      {
        id: `${b.id}_s2`,
        name: `${b.name.split(' ')[0]} Tuyệt Kỹ`,
        type: 'elemental',
        mpCost: Math.max(20, 16 + b.realm * 10),
        powerMult: 1.55,
        element: b.element,
        cooldown: 2,
        description: b.mechanic,
        effect: {
          id: b.element === 'Băng' ? 'freeze' : b.element === 'Hỏa' ? 'burn' : b.element === 'Lôi' ? 'paralyze' : b.element === 'Ám' ? 'heal_ban' : 'armor_break',
          name: b.element === 'Băng' ? 'Đóng băng' : b.element === 'Hỏa' ? 'Thiêu đốt' : b.element === 'Lôi' ? 'Tê liệt' : b.element === 'Ám' ? 'Cấm hồi phục' : 'Giảm phòng ngự',
          turns: 2,
          value: b.element === 'Hỏa' ? 0.07 : b.element === 'Lôi' ? 0.35 : 0.2,
          chance: 0.45,
          isBuff: false,
          target: 'enemy',
        },
      },
      {
        id: `${b.id}_s3`,
        name: 'Hộ Thể Bá Giáp',
        type: 'defense',
        mpCost: Math.max(18, 15 + b.realm * 8),
        powerMult: 0,
        cooldown: 3,
        description: 'Tạo hộ thuẫn chống đỡ sát thương.',
      },
    ],
    loot: [
      { itemId: b.repeatItem, chance: 0.75, minQty: 1, maxQty: 2 },
      ...(b.btDrop ? [{ itemId: b.btDrop, chance: 0.65, minQty: 1, maxQty: 1 }] : []),
    ],
    spiritStoneMin: Math.round(s.stones[0] * 1.4),
    spiritStoneMax: Math.round(s.stones[1] * 1.5),
    expReward: Math.round(s.exp * 2.2),
    description: b.origin,
    habitatIds: [b.locationId],
    firstKillRewards: {
      spiritStones: Math.round(s.stones[1] * 3.5),
      exp: Math.round(s.exp * 4.2),
      reputation: 35 + b.realm * 25,
      items: [
        ...(b.dcDrop ? [{ itemId: b.dcDrop, qty: 1 }] : []),
        { itemId: b.firstItem, qty: 2 },
        ...(b.btDrop ? [{ itemId: b.btDrop, qty: 1 }] : []),
      ],
    },
    repeatRewards: {
      spiritStones: Math.round(s.stones[0] * 1.2),
      exp: Math.round(s.exp * 1.3),
      reputation: 8 + b.realm * 4,
      items: [
        ...(b.dcDrop ? [{ itemId: b.dcDrop, qty: 1 }] : []),
        { itemId: b.repeatItem, qty: 1 },
        ...(b.btDrop ? [{ itemId: b.btDrop, qty: 1 }] : []),
      ],
    },
  };
});

export const WORLD_BOSSES_5D: EnemyDef[] = sortByTaxonomy(
  RAW_WORLD_BOSSES_5D,
  (b) => ENTITY_TAXONOMY[b.id],
  (a, b) => a.realmIndex - b.realmIndex || a.id.localeCompare(b.id)
);

export const ALL_WORLD_ENEMIES_5D: EnemyDef[] = sortByTaxonomy(
  [...WORLD_MONSTERS_5D, ...EXTRA_MONSTER_ALIASES, ...WORLD_BOSSES_5D],
  (e) => ENTITY_TAXONOMY[e.id],
  (a, b) => a.realmIndex - b.realmIndex || a.id.localeCompare(b.id)
);
