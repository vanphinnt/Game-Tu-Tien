import {
  DAO_FORTUNES,
  DAO_FORTUNE_MAP,
  DAO_FORTUNE_RARITY_WEIGHTS,
  EXP_BASE_ZERO,
  EXP_REALM_RATIO,
  FOUNDATION_PATH_MAP,
  MAJOR_REALM_REQUIREMENTS,
  REALM_POWER_BUDGET,
  SPIRIT_ROOT_QUALITY_META,
  SPIRIT_ROOT_QUALITY_ORDER,
  SUB_STAGE_STEP_EXP,
  SUB_STAGE_STEP_POWER,
  SYNC_TALENT_PHYSIQUE_WEIGHTS,
  SYNC_TALENT_ROOT_WEIGHTS,
  SYNC_TALENT_WEIGHTS,
  TECHNIQUE_TALENT_MOD_MAP,
  getRegionalQiTier,
} from '../data/cultivationOverhaulData';
import {
  ITEM_MAP,
  PERSONALITIES,
  PERSONALITY_MAP,
  PHYSIQUE_MAP,
  REALMS,
  SPIRIT_ROOT_MAP,
  TALENT_MAP,
  TECHNIQUE_MAP,
  getFullRealmName,
} from '../data/gameData';
import {
  TRUC_CO_FOUNDATION_BUNDLES,
  type FoundationBreakthroughBundle,
} from '../data/breakthroughMaterialsData';
import type {
  CombatState,
  CoreStats,
  DaoFortuneChoiceOffer,
  DaoFortuneEffects,
  ElementRootEntry,
  ElementType,
  FoundationPathId,
  LogEntry,
  NpcState,
  PlayerState,
  Rarity,
  RootAptitudeProfile,
  SpiritRootDetail,
  SpiritRootQualityId,
  SubStagePhase,
  TalentModificationRecord,
  WorldState,
} from '../types/game';
import { p4Clamp, p4GetItemQty, p4Log, p4RemoveItem } from './deepCrafting';

// =========================================================================
// 1. DETERMINISTIC PRNG (prevents save/load reroll exploits)
// =========================================================================

export function hashCultivationSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0 || 1;
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T extends { id: string; weight: number }>(
  table: ReadonlyArray<T>,
  rng: () => number
): string {
  const total = table.reduce((s, e) => s + e.weight, 0);
  let r = rng() * total;
  for (const e of table) {
    r -= e.weight;
    if (r <= 0) return e.id;
  }
  return table[0].id;
}

// =========================================================================
// 2. UNIFIED 10 REALMS × 9 SUB-STAGES STRUCTURE & FORMULAS
// =========================================================================

export const MAX_REALM_INDEX = 9; // 0..9 (Luyện Khí → Đăng Tiên)
export const MIN_STAGE = 1;
export const MAX_STAGE = 9;

export function getSubStagePhase(stage: number): SubStagePhase {
  const s = p4Clamp(Math.round(stage), 1, 9);
  if (s <= 3) return 'Sơ kỳ';
  if (s <= 6) return 'Trung kỳ';
  if (s <= 8) return 'Hậu kỳ';
  return 'Đỉnh phong';
}

export function getRealmSubStageInfo(realmIndex: number, stage: number): {
  realmIndex: number;
  stage: number;
  realmName: string;
  shortName: string;
  phase: SubStagePhase;
  fullLabel: string;
  isMajorBottleneck: boolean;
  powerBudget: number;
} {
  const rIdx = p4Clamp(Math.round(realmIndex), 0, MAX_REALM_INDEX);
  const s = p4Clamp(Math.round(stage), 1, 9);
  const realm = REALMS[rIdx] ?? REALMS[0];
  const phase = getSubStagePhase(s);
  return {
    realmIndex: rIdx,
    stage: s,
    realmName: realm.name,
    shortName: realm.shortName,
    phase,
    fullLabel: `${realm.name} · Tầng ${s} (${phase})`,
    isMajorBottleneck: s >= 9,
    powerBudget: getRealmPowerMultiplier(rIdx, s),
  };
}

export interface CultivationProgressSummary {
  realmIndex: number;
  stage: number;
  realmName: string;
  subStageLabel: string;
  fullRealmName: string;
  exp: number;
  expRequired: number;
  pct: number;
  isMajorBottleneck: boolean;
  isPeakReady: boolean;
  isMaxRealm: boolean;
  isAscensionMax: boolean;
}

/**
 * Single source of truth for HUD & panel Cultivation EXP bar state.
 */
export function getCultivationProgressSummary(player: PlayerState): CultivationProgressSummary {
  const rIdx = p4Clamp(Math.round(player.realmIndex), 0, MAX_REALM_INDEX);
  const s = p4Clamp(Math.round(player.stage), 1, 9);
  const realm = REALMS[rIdx] ?? REALMS[0];
  const phase = getSubStagePhase(s);
  const expRequired = getUnifiedExpRequired(rIdx, s);
  const exp = Math.max(0, Math.round(player.exp ?? 0));
  const pct = Math.min(100, Math.round((exp / Math.max(1, expRequired)) * 100));
  const isMaxRealm = rIdx >= MAX_REALM_INDEX && s >= MAX_STAGE;
  const isMajorBottleneck = s >= MAX_STAGE && rIdx < MAX_REALM_INDEX;
  const isPeakReady = isMajorBottleneck && exp >= expRequired;
  const isAscensionMax = isMaxRealm && exp >= expRequired;
  return {
    realmIndex: rIdx,
    stage: s,
    realmName: realm.name,
    subStageLabel: `Tầng ${s} (${phase})`,
    fullRealmName: getFullRealmName(rIdx, s),
    exp,
    expRequired,
    pct,
    isMajorBottleneck,
    isPeakReady,
    isMaxRealm,
    isAscensionMax,
  };
}

/**
 * Unified power budget formula: M(R, s) = M_R * [1 + 0.035 * (s - 1)]
 */
export function getRealmPowerMultiplier(realmIndex: number, stage: number): number {
  const rIdx = p4Clamp(Math.round(realmIndex), 0, MAX_REALM_INDEX);
  const s = p4Clamp(Math.round(stage), 1, 9);
  const mR = REALM_POWER_BUDGET[rIdx] ?? 1;
  return Number((mR * (1 + SUB_STAGE_STEP_POWER * (s - 1))).toFixed(3));
}

/**
 * Unified EXP curve: EXP_required = 100 * 1.55^R * [1 + 0.12 * (s - 1)]
 * (where R is 0-based realmIndex so Luyện Khí = 100 * 1.55^0 = 100)
 */
export function getUnifiedExpRequired(realmIndex: number, stage: number): number {
  const rIdx = p4Clamp(Math.round(realmIndex), 0, MAX_REALM_INDEX);
  const s = p4Clamp(Math.round(stage), 1, 9);
  return Math.max(
    100,
    Math.round(EXP_BASE_ZERO * Math.pow(EXP_REALM_RATIO, rIdx) * (1 + SUB_STAGE_STEP_EXP * (s - 1)))
  );
}

/**
 * Foundation path growth multiplier applied ONCE to realm growth delta, never compounded.
 */
export function getFoundationGrowthMultiplier(path?: FoundationPathId | null): number {
  if (!path) return 1.0;
  return FOUNDATION_PATH_MAP[path]?.growthMultiplier ?? 1.0;
}

/**
 * Compute cumulative growth stats from realmIndex & stage, used for transparent stat breakdown
 * and one-time delta calculations on breakthrough.
 */
export function getTribulationWavesForTargetRealm(targetRealmIndex: number): number {
  if (targetRealmIndex <= 1) return 0; // Trúc Cơ: 0-1 (handled smoothly)
  if (targetRealmIndex === 2) return 2; // Kim Đan
  if (targetRealmIndex === 3) return 3; // Nguyên Anh
  if (targetRealmIndex === 4) return 3; // Hóa Thần
  if (targetRealmIndex === 5) return 4; // Luyện Hư
  if (targetRealmIndex === 6) return 4; // Hợp Thể
  if (targetRealmIndex === 7) return 5; // Đại Thừa
  if (targetRealmIndex === 8) return 9; // Độ Kiếp
  return 9; // Đăng Tiên (special immortal tribulation)
}

/**
 * Diminishing returns for tribulation resistance so players can NEVER reach 100% immunity.
 */
export function getDiminishingTribulationResistPct(rawResistPct: number): number {
  const clean = Math.max(0, rawResistPct);
  if (clean === 0) return 0;
  const dim = (clean / (clean + 55)) * 88;
  return p4Clamp(Math.round(dim), 0, 72);
}

export function getRegionalCultivationMultiplier(qiDensity: number): {
  mult: number;
  label: string;
} {
  return getRegionalQiTier(qiDensity);
}

// =========================================================================
// 3. SYNCHRONIZED DETERMINISTIC TALENT GENERATION (Character Creation)
// =========================================================================

