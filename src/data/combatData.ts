import type { BossPhaseDef, ElementType, SkillDef, StatusEffect, StatusEffectId } from '../types/game';

export const ALL_COMBAT_ELEMENTS: ElementType[] = [
  'Kim',
  'Mộc',
  'Thủy',
  'Hỏa',
  'Thổ',
  'Lôi',
  'Phong',
  'Băng',
  'Quang',
  'Ám',
  'Vô',
];

export const ELEMENT_LABELS: Record<ElementType, string> = {
  Kim: 'Kim',
  Mộc: 'Mộc',
  Thủy: 'Thủy',
  Hỏa: 'Hỏa',
  Thổ: 'Thổ',
  Lôi: 'Lôi',
  Phong: 'Phong',
  Băng: 'Băng',
  Quang: 'Quang',
  Ám: 'Ám',
  Vô: 'Vô',
};

export const ELEMENT_COUNTER_MULT = 1.25;
export const ELEMENT_RESIST_MULT = 0.8;
export const ELEMENT_GENERATE_MULT = 1.08;
export const ELEMENT_MAX_RES_PCT = 65;
export const ELEMENT_MIN_MULT = 0.45;
export const ELEMENT_MAX_MULT = 1.75;

/**
 * Centralized Elemental Counter & Generation Matrix (Ngũ Hành + Advanced 10 Elements).
 * counters: attacker deals +25% (khắc chế).
 * generates: attacker resonates slightly (+8% tương sinh).
 * counteredBy (derived): attacker deals -20% (bị khắc).
 */
export const ELEMENT_RULES: Record<
  Exclude<ElementType, 'Vô'>,
  { counters: ElementType[]; generates: ElementType[] }
> = {
  Kim: { counters: ['Mộc', 'Phong'], generates: ['Thủy'] },
  Mộc: { counters: ['Thổ'], generates: ['Hỏa'] },
  Thủy: { counters: ['Hỏa'], generates: ['Mộc', 'Băng'] },
  Hỏa: { counters: ['Kim', 'Băng'], generates: ['Thổ'] },
  Thổ: { counters: ['Thủy', 'Lôi'], generates: ['Kim'] },
  Lôi: { counters: ['Thủy', 'Ám'], generates: ['Hỏa'] },
  Phong: { counters: ['Mộc', 'Thổ'], generates: ['Lôi'] },
  Băng: { counters: ['Phong', 'Mộc'], generates: ['Thủy'] },
  Quang: { counters: ['Ám'], generates: ['Hỏa', 'Lôi'] },
  Ám: { counters: ['Quang'], generates: ['Băng', 'Thủy'] },
};

export interface StatusEffectMeta {
  id: StatusEffectId;
  label: string;
  desc: string;
  isBuff: boolean;
  isControl: boolean;
  stackRule: 'refresh' | 'stack' | 'replace_stronger';
  maxStacks: number;
  maxTurns: number;
  defaultValue: number;
  tickTiming: 'start' | 'end';
}

