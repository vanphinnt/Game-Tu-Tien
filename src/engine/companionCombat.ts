import {
  BASE_MAX_SUMMONS,
  BEAST_SKILL_MAP,
  BEAST_SPECIES_META,
  COMBO_COOLDOWN_TURNS,
  DEFAULT_SPECIES_META,
  HARD_MAX_SUMMONS,
  SUMMON_BASE_MP_COST,
  findComboForBeast,
} from '../data/companionData';
import { BEAST_MAP, ITEM_MAP, REALMS, TECHNIQUE_MAP } from '../data/gameData';
import type {
  BeastCombatStats,
  BeastLifecycleStatus,
  BeastSkillDef,
  CombatBeastUnit,
  CombatState,
  CompanionAction,
  CustomBeastSkillInput,
  OwnedBeast,
  PlayerState,
  StatusEffect,
  WorldState,
} from '../types/game';
import {
  applyStatusEffect,
  computeElementInteraction,
  hasAnyAliveEnemy,
  processTurnStartStatuses,
  reconcilePrimaryEnemyUnit,
  selectAliveEnemyTarget,
  syncPrimaryEnemyFieldsFromUnits,
} from './combatCore';
import {
  computeActivePillBuffBonuses,
  computeEquipmentBonuses,
  computeTechniqueBonuses,
} from './equipmentFoundation';
import { getBeastEffectiveStats } from './livingWorld';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function upsertStatusLocal(list: StatusEffect[], s: StatusEffect): StatusEffect[] {
  return applyStatusEffect(list, s, { skipResist: true }).next;
}

export const MAX_CUSTOM_BEAST_SKILLS = 3;

const CUSTOM_EFFECT_META: Record<
  NonNullable<CustomBeastSkillInput['effectId']>,
  { name: string; isBuff: boolean; turns: number; value: number; chance: number; enemyOnly?: boolean; allyOnly?: boolean }
> = {
  burn: { name: 'Thiêu đốt', isBuff: false, turns: 2, value: 0.06, chance: 0.75, enemyOnly: true },
  poison: { name: 'Trúng độc', isBuff: false, turns: 2, value: 0.06, chance: 0.75, enemyOnly: true },
  stun: { name: 'Choáng', isBuff: false, turns: 1, value: 1, chance: 0.4, enemyOnly: true },
  freeze: { name: 'Đóng băng', isBuff: false, turns: 1, value: 1, chance: 0.38, enemyOnly: true },
  armor_break: { name: 'Phá giáp', isBuff: false, turns: 2, value: 0.16, chance: 0.75, enemyOnly: true },
  weak: { name: 'Suy yếu', isBuff: false, turns: 2, value: 0.15, chance: 0.7, enemyOnly: true },
  slow: { name: 'Làm chậm', isBuff: false, turns: 2, value: 0.18, chance: 0.7, enemyOnly: true },
  shield: { name: 'Hộ thuẫn', isBuff: true, turns: 2, value: 0.28, chance: 1, allyOnly: true },
  atk_up: { name: 'Tăng công', isBuff: true, turns: 2, value: 0.18, chance: 1, allyOnly: true },
  def_up: { name: 'Tăng thủ', isBuff: true, turns: 2, value: 0.2, chance: 1, allyOnly: true },
};

const VALID_CUSTOM_CATEGORIES = new Set<CustomBeastSkillInput['category']>([
  'vat_ly',
  'phap_thuat',
  'phong_thu',
  'ho_tro',
  'khong_che',
  'hoi_phuc',
]);

export function getBeastSkillById(
  skillId: string,
  customSkills?: BeastSkillDef[]
): BeastSkillDef | undefined {
  if (customSkills && customSkills.length > 0) {
    const custom = customSkills.find((s) => s.id === skillId);
    if (custom) return custom;
  }
  return BEAST_SKILL_MAP[skillId];
}

export function sanitizeCustomBeastSkills(raw: unknown): BeastSkillDef[] {
  if (!Array.isArray(raw)) return [];
  const out: BeastSkillDef[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const sk = item as Partial<BeastSkillDef>;
    if (typeof sk.id !== 'string' || !sk.id.startsWith('cbsk_') || seen.has(sk.id)) continue;
    if (typeof sk.name !== 'string' || sk.name.trim().length < 2) continue;
    if (!sk.category || !VALID_CUSTOM_CATEGORIES.has(sk.category as CustomBeastSkillInput['category'])) continue;
    const cleanTarget: BeastSkillDef['target'] =
      sk.target === 'owner' || sk.target === 'self' || sk.target === 'enemy' ? sk.target : 'enemy';
    const powerMult = clamp(Number.isFinite(sk.powerMult) ? Number(sk.powerMult) : 1.1, 0, 2.1);
    const mpCost = clamp(Math.round(Number.isFinite(sk.mpCost) ? Number(sk.mpCost) : 14), 6, 48);
    const cooldown = clamp(Math.round(Number.isFinite(sk.cooldown) ? Number(sk.cooldown) : 1), 0, 4);
    seen.add(sk.id);
    out.push({
      id: sk.id,
      name: sk.name.trim().slice(0, 28),
      description: typeof sk.description === 'string' && sk.description.trim() ? sk.description.trim().slice(0, 120) : 'Kỹ năng tự sáng tạo của linh thú.',
      category: sk.category,
      element: sk.element ?? 'Vô',
      mpCost,
      cooldown,
      powerMult: Math.round(powerMult * 100) / 100,
      target: cleanTarget,
      minRealm: 0,
      effect: sk.effect,
      statBuff: sk.statBuff,
      isCustom: true,
    });
    if (out.length >= MAX_CUSTOM_BEAST_SKILLS) break;
  }
  return out;
}