export interface SynchronizedTalentBundle {
  seed: number;
  spiritRootId: string;
  spiritRoots: SpiritRootDetail;
  rootAptitude: RootAptitudeProfile;
  physiqueId: string;
  talentId: string;
  personalityId: string;
  bonusStats: Partial<CoreStats>;
  rarityTier: Rarity;
  rarityScore: number;
  strengths: string[];
  weaknesses: string[];
  cultivationSummary: string;
  combatSummary: string;
}

function qualityFromRootId(spiritRootId: string): SpiritRootQualityId {
  switch (spiritRootId) {
    case 'hon_don_can':
      return 'tien';
    case 'loi_di_can':
    case 'bang_di_can':
    case 'phong_di_can':
      return 'cuc';
    case 'thien_kim_can':
    case 'thien_moc_can':
    case 'thien_thuy_can':
    case 'thien_hoa_can':
    case 'thien_tho_can':
      return 'thuong';
    case 'song_linh_can':
    case 'tho_kim_linh_can':
      return 'trung';
    case 'tam_linh_can':
      return 'ha';
    case 'tu_linh_can':
      return 'tap';
    default:
      return 'phe';
  }
}

export function buildSpiritRootDetail(
  spiritRootId: string,
  rng?: () => number,
  overrides?: { harmonyPct?: number; entries?: ElementRootEntry[]; isMutated?: boolean }
): SpiritRootDetail {
  const def = SPIRIT_ROOT_MAP[spiritRootId] ?? SPIRIT_ROOT_MAP.tam_linh_can;
  const baseQuality = qualityFromRootId(def.id);
  const qIdx = SPIRIT_ROOT_QUALITY_ORDER.indexOf(baseQuality);
  const entries: ElementRootEntry[] =
    overrides?.entries ??
    def.elements.map((el, i) => {
      const variance = rng ? (rng() < 0.2 ? 1 : rng() < 0.35 ? -1 : 0) : 0;
      const entryQIdx = p4Clamp(qIdx + (i === 0 ? 0 : variance), 0, SPIRIT_ROOT_QUALITY_ORDER.length - 1);
      const q = SPIRIT_ROOT_QUALITY_ORDER[entryQIdx];
      const qMeta = SPIRIT_ROOT_QUALITY_META[q];
      const purityVar = rng ? Math.round((rng() - 0.5) * 14) : 0;
      return {
        element: el,
        quality: q,
        purityPct: p4Clamp(qMeta.purityBase + purityVar, 18, 99),
        mutated: el === 'Lôi' || el === 'Băng' || el === 'Phong',
      };
    });

  const defaultHarmony =
    entries.length <= 1
      ? 92
      : entries.length === 2
        ? 76
        : entries.length === 3
          ? 62
          : entries.length === 4
            ? 50
            : def.id === 'hon_don_can'
              ? 88
              : 42;
  const harmonyPct = p4Clamp(
    Math.round(overrides?.harmonyPct ?? defaultHarmony + (rng ? (rng() - 0.5) * 16 : 0)),
    20,
    100
  );

  const avgQIdx =
    entries.reduce((s, e) => s + SPIRIT_ROOT_QUALITY_ORDER.indexOf(e.quality), 0) / Math.max(1, entries.length);
  const overallQuality = SPIRIT_ROOT_QUALITY_ORDER[p4Clamp(Math.round(avgQIdx), 0, SPIRIT_ROOT_QUALITY_ORDER.length - 1)];
  const avgPurity = entries.reduce((s, e) => s + e.purityPct, 0) / Math.max(1, entries.length);

  // Harmony and purity both contribute meaningfully to real cultivation multiplier
  const harmonyFactor = 0.88 + (harmonyPct / 100) * 0.24; // 0.93..1.12
  const purityFactor = 0.92 + (avgPurity / 100) * 0.16; // 0.95..1.08
  const baseMult = Math.max(def.cultivationMult, SPIRIT_ROOT_QUALITY_META[overallQuality].cultMult * 0.92);
  const cultivationMult = Number(p4Clamp(baseMult * harmonyFactor * purityFactor, 0.72, 2.25).toFixed(2));
  const breakthroughBonus = Math.round(
    (def.breakthroughBonus + SPIRIT_ROOT_QUALITY_META[overallQuality].breakthroughBonus) * 0.5 +
      (harmonyPct >= 75 ? 3 : harmonyPct < 45 ? -2 : 0)
  );

  return {
    spiritRootId: def.id,
    entries,
    harmonyPct,
    overallQuality,
    cultivationMult,
    breakthroughBonus: p4Clamp(breakthroughBonus, -8, 18),
    isMutated: overrides?.isMutated ?? entries.some((e) => e.mutated),
  };
}

export function buildRootAptitudeProfile(scoreRaw: number, purityPct = 55): RootAptitudeProfile {
  const score = p4Clamp(Math.round(scoreRaw), 10, 100);
  const tierLabel =
    score >= 90
      ? 'Thiên Tư Tuyệt Thế'
      : score >= 76
        ? 'Thượng Đẳng Căn Cơ'
        : score >= 60
          ? 'Lương Tài Mỹ Chất'
          : score >= 44
            ? 'Trung Bình Chi Tư'
            : 'Bình Phàm Căn Cơ';
  const cultivationPotentialPct = p4Clamp(Math.round(score * 0.85 + purityPct * 0.2), 25, 100);
  const stabilityBonus = Math.floor((score - 50) / 8);
  return {
    score,
    tierLabel,
    purityPct: p4Clamp(Math.round(purityPct), 15, 100),
    cultivationPotentialPct,
    stabilityBonus,
  };
}

export function rollDeterministicTalentBundle(seedInput?: number): SynchronizedTalentBundle {
  const seed = (seedInput !== undefined ? seedInput : Math.floor(Math.random() * 0xffffffff)) >>> 0 || 1;
  const rng = createSeededRng(seed);

  const spiritRootId = pickWeighted(SYNC_TALENT_ROOT_WEIGHTS, rng);
  const physiqueId = pickWeighted(SYNC_TALENT_PHYSIQUE_WEIGHTS, rng);
  const talentId = pickWeighted(SYNC_TALENT_WEIGHTS, rng);
  const personalityId = PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)].id;

  const spiritRoots = buildSpiritRootDetail(spiritRootId, rng);
  const avgPurity =
    spiritRoots.entries.reduce((s, e) => s + e.purityPct, 0) / Math.max(1, spiritRoots.entries.length);

  // Bell-curve root aptitude biased gently by rolled quality (still allows great variance)
  const qIdx = SPIRIT_ROOT_QUALITY_ORDER.indexOf(spiritRoots.overallQuality);
  const baseApt = 32 + qIdx * 6 + Math.round((rng() + rng()) * 20);
  const rootAptitude = buildRootAptitudeProfile(baseApt, avgPurity);

  const bonusStats: Partial<CoreStats> = {
    maxHp: Math.round(rng() * 35),
    maxMp: Math.round(rng() * 25),
    atk: Math.round(rng() * 7),
    def: Math.round(rng() * 6),
    spd: Math.round(rng() * 5),
    spiritSense: Math.round(rng() * 8),
    comprehension: Math.round(rng() * 5),
    rootBone: Math.round(rootAptitude.score / 18),
    luck: Math.round(rng() * 6),
  };
  bonusStats.hp = bonusStats.maxHp;
  bonusStats.mp = bonusStats.maxMp;

  const rootDef = SPIRIT_ROOT_MAP[spiritRootId] ?? SPIRIT_ROOT_MAP.tam_linh_can;
  const physiqueDef = PHYSIQUE_MAP[physiqueId] ?? PHYSIQUE_MAP.pham_the;
  const talentDef = TALENT_MAP[talentId] ?? TALENT_MAP.hoang_co_tam;

  // Calculate unified rarity score across all 12 physiques and 14 talents
  const physBonus =
    physiqueDef.rarity === 'Tiên'
      ? 38
      : physiqueDef.rarity === 'Thiên'
        ? 33
        : physiqueDef.rarity === 'Địa'
          ? 20
          : physiqueDef.rarity === 'Huyền'
            ? 11
            : physiqueDef.rarity === 'Hoàng'
              ? 5
              : 0;
  const talBonus =
    talentDef.rarity === 'Tiên'
      ? 34
      : talentDef.rarity === 'Thiên'
        ? 28
        : talentDef.rarity === 'Địa'
          ? 18
          : talentDef.rarity === 'Huyền'
            ? 10
            : talentDef.rarity === 'Hoàng'
              ? 5
              : 0;
  const rarityScore = Math.round(rootAptitude.score * 0.55 + spiritRoots.cultivationMult * 22 + physBonus + talBonus);
  const rarityTier: Rarity =
    rarityScore >= 145
      ? 'Tiên'
      : rarityScore >= 122
        ? 'Thiên'
        : rarityScore >= 100
          ? 'Địa'
          : rarityScore >= 82
            ? 'Huyền'
            : rarityScore >= 65
              ? 'Hoàng'
              : 'Phàm';

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  if (spiritRoots.cultivationMult >= 1.4) strengths.push(`Tốc độ hấp thu linh khí nhanh (×${spiritRoots.cultivationMult.toFixed(2)})`);
  if (spiritRoots.harmonyPct >= 75) strengths.push(`Độ tương hợp linh căn cao (${spiritRoots.harmonyPct}%)`);
  if (spiritRoots.isMutated) strengths.push('Sở hữu linh căn biến dị, tăng uy lực pháp thuật đặc thù');
  if (physiqueId !== 'pham_the') strengths.push(`Thể chất hiếm ${physiqueDef.name} (HP ×${physiqueDef.hpMult.toFixed(2)}, DEF ×${physiqueDef.defMult.toFixed(2)})`);
  if (talentDef.specialEffectDesc) strengths.push(`Thiên phú ${talentDef.name}: ${talentDef.specialEffectDesc}`);
  if (rootAptitude.score >= 72) strengths.push(`Căn cơ vững chắc (${rootAptitude.score}/100) giúp đột phá thuận lợi`);
  if (strengths.length === 0) strengths.push('Ngũ hành quân bình, ít xung khắc khi chuyển đổi công pháp sơ cấp');

  if (spiritRoots.entries.length >= 4 && spiritRootId !== 'hon_don_can') weaknesses.push('Nhiều hệ tạp linh căn làm phân tán linh khí');
  if (spiritRoots.harmonyPct < 55) weaknesses.push(`Độ tương hợp thấp (${spiritRoots.harmonyPct}%), cần đan dược điều hòa`);
  if (physiqueId === 'pham_the') weaknesses.push('Phàm thể không có cộng thêm hệ số HP/DEF bẩm sinh');
  if (rootAptitude.score < 50) weaknesses.push(`Căn cơ bình thường (${rootAptitude.score}/100), cần cơ duyên tẩy tủy hậu thiên`);
  if (spiritRoots.breakthroughBonus < 0) weaknesses.push(`Trừ ${Math.abs(spiritRoots.breakthroughBonus)}% tỷ lệ đột phá bẩm sinh`);
  if (talentDef.drawbacks?.[0]) weaknesses.push(`${talentDef.name}: ${talentDef.drawbacks[0]}`);
  if (weaknesses.length === 0) weaknesses.push('Thiên tư xuất chúng dễ thu hút ánh nhìn từ cường giả & kiếp số mạnh hơn');

  return {
    seed,
    spiritRootId,
    spiritRoots,
    rootAptitude,
    physiqueId,
    talentId,
    personalityId,
    bonusStats,
    rarityTier,
    rarityScore,
    strengths,
    weaknesses,
    cultivationSummary: `${rootDef.name} (×${spiritRoots.cultivationMult.toFixed(2)}), căn cơ ${rootAptitude.score}/100, tương hợp ${spiritRoots.harmonyPct}%.`,
    combatSummary: `${physiqueDef.name} (HP ×${physiqueDef.hpMult.toFixed(2)}, DEF ×${physiqueDef.defMult.toFixed(2)}), thiên phú ${talentDef.name}.`,
  };
}

