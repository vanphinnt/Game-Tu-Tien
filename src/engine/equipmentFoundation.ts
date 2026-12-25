import {
  APPRAISE_COST_BASE,
  ENHANCE_MAX_LEVEL,
  EQUIP_SLOT_META,
  EQUIP_SLOT_ORDER,
  EQUIPMENT_HIDDEN_AFFIXES,
  EQUIPMENT_HIDDEN_AFFIX_MAP,
  QUALITY_9_META,
  REFINE_MAX_LEVEL,
  SOCKETABLE_STONE_MAP,
  SOCKET_COST_STONES,
  UNSOCKET_COST_STONES,
  getEnhanceRule,
  getRefineRule,
} from '../data/equipmentData';
import { ITEM_MAP, REALMS, SPIRIT_ROOT_MAP, TECHNIQUE_MAP } from '../data/gameData';
import type {
  ActivePillBuff,
  CoreStats,
  EquipSlot,
  EquipmentInstanceState,
  ExtendedStats,
  ItemDef,
  LogEntry,
  PlayerState,
  WorldState,
} from '../types/game';
import { p4AddItem, p4Clamp, p4GetItemQty, p4Log, p4RemoveItem } from './deepCrafting';
import { clearLegacyNoticeForSlot } from './items/equipmentManager';
import { canEquipItem } from './items/itemEligibility';
import {
  computeEquipmentBonusesShared,
  computeItemStatBreakdownShared,
  getEffectiveEnhanceCap,
  getEffectiveHiddenAffixChance,
  getEffectiveMaxDurability,
  type UnifiedStatBreakdownRow,
} from './items/itemStats';
import { setSecretArtSlot, toggleSecondaryTechniqueSlot } from './items/techniqueManager';
import { PILL_BACKLASH_CONFIG } from './items/pillToxicity';

export const MAX_SECONDARY_TECHNIQUES = 2;

export function createEmptyExtendedStats(): ExtendedStats {
  return {
    accPct: 0,
    evaPct: 0,
    critPct: 0,
    critResPct: 0,
    armorPenPct: 0,
    statusResPct: 0,
    lifestealPct: 0,
    mpDrainPct: 0,
    skillDmgPct: 0,
    elementDmgPct: 0,
    beastDmgPct: 0,
    tribulationResistPct: 0,
    pillEffPct: 0,
    detectPct: 0,
    cultivationPct: 0,
    beastStatPct: 0,
    magPenPct: 0,
    critDmgPct: 0,
    elementResPct: 0,
    hpRegenFlat: 0,
    mpRegenFlat: 0,
  };
}

export function addExtendedStats(target: ExtendedStats, src?: ExtendedStats): void {
  if (!src) return;
  target.accPct = (target.accPct ?? 0) + (src.accPct ?? 0);
  target.evaPct = (target.evaPct ?? 0) + (src.evaPct ?? 0);
  target.critPct = (target.critPct ?? 0) + (src.critPct ?? 0);
  target.critResPct = (target.critResPct ?? 0) + (src.critResPct ?? 0);
  target.armorPenPct = (target.armorPenPct ?? 0) + (src.armorPenPct ?? 0);
  target.statusResPct = (target.statusResPct ?? 0) + (src.statusResPct ?? 0);
  target.lifestealPct = (target.lifestealPct ?? 0) + (src.lifestealPct ?? 0);
  target.mpDrainPct = (target.mpDrainPct ?? 0) + (src.mpDrainPct ?? 0);
  target.skillDmgPct = (target.skillDmgPct ?? 0) + (src.skillDmgPct ?? 0);
  target.elementDmgPct = (target.elementDmgPct ?? 0) + (src.elementDmgPct ?? 0);
  target.beastDmgPct = (target.beastDmgPct ?? 0) + (src.beastDmgPct ?? 0);
  target.tribulationResistPct = (target.tribulationResistPct ?? 0) + (src.tribulationResistPct ?? 0);
  target.pillEffPct = (target.pillEffPct ?? 0) + (src.pillEffPct ?? 0);
  target.detectPct = (target.detectPct ?? 0) + (src.detectPct ?? 0);
  target.cultivationPct = (target.cultivationPct ?? 0) + (src.cultivationPct ?? 0);
  target.beastStatPct = (target.beastStatPct ?? 0) + (src.beastStatPct ?? 0);
  target.magPenPct = (target.magPenPct ?? 0) + (src.magPenPct ?? 0);
  target.critDmgPct = (target.critDmgPct ?? 0) + (src.critDmgPct ?? 0);
  target.elementResPct = (target.elementResPct ?? 0) + (src.elementResPct ?? 0);
  target.hpRegenFlat = (target.hpRegenFlat ?? 0) + (src.hpRegenFlat ?? 0);
  target.mpRegenFlat = (target.mpRegenFlat ?? 0) + (src.mpRegenFlat ?? 0);
}

