import {
  ITEM_MAP,
  LOCATION_MAP,
  PHYSIQUE_MAP,
  REALMS,
  SPIRIT_ROOT_MAP,
  TALENT_MAP,
  TECHNIQUE_MAP,
} from '../data/gameData';
import type {
  ActiveActivityKind,
  ActiveActivityState,
  CoreStats,
  EnemyDef,
  ExtendedStats,
  ItemDef,
  NpcState,
  PlayerState,
  TechniqueDef,
  WorldState,
} from '../types/game';
import { getKarmaAlignment } from './livingWorld';
import { computeCaveEffectiveStats } from './caveAbode';
import { computeEquipmentBonuses, computeTechniqueBonuses, computeActivePillBuffBonuses } from './equipmentFoundation';
import { getForgedEquipAggregate, getFormationAggregate } from './deepCrafting';
import { collectActiveSpecialEffects } from './equipmentScoring';
import { computeActiveEquipmentSetBonuses } from './equipmentSetEngine';
import {
  computeNpcUnifiedCombatPower,
  getDaoFortuneAggregate,
  getMajorRealmRequirementChecklist,
  getTribulationWavesForTargetRealm,
} from './cultivationSystem';
import { FOUNDATION_PATH_MAP } from '../data/cultivationOverhaulData';
import { getBreakthroughRequirementBundle } from '../data/breakthroughMaterialsData';
import { canLearnTechnique, canUsePill } from './items/itemEligibility';
import { isBreakthroughAidPill, isDetoxPill, isFoundationGuardPill } from './items/pillToxicity';
import { checkTechniqueRealmCapForBreakthrough } from './techniqueAffinity';

export interface CombatPowerResult {
  total: number;
  offense: number;
  defense: number;
  vitality: number;
  utility: number;
}

export interface BreakthroughFactor {
  id: string;
  label: string;
  delta: number;
  category: 'base' | 'positive' | 'negative';
  detail?: string;
}

export interface BreakthroughBreakdown {
  isMajor: boolean;
  targetRealmName: string;
  baseChance: number;
  totalChance: number;
  clampedChance: number;
  factors: BreakthroughFactor[];
  prerequisites: Array<{ label: string; ok: boolean; detail: string }>;
  canAttempt: boolean;
  blockReason?: string;
  riskSummary: string[];
  recoveryTips: string[];
  expLossPctOnFail: number;
  failLossReductionPct: number;
  hasTribulation: boolean;
}

export type CultivationPillCategory =
  | 'cultivation'
  | 'breakthrough'
  | 'recovery'
  | 'foundation'
  | 'heart_demon_ward'
  | 'enlightenment'
  | 'detox'
  | 'lifespan'
  | 'other';

export interface TechniqueComparisonResult {
  nextTech: TechniqueDef;
  currentTech: TechniqueDef | null;
  cultMultDelta: number;
  atkDelta: number;
  defDelta: number;
  mpDelta: number;
  addedSkills: string[];
  lostSkills: string[];
  addedPassives: string[];
  lostPassives: string[];
  synergyScore: number;
  synergyNote: string;
  canLearn: boolean;
  blockReasons: string[];
  alreadyKnown: boolean;
  isActive: boolean;
}

export interface ActivityDurationRoll {
  durationDays: number;
  seed: number;
  minDays: number;
  maxDays: number;
  bonusReductionDays: number;
  reason: string;
}

/**
 * Unified Combat Power formula shared across Player, NPC, Enemy, and UI previews.
 */
export function computeRawCombatPower(
  stats: Pick<CoreStats, 'maxHp' | 'maxMp' | 'atk' | 'def' | 'spd' | 'spiritSense'>,
  realmIndex: number,
  stage: number,
  ext?: ExtendedStats
): CombatPowerResult {
  const realmScale = 1 + realmIndex * 0.28 + (stage - 1) * 0.03;
  const critMult = 1 + Math.min(0.45, ((ext?.critPct ?? 0) * 0.008));
  const skillMult = 1 + Math.min(0.35, ((ext?.skillDmgPct ?? 0) + (ext?.elementDmgPct ?? 0) * 0.5) * 0.004);
  const offense = Math.round((stats.atk * 4.2 + stats.spd * 1.4) * critMult * skillMult);
  const defense = Math.round(stats.def * 3.8 * (1 + Math.min(0.3, (ext?.evaPct ?? 0) * 0.005)));
  const vitality = Math.round(stats.maxHp * 0.55 + stats.maxMp * 0.25);
  const utility = Math.round(stats.spiritSense * 2.2 + realmScale * 35);
  const total = Math.max(10, Math.round(offense + defense + vitality + utility));
  return { total, offense, defense, vitality, utility };
}