export function createCustomBeastSkill(
  beast: OwnedBeast,
  input: CustomBeastSkillInput
): { ok: boolean; skill?: BeastSkillDef; reason?: string } {
  const name = (input.name ?? '').trim();
  if (name.length < 2 || name.length > 28) {
    return { ok: false, reason: 'Tên kỹ năng phải từ 2 đến 28 ký tự.' };
  }
  if (!VALID_CUSTOM_CATEGORIES.has(input.category)) {
    return { ok: false, reason: 'Loại kỹ năng không hợp lệ.' };
  }
  const existing = sanitizeCustomBeastSkills(beast.customSkills);
  if (existing.length >= MAX_CUSTOM_BEAST_SKILLS) {
    return { ok: false, reason: `Mỗi linh thú chỉ có thể tự tạo tối đa ${MAX_CUSTOM_BEAST_SKILLS} kỹ năng.` };
  }

  const tierCfg =
    input.powerTier === 'light'
      ? { atkMult: 1.08, healMult: 0.2, mp: 10, cd: 0, label: 'Khinh kích' }
      : input.powerTier === 'heavy'
        ? { atkMult: 1.72, healMult: 0.36, mp: 28, cd: 3, label: 'Tuyệt kỹ' }
        : { atkMult: 1.38, healMult: 0.28, mp: 18, cd: 2, label: 'Trung cấp' };

  const isHeal = input.category === 'hoi_phuc';
  const isDef = input.category === 'phong_thu';
  const isSupport = input.category === 'ho_tro';
  const target: BeastSkillDef['target'] = isHeal || isSupport ? 'owner' : isDef ? 'self' : 'enemy';

  let effect: BeastSkillDef['effect'];
  if (input.effectId && CUSTOM_EFFECT_META[input.effectId]) {
    const meta = CUSTOM_EFFECT_META[input.effectId];
    const validForSide = target === 'enemy' ? !meta.allyOnly : !meta.enemyOnly;
    if (validForSide) {
      effect = {
        id: input.effectId,
        name: meta.name,
        turns: input.powerTier === 'heavy' ? Math.min(3, meta.turns + 1) : meta.turns,
        value: meta.value,
        chance: meta.chance,
        isBuff: meta.isBuff,
        target,
      };
    }
  } else if (isDef) {
    effect = { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: input.powerTier === 'heavy' ? 0.35 : 0.25, chance: 1, isBuff: true, target: 'self' };
  } else if (isSupport) {
    effect = { id: 'atk_up', name: 'Tăng công', turns: 2, value: input.powerTier === 'heavy' ? 0.24 : 0.16, chance: 1, isBuff: true, target: 'owner' };
  } else if (input.category === 'khong_che') {
    effect = { id: 'stun', name: 'Choáng', turns: 1, value: 1, chance: input.powerTier === 'heavy' ? 0.5 : 0.38, isBuff: false, target: 'enemy' };
  }

  const powerMult = isDef || isSupport ? 0 : isHeal ? tierCfg.healMult : input.category === 'khong_che' ? Math.round((tierCfg.atkMult * 0.78) * 100) / 100 : tierCfg.atkMult;
  const mpCost = isDef || isSupport ? Math.max(10, tierCfg.mp - 2) : tierCfg.mp + (effect && target === 'enemy' ? 2 : 0);
  const cooldown = input.category === 'khong_che' ? Math.max(2, tierCfg.cd) : tierCfg.cd;
  const autoDesc = `${tierCfg.label} hệ ${input.element}${effect ? `, kèm hiệu ứng [${effect.name}]` : ''}.`;
  const id = `cbsk_${beast.uid}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

  const skill: BeastSkillDef = {
    id,
    name,
    description: input.description?.trim() ? input.description.trim().slice(0, 120) : autoDesc,
    category: input.category,
    element: input.element,
    mpCost,
    cooldown,
    powerMult,
    target,
    minRealm: 0,
    effect,
    statBuff: isDef ? { defPct: input.powerTier === 'heavy' ? 30 : 20, turns: 2 } : undefined,
    isCustom: true,
  };
  return { ok: true, skill };
}

export function addCustomBeastSkill(
  player: PlayerState,
  beastUid: string,
  input: CustomBeastSkillInput
): { player: PlayerState; ok: boolean; message: string; skill?: BeastSkillDef } {
  const idx = player.beasts.findIndex((b) => b.uid === beastUid);
  if (idx < 0) return { player, ok: false, message: 'Không tìm thấy linh thú.' };
  const beast = player.beasts[idx];
  const created = createCustomBeastSkill(beast, input);
  if (!created.ok || !created.skill) {
    return { player, ok: false, message: created.reason ?? 'Không thể tạo kỹ năng.' };
  }
  const existingCustom = sanitizeCustomBeastSkills(beast.customSkills);
  const meta = BEAST_SPECIES_META[beast.beastId] ?? DEFAULT_SPECIES_META;
  const baseSkillIds = Array.isArray(beast.skillIds) && beast.skillIds.length > 0 ? beast.skillIds : meta.skillIds;
  const nextSkillIds = Array.from(new Set([...baseSkillIds, created.skill.id]));
  const nextBeasts = player.beasts.map((b, i) =>
    i === idx
      ? {
          ...b,
          customSkills: [...existingCustom, created.skill!],
          skillIds: nextSkillIds,
        }
      : b
  );
  return {
    player: { ...player, beasts: nextBeasts },
    ok: true,
    skill: created.skill,
    message: `Đã sáng tạo kỹ năng [${created.skill.name}] cho ${beast.nickname || BEAST_MAP[beast.beastId]?.name || 'linh thú'}!`,
  };
}

export function removeCustomBeastSkill(
  player: PlayerState,
  beastUid: string,
  skillId: string
): { player: PlayerState; ok: boolean; message: string } {
  const idx = player.beasts.findIndex((b) => b.uid === beastUid);
  if (idx < 0) return { player, ok: false, message: 'Không tìm thấy linh thú.' };
  const beast = player.beasts[idx];
  const existingCustom = sanitizeCustomBeastSkills(beast.customSkills);
  const target = existingCustom.find((s) => s.id === skillId);
  if (!target) return { player, ok: false, message: 'Không tìm thấy kỹ năng tự tạo này.' };
  const nextCustom = existingCustom.filter((s) => s.id !== skillId);
  const nextSkillIds = (beast.skillIds ?? []).filter((id) => id !== skillId);
  const nextBeasts = player.beasts.map((b, i) =>
    i === idx ? { ...b, customSkills: nextCustom, skillIds: nextSkillIds } : b
  );
  return {
    player: { ...player, beasts: nextBeasts },
    ok: true,
    message: `Đã xóa kỹ năng [${target.name}].`,
  };
}

function tickUnitStatuses(
  statuses: StatusEffect[],
  maxHp: number,
  maxMp: number,
  label: string,
  turn: number,
  logs: CombatState['logs']
) {
  return processTurnStartStatuses(statuses, maxHp, maxMp, label, turn, logs);
}

export function getMaxCombatSummons(player: PlayerState): number {
  let limit = BASE_MAX_SUMMONS;
  const main = TECHNIQUE_MAP[player.activeTechniqueId];
  const mainIsNguThu = main?.categoryTag === 'ngu_thu';
  const hasSecondaryNguThu = (player.secondaryTechniqueIds ?? []).some(
    (id) => TECHNIQUE_MAP[id]?.categoryTag === 'ngu_thu'
  );
  if (mainIsNguThu || hasSecondaryNguThu) {
    limit += 1;
  }
  if (mainIsNguThu && player.realmIndex >= 5) {
    limit += 1;
  }
  return clamp(limit, 1, HARD_MAX_SUMMONS);
}

export function getActiveBeastFormationBonusPct(player: PlayerState): number {
  const bestByGroup: Record<string, number> = {};
  for (const f of player.deployedFormations ?? []) {
    if (f.daysLeft <= 0 || f.power <= 0) continue;
    const item = ITEM_MAP[f.typeId];
    const pct = item?.formationMeta?.beastStatPct ?? 0;
    if (pct <= 0) continue;
    const grp = item?.formationMeta?.stackGroup ?? f.typeId;
    bestByGroup[grp] = Math.max(bestByGroup[grp] ?? 0, pct);
  }
  return Object.values(bestByGroup).reduce((sum, v) => sum + v, 0);
}

export function getPlayerBeastStatBonusPct(player: PlayerState): number {
  const techExt = computeTechniqueBonuses(player).extended.beastStatPct ?? 0;
  const eqExt = computeEquipmentBonuses(player).extended.beastStatPct ?? 0;
  const pillExt = computeActivePillBuffBonuses(player).extended.beastStatPct ?? 0;
  const formPct = getActiveBeastFormationBonusPct(player);
  return clamp(techExt + eqExt + pillExt + formPct, 0, 120);
}

/**
 * Single source of truth for companion combat stats.
 * Reuses `getBeastEffectiveStats` (level, loyalty, injury) without double counting.
 */
export function computeBeastCombatStats(
  beast: OwnedBeast,
  player?: PlayerState,
  _world?: WorldState
): BeastCombatStats {
  const def = BEAST_MAP[beast.beastId];
  const meta = BEAST_SPECIES_META[beast.beastId] ?? DEFAULT_SPECIES_META;
  const realmIndex = beast.realmIndex ?? def?.realmIndex ?? 0;
  const level = clamp(beast.level ?? 1, 1, 20);
  const loyalty = clamp(beast.loyalty ?? 60, 0, 100);
  const injury = clamp(beast.injury ?? 0, 0, 3);

  const baseEff = getBeastEffectiveStats({ ...beast, level, loyalty, injury });
  const ownerBonusPct = player ? getPlayerBeastStatBonusPct(player) : 0;
  const ownerMult = 1 + ownerBonusPct / 100;

  // Passive skills directly contribute once here
  const skillIds = beast.skillIds?.length ? beast.skillIds : meta.skillIds;
  const hasHoPassive = skillIds.includes('bsk_passive_ho_linh');
  const hasQuyPassive = skillIds.includes('bsk_passive_quy_giap');
  const hasDieuPassive = skillIds.includes('bsk_passive_dieu_toc');

  const maxHp = Math.max(40, Math.round(baseEff.hpBonus * ownerMult * (def ? 1.15 : 1)));
  const maxMp = Math.max(40, Math.round((55 + realmIndex * 24 + level * 6) * ownerMult));
  const spd = Math.max(
    6,
    Math.round((meta.baseSpd + realmIndex * 4 + (level - 1) * 1.1 + (hasDieuPassive ? 4 : 0)) * (injury >= 3 ? 0.5 : 1))
  );

  return {
    maxHp,
    maxMp,
    physAtk: Math.max(6, Math.round(baseEff.atkBonus * meta.physAtkRatio * ownerMult)),
    magAtk: Math.max(6, Math.round(baseEff.atkBonus * meta.magAtkRatio * ownerMult)),
    physDef: Math.max(4, Math.round(baseEff.defBonus * meta.physDefRatio * ownerMult * (hasQuyPassive ? 1.12 : 1))),
    magDef: Math.max(4, Math.round(baseEff.defBonus * meta.magDefRatio * ownerMult)),
    spd,
    accPct: clamp(meta.baseAccPct + (hasHoPassive ? 5 : 0), 50, 100),
    evaPct: clamp(meta.baseEvaPct + (hasHoPassive ? 6 : 0), 0, 55),
    critPct: clamp(meta.baseCritPct + (hasDieuPassive ? 6 : 0), 2, 55),
    statusResPct: clamp(meta.baseResPct + (hasQuyPassive ? 10 : 0), 0, 70),
    element: def?.element ?? 'Vô',
    realmIndex,
    level,
    bloodline: beast.bloodline ?? meta.bloodline,
    loyalty,
    injury,
    effectiveness: baseEff.effectiveness,
  };
}

export function getBeastLifecycleStatus(
  beast: OwnedBeast,
  combat?: CombatState | null
): BeastLifecycleStatus {
  if (beast.sealed) return 'phong_an';
  if ((beast.injury ?? 0) >= 3) return 'trong_thuong';
  if ((beast.recoveryDays ?? 0) > 0) return 'hoi_phuc';
  if (combat && !combat.finished) {
    const unit = (combat.companions ?? []).find((c) => c.uid === beast.uid);
    if (unit && !unit.defeated && !unit.recalled) return 'tham_chien';
  }
  if (beast.active) return 'dong_hanh';
  return 'nghi';
}

export function canSummonBeast(
  beast: OwnedBeast,
  combat: CombatState
): { ok: boolean; reason?: string } {
  if (combat.finished) return { ok: false, reason: 'Trận chiến đã kết thúc.' };
  if (beast.sealed) return { ok: false, reason: 'Linh thú đang bị phong ấn.' };
  if ((beast.injury ?? 0) >= 3) return { ok: false, reason: 'Linh thú đang trọng thương, không thể tham chiến.' };
  if ((beast.recoveryDays ?? 0) > 0) {
    return { ok: false, reason: `Linh thú đang hồi phục (còn ${beast.recoveryDays} ngày).` };
  }
  if ((combat.defeatedCompanionIds ?? []).includes(beast.uid)) {
    return { ok: false, reason: 'Linh thú đã bị đánh bại trong trận này, không thể triệu hồi lại.' };
  }
  const activeUnit = (combat.companions ?? []).find((c) => c.uid === beast.uid && !c.recalled && !c.defeated);
  if (activeUnit) {
    return { ok: false, reason: 'Linh thú đã đang tham chiến trên sân.' };
  }
  if ((combat.summonedIdsThisBattle ?? []).includes(beast.uid)) {
    return { ok: false, reason: 'Không thể triệu hồi lại cùng một linh thú trong trận này.' };
  }
  const deployedCount = (combat.companions ?? []).filter((c) => !c.defeated && !c.recalled).length;
  const maxSummons = combat.maxSummons ?? BASE_MAX_SUMMONS;
  if (deployedCount >= maxSummons) {
    return { ok: false, reason: `Đã đạt giới hạn triệu hồi tối đa (${maxSummons} linh thú).` };
  }
  return { ok: true };
}

export function buildCombatBeastUnit(
  beast: OwnedBeast,
  player: PlayerState,
  world?: WorldState
): CombatBeastUnit {
  const def = BEAST_MAP[beast.beastId];
  const meta = BEAST_SPECIES_META[beast.beastId] ?? DEFAULT_SPECIES_META;
  const stats = computeBeastCombatStats(beast, player, world);
  const customSkills = sanitizeCustomBeastSkills(beast.customSkills);
  const baseSkillIds = (beast.skillIds?.length ? beast.skillIds : meta.skillIds).filter((id) =>
    Boolean(getBeastSkillById(id, customSkills))
  );
  const skillIds = Array.from(new Set([...baseSkillIds, ...customSkills.map((s) => s.id)]));
  const startHp = beast.hp !== undefined && beast.hp > 0 ? clamp(Math.round(beast.hp), 1, stats.maxHp) : stats.maxHp;
  const startMp = beast.mp !== undefined && beast.mp >= 0 ? clamp(Math.round(beast.mp), 0, stats.maxMp) : stats.maxMp;

  return {
    uid: beast.uid,
    beastId: beast.beastId,
    name: beast.nickname || def?.name || 'Linh thú',
    element: stats.element,
    realmIndex: stats.realmIndex,
    level: stats.level,
    bloodline: stats.bloodline,
    loyalty: stats.loyalty,
    injury: stats.injury,
    role: beast.role ?? def?.roleHint ?? meta.preferredRole,
    hp: startHp,
    maxHp: stats.maxHp,
    mp: startMp,
    maxMp: stats.maxMp,
    physAtk: stats.physAtk,
    magAtk: stats.magAtk,
    physDef: stats.physDef,
    magDef: stats.magDef,
    spd: stats.spd,
    accPct: stats.accPct,
    evaPct: stats.evaPct,
    critPct: stats.critPct,
    statusResPct: stats.statusResPct,
    statuses: [],
    skillIds,
    customSkills,
    cooldowns: {},
    defending: false,
    guardingTarget: null,
    tempAtkPct: 0,
    tempDefPct: 0,
    tempEvaPct: 0,
    tempAccPct: 0,
    tempBuffTurns: 0,
    defeated: false,
    recalled: false,
  };
}

export function buildTurnOrder(
  playerSpd: number,
  enemySpd: number,
  companions: CombatBeastUnit[]
): string[] {
  const entries: Array<{ id: string; spd: number; tieOrder: number }> = [
    { id: 'player', spd: playerSpd, tieOrder: 0 },
    ...companions
      .filter((c) => !c.defeated && !c.recalled)
      .map((c, idx) => ({ id: c.uid, spd: c.spd, tieOrder: 1 + idx })),
    { id: 'enemy', spd: enemySpd, tieOrder: 99 },
  ];
  // Player gets slight +2 speed tie-breaker vs wild beasts (matches legacy initEnemyCombat)
  entries.sort((a, b) => {
    const sa = a.id === 'player' ? a.spd + 2 : a.spd;
    const sb = b.id === 'player' ? b.spd + 2 : b.spd;
    if (sb !== sa) return sb - sa;
    return a.tieOrder - b.tieOrder;
  });
  return entries.map((e) => e.id);
}

export function isActorAlive(combat: CombatState, player: PlayerState, actorId: string): boolean {
  if (actorId === 'player') return player.stats.hp > 0;
  if (actorId === 'enemy') return combat.enemyHp > 0;
  const eUnit = (combat.enemyUnits ?? []).find((u) => u.uid === actorId);
  if (eUnit) return !eUnit.defeated && eUnit.hp > 0;
  const c = (combat.companions ?? []).find((u) => u.uid === actorId);
  return Boolean(c && !c.defeated && !c.recalled && c.hp > 0);
}

export function advanceTurnOrder(
  combat: CombatState,
  player: PlayerState,
  opts?: { preserveComboCooldown?: boolean }
): CombatState {
  if (combat.finished) return combat;
  const rawOrder = combat.turnOrder && combat.turnOrder.length > 0 ? combat.turnOrder : ['player', 'enemy'];
  // Strictly deduplicate so no unit ever gets duplicate turns in a single round
  const dedupedOrder = Array.from(new Set(rawOrder));
  const activeOrder = dedupedOrder.filter((id) => isActorAlive(combat, player, id));
  if (activeOrder.length === 0) return combat;

  const curActor = combat.activeTurnActor ?? (combat.isPlayerTurn ? 'player' : 'enemy');
  const prevIdx = activeOrder.indexOf(curActor);
  let nextIdx = prevIdx >= 0 ? prevIdx + 1 : 0;
  let nextTurn = combat.turn;
  let nextComboCd = combat.comboCooldown ?? 0;

  if (nextIdx >= activeOrder.length) {
    nextIdx = 0;
    nextTurn += 1;
    if (!opts?.preserveComboCooldown && nextComboCd > 0) nextComboCd -= 1;
  }
  const nextActor = activeOrder[nextIdx];
  return {
    ...combat,
    turnOrder: activeOrder,
    turnIndex: nextIdx,
    activeTurnActor: nextActor,
    isPlayerTurn: nextActor === 'player',
    turn: nextTurn,
    comboCooldown: nextComboCd,
  };
}

export function ensureCompanionDefaultsOnPlayer(player: PlayerState): PlayerState {
  if (!Array.isArray(player.beasts) || player.beasts.length === 0) return player;
  const nextBeasts = player.beasts.map((b) => {
    const meta = BEAST_SPECIES_META[b.beastId] ?? DEFAULT_SPECIES_META;
    const customSkills = sanitizeCustomBeastSkills(b.customSkills);
    const rawIds = Array.isArray(b.skillIds) && b.skillIds.length > 0 ? [...b.skillIds] : [...meta.skillIds];
    const skillIds = Array.from(new Set([...rawIds, ...customSkills.map((s) => s.id)]));
    return {
      ...b,
      injury: clamp(b.injury ?? 0, 0, 3),
      sealed: Boolean(b.sealed),
      recoveryDays: Math.max(0, Math.round(b.recoveryDays ?? 0)),
      bloodline: b.bloodline ?? meta.bloodline,
      controlMode: b.controlMode === 'auto' ? 'auto' as const : 'manual' as const,
      skillIds,
      customSkills,
      battlesFought: Math.max(0, Math.round(b.battlesFought ?? 0)),
      defeatedCount: Math.max(0, Math.round(b.defeatedCount ?? 0)),
    };
  });
  return { ...player, beasts: nextBeasts };
}

export function getLivingCompanionCount(combat: CombatState): number {
  return (combat.companions ?? []).filter((c) => !c.defeated && !c.recalled && c.hp > 0).length;
}

export function tickCompanionDailyRecovery(player: PlayerState, days: number): PlayerState {
  const safeDays = Math.max(1, Math.round(days));
  if (!player.beasts.some((b) => (b.recoveryDays ?? 0) > 0)) return player;
  return {
    ...player,
    beasts: player.beasts.map((b) => {
      const rem = b.recoveryDays ?? 0;
      if (rem <= 0) return b;
      const nextRem = Math.max(0, rem - safeDays);
      return {
        ...b,
        recoveryDays: nextRem,
        // When recovery finishes naturally, reduce severe injury 3 -> 2 so player can heal further or rest
        injury: nextRem === 0 && (b.injury ?? 0) >= 3 ? 2 : b.injury,
      };
    }),
  };
}

export function syncCompanionsAfterCombat(player: PlayerState, combat: CombatState): PlayerState {
  const units = combat.companions ?? [];
  if (units.length === 0) return player;
  const unitMap = new Map(units.map((u) => [u.uid, u]));
  const nextBeasts = player.beasts.map((b) => {
    const unit = unitMap.get(b.uid);
    if (!unit) return b;
    if (unit.defeated) {
      return {
        ...b,
        hp: 0,
        mp: Math.max(0, unit.mp),
        injury: 3,
        recoveryDays: combat.isSpar ? 1 : 3,
        battlesFought: (b.battlesFought ?? 0) + 1,
        defeatedCount: (b.defeatedCount ?? 0) + 1,
      };
    }
    return {
      ...b,
      hp: clamp(Math.round(unit.hp), 1, unit.maxHp),
      mp: clamp(Math.round(unit.mp), 0, unit.maxMp),
      battlesFought: (b.battlesFought ?? 0) + 1,
    };
  });
  return { ...player, beasts: nextBeasts };
}

export function getSummonMpCost(beast: OwnedBeast): number {
  const def = BEAST_MAP[beast.beastId];
  const realm = beast.realmIndex ?? def?.realmIndex ?? 0;
  return SUMMON_BASE_MP_COST + realm * 8;
}

export function initializeCompanionsForCombat(
  combat: CombatState,
  player: PlayerState,
  playerSpd: number,
  world?: WorldState
): CombatState {
  const maxSummons = getMaxCombatSummons(player);
  const eligible = player.beasts.filter((b) => b.active && canSummonBeast(b, { ...combat, maxSummons }).ok);
  const chosen = eligible.slice(0, maxSummons);
  const companions = chosen.map((b) => buildCombatBeastUnit(b, player, world));
  const turnOrder = buildTurnOrder(playerSpd, combat.enemySpd, companions);
  const firstActor = turnOrder[0] ?? 'player';

  const nextLogs = [...combat.logs];
  if (companions.length > 0) {
    nextLogs.push({
      turn: combat.turn,
      actor: 'system',
      text: `Linh thú tham chiến: ${companions.map((c) => `${c.name} (Lv.${c.level})`).join(', ')}.`,
      kind: 'system',
    });
  }

  return {
    ...combat,
    companions,
    turnOrder,
    turnIndex: 0,
    activeTurnActor: firstActor,
    isPlayerTurn: firstActor === 'player',
    companionControlMode: combat.companionControlMode ?? 'manual',
    maxSummons,
    summonedIdsThisBattle: companions.map((c) => c.uid),
    defeatedCompanionIds: [],
    comboCooldown: 0,
    logs: nextLogs,
  };
}

export function summonCompanionInCombat(
  combatIn: CombatState,
  playerIn: PlayerState,
  beastUid: string,
  world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message: string } {
  if (combatIn.finished || (combatIn.activeTurnActor ?? (combatIn.isPlayerTurn ? 'player' : 'enemy')) !== 'player') {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Chưa đến lượt nhân vật chính.' };
  }
  const beast = playerIn.beasts.find((b) => b.uid === beastUid);
  if (!beast) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Không tìm thấy linh thú.' };
  }
  const check = canSummonBeast(beast, combatIn);
  if (!check.ok) {
    return { combat: combatIn, player: playerIn, ok: false, message: check.reason ?? 'Không thể triệu hồi.' };
  }
  const mpCost = getSummonMpCost(beast);
  if (playerIn.stats.mp < mpCost) {
    return { combat: combatIn, player: playerIn, ok: false, message: `Cần ${mpCost} MP để triệu hồi ${beast.nickname || BEAST_MAP[beast.beastId]?.name}.` };
  }

  const nextPlayer: PlayerState = {
    ...playerIn,
    stats: { ...playerIn.stats, mp: playerIn.stats.mp - mpCost },
  };
  const unit = buildCombatBeastUnit(beast, nextPlayer, world);
  const nextCompanions = [...(combatIn.companions ?? []), unit];
  const nextSummoned = [...(combatIn.summonedIdsThisBattle ?? []), unit.uid];
  const nextOrder = buildTurnOrder(nextPlayer.stats.spd, combatIn.enemySpd, nextCompanions);

  let nextCombat: CombatState = {
    ...combatIn,
    companions: nextCompanions,
    summonedIdsThisBattle: nextSummoned,
    turnOrder: nextOrder,
    logs: [
      ...combatIn.logs,
      {
        turn: combatIn.turn,
        actor: 'player',
        text: `Triệu hồi linh thú ${unit.name} vào trận chiến (-${mpCost} MP)!`,
        kind: 'buff',
      },
    ],
  };
  // Consumes master's turn so summon/recall cannot grant extra free actions
  nextCombat = advanceTurnOrder(nextCombat, nextPlayer);
  return { combat: nextCombat, player: nextPlayer, ok: true, message: `Đã triệu hồi ${unit.name}!` };
}

export function recallCompanionInCombat(
  combatIn: CombatState,
  playerIn: PlayerState,
  beastUid: string
): { combat: CombatState; player: PlayerState; ok: boolean; message: string } {
  if (combatIn.finished || (combatIn.activeTurnActor ?? (combatIn.isPlayerTurn ? 'player' : 'enemy')) !== 'player') {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Chưa đến lượt nhân vật chính.' };
  }
  const units = combatIn.companions ?? [];
  const idx = units.findIndex((c) => c.uid === beastUid && !c.defeated && !c.recalled);
  if (idx < 0) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Linh thú không đang tham chiến.' };
  }
  if (combatIn.pendingEnemyTarget === beastUid) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Linh thú đang bị địch khóa mục tiêu, không thể thu hồi!' };
  }
  const unit = units[idx];
  const nextCompanions = units.map((c, i) => (i === idx ? { ...c, recalled: true, guardingTarget: null } : c));
  const nextOrder = (combatIn.turnOrder ?? []).filter((id) => id !== beastUid);

  let nextCombat: CombatState = {
    ...combatIn,
    companions: nextCompanions,
    turnOrder: nextOrder,
    logs: [
      ...combatIn.logs,
      { turn: combatIn.turn, actor: 'player', text: `Thu hồi linh thú ${unit.name} về linh thú túi.`, kind: 'system' },
    ],
  };
  // Consumes turn to prevent summon/recall turn farming
  nextCombat = advanceTurnOrder(nextCombat, playerIn);
  return { combat: nextCombat, player: playerIn, ok: true, message: `Đã thu hồi ${unit.name}.` };
}

export function executeCompanionCombatAction(
  combatIn: CombatState,
  playerIn: PlayerState,
  action: CompanionAction,
  _world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message?: string } {
  if (combatIn.finished) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Trận chiến đã kết thúc.' };
  }
  if (combatIn.activeTurnActor !== action.beastUid) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Chưa đến lượt linh thú này.' };
  }
  const units = [...(combatIn.companions ?? [])];
  const idx = units.findIndex((c) => c.uid === action.beastUid);
  if (idx < 0) return { combat: combatIn, player: playerIn, ok: false, message: 'Không tìm thấy đơn vị linh thú.' };
  const unit: CombatBeastUnit = {
    ...units[idx],
    statuses: [...units[idx].statuses],
    cooldowns: { ...units[idx].cooldowns },
  };
  if (unit.defeated || unit.recalled || unit.hp <= 0) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Linh thú không thể hành động.' };
  }

  let combat: CombatState = reconcilePrimaryEnemyUnit({
    ...combatIn,
    enemyStatuses: [...combatIn.enemyStatuses],
    playerStatuses: [...combatIn.playerStatuses],
    logs: [...combatIn.logs],
    lastHit: undefined,
  });
  let player: PlayerState = { ...playerIn, stats: { ...playerIn.stats } };

  // Reset single-turn stance
  unit.defending = false;
  unit.guardingTarget = null;

  // Decrement skill cooldowns & temp buffs at start of unit's turn
  for (const k of Object.keys(unit.cooldowns)) {
    const nextCd = unit.cooldowns[k] - 1;
    if (nextCd > 0) unit.cooldowns[k] = nextCd;
    else delete unit.cooldowns[k];
  }
  if ((unit.tempBuffTurns ?? 0) > 0) {
    unit.tempBuffTurns = (unit.tempBuffTurns ?? 0) - 1;
    if (unit.tempBuffTurns <= 0) {
      unit.tempAtkPct = 0;
      unit.tempDefPct = 0;
      unit.tempEvaPct = 0;
      unit.tempAccPct = 0;
    }
  }

  // Validate action BEFORE ticking stun/consuming MP
  if (action.kind === 'skill') {
    const sk = getBeastSkillById(action.skillId, unit.customSkills);
    if (!sk || sk.isPassive || !unit.skillIds.includes(sk.id)) {
      return { combat: combatIn, player: playerIn, ok: false, message: 'Kỹ năng linh thú không hợp lệ.' };
    }
    if (unit.realmIndex < sk.minRealm) {
      return { combat: combatIn, player: playerIn, ok: false, message: `Cần cảnh giới ${REALMS[sk.minRealm]?.name ?? sk.minRealm} để thi triển.` };
    }
    if ((unit.cooldowns[sk.id] ?? 0) > 0) {
      return { combat: combatIn, player: playerIn, ok: false, message: `${sk.name} đang hồi chiêu (${unit.cooldowns[sk.id]} lượt).` };
    }
    if (unit.mp < sk.mpCost) {
      return { combat: combatIn, player: playerIn, ok: false, message: `${unit.name} không đủ MP (${sk.mpCost} MP).` };
    }
    if (sk.target === 'enemy' && !hasAnyAliveEnemy(combat)) {
      return { combat: combatIn, player: playerIn, ok: false, message: 'Mục tiêu đã bị đánh bại.' };
    }
  } else if (action.kind === 'attack' && !hasAnyAliveEnemy(combat)) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Mục tiêu đã bị đánh bại.' };
  }

  // Tick statuses on companion (supports full Phase 5C debuffs/buffs)
  const tick = tickUnitStatuses(unit.statuses, unit.maxHp, unit.maxMp, unit.name, combat.turn, combat.logs);
  unit.statuses = tick.next;
  combat.logs = tick.logs;
  unit.hp = clamp(unit.hp + tick.hpDelta, 0, unit.maxHp);
  if (unit.hp <= 0) {
    unit.defeated = true;
    units[idx] = unit;
    combat.companions = units;
    combat.defeatedCompanionIds = [...(combat.defeatedCompanionIds ?? []), unit.uid];
    combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} gục ngã và rơi vào trạng thái trọng thương!`, kind: 'debuff' });
    combat = advanceTurnOrder(combat, player);
    return { combat, player, ok: true };
  }

  if (tick.stunned || tick.frozen || tick.paralyzedSkip) {
    const ccLabel = tick.frozen ? 'Đóng băng' : tick.stunned ? 'Choáng' : 'Tê liệt';
    combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} đang bị [${ccLabel}], mất lượt này!`, kind: 'debuff' });
    units[idx] = unit;
    combat.companions = units;
    combat = advanceTurnOrder(combat, player);
    return { combat, player, ok: true };
  }

  const atkMult = 1 + (unit.tempAtkPct ?? 0) / 100;
  const hitRoll = () => Math.random() * 100 <= clamp(unit.accPct + (unit.tempAccPct ?? 0), 40, 100);

  if (action.kind === 'attack') {
    const targetUnit = selectAliveEnemyTarget(combat);
    const tName = targetUnit ? targetUnit.name : combat.enemyName;
    const tStatuses = targetUnit ? targetUnit.statuses : combat.enemyStatuses;
    const tDef = targetUnit ? targetUnit.physDef : combat.enemyDef;
    if (!hitRoll()) {
      combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} tấn công nhưng bị ${tName} né tránh!`, kind: 'system' });
    } else {
      const eBreak = tStatuses.find((s) => s.id === 'armor_break');
      const eShield = tStatuses.find((s) => s.id === 'shield');
      const effDef = tDef * (eBreak ? 1 - eBreak.value : 1);
      const crit = Math.random() * 100 < unit.critPct;
      let dmg = Math.max(4, Math.round((unit.physAtk * atkMult - effDef * 0.42) * (crit ? 1.5 : 1) * (0.9 + Math.random() * 0.2)));
      if (eShield) dmg = Math.max(2, Math.round(dmg * (1 - eShield.value)));
      if (targetUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
        combat.enemyUnits = combat.enemyUnits.map((eu) => {
          if (eu.uid !== targetUnit.uid) return eu;
          const nextHp = Math.max(0, eu.hp - dmg);
          return { ...eu, hp: nextHp, defeated: nextHp <= 0 };
        });
        combat = syncPrimaryEnemyFieldsFromUnits(combat);
      } else {
        combat.enemyHp = Math.max(0, combat.enemyHp - dmg);
      }
      combat.hitSeq += 1;
      combat.lastHit = {
        target: 'enemy',
        amount: dmg,
        text: crit ? `${unit.name} Bạo -${dmg}` : `-${dmg}`,
        key: combat.hitSeq,
        element: unit.element,
        isCrit: crit,
        attacker: 'companion',
      };
      combat.logs.push({
        turn: combat.turn,
        actor: 'companion',
        text: `${unit.name} vồ đánh ${tName}${crit ? ' (Bạo kích!)' : ''}, gây ${dmg} sát thương.`,
        kind: crit ? 'crit' : 'damage',
      });
    }
  } else if (action.kind === 'defend') {
    unit.defending = true;
    unit.mp = Math.min(unit.maxMp, unit.mp + 8);
    combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} thu mình phòng thủ (+50% giảm sát thương, hồi 8 MP).`, kind: 'buff' });
  } else if (action.kind === 'guard_owner') {
    unit.guardingTarget = 'player';
    unit.defending = true;
    combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} tiến lên hộ vệ chủ nhân ${player.name}!`, kind: 'buff' });
  } else if (action.kind === 'guard_ally') {
    const ally = units.find((u) => u.uid === action.allyUid && !u.defeated && !u.recalled && u.uid !== unit.uid);
    if (!ally) return { combat: combatIn, player: playerIn, ok: false, message: 'Đồng đội không hợp lệ.' };
    unit.guardingTarget = ally.uid;
    unit.defending = true;
    combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} hộ vệ đồng đội ${ally.name}!`, kind: 'buff' });
  } else if (action.kind === 'wait') {
    unit.mp = Math.min(unit.maxMp, unit.mp + 12);
    combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} án binh bất động, điều tức hồi 12 MP.`, kind: 'system' });
  } else if (action.kind === 'skill') {
    const sk = getBeastSkillById(action.skillId, unit.customSkills)!;
    unit.mp -= sk.mpCost;
    if (sk.cooldown > 0) unit.cooldowns[sk.id] = sk.cooldown;

    let activeTargetUnit = sk.target === 'enemy' ? selectAliveEnemyTarget(combat) : null;
    if (sk.target === 'owner' && sk.category === 'hoi_phuc') {
      const healAmt = Math.max(20, Math.round(unit.maxHp * sk.powerMult + unit.magAtk * 0.6));
      player = { ...player, stats: { ...player.stats, hp: Math.min(player.stats.maxHp, player.stats.hp + healAmt) } };
      combat.hitSeq += 1;
      combat.lastHit = { target: 'player', amount: healAmt, text: `+${healAmt}`, key: combat.hitSeq, element: sk.element === 'Vô' ? 'Mộc' : sk.element, attacker: 'companion' };
      combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} thi triển ${sk.name}, hồi ${healAmt} HP cho ${player.name}!`, kind: 'heal' });
    } else if (sk.target === 'self' && sk.category === 'hoi_phuc') {
      const healAmt = Math.max(18, Math.round(unit.maxHp * sk.powerMult));
      unit.hp = Math.min(unit.maxHp, unit.hp + healAmt);
      combat.hitSeq += 1;
      combat.lastHit = { target: unit.uid, amount: healAmt, text: `+${healAmt}`, key: combat.hitSeq, element: sk.element === 'Vô' ? 'Mộc' : sk.element, attacker: 'companion' };
      combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} thi triển ${sk.name}, tự hồi ${healAmt} HP!`, kind: 'heal' });
    } else if (sk.target === 'enemy') {
      const tName = activeTargetUnit ? activeTargetUnit.name : combat.enemyName;
      const tStatuses = activeTargetUnit ? activeTargetUnit.statuses : combat.enemyStatuses;
      const tDef = activeTargetUnit
        ? sk.category === 'vat_ly'
          ? activeTargetUnit.physDef
          : activeTargetUnit.magDef
        : combat.enemyDef;
      const tElements = activeTargetUnit ? activeTargetUnit.elements : combat.enemyElements ?? [combat.enemyElement];
      const tResMap = activeTargetUnit ? activeTargetUnit.resMap : combat.enemyResMap ?? {};
      const tImmunities = activeTargetUnit ? activeTargetUnit.immunities : combat.enemyImmunities ?? [];
      if (!hitRoll()) {
        combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} thi triển ${sk.name} nhưng trượt ${tName}!`, kind: 'system' });
      } else {
        const atkStat = sk.category === 'vat_ly' ? unit.physAtk : unit.magAtk;
        const eBreak = tStatuses.find((s) => s.id === 'armor_break');
        const eShield = tStatuses.find((s) => s.id === 'shield');
        const effDef = tDef * (eBreak ? 1 - eBreak.value * (eBreak.stacks ?? 1) : 1) * (sk.category === 'phap_thuat' ? 0.88 : 1);
        const elemRel = computeElementInteraction(
          sk.element === 'Vô' ? [] : [sk.element],
          tElements,
          tResMap,
          0,
          tImmunities
        );
        const crit = Math.random() * 100 < unit.critPct;
        let dmg = elemRel.relation === 'mien_nhiem'
          ? 0
          : Math.max(6, Math.round((atkStat * atkMult * sk.powerMult - effDef * 0.44) * elemRel.mult * (crit ? 1.55 : 1) * (0.9 + Math.random() * 0.2)));
        if (eShield && dmg > 0) dmg = Math.max(3, Math.round(dmg * (1 - eShield.value)));
        if (activeTargetUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
          combat.enemyUnits = combat.enemyUnits.map((eu) => {
            if (eu.uid !== activeTargetUnit!.uid) return eu;
            const nextHp = Math.max(0, eu.hp - dmg);
            return { ...eu, hp: nextHp, defeated: nextHp <= 0 };
          });
          combat = syncPrimaryEnemyFieldsFromUnits(combat);
        } else {
          combat.enemyHp = Math.max(0, combat.enemyHp - dmg);
        }
        combat.hitSeq += 1;
        combat.lastElementRelation = elemRel.relation;
        combat.lastElementMult = elemRel.mult;
        combat.lastHit = {
          target: 'enemy',
          amount: dmg,
          text: elemRel.relation === 'mien_nhiem' ? 'Miễn nhiễm' : crit ? `${sk.name} -${dmg}` : `-${dmg}`,
          key: combat.hitSeq,
          element: sk.element === 'Vô' ? unit.element : sk.element,
          isCrit: crit,
          attacker: 'companion',
          relation: elemRel.relation,
        };
        combat.logs.push({
          turn: combat.turn,
          actor: 'companion',
          text: `${unit.name} thi triển ${sk.name}${elemRel.relation === 'khac' ? ' [Khắc chế]' : elemRel.relation === 'bi_khac' ? ' [Bị khắc]' : ''}${crit ? ' (Bạo kích!)' : ''} lên ${tName}, gây ${dmg} sát thương!`,
          kind: crit ? 'crit' : 'damage',
        });
        // Bloodline Cửu Vĩ bonus heal owner slightly
        if (sk.id === 'bsk_cuu_vi_thien_phan') {
          const healOwner = Math.max(12, Math.round(dmg * 0.25));
          player = { ...player, stats: { ...player.stats, hp: Math.min(player.stats.maxHp, player.stats.hp + healOwner) } };
          combat.logs.push({ turn: combat.turn, actor: 'companion', text: `Huyết mạch Cửu Vĩ phản hồi ${healOwner} HP cho ${player.name}.`, kind: 'heal' });
        }
      }
    } else {
      combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${unit.name} thi triển ${sk.name}!`, kind: 'buff' });
    }

    if (sk.statBuff) {
      unit.tempAtkPct = (unit.tempAtkPct ?? 0) + (sk.statBuff.atkPct ?? 0);
      unit.tempDefPct = (unit.tempDefPct ?? 0) + (sk.statBuff.defPct ?? 0);
      unit.tempEvaPct = (unit.tempEvaPct ?? 0) + (sk.statBuff.evaPct ?? 0);
      unit.tempAccPct = (unit.tempAccPct ?? 0) + (sk.statBuff.accPct ?? 0);
      unit.tempBuffTurns = Math.max(unit.tempBuffTurns ?? 0, sk.statBuff.turns);
    }

    if (sk.effect && Math.random() <= sk.effect.chance) {
      const st: StatusEffect = {
        id: sk.effect.id,
        name: sk.effect.name,
        turns: sk.effect.turns,
        value: sk.effect.value,
        isBuff: sk.effect.isBuff,
      };
      if (sk.effect.target === 'self') {
        unit.statuses = upsertStatusLocal(unit.statuses, st);
      } else if (sk.effect.target === 'owner') {
        combat.playerStatuses = upsertStatusLocal(combat.playerStatuses, st);
        combat.logs.push({ turn: combat.turn, actor: 'companion', text: `${player.name} nhận [${st.name}] (${st.turns} lượt).`, kind: 'buff' });
      } else {
        if (activeTargetUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
          const targetUid = activeTargetUnit.uid;
          const targetName = activeTargetUnit.name;
          const resPct = activeTargetUnit.statusResPct ?? combat.enemyStatusResPct ?? 0;
          let appliedFlag = false;
          combat.enemyUnits = combat.enemyUnits.map((eu) => {
            if (eu.uid !== targetUid) return eu;
            const res = applyStatusEffect(eu.statuses, st, { statusResPct: resPct });
            appliedFlag = res.applied;
            return { ...eu, statuses: res.next };
          });
          combat = syncPrimaryEnemyFieldsFromUnits(combat);
          if (appliedFlag) {
            combat.logs.push({ turn: combat.turn, actor: 'system', text: `${targetName} bị [${st.name}] (${st.turns} lượt).`, kind: 'debuff' });
          }
        } else {
          const res = applyStatusEffect(combat.enemyStatuses, st, { statusResPct: combat.enemyStatusResPct ?? 0 });
          combat.enemyStatuses = res.next;
          if (res.applied) {
            combat.logs.push({ turn: combat.turn, actor: 'system', text: `${combat.enemyName} bị [${st.name}] (${st.turns} lượt).`, kind: 'debuff' });
          }
        }
      }
    }
  }

  units[idx] = unit;
  combat.companions = units;
  combat = advanceTurnOrder(combat, player);
  return { combat, player, ok: true };
}

