import { getQualityMeta } from '../../data/items/itemQualityConfig';
import { getRequiredRealmForItem } from '../../data/tierSystem';
import type { CombatState, ItemDef, ItemQuality, PillPrimaryGroup, PlayerState, StatusEffect } from '../../types/game';
import type { PillBacklashEffect, PillBacklashSeverity, UnifiedItemQuality } from '../../types/item';
import { resolveEffectiveGradeAndQuality } from './itemStats';

export const PILL_BACKLASH_CONFIG = {
  maxSlowdownPct: 60,
  minCultivationMult: 0.35,
  realmMismatchToxinMult: 1.45,
  toxinThresholds: {
    potencyPenalty: 55,
    cultivationPenalty: 60,
    heartDemonRisk: 70,
    hardBlock: 95,
    cap: 100,
  },
  slowdownPctBySeverity: {
    none: 0,
    light: 12,
    medium: 20,
    heavy: 30,
  },
  slowdownDaysBySeverity: {
    none: 0,
    light: 2,
    medium: 4,
    heavy: 7,
  },
} as const;

export function getPillPrimaryGroup(item: ItemDef): PillPrimaryGroup {
  if (item.pillMeta?.primaryGroup) return item.pillMeta.primaryGroup;
  if (item.pillMeta?.group === 'dot_pha' || Boolean(item.consumable?.breakthroughBonus)) return 'breakthrough';
  if (item.pillMeta?.group === 'tu_luyen' || Boolean(item.consumable?.exp)) return 'cultivation';
  if (
    item.pillMeta?.group === 'hoi_hp' ||
    item.pillMeta?.group === 'hoi_mp' ||
    item.pillMeta?.group === 'hoi_thuong' ||
    item.pillMeta?.group === 'giai_doc'
  ) {
    return 'recovery';
  }
  if (item.pillMeta || item.talentModMeta || item.consumable?.lifespan) return 'support';
  return 'recovery';
}

export function isBreakthroughAidPill(item: ItemDef): boolean {
  if (item.category !== 'dan_duoc') return false;
  return (
    item.pillMeta?.primaryGroup === 'breakthrough' ||
    item.pillMeta?.group === 'dot_pha' ||
    Boolean(item.consumable?.breakthroughBonus)
  );
}

export function isDetoxPill(item: ItemDef): boolean {
  return (
    item.pillMeta?.group === 'giai_doc' ||
    (item.pillMeta?.detoxAmount ?? 0) > 0 ||
    item.id === 'thanh_doc_dan'
  );
}

export function isFoundationGuardPill(item: ItemDef): boolean {
  return item.id === 'co_ban_dan';
}

export function getPillBaseToxin(item: ItemDef): number {
  if (item.category !== 'dan_duoc') return 0;
  // Stage 11.4: breakthrough aid pills strictly generate 0 toxin.
  if (isBreakthroughAidPill(item) || isDetoxPill(item) || isFoundationGuardPill(item) || item.pillMeta?.noToxin) {
    return 0;
  }
  if (typeof item.pillMeta?.toxinGain === 'number') {
    return Math.max(0, item.pillMeta.toxinGain);
  }
  const c = item.consumable;
  if (!c) return 4;
  if (c.lifespan) return 10;
  if (c.exp) return 8;
  return 4;
}

export function getPillQualityToxinMult(
  item: Pick<ItemDef, 'grade' | 'quality' | 'subGrade' | 'equipmentQuality9' | 'rarity' | 'minRealm'>,
  chosenQuality?: UnifiedItemQuality | ItemQuality
): number {
  // Extreme / Cực phẩm / Hoàn mỹ pills always generate strictly 0 new toxin (even on pham-grade pills).
  if (chosenQuality === 'extreme' || chosenQuality === 'cuc_pham' || chosenQuality === 'hoan_my') {
    return 0;
  }
  const { quality } = resolveEffectiveGradeAndQuality(item, chosenQuality);
  return getQualityMeta(quality).toxinMult;
}

/**
 * Unified pill toxin formula:
 * baseToxin * qualityToxinMult * realmMismatchMult * pillSpecificMult * (1 - furnaceReductionPct/100)
 * - `extreme` (`cuc_pham`) quality has toxinMult = 0 -> returns exactly 0 (never Math.max(1, ...)).
 * - Does NOT clear pre-existing `player.pillToxin`.
 */