export function computeNpcCombatPower(npc: NpcState): number {
  return computeNpcUnifiedCombatPower(npc);
}

export function computeEnemyCombatPower(enemy: EnemyDef): number {
  return computeRawCombatPower(
    {
      maxHp: enemy.baseHp,
      maxMp: enemy.baseMp,
      atk: enemy.baseAtk,
      def: enemy.baseDef,
      spd: enemy.baseSpd,
      spiritSense: 12 + enemy.realmIndex * 22,
    },
    enemy.realmIndex,
    enemy.stage
  ).total;
}

export function getEnlightenmentLevel(player: PlayerState): number {
  return Math.max(0, Math.min(100, Math.round(player.enlightenment ?? 0)));
}

export function getEnlightenmentEffects(player: PlayerState): {
  level: number;
  tierLabel: string;
  cultivationBonusPct: number;
  breakthroughBonusPct: number;
  skillDmgBonusPct: number;
  comprehensionBonus: number;
} {
  const level = getEnlightenmentLevel(player);
  const tierLabel =
    level >= 85
      ? 'Đạo Tâm Thông Minh'
      : level >= 60
        ? 'Linh Quang Quán Đỉnh'
        : level >= 35
          ? 'Sơ Khuy Môn Kính'
          : level >= 15
            ? 'Tâm Tư Thanh Minh'
            : 'Chưa Khai Ngộ';
  return {
    level,
    tierLabel,
    cultivationBonusPct: Math.min(20, Math.floor(level / 5)),
    breakthroughBonusPct: Math.min(12, Math.floor(level / 8)),
    skillDmgBonusPct: Math.min(12, Math.floor(level / 8)),
    comprehensionBonus: Math.floor(level / 20),
  };
}

export function grantEnlightenment(
  player: PlayerState,
  baseAmount: number,
  sourceKey: string
): { player: PlayerState; gained: number } {
  if (baseAmount <= 0) return { player, gained: 0 };
  const cur = getEnlightenmentLevel(player);
  const fx = collectActiveSpecialEffects(player);
  const mult = 1 + fx.enlightenmentBonusPct / 100;
  // Soft diminishing returns per source so single loop cannot instantly max out
  const srcCount = player.enlightenmentSources?.[sourceKey] ?? 0;
  const dim = srcCount > 25 ? 0.5 : srcCount > 10 ? 0.75 : 1.0;
  const rawGain = Math.max(1, Math.round(baseAmount * mult * dim));
  const next = Math.min(100, cur + rawGain);
  const gained = next - cur;
  if (gained <= 0 && srcCount > 0) return { player, gained: 0 };
  return {
    player: {
      ...player,
      enlightenment: next,
      enlightenmentSources: {
        ...(player.enlightenmentSources ?? {}),
        [sourceKey]: srcCount + 1,
      },
    },
    gained,
  };
}

export function getCultivationBonusPctFromGearAndTech(player: PlayerState): number {
  const techExt = computeTechniqueBonuses(player).extended;
  const eqExt = computeEquipmentBonuses(player).extended;
  const pillBonuses = computeActivePillBuffBonuses(player);
  const pillExt = pillBonuses.extended;
  const pillMultBonusPct = Math.round((pillBonuses.cultivationMultBonus ?? 0) * 100);
  const forgedAgg = getForgedEquipAggregate(player);
  const enl = getEnlightenmentEffects(player);
  const setAgg = computeActiveEquipmentSetBonuses(player);
  // Deduplicate 6pc `ha` set milestone where both extendedStats.cultivationPct and
  // special.kind === 'cultivation_pct' carry the same value; Math.max preserves 12pc ext bonuses.
  const setCultPct = Math.max(setAgg.extended.cultivationPct ?? 0, setAgg.cultivationBonusPct);
  return Math.min(
    140,
    (techExt.cultivationPct ?? 0) +
      (eqExt.cultivationPct ?? 0) +
      (pillExt.cultivationPct ?? 0) +
      pillMultBonusPct +
      forgedAgg.qiBonusPct +
      enl.cultivationBonusPct +
      setCultPct
  );
}

