import { PHYSIQUE_MAP, TALENT_MAP, TECHNIQUE_MAP } from '../data/gameData';
import { buildHeartDemonScenario } from '../data/phase4Data';
import type { CombatState, CoreStats, HeartDemonState, LogEntry, PlayerState, WorldState } from '../types/game';
import { computeCaveEffectiveStats } from './caveAbode';
import { getForgedEquipAggregate, getFormationAggregate, grantPlayerExp, p4Clamp, p4Log } from './deepCrafting';
import { getDaoFortuneAggregate, getDiminishingTribulationResistPct } from './cultivationSystem';
import { computeActiveEquipmentSetBonuses } from './equipmentSetEngine';
import { checkTechniqueRealmCapForBreakthrough } from './techniqueAffinity';

export function ensurePlayerMindDefaults(player: PlayerState): PlayerState {
  if (
    player.foundationStability !== undefined &&
    player.mindset !== undefined &&
    player.pillToxin !== undefined &&
    player.weakenedDays !== undefined
  ) {
    return player;
  }
  return {
    ...player,
    foundationStability: player.foundationStability ?? 85,
    mindset: player.mindset ?? 75,
    pillToxin: player.pillToxin ?? 0,
    weakenedDays: player.weakenedDays ?? 0,
    lastHeartDemonDay: player.lastHeartDemonDay ?? -30,
    activeHeartDemon: player.activeHeartDemon ?? null,
  };
}

export function tickPlayerConditions(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  days: number
): { player: PlayerState; logs: LogEntry[] } {
  const p0 = ensurePlayerMindDefaults(player);
  if (days <= 0) return { player: p0, logs };

  let nextLogs = logs;
  const caveEff = computeCaveEffectiveStats(p0);
  const inCave = p0.cave?.status !== 'none' && (world.locationId === p0.cave?.locationId || p0.seclusion?.active);
  const detoxPerDay = 1.4 + (inCave ? caveEff.detoxPerDay : 0);

  const prevToxin = p0.pillToxin ?? 0;
  const nextToxin = Number(Math.max(0, prevToxin - detoxPerDay * days).toFixed(1));

  const prevWeak = p0.weakenedDays ?? 0;
  const nextWeak = Math.max(0, prevWeak - days);
  if (prevWeak > 0 && nextWeak === 0) {
    nextLogs = p4Log(nextLogs, world.day, 'tu_luyen', 'Thương thế ẩn và trạng thái suy yếu đã bình phục hoàn toàn.');
  }

  // Gentle mindset recovery when safe
  const prevMind = p0.mindset ?? 75;
  const mindRecover = prevMind < 75 ? Math.min(75, prevMind + 0.35 * days) : prevMind;

  return {
    player: {
      ...p0,
      pillToxin: nextToxin,
      weakenedDays: nextWeak,
      mindset: Number(mindRecover.toFixed(1)),
    },
    logs: nextLogs,
  };
}

export function maybeTriggerHeartDemon(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  source: HeartDemonState['source']
): { player: PlayerState; logs: LogEntry[]; triggered: boolean } {
  const p0 = ensurePlayerMindDefaults(player);
  if (p0.activeHeartDemon) {
    return { player: p0, logs, triggered: false };
  }
  const daysSince = world.day - (p0.lastHeartDemonDay ?? -999);
  if (daysSince < 25) {
    return { player: p0, logs, triggered: false };
  }

  const toxin = p0.pillToxin ?? 0;
  const mindset = p0.mindset ?? 75;
  const stability = p0.foundationStability ?? 85;

  let prob = 0;
  if (source === 'dot_pha') {
    prob = 0.14 + Math.max(0, (70 - mindset) * 0.005) + Math.max(0, toxin * 0.003) + (p0.karma <= -30 ? 0.12 : 0);
  } else if (source === 'dan_doc') {
    prob = toxin >= 65 ? 0.35 : 0;
  } else if (source === 'nghiep_luc') {
    prob = p0.karma <= -45 ? 0.28 : 0;
  } else {
    prob = stability < 45 ? 0.25 : 0.08;
  }

  if (Math.random() > Math.min(0.65, prob)) {
    return { player: p0, logs, triggered: false };
  }

  const severity = p4Clamp(
    1 + (p0.realmIndex >= 2 ? 1 : 0) + (toxin >= 55 || mindset < 45 ? 1 : 0),
    1,
    3
  );
  const demon = buildHeartDemonScenario(source, severity);
  const nextLogs = p4Log(logs, world.day, 'tam_ma', `Tâm ma xuất hiện: ${demon.title}! Cần bình tĩnh hóa giải.`);

  return {
    player: {
      ...p0,
      activeHeartDemon: demon,
      lastHeartDemonDay: world.day,
    },
    logs: nextLogs,
    triggered: true,
  };
}