export function clampExtendedStats(ext: ExtendedStats): ExtendedStats {
  return {
    accPct: p4Clamp(Math.round(ext.accPct ?? 0), 0, 80),
    evaPct: p4Clamp(Math.round(ext.evaPct ?? 0), 0, 65),
    critPct: p4Clamp(Math.round(ext.critPct ?? 0), 0, 75),
    critResPct: p4Clamp(Math.round(ext.critResPct ?? 0), 0, 65),
    armorPenPct: p4Clamp(Math.round(ext.armorPenPct ?? 0), 0, 70),
    statusResPct: p4Clamp(Math.round(ext.statusResPct ?? 0), 0, 80),
    lifestealPct: p4Clamp(Math.round(ext.lifestealPct ?? 0), 0, 40),
    mpDrainPct: p4Clamp(Math.round(ext.mpDrainPct ?? 0), 0, 35),
    skillDmgPct: p4Clamp(Math.round(ext.skillDmgPct ?? 0), 0, 120),
    elementDmgPct: p4Clamp(Math.round(ext.elementDmgPct ?? 0), 0, 120),
    beastDmgPct: p4Clamp(Math.round(ext.beastDmgPct ?? 0), 0, 100),
    tribulationResistPct: p4Clamp(Math.round(ext.tribulationResistPct ?? 0), 0, 65),
    pillEffPct: p4Clamp(Math.round(ext.pillEffPct ?? 0), 0, 80),
    detectPct: p4Clamp(Math.round(ext.detectPct ?? 0), 0, 85),
    cultivationPct: p4Clamp(Math.round(ext.cultivationPct ?? 0), 0, 100),
    beastStatPct: p4Clamp(Math.round(ext.beastStatPct ?? 0), 0, 100),
    magPenPct: p4Clamp(Math.round(ext.magPenPct ?? 0), 0, 70),
    critDmgPct: p4Clamp(Math.round(ext.critDmgPct ?? 0), 0, 110),
    elementResPct: p4Clamp(Math.round(ext.elementResPct ?? 0), 0, 65),
    hpRegenFlat: p4Clamp(Math.round(ext.hpRegenFlat ?? 0), 0, 500),
    mpRegenFlat: p4Clamp(Math.round(ext.mpRegenFlat ?? 0), 0, 250),
  };
}

function addCoreStats(target: Partial<CoreStats>, src?: Partial<CoreStats>, mult = 1): void {
  if (!src) return;
  if (src.maxHp) target.maxHp = (target.maxHp ?? 0) + Math.round(src.maxHp * mult);
  if (src.maxMp) target.maxMp = (target.maxMp ?? 0) + Math.round(src.maxMp * mult);
  if (src.atk) target.atk = (target.atk ?? 0) + Math.round(src.atk * mult);
  if (src.def) target.def = (target.def ?? 0) + Math.round(src.def * mult);
  if (src.spd) target.spd = (target.spd ?? 0) + Math.round(src.spd * mult);
  if (src.spiritSense) target.spiritSense = (target.spiritSense ?? 0) + Math.round(src.spiritSense * mult);
  if (src.comprehension) target.comprehension = (target.comprehension ?? 0) + Math.round(src.comprehension * mult);
  if (src.rootBone) target.rootBone = (target.rootBone ?? 0) + Math.round(src.rootBone * mult);
  if (src.luck) target.luck = (target.luck ?? 0) + Math.round(src.luck * mult);
}

export function ensurePhase5Defaults(player: PlayerState): PlayerState {
  const equipmentStates = player.equipmentStates ? { ...player.equipmentStates } : {};
  const secondaryTechniqueIds = Array.isArray(player.secondaryTechniqueIds)
    ? player.secondaryTechniqueIds.filter((id) => typeof id === 'string').slice(0, MAX_SECONDARY_TECHNIQUES)
    : [];
  const activeSecretArtId = typeof player.activeSecretArtId === 'string' ? player.activeSecretArtId : null;
  const techniqueMastery = player.techniqueMastery ? { ...player.techniqueMastery } : {};
  const activePillBuffs = Array.isArray(player.activePillBuffs) ? player.activePillBuffs.map((b) => ({ ...b })) : [];
  const pillCooldowns = player.pillCooldowns ? { ...player.pillCooldowns } : {};
  const overRealmPillSlowdownDays =
    typeof player.overRealmPillSlowdownDays === 'number' && Number.isFinite(player.overRealmPillSlowdownDays)
      ? Math.max(0, player.overRealmPillSlowdownDays)
      : 0;
  const overRealmPillSlowdownPct =
    overRealmPillSlowdownDays > 0 && typeof player.overRealmPillSlowdownPct === 'number'
      ? Math.max(0, Math.min(PILL_BACKLASH_CONFIG.maxSlowdownPct, player.overRealmPillSlowdownPct))
      : 0;

  return {
    ...player,
    equipped: { ...player.equipped },
    equipmentStates,
    secondaryTechniqueIds,
    activeSecretArtId,
    techniqueMastery,
    activePillBuffs,
    pillCooldowns,
    overRealmPillSlowdownDays,
    overRealmPillSlowdownPct,
  };
}