export function getPillEfficiencyMultiplier(player: PlayerState): number {
  const techExt = computeTechniqueBonuses(player).extended;
  const eqExt = computeEquipmentBonuses(player).extended;
  const pillExt = computeActivePillBuffBonuses(player).extended;
  const totalPct = Math.min(80, (techExt.pillEffPct ?? 0) + (eqExt.pillEffPct ?? 0) + (pillExt.pillEffPct ?? 0));
  return 1 + totalPct / 100;
}

export function getTechniqueFailLossReductionPct(player: PlayerState): number {
  const active = TECHNIQUE_MAP[player.activeTechniqueId];
  const secList = (player.secondaryTechniqueIds ?? []).map((id) => TECHNIQUE_MAP[id]).filter(Boolean);
  let best = active?.specialMeta?.failLossReductionPct ?? 0;
  for (const t of secList) {
    if ((t.specialMeta?.failLossReductionPct ?? 0) > best) {
      best = t.specialMeta!.failLossReductionPct!;
    }
  }
  const daoFailRed = getDaoFortuneAggregate(player).failLossReductionPct;
  return Math.min(55, Math.max(0, Math.round(best + daoFailRed)));
}

export function getCultivationPillCategory(item: ItemDef): CultivationPillCategory {
  if (item.category !== 'dan_duoc') return 'other';
  if (isBreakthroughAidPill(item)) return 'breakthrough';
  if (isDetoxPill(item)) return 'detox';
  if (isFoundationGuardPill(item)) return 'foundation';
  if (item.id === 'ngo_dao_dan' || item.id === 'thanh_linh_ngo_dao_dan') return 'enlightenment';
  if (item.id === 'tran_tam_dan' || item.id === 'dinh_hon_dan') return 'heart_demon_ward';
  const pg = item.pillMeta?.primaryGroup;
  if (pg === 'cultivation') return 'cultivation';
  if (pg === 'recovery') return 'recovery';
  const c = item.consumable;
  if (!c) return 'other';
  if (c.lifespan) return 'lifespan';
  if (c.exp) return 'cultivation';
  if (c.hp || c.mp || c.healInjury) return 'recovery';
  return 'other';
}

export function checkCultivationPillPolicy(
  player: PlayerState,
  item: ItemDef
): { ok: boolean; warning?: string; expCapFactor: number } {
  const cat = getCultivationPillCategory(item);
  const pillCheck = canUsePill(player, item);
  if (!pillCheck.ok) {
    return {
      ok: false,
      warning: pillCheck.reason ?? 'Chưa thể dùng đan dược này lúc này.',
      expCapFactor: 1,
    };
  }
  if (cat === 'cultivation' && player.bottleneck) {
    return {
      ok: true,
      warning: pillCheck.warning ?? 'Đang chạm bình cảnh: linh lực từ đan tu vi chỉ hấp thụ tối đa 15%, nên chuẩn bị đột phá.',
      expCapFactor: 0.15,
    };
  }
  return {
    ok: true,
    warning: pillCheck.warning ?? undefined,
    expCapFactor: 1,
  };
}