export function resolveHeartDemon(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  choiceId: string,
  effStats: CoreStats
): { player: PlayerState; logs: LogEntry[]; ok: boolean; survived: boolean; message: string } {
  const p0 = ensurePlayerMindDefaults(player);
  const demon = p0.activeHeartDemon;
  if (!demon) {
    return { player: p0, logs, ok: false, survived: true, message: 'Hiện không có Tâm Ma đang quấy nhiễu.' };
  }
  const choice = demon.choices.find((c) => c.id === choiceId) ?? demon.choices[0];
  const mindset = p0.mindset ?? 75;
  const stability = p0.foundationStability ?? 85;

  let passChance = 55;
  if (choice.mode === 'spiritSense') {
    passChance = 42 + Math.min(45, effStats.spiritSense * 0.75) - demon.severity * 10;
  } else if (choice.mode === 'mindset') {
    passChance = 32 + mindset * 0.65 - demon.severity * 8;
  } else if (choice.mode === 'karma') {
    passChance = 35 + Math.max(-15, Math.min(45, p0.karma * 0.8)) + mindset * 0.25 - demon.severity * 8;
  } else {
    passChance = 46 + effStats.comprehension * 0.6 - demon.severity * 10;
  }

  const passed = Math.random() * 100 <= p4Clamp(passChance, 18, 94);
  if (passed) {
    const bonusMind = choice.mode === 'embrace' ? 2 : 8;
    const bonusStab = choice.mode === 'embrace' ? -4 : 6;
    const bonusExp = 35 + p0.realmIndex * 50;
    const expRes = grantPlayerExp(p0, bonusExp);
    const nextPlayer: PlayerState = {
      ...expRes.player,
      activeHeartDemon: null,
      mindset: p4Clamp(mindset + bonusMind, 0, 100),
      foundationStability: p4Clamp(stability + bonusStab, 0, 100),
      breakthroughBonus: p0.breakthroughBonus + (choice.mode === 'embrace' ? 5 : 4),
      karma: choice.mode === 'embrace' ? p0.karma - 6 : p0.karma,
    };
    const msg = `Vượt qua ${demon.title}! Đạo tâm thông suốt (+${expRes.gained} tu vi, +${choice.mode === 'embrace' ? 5 : 4}% đột phá).`;
    return {
      player: nextPlayer,
      logs: p4Log(logs, world.day, 'tam_ma', msg),
      ok: true,
      survived: true,
      message: msg,
    };
  }

  // Failed Heart Demon -> always clears demon so never soft-locks, applies setback
  const hpLoss = Math.max(10, Math.round(effStats.maxHp * (0.14 + demon.severity * 0.05)));
  const weakAdd = 2 + demon.severity;
  const nextPlayer: PlayerState = {
    ...p0,
    activeHeartDemon: null,
    mindset: p4Clamp(mindset - 10, 0, 100),
    foundationStability: p4Clamp(stability - 12, 0, 100),
    weakenedDays: Math.max(p0.weakenedDays ?? 0, weakAdd),
    stats: { ...p0.stats, hp: Math.max(1, p0.stats.hp - hpLoss) },
  };
  const msg = `Chống đỡ ${demon.title} thất bại! Tổn thất ${hpLoss} HP, suy yếu ${weakAdd} ngày và giảm ổn định căn cơ.`;
  return {
    player: nextPlayer,
    logs: p4Log(logs, world.day, 'tam_ma', msg),
    ok: true,
    survived: false,
    message: msg,
  };
}

