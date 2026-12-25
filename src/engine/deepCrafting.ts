import { EQUIP_SLOT_ORDER } from '../data/equipmentData';
import { ITEMS, ITEM_MAP, REALMS, RECIPES, SHOP_SELL_MULT, SPIRIT_ROOT_MAP, TALENT_MAP } from '../data/gameData';
import {
  FORGED_AFFIXES,
  FORGE_FLAW_DURABILITY_MULT,
  FORGE_FLAW_MP_COST_MULT,
  FORGE_FLAWS,
  FORGING_TIER_META,
  FORMATION_DEF_MAP,
  FURNACES,
  FURNACE_MAP,
  ITEM_QUALITY_META,
  ITEM_QUALITY_ORDER,
  MAX_FORGED_EQUIPMENTS,
  type FurnaceDef,
} from '../data/phase4Data';
import type {
  ActiveFormation,
  CoreStats,
  DeployedFormation,
  EquipSlot,
  ForgedAffix,
  ForgedEquipTier,
  ForgedEquipmentInstance,
  FormationScope,
  FormationTypeId,
  ItemAcquisitionSource,
  ItemQuality,
  LogEntry,
  PlayerState,
  RecipeDef,
  SkillDef,
  WorldState,
} from '../types/game';
import { appendItemProvenance, consumeItemProvenance } from './itemMetadata';
import { getItemGradeQualityBadge } from './items/itemStats';

import {
  EXP_BASE_ZERO,
  EXP_REALM_RATIO,
  SUB_STAGE_STEP_EXP,
} from '../data/cultivationOverhaulData';

export function getRealmExpRequired(realmIndex: number, stage: number): number {
  const rIdx = Math.min(Math.max(Math.round(realmIndex), 0), REALMS.length - 1);
  const s = Math.min(Math.max(Math.round(stage), 1), 9);
  return Math.max(
    100,
    Math.round(EXP_BASE_ZERO * Math.pow(EXP_REALM_RATIO, rIdx) * (1 + SUB_STAGE_STEP_EXP * (s - 1)))
  );
}

export function grantPlayerExp(
  player: PlayerState,
  amount: number
): { player: PlayerState; gained: number; reachedBottleneck: boolean } {
  const req = getRealmExpRequired(player.realmIndex, player.stage);
  const safeAmt = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  if (safeAmt <= 0) {
    const atCap = player.exp >= req;
    return {
      player: atCap && !player.bottleneck ? { ...player, bottleneck: true } : player,
      gained: 0,
      reachedBottleneck: atCap,
    };
  }
  const baseExp = Math.max(0, player.exp);
  if (baseExp >= req) {
    return {
      player: player.bottleneck ? player : { ...player, bottleneck: true },
      gained: 0,
      reachedBottleneck: true,
    };
  }
  const nextExp = Math.min(req, baseExp + safeAmt);
  const gained = nextExp - baseExp;
  const reachedBottleneck = nextExp >= req;
  return {
    player: {
      ...player,
      exp: nextExp,
      bottleneck: reachedBottleneck ? true : player.bottleneck,
    },
    gained,
    reachedBottleneck,
  };
}

let p4Counter = 1;