export function getBreakthroughBreakdown(
  player: PlayerState,
  expRequired: number,
  effStats: CoreStats,
  world?: WorldState
): BreakthroughBreakdown {
  const realm = REALMS[Math.min(player.realmIndex, REALMS.length - 1)];
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const isMajor = player.stage >= 9;
  const targetRealmIndex = isMajor ? Math.min(9, player.realmIndex + 1) : player.realmIndex;
  const targetRealmName = isMajor
    ? player.realmIndex >= 9
      ? 'Phi Thăng Thượng Giới'
      : REALMS[targetRealmIndex].name
    : `${realm.name} · Tầng ${player.stage + 1}`;

  const base = isMajor ? realm.baseBreakthroughChance : Math.min(92, realm.baseBreakthroughChance + 24);
  const compBonus = Math.min(20, Math.floor(effStats.comprehension * 0.65));
  const luckBonus = Math.min(12, Math.floor(effStats.luck * 0.35));
  const rootBonus = player.spiritRoots?.breakthroughBonus ?? root?.breakthroughBonus ?? 0;
  const physique = PHYSIQUE_MAP[player.physiqueId];
  const talent = TALENT_MAP[player.talentId];
  const physiqueBreakBonus = physique?.breakthroughBonus ?? 0;
  const talentBreakBonus = talent?.breakthroughBonus ?? 0;
  const foundationDef = player.foundationPath ? FOUNDATION_PATH_MAP[player.foundationPath] : null;
  const foundationBonus =
    isMajor && player.realmIndex === 0 && foundationDef
      ? foundationDef.breakthroughBonusPct
      : foundationDef?.id === 'thien'
        ? 4
        : foundationDef?.id === 'dia'
          ? 2
          : 0;
  const daoAgg = getDaoFortuneAggregate(player);
  const defianceScars = player.defianceState?.daoScars ?? 0;
  const defiancePenalty = Math.min(18, defianceScars * 4);
  const formAgg = getFormationAggregate(player, world);
  const caveStats = computeCaveEffectiveStats(player);
  const stability = player.foundationStability ?? 85;
  const mindset = player.mindset ?? 75;
  const toxin = player.pillToxin ?? 0;
  const stabilityMod = Math.round((stability - 70) * 0.2);
  const mindsetMod = Math.round((mindset - 70) * 0.14);
  const toxinPenalty = Math.floor(toxin * 0.18);
  const injuryPenalty = player.injuryLevel * 12;
  const karmaMod = isMajor
    ? getKarmaAlignment(player.karma).tribulationMod
    : Math.round(getKarmaAlignment(player.karma).tribulationMod * 0.4);
  const enlFx = getEnlightenmentEffects(player);
  const gearTechFx = collectActiveSpecialEffects(player);

  const isTrucCoMajor = isMajor && player.realmIndex === 0;
  let factors: BreakthroughFactor[];
  let totalChance: number;
  let clampedChance: number;

  if (isTrucCoMajor) {
    const activePath = player.foundationPath;
    const bundle = getBreakthroughRequirementBundle(1, activePath);
    const hasPath = Boolean(activePath);
    const stonesOk = bundle ? player.spiritStones >= bundle.spiritStones : false;
    const matsOk = bundle
      ? bundle.materials.every((m) => (player.inventory.find((i) => i.itemId === m.itemId)?.qty ?? 0) >= m.qty)
      : false;
    const trucCoReady = hasPath && stonesOk && matsOk;
    clampedChance = trucCoReady ? 100 : 0;
    totalChance = clampedChance;
    factors = [
      {
        id: 'truc_co_deterministic',
        label: trucCoReady
          ? `Đột phá Trúc Cơ xác định (${foundationDef?.name ?? 'Đạo Cơ'})`
          : !hasPath
            ? 'Chưa chọn Đạo Cơ Trúc Cơ (Nhân / Địa / Thiên)'
            : 'Chưa đủ Trúc Cơ Đan, linh thạch hoặc kỳ vật Đạo Cơ',
        delta: 100,
        category: trucCoReady ? 'positive' : 'base',
        detail: trucCoReady
          ? 'Đủ điều kiện → 100% thành công (không phụ thuộc RNG hay chỉ số)'
          : 'Đạt 100% xác định ngay khi có đủ nguyên liệu theo Đạo Cơ',
      },
    ];
  } else {
    factors = [
      { id: 'base', label: `Cơ bản (${isMajor ? 'Đại cảnh giới' : 'Tiểu cảnh giới'})`, delta: base, category: 'base' },
    ];
    const push = (id: string, label: string, delta: number, detail?: string) => {
      if (delta === 0) return;
      factors.push({ id, label, delta, category: delta > 0 ? 'positive' : 'negative', detail });
    };

    const pendingPillBonus = Math.max(player.pendingBreakthroughPill?.bonusPct ?? 0, player.breakthroughBonus ?? 0);
    const pendingPillLabel = player.pendingBreakthroughPill
      ? `Đan trợ đột phá (${player.pendingBreakthroughPill.name})`
      : 'Đan dược đột phá';

    push('comp', 'Ngộ tính', compBonus, `Hiện tại ${effStats.comprehension}`);
    push('luck', 'Khí vận', luckBonus, `Hiện tại ${effStats.luck}`);
    push('root', 'Linh căn', rootBonus, root?.name);
    push('physique', 'Thể chất', physiqueBreakBonus, physique?.name);
    push('talent', 'Thiên phú', talentBreakBonus, talent?.name);
    push('foundation_path', 'Đạo cơ', foundationBonus, foundationDef?.name);
    push('dao_fortune', 'Đạo Vận', daoAgg.breakthroughPct);
    push('defiance_scars', 'Đạo Ngân Nghịch Thiên', -defiancePenalty, defianceScars > 0 ? `${defianceScars} vết` : undefined);
    push('formation', 'Trận pháp phụ trợ', formAgg.breakthroughBonus);
    push('cave', 'Động phủ', caveStats.breakthroughBonus);
    push('enlightenment', 'Ngộ đạo', enlFx.breakthroughBonusPct, enlFx.tierLabel);
    push('tech_gear', 'Công pháp & Pháp bảo', gearTechFx.breakthroughBonusPct);
    push('stability', 'Độ vững căn cơ', stabilityMod, `${stability}/100`);
    push('mindset', 'Tâm cảnh', mindsetMod, `${mindset}/100`);
    push('karma', 'Nhân quả / Đạo tâm', karmaMod);
    push('injury', 'Thương thế', -injuryPenalty, player.injuryLevel > 0 ? `Mức ${player.injuryLevel}` : undefined);
    push('toxin', 'Đan độc', -toxinPenalty, toxin > 0 ? `${toxin}/100` : undefined);

    const prePillTotal = factors.reduce((s, f) => s + f.delta, 0);
    const prePillClamped = Math.max(8, Math.min(96, Math.round(prePillTotal)));
    // Stage 11.4: Breakthrough aid pill adds flat percentage points on top of base rate, capped at 100%.
    if (pendingPillBonus > 0) {
      push('pill', pendingPillLabel, pendingPillBonus, '1 lần đột phá · không cộng dồn · 0 độc tố');
    }
    totalChance = prePillTotal + pendingPillBonus;
    clampedChance =
      pendingPillBonus > 0
        ? Math.max(8, Math.min(100, prePillClamped + pendingPillBonus))
        : prePillClamped;
  }

  const techCapCheck = isMajor && player.realmIndex < 9
    ? checkTechniqueRealmCapForBreakthrough(player, targetRealmIndex)
    : { ok: true, maxRealmIndex: 9, maxRealmName: 'Đăng Tiên', techName: '' };

  const prerequisites: BreakthroughBreakdown['prerequisites'] = [
    {
      label: 'Tu vi tích lũy',
      ok: player.exp >= expRequired,
      detail: `${player.exp}/${expRequired}`,
    },
    {
      label: 'Căn cơ tối thiểu',
      ok: stability >= (isMajor ? 30 : 15),
      detail: `${stability}/100`,
    },
  ];
  if (isMajor && player.realmIndex < 9) {
    prerequisites.push({
      label: 'Giới hạn công pháp',
      ok: techCapCheck.ok,
      detail: techCapCheck.ok
        ? `Hỗ trợ đến ${techCapCheck.maxRealmName}`
        : `Chỉ đến ${techCapCheck.maxRealmName} (cần tìm truyền thừa cao hơn)`,
    });
  }
  if (isMajor && player.realmIndex >= 2) {
    const reqList = getMajorRealmRequirementChecklist(player, targetRealmIndex, effStats);
    for (const r of reqList) {
      if (r.label === 'Độ vững căn cơ') continue;
      if (r.label === 'Động phủ / Trận pháp hộ kiếp') continue;
      prerequisites.push(r);
    }
  }
  const hasBlockInjury = player.injuryLevel >= 3;
  prerequisites.push({
    label: 'Thương thế',
    ok: !hasBlockInjury,
    detail: hasBlockInjury ? 'Trọng thương mức 3 (cần chữa trị)' : `Mức ${player.injuryLevel}/3`,
  });
  const canAttempt = prerequisites.every((p) => p.ok) && !player.activeHeartDemon;
  const blockReason = player.activeHeartDemon
    ? 'Đang có Tâm Ma quấy nhiễu.'
    : !techCapCheck.ok
      ? techCapCheck.reason
      : prerequisites.find((p) => !p.ok)?.label;

  const failLossReductionPct = getTechniqueFailLossReductionPct(player);
  const expLossPctOnFail = Math.max(18, Math.round(45 * (1 - failLossReductionPct / 100)));
  const tribWaves = isMajor ? getTribulationWavesForTargetRealm(targetRealmIndex) : 0;

  const riskSummary = isTrucCoMajor
    ? [
        'Trúc Cơ theo cơ chế Đạo Cơ xác định: khi đã chọn Đạo Cơ và có đủ Trúc Cơ Đan, linh thạch cùng kỳ vật Boss (nếu có), đột phá sẽ thành công 100%.',
        'Nếu chưa đủ nguyên liệu hoặc linh thạch, đột phá sẽ bị chặn lại và không tiêu hao bất kỳ vật phẩm nào.',
      ]
    : [
        `Nếu thất bại: mất khoảng ${expLossPctOnFail}% tu vi hiện tại (không bao giờ mất trắng toàn bộ).`,
        isMajor
          ? 'Chấn động kinh mạch, suy nhược vài ngày, giảm độ vững căn cơ và có nguy cơ kích phát Tâm Ma.'
          : 'Khí huyết nghịch lưu, tăng nhẹ thương thế và giảm 6 điểm căn cơ.',
      ];
  if (!isTrucCoMajor && isMajor && tribWaves > 0) {
    riskSummary.unshift(`Cần vượt qua ${tribWaves} đạo Thiên Kiếp (có thể dùng pháp bảo & trận pháp Tị Lôi).`);
  }

  const recoveryTips = isTrucCoMajor
    ? [
        'Nhân Đạo Cơ (Dễ): chỉ cần 1× Trúc Cơ Đan + 150 linh thạch (mua Trúc Cơ Đan tại phường thị / tông môn từ Luyện Khí).',
        'Địa Đạo Cơ (Trung bình): cần thêm Địa Mạch Linh Tủy từ Boss cố định Tùng Phong Cổ Viên (Tùng Phong Động).',
        'Thiên Đạo Cơ (Khó nhất): cần đủ 3 kỳ vật từ Thanh Hồ Vương, U Minh Lang Đế và Boss lưu động Huyết Văn Thanh Hổ.',
      ]
    : [
        'Tịnh dưỡng hoặc dùng Hồi Xuân Đan để hạ thương thế trước khi xung kích.',
        'Dùng Cố Bản Đan / Thanh Độc Đan để ổn định căn cơ và thanh lọc đan độc.',
        'Tham ngộ di tích, bí cảnh hoặc chiến đấu để tăng Ngộ Đạo giúp cộng tỷ lệ đột phá.',
      ];

  return {
    isMajor,
    targetRealmName,
    baseChance: isTrucCoMajor ? 100 : base,
    totalChance,
    clampedChance,
    factors,
    prerequisites,
    canAttempt,
    blockReason,
    riskSummary,
    recoveryTips,
    expLossPctOnFail: isTrucCoMajor ? 0 : expLossPctOnFail,
    failLossReductionPct,
    hasTribulation: isMajor && realm.hasTribulationOnBreak,
  };
}