// =========================================================================
// 4. SAFE MIGRATION & DEFAULTS (preserves legacy saves without rerolling!)
// =========================================================================

export function ensureCultivationOverhaulDefaults(player: PlayerState): PlayerState {
  const spiritRootId = player.spiritRootId || 'tam_linh_can';
  const seed =
    player.talentGenerationSeed ??
    hashCultivationSeed(`${player.name}|${player.originId}|${spiritRootId}|${player.physiqueId}|${player.talentId}`);

  // Never re-roll existing spiritRootId / physiqueId / talentId / foundationPath!
  const spiritRoots = player.spiritRoots ?? buildSpiritRootDetail(spiritRootId);
  const rootAptitude =
    player.rootAptitude ??
    buildRootAptitudeProfile(
      p4Clamp(45 + (player.stats.rootBone ?? 10) * 1.8, 25, 92),
      spiritRoots.entries.reduce((s, e) => s + e.purityPct, 0) / Math.max(1, spiritRoots.entries.length)
    );

  // Legacy characters already at Trúc Cơ+ get default 'nhan' foundation path so they aren't forced to pick again!
  let foundationPath = player.foundationPath;
  let foundationChosenAt = player.foundationChosenAt;
  if (foundationPath === undefined) {
    if (player.realmIndex >= 1) {
      foundationPath = 'nhan';
      foundationChosenAt = foundationChosenAt ?? 1;
    } else {
      foundationPath = null;
      foundationChosenAt = null;
    }
  }

  return {
    ...player,
    talentGenerationSeed: seed,
    spiritRoots,
    rootAptitude,
    foundationPath,
    foundationChosenAt: foundationChosenAt ?? null,
    pendingFoundationChoice: Boolean(player.pendingFoundationChoice && player.realmIndex === 0),
    meridianStability: player.meridianStability ?? p4Clamp(Math.round(player.foundationStability ?? 85), 10, 100),
    soulStability: player.soulStability ?? p4Clamp(Math.round(player.mindset ?? 75), 10, 100),
    qiPurity: player.qiPurity ?? p4Clamp(Math.round(rootAptitude.purityPct), 15, 100),
    talentModificationHistory: Array.isArray(player.talentModificationHistory) ? player.talentModificationHistory : [],
    talentModCooldownUntilDay: player.talentModCooldownUntilDay ?? 0,
    talentModUsageCounts: player.talentModUsageCounts ? { ...player.talentModUsageCounts } : {},
    daoFortunes: Array.isArray(player.daoFortunes) ? player.daoFortunes : [],
    pendingDaoFortuneOffer: player.pendingDaoFortuneOffer ?? null,
    tribulationHistory: Array.isArray(player.tribulationHistory) ? player.tribulationHistory : [],
    defianceState: player.defianceState ?? {
      usedCount: 0,
      daoScars: 0,
      totalLifespanLost: 0,
      lastUsedDay: -999,
      activeInCurrentCombat: false,
    },
    breakthroughAttemptsAtStage: player.breakthroughAttemptsAtStage
      ? { ...player.breakthroughAttemptsAtStage }
      : {},
  };
}

// =========================================================================
// 5. FOUNDATION PATH (One-Time Choice at Trúc Cơ)
// =========================================================================

export function checkFoundationPathEligibility(
  player: PlayerState,
  pathId: FoundationPathId
): { ok: boolean; reason?: string } {
  const p = ensureCultivationOverhaulDefaults(player);
  if (p.foundationPath !== null && p.foundationPath !== undefined) {
    return {
      ok: false,
      reason: `Ngươi đã đúc thành ${FOUNDATION_PATH_MAP[p.foundationPath].name}, không thể chọn lại đạo cơ.`,
    };
  }
  if (p.realmIndex >= 1) {
    return { ok: false, reason: 'Đạo cơ chỉ được chọn duy nhất một lần khi đột phá Trúc Cơ.' };
  }
  const def = FOUNDATION_PATH_MAP[pathId];
  const stability = p.foundationStability ?? 85;
  const mindset = p.mindset ?? 75;
  if (stability < def.minStability) {
    return { ok: false, reason: `${def.name} yêu cầu độ vững căn cơ ≥ ${def.minStability} (hiện ${Math.round(stability)}).` };
  }
  if (mindset < def.minMindset) {
    return { ok: false, reason: `${def.name} yêu cầu tâm cảnh ≥ ${def.minMindset} (hiện ${Math.round(mindset)}).` };
  }
  if (p.spiritStones < def.minSpiritStones) {
    return { ok: false, reason: `${def.name} cần chuẩn bị ${def.minSpiritStones} linh thạch (hiện ${p.spiritStones}).` };
  }
  return { ok: true };
}

export interface FoundationPathReadiness {
  ok: boolean;
  statsOk: boolean;
  stonesOk: boolean;
  materialsOk: boolean;
  bundle: FoundationBreakthroughBundle;
  ownedStones: number;
  requiredStones: number;
  missingStones: number;
  materialStatuses: Array<{
    itemId: string;
    name: string;
    owned: number;
    required: number;
    ok: boolean;
    sourceText: string;
  }>;
  missingSummary: string[];
  reason?: string;
}

/**
 * Full readiness check for selecting & breaking through with Nhân / Địa / Thiên Đạo Cơ.
 * Checks stats/lock eligibility AND 100% of TRUC_CO_FOUNDATION_BUNDLES stones + materials.
 */