export function p4Uid(prefix = 'p4'): string {
  p4Counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${p4Counter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function p4Clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function p4Log(logs: LogEntry[], day: number, category: LogEntry['category'], text: string): LogEntry[] {
  return [{ id: p4Uid('log'), day, category, text }, ...logs].slice(0, 160);
}

export function p4GetItemQty(player: PlayerState, itemId: string): number {
  return player.inventory.find((x) => x.itemId === itemId)?.qty ?? 0;
}

export function p4AddItem(
  player: PlayerState,
  itemId: string,
  qty: number,
  source?: ItemAcquisitionSource
): PlayerState {
  const safeQty = Math.floor(qty);
  if (safeQty <= 0 || !ITEM_MAP[itemId]) return player;
  const idx = player.inventory.findIndex((x) => x.itemId === itemId);
  const nextPlayer: PlayerState =
    idx >= 0
      ? {
          ...player,
          inventory: player.inventory.map((x, i) => (i === idx ? { ...x, qty: x.qty + safeQty } : x)),
        }
      : { ...player, inventory: [...player.inventory, { itemId, qty: safeQty }] };
  return source ? appendItemProvenance(nextPlayer, itemId, safeQty, source) : nextPlayer;
}

export function p4RemoveItem(player: PlayerState, itemId: string, qty: number): PlayerState {
  const safeQty = Math.floor(qty);
  if (safeQty <= 0) return player;
  const idx = player.inventory.findIndex((x) => x.itemId === itemId);
  if (idx < 0) return player;
  const nextQty = player.inventory[idx].qty - safeQty;
  const nextInv =
    nextQty <= 0
      ? player.inventory.filter((_, i) => i !== idx)
      : player.inventory.map((x, i) => (i === idx ? { ...x, qty: nextQty } : x));
  const nextPlayer: PlayerState = consumeItemProvenance(
    { ...player, inventory: nextInv },
    itemId,
    safeQty,
    Math.max(0, nextQty)
  );
  return prunePillQualityToInventory(nextPlayer);
}

// =========================================================================
// PILL QUALITY MAP HELPERS (Synced strictly to inventory quantities)
// =========================================================================

export function addPillQuality(
  player: PlayerState,
  itemId: string,
  quality: ItemQuality,
  qty: number
): PlayerState {
  if (qty <= 0) return player;
  const invQty = p4GetItemQty(player, itemId);
  if (invQty <= 0) return player;
  const currentMap = { ...(player.pillQualityMap ?? {}) };
  const entry: Partial<Record<ItemQuality, number>> = { ...(currentMap[itemId] ?? {}) };
  const existingSum = ITEM_QUALITY_ORDER.reduce((sum, q) => sum + (entry[q] ?? 0), 0);
  const room = Math.max(0, invQty - existingSum);
  const addQty = Math.min(room, Math.floor(qty));
  if (addQty <= 0) return player;
  entry[quality] = (entry[quality] ?? 0) + addQty;
  currentMap[itemId] = entry;
  return { ...player, pillQualityMap: currentMap };
}

export function getPillQualityBreakdown(
  player: PlayerState,
  itemId: string
): Array<{ quality: ItemQuality; qty: number }> {
  const totalInv = p4GetItemQty(player, itemId);
  if (totalInv <= 0) return [];
  const entry = player.pillQualityMap?.[itemId] ?? {};
  const mapped: Partial<Record<ItemQuality, number>> = {};
  let mappedSum = 0;
  for (const q of ITEM_QUALITY_ORDER) {
    const count = Math.max(0, Math.floor(entry[q] ?? 0));
    const capped = Math.min(count, Math.max(0, totalInv - mappedSum));
    if (capped > 0) {
      mapped[q] = capped;
      mappedSum += capped;
    }
  }
  const unmapped = Math.max(0, totalInv - mappedSum);
  if (unmapped > 0) {
    mapped.trung_pham = (mapped.trung_pham ?? 0) + unmapped;
  }
  return ITEM_QUALITY_ORDER.map((q) => ({ quality: q, qty: mapped[q] ?? 0 })).filter((x) => x.qty > 0);
}

export function consumePillQuality(
  player: PlayerState,
  itemId: string,
  preferred?: ItemQuality
): { player: PlayerState; quality: ItemQuality } {
  const breakdown = getPillQualityBreakdown(player, itemId);
  if (breakdown.length === 0) {
    return { player, quality: 'trung_pham' };
  }
  let chosen: ItemQuality = breakdown[breakdown.length - 1].quality;
  if (preferred && breakdown.some((b) => b.quality === preferred)) {
    chosen = preferred;
  }
  const currentMap = { ...(player.pillQualityMap ?? {}) };
  const entry: Partial<Record<ItemQuality, number>> = { ...(currentMap[itemId] ?? {}) };
  if ((entry[chosen] ?? 0) > 0) {
    entry[chosen] = Math.max(0, (entry[chosen] ?? 0) - 1);
    if (entry[chosen] === 0) delete entry[chosen];
  }
  if (Object.keys(entry).length === 0) {
    delete currentMap[itemId];
  } else {
    currentMap[itemId] = entry;
  }
  return {
    player: { ...player, pillQualityMap: currentMap },
    quality: chosen,
  };
}

export function prunePillQualityToInventory(player: PlayerState): PlayerState {
  if (!player.pillQualityMap) return player;
  const nextMap: Record<string, Partial<Record<ItemQuality, number>>> = {};
  for (const [itemId, entry] of Object.entries(player.pillQualityMap)) {
    const invQty = p4GetItemQty(player, itemId);
    if (invQty <= 0 || !entry) continue;
    let remaining = invQty;
    const pruned: Partial<Record<ItemQuality, number>> = {};
    // Keep highest qualities first when trimming
    for (let i = ITEM_QUALITY_ORDER.length - 1; i >= 0; i -= 1) {
      const q = ITEM_QUALITY_ORDER[i];
      const count = Math.max(0, Math.floor(entry[q] ?? 0));
      if (count > 0 && remaining > 0) {
        const take = Math.min(count, remaining);
        pruned[q] = take;
        remaining -= take;
      }
    }
    if (Object.keys(pruned).length > 0) {
      nextMap[itemId] = pruned;
    }
  }
  return { ...player, pillQualityMap: nextMap };
}

// =========================================================================
// FURNACE / CAULDRON HELPERS
// =========================================================================

export function getActiveFurnace(player: PlayerState): FurnaceDef | null {
  if (player.ownedFurnaceId && FURNACE_MAP[player.ownedFurnaceId] && p4GetItemQty(player, player.ownedFurnaceId) > 0) {
    return FURNACE_MAP[player.ownedFurnaceId];
  }
  // Pick highest tier furnace present in inventory
  let best: FurnaceDef | null = null;
  for (const f of FURNACES) {
    if (p4GetItemQty(player, f.itemId) > 0) {
      if (!best || f.tier > best.tier) best = f;
    }
  }
  return best;
}

export function selectActiveFurnace(
  player: PlayerState,
  furnaceItemId: string
): { player: PlayerState; ok: boolean; message: string } {
  const def = FURNACE_MAP[furnaceItemId];
  if (!def) return { player, ok: false, message: 'Đan lô không tồn tại.' };
  if (p4GetItemQty(player, furnaceItemId) <= 0) {
    return { player, ok: false, message: `Ngươi chưa sở hữu ${def.name} trong túi đồ.` };
  }
  return {
    player: { ...player, ownedFurnaceId: furnaceItemId },
    ok: true,
    message: `Đã chọn ${def.name} làm lô đỉnh chính để luyện chế.`,
  };
}

// =========================================================================
// FORGED EQUIPMENT & STAT BONUSES
// =========================================================================

export function getEquippedForgedInstances(player: PlayerState): ForgedEquipmentInstance[] {
  const list = player.forgedEquipments ?? [];
  const equippedIds = player.equippedForged ?? {};
  const result: ForgedEquipmentInstance[] = [];
  for (const slot of EQUIP_SLOT_ORDER) {
    // Mutually exclusive: legacy equipped slot blocks forged slot if somehow both exist
    if (player.equipped[slot]) continue;
    const uid = equippedIds[slot];
    if (!uid) continue;
    const inst = list.find((f) => f.uid === uid && f.slot === slot);
    if (inst && inst.durability > 0) {
      result.push(inst);
    }
  }
  return result;
}

export function getForgedEquipAggregate(player: PlayerState): {
  statBonus: Partial<CoreStats>;
  tribulationResistPct: number;
  critPct: number;
  qiBonusPct: number;
  armorPenPct: number;
} {
  const statBonus: Partial<CoreStats> = {};
  let tribulationResistPct = 0;
  let critPct = 0;
  let qiBonusPct = 0;
  let armorPenPct = 0;

  for (const inst of getEquippedForgedInstances(player)) {
    for (const [k, v] of Object.entries(inst.statBonus)) {
      const key = k as keyof CoreStats;
      statBonus[key] = (statBonus[key] ?? 0) + (v ?? 0);
    }
    for (const af of inst.affixes) {
      tribulationResistPct += af.tribulationResistPct ?? 0;
      critPct += af.critPct ?? 0;
      qiBonusPct += af.qiBonusPct ?? 0;
      armorPenPct += af.armorPenPct ?? 0;
    }
  }

  return {
    statBonus,
    tribulationResistPct: p4Clamp(tribulationResistPct, 0, 50),
    critPct: p4Clamp(critPct, 0, 35),
    qiBonusPct: p4Clamp(qiBonusPct, 0, 45),
    armorPenPct: p4Clamp(armorPenPct, 0, 35),
  };
}

export function equipForgedInstance(
  player: PlayerState,
  uid: string
): { player: PlayerState; ok: boolean; message: string } {
  const list = player.forgedEquipments ?? [];
  const inst = list.find((x) => x.uid === uid);
  if (!inst) return { player, ok: false, message: 'Không tìm thấy pháp bảo rèn đúc.' };
  if (inst.durability <= 0) {
    return { player, ok: false, message: `${inst.name} đã hư hỏng, cần tu bổ trước khi trang bị.` };
  }
  const nextEquipped = { ...player.equipped };
  delete nextEquipped[inst.slot];
  const nextForged = { ...(player.equippedForged ?? {}), [inst.slot]: inst.uid };
  return {
    player: { ...player, equipped: nextEquipped, equippedForged: nextForged },
    ok: true,
    message: `Đã trang bị ${inst.name} (${ITEM_QUALITY_META[inst.quality].label}).`,
  };
}

export function unequipForgedSlot(player: PlayerState, slot: EquipSlot): PlayerState {
  const nextForged = { ...(player.equippedForged ?? {}) };
  delete nextForged[slot];
  return { ...player, equippedForged: nextForged };
}

export function repairForgedEquipment(
  player: PlayerState,
  day: number,
  logs: LogEntry[],
  uid: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const list = player.forgedEquipments ?? [];
  const inst = list.find((x) => x.uid === uid);
  if (!inst) return { player, logs, ok: false, message: 'Không tìm thấy pháp bảo.' };
  if (inst.durability >= inst.maxDurability) {
    return { player, logs, ok: false, message: `${inst.name} vẫn đang hoàn hảo.` };
  }
  const missing = inst.maxDurability - inst.durability;
  const stoneCost = Math.max(15, Math.round(missing * (inst.tier === 'co_bao' ? 3 : inst.tier === 'phap_bao' ? 2 : 1)));
  if (player.spiritStones < stoneCost) {
    return { player, logs, ok: false, message: `Cần ${stoneCost} linh thạch để tu bổ ${inst.name}.` };
  }
  let nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones - stoneCost,
    forgedEquipments: list.map((x) => (x.uid === uid ? { ...x, durability: x.maxDurability } : x)),
  };
  const nextLogs = p4Log(logs, day, 'che_tao', `Dùng ${stoneCost} linh thạch tu bổ ${inst.name} khôi phục hoàn chỉnh.`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã tu bổ ${inst.name}!` };
}

export function getSkillMpCost(player: PlayerState, skill: SkillDef): number {
  const base = Math.max(0, skill.mpCost);
  if (base <= 0) return 0;
  const hasMpFlaw = getEquippedForgedInstances(player).some((inst) => inst.flaw === FORGE_FLAWS[1]);
  return hasMpFlaw ? Math.ceil(base * FORGE_FLAW_MP_COST_MULT) : base;
}

export function degradeEquippedForgedDurability(
  player: PlayerState,
  amount: number
): { player: PlayerState; brokenNames: string[] } {
  const wear = Math.max(0, Math.floor(amount));
  const list = player.forgedEquipments ?? [];
  if (wear <= 0 || list.length === 0) return { player, brokenNames: [] };

  const activeUids = new Set(getEquippedForgedInstances(player).map((i) => i.uid));
  if (activeUids.size === 0) return { player, brokenNames: [] };

  const brokenNames: string[] = [];
  const nextList = list.map((inst) => {
    if (!activeUids.has(inst.uid)) return inst;
    const nextDur = Math.max(0, inst.durability - wear);
    if (inst.durability > 0 && nextDur === 0) {
      brokenNames.push(inst.name);
    }
    return { ...inst, durability: nextDur };
  });

  return {
    player: { ...player, forgedEquipments: nextList },
    brokenNames,
  };
}

export function getForgedSalvageValue(inst: ForgedEquipmentInstance): number {
  const baseDef = ITEM_MAP[inst.baseItemId];
  const basePrice = baseDef?.price ?? 100;
  const qMeta = ITEM_QUALITY_META[inst.quality] ?? ITEM_QUALITY_META.trung_pham;
  const durRatio = inst.maxDurability > 0 ? p4Clamp(inst.durability / inst.maxDurability, 0.2, 1) : 0.2;
  // Cap salvage multiplier below crafting buy-loop threshold while still rewarding higher quality
  const qualityMult = Math.min(1.4, qMeta.priceMult);
  return Math.max(10, Math.floor(basePrice * SHOP_SELL_MULT * qualityMult * durRatio));
}

export function salvageForgedEquipment(
  player: PlayerState,
  day: number,
  logs: LogEntry[],
  uid: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; value: number; message: string } {
  const list = player.forgedEquipments ?? [];
  const inst = list.find((x) => x.uid === uid);
  if (!inst) {
    return { player, logs, ok: false, value: 0, message: 'Không tìm thấy pháp bảo rèn đúc để bán/phân giải.' };
  }
  const equippedIds = player.equippedForged ?? {};
  const isEquipped = Object.values(equippedIds).includes(uid);
  if (isEquipped) {
    return {
      player,
      logs,
      ok: false,
      value: 0,
      message: `${inst.name} đang được trang bị, hãy tháo ra trước khi bán/phân giải.`,
    };
  }
  const value = getForgedSalvageValue(inst);
  const nextList = list.filter((x) => x.uid !== uid);
  const nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones + value,
    forgedEquipments: nextList,
  };
  const nextLogs = p4Log(logs, day, 'che_tao', `Phân giải/bán ${inst.name}, thu về ${value} linh thạch.`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    value,
    message: `Đã bán/phân giải ${inst.name} (+${value} linh thạch).`,
  };
}

// =========================================================================
// FORMATIONS (8 Types, Anti-Stacking, Synced Legacy ActiveFormation)
// =========================================================================

export function isPlayerAtCave(player: PlayerState, world?: WorldState): boolean {
  if (!player.cave || player.cave.status === 'none') return false;
  if (player.seclusion?.active) return true;
  if (world) return world.locationId === player.cave.locationId;
  return false;
}

export function getFormationAggregate(
  player: PlayerState,
  worldOrOptions?: WorldState | { atCave?: boolean }
): {
  qiBonus: number;
  breakthroughBonus: number;
  combatAtkPct: number;
  combatDefPct: number;
  tribulationResistPct: number;
  stealthPct: number;
  travelSpeedPct: number;
  caveSafetyBonus: number;
} {
  const atCave =
    worldOrOptions && 'atCave' in worldOrOptions
      ? Boolean(worldOrOptions.atCave)
      : isPlayerAtCave(player, worldOrOptions as WorldState | undefined);

  const list = player.deployedFormations ?? [];
  if (list.length === 0) {
    if (player.activeFormation && player.activeFormation.daysLeft > 0) {
      return {
        qiBonus: player.activeFormation.qiBonus,
        breakthroughBonus: player.activeFormation.breakthroughBonus,
        combatAtkPct: 0,
        combatDefPct: 0,
        tribulationResistPct: Math.min(18, Math.round(player.activeFormation.breakthroughBonus * 0.8)),
        stealthPct: 0,
        travelSpeedPct: 0,
        caveSafetyBonus: 5,
      };
    }
    return {
      qiBonus: 0,
      breakthroughBonus: 0,
      combatAtkPct: 0,
      combatDefPct: 0,
      tribulationResistPct: 0,
      stealthPct: 0,
      travelSpeedPct: 0,
      caveSafetyBonus: 0,
    };
  }

  // Deduplicate by typeId AND enforce formation scope (dong_phu only works at cave / seclusion)
  const seenTypes = new Set<FormationTypeId>();
  let qiBonus = 0;
  let breakthroughBonus = 0;
  let combatAtkPct = 0;
  let combatDefPct = 0;
  let tribulationResistPct = 0;
  let stealthPct = 0;
  let travelSpeedPct = 0;
  let caveSafetyBonus = 0;

  for (const f of list) {
    if (f.daysLeft <= 0 || seenTypes.has(f.typeId)) continue;
    if (f.scope === 'dong_phu' && !atCave) continue;
    seenTypes.add(f.typeId);
    qiBonus += f.qiBonus;
    breakthroughBonus += f.breakthroughBonus;
    combatAtkPct += f.combatAtkPct;
    combatDefPct += f.combatDefPct;
    tribulationResistPct += f.tribulationResistPct;
    stealthPct += f.stealthPct;
    travelSpeedPct += f.travelSpeedPct;
    caveSafetyBonus += f.caveSafetyBonus;
  }

  return {
    qiBonus: p4Clamp(qiBonus, 0, 1.35),
    breakthroughBonus: p4Clamp(breakthroughBonus, 0, 26),
    combatAtkPct: p4Clamp(combatAtkPct, 0, 35),
    combatDefPct: p4Clamp(combatDefPct, 0, 40),
    tribulationResistPct: p4Clamp(tribulationResistPct, 0, 38),
    stealthPct: p4Clamp(stealthPct, 0, 50),
    travelSpeedPct: p4Clamp(travelSpeedPct, 0, 45),
    caveSafetyBonus: p4Clamp(caveSafetyBonus, 0, 40),
  };
}

export function revokeCaveFormations(player: PlayerState): PlayerState {
  const list = player.deployedFormations ?? [];
  const remaining = list.filter((f) => f.scope !== 'dong_phu');
  if (remaining.length === list.length) return player;
  const next: PlayerState = {
    ...player,
    deployedFormations: remaining,
    activeFormation: remaining.length === 0 ? null : player.activeFormation,
  };
  return remaining.length === 0 ? next : syncLegacyActiveFormation(next);
}

export function syncLegacyActiveFormation(player: PlayerState): PlayerState {
  const list = player.deployedFormations ?? [];
  if (list.length === 0) return { ...player, activeFormation: null };
  const agg = getFormationAggregate(player, { atCave: true });
  const top = [...list].sort((a, b) => b.daysLeft - a.daysLeft)[0];
  const mirror: ActiveFormation = {
    itemId: top.typeId === 'ho_son' ? 'ho_kiep_tran' : 'tu_linh_tran',
    name: list.map((x) => x.name).join(' + '),
    qiBonus: Number(agg.qiBonus.toFixed(2)),
    breakthroughBonus: agg.breakthroughBonus,
    daysLeft: top.daysLeft,
  };
  return { ...player, activeFormation: mirror };
}

export function deployFormationAction(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  typeId: FormationTypeId,
  scope: FormationScope
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const def = FORMATION_DEF_MAP[typeId];
  if (!def) return { player, logs, ok: false, message: 'Loại trận pháp không tồn tại.' };
  if (player.realmIndex < def.minRealm) {
    return { player, logs, ok: false, message: `Cảnh giới chưa đủ để điều khiển ${def.name}.` };
  }
  if (!def.allowedScopes.includes(scope)) {
    return { player, logs, ok: false, message: `${def.name} không hỗ trợ phạm vi đã chọn.` };
  }
  if (scope === 'dong_phu' && (!player.cave || player.cave.status === 'none')) {
    return { player, logs, ok: false, message: 'Ngươi cần sở hữu hoặc thuê một Động phủ trước khi bày trận hộ phủ.' };
  }
  const existing = player.deployedFormations ?? [];
  if (existing.some((f) => f.typeId === typeId)) {
    return { player, logs, ok: false, message: `${def.name} đã được bố trí, không thể cộng dồn trùng loại.` };
  }
  if (existing.some((f) => f.scope === scope)) {
    return {
      player,
      logs,
      ok: false,
      message: `Phạm vi ${scope === 'dong_phu' ? 'Động phủ' : 'Hộ thân'} đã có trận pháp đang vận hành. Hãy thu hồi trước khi đổi trận.`,
    };
  }

  // Check ALL required items upfront
  for (const req of def.requiredItems) {
    if (p4GetItemQty(player, req.itemId) < req.qty) {
      const itemName = ITEM_MAP[req.itemId]?.name ?? req.itemId;
      return { player, logs, ok: false, message: `Thiếu nguyên liệu bố trận: cần ${req.qty} ${itemName}.` };
    }
  }

  let nextPlayer = player;
  for (const req of def.requiredItems) {
    nextPlayer = p4RemoveItem(nextPlayer, req.itemId, req.qty);
  }

  const profScale = 1 + Math.min(0.25, (player.professionExp.tran_phap ?? 0) * 0.0005);
  const created: DeployedFormation = {
    uid: p4Uid('frm'),
    typeId: def.id,
    name: def.name,
    scope,
    grade: def.grade,
    power: Math.round(def.grade * 100 * profScale),
    daysLeft: def.durationDays,
    maxDays: def.durationDays,
    maintenanceStones: def.maintenanceStones,
    qiBonus: Number((def.qiBonus * profScale).toFixed(2)),
    breakthroughBonus: Math.round(def.breakthroughBonus * profScale),
    combatAtkPct: def.combatAtkPct,
    combatDefPct: def.combatDefPct,
    tribulationResistPct: def.tribulationResistPct,
    stealthPct: def.stealthPct,
    travelSpeedPct: def.travelSpeedPct,
    caveSafetyBonus: def.caveSafetyBonus,
  };

  nextPlayer = {
    ...nextPlayer,
    deployedFormations: [...existing, created],
    professionExp: {
      ...nextPlayer.professionExp,
      tran_phap: nextPlayer.professionExp.tran_phap + 22 + def.grade * 10,
    },
  };
  nextPlayer = syncLegacyActiveFormation(nextPlayer);

  const scopeLabel = scope === 'dong_phu' ? 'tại Động phủ' : 'Hộ thân';
  const nextLogs = p4Log(logs, world.day, 'che_tao', `Bố trí thành công ${def.name} (${scopeLabel}, duy trì ${def.durationDays} ngày).`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã bố trí ${def.name}!` };
}

export function deployFormationFromBoardAction(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  boardItemId: string,
  scope: FormationScope = 'ho_than'
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const boardToType: Record<string, FormationTypeId> = {
    tu_linh_tran: 'tu_linh',
    ho_kiep_tran: 'ho_son',
  };
  const typeId = boardToType[boardItemId];
  if (!typeId) {
    return { player, logs, ok: false, message: 'Trận bàn này cần bố trí tại giao diện Chế tạo -> Trận pháp.' };
  }
  const def = FORMATION_DEF_MAP[typeId];
  if (!def) return { player, logs, ok: false, message: 'Loại trận pháp không tồn tại.' };
  if (p4GetItemQty(player, boardItemId) <= 0) {
    const itemName = ITEM_MAP[boardItemId]?.name ?? boardItemId;
    return { player, logs, ok: false, message: `Không có ${itemName} trong túi đồ.` };
  }
  if (!def.allowedScopes.includes(scope)) {
    return { player, logs, ok: false, message: `${def.name} không hỗ trợ phạm vi đã chọn.` };
  }
  if (scope === 'dong_phu' && (!player.cave || player.cave.status === 'none')) {
    return { player, logs, ok: false, message: 'Ngươi cần sở hữu hoặc thuê một Động phủ trước khi bày trận hộ phủ.' };
  }
  const existing = player.deployedFormations ?? [];
  if (existing.some((f) => f.typeId === typeId)) {
    return { player, logs, ok: false, message: `${def.name} đã được bố trí, không thể cộng dồn trùng loại.` };
  }
  if (existing.some((f) => f.scope === scope)) {
    return {
      player,
      logs,
      ok: false,
      message: `Phạm vi ${scope === 'dong_phu' ? 'Động phủ' : 'Hộ thân'} đã có trận pháp đang vận hành. Hãy thu hồi trước khi dùng trận bàn.`,
    };
  }
  if (player.realmIndex < def.minRealm) {
    return { player, logs, ok: false, message: `Cảnh giới chưa đủ để kích hoạt ${def.name}.` };
  }

  let nextPlayer = p4RemoveItem(player, boardItemId, 1);
  const created: DeployedFormation = {
    uid: p4Uid('frm'),
    typeId: def.id,
    name: def.name,
    scope,
    grade: def.grade,
    power: def.grade * 100,
    daysLeft: def.durationDays,
    maxDays: def.durationDays,
    maintenanceStones: def.maintenanceStones,
    qiBonus: def.qiBonus,
    breakthroughBonus: def.breakthroughBonus,
    combatAtkPct: def.combatAtkPct,
    combatDefPct: def.combatDefPct,
    tribulationResistPct: def.tribulationResistPct,
    stealthPct: def.stealthPct,
    travelSpeedPct: def.travelSpeedPct,
    caveSafetyBonus: def.caveSafetyBonus,
  };
  nextPlayer = {
    ...nextPlayer,
    deployedFormations: [...existing, created],
  };
  nextPlayer = syncLegacyActiveFormation(nextPlayer);

  const scopeLabel = scope === 'dong_phu' ? 'tại Động phủ' : 'Hộ thân';
  const nextLogs = p4Log(logs, world.day, 'che_tao', `Kích hoạt ${def.name} từ trận bàn (${scopeLabel}, duy trì ${def.durationDays} ngày).`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã bố trí ${def.name}!` };
}

export function maintainFormationAction(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  uid: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const list = player.deployedFormations ?? [];
  const frm = list.find((f) => f.uid === uid);
  if (!frm) return { player, logs, ok: false, message: 'Không tìm thấy trận pháp.' };
  if (frm.daysLeft >= frm.maxDays) {
    return { player, logs, ok: false, message: `${frm.name} vẫn còn linh lực sung mãn.` };
  }
  if (player.spiritStones < frm.maintenanceStones) {
    return { player, logs, ok: false, message: `Cần ${frm.maintenanceStones} linh thạch để duy trì ${frm.name}.` };
  }
  let nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones - frm.maintenanceStones,
    deployedFormations: list.map((f) => (f.uid === uid ? { ...f, daysLeft: f.maxDays } : f)),
  };
  nextPlayer = syncLegacyActiveFormation(nextPlayer);
  const nextLogs = p4Log(
    logs,
    world.day,
    'che_tao',
    `Bổ sung ${frm.maintenanceStones} linh thạch duy trì ${frm.name} thêm tới ${frm.maxDays} ngày.`
  );
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã gia hạn ${frm.name}!` };
}

export function dismantleFormationAction(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  uid: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const list = player.deployedFormations ?? [];
  const frm = list.find((f) => f.uid === uid);
  if (!frm) return { player, logs, ok: false, message: 'Không tìm thấy trận pháp.' };
  let nextPlayer: PlayerState = {
    ...player,
    deployedFormations: list.filter((f) => f.uid !== uid),
  };
  if (frm.daysLeft > Math.floor(frm.maxDays * 0.45)) {
    nextPlayer = p4AddItem(nextPlayer, 'tran_ky_co_ban', 1, {
      sourceType: 'craft',
      sourceLabel: 'Thu hồi trận pháp',
      detail: frm.name,
      day: world.day,
    });
  }
  if ((nextPlayer.deployedFormations ?? []).length === 0) {
    nextPlayer = { ...nextPlayer, activeFormation: null };
  } else {
    nextPlayer = syncLegacyActiveFormation(nextPlayer);
  }
  const nextLogs = p4Log(logs, world.day, 'che_tao', `Thu hồi ${frm.name}.`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã thu hồi ${frm.name}.` };
}

export function tickDeployedFormations(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  days: number
): { player: PlayerState; logs: LogEntry[] } {
  const list = player.deployedFormations ?? [];
  if (list.length === 0 || days <= 0) return { player, logs };
  let nextLogs = logs;
  const remaining: DeployedFormation[] = [];
  for (const frm of list) {
    const left = frm.daysLeft - days;
    if (left <= 0) {
      nextLogs = p4Log(nextLogs, world.day, 'che_tao', `${frm.name} đã hao kiệt linh thạch và tự động tan rã.`);
    } else {
      remaining.push({ ...frm, daysLeft: left });
    }
  }
  let nextPlayer: PlayerState = {
    ...player,
    deployedFormations: remaining,
    activeFormation: remaining.length === 0 ? null : player.activeFormation,
  };
  if (remaining.length > 0) {
    nextPlayer = syncLegacyActiveFormation(nextPlayer);
  }
  return { player: nextPlayer, logs: nextLogs };
}

// =========================================================================
// ADVANCED ALCHEMY & FORGING EXECUTION
// =========================================================================

function rollItemQuality(qualityScore: number, rng: () => number = Math.random): ItemQuality {
  const roll = qualityScore + (rng() * 28 - 12);
  if (roll >= 92) return 'hoan_my';
  if (roll >= 74) return 'cuc_pham';
  if (roll >= 52) return 'thuong_pham';
  if (roll >= 26) return 'trung_pham';
  return 'ha_pham';
}

function determineForgedTier(recipe: RecipeDef, player: PlayerState, khiPhongLevel: number): ForgedEquipTier {
  const score = recipe.minRealm * 22 + recipe.difficulty * 0.4 + khiPhongLevel * 6 + (player.professionExp.luyen_khi ?? 0) * 0.03;
  if (score >= 95) return 'co_bao';
  if (score >= 68) return 'phap_bao';
  if (score >= 40) return 'linh_khi';
  return 'pham_khi';
}

export function craftAdvancedRecipe(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  recipe: RecipeDef,
  options?: { usePurifiedHerb?: boolean; rng?: () => number }
): {
  player: PlayerState;
  logs: LogEntry[];
  ok: boolean;
  success: boolean;
  message: string;
  forgedItem?: ForgedEquipmentInstance;
  quality?: ItemQuality;
} {
  if (!recipe) {
    return {
      player,
      logs,
      ok: false,
      success: false,
      message: 'Công thức chế tạo không tồn tại.',
    };
  }
  if (player.realmIndex < recipe.minRealm) {
    return {
      player,
      logs,
      ok: false,
      success: false,
      message: 'Cảnh giới chưa đủ để khống chế hỏa hầu công thức này.',
    };
  }
  if (
    recipe.profession === 'luyen_khi' &&
    (player.forgedEquipments?.length ?? 0) >= MAX_FORGED_EQUIPMENTS
  ) {
    return {
      player,
      logs,
      ok: false,
      success: false,
      message: `Kho pháp bảo rèn đúc đã đầy (${MAX_FORGED_EQUIPMENTS}/${MAX_FORGED_EQUIPMENTS}), hãy bán hoặc phân giải bớt trước khi rèn thêm.`,
    };
  }

  for (const ing of recipe.ingredients) {
    if (p4GetItemQty(player, ing.itemId) < ing.qty) {
      const name = ITEM_MAP[ing.itemId]?.name ?? ing.itemId;
      return {
        player,
        logs,
        ok: false,
        success: false,
        message: `Không đủ nguyên liệu (thiếu ${name}).`,
      };
    }
  }

  const usePurified = Boolean(options?.usePurifiedHerb && recipe.profession === 'luyen_dan');
  if (usePurified && p4GetItemQty(player, 'bien_di_linh_hoa') < 1) {
    return {
      player,
      logs,
      ok: false,
      success: false,
      message: 'Không có Tử Ngọc Biến Dị Hoa trong túi đồ.',
    };
  }

  // Deduct all ingredients safely upfront (zero double-consume or dupe)
  let nextPlayer = player;
  for (const ing of recipe.ingredients) {
    nextPlayer = p4RemoveItem(nextPlayer, ing.itemId, ing.qty);
  }
  if (usePurified) {
    nextPlayer = p4RemoveItem(nextPlayer, 'bien_di_linh_hoa', 1);
  }

  const furnace = getActiveFurnace(player);
  const danPhongLv = player.cave?.status !== 'none' ? (player.cave?.buildings.dan_phong?.level ?? 0) : 0;
  const khiPhongLv = player.cave?.status !== 'none' ? (player.cave?.buildings.khi_phong?.level ?? 0) : 0;
  const talent = TALENT_MAP[player.talentId];
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const profExp = player.professionExp[recipe.profession] ?? 0;

  let bonusSuccess = Math.min(28, Math.floor(profExp / 16)) + Math.floor(player.stats.comprehension * 0.45);
  if (recipe.profession === 'luyen_dan') {
    bonusSuccess += (talent?.alchemyBonus ?? 0) + (root?.alchemyBonus ?? 0) + (furnace?.successBonus ?? 0) + danPhongLv * 5;
    if (usePurified) bonusSuccess += 10;
  } else if (recipe.profession === 'luyen_khi') {
    bonusSuccess += (talent?.forgingBonus ?? 0) + (root?.forgingBonus ?? 0) + (furnace ? Math.round(furnace.successBonus * 0.7) : 0) + khiPhongLv * 5;
  } else if (recipe.profession === 'phu_luc') {
    bonusSuccess += talent?.talismanBonus ?? 0;
  } else if (recipe.profession === 'tran_phap') {
    bonusSuccess += talent?.formationBonus ?? 0;
  }
  const rng = options?.rng ?? Math.random;
  const chance = p4Clamp(88 - recipe.difficulty + bonusSuccess + player.stats.luck * 0.2, 22, 98);
  const success = rng() * 100 <= chance;

  if (!success) {
    const failExp = Math.round(recipe.expGain * 0.35);
    nextPlayer = {
      ...nextPlayer,
      professionExp: {
        ...nextPlayer.professionExp,
        [recipe.profession]: profExp + failExp,
      },
    };
    const nextLogs = p4Log(logs, world.day, 'che_tao', `Luyện chế ${recipe.name} thất bại, tổn thất nguyên liệu (+${failExp} kinh nghiệm).`);
    return {
      player: nextPlayer,
      logs: nextLogs,
      ok: true,
      success: false,
      message: `Luyện chế ${recipe.name} thất bại (tỷ lệ ${Math.round(chance)}%).`,
    };
  }

  const outDef = ITEM_MAP[recipe.outputItemId];
  const baseQualityScore =
    26 +
    Math.min(34, profExp * 0.08) +
    player.stats.comprehension * 0.6 +
    (furnace?.qualityBonus ?? 0) +
    (recipe.profession === 'luyen_dan' ? danPhongLv * 6 : khiPhongLv * 6) +
    (usePurified ? 22 : 0);

  const quality = rollItemQuality(baseQualityScore, rng);
  const qMeta = ITEM_QUALITY_META[quality];

  if (recipe.profession === 'luyen_dan' && outDef) {
    nextPlayer = p4AddItem(nextPlayer, recipe.outputItemId, recipe.outputQty, {
      sourceType: 'craft',
      sourceLabel: `Luyện đan: ${recipe.name}`,
      detail: qMeta.label,
      day: world.day,
    });
    nextPlayer = addPillQuality(nextPlayer, recipe.outputItemId, quality, recipe.outputQty);
    nextPlayer = {
      ...nextPlayer,
      alchemyCount: nextPlayer.alchemyCount + 1,
      professionExp: {
        ...nextPlayer.professionExp,
        [recipe.profession]: profExp + recipe.expGain,
      },
    };
    const badge = getItemGradeQualityBadge(outDef, quality);
    const nextLogs = p4Log(
      logs,
      world.day,
      'che_tao',
      `Luyện đan thành công: ${recipe.outputQty}x ${outDef.name} [${badge}]${furnace ? ` bằng ${furnace.name}` : ''}!`
    );
    return {
      player: nextPlayer,
      logs: nextLogs,
      ok: true,
      success: true,
      quality,
      message: `Thành đan ${recipe.outputQty}x ${outDef.name} (${badge})!`,
    };
  }

  if (recipe.profession === 'luyen_khi' && outDef?.equipSlot && outDef.statBonus) {
    const tier = determineForgedTier(recipe, player, khiPhongLv);
    const tMeta = FORGING_TIER_META[tier];
    const totalMult = qMeta.statMult * tMeta.statMult;
    const scaledStats: Partial<CoreStats> = {};
    for (const [k, v] of Object.entries(outDef.statBonus)) {
      if (typeof v === 'number' && v !== 0) {
        scaledStats[k as keyof CoreStats] = Math.max(1, Math.round(v * totalMult));
      }
    }
    const affixPool = [...FORGED_AFFIXES];
    const affixes: ForgedAffix[] = [];
    const targetAffixes = quality === 'ha_pham' ? 0 : tMeta.affixCount + (quality === 'hoan_my' ? 1 : 0);
    while (affixes.length < Math.min(3, targetAffixes) && affixPool.length > 0) {
      const idx = Math.floor(Math.random() * affixPool.length);
      affixes.push(affixPool.splice(idx, 1)[0]);
    }
    const flaw = quality === 'ha_pham' ? FORGE_FLAWS[Math.floor(Math.random() * FORGE_FLAWS.length)] : null;
    const maxDurability = Math.round((80 + khiPhongLv * 12) * (flaw === FORGE_FLAWS[0] ? FORGE_FLAW_DURABILITY_MULT : 1));
    const forged: ForgedEquipmentInstance = {
      uid: p4Uid('eq'),
      baseItemId: outDef.id,
      name: `${outDef.name} · ${tMeta.label}`,
      slot: outDef.equipSlot,
      tier,
      quality,
      rarity: outDef.rarity,
      statBonus: scaledStats,
      affixes,
      flaw,
      durability: maxDurability,
      maxDurability,
      createdDay: world.day,
      provenance: {
        sourceType: 'craft',
        sourceLabel: `Luyện khí: ${recipe.name}`,
        detail: `${tMeta.label} · ${qMeta.label}`,
        day: world.day,
        qty: 1,
      },
    };
    const nextList = [...(nextPlayer.forgedEquipments ?? []), forged];
    nextPlayer = {
      ...nextPlayer,
      alchemyCount: nextPlayer.alchemyCount + 1,
      forgedEquipments: nextList,
      professionExp: {
        ...nextPlayer.professionExp,
        [recipe.profession]: profExp + recipe.expGain,
      },
    };
    const nextLogs = p4Log(
      logs,
      world.day,
      'che_tao',
      `Rèn đúc thành công ${forged.name} [${qMeta.label}] (${affixes.length} từ tố).`
    );
    return {
      player: nextPlayer,
      logs: nextLogs,
      ok: true,
      success: true,
      quality,
      forgedItem: forged,
      message: `Rèn thành công ${forged.name} (${qMeta.label})! Xem trong Túi đồ để trang bị.`,
    };
  }

  // Fallback for tran_phap / phu_luc recipes -> add directly to inventory
  nextPlayer = p4AddItem(nextPlayer, recipe.outputItemId, recipe.outputQty, {
    sourceType: 'craft',
    sourceLabel: `Chế tác: ${recipe.name}`,
    day: world.day,
  });
  nextPlayer = {
    ...nextPlayer,
    alchemyCount: nextPlayer.alchemyCount + 1,
    professionExp: {
      ...nextPlayer.professionExp,
      [recipe.profession]: profExp + recipe.expGain,
    },
  };
  const outName = outDef?.name ?? recipe.name;
  const nextLogs = p4Log(logs, world.day, 'che_tao', `Chế tác thành công ${recipe.outputQty}x ${outName}.`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    success: true,
    message: `Chế tác thành công ${recipe.outputQty}x ${outName}!`,
  };
}

// Sanity check helper used by storage/UI
export function getAllCraftingRecipes(): RecipeDef[] {
  return RECIPES;
}
export function getAllItemsCatalogSize(): number {
  return ITEMS.length;
}