export function getTechniqueFullInfo(tech: TechniqueDef, player: PlayerState) {
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const elementSynergy =
    tech.element === 'Vô'
      ? 'Tương hợp trung tính với mọi linh căn.'
      : root?.elements.includes(tech.element)
        ? `Tương hợp tốt với ${root.name} (+cộng hưởng linh khí).`
        : `Khác hệ với ${root?.name ?? 'linh căn hiện tại'}, vẫn vận chuyển được nhưng không tối ưu.`;
  const worldSources =
    tech.specialMeta?.worldSources ??
    (tech.minRealm <= 0
      ? ['Phường thị địa phương', 'Sự kiện tán tu', 'Nhiệm vụ nhập môn']
      : tech.minRealm <= 2
        ? ['Tông môn tàng kinh các', 'Đấu giá phường thị', 'Bí cảnh sơ cấp']
        : ['Di tích thượng cổ', 'Bí cảnh cao cấp', 'Thủ lĩnh thế giới']);
  return {
    elementSynergy,
    worldSources,
    combatNote:
      tech.specialMeta?.combatEffectNote ??
      (tech.skills.length > 0 ? `Mở khóa ${tech.skills.length} chiêu thức chiến đấu.` : 'Hỗ trợ bị động.'),
    utilityNote:
      tech.specialMeta?.utilityEffectNote ??
      `Hệ số hấp thu linh khí ×${tech.cultivationMult.toFixed(2)}.`,
    strengths:
      tech.specialMeta?.strengths ??
      (tech.atkBonus >= tech.defBonus ? 'Thiên về công kích và tốc độ kết liễu.' : 'Thiên về phòng thủ và bền bỉ.'),
    limitations:
      tech.specialMeta?.limitations ??
      (tech.minRealm >= 2 ? 'Yêu cầu cảnh giới và thần thức cao để phát huy hết uy lực.' : 'Trần sức mạnh thấp hơn công pháp cao giai.'),
  };
}