export function checkFoundationPathBreakthroughReadiness(
  player: PlayerState,
  pathId: FoundationPathId
): FoundationPathReadiness {
  const elig = checkFoundationPathEligibility(player, pathId);
  const bundle = TRUC_CO_FOUNDATION_BUNDLES[pathId];
  const ownedStones = Math.max(0, Math.round(player.spiritStones ?? 0));
  const requiredStones = bundle.spiritStones;
  const missingStones = Math.max(0, requiredStones - ownedStones);
  const stonesOk = missingStones === 0;

  const missingSummary: string[] = [];
  if (!stonesOk) {
    missingSummary.push(`${requiredStones.toLocaleString('vi-VN')} LT (thiếu ${missingStones.toLocaleString('vi-VN')})`);
  }

  const materialStatuses = bundle.materials.map((rm) => {
    const owned = p4GetItemQty(player, rm.itemId);
    const def = ITEM_MAP[rm.itemId];
    const name = def?.name ?? rm.itemId;
    const ok = owned >= rm.qty;
    if (!ok) {
      missingSummary.push(`${name} (${owned}/${rm.qty})`);
    }
    const sourceText =
      def?.acquisitionSources?.[0] ??
      (def?.category === 'dan_duoc' ? 'Phường thị / Tông môn / Luyện đan' : 'Boss / Thám hiểm');
    return {
      itemId: rm.itemId,
      name,
      owned,
      required: rm.qty,
      ok,
      sourceText,
    };
  });

  const materialsOk = stonesOk && materialStatuses.every((m) => m.ok);
  const ok = elig.ok && materialsOk;
  let reason = elig.reason;
  if (!reason && !materialsOk) {
    reason = `Thiếu nguyên liệu bắt buộc: ${missingSummary.join(', ')}.`;
  }

  return {
    ok,
    statsOk: elig.ok,
    stonesOk,
    materialsOk,
    bundle,
    ownedStones,
    requiredStones,
    missingStones,
    materialStatuses,
    missingSummary,
    reason,
  };
}

export function lockFoundationPathOnTrucCo(
  player: PlayerState,
  pathId: FoundationPathId,
  day: number,
  options?: { requireMaterials?: boolean }
): { ok: boolean; player: PlayerState; message: string } {
  const p = ensureCultivationOverhaulDefaults(player);
  const elig = checkFoundationPathEligibility(p, pathId);
  if (!elig.ok) {
    return { ok: false, player: p, message: elig.reason ?? 'Không thể chọn đạo cơ này.' };
  }
  if (options?.requireMaterials) {
    const readiness = checkFoundationPathBreakthroughReadiness(p, pathId);
    if (!readiness.ok) {
      return {
        ok: false,
        player: p,
        message: readiness.reason ?? 'Chưa đủ toàn bộ nguyên liệu bắt buộc để xác lập Đạo Cơ này.',
      };
    }
  }
  const def = FOUNDATION_PATH_MAP[pathId];
  const nextPlayer: PlayerState = {
    ...p,
    foundationPath: pathId,
    foundationChosenAt: day,
    pendingFoundationChoice: false,
    spiritStones: Math.max(0, p.spiritStones - def.minSpiritStones),
  };
  return {
    ok: true,
    player: nextPlayer,
    message: `Đã ngưng tụ ${def.name} (${def.difficultyLabel})! Hệ số tăng trưởng cảnh giới: ×${def.growthMultiplier.toFixed(2)}.`,
  };
}

// =========================================================================
// 6. DAO FORTUNE SYSTEM (Milestones: Nguyên Anh 3, Hợp Thể 6, Độ Kiếp 8)
// =========================================================================

export const DAO_FORTUNE_MILESTONES: readonly (3 | 6 | 8)[] = [3, 6, 8] as const;

export function generateDaoFortuneOffer(
  player: PlayerState,
  milestoneRealmIndex: 3 | 6 | 8,
  worldDay: number
): DaoFortuneChoiceOffer {
  const existingOwned = new Set((player.daoFortunes ?? []).map((d) => d.fortuneId));
  const seed = hashCultivationSeed(
    `${player.talentGenerationSeed ?? 1}|dao_fortune|${milestoneRealmIndex}|${worldDay}`
  );
  const rng = createSeededRng(seed);
  const offeredIds: string[] = [];

  for (let i = 0; i < 3; i++) {
    // Roll rarity by weight
    const totalW = Object.values(DAO_FORTUNE_RARITY_WEIGHTS).reduce((a, b) => a + b, 0);
    let r = rng() * totalW;
    let chosenRarity: keyof typeof DAO_FORTUNE_RARITY_WEIGHTS = 'Phàm';
    for (const [rarity, w] of Object.entries(DAO_FORTUNE_RARITY_WEIGHTS) as Array<
      [keyof typeof DAO_FORTUNE_RARITY_WEIGHTS, number]
    >) {
      r -= w;
      if (r <= 0) {
        chosenRarity = rarity;
        break;
      }
    }
    const candidates = DAO_FORTUNES.filter(
      (f) => f.rarity === chosenRarity && !existingOwned.has(f.id) && !offeredIds.includes(f.id)
    );
    const fallback = DAO_FORTUNES.filter((f) => !existingOwned.has(f.id) && !offeredIds.includes(f.id));
    const pool = candidates.length > 0 ? candidates : fallback;
    if (pool.length > 0) {
      offeredIds.push(pool[Math.floor(rng() * pool.length)].id);
    }
  }

  return { milestoneRealmIndex, seed, offeredIds };
}

export function selectDaoFortune(
  player: PlayerState,
  fortuneId: string,
  day: number
): { ok: boolean; player: PlayerState; message: string } {
  const p = ensureCultivationOverhaulDefaults(player);
  const offer = p.pendingDaoFortuneOffer;
  if (!offer) {
    return { ok: false, player: p, message: 'Hiện không có cơ duyên Đạo Vận nào đang chờ lựa chọn.' };
  }
  if (!offer.offeredIds.includes(fortuneId)) {
    return { ok: false, player: p, message: 'Lựa chọn Đạo Vận không nằm trong danh sách cơ duyên hiện tại.' };
  }
  const def = DAO_FORTUNE_MAP[fortuneId];
  if (!def) return { ok: false, player: p, message: 'Đạo Vận không tồn tại.' };

  const nextFortunes = [
    ...(p.daoFortunes ?? []),
    { fortuneId, milestoneRealmIndex: offer.milestoneRealmIndex, chosenDay: day },
  ];
  return {
    ok: true,
    player: {
      ...p,
      daoFortunes: nextFortunes,
      pendingDaoFortuneOffer: null,
    },
    message: `Cảm ngộ Đạo Vận [${def.rarity}] ${def.name}: ${def.gameplayNote}`,
  };
}

export function getDaoFortuneAggregate(player: PlayerState): Required<DaoFortuneEffects> {
  const agg: Required<DaoFortuneEffects> = {
    cultivationPct: 0,
    breakthroughPct: 0,
    atkPct: 0,
    defPct: 0,
    hpPct: 0,
    critPct: 0,
    lifestealPct: 0,
    tribulationResistPct: 0,
    gatherBonusPct: 0,
    luckBonus: 0,
    enlightenmentPct: 0,
    pillEffPct: 0,
    failLossReductionPct: 0,
  };
  for (const entry of player.daoFortunes ?? []) {
    const def = DAO_FORTUNE_MAP[entry.fortuneId];
    if (!def) continue;
    for (const key of Object.keys(agg) as Array<keyof DaoFortuneEffects>) {
      agg[key] += def.effects[key] ?? 0;
    }
  }
  return agg;
}

// =========================================================================
// 7. RARE TALENT MODIFICATION (Items & High-Tier Techniques)
// =========================================================================

function formatTalentSnapshot(p: PlayerState): string {
  const root = p.spiritRoots;
  const apt = p.rootAptitude;
  const phys = PHYSIQUE_MAP[p.physiqueId];
  const qLabel = root ? SPIRIT_ROOT_QUALITY_META[root.overallQuality].label : 'Không rõ';
  return `Căn cơ ${apt?.score ?? 50}/100 · Linh căn ${qLabel} (${root?.entries.length ?? 1} hệ, tương hợp ${root?.harmonyPct ?? 60}%) · ${phys?.name ?? p.physiqueId}`;
}