export function getEquipmentInstanceState(
  player: PlayerState,
  slot: EquipSlot,
  itemId: string
): EquipmentInstanceState {
  const existing = player.equipmentStates?.[slot];
  if (existing && Number.isFinite(existing.maxDurability) && existing.maxDurability > 0) {
    return existing;
  }
  const def = ITEM_MAP[itemId];
  const maxDur = def ? getEffectiveMaxDurability(def) : 100;
  return {
    enhanceLevel: 0,
    refineLevel: 0,
    durability: maxDur,
    maxDurability: maxDur,
    socketedStoneId: null,
    appraised: false,
    hiddenAffixIds: [],
  };
}

export function canEquipItemInSlot(item: ItemDef, slot: EquipSlot): boolean {
  if (!item.equipSlot) return false;
  if (item.equipSlot === slot) return true;
  if (
    (item.acceptDualRing || item.equipSlot === 'ring_left' || item.equipSlot === 'ring_right') &&
    (slot === 'ring_left' || slot === 'ring_right')
  ) {
    return true;
  }
  return false;
}

export function checkItemRequirements(
  player: PlayerState,
  item: ItemDef
): { ok: boolean; reasons: string[] } {
  const check = canEquipItem(player, item);
  return { ok: check.ok, reasons: check.reasons };
}

export function countEquippedCopies(player: PlayerState, itemId: string): number {
  let count = 0;
  for (const slot of EQUIP_SLOT_ORDER) {
    if (player.equipped[slot] === itemId) count += 1;
  }
  return count;
}

export function isItemCurrentlyEquipped(player: PlayerState, itemId: string): boolean {
  return countEquippedCopies(player, itemId) > 0;
}

/**
 * Single source of truth for ALL 12 base equipment slots in `player.equipped`.
 * Skips any item with durability <= 0.
 * Forged equipment is handled separately (mutually exclusive per slot).
 */
export function computeEquipmentBonuses(player: PlayerState): {
  stats: Partial<CoreStats>;
  extended: ExtendedStats;
} {
  return computeEquipmentBonusesShared(
    player,
    getEquipmentInstanceState,
    createEmptyExtendedStats
  );
}

export type ItemStatBreakdownRow = UnifiedStatBreakdownRow;

/**
 * Computes exact per-stat breakdown matching computeEquipmentBonuses() 1:1 with zero drift.
 */
export function computeItemStatBreakdown(
  item: ItemDef,
  inst?: EquipmentInstanceState | null
): ItemStatBreakdownRow[] {
  return computeItemStatBreakdownShared(item, inst);
}

export function formatStatBreakdownFormula(row: ItemStatBreakdownRow): string {
  const parts: string[] = [String(row.base)];
  if (row.enhanceBonus !== 0) parts.push(`(${row.enhanceBonus >= 0 ? '+' : ''}${row.enhanceBonus})`);
  if (row.refineBonus !== 0) parts.push(`(${row.refineBonus >= 0 ? '+' : ''}${row.refineBonus})`);
  if (row.gemBonus !== 0) parts.push(`(${row.gemBonus >= 0 ? '+' : ''}${row.gemBonus} ngọc)`);
  if (row.affixBonus !== 0) parts.push(`(${row.affixBonus >= 0 ? '+' : ''}${row.affixBonus} phụ)`);
  if (parts.length === 1) return `${row.base}`;
  return `${parts.join(' ')} = ${row.total}`;
}