export function getBreakthroughPrerequisites(
  player: PlayerState,
  expReq: number,
  effStats: CoreStats
): { ok: boolean; reason?: string } {
  const p0 = ensurePlayerMindDefaults(player);
  if (p0.realmIndex >= 9 && p0.stage >= 9) {
    return { ok: false, reason: 'Đã đạt đỉnh phong Đăng Tiên kỳ.' };
  }
  if (p0.exp < expReq) {
    return { ok: false, reason: `Tu vi chưa đủ để đột phá (cần ${expReq}, hiện ${p0.exp}).` };
  }
  if (p0.activeHeartDemon) {
    return { ok: false, reason: 'Tâm ma đang quấy nhiễu, hãy hóa giải Tâm Ma trước khi đột phá.' };
  }
  const minMp = Math.min(20, Math.max(8, Math.round(effStats.maxMp * 0.12)));
  if (p0.stats.mp < minMp) {
    return { ok: false, reason: `Linh lực quá suy kiệt để xung kích kinh mạch (cần tối thiểu ${minMp} MP).` };
  }
  if (p0.stage >= 9) {
    if (p0.realmIndex < 9) {
      const capCheck = checkTechniqueRealmCapForBreakthrough(p0, p0.realmIndex + 1);
      if (!capCheck.ok) {
        return { ok: false, reason: capCheck.reason };
      }
    }
    if ((p0.weakenedDays ?? 0) > 0) {
      return { ok: false, reason: `Đang trong trạng thái suy yếu (${p0.weakenedDays} ngày nữa), không thể độ kiếp đại cảnh giới.` };
    }
    if ((p0.foundationStability ?? 85) < 25) {
      return { ok: false, reason: 'Căn cơ rạn nứt quá nặng (< 25%), cần bế quan ổn định căn cơ hoặc dùng Cố Bản Đan trước.' };
    }
  }
  return { ok: true };
}

export function getTribulationMitigation(
  player: PlayerState,
  effStats: CoreStats,
  world?: WorldState
): {
  totalResistPct: number;
  gearResistPct: number;
  formationResistPct: number;
  senseResistPct: number;
  techniqueResistPct: number;
} {
  const gearAgg = getForgedEquipAggregate(player);
  const setAgg = computeActiveEquipmentSetBonuses(player);
  const formAgg = getFormationAggregate(player, world);
  // Deduplicate 9pc `ha` set milestone where both extendedStats.tribulationResistPct and
  // special.kind === 'tribulation_ward' carry the same value; Math.max preserves 12pc ext bonuses.
  const setTribResistPct = Math.max(setAgg.tribulationWardPct, setAgg.extended.tribulationResistPct ?? 0);
  const gearResistPct = gearAgg.tribulationResistPct + setTribResistPct;
  const formationResistPct = formAgg.tribulationResistPct;
  const senseResistPct = Math.min(18, Math.floor(effStats.spiritSense / 18));
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const techniqueResistPct = tech?.element === 'Lôi' ? 10 : tech?.element === 'Vô' || tech?.element === 'Thổ' ? 6 : 0;

  const daoResistPct = getDaoFortuneAggregate(player).tribulationResistPct;
  const traitResistPct =
    (PHYSIQUE_MAP[player.physiqueId]?.tribulationResistPct ?? 0) +
    (TALENT_MAP[player.talentId]?.tribulationResistPct ?? 0);
  const rawTotal = gearResistPct + formationResistPct + senseResistPct + techniqueResistPct + daoResistPct + traitResistPct;
  const totalResistPct = getDiminishingTribulationResistPct(rawTotal);
  return {
    totalResistPct,
    gearResistPct,
    formationResistPct,
    senseResistPct,
    techniqueResistPct,
  };
}