export function compareTechniques(
  nextTech: TechniqueDef,
  currentTech: TechniqueDef | null,
  player: PlayerState
): TechniqueComparisonResult {
  const curSkills = new Set((currentTech?.skills ?? []).map((s) => s.name));
  const nextSkills = new Set(nextTech.skills.map((s) => s.name));
  const addedSkills = [...nextSkills].filter((s) => !curSkills.has(s));
  const lostSkills = [...curSkills].filter((s) => !nextSkills.has(s));

  const formatPassive = (t: TechniqueDef | null): string[] => {
    if (!t) return [];
    const list: string[] = [];
    const p = t.passiveExtended;
    if (p?.cultivationPct) list.push(`+${p.cultivationPct}% tốc độ tu luyện`);
    if (p?.critPct) list.push(`+${p.critPct}% bạo kích`);
    if (p?.armorPenPct) list.push(`+${p.armorPenPct}% xuyên giáp`);
    if (p?.evaPct) list.push(`+${p.evaPct}% né tránh`);
    if (p?.statusResPct) list.push(`+${p.statusResPct}% kháng hiệu ứng`);
    if (p?.elementDmgPct) list.push(`+${p.elementDmgPct}% ST ngũ hành`);
    if (p?.skillDmgPct) list.push(`+${p.skillDmgPct}% ST kỹ năng`);
    if (p?.lifestealPct) list.push(`+${p.lifestealPct}% hút máu`);
    if (p?.tribulationResistPct) list.push(`+${p.tribulationResistPct}% kháng lôi kiếp`);
    if (p?.pillEffPct) list.push(`+${p.pillEffPct}% hiệu quả đan`);
    if (p?.detectPct) list.push(`+${p.detectPct}% cảm tri`);
    if (t.specialMeta?.breakthroughBonusPct) list.push(`+${t.specialMeta.breakthroughBonusPct}% tỷ lệ đột phá`);
    if (t.specialMeta?.failLossReductionPct) list.push(`-${t.specialMeta.failLossReductionPct}% mất tu vi khi thất bại`);
    if (t.specialMeta?.enlightenmentGainPct) list.push(`+${t.specialMeta.enlightenmentGainPct}% Ngộ Đạo`);
    if (t.specialMeta?.dmgReductionPct) list.push(`-${t.specialMeta.dmgReductionPct}% sát thương nhận vào`);
    if (t.specialMeta?.reflectPct) list.push(`Phản ${t.specialMeta.reflectPct}% sát thương`);
    if (t.specialMeta?.bossDmgPct) list.push(`+${t.specialMeta.bossDmgPct}% ST Boss`);
    if (t.specialMeta?.lowHpDmgPct) list.push(`+${t.specialMeta.lowHpDmgPct}% ST khi HP thấp`);
    return list;
  };

  const curPassives = new Set(formatPassive(currentTech));
  const nextPassives = new Set(formatPassive(nextTech));
  const addedPassives = [...nextPassives].filter((x) => !curPassives.has(x));
  const lostPassives = [...curPassives].filter((x) => !nextPassives.has(x));

  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const matchesRoot = nextTech.element !== 'Vô' && Boolean(root?.elements.includes(nextTech.element));
  const learnCheck = canLearnTechnique(player, nextTech);
  const blockReasons = learnCheck.code === 'already_known' ? [] : [...learnCheck.reasons];

  const cultMultDelta = Math.round((nextTech.cultivationMult - (currentTech?.cultivationMult ?? 1)) * 100) / 100;
  const atkDelta = nextTech.atkBonus - (currentTech?.atkBonus ?? 0);
  const defDelta = nextTech.defBonus - (currentTech?.defBonus ?? 0);
  const mpDelta = nextTech.mpBonus - (currentTech?.mpBonus ?? 0);
  const synergyScore = (matchesRoot ? 20 : 0) + (cultMultDelta > 0 ? 15 : 0) + (atkDelta + defDelta > 0 ? 15 : 0);

  return {
    nextTech,
    currentTech,
    cultMultDelta,
    atkDelta,
    defDelta,
    mpDelta,
    addedSkills,
    lostSkills,
    addedPassives,
    lostPassives,
    synergyScore,
    synergyNote: matchesRoot
      ? `Tương hợp cao với ${root?.name ?? 'linh căn hiện tại'}.`
      : nextTech.element === 'Vô'
        ? 'Trung tính, dễ phối hợp nhiều hệ.'
        : 'Khác hệ linh căn chính.',
    canLearn: blockReasons.length === 0,
    blockReasons,
    alreadyKnown: player.knownTechniqueIds.includes(nextTech.id),
    isActive: player.activeTechniqueId === nextTech.id,
  };
}