export function computeTechniqueBonuses(player: PlayerState): {
  stats: Partial<CoreStats>;
  extended: ExtendedStats;
  cultivationMultBonus: number;
} {
  const stats: Partial<CoreStats> = {};
  const extended = createEmptyExtendedStats();
  let cultivationMultBonus = 0;

  const main = TECHNIQUE_MAP[player.activeTechniqueId];
  const rootElements = new Set(
    player.spiritRoots?.entries.map((e) => e.element) ??
      SPIRIT_ROOT_MAP[player.spiritRootId]?.elements ??
      []
  );
  let resonancePct = 0;
  if (main) {
    addCoreStats(stats, main.passiveStats, 1);
    addExtendedStats(extended, main.passiveExtended);
    // Stage 11.4: Cultivation elemental affinity is computed ONCE in getTechniqueCultivationMultiplier()
    // (never double-counted into extended.cultivationPct here). Keep combat stat synergy (+12%).
    if (main.element !== 'Vô' && rootElements.has(main.element)) {
      stats.atk = (stats.atk ?? 0) + Math.round(main.atkBonus * 0.12);
      stats.def = (stats.def ?? 0) + Math.round(main.defBonus * 0.12);
      stats.maxMp = (stats.maxMp ?? 0) + Math.round(main.mpBonus * 0.12);
    }
  }

  const secondaries = (player.secondaryTechniqueIds ?? []).slice(0, MAX_SECONDARY_TECHNIQUES);
  for (const id of secondaries) {
    if (id === player.activeTechniqueId) continue;
    const t = TECHNIQUE_MAP[id];
    if (!t) continue;
    const resMult = t.element !== 'Vô' && rootElements.has(t.element) ? 1.08 : 1.0;
    if (resMult > 1) resonancePct += 4;
    // Secondary techniques contribute 60% of atk/def/mp + full passiveStats/extended (bounded resonance)
    stats.atk = (stats.atk ?? 0) + Math.round(t.atkBonus * 0.6 * resMult);
    stats.def = (stats.def ?? 0) + Math.round(t.defBonus * 0.6 * resMult);
    stats.maxMp = (stats.maxMp ?? 0) + Math.round(t.mpBonus * 0.6 * resMult);
    addCoreStats(stats, t.passiveStats, 1);
    addExtendedStats(extended, t.passiveExtended);
    cultivationMultBonus += Math.max(0, (t.cultivationMult - 1) * 0.35);
  }

  // Cap total resonance bonus at 20%
  if (resonancePct > 0) {
    extended.cultivationPct = (extended.cultivationPct ?? 0) + Math.min(20, resonancePct);
  }

  if (player.activeSecretArtId) {
    const art = TECHNIQUE_MAP[player.activeSecretArtId];
    if (art) {
      stats.atk = (stats.atk ?? 0) + art.atkBonus;
      stats.def = (stats.def ?? 0) + art.defBonus;
      stats.maxMp = (stats.maxMp ?? 0) + art.mpBonus;
      addCoreStats(stats, art.passiveStats, 1);
      addExtendedStats(extended, art.passiveExtended);
    }
  }

  return { stats, extended, cultivationMultBonus: Math.min(0.45, cultivationMultBonus) };
}

export function computeActivePillBuffBonuses(player: PlayerState): {
  stats: Partial<CoreStats>;
  extended: ExtendedStats;
  cultivationMultBonus: number;
} {
  const stats: Partial<CoreStats> = {};
  const extended = createEmptyExtendedStats();
  let cultivationMultBonus = 0;

  for (const b of player.activePillBuffs ?? []) {
    if (b.daysLeft <= 0) continue;
    addCoreStats(stats, b.statBonus, 1);
    addExtendedStats(extended, b.extendedBonus);
    cultivationMultBonus += b.cultivationMultBonus ?? 0;
  }

  return { stats, extended, cultivationMultBonus };
}

export function equipItemToSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  itemId: string,
  requestedSlot?: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string; slot?: EquipSlot } {
  const item = ITEM_MAP[itemId];
  if (!item || !item.equipSlot) {
    return { player, logs, ok: false, message: 'Vật phẩm này không phải trang bị.' };
  }
  if (item.completeness && item.completeness !== 'complete') {
    return { player, logs, ok: false, message: `${item.name} là phôi/mảnh vỡ chưa hoàn chỉnh, không thể trang bị.` };
  }
  const ownedQty = p4GetItemQty(player, itemId);
  const alreadyEquippedCount = countEquippedCopies(player, itemId);
  if (ownedQty <= 0) {
    return { player, logs, ok: false, message: 'Ngươi không có trang bị này trong túi.' };
  }

  const slot: EquipSlot = requestedSlot ?? item.equipSlot;
  if (!canEquipItemInSlot(item, slot)) {
    return {
      player,
      logs,
      ok: false,
      message: `${item.name} không thể trang bị vào ô ${EQUIP_SLOT_META[slot].label}.`,
    };
  }

  // Prevent equipping the exact same single ring copy into both ring_left and ring_right
  if (player.equipped[slot] !== itemId && alreadyEquippedCount >= ownedQty) {
    return {
      player,
      logs,
      ok: false,
      message: `Ngươi chỉ có ${ownedQty} ${item.name} và đã trang bị hết.`,
    };
  }

  const req = canEquipItem(player, item, { slot });
  if (!req.ok) {
    return { player, logs, ok: false, message: `Chưa đủ điều kiện: ${req.reason ?? req.reasons.join(', ')}.` };
  }

  const p0 = clearLegacyNoticeForSlot(ensurePhase5Defaults(player), slot);
  const nextEquipped: Partial<Record<EquipSlot, string>> = { ...p0.equipped, [slot]: itemId };

  // Mutually exclusive with forged instance on the same slot
  const nextForged = { ...(p0.equippedForged ?? {}) };
  if (nextForged[slot]) {
    delete nextForged[slot];
  }

  // Preserve or create clean equipment state for this slot
  const nextStates = { ...(p0.equipmentStates ?? {}) };
  const prevState = nextStates[slot];
  if (!prevState || p0.equipped[slot] !== itemId) {
    const maxDur = getEffectiveMaxDurability(item);
    nextStates[slot] = {
      enhanceLevel: 0,
      refineLevel: 0,
      durability: maxDur,
      maxDurability: maxDur,
      socketedStoneId: null,
      appraised: false,
      hiddenAffixIds: [],
    };
  }

  const nextPlayer: PlayerState = {
    ...p0,
    equipped: nextEquipped,
    equippedForged: nextForged,
    equipmentStates: nextStates,
  };
  const nextLogs = p4Log(logs, world.day, 'tu_luyen', `Trang bị ${item.name} vào ô ${EQUIP_SLOT_META[slot].label}.`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    message: `Đã trang bị ${item.name} (${EQUIP_SLOT_META[slot].label}).`,
    slot,
  };
}