export function applyTalentModificationItem(
  playerIn: PlayerState,
  world: WorldState,
  logsIn: LogEntry[],
  itemId: string
): { ok: boolean; player: PlayerState; logs: LogEntry[]; message: string; record?: TalentModificationRecord } {
  const item = ITEM_MAP[itemId];
  const meta = item?.talentModMeta;
  if (!item || !meta) {
    return { ok: false, player: playerIn, logs: logsIn, message: 'Vật phẩm này không có công hiệu cải tạo thiên phú.' };
  }
  if (p4GetItemQty(playerIn, itemId) <= 0) {
    return { ok: false, player: playerIn, logs: logsIn, message: `Không có ${item.name} trong túi.` };
  }

  let p = ensureCultivationOverhaulDefaults(playerIn);
  if (p.realmIndex < meta.minRealm) {
    return {
      ok: false,
      player: p,
      logs: logsIn,
      message: `Cần đạt cảnh giới ${REALMS[meta.minRealm]?.name ?? meta.minRealm} mới chịu nổi dược lực ${item.name}.`,
    };
  }
  if (world.day < (p.talentModCooldownUntilDay ?? 0)) {
    const left = (p.talentModCooldownUntilDay ?? 0) - world.day;
    return {
      ok: false,
      player: p,
      logs: logsIn,
      message: `Kinh mạch còn đang điều dưỡng sau lần cải tạo trước (còn ${left} ngày hồi phục).`,
    };
  }
  const used = p.talentModUsageCounts?.[itemId] ?? 0;
  if (used >= meta.maxUses) {
    return {
      ok: false,
      player: p,
      logs: logsIn,
      message: `Đã đạt giới hạn sử dụng tối đa ${meta.maxUses} lần với ${item.name}.`,
    };
  }

  const beforeSummary = formatTalentSnapshot(p);
  const beforeCultMult = p.spiritRoots?.cultivationMult ?? 1;
  const beforePhys = PHYSIQUE_MAP[p.physiqueId];

  // Deterministic roll keyed by player seed + item + usage count (prevents save/load fishing!)
  const rollSeed = hashCultivationSeed(
    `${p.talentGenerationSeed ?? 1}|tmod|${itemId}|${used}|${p.realmIndex}`
  );
  const rng = createSeededRng(rollSeed);
  const successRoll = rng() * 100;
  const successBonus = Math.min(12, Math.floor(((p.mindset ?? 75) - 60) * 0.25));
  const finalRate = p4Clamp(meta.successRatePct + successBonus, 15, 98);
  const succeeded = successRoll <= finalRate;

  // Consume item & set cooldown/usage count
  p = p4RemoveItem(p, itemId, 1);
  p.talentModUsageCounts = { ...(p.talentModUsageCounts ?? {}), [itemId]: used + 1 };
  p.talentModCooldownUntilDay = world.day + meta.cooldownDays;

  const statDeltas: string[] = [];
  const sideNotes: string[] = [];
  if (meta.sideEffectToxin) {
    p.pillToxin = p4Clamp((p.pillToxin ?? 0) + meta.sideEffectToxin, 0, 100);
    sideNotes.push(`+${meta.sideEffectToxin} đan độc`);
  }

  if (succeeded) {
    const curRoot = p.spiritRoots!;
    const curApt = p.rootAptitude!;

    switch (meta.kind) {
      case 'improve_root_aptitude': {
        const gain = meta.aptitudeGain ?? 6;
        const nextScore = p4Clamp(curApt.score + gain, 10, 100);
        const nextPurity = p4Clamp(curApt.purityPct + 4, 15, 100);
        p.rootAptitude = buildRootAptitudeProfile(nextScore, nextPurity);
        p.qiPurity = nextPurity;
        p.stats = { ...p.stats, rootBone: p.stats.rootBone + Math.max(1, Math.floor(gain / 3)) };
        statDeltas.push(`Căn cơ +${nextScore - curApt.score}`, `Tinh thuần +${nextPurity - curApt.purityPct}%`);
        if (meta.sideEffectMeridianLoss) {
          p.meridianStability = p4Clamp((p.meridianStability ?? 85) - Math.round(meta.sideEffectMeridianLoss * 0.5), 10, 100);
        }
        break;
      }
      case 'improve_spirit_root_quality': {
        const steps = meta.qualitySteps ?? 1;
        const entries = curRoot.entries.map((e) => ({ ...e }));
        // Upgrade lowest quality element first
        entries.sort(
          (a, b) => SPIRIT_ROOT_QUALITY_ORDER.indexOf(a.quality) - SPIRIT_ROOT_QUALITY_ORDER.indexOf(b.quality)
        );
        const target = entries[0];
        const prevIdx = SPIRIT_ROOT_QUALITY_ORDER.indexOf(target.quality);
        const nextIdx = p4Clamp(prevIdx + steps, 0, SPIRIT_ROOT_QUALITY_ORDER.length - 1);
        target.quality = SPIRIT_ROOT_QUALITY_ORDER[nextIdx];
        target.purityPct = p4Clamp(target.purityPct + 10, 18, 99);
        p.spiritRoots = buildSpiritRootDetail(curRoot.spiritRootId, undefined, {
          entries,
          harmonyPct: curRoot.harmonyPct,
          isMutated: curRoot.isMutated,
        });
        statDeltas.push(
          `${target.element}: ${SPIRIT_ROOT_QUALITY_META[SPIRIT_ROOT_QUALITY_ORDER[prevIdx]].label} → ${SPIRIT_ROOT_QUALITY_META[target.quality].label}`
        );
        break;
      }
      case 'improve_harmony': {
        const gain = meta.harmonyGain ?? 18;
        const nextHarmony = p4Clamp(curRoot.harmonyPct + gain, 20, 100);
        p.spiritRoots = buildSpiritRootDetail(curRoot.spiritRootId, undefined, {
          entries: curRoot.entries.map((e) => ({ ...e })),
          harmonyPct: nextHarmony,
          isMutated: curRoot.isMutated,
        });
        statDeltas.push(`Độ tương hợp ${curRoot.harmonyPct}% → ${nextHarmony}%`);
        break;
      }
      case 'mutate_spirit_root': {
        const targetEl: ElementType = meta.mutateToElement ?? 'Lôi';
        const entries = curRoot.entries.map((e) => ({ ...e }));
        entries[0] = {
          ...entries[0],
          element: targetEl,
          mutated: true,
          purityPct: p4Clamp(entries[0].purityPct + 12, 30, 99),
          quality:
            SPIRIT_ROOT_QUALITY_ORDER[
              p4Clamp(SPIRIT_ROOT_QUALITY_ORDER.indexOf(entries[0].quality) + 1, 0, SPIRIT_ROOT_QUALITY_ORDER.length - 1)
            ],
        };
        p.spiritRoots = buildSpiritRootDetail(curRoot.spiritRootId, undefined, {
          entries,
          harmonyPct: p4Clamp(curRoot.harmonyPct - 6, 20, 100),
          isMutated: true,
        });
        statDeltas.push(`Biến dị linh căn → ${targetEl} (độ tương hợp -6% tạm thời)`);
        sideNotes.push('Biến dị gây dao động nhẹ kinh mạch');
        break;
      }
      case 'add_spirit_root': {
        const addEl: ElementType = meta.addElement ?? 'Mộc';
        const entries = curRoot.entries.map((e) => ({ ...e }));
        if (!entries.some((e) => e.element === addEl)) {
          entries.push({ element: addEl, quality: 'trung', purityPct: 62 });
        } else {
          entries[0].purityPct = p4Clamp(entries[0].purityPct + 10, 20, 99);
        }
        p.spiritRoots = buildSpiritRootDetail(curRoot.spiritRootId, undefined, {
          entries,
          harmonyPct: p4Clamp(curRoot.harmonyPct - 8, 20, 100),
          isMutated: curRoot.isMutated,
        });
        statDeltas.push(`Bổ sung linh căn ${addEl}`);
        break;
      }
      case 'fuse_spirit_root': {
        const entries = curRoot.entries.map((e) => ({ ...e }));
        entries.sort(
          (a, b) => SPIRIT_ROOT_QUALITY_ORDER.indexOf(b.quality) - SPIRIT_ROOT_QUALITY_ORDER.indexOf(a.quality)
        );
        if (entries.length > 1) {
          entries.pop();
        }
        const prevIdx = SPIRIT_ROOT_QUALITY_ORDER.indexOf(entries[0].quality);
        entries[0].quality = SPIRIT_ROOT_QUALITY_ORDER[p4Clamp(prevIdx + 1, 0, SPIRIT_ROOT_QUALITY_ORDER.length - 1)];
        entries[0].purityPct = p4Clamp(entries[0].purityPct + 12, 25, 99);
        const nextHarmony = p4Clamp(curRoot.harmonyPct + (meta.harmonyGain ?? 15), 20, 100);
        p.spiritRoots = buildSpiritRootDetail(curRoot.spiritRootId, undefined, {
          entries,
          harmonyPct: nextHarmony,
          isMutated: curRoot.isMutated,
        });
        statDeltas.push(`Dung hợp còn ${entries.length} hệ, tương hợp ${nextHarmony}%`);
        break;
      }
      case 'modify_physique':
      case 'awaken_physique': {
        const targetId = meta.targetPhysiqueId ?? 'huyen_thuy_the';
        const nextPhys = PHYSIQUE_MAP[targetId];
        if (nextPhys) {
          const prevHpM = beforePhys?.hpMult ?? 1;
          const prevDefM = beforePhys?.defMult ?? 1;
          p.physiqueId = nextPhys.id;
          p.stats = {
            ...p.stats,
            maxHp: Math.max(80, Math.round((p.stats.maxHp / prevHpM) * nextPhys.hpMult)),
            def: Math.max(5, Math.round((p.stats.def / prevDefM) * nextPhys.defMult)),
            rootBone: p.stats.rootBone + 3,
          };
          p.stats.hp = Math.min(p.stats.hp, p.stats.maxHp);
          statDeltas.push(`Thể chất: ${beforePhys?.name ?? 'Cũ'} → ${nextPhys.name}`);
        }
        break;
      }
      case 'repair_foundation': {
        const rep = meta.repairAmount ?? 26;
        p.foundationStability = p4Clamp((p.foundationStability ?? 85) + rep, 0, 100);
        p.meridianStability = p4Clamp((p.meridianStability ?? 85) + Math.round(rep * 0.9), 0, 100);
        p.soulStability = p4Clamp((p.soulStability ?? 75) + Math.round(rep * 0.75), 0, 100);
        p.injuryLevel = Math.max(0, p.injuryLevel - 1);
        p.weakenedDays = Math.max(0, (p.weakenedDays ?? 0) - 5);
        statDeltas.push(`Căn cơ +${rep}`, `Kinh mạch +${Math.round(rep * 0.9)}`, `Thần hồn +${Math.round(rep * 0.75)}`);
        break;
      }
    }
    if (meta.sideEffectStabilityLoss) {
      p.foundationStability = p4Clamp((p.foundationStability ?? 85) - Math.round(meta.sideEffectStabilityLoss * 0.4), 10, 100);
    }
  } else {
    // Failure side effects
    const stabLoss = meta.sideEffectStabilityLoss ?? 10;
    const merLoss = meta.sideEffectMeridianLoss ?? 10;
    const soulLoss = meta.sideEffectSoulLoss ?? 0;
    const lifeLoss = meta.sideEffectLifespanLoss ?? 0;
    const injGain = meta.sideEffectInjury ?? 1;
    p.foundationStability = p4Clamp((p.foundationStability ?? 85) - stabLoss, 10, 100);
    p.meridianStability = p4Clamp((p.meridianStability ?? 85) - merLoss, 10, 100);
    if (soulLoss > 0) p.soulStability = p4Clamp((p.soulStability ?? 75) - soulLoss, 10, 100);
    if (lifeLoss > 0) p.lifespan = Math.max(p.age + 2, p.lifespan - lifeLoss);
    if (injGain > 0) p.injuryLevel = Math.min(3, p.injuryLevel + injGain);
    p.weakenedDays = Math.min(24, (p.weakenedDays ?? 0) + 5);
    sideNotes.push(`-${stabLoss} căn cơ`, `-${merLoss} kinh mạch`, injGain > 0 ? `+${injGain} thương thế` : '');
    if (lifeLoss > 0) sideNotes.push(`-${lifeLoss} năm thọ nguyên`);
  }

  const afterSummary = formatTalentSnapshot(p);
  const afterCultMult = p.spiritRoots?.cultivationMult ?? 1;
  const afterPhys = PHYSIQUE_MAP[p.physiqueId];

  const record: TalentModificationRecord = {
    day: world.day,
    sourceLabel: item.name,
    kind: meta.kind,
    success: succeeded,
    beforeSummary,
    afterSummary,
    statDeltas,
    cultivationImpact:
      afterCultMult !== beforeCultMult
        ? `Hệ số tu luyện: ×${beforeCultMult.toFixed(2)} → ×${afterCultMult.toFixed(2)}`
        : succeeded
          ? 'Cải thiện nền tảng hấp thu linh khí / ổn định kinh mạch.'
          : 'Tạm thời suy giảm hiệu suất do phản phệ.',
    combatImpact:
      afterPhys?.id !== beforePhys?.id
        ? `HP ×${beforePhys?.hpMult.toFixed(2)}→×${afterPhys?.hpMult.toFixed(2)}, DEF ×${beforePhys?.defMult.toFixed(2)}→×${afterPhys?.defMult.toFixed(2)}`
        : succeeded
          ? 'Giữ nguyên khung thể chất, gia tăng tiềm năng chiến đấu dài hạn.'
          : 'Bị thương / suy yếu tạm thời.',
    sideEffect: sideNotes.filter(Boolean).join(', ') || 'Không có tác dụng phụ nghiêm trọng.',
  };

  p.talentModificationHistory = [record, ...(p.talentModificationHistory ?? [])].slice(0, 25);

  const msg = succeeded
    ? `Cải tạo thành công bằng ${item.name}! (${statDeltas.join(' · ') || 'Căn cơ được củng cố'}).`
    : `Dược lực ${item.name} phản phệ! Thất bại (${sideNotes.filter(Boolean).join(', ')}).`;

  return {
    ok: true,
    player: p,
    logs: p4Log(logsIn, world.day, 'tu_luyen', msg),
    message: msg,
    record,
  };
}