// Deterministic seeded integer hash for activity durations (never uses Math.random)
function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function rollDeterministicActivityDuration(
  player: PlayerState,
  world: WorldState,
  kind: ActiveActivityKind,
  opts?: { targetId?: string; scale?: number }
): ActivityDurationRoll {
  const loc = LOCATION_MAP[world.locationId];
  const danger = loc?.dangerLevel ?? 1;
  const realmGap = Math.max(0, danger - 1 - player.realmIndex);
  const scale = opts?.scale ?? 1;
  const baseMin = kind === 'gather' ? 2 : kind === 'explore' ? 3 : kind === 'hunt' ? 2 : 5;
  const baseMax = kind === 'gather' ? 5 : kind === 'explore' ? 8 : kind === 'hunt' ? 6 : 12;
  const minDays = Math.max(1, Math.round((baseMin + Math.floor(danger * 0.4)) * scale));
  const maxDays = Math.max(minDays + 1, Math.round((baseMax + Math.floor(danger * 0.7) + realmGap) * scale));

  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const bonusPct =
    (tech?.specialMeta?.gatherBonusPct && kind === 'gather' ? tech.specialMeta.gatherBonusPct : 0) +
    Math.min(15, Math.floor((player.stats.spd + player.stats.spiritSense) / 25));
  const bonusReductionDays = bonusPct >= 20 ? 1 : 0;

  const seedStr = `${world.day}|${world.locationId}|${kind}|${opts?.targetId ?? ''}|${player.realmIndex}|${player.stage}|${world.simRngState ?? 0}`;
  const seed = hashSeed(seedStr);
  const span = maxDays - minDays + 1;
  const rawDays = minDays + (seed % span);
  const durationDays = Math.max(1, rawDays - bonusReductionDays);
  return {
    durationDays,
    seed,
    minDays,
    maxDays,
    bonusReductionDays,
    reason:
      bonusReductionDays > 0
        ? `Hoạt động dự kiến ${rawDays} ngày, giảm ${bonusReductionDays} ngày nhờ thân pháp/công pháp.`
        : `Phụ thuộc mức độ nguy hiểm khu vực (cấp ${danger}) và cảnh giới hiện tại.`,
  };
}

export function createActiveActivity(
  player: PlayerState,
  world: WorldState,
  kind: ActiveActivityKind,
  label: string,
  opts?: { targetId?: string; scale?: number; spentStones?: number }
): { activity: ActiveActivityState; roll: ActivityDurationRoll } {
  const roll = rollDeterministicActivityDuration(player, world, kind, opts);
  const activity: ActiveActivityState = {
    id: `act_${kind}_${world.day}_${roll.seed.toString(36).slice(0, 6)}`,
    kind,
    label,
    locationId: world.locationId,
    targetId: opts?.targetId,
    startDay: world.day,
    endDay: world.day + roll.durationDays,
    durationDays: roll.durationDays,
    seed: roll.seed,
    status: 'in_progress',
    rewardClaimed: false,
    spentStones: opts?.spentStones,
    notes: roll.reason,
  };
  return { activity, roll };
}

export function isActivityReadyToClaim(activity: ActiveActivityState | null | undefined, currentDay: number): boolean {
  if (!activity || activity.status !== 'in_progress' || activity.rewardClaimed) return false;
  return currentDay >= activity.endDay;
}

export function getActivityRemainingDays(activity: ActiveActivityState, currentDay: number): number {
  return Math.max(0, activity.endDay - currentDay);
}