export function unequipItemFromSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) {
    return { player, logs, ok: false, message: 'Ô trang bị đang trống.' };
  }
  const item = ITEM_MAP[itemId];
  const inst = p0.equipmentStates?.[slot];

  let nextPlayer: PlayerState = clearLegacyNoticeForSlot({ ...p0 }, slot);
  // Return socketed spirit stone cleanly to inventory so player never loses paid resources
  if (inst?.socketedStoneId) {
    nextPlayer = p4AddItem(nextPlayer, inst.socketedStoneId, 1);
  }
  const nextEquipped = { ...nextPlayer.equipped };
  delete nextEquipped[slot];
  const nextStates = { ...(nextPlayer.equipmentStates ?? {}) };
  delete nextStates[slot];
  nextPlayer.equipped = nextEquipped;
  nextPlayer.equipmentStates = nextStates;

  const stoneNote = inst?.socketedStoneId ? ' (đã tháo linh thạch về túi)' : '';
  const nextLogs = p4Log(logs, world.day, 'tu_luyen', `Tháo ${item?.name ?? itemId} khỏi ô ${EQUIP_SLOT_META[slot].label}${stoneNote}.`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    message: `Đã tháo ${item?.name ?? itemId}${stoneNote}.`,
  };
}

export function enhanceEquippedSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; success: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) return { player, logs, ok: false, success: false, message: 'Ô trang bị đang trống.' };
  const item = ITEM_MAP[itemId];
  if (!item) return { player, logs, ok: false, success: false, message: 'Trang bị không hợp lệ.' };

  const inst = { ...getEquipmentInstanceState(p0, slot, itemId) };
  const qCap = getEffectiveEnhanceCap(item, ENHANCE_MAX_LEVEL);
  if (inst.enhanceLevel >= qCap) {
    return {
      player,
      logs,
      ok: false,
      success: false,
      message: `${item.name} đã đạt giới hạn cường hóa (+${qCap}).`,
    };
  }
  const rule = getEnhanceRule(inst.enhanceLevel + 1);
  if (p0.spiritStones < rule.stoneCost) {
    return {
      player,
      logs,
      ok: false,
      success: false,
      message: `Cần ${rule.stoneCost} linh thạch để cường hóa +${inst.enhanceLevel + 1}.`,
    };
  }

  let nextPlayer: PlayerState = { ...p0, spiritStones: p0.spiritStones - rule.stoneCost };
  const success = Math.random() * 100 < rule.successPct;
  let message = '';
  if (success) {
    inst.enhanceLevel += 1;
    message = `Cường hóa thành công ${item.name} lên +${inst.enhanceLevel}!`;
  } else {
    inst.durability = Math.max(1, inst.durability - 6);
    if (rule.riskDowngrade && inst.enhanceLevel > 0) {
      inst.enhanceLevel -= 1;
      message = `Cường hóa thất bại! ${item.name} tụt xuống +${inst.enhanceLevel} (-6 độ bền).`;
    } else {
      message = `Cường hóa thất bại! ${item.name} giữ nguyên +${inst.enhanceLevel} (-6 độ bền).`;
    }
  }
  nextPlayer.equipmentStates = { ...(nextPlayer.equipmentStates ?? {}), [slot]: inst };
  const nextLogs = p4Log(logs, world.day, 'che_tao', message);
  return { player: nextPlayer, logs: nextLogs, ok: true, success, message };
}