export function pickAiCompanionAction(
  combat: CombatState,
  unit: CombatBeastUnit,
  player: PlayerState
): CompanionAction {
  const availableSkills = unit.skillIds
    .map((id) => getBeastSkillById(id, unit.customSkills))
    .filter(
      (sk): sk is BeastSkillDef =>
        Boolean(sk) &&
        !sk!.isPassive &&
        unit.realmIndex >= sk!.minRealm &&
        unit.mp >= sk!.mpCost &&
        (unit.cooldowns[sk!.id] ?? 0) <= 0
    );

  const ownerHpPct = player.stats.hp / Math.max(1, player.stats.maxHp);
  const unitHpPct = unit.hp / Math.max(1, unit.maxHp);

  // Protect low HP owner
  if (ownerHpPct < 0.45) {
    const healSk = availableSkills.find((s) => s.target === 'owner' && s.category === 'hoi_phuc');
    if (healSk) return { kind: 'skill', beastUid: unit.uid, skillId: healSk.id, target: 'owner' };
    const guardSk = availableSkills.find((s) => s.target === 'owner' && s.effect?.id === 'shield');
    if (guardSk) return { kind: 'skill', beastUid: unit.uid, skillId: guardSk.id, target: 'owner' };
    if (unit.role === 'combat') return { kind: 'guard_owner', beastUid: unit.uid };
  }

  // Self-preservation
  if (unitHpPct < 0.35) {
    const defSk = availableSkills.find((s) => s.target === 'self' && (s.category === 'phong_thu' || s.statBuff?.evaPct));
    if (defSk) return { kind: 'skill', beastUid: unit.uid, skillId: defSk.id, target: 'self' };
    return { kind: 'defend', beastUid: unit.uid };
  }

  // Prefer strongest ready offensive / bloodline skill
  const offensive = availableSkills
    .filter((s) => s.target === 'enemy')
    .sort((a, b) => b.powerMult - a.powerMult);
  if (offensive.length > 0) {
    return { kind: 'skill', beastUid: unit.uid, skillId: offensive[0].id, target: 'enemy' };
  }

  return { kind: 'attack', beastUid: unit.uid };
}