export function applyTechniqueTalentModification(
  playerIn: PlayerState,
  world: WorldState,
  logsIn: LogEntry[],
  techId: string
): { ok: boolean; player: PlayerState; logs: LogEntry[]; message: string; daysCost: number; record?: TalentModificationRecord } {
  const rule = TECHNIQUE_TALENT_MOD_MAP[techId];
  const tech = TECHNIQUE_MAP[techId];
  if (!rule || !tech) {
    return { ok: false, player: playerIn, logs: logsIn, message: 'Công pháp này không có pháp môn cải tạo thiên phú.', daysCost: 0 };
  }
  let p = ensureCultivationOverhaulDefaults(playerIn);
  if (!p.knownTechniqueIds.includes(techId)) {
    return { ok: false, player: p, logs: logsIn, message: `Ngươi chưa lĩnh ngộ ${tech.name}.`, daysCost: 0 };
  }
  if (p.realmIndex < rule.reqRealm) {
    return { ok: false, player: p, logs: logsIn, message: `Cần cảnh giới ${REALMS[rule.reqRealm]?.name ?? rule.reqRealm}.`, daysCost: 0 };
  }
  if ((p.mindset ?? 75) < rule.reqMindset) {
    return { ok: false, player: p, logs: logsIn, message: `Cần tâm cảnh ≥ ${rule.reqMindset}.`, daysCost: 0 };
  }
  if (p.stats.comprehension < rule.reqComprehension) {
    return { ok: false, player: p, logs: logsIn, message: `Cần ngộ tính ≥ ${rule.reqComprehension}.`, daysCost: 0 };
  }
  if (p.spiritStones < rule.stoneCost) {
    return { ok: false, player: p, logs: logsIn, message: `Cần ${rule.stoneCost} linh thạch trợ lực.`, daysCost: 0 };
  }
  if (world.day < (p.talentModCooldownUntilDay ?? 0)) {
    return {
      ok: false,
      player: p,
      logs: logsIn,
      message: `Kinh mạch còn đang hồi phục (còn ${(p.talentModCooldownUntilDay ?? 0) - world.day} ngày).`,
      daysCost: 0,
    };
  }

  const beforeSummary = formatTalentSnapshot(p);
  const seedKey = `tech_${techId}`;
  const used = p.talentModUsageCounts?.[seedKey] ?? 0;
  const rng = createSeededRng(hashCultivationSeed(`${p.talentGenerationSeed ?? 1}|${seedKey}|${used}|${p.realmIndex}`));
  const succeeded = rng() * 100 <= rule.successRatePct;

  p.spiritStones -= rule.stoneCost;
  p.talentModUsageCounts = { ...(p.talentModUsageCounts ?? {}), [seedKey]: used + 1 };
  p.talentModCooldownUntilDay = world.day + rule.cooldownDays;

  const statDeltas: string[] = [];
  if (succeeded) {
    if (rule.aptitudeGain && p.rootAptitude) {
      const nextScore = p4Clamp(p.rootAptitude.score + rule.aptitudeGain, 10, 100);
      const nextPurity = p4Clamp(p.rootAptitude.purityPct + (rule.purityGain ?? 0), 15, 100);
      p.rootAptitude = buildRootAptitudeProfile(nextScore, nextPurity);
      p.qiPurity = nextPurity;
      statDeltas.push(`Căn cơ +${rule.aptitudeGain}`, `Tinh thuần +${rule.purityGain ?? 0}%`);
    }
    if (rule.harmonyGain && p.spiritRoots) {
      const nextH = p4Clamp(p.spiritRoots.harmonyPct + rule.harmonyGain, 20, 100);
      p.spiritRoots = buildSpiritRootDetail(p.spiritRoots.spiritRootId, undefined, {
        entries: p.spiritRoots.entries.map((e) => ({ ...e })),
        harmonyPct: nextH,
        isMutated: p.spiritRoots.isMutated,
      });
      statDeltas.push(`Tương hợp +${rule.harmonyGain}%`);
    }
    if (rule.qualitySteps && p.spiritRoots) {
      const entries = p.spiritRoots.entries.map((e) => ({ ...e }));
      entries.sort((a, b) => SPIRIT_ROOT_QUALITY_ORDER.indexOf(a.quality) - SPIRIT_ROOT_QUALITY_ORDER.indexOf(b.quality));
      const idx = SPIRIT_ROOT_QUALITY_ORDER.indexOf(entries[0].quality);
      entries[0].quality = SPIRIT_ROOT_QUALITY_ORDER[p4Clamp(idx + rule.qualitySteps, 0, SPIRIT_ROOT_QUALITY_ORDER.length - 1)];
      entries[0].purityPct = p4Clamp(entries[0].purityPct + (rule.purityGain ?? 6), 20, 99);
      p.spiritRoots = buildSpiritRootDetail(p.spiritRoots.spiritRootId, undefined, {
        entries,
        harmonyPct: p.spiritRoots.harmonyPct,
        isMutated: p.spiritRoots.isMutated,
      });
      statDeltas.push(`Nâng bậc linh căn ${entries[0].element}`);
    }
  } else {
    p.meridianStability = p4Clamp((p.meridianStability ?? 85) - 10, 10, 100);
    p.foundationStability = p4Clamp((p.foundationStability ?? 85) - 8, 10, 100);
    p.injuryLevel = Math.min(3, p.injuryLevel + 1);
  }

  const afterSummary = formatTalentSnapshot(p);
  const record: TalentModificationRecord = {
    day: world.day,
    sourceLabel: tech.name,
    kind: rule.kind,
    success: succeeded,
    beforeSummary,
    afterSummary,
    statDeltas,
    cultivationImpact: succeeded ? 'Tối ưu hóa kinh mạch qua công pháp.' : 'Kinh mạch tổn thương nhẹ do vận công lệch lạc.',
    combatImpact: succeeded ? 'Gia tăng độ tinh thuần chân nguyên.' : 'Cần tịnh dưỡng trước khi xung kích.',
    sideEffect: succeeded ? `Tiêu hao ${rule.requiredDays} ngày & ${rule.stoneCost} LT.` : 'Thất bại: -10 kinh mạch, -8 căn cơ, +1 thương thế.',
  };
  p.talentModificationHistory = [record, ...(p.talentModificationHistory ?? [])].slice(0, 25);

  const msg = succeeded
    ? `Vận chuyển ${tech.name} thành công cải tạo thiên phú (${statDeltas.join(' · ')})!`
    : `Vận chuyển ${tech.name} cải tạo thất bại, kinh mạch chấn động.`;
  return {
    ok: true,
    player: p,
    logs: p4Log(logsIn, world.day, 'tu_luyen', msg),
    message: msg,
    daysCost: rule.requiredDays,
    record,
  };
}