export function refineEquippedSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) return { player, logs, ok: false, message: 'Ô trang bị đang trống.' };
  const item = ITEM_MAP[itemId];
  if (!item) return { player, logs, ok: false, message: 'Trang bị không hợp lệ.' };

  const inst = { ...getEquipmentInstanceState(p0, slot, itemId) };
  if (inst.refineLevel >= REFINE_MAX_LEVEL) {
    return { player, logs, ok: false, message: `${item.name} đã tinh luyện tối đa (+${REFINE_MAX_LEVEL}).` };
  }
  const rule = getRefineRule(inst.refineLevel + 1);
  if (p0.spiritStones < rule.stoneCost) {
    return { player, logs, ok: false, message: `Cần ${rule.stoneCost} linh thạch để tinh luyện.` };
  }
  const oreId = p4GetItemQty(p0, 'huyen_tinh_thiet') >= rule.oreCost ? 'huyen_tinh_thiet' : 'tinh_thiet';
  if (p4GetItemQty(p0, oreId) < rule.oreCost) {
    return {
      player,
      logs,
      ok: false,
      message: `Cần ${rule.oreCost}x ${ITEM_MAP[oreId]?.name ?? oreId} để tinh luyện.`,
    };
  }

  let nextPlayer = p4RemoveItem(p0, oreId, rule.oreCost);
  nextPlayer = { ...nextPlayer, spiritStones: nextPlayer.spiritStones - rule.stoneCost };
  inst.refineLevel += 1;
  inst.maxDurability += 12;
  inst.durability = Math.min(inst.maxDurability, inst.durability + 12);
  nextPlayer.equipmentStates = { ...(nextPlayer.equipmentStates ?? {}), [slot]: inst };

  const msg = `Tinh luyện thành công ${item.name} bậc ${inst.refineLevel}/${REFINE_MAX_LEVEL}!`;
  return { player: nextPlayer, logs: p4Log(logs, world.day, 'che_tao', msg), ok: true, message: msg };
}

export function socketStoneIntoSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot,
  stoneItemId: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) return { player, logs, ok: false, message: 'Ô trang bị đang trống.' };
  const item = ITEM_MAP[itemId];
  const stone = SOCKETABLE_STONE_MAP[stoneItemId];
  if (!item || !stone) return { player, logs, ok: false, message: 'Linh thạch khảm không hợp lệ.' };
  if (p4GetItemQty(p0, stoneItemId) <= 0) {
    return { player, logs, ok: false, message: `Không có ${stone.name} trong túi.` };
  }
  const inst = { ...getEquipmentInstanceState(p0, slot, itemId) };
  if (inst.socketedStoneId) {
    return { player, logs, ok: false, message: 'Trang bị đã khảm linh thạch. Hãy tháo trước khi khảm viên mới.' };
  }
  if (p0.spiritStones < SOCKET_COST_STONES) {
    return { player, logs, ok: false, message: `Cần ${SOCKET_COST_STONES} linh thạch làm phí khảm.` };
  }

  let nextPlayer = p4RemoveItem(p0, stoneItemId, 1);
  nextPlayer = { ...nextPlayer, spiritStones: nextPlayer.spiritStones - SOCKET_COST_STONES };
  inst.socketedStoneId = stoneItemId;
  nextPlayer.equipmentStates = { ...(nextPlayer.equipmentStates ?? {}), [slot]: inst };

  const msg = `Đã khảm ${stone.name} vào ${item.name}!`;
  return { player: nextPlayer, logs: p4Log(logs, world.day, 'che_tao', msg), ok: true, message: msg };
}

export function unsocketStoneFromSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) return { player, logs, ok: false, message: 'Ô trang bị đang trống.' };
  const inst = { ...getEquipmentInstanceState(p0, slot, itemId) };
  if (!inst.socketedStoneId) {
    return { player, logs, ok: false, message: 'Trang bị chưa khảm linh thạch.' };
  }
  if (p0.spiritStones < UNSOCKET_COST_STONES) {
    return { player, logs, ok: false, message: `Cần ${UNSOCKET_COST_STONES} linh thạch để tháo ngọc khảm.` };
  }

  const stoneId = inst.socketedStoneId;
  const stoneName = ITEM_MAP[stoneId]?.name ?? stoneId;
  let nextPlayer = p4AddItem(p0, stoneId, 1);
  nextPlayer = { ...nextPlayer, spiritStones: nextPlayer.spiritStones - UNSOCKET_COST_STONES };
  inst.socketedStoneId = null;
  nextPlayer.equipmentStates = { ...(nextPlayer.equipmentStates ?? {}), [slot]: inst };

  const msg = `Đã tháo ${stoneName} về túi trữ vật.`;
  return { player: nextPlayer, logs: p4Log(logs, world.day, 'che_tao', msg), ok: true, message: msg };
}