export function executeComboCombatAction(
  combatIn: CombatState,
  playerIn: PlayerState,
  beastUid: string,
  playerAtk: number,
  playerElement?: CombatState['enemyElement']
): { combat: CombatState; player: PlayerState; ok: boolean; message?: string } {
  if (combatIn.finished || (combatIn.activeTurnActor ?? (combatIn.isPlayerTurn ? 'player' : 'enemy')) !== 'player') {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Chưa đến lượt chủ nhân.' };
  }
  if ((combatIn.comboCooldown ?? 0) > 0) {
    return { combat: combatIn, player: playerIn, ok: false, message: `Hợp kích đang hồi chiêu (${combatIn.comboCooldown} lượt).` };
  }
  const units = [...(combatIn.companions ?? [])];
  const idx = units.findIndex((c) => c.uid === beastUid && !c.defeated && !c.recalled && c.hp > 0);
  if (idx < 0) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Linh thú không đủ điều kiện hợp kích.' };
  }
  const unit = { ...units[idx] };
  if (
    combatIn.playerStatuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0) ||
    unit.statuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0)
  ) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Chủ nhân hoặc linh thú đang bị khống chế, không thể hợp kích.' };
  }
  if (!hasAnyAliveEnemy(combatIn)) {
    return { combat: combatIn, player: playerIn, ok: false, message: 'Mục tiêu đã bị đánh bại.' };
  }

  const combo = findComboForBeast(unit.element, playerElement);
  if (playerIn.stats.mp < combo.playerMpCost) {
    return { combat: combatIn, player: playerIn, ok: false, message: `Cần ${combo.playerMpCost} MP của chủ nhân để hợp kích.` };
  }
  if (unit.mp < combo.beastMpCost) {
    return { combat: combatIn, player: playerIn, ok: false, message: `${unit.name} cần ${combo.beastMpCost} MP để hợp kích.` };
  }

  const player: PlayerState = {
    ...playerIn,
    stats: { ...playerIn.stats, mp: playerIn.stats.mp - combo.playerMpCost },
  };
  unit.mp -= combo.beastMpCost;
  units[idx] = unit;

  const syncedCombatIn = reconcilePrimaryEnemyUnit(combatIn);
  const targetUnit = selectAliveEnemyTarget(syncedCombatIn);
  const tName = targetUnit ? targetUnit.name : syncedCombatIn.enemyName;
  const tStatuses = targetUnit ? targetUnit.statuses : syncedCombatIn.enemyStatuses;
  const tDef = targetUnit ? targetUnit.physDef : syncedCombatIn.enemyDef;

  const techExt = computeTechniqueBonuses(player).extended;
  const comboBoost = 1 + (techExt.beastDmgPct ?? 0) / 100;
  const eBreak = tStatuses.find((s) => s.id === 'armor_break');
  const effDef = tDef * (eBreak ? 1 - eBreak.value : 1);
  const raw = (playerAtk + Math.max(unit.physAtk, unit.magAtk) * 0.85) * combo.powerMult * comboBoost;
  const dmg = Math.max(12, Math.round((raw - effDef * 0.45) * (0.94 + Math.random() * 0.12)));

  let combat: CombatState = {
    ...syncedCombatIn,
    companions: units,
    enemyStatuses: [...syncedCombatIn.enemyStatuses],
    playerStatuses: [...syncedCombatIn.playerStatuses],
    comboCooldown: combo.cooldown ?? COMBO_COOLDOWN_TURNS,
    hitSeq: syncedCombatIn.hitSeq + 1,
    logs: [
      ...syncedCombatIn.logs,
      {
        turn: combatIn.turn,
        actor: 'player',
        text: `HỢP KÍCH [${combo.name}] cùng ${unit.name}, gây ${dmg} sát thương lên ${tName}!`,
        kind: 'crit',
      },
    ],
  };

  if (targetUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
    combat.enemyUnits = combat.enemyUnits.map((eu) => {
      if (eu.uid !== targetUnit.uid) return eu;
      const nextHp = Math.max(0, eu.hp - dmg);
      return { ...eu, hp: nextHp, defeated: nextHp <= 0 };
    });
    combat = syncPrimaryEnemyFieldsFromUnits(combat);
  } else {
    combat.enemyHp = Math.max(0, combatIn.enemyHp - dmg);
  }

  combat.lastHit = {
    target: 'enemy',
    amount: dmg,
    text: `Hợp kích -${dmg}`,
    key: combat.hitSeq,
    element: unit.element !== 'Vô' ? unit.element : playerElement,
    isCrit: true,
    isCombo: true,
    attacker: 'player',
  };

  if (combo.shieldValue) {
    combat.playerStatuses = upsertStatusLocal(combat.playerStatuses, {
      id: 'shield',
      name: 'Hộ thuẫn',
      turns: 2,
      value: combo.shieldValue,
      isBuff: true,
    });
  }
  if (combo.effect && Math.random() <= combo.effect.chance) {
    const comboSt: StatusEffect = {
      id: combo.effect.id,
      name: combo.effect.name,
      turns: combo.effect.turns,
      value: combo.effect.value,
      isBuff: combo.effect.isBuff,
    };
    if (combo.effect.target === 'enemy') {
      if (targetUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
        const resPct = targetUnit.statusResPct ?? combat.enemyStatusResPct ?? 0;
        combat.enemyUnits = combat.enemyUnits.map((eu) =>
          eu.uid === targetUnit.uid ? { ...eu, statuses: applyStatusEffect(eu.statuses, comboSt, { statusResPct: resPct }).next } : eu
        );
        combat = syncPrimaryEnemyFieldsFromUnits(combat);
      } else {
        combat.enemyStatuses = applyStatusEffect(combat.enemyStatuses, comboSt, { statusResPct: combat.enemyStatusResPct ?? 0 }).next;
      }
    } else {
      combat.playerStatuses = upsertStatusLocal(combat.playerStatuses, comboSt);
    }
  }

  combat = advanceTurnOrder(combat, player, { preserveComboCooldown: true });
  return { combat, player, ok: true, message: `Đã thi triển ${combo.name}!` };
}