export const STATUS_META_MAP: Record<StatusEffectId, StatusEffectMeta> = {
  // === 13 Debuffs ===
  poison: {
    id: 'poison',
    label: 'Trúng độc',
    desc: 'Mất sinh lực mỗi lượt theo cộng dồn, xuyên một phần hộ thuẫn.',
    isBuff: false,
    isControl: false,
    stackRule: 'stack',
    maxStacks: 3,
    maxTurns: 5,
    defaultValue: 0.05,
    tickTiming: 'start',
  },
  burn: {
    id: 'burn',
    label: 'Thiêu đốt',
    desc: 'Chịu sát thương Hỏa mỗi lượt, tăng thêm nếu cộng dồn.',
    isBuff: false,
    isControl: false,
    stackRule: 'stack',
    maxStacks: 3,
    maxTurns: 4,
    defaultValue: 0.06,
    tickTiming: 'start',
  },
  freeze: {
    id: 'freeze',
    label: 'Đóng băng',
    desc: 'Khống chế cứng: mất lượt và tăng sát thương Hỏa nhận vào (tan băng).',
    isBuff: false,
    isControl: true,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 2,
    defaultValue: 1,
    tickTiming: 'start',
  },
  paralyze: {
    id: 'paralyze',
    label: 'Tê liệt',
    desc: 'Giảm tốc độ và có khả năng ngắt chiêu ở đầu lượt.',
    isBuff: false,
    isControl: true,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 3,
    defaultValue: 0.35,
    tickTiming: 'start',
  },
  stun: {
    id: 'stun',
    label: 'Choáng',
    desc: 'Khống chế cứng: không thể hành động trong lượt hiện tại.',
    isBuff: false,
    isControl: true,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 2,
    defaultValue: 1,
    tickTiming: 'start',
  },
  root: {
    id: 'root',
    label: 'Trói buộc',
    desc: 'Không thể né tránh và không thể rút lui khỏi trận đấu.',
    isBuff: false,
    isControl: true,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 3,
    defaultValue: 1,
    tickTiming: 'start',
  },
  mp_seal: {
    id: 'mp_seal',
    label: 'Phong ấn linh lực',
    desc: 'Khóa mọi kỹ năng tiêu hao MP, chỉ có thể đánh thường / phòng thủ.',
    isBuff: false,
    isControl: true,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 2,
    defaultValue: 1,
    tickTiming: 'start',
  },
  weak: {
    id: 'weak',
    label: 'Suy yếu',
    desc: 'Giảm công kích vật lý và pháp thuật.',
    isBuff: false,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.2,
    tickTiming: 'start',
  },
  armor_break: {
    id: 'armor_break',
    label: 'Giảm phòng ngự',
    desc: 'Phá giáp: giảm phòng ngự vật lý và pháp thuật, tối đa 2 tầng.',
    isBuff: false,
    isControl: false,
    stackRule: 'stack',
    maxStacks: 2,
    maxTurns: 4,
    defaultValue: 0.16,
    tickTiming: 'start',
  },
  slow: {
    id: 'slow',
    label: 'Giảm tốc độ',
    desc: 'Giảm tốc độ và tỷ lệ né tránh.',
    isBuff: false,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.25,
    tickTiming: 'start',
  },
  heart_demon: {
    id: 'heart_demon',
    label: 'Tâm ma',
    desc: 'Rối loạn đạo tâm: giảm chính xác, giảm kháng hiệu ứng và mất nhẹ sinh lực.',
    isBuff: false,
    isControl: false,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 3,
    defaultValue: 0.18,
    tickTiming: 'start',
  },
  heavy_wound: {
    id: 'heavy_wound',
    label: 'Trọng thương',
    desc: 'Giảm mạnh lượng hồi phục nhận được và tăng nhẹ sát thương phải chịu.',
    isBuff: false,
    isControl: false,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.45,
    tickTiming: 'start',
  },
  heal_ban: {
    id: 'heal_ban',
    label: 'Cấm hồi phục',
    desc: 'Vô hiệu hóa mọi hiệu ứng hồi phục HP và hút máu.',
    isBuff: false,
    isControl: false,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 3,
    defaultValue: 1,
    tickTiming: 'start',
  },

  // === 9 Buffs ===
  shield: {
    id: 'shield',
    label: 'Hộ thuẫn',
    desc: 'Giảm sát thương nhận vào theo tỷ lệ.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.3,
    tickTiming: 'start',
  },
  atk_up: {
    id: 'atk_up',
    label: 'Tăng công kích',
    desc: 'Tăng công kích vật lý và pháp thuật.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.22,
    tickTiming: 'start',
  },
  def_up: {
    id: 'def_up',
    label: 'Tăng phòng ngự',
    desc: 'Tăng phòng ngự vật lý và pháp thuật.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.24,
    tickTiming: 'start',
  },
  spd_up: {
    id: 'spd_up',
    label: 'Tăng tốc độ',
    desc: 'Tăng tốc độ và né tránh.',
    isBuff: true,
    isControl: false,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.25,
    tickTiming: 'start',
  },
  res_up: {
    id: 'res_up',
    label: 'Tăng kháng tính',
    desc: 'Tăng kháng nguyên tố và kháng hiệu ứng bất lợi.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 20,
    tickTiming: 'start',
  },
  regen: {
    id: 'regen',
    label: 'Hồi phục theo lượt',
    desc: 'Tự động hồi sinh lực vào đầu mỗi lượt.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 5,
    defaultValue: 0.06,
    tickTiming: 'start',
  },
  crit_up: {
    id: 'crit_up',
    label: 'Tăng chí mạng',
    desc: 'Tăng tỷ lệ chí mạng và sát thương chí mạng.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 18,
    tickTiming: 'start',
  },
  elem_up: {
    id: 'elem_up',
    label: 'Cường hóa nguyên tố',
    desc: 'Tăng sát thương kỹ năng có thuộc tính nguyên tố.',
    isBuff: true,
    isControl: false,
    stackRule: 'replace_stronger',
    maxStacks: 1,
    maxTurns: 4,
    defaultValue: 0.2,
    tickTiming: 'start',
  },
  cc_immune: {
    id: 'cc_immune',
    label: 'Miễn khống chế',
    desc: 'Miễn nhiễm choáng, đóng băng, tê liệt, trói buộc và phong ấn linh lực.',
    isBuff: true,
    isControl: false,
    stackRule: 'refresh',
    maxStacks: 1,
    maxTurns: 3,
    defaultValue: 1,
    tickTiming: 'start',
  },
};

export const ALL_DEBUFF_IDS: StatusEffectId[] = Object.values(STATUS_META_MAP)
  .filter((m) => !m.isBuff)
  .map((m) => m.id);

export const ALL_BUFF_IDS: StatusEffectId[] = Object.values(STATUS_META_MAP)
  .filter((m) => m.isBuff)
  .map((m) => m.id);