export function appraiseEquippedSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) return { player, logs, ok: false, message: 'Ô trang bị đang trống.' };
  const item = ITEM_MAP[itemId];
  if (!item) return { player, logs, ok: false, message: 'Trang bị không hợp lệ.' };

  const inst = { ...getEquipmentInstanceState(p0, slot, itemId) };
  if (inst.appraised) {
    return { player, logs, ok: false, message: `${item.name} đã được giám định rồi.` };
  }
  const cost = APPRAISE_COST_BASE + (item.minRealm ?? 0) * 20;
  if (p0.spiritStones < cost) {
    return { player, logs, ok: false, message: `Cần ${cost} linh thạch để giám định thuộc tính ẩn.` };
  }

  // Deterministic pseudo-random based on itemId + slot + world.day + wins
  const seedStr = `${itemId}:${slot}:${world.day}:${p0.wins}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const affixChance = getEffectiveHiddenAffixChance(item);
  const count = (item.minRealm ?? 0) >= 3 || affixChance >= 0.45 ? 2 : 1;
  const picked: string[] = [];
  for (let k = 0; k < count; k += 1) {
    const idx = (hash + k * 7) % EQUIPMENT_HIDDEN_AFFIXES.length;
    const affId = EQUIPMENT_HIDDEN_AFFIXES[idx].id;
    if (!picked.includes(affId)) picked.push(affId);
  }

  inst.appraised = true;
  inst.hiddenAffixIds = picked;
  const nextPlayer: PlayerState = {
    ...p0,
    spiritStones: p0.spiritStones - cost,
    equipmentStates: { ...(p0.equipmentStates ?? {}), [slot]: inst },
  };
  const labels = picked.map((id) => EQUIPMENT_HIDDEN_AFFIX_MAP[id]?.name ?? id).join(', ');
  const msg = `Giám định thành công ${item.name}: khai mở thuộc tính ẩn [${labels}]!`;
  return { player: nextPlayer, logs: p4Log(logs, world.day, 'che_tao', msg), ok: true, message: msg };
}

export function repairEquippedSlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  slot: EquipSlot
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const itemId = p0.equipped[slot];
  if (!itemId) return { player, logs, ok: false, message: 'Ô trang bị đang trống.' };
  const item = ITEM_MAP[itemId];
  const inst = { ...getEquipmentInstanceState(p0, slot, itemId) };
  if (inst.durability >= inst.maxDurability) {
    return { player, logs, ok: false, message: 'Trang bị còn nguyên vẹn.' };
  }
  const missing = inst.maxDurability - inst.durability;
  const cost = Math.max(5, Math.ceil(missing * 0.45));
  if (p0.spiritStones < cost) {
    return { player, logs, ok: false, message: `Cần ${cost} linh thạch để sửa chữa.` };
  }
  inst.durability = inst.maxDurability;
  const nextPlayer: PlayerState = {
    ...p0,
    spiritStones: p0.spiritStones - cost,
    equipmentStates: { ...(p0.equipmentStates ?? {}), [slot]: inst },
  };
  const msg = `Đã sửa chữa hoàn toàn ${item?.name ?? itemId} (-${cost} LT).`;
  return { player: nextPlayer, logs: p4Log(logs, world.day, 'che_tao', msg), ok: true, message: msg };
}

// =========================================================================
// TECHNIQUE SLOTS (1 Chủ tu + max 2 Phụ tu + 1 Bí thuật)
// =========================================================================

export function toggleSecondaryTechnique(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  techId: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const res = toggleSecondaryTechniqueSlot(p0, techId);
  if (!res.ok) {
    return { player, logs, ok: false, message: res.message };
  }
  return {
    player: res.player,
    logs: p4Log(logs, world.day, 'tu_luyen', res.message),
    ok: true,
    message: res.message,
  };
}

export function setActiveSecretArt(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  techId: string | null
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensurePhase5Defaults(player);
  const res = setSecretArtSlot(p0, techId);
  if (!res.ok) {
    return { player, logs, ok: false, message: res.message };
  }
  const logText = techId ? res.message : 'Đã thu hồi bí thuật kích hoạt.';
  return {
    player: res.player,
    logs: p4Log(logs, world.day, 'tu_luyen', logText),
    ok: true,
    message: res.message,
  };
}

// =========================================================================
// PHASE 5 PILLS: COOLDOWNS, DURATION, NON-STACKING STACK GROUPS
// =========================================================================

export function tickActivePillBuffs(player: PlayerState, days: number): PlayerState {
  const safeDays = Math.max(1, Math.round(days));
  const buffs = player.activePillBuffs;
  const cds = player.pillCooldowns;
  const curSlowDays = player.overRealmPillSlowdownDays ?? 0;
  if ((!buffs || buffs.length === 0) && (!cds || Object.keys(cds).length === 0) && curSlowDays <= 0) {
    return player;
  }

  const nextBuffs: ActivePillBuff[] = (buffs ?? [])
    .map((b) => ({ ...b, daysLeft: b.daysLeft - safeDays }))
    .filter((b) => b.daysLeft > 0);

  const nextCds: Record<string, number> = {};
  for (const [k, v] of Object.entries(cds ?? {})) {
    const left = v - safeDays;
    if (left > 0) nextCds[k] = left;
  }

  const nextSlowDays = Math.max(0, curSlowDays - safeDays);
  const nextSlowPct = nextSlowDays > 0 ? (player.overRealmPillSlowdownPct ?? 0) : 0;

  return {
    ...player,
    activePillBuffs: nextBuffs,
    pillCooldowns: nextCds,
    overRealmPillSlowdownDays: nextSlowDays,
    overRealmPillSlowdownPct: nextSlowPct,
  };
}

export function applyPhase5PillMeta(
  player: PlayerState,
  item: ItemDef,
  effMult: number
): { player: PlayerState; ok: boolean; notes: string[]; error?: string } {
  const meta = item.pillMeta;
  if (!meta) return { player, ok: true, notes: [] };
  // Stage 11.4: Breakthrough aid pills have no cooldown / toxin / side effects.
  if (meta.primaryGroup === 'breakthrough' || meta.group === 'dot_pha') {
    return { player, ok: true, notes: [] };
  }

  const p0 = ensurePhase5Defaults(player);
  const cdKey = meta.stackGroup ?? item.id;
  const remainCd = p0.pillCooldowns?.[cdKey] ?? 0;
  if (remainCd > 0) {
    return {
      player,
      ok: false,
      notes: [],
      error: `Dược lực nhóm "${cdKey}" chưa tan hết (cần chờ thêm ${remainCd} ngày).`,
    };
  }

  const notes: string[] = [];
  let nextPlayer = { ...p0, stats: { ...p0.stats } };

  if (meta.detoxAmount && meta.detoxAmount > 0) {
    const dec = Math.round(meta.detoxAmount * effMult);
    nextPlayer.pillToxin = p4Clamp((nextPlayer.pillToxin ?? 0) - dec, 0, 100);
    notes.push(`giải ${dec} đan độc`);
  }
  if (meta.comprehensionPerm && meta.comprehensionPerm > 0) {
    nextPlayer.stats.comprehension += meta.comprehensionPerm;
    notes.push(`+${meta.comprehensionPerm} ngộ tính vĩnh viễn`);
  }
  if (meta.beastExpGain && meta.beastExpGain > 0) {
    const activeBeastIdx = nextPlayer.beasts.findIndex((b) => b.active);
    if (activeBeastIdx < 0) {
      return {
        player,
        ok: false,
        notes: [],
        error: 'Cần có linh thú đang xuất chiến để dùng đan dược này.',
      };
    }
    const nextBeasts = [...nextPlayer.beasts];
    const target = { ...nextBeasts[activeBeastIdx] };
    target.exp += Math.round(meta.beastExpGain * effMult);
    if (meta.beastHeal && ((target.injury ?? 0) > 0 || (target.recoveryDays ?? 0) > 0)) {
      target.injury = Math.max(0, (target.injury ?? 0) - meta.beastHeal);
      target.recoveryDays = Math.max(0, (target.recoveryDays ?? 0) - meta.beastHeal * 2);
      if (target.injury < 3 && (target.hp ?? 1) <= 0) {
        target.hp = undefined; // Re-initialize from full stats on next combat
      }
      notes.push('chữa thương linh thú');
    }
    nextBeasts[activeBeastIdx] = target;
    nextPlayer.beasts = nextBeasts;
    notes.push(`+${Math.round(meta.beastExpGain * effMult)} EXP linh thú`);
  }

  // Non-stacking timed buff (replaces previous buff in same stackGroup instead of stacking infinitely)
  if (meta.durationDays && meta.durationDays > 0) {
    const stackGroup = meta.stackGroup ?? item.id;
    const buffStats: Partial<CoreStats> = {};
    if (meta.buffStats) addCoreStats(buffStats, meta.buffStats, effMult);
    if (meta.rootBoneTemp) buffStats.rootBone = (buffStats.rootBone ?? 0) + Math.round(meta.rootBoneTemp * effMult);

    const extendedBonus: ExtendedStats = {};
    if (meta.buffExtended) addExtendedStats(extendedBonus, meta.buffExtended);
    if (meta.tribulationResistPct) {
      extendedBonus.tribulationResistPct = (extendedBonus.tribulationResistPct ?? 0) + meta.tribulationResistPct;
    }

    const filtered = (nextPlayer.activePillBuffs ?? []).filter((b) => b.stackGroup !== stackGroup);
    filtered.push({
      id: `pb_${item.id}`,
      itemId: item.id,
      name: item.name,
      stackGroup,
      daysLeft: meta.durationDays,
      statBonus: Object.keys(buffStats).length > 0 ? buffStats : undefined,
      extendedBonus: Object.keys(extendedBonus).length > 0 ? extendedBonus : undefined,
      cultivationMultBonus: meta.cultivationMultBonus,
    });
    nextPlayer.activePillBuffs = filtered;
    notes.push(`duy trì ${meta.durationDays} ngày`);
  }

  if (meta.cooldownDays && meta.cooldownDays > 0) {
    nextPlayer.pillCooldowns = { ...(nextPlayer.pillCooldowns ?? {}), [cdKey]: meta.cooldownDays };
  }

  return { player: nextPlayer, ok: true, notes };
}