export function applyEnemyAttackToCompanion(
  combat: CombatState,
  unitIdx: number,
  rawDmg: number,
  effect?: { id: StatusEffect['id']; name: string; turns: number; value: number; chance: number; isBuff: boolean }
): CombatState {
  const units = [...(combat.companions ?? [])];
  const unit = { ...units[unitIdx], statuses: [...units[unitIdx].statuses] };
  const eva = clamp(unit.evaPct + (unit.tempEvaPct ?? 0), 0, 60);

  if (Math.random() * 100 < eva) {
    const hitSeq = combat.hitSeq + 1;
    return {
      ...combat,
      hitSeq,
      lastHit: { target: unit.uid, amount: 0, text: 'Né!', key: hitSeq },
      logs: [
        ...combat.logs,
        { turn: combat.turn, actor: 'companion', text: `${unit.name} linh hoạt né đòn của ${combat.enemyName}!`, kind: 'buff' },
      ],
    };
  }

  const defMult = 1 + (unit.tempDefPct ?? 0) / 100;
  const effDef = unit.physDef * defMult;
  let dmg = Math.max(3, Math.round(rawDmg - effDef * 0.45));
  if (unit.defending) dmg = Math.max(2, Math.round(dmg * 0.5));
  const shield = unit.statuses.find((s) => s.id === 'shield');
  if (shield) dmg = Math.max(2, Math.round(dmg * (1 - shield.value)));

  unit.hp = Math.max(0, unit.hp - dmg);
  const logs = [...combat.logs];
  const hitSeq = combat.hitSeq + 1;
  logs.push({
    turn: combat.turn,
    actor: 'enemy',
    text: `${combat.enemyName} công kích ${unit.name}, gây ${dmg} sát thương!`,
    kind: 'damage',
  });

  if (effect && Math.random() <= effect.chance) {
    if (Math.random() * 100 >= unit.statusResPct) {
      unit.statuses = upsertStatusLocal(unit.statuses, {
        id: effect.id,
        name: effect.name,
        turns: effect.turns,
        value: effect.value,
        isBuff: effect.isBuff,
      });
    }
  }

  let defeatedCompanionIds = [...(combat.defeatedCompanionIds ?? [])];
  if (unit.hp <= 0) {
    unit.defeated = true;
    unit.guardingTarget = null;
    if (!defeatedCompanionIds.includes(unit.uid)) defeatedCompanionIds.push(unit.uid);
    logs.push({
      turn: combat.turn,
      actor: 'system',
      text: `${unit.name} bị đánh bại, chuyển sang trạng thái Trọng Thương (không thể triệu hồi lại trong trận)!`,
      kind: 'debuff',
    });
  }

  units[unitIdx] = unit;
  return {
    ...combat,
    companions: units,
    defeatedCompanionIds,
    hitSeq,
    lastHit: { target: unit.uid, amount: dmg, text: `-${dmg}`, key: hitSeq, element: combat.enemyElement, attacker: 'enemy' },
    logs,
  };
}
