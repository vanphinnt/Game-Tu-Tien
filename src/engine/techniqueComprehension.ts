// ============================================================================
// STAGE 11.4 EXTENDED REFORGE – TECHNIQUE COMPREHENSION ENGINE (LĨNH NGỘ CÔNG PHÁP)
// Levels: Nhập môn -> Tiểu thành -> Đại thành -> Viên mãn
// Anti-exploit:
//   - Switching techniques grants 0 XP
//   - Daily XP cap per technique prevents same-day spam
//   - Cultivation bonus (+0/+3/+7/+12%) applies ONLY to `cultivation` techniques
//   - Combat/Secret Art gains combat skill potency (+0/+2/+5/+8%), 0% cultivation bonus
// ============================================================================

import { TECHNIQUE_MAP } from '../data/gameData';
import { inferTechniqueKind } from '../data/items/techniqueMetaConfig';
import type {
  PlayerState,
  SkillDef,
  TechniqueComprehensionEntry,
  TechniqueComprehensionLevel,
  TechniqueDef,
} from '../types/game';

export const COMPREHENSION_MAX_XP = 300;
export const MAX_DAILY_COMPREHENSION_XP_PER_TECH = 18;

export const COMPREHENSION_LEVEL_ORDER: readonly TechniqueComprehensionLevel[] = [
  'nhap_mon',
  'tieu_thanh',
  'dai_thanh',
  'vien_man',
];

export const COMPREHENSION_LEVEL_META: Record<
  TechniqueComprehensionLevel,
  {
    label: string;
    shortLabel: string;
    minXp: number;
    nextXp: number | null;
    cultivationBonusPct: number;
    combatEffectivenessPct: number;
    color: string;
    perkSummary: string;
  }
> = {
  nhap_mon: {
    label: 'Nhập Môn',
    shortLabel: 'Nhập môn',
    minXp: 0,
    nextXp: 45,
    cultivationBonusPct: 0,
    combatEffectivenessPct: 0,
    color: '#a8a29e',
    perkSummary: 'Nắm giữ hành công cơ bản; chưa có gia thành bổ sung.',
  },
  tieu_thanh: {
    label: 'Tiểu Thành',
    shortLabel: 'Tiểu thành',
    minXp: 45,
    nextXp: 140,
    cultivationBonusPct: 3,
    combatEffectivenessPct: 2,
    color: '#eab308',
    perkSummary: 'Công pháp tu luyện: +3% hấp thu linh khí · Chiến kỹ/Bí thuật: +2% uy lực.',
  },
  dai_thanh: {
    label: 'Đại Thành',
    shortLabel: 'Đại thành',
    minXp: 140,
    nextXp: 300,
    cultivationBonusPct: 7,
    combatEffectivenessPct: 5,
    color: '#38bdf8',
    perkSummary: 'Công pháp tu luyện: +7% hấp thu linh khí · Chiến kỹ/Bí thuật: +5% uy lực.',
  },
  vien_man: {
    label: 'Viên Mãn',
    shortLabel: 'Viên mãn',
    minXp: 300,
    nextXp: null,
    cultivationBonusPct: 12,
    combatEffectivenessPct: 8,
    color: '#fbbf24',
    perkSummary: 'Công pháp tu luyện: +12% hấp thu linh khí · Chiến kỹ/Bí thuật: +8% uy lực · Đủ điều kiện dung hợp (nếu có công thức).',
  },
};

export function resolveComprehensionLevel(xp: number): TechniqueComprehensionLevel {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  if (safe >= COMPREHENSION_LEVEL_META.vien_man.minXp) return 'vien_man';
  if (safe >= COMPREHENSION_LEVEL_META.dai_thanh.minXp) return 'dai_thanh';
  if (safe >= COMPREHENSION_LEVEL_META.tieu_thanh.minXp) return 'tieu_thanh';
  return 'nhap_mon';
}