export function applyNonLethalTribulationFailure(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  combat: CombatState,
  effStats: CoreStats,
  options?: { isSurrender?: boolean }
): {
  player: PlayerState;
  logs: LogEntry[];
  isFatal: boolean;
  summary: string;
} {
  const p0 = ensurePlayerMindDefaults(player);
  const isSurrender = Boolean(options?.isSurrender || combat.result === 'surrender');
  const stability = p0.foundationStability ?? 85;
  const mindset = p0.mindset ?? 75;
  const hpLeftEnemyRatio = combat.enemyMaxHp > 0 ? combat.enemyHp / combat.enemyMaxHp : 1;

  let severityScore = 0;
  if (p0.injuryLevel >= 2) severityScore += 1;
  if (stability < 40) severityScore += 1;
  if (mindset < 40) severityScore += 1;
  if (!isSurrender && hpLeftEnemyRatio > 0.65) severityScore += 1;
  if (p0.lifespan - p0.age <= 5) severityScore += 1;

  // Fatal only on defeat (or catastrophic surrender when already critically broken: severity >= 3)
  if (!isSurrender && severityScore >= 3) {
    const summary = 'Thiên kiếp phản phệ quá hung mãnh vào căn cơ rạn nứt, nguyên thần tan vỡ, thân tử đạo tiêu!';
    return {
      player: {
        ...p0,
        breakthroughBonus: 0,
        pendingBreakthroughPill: null,
        stats: { ...p0.stats, hp: 0 },
      },
      logs: p4Log(logs, world.day, 'thien_kiep', summary),
      isFatal: true,
      summary,
    };
  }

  const weakDays = isSurrender ? 5 + combat.enemyRealmIndex : 7 + combat.enemyRealmIndex * 2;
  const lifespanLoss = isSurrender ? 1 + severityScore : 2 + severityScore * 2;
  const stoneLoss = Math.round(p0.spiritStones * (isSurrender ? 0.06 : 0.1));
  const expKeepRatio = isSurrender ? 0.78 : 0.68;
  const stabilityLoss = isSurrender ? 14 : 22;
  const mindsetLoss = isSurrender ? 6 : 10;
  const nextLifespan = Math.max(p0.age + 2, p0.lifespan - lifespanLoss);

  const nextPlayer: PlayerState = {
    ...p0,
    exp: Math.round(p0.exp * expKeepRatio),
    bottleneck: false,
    breakthroughSuccesses: p0.breakthroughSuccesses,
    breakthroughFails: p0.breakthroughFails + 1,
    breakthroughBonus: 0,
    pendingBreakthroughPill: null,
    injuryLevel: Math.min(3, p0.injuryLevel + 1),
    foundationStability: p4Clamp(stability - stabilityLoss, 10, 100),
    mindset: p4Clamp(mindset - mindsetLoss, 10, 100),
    weakenedDays: Math.max(p0.weakenedDays ?? 0, weakDays),
    lifespan: nextLifespan,
    spiritStones: Math.max(0, p0.spiritStones - stoneLoss),
    stats: {
      ...p0.stats,
      hp: Math.max(1, Math.round(effStats.maxHp * (isSurrender ? 0.25 : 0.12))),
      mp: Math.max(0, Math.round(effStats.maxMp * (isSurrender ? 0.15 : 0.05))),
    },
  };

  const summary = isSurrender
    ? `Chủ động bỏ kiếp thành công, tránh được tử kiếp nhưng vẫn chịu phản phệ! Suy yếu ${weakDays} ngày, giảm ${stabilityLoss} căn cơ, hao tổn ${lifespanLoss} năm thọ nguyên và ${Math.round((1 - expKeepRatio) * 100)}% tu vi.`
    : `Độ kiếp thất bại nhưng giữ lại được một tia tàn hồn! Trọng thương suy yếu ${weakDays} ngày, giảm ${stabilityLoss} căn cơ, hao tổn ${lifespanLoss} năm thọ nguyên và ${Math.round((1 - expKeepRatio) * 100)}% tu vi hiện tại.`;
  return {
    player: nextPlayer,
    logs: p4Log(logs, world.day, 'thien_kiep', summary),
    isFatal: false,
    summary,
  };
}