export const BOSS_PHASE_PROFILES: BossPhaseDef[] = [
  {
    phase: 2,
    hpThresholdPct: 60,
    label: 'Cuồng Bạo',
    atkMult: 1.2,
    defMult: 0.95,
    spdBonus: 5,
    buff: {
      id: 'atk_up',
      name: 'Cuồng Bạo',
      turns: 3,
      value: 0.2,
      isBuff: true,
      source: 'boss_phase_2',
      stackRule: 'replace_stronger',
    },
    summonAdd: {
      name: 'Hộ Vệ Yêu Ảnh',
      element: 'Ám',
      hpRatio: 0.24,
      atkRatio: 0.45,
      defRatio: 0.55,
    },
  },
  {
    phase: 3,
    hpThresholdPct: 30,
    label: 'Tuyệt Kỹ Sinh Tử',
    atkMult: 1.32,
    defMult: 1.15,
    spdBonus: 8,
    buff: {
      id: 'shield',
      name: 'Hộ thuẫn',
      turns: 2,
      value: 0.35,
      isBuff: true,
      source: 'boss_phase_3',
      stackRule: 'replace_stronger',
    },
  },
];

export interface TribulationWaveConfig {
  label: string;
  hpMult: number;
  atkMult: number;
  element: ElementType;
  bonusEffect?: {
    id: StatusEffect['id'];
    name: string;
    turns: number;
    value: number;
    chance: number;
    isBuff: boolean;
    target: 'enemy' | 'self';
  };
}

export const TRIBULATION_WAVE_CONFIGS: TribulationWaveConfig[] = [
  {
    label: 'Thanh Lôi Khởi Kiếp',
    hpMult: 1,
    atkMult: 1,
    element: 'Lôi',
    bonusEffect: { id: 'paralyze', name: 'Tê liệt', turns: 2, value: 0.3, chance: 0.3, isBuff: false, target: 'enemy' },
  },
  {
    label: 'Xích Viêm Phần Thân',
    hpMult: 1.15,
    atkMult: 1.12,
    element: 'Hỏa',
    bonusEffect: { id: 'burn', name: 'Thiêu đốt', turns: 2, value: 0.06, chance: 0.4, isBuff: false, target: 'enemy' },
  },
  {
    label: 'Tâm Ma Huyễn Lôi',
    hpMult: 1.18,
    atkMult: 1.15,
    element: 'Ám',
    bonusEffect: { id: 'heart_demon', name: 'Tâm ma', turns: 2, value: 0.16, chance: 0.35, isBuff: false, target: 'enemy' },
  },
  {
    label: 'Tử Tiêu Diệt Đạo',
    hpMult: 1.22,
    atkMult: 1.2,
    element: 'Lôi',
    bonusEffect: { id: 'armor_break', name: 'Giảm phòng ngự', turns: 2, value: 0.2, chance: 0.45, isBuff: false, target: 'enemy' },
  },
  {
    label: 'Cửu Thiên Thần Phạt',
    hpMult: 1.26,
    atkMult: 1.25,
    element: 'Quang',
    bonusEffect: { id: 'heavy_wound', name: 'Trọng thương', turns: 2, value: 0.45, chance: 0.4, isBuff: false, target: 'enemy' },
  },
];

export function getTribulationWaveConfig(wave: number): TribulationWaveConfig {
  const idx = Math.max(0, Math.min(TRIBULATION_WAVE_CONFIGS.length - 1, wave - 1));
  return TRIBULATION_WAVE_CONFIGS[idx];
}

export const BASIC_ATTACK_SKILL: SkillDef = {
  id: 'basic_attack',
  name: 'Công Kích Cơ Bản',
  type: 'attack',
  mpCost: 0,
  powerMult: 1.0,
  isPhysical: true,
  element: 'Vô',
  cooldown: 0,
  targetScope: 'single_enemy',
  description: 'Đòn đánh thường không tốn linh lực, hồi nhẹ 6 MP.',
};

export const DEFEND_SKILL: SkillDef = {
  id: 'player_defend',
  name: 'Vững Tâm Đỡ Đòn',
  type: 'defense',
  mpCost: 0,
  powerMult: 0,
  cooldown: 0,
  targetScope: 'self',
  description: 'Giảm 45% sát thương nhận vào đến lượt kế tiếp và hồi 10 MP.',
};

export const COUNTER_SKILL: SkillDef = {
  id: 'player_counter',
  name: 'Tứ Lượng Bạt Thiên Cân',
  type: 'counter',
  mpCost: 14,
  powerMult: 0,
  cooldown: 2,
  targetScope: 'self',
  description: 'Vào thế phản kích: khi bị đánh trúng sẽ phản đòn ngay lập tức.',
};

export const CLEANSE_SKILL: SkillDef = {
  id: 'player_cleanse',
  name: 'Thanh Tâm Giải Ách',
  type: 'support',
  mpCost: 18,
  powerMult: 0,
  cooldown: 3,
  targetScope: 'self',
  cleanseDebuffs: 2,
  description: 'Thanh tẩy tối đa 2 hiệu ứng bất lợi và nhận miễn khống chế 1 lượt.',
  effect: {
    id: 'cc_immune',
    name: 'Miễn khống chế',
    turns: 1,
    value: 1,
    chance: 1,
    isBuff: true,
    target: 'self',
  },
};