// =========================================================================
// 8. DETERMINISTIC BREAKTHROUGH ROLL (prevents save/load fishing)
// =========================================================================

export function getDeterministicBreakthroughRoll(player: PlayerState): number {
  const attemptKey = `r${player.realmIndex}_s${player.stage}`;
  const attemptNum = player.breakthroughAttemptsAtStage?.[attemptKey] ?? 0;
  const seed = hashCultivationSeed(
    `${player.talentGenerationSeed ?? 1}|bt|${attemptKey}|${attemptNum}|${Math.round(player.foundationStability ?? 85)}|${Math.round(player.mindset ?? 75)}`
  );
  return createSeededRng(seed)() * 100;
}

export function incrementBreakthroughAttemptCount(player: PlayerState): PlayerState {
  const attemptKey = `r${player.realmIndex}_s${player.stage}`;
  const prev = player.breakthroughAttemptsAtStage ?? {};
  return {
    ...player,
    breakthroughAttemptsAtStage: {
      ...prev,
      [attemptKey]: (prev[attemptKey] ?? 0) + 1,
    },
  };
}

export function getMajorRealmRequirementChecklist(
  player: PlayerState,
  targetRealmIndex: number,
  effStats: CoreStats
): Array<{ label: string; ok: boolean; detail: string }> {
  const reqDef = MAJOR_REALM_REQUIREMENTS[targetRealmIndex];
  if (!reqDef) return [];
  const checks: Array<{ label: string; ok: boolean; detail: string }> = [
    {
      label: 'Độ vững căn cơ',
      ok: (player.foundationStability ?? 85) >= reqDef.minStability,
      detail: `${Math.round(player.foundationStability ?? 85)}/${reqDef.minStability}`,
    },
    {
      label: 'Tâm cảnh / Đạo tâm',
      ok: (player.mindset ?? 75) >= reqDef.minMindset,
      detail: `${Math.round(player.mindset ?? 75)}/${reqDef.minMindset}`,
    },
    {
      label: 'Thần thức cảnh giới',
      ok: effStats.spiritSense >= reqDef.minSpiritSense,
      detail: `${effStats.spiritSense}/${reqDef.minSpiritSense}`,
    },
  ];
  if (reqDef.minEnlightenment > 0) {
    checks.push({
      label: 'Ngộ Đạo',
      ok: (player.enlightenment ?? 0) >= reqDef.minEnlightenment,
      detail: `${player.enlightenment ?? 0}/${reqDef.minEnlightenment}`,
    });
  }
  if (reqDef.requiresCaveOrFormation) {
    const hasCaveOrForm =
      player.cave?.status !== 'none' || (player.deployedFormations?.length ?? 0) > 0;
    checks.push({
      label: 'Động phủ / Trận pháp hộ kiếp',
      ok: hasCaveOrForm,
      detail: hasCaveOrForm ? 'Đã chuẩn bị' : 'Khuyến nghị bố trí',
    });
  }
  return checks;
}

// =========================================================================
// 9. NGHỊCH THIÊN (Strict Emergency Survival Mechanic ONLY)
// =========================================================================

export interface DefianceCheckOptions {
  /** Predicted incoming damage from the next/current enemy strike. */
  predictedIncomingDamage?: number;
  /** True when intercepting an already-calculated lethal blow before HP hits 0. */
  isLethalHit?: boolean;
  /** True when evaluating during a lethal DoT or counter strike. */
  isFatalTick?: boolean;
}

export interface DefianceCheckResult {
  allowed: boolean;
  reason?: string;
  triggerReason?: string;
  missingConditions: string[];
  estimatedLifespanCost: number;
}

const SEVERE_DEBUFF_IDS = new Set([
  'burn',
  'poison',
  'stun',
  'freeze',
  'armor_break',
  'heavy_wound',
  'heal_ban',
]);

export function estimateDefianceLifespanCost(player: PlayerState, combat: CombatState | null | undefined): number {
  const usedCount = player.defianceState?.usedCount ?? 0;
  const stackMult = 1 + usedCount * 0.25;
  return Math.round(3 * stackMult + (combat?.isTribulation ? 2 : 0));
}

export function canActivateDefiance(
  player: PlayerState,
  combat: CombatState | null | undefined,
  effMaxHp: number,
  options?: DefianceCheckOptions
): DefianceCheckResult {
  const missingConditions: string[] = [];
  const estimatedLifespanCost = estimateDefianceLifespanCost(player, combat);

  if (!combat || combat.finished) {
    return {
      allowed: false,
      reason: 'Chỉ kích hoạt được trong trận chiến đang diễn ra.',
      missingConditions: ['Cần đang trong trận chiến chưa kết thúc'],
      estimatedLifespanCost,
    };
  }
  const defState = player.defianceState;
  if (defState?.activeInCurrentCombat) {
    return {
      allowed: false,
      reason: 'Mỗi trận chiến chỉ có thể Nghịch Thiên một lần.',
      missingConditions: ['Đã sử dụng Nghịch Thiên trong trận này'],
      estimatedLifespanCost,
    };
  }
  if (combat.isSpar) {
    return {
      allowed: false,
      reason: 'Tỷ thí giao hữu không gây tử vong, Nghịch Thiên sẽ không kích hoạt.',
      missingConditions: ['Không phải trận chiến sinh tử'],
      estimatedLifespanCost,
    };
  }

  const remainingLifespan = player.lifespan - player.age;
  if (remainingLifespan <= estimatedLifespanCost) {
    missingConditions.push(`Thọ nguyên còn lại (${Math.max(0, Math.round(remainingLifespan))} năm) không đủ trả giá (${estimatedLifespanCost} năm)`);
  }

  const safeMaxHp = Math.max(1, effMaxHp);
  const hpRatio = player.stats.hp / safeMaxHp;
  const isTribulation = Boolean(combat.isTribulation);
  const isOverTierEnemy = combat.enemyRealmIndex >= player.realmIndex + 1;
  const isBoss = Boolean(combat.isBossFight);
  const isLethalThreat =
    Boolean(options?.isLethalHit) ||
    Boolean(options?.isFatalTick) ||
    (options?.predictedIncomingDamage !== undefined && options.predictedIncomingDamage >= player.stats.hp);
  const hasSevereDebuff = (combat.playerStatuses ?? []).some(
    (s) => !s.isBuff && s.turns > 0 && SEVERE_DEBUFF_IDS.has(s.id)
  );

  // Qualifying high-stakes encounters
  if (!isTribulation && !isOverTierEnemy && !isBoss) {
    missingConditions.push('Chỉ mở khi độ Thiên Kiếp, đối đầu Boss hoặc cường địch vượt cấp');
  }

  // Genuine life-or-death trigger evaluation
  let triggerReason: string | undefined;
  if (isLethalThreat) {
    triggerReason = options?.isFatalTick
      ? 'Trạng thái bất lợi sắp lấy mạng'
      : 'Phát hiện đòn chí mạng từ kẻ địch';
  } else if (hpRatio <= 0.30) {
    triggerReason = `Sinh mệnh nguy cấp (HP ${Math.round(hpRatio * 100)}% ≤ 30%)`;
  } else if ((isBoss || isOverTierEnemy || isTribulation) && hasSevereDebuff && hpRatio <= 0.45) {
    triggerReason = `Trúng hiệu ứng nguy hiểm khi HP thấp (${Math.round(hpRatio * 100)}%) trước cường địch`;
  } else {
    missingConditions.push(`Chưa tới ngưỡng sinh tử (HP ${Math.round(hpRatio * 100)}% > 30% và chưa có đòn chí mạng)`);
  }

  if (missingConditions.length > 0) {
    return {
      allowed: false,
      reason: missingConditions[0],
      missingConditions,
      estimatedLifespanCost,
    };
  }

  return {
    allowed: true,
    triggerReason: triggerReason ?? 'Nguy cơ sinh tử',
    missingConditions: [],
    estimatedLifespanCost,
  };
}