export function normalizeComprehensionEntry(
  raw?: Partial<TechniqueComprehensionEntry> | null
): TechniqueComprehensionEntry {
  const xp = Math.max(0, Math.min(COMPREHENSION_MAX_XP, Number((raw?.xp ?? 0).toFixed(2))));
  return {
    xp,
    level: resolveComprehensionLevel(xp),
    dailyGainDay: typeof raw?.dailyGainDay === 'number' ? raw.dailyGainDay : undefined,
    dailyGainAmount: typeof raw?.dailyGainAmount === 'number' ? Math.max(0, raw.dailyGainAmount) : 0,
    totalDaysTrained: typeof raw?.totalDaysTrained === 'number' ? Math.max(0, raw.totalDaysTrained) : 0,
    totalCombatUses: typeof raw?.totalCombatUses === 'number' ? Math.max(0, raw.totalCombatUses) : 0,
  };
}

export function getTechniqueComprehensionEntry(
  player: PlayerState,
  techId?: string | null
): TechniqueComprehensionEntry {
  if (!techId) return normalizeComprehensionEntry();
  return normalizeComprehensionEntry(player.techniqueComprehension?.[techId]);
}

export function getTechniqueComprehensionStatus(
  player: PlayerState,
  tech: TechniqueDef
): {
  entry: TechniqueComprehensionEntry;
  level: TechniqueComprehensionLevel;
  label: string;
  color: string;
  progressPct: number;
  xpIntoLevel: number;
  xpNeededForNext: number | null;
  cultivationBonusPct: number;
  combatEffectivenessPct: number;
  isVienMan: boolean;
  nextLevelLabel: string | null;
  unlockHint: string;
} {
  const entry = getTechniqueComprehensionEntry(player, tech.id);
  const meta = COMPREHENSION_LEVEL_META[entry.level];
  const kind = inferTechniqueKind(tech);
  const cultBonus = kind === 'cultivation' ? meta.cultivationBonusPct : 0;
  const combatBonus = meta.combatEffectivenessPct;

  const idx = COMPREHENSION_LEVEL_ORDER.indexOf(entry.level);
  const nextLv = idx >= 0 && idx + 1 < COMPREHENSION_LEVEL_ORDER.length ? COMPREHENSION_LEVEL_ORDER[idx + 1] : null;
  const nextMeta = nextLv ? COMPREHENSION_LEVEL_META[nextLv] : null;

  let progressPct = 100;
  let xpIntoLevel = entry.xp;
  let xpNeededForNext: number | null = null;
  if (nextMeta && meta.nextXp !== null) {
    const span = Math.max(1, meta.nextXp - meta.minXp);
    xpIntoLevel = Math.max(0, Number((entry.xp - meta.minXp).toFixed(1)));
    progressPct = Math.max(0, Math.min(100, Math.round((xpIntoLevel / span) * 100)));
    xpNeededForNext = Math.max(0, Number((meta.nextXp - entry.xp).toFixed(1)));
  }

  const unlockHint =
    kind === 'cultivation'
      ? 'Trang bị làm công pháp chủ tu (hoặc phụ tu) rồi tu luyện hoặc bế quan để tích lũy lĩnh ngộ.'
      : 'Trang bị công pháp/bí thuật và thi triển chiêu thức trong chiến đấu thực tế để tích lũy lĩnh ngộ.';

  return {
    entry,
    level: entry.level,
    label: meta.label,
    color: meta.color,
    progressPct,
    xpIntoLevel,
    xpNeededForNext,
    cultivationBonusPct: cultBonus,
    combatEffectivenessPct: combatBonus,
    isVienMan: entry.level === 'vien_man',
    nextLevelLabel: nextMeta?.label ?? null,
    unlockHint,
  };
}

/**
 * Cultivation absorption multiplier from comprehension.
 * STRICT RULE: ONLY `cultivation` techniques gain Qi absorption bonus (+0 / +3% / +7% / +12%).
 * `combat` and `secret_art` ALWAYS return 1.0 here.
 */
export function getTechniqueComprehensionCultivationMult(
  player: PlayerState,
  tech?: TechniqueDef | null
): { mult: number; bonusPct: number; level: TechniqueComprehensionLevel } {
  if (!tech) return { mult: 1, bonusPct: 0, level: 'nhap_mon' };
  const kind = inferTechniqueKind(tech);
  const entry = getTechniqueComprehensionEntry(player, tech.id);
  if (kind !== 'cultivation') {
    return { mult: 1, bonusPct: 0, level: entry.level };
  }
  const bonusPct = COMPREHENSION_LEVEL_META[entry.level].cultivationBonusPct;
  return {
    mult: Number((1 + bonusPct / 100).toFixed(4)),
    bonusPct,
    level: entry.level,
  };
}