export function computePillToxinGain(
  player: PlayerState,
  item: ItemDef,
  chosenQuality?: UnifiedItemQuality | ItemQuality,
  furnaceToxinReducePct = 0
): number {
  if (item.category !== 'dan_duoc') return 0;
  const baseToxin = getPillBaseToxin(item);
  if (baseToxin <= 0) return 0;

  const qualityMult = getPillQualityToxinMult(item, chosenQuality);
  if (qualityMult <= 0) return 0;

  const reqRealm = getRequiredRealmForItem(item);
  const realmDelta = Math.max(0, reqRealm - player.realmIndex);
  const realmMismatchMult = realmDelta >= 1 ? PILL_BACKLASH_CONFIG.realmMismatchToxinMult : 1.0;

  let pillSpecificMult = 1.0;
  if (item.pillMeta?.group === 'dot_pha' || item.pillMeta?.group === 'thien_kiep') {
    pillSpecificMult = 1.1;
  } else if (item.pillMeta?.group === 'hoi_hp' || item.pillMeta?.group === 'hoi_mp') {
    pillSpecificMult = 0.85;
  }

  const furnaceFactor = Math.max(0.25, 1 - Math.max(0, Math.min(75, furnaceToxinReducePct)) / 100);
  const raw = baseToxin * qualityMult * realmMismatchMult * pillSpecificMult * furnaceFactor;
  return Math.max(0, Math.min(PILL_BACKLASH_CONFIG.toxinThresholds.cap, Math.round(raw)));
}

/**
 * Over-realm (+1 major realm) pill backlash computation.
 * Triggers EVEN WHEN pill quality is `extreme` (`Cực phẩm`).
 */
export function getPillBacklash(
  player: PlayerState,
  item: ItemDef
): PillBacklashEffect {
  const noBacklash: PillBacklashEffect = {
    severity: 'none',
    realmDelta: 0,
    hpLossPct: 0,
    mpLossPct: 0,
    stabilityLoss: 0,
    meridianLoss: 0,
    cultivationSlowdownDays: 0,
    sealTurns: 0,
    heartDemonRiskPct: 0,
    summary: 'Không có phản phệ vượt cảnh.',
    bypassesExtremeQuality: true,
  };

  if (item.category !== 'dan_duoc') return noBacklash;
  // Stage 11.4: breakthrough aid pills have ZERO side effects and ZERO backlash.
  if (isBreakthroughAidPill(item)) return noBacklash;
  const reqRealm = getRequiredRealmForItem(item);
  const realmDelta = reqRealm - player.realmIndex;
  if (realmDelta <= 0) return noBacklash;

  const c = item.consumable;
  const g = item.pillMeta?.group;

  let severity: PillBacklashSeverity = 'light';
  if (
    realmDelta >= 2 ||
    g === 'dot_pha' ||
    g === 'thien_kiep' ||
    g === 'dac_biet' ||
    Boolean(c?.breakthroughBonus) ||
    Boolean(c?.lifespan) ||
    Boolean(item.talentModMeta)
  ) {
    severity = 'heavy';
  } else if (
    g === 'tu_luyen' ||
    g === 'ngo_tinh' ||
    g === 'chien_dau' ||
    g === 'hoi_thuong' ||
    g === 'can_cot' ||
    Boolean(c?.exp)
  ) {
    severity = 'medium';
  }

  const rootBoneMitigation =
    player.stats.rootBone >= 45 && (player.foundationStability ?? 85) >= 85 ? 0.85 : 1.0;

  if (severity === 'light') {
    const hpLossPct = Math.max(4, Math.round(6 * rootBoneMitigation));
    const mpLossPct = Math.max(5, Math.round(8 * rootBoneMitigation));
    const stabilityLoss = Math.max(3, Math.round(4 * rootBoneMitigation));
    const meridianLoss = Math.max(2, Math.round(3 * rootBoneMitigation));
    return {
      severity: 'light',
      realmDelta,
      hpLossPct,
      mpLossPct,
      stabilityLoss,
      meridianLoss,
      cultivationSlowdownDays: PILL_BACKLASH_CONFIG.slowdownDaysBySeverity.light,
      sealTurns: 0,
      heartDemonRiskPct: 6,
      summary: `Phản phệ vượt cảnh nhẹ: -${hpLossPct}% HP, -${mpLossPct}% MP, -${stabilityLoss} Căn cơ, chậm tu luyện ${PILL_BACKLASH_CONFIG.slowdownDaysBySeverity.light} ngày (áp dụng kể cả Cực phẩm).`,
      bypassesExtremeQuality: true,
    };
  }

  if (severity === 'medium') {
    const hpLossPct = Math.max(9, Math.round(14 * rootBoneMitigation));
    const mpLossPct = Math.max(12, Math.round(18 * rootBoneMitigation));
    const stabilityLoss = Math.max(6, Math.round(9 * rootBoneMitigation));
    const meridianLoss = Math.max(5, Math.round(7 * rootBoneMitigation));
    return {
      severity: 'medium',
      realmDelta,
      hpLossPct,
      mpLossPct,
      stabilityLoss,
      meridianLoss,
      cultivationSlowdownDays: PILL_BACKLASH_CONFIG.slowdownDaysBySeverity.medium,
      sealTurns: 1,
      heartDemonRiskPct: 15,
      summary: `Phản phệ vượt cảnh vừa: -${hpLossPct}% HP, -${mpLossPct}% MP, -${stabilityLoss} Căn cơ, -${meridianLoss} Kinh mạch, chậm tu luyện ${PILL_BACKLASH_CONFIG.slowdownDaysBySeverity.medium} ngày (kể cả Cực phẩm).`,
      bypassesExtremeQuality: true,
    };
  }

  const hpLossPct = Math.max(15, Math.round(22 * rootBoneMitigation));
  const mpLossPct = Math.max(18, Math.round(26 * rootBoneMitigation));
  const stabilityLoss = Math.max(10, Math.round(15 * rootBoneMitigation));
  const meridianLoss = Math.max(8, Math.round(12 * rootBoneMitigation));
  return {
    severity: 'heavy',
    realmDelta,
    hpLossPct,
    mpLossPct,
    stabilityLoss,
    meridianLoss,
    cultivationSlowdownDays: PILL_BACKLASH_CONFIG.slowdownDaysBySeverity.heavy,
    sealTurns: 2,
    heartDemonRiskPct: 30,
    summary: `Phản phệ vượt cảnh nặng: -${hpLossPct}% HP, -${mpLossPct}% MP, -${stabilityLoss} Căn cơ, -${meridianLoss} Kinh mạch, chậm tu luyện ${PILL_BACKLASH_CONFIG.slowdownDaysBySeverity.heavy} ngày & nguy cơ Tâm Ma (kể cả Cực phẩm).`,
    bypassesExtremeQuality: true,
  };
}