export function applyDefianceEmergency(
  playerIn: PlayerState,
  combatIn: CombatState,
  world: WorldState,
  logsIn: LogEntry[],
  effMaxHp: number,
  options?: DefianceCheckOptions
): { ok: boolean; player: PlayerState; combat: CombatState; logs: LogEntry[]; message: string; triggerReason?: string } {
  const check = canActivateDefiance(playerIn, combatIn, effMaxHp, options);
  if (!check.allowed) {
    return {
      ok: false,
      player: playerIn,
      combat: combatIn,
      logs: logsIn,
      message: check.reason ?? 'Chưa thể kích hoạt Nghịch Thiên.',
    };
  }

  const p = ensureCultivationOverhaulDefaults(playerIn);
  const curDef = p.defianceState!;
  const stackMult = 1 + curDef.usedCount * 0.25;
  const lifespanLoss = check.estimatedLifespanCost;
  const stabilityLoss = Math.min(28, Math.round(12 * stackMult));
  const mindsetLoss = Math.min(22, Math.round(10 * stackMult));
  const karmaShift = -12;

  const healTarget = Math.max(1, Math.round(effMaxHp * 0.42));
  const nextPlayer: PlayerState = {
    ...p,
    lifespan: Math.max(p.age + 1, p.lifespan - lifespanLoss),
    foundationStability: p4Clamp((p.foundationStability ?? 85) - stabilityLoss, 10, 100),
    meridianStability: p4Clamp((p.meridianStability ?? 85) - Math.round(stabilityLoss * 0.9), 10, 100),
    mindset: p4Clamp((p.mindset ?? 75) - mindsetLoss, 10, 100),
    karma: p.karma + karmaShift,
    stats: {
      ...p.stats,
      hp: Math.max(p.stats.hp, healTarget),
    },
    defianceState: {
      usedCount: curDef.usedCount + 1,
      daoScars: curDef.daoScars + 1,
      totalLifespanLost: curDef.totalLifespanLost + lifespanLoss,
      lastUsedDay: world.day,
      activeInCurrentCombat: true,
    },
  };

  // Cleanse up to 2 debuffs (keep buffs + existing heart_demon) and grant properly scaled survival buffs.
  // NOTE: combatCore uses fractional units for atk_up (0.65 = +65%) and shield (0.45 = 45% DR),
  // and percentage points for crit_up (20 = +20% crit).
  let clearedCount = 0;
  const cleanedStatuses = combatIn.playerStatuses.filter((s) => {
    if (s.isBuff || s.id === 'heart_demon') return true;
    if (clearedCount < 2) {
      clearedCount += 1;
      return false;
    }
    return true;
  }).slice(0, 6);

  const burstStatuses = [
    ...cleanedStatuses.filter((s) => s.id !== 'atk_up' && s.id !== 'shield' && s.id !== 'cc_immune' && s.id !== 'crit_up'),
    { id: 'atk_up' as const, name: 'Nghịch Thiên Bộc Phát', turns: 3, value: 0.65, isBuff: true },
    { id: 'shield' as const, name: 'Nghịch Thiên Hộ Thuẫn', turns: 2, value: 0.45, isBuff: true },
    { id: 'cc_immune' as const, name: 'Bất Khuất Đạo Ý', turns: 1, value: 1, isBuff: true },
    { id: 'crit_up' as const, name: 'Phá Trận Phản Kích', turns: 2, value: 20, isBuff: true },
    { id: 'heart_demon' as const, name: 'Đạo Ngân Phản Phệ', turns: 2, value: 0.03, isBuff: false },
  ];

  const triggerLabel = check.triggerReason ?? 'Nguy cơ sinh tử';
  const msg = `[NGHỊCH THIÊN] (${triggerLabel}) Hồi HP lên ${healTarget}/${effMaxHp}, Hộ Thuẫn giảm 45% ST (2 lượt), +65% công kích (3 lượt), +20% chí mạng, miễn khống chế (1 lượt)${clearedCount > 0 ? `, giải ${clearedCount} hiệu ứng xấu` : ''}! Đổi lấy: +1 Đạo Ngân, -${lifespanLoss} năm thọ nguyên, -${stabilityLoss} căn cơ, -12 nhân quả.`;
  const nextCombat: CombatState = {
    ...combatIn,
    playerStatuses: burstStatuses,
    logs: [
      ...combatIn.logs,
      { turn: combatIn.turn, actor: 'system', text: msg, kind: 'crit' },
    ],
  };

  return {
    ok: true,
    player: nextPlayer,
    combat: nextCombat,
    logs: p4Log(logsIn, world.day, 'thien_kiep', msg),
    message: msg,
    triggerReason: triggerLabel,
  };
}

// =========================================================================
// 10. NPC UNIFIED CULTIVATION DEFAULTS (deterministic, never rerolled!)
// =========================================================================

export function ensureNpcCultivationDefaults(npc: NpcState): NpcState {
  if (
    npc.rootAptitudeScore !== undefined &&
    npc.spiritRootId !== undefined &&
    npc.physiqueId !== undefined &&
    npc.growthPotential !== undefined &&
    (npc.realmIndex < 1 || npc.foundationPath !== undefined)
  ) {
    return npc;
  }
  const seed = hashCultivationSeed(`npc|${npc.id}|${npc.name}`);
  const rng = createSeededRng(seed);
  const spiritRootId = npc.spiritRootId ?? pickWeighted(SYNC_TALENT_ROOT_WEIGHTS, rng);
  const physiqueId = npc.physiqueId ?? pickWeighted(SYNC_TALENT_PHYSIQUE_WEIGHTS, rng);
  const rootAptitudeScore = npc.rootAptitudeScore ?? p4Clamp(36 + Math.round((rng() + rng()) * 28) + npc.realmIndex * 3, 25, 96);
  const growthPotential = npc.growthPotential ?? Number((0.85 + rootAptitudeScore * 0.0045).toFixed(2));
  let foundationPath: FoundationPathId | null = npc.foundationPath ?? null;
  if (npc.realmIndex >= 1 && !foundationPath) {
    const r = rng();
    foundationPath = r < 0.08 && rootAptitudeScore >= 75 ? 'thien' : r < 0.36 ? 'dia' : 'nhan';
  }
  return {
    ...npc,
    spiritRootId,
    physiqueId,
    rootAptitudeScore,
    growthPotential,
    foundationPath,
  };
}

export function computeNpcUnifiedCombatPower(npcIn: NpcState): number {
  const npc = ensureNpcCultivationDefaults(npcIn);
  const m = getRealmPowerMultiplier(npc.realmIndex, npc.stage);
  const fMult = getFoundationGrowthMultiplier(npc.foundationPath);
  const phys = PHYSIQUE_MAP[npc.physiqueId ?? 'pham_the'];
  const hp = Math.round(m * 165 * fMult * (phys?.hpMult ?? 1));
  const mp = Math.round(m * 95 * fMult);
  const atk = Math.round(m * 24 * fMult);
  const def = Math.round(m * 16 * fMult * (phys?.defMult ?? 1));
  const spd = Math.round(12 + npc.realmIndex * 18 + npc.stage * 2);
  const sense = Math.round(18 + npc.realmIndex * 24 + npc.stage * 3);
  return Math.max(
    10,
    Math.round(atk * 4.2 + spd * 1.4 + def * 3.8 + hp * 0.55 + mp * 0.25 + sense * 2.2)
  );
}