/**
 * Combat/skill effectiveness bonus % from technique comprehension (+0 / +2 / +5 / +8%).
 */
export function getTechniqueComprehensionCombatPct(
  player: PlayerState,
  tech?: TechniqueDef | null,
  _skill?: SkillDef | null
): number {
  if (!tech) return 0;
  const entry = getTechniqueComprehensionEntry(player, tech.id);
  return COMPREHENSION_LEVEL_META[entry.level].combatEffectivenessPct;
}

/**
 * Ensures every known technique has an initialized entry in `techniqueComprehension`.
 */
export function ensureTechniqueComprehensionDefaults(player: PlayerState): PlayerState {
  const known = new Set<string>([
    player.activeTechniqueId || 'dan_khi_quyet',
    ...(player.knownTechniqueIds ?? []),
    ...(player.secondaryTechniqueIds ?? []),
    ...(player.activeSecretArtId ? [player.activeSecretArtId] : []),
  ]);
  const current = player.techniqueComprehension ?? {};
  let changed = !player.techniqueComprehension;
  const nextMap: Record<string, TechniqueComprehensionEntry> = {};

  for (const [tid, raw] of Object.entries(current)) {
    nextMap[tid] = normalizeComprehensionEntry(raw);
  }
  for (const tid of known) {
    if (!tid) continue;
    if (!nextMap[tid]) {
      nextMap[tid] = normalizeComprehensionEntry();
      changed = true;
    }
  }
  if (!changed) return player;
  return { ...player, techniqueComprehension: nextMap };
}

/**
 * Grants comprehension XP to a specific known technique, enforcing:
 *   - Must be in knownTechniqueIds (or activeTechniqueId)
 *   - Hard cap at COMPREHENSION_MAX_XP (300)
 *   - Anti-exploit daily cap across real game days (per-day allowance scales if action spans N days)
 */
export function grantTechniqueComprehensionXp(
  player: PlayerState,
  techId: string,
  rawGain: number,
  currentDay: number,
  opts?: {
    daysSpan?: number;
    trainedDaysIncrement?: number;
    combatUsesIncrement?: number;
  }
): {
  player: PlayerState;
  gainedXp: number;
  previousLevel: TechniqueComprehensionLevel;
  nextLevel: TechniqueComprehensionLevel;
  leveledUp: boolean;
} {
  const tech = TECHNIQUE_MAP[techId];
  const isKnown =
    player.activeTechniqueId === techId ||
    player.activeSecretArtId === techId ||
    (player.secondaryTechniqueIds ?? []).includes(techId) ||
    (player.knownTechniqueIds ?? []).includes(techId);

  if (!tech || !isKnown || !Number.isFinite(rawGain) || rawGain <= 0) {
    const existing = getTechniqueComprehensionEntry(player, techId);
    return {
      player,
      gainedXp: 0,
      previousLevel: existing.level,
      nextLevel: existing.level,
      leveledUp: false,
    };
  }

  const prev = getTechniqueComprehensionEntry(player, techId);
  const daysSpan = Math.max(1, Math.round(opts?.daysSpan ?? 1));
  const maxAllowance = MAX_DAILY_COMPREHENSION_XP_PER_TECH * daysSpan;
  const sameDayUsed =
    prev.dailyGainDay !== undefined && currentDay <= prev.dailyGainDay
      ? (prev.dailyGainAmount ?? 0)
      : 0;
  const remainingDailyAllowance = Math.max(0, maxAllowance - sameDayUsed);

  const headroom = Math.max(0, COMPREHENSION_MAX_XP - prev.xp);
  const actualGain = Number(Math.min(rawGain, remainingDailyAllowance, headroom).toFixed(2));
  const nextXp = Number(Math.min(COMPREHENSION_MAX_XP, prev.xp + actualGain).toFixed(2));
  const nextLevel = resolveComprehensionLevel(nextXp);

  const nextEntry: TechniqueComprehensionEntry = {
    xp: nextXp,
    level: nextLevel,
    dailyGainDay: prev.dailyGainDay !== undefined ? Math.max(prev.dailyGainDay, currentDay) : currentDay,
    dailyGainAmount: Number((sameDayUsed + actualGain).toFixed(2)),
    totalDaysTrained: (prev.totalDaysTrained ?? 0) + Math.max(0, opts?.trainedDaysIncrement ?? 0),
    totalCombatUses: (prev.totalCombatUses ?? 0) + Math.max(0, opts?.combatUsesIncrement ?? 0),
  };

  return {
    player: {
      ...player,
      techniqueComprehension: {
        ...(player.techniqueComprehension ?? {}),
        [techId]: nextEntry,
      },
    },
    gainedXp: actualGain,
    previousLevel: prev.level,
    nextLevel,
    leveledUp: nextLevel !== prev.level,
  };
}