export function applyPillBacklashEffects(
  player: PlayerState,
  backlash: PillBacklashEffect,
  maxHp: number,
  maxMp: number,
  combat?: CombatState | null
): {
  player: PlayerState;
  combat?: CombatState | null;
  note: string | null;
  triggerHeartDemonCheck: boolean;
} {
  if (backlash.severity === 'none') {
    return { player, combat, note: null, triggerHeartDemonCheck: false };
  }

  const hpLoss = Math.max(1, Math.round((Math.max(10, maxHp) * backlash.hpLossPct) / 100));
  const mpLoss = Math.max(1, Math.round((Math.max(10, maxMp) * backlash.mpLossPct) / 100));

  const nextHp = Math.max(1, player.stats.hp - hpLoss);
  const nextMp = Math.max(0, player.stats.mp - mpLoss);
  const nextStab = Math.max(0, (player.foundationStability ?? 85) - backlash.stabilityLoss);
  const nextMeridian = Math.max(0, (player.meridianStability ?? 85) - backlash.meridianLoss);
  const nextSlowDays = Math.max(player.overRealmPillSlowdownDays ?? 0, backlash.cultivationSlowdownDays);
  const nextSlowPct = Math.min(
    PILL_BACKLASH_CONFIG.maxSlowdownPct,
    PILL_BACKLASH_CONFIG.slowdownPctBySeverity[backlash.severity]
  );

  const nextPlayer: PlayerState = {
    ...player,
    stats: {
      ...player.stats,
      hp: nextHp,
      mp: nextMp,
    },
    foundationStability: nextStab,
    meridianStability: nextMeridian,
    overRealmPillSlowdownDays: nextSlowDays,
    overRealmPillSlowdownPct: Math.max(player.overRealmPillSlowdownPct ?? 0, nextSlowPct),
  };

  let nextCombat = combat ?? null;
  if (nextCombat && backlash.sealTurns > 0) {
    const debuff: StatusEffect = {
      id: backlash.severity === 'heavy' ? 'mp_seal' : 'weak',
      name: backlash.severity === 'heavy' ? 'Nghịch huyết phong linh' : 'Đan kình xung mạch',
      turns: backlash.sealTurns,
      value: backlash.severity === 'heavy' ? 1 : 0.2,
      isBuff: false,
      source: 'over_realm_pill_backlash',
    };
    const filtered = nextCombat.playerStatuses.filter((s) => s.id !== debuff.id);
    nextCombat = {
      ...nextCombat,
      playerStatuses: [...filtered, debuff],
    };
  }

  const sevText =
    backlash.severity === 'heavy' ? 'Nặng' : backlash.severity === 'medium' ? 'Vừa' : 'Nhẹ';
  const note = `Phản phệ đan dược vượt cảnh (${sevText}): -${hpLoss} HP, -${mpLoss} MP, -${backlash.stabilityLoss} Căn cơ, -${backlash.meridianLoss} Kinh mạch, giảm ${nextSlowPct}% tốc độ tu luyện (${nextSlowDays} ngày)`;

  return {
    player: nextPlayer,
    combat: nextCombat,
    note,
    triggerHeartDemonCheck: backlash.severity === 'heavy' || backlash.heartDemonRiskPct >= 25,
  };
}