/**
 * Grants comprehension XP from real cultivation / seclusion time.
 * Only `cultivation` techniques advance from meditation & seclusion.
 */
export function advanceCultivationComprehension(
  player: PlayerState,
  days: number,
  currentDay: number,
  options?: { seclusionBonusMult?: number }
): {
  player: PlayerState;
  levelUps: Array<{ techId: string; techName: string; from: TechniqueComprehensionLevel; to: TechniqueComprehensionLevel }>;
} {
  if (!Number.isFinite(days) || days <= 0) {
    return { player, levelUps: [] };
  }
  const compStat = Math.max(5, player.stats?.comprehension ?? 10);
  const statFactor = 1 + Math.min(0.45, Math.max(0, (compStat - 10) * 0.012));
  const secMult = Math.max(1, options?.seclusionBonusMult ?? 1);
  const dailyXpBase = 2.2 * statFactor * secMult;

  let nextPlayer = ensureTechniqueComprehensionDefaults(player);
  const levelUps: Array<{
    techId: string;
    techName: string;
    from: TechniqueComprehensionLevel;
    to: TechniqueComprehensionLevel;
  }> = [];

  const activeTech = TECHNIQUE_MAP[nextPlayer.activeTechniqueId];
  if (activeTech && inferTechniqueKind(activeTech) === 'cultivation') {
    const res = grantTechniqueComprehensionXp(
      nextPlayer,
      activeTech.id,
      dailyXpBase * days,
      currentDay,
      { daysSpan: days, trainedDaysIncrement: days }
    );
    nextPlayer = res.player;
    if (res.leveledUp) {
      levelUps.push({
        techId: activeTech.id,
        techName: activeTech.name,
        from: res.previousLevel,
        to: res.nextLevel,
      });
    }
  }

  for (const secId of nextPlayer.secondaryTechniqueIds ?? []) {
    if (!secId || secId === nextPlayer.activeTechniqueId) continue;
    const secTech = TECHNIQUE_MAP[secId];
    if (!secTech || inferTechniqueKind(secTech) !== 'cultivation') continue;
    const res = grantTechniqueComprehensionXp(
      nextPlayer,
      secTech.id,
      dailyXpBase * days * 0.35,
      currentDay,
      { daysSpan: days, trainedDaysIncrement: days }
    );
    nextPlayer = res.player;
    if (res.leveledUp) {
      levelUps.push({
        techId: secTech.id,
        techName: secTech.name,
        from: res.previousLevel,
        to: res.nextLevel,
      });
    }
  }

  return { player: nextPlayer, levelUps };
}

/**
 * Grants comprehension XP from casting a combat skill or winning a real battle.
 * Only `combat` and `secret_art` techniques gain from skill execution; active combat tech
 * also gains insight on victory.
 */
export function advanceCombatTechniqueComprehension(
  player: PlayerState,
  techId: string,
  currentDay: number,
  amount: number,
  isUse = true
): {
  player: PlayerState;
  gainedXp: number;
  leveledUp: boolean;
  techName?: string;
  nextLevel: TechniqueComprehensionLevel;
} {
  const tech = TECHNIQUE_MAP[techId];
  if (!tech) {
    return { player, gainedXp: 0, leveledUp: false, nextLevel: 'nhap_mon' };
  }
  const res = grantTechniqueComprehensionXp(player, techId, amount, currentDay, {
    daysSpan: 1,
    combatUsesIncrement: isUse ? 1 : 0,
  });
  return {
    player: res.player,
    gainedXp: res.gainedXp,
    leveledUp: res.leveledUp,
    techName: tech.name,
    nextLevel: res.nextLevel,
  };
}
