import { EQUIP_SLOT_ORDER } from '../data/equipmentData';
import { EQUIPMENT_SET_ITEM_MAP, EQUIPMENT_SET_MAP, EQUIPMENT_SETS } from '../data/equipmentSetsData';
import type {
  CoreStats,
  EquipSlot,
  EquipmentSetBonusMilestone,
  EquipmentSetDef,
  ExtendedStats,
  PlayerState,
} from '../types/game';
import { addExtendedStats, createEmptyExtendedStats, getEquipmentInstanceState } from './equipmentFoundation';

export interface ActiveSetProgress {
  setDef: EquipmentSetDef;
  equippedCount: number;
  ownedCount: number;
  equippedItemIds: string[];
  ownedItemIds: string[];
  missingItemIds: string[];
  activeMilestones: EquipmentSetBonusMilestone[];
  nextMilestone: EquipmentSetBonusMilestone | null;
}

export interface AggregatedSetBonuses {
  stats: Partial<CoreStats>;
  extended: ExtendedStats;
  activeSets: ActiveSetProgress[];
  cultivationBonusPct: number;
  breakthroughBonusPct: number;
  bossDmgPct: number;
  dmgReductionPct: number;
  tribulationWardPct: number;
  lowHpShieldPct: number;
  lowHpShieldCooldown: number;
  lifestealPulsePct: number;
  lifestealPulseCooldown: number;
  firstTurnSurgePct: number;
}

export interface ItemSetPopupInfo {
  setId: string;
  setName: string;
  tierLabel: string;
  pieceName: string;
  ownedCount: number;
  equippedCount: number;
  totalPieces: number;
  nextMilestone: { requiredPieces: number; name: string; remaining: number } | null;
}

/**
 * Counts equipped valid, non-broken, realm-requirement-met pieces per set.
 * Avoids importing ITEM_MAP from gameData to prevent circular dependencies.
 */
export function computeActiveEquipmentSetBonuses(player: PlayerState): AggregatedSetBonuses {
  const stats: Partial<CoreStats> = {};
  const extended = createEmptyExtendedStats();

  const equippedBySet = new Map<string, Set<string>>();
  for (const slot of EQUIP_SLOT_ORDER) {
    const itemId = player.equipped?.[slot];
    if (!itemId) continue;
    const setItem = EQUIPMENT_SET_ITEM_MAP[itemId];
    if (!setItem || !setItem.setId) continue;
    // Must meet realm requirement
    if (setItem.minRealm !== undefined && player.realmIndex < setItem.minRealm) continue;
    // Broken pieces grant ZERO set count
    const inst = getEquipmentInstanceState(player, slot, itemId);
    if (inst.durability <= 0) continue;

    if (!equippedBySet.has(setItem.setId)) {
      equippedBySet.set(setItem.setId, new Set());
    }
    equippedBySet.get(setItem.setId)!.add(itemId);
  }

  let cultivationBonusPct = 0;
  let breakthroughBonusPct = 0;
  let bossDmgPct = 0;
  let dmgReductionPct = 0;
  let tribulationWardPct = 0;
  let lowHpShieldPct = 0;
  let lowHpShieldCooldown = 5;
  let lifestealPulsePct = 0;
  let lifestealPulseCooldown = 4;
  let firstTurnSurgePct = 0;

  const activeSets: ActiveSetProgress[] = [];

  for (const [setId, itemSet] of equippedBySet.entries()) {
    const setDef = EQUIPMENT_SET_MAP[setId];
    if (!setDef) continue;
    const equippedCount = itemSet.size;
    const activeMilestones = setDef.milestones.filter((m) => equippedCount >= m.requiredPieces);
    const nextMilestone = setDef.milestones.find((m) => equippedCount < m.requiredPieces) ?? null;

    const ownedItemIds = setDef.pieceIds.filter((pid) =>
      player.inventory.some((inv) => inv.itemId === pid && inv.qty > 0) || itemSet.has(pid)
    );
    const missingItemIds = setDef.pieceIds.filter((pid) => !ownedItemIds.includes(pid));

    for (const ms of activeMilestones) {
      if (ms.coreStats) {
        for (const [k, v] of Object.entries(ms.coreStats) as Array<[keyof CoreStats, number]>) {
          if (typeof v === 'number' && v !== 0) {
            stats[k] = (stats[k] ?? 0) + v;
          }
        }
      }
      if (ms.extendedStats) {
        addExtendedStats(extended, ms.extendedStats);
      }
      if (ms.special) {
        switch (ms.special.kind) {
          case 'cultivation_pct':
            cultivationBonusPct += ms.special.value;
            break;
          case 'breakthrough_pct':
            breakthroughBonusPct += ms.special.value;
            break;
          case 'boss_dmg_pct':
            bossDmgPct += ms.special.value;
            break;
          case 'dmg_reduction_pct':
            dmgReductionPct += ms.special.value;
            break;
          case 'tribulation_ward':
            tribulationWardPct += ms.special.value;
            break;
          case 'low_hp_shield':
            if (ms.special.value > lowHpShieldPct) {
              lowHpShieldPct = ms.special.value;
              lowHpShieldCooldown = ms.special.cooldownTurns ?? 5;
            }
            break;
          case 'lifesteal_pulse':
            if (ms.special.value > lifestealPulsePct) {
              lifestealPulsePct = ms.special.value;
              lifestealPulseCooldown = ms.special.cooldownTurns ?? 4;
            }
            break;
          case 'first_turn_surge':
            firstTurnSurgePct += ms.special.value;
            break;
          default:
            break;
        }
      }
    }

    activeSets.push({
      setDef,
      equippedCount,
      ownedCount: ownedItemIds.length,
      equippedItemIds: Array.from(itemSet),
      ownedItemIds,
      missingItemIds,
      activeMilestones,
      nextMilestone,
    });
  }

  activeSets.sort((a, b) => b.equippedCount - a.equippedCount || b.setDef.realmIndex - a.setDef.realmIndex);

  return {
    stats,
    extended,
    activeSets,
    cultivationBonusPct: Math.min(45, cultivationBonusPct),
    breakthroughBonusPct: Math.min(12, breakthroughBonusPct),
    bossDmgPct: Math.min(35, bossDmgPct),
    dmgReductionPct: Math.min(25, dmgReductionPct),
    tribulationWardPct: Math.min(25, tribulationWardPct),
    lowHpShieldPct: Math.min(35, lowHpShieldPct),
    lowHpShieldCooldown,
    lifestealPulsePct: Math.min(18, lifestealPulsePct),
    lifestealPulseCooldown,
    firstTurnSurgePct: Math.min(30, firstTurnSurgePct),
  };
}

/**
 * Lists all sets where the player owns OR wears at least 1 piece (for EquipmentPanel UI).
 */
export function getOwnedEquipmentSetProgress(player: PlayerState): ActiveSetProgress[] {
  const results: ActiveSetProgress[] = [];
  for (const setDef of EQUIPMENT_SETS) {
    const equippedItemIds: string[] = [];
    for (const slot of EQUIP_SLOT_ORDER) {
      const id = player.equipped?.[slot];
      if (!id || !setDef.pieceIds.includes(id)) continue;
      const setItem = EQUIPMENT_SET_ITEM_MAP[id];
      if (!setItem) continue;
      if (setItem.minRealm !== undefined && player.realmIndex < setItem.minRealm) continue;
      const inst = getEquipmentInstanceState(player, slot, id);
      if (inst.durability <= 0) continue;
      if (!equippedItemIds.includes(id)) equippedItemIds.push(id);
    }

    const ownedItemIds = setDef.pieceIds.filter((pid) =>
      equippedItemIds.includes(pid) || player.inventory.some((inv) => inv.itemId === pid && inv.qty > 0)
    );

    if (ownedItemIds.length === 0 && equippedItemIds.length === 0) continue;

    const equippedCount = equippedItemIds.length;
    results.push({
      setDef,
      equippedCount,
      ownedCount: ownedItemIds.length,
      equippedItemIds,
      ownedItemIds,
      missingItemIds: setDef.pieceIds.filter((pid) => !ownedItemIds.includes(pid)),
      activeMilestones: setDef.milestones.filter((m) => equippedCount >= m.requiredPieces),
      nextMilestone: setDef.milestones.find((m) => equippedCount < m.requiredPieces) ?? null,
    });
  }

  return results.sort(
    (a, b) =>
      b.equippedCount - a.equippedCount ||
      b.ownedCount - a.ownedCount ||
      b.setDef.realmIndex - a.setDef.realmIndex
  );
}

export function getItemSetPopupInfo(player: PlayerState, itemId: string): ItemSetPopupInfo | null {
  const item = EQUIPMENT_SET_ITEM_MAP[itemId];
  if (!item || !item.setId) return null;
  const setDef = EQUIPMENT_SET_MAP[item.setId];
  if (!setDef) return null;

  const equippedIds = new Set<string>();
  for (const slot of EQUIP_SLOT_ORDER) {
    const id = player.equipped?.[slot];
    if (id && setDef.pieceIds.includes(id)) equippedIds.add(id);
  }
  const ownedIds = new Set<string>(equippedIds);
  for (const inv of player.inventory) {
    if (inv.qty > 0 && setDef.pieceIds.includes(inv.itemId)) ownedIds.add(inv.itemId);
  }
  // Ensure the acquired item itself is counted even if caller checks before state merge
  ownedIds.add(itemId);

  const nextMs = setDef.milestones.find((m) => equippedIds.size < m.requiredPieces) ?? null;

  return {
    setId: setDef.id,
    setName: setDef.name,
    tierLabel: setDef.tierLabel,
    pieceName: item.name,
    ownedCount: ownedIds.size,
    equippedCount: equippedIds.size,
    totalPieces: setDef.pieceIds.length,
    nextMilestone: nextMs
      ? {
          requiredPieces: nextMs.requiredPieces,
          name: nextMs.name,
          remaining: Math.max(0, nextMs.requiredPieces - equippedIds.size),
        }
      : null,
  };
}

/**
 * Checks whether replacing `slot` with `candidateItemId` would break an active set milestone.
 */
export function checkSetBonusBreakRisk(
  player: PlayerState,
  slot: EquipSlot,
  candidateItemId: string
): { breaksMilestone: boolean; setName?: string; lostMilestoneName?: string; lostRequiredPieces?: number } {
  const currentItemId = player.equipped?.[slot];
  if (!currentItemId || currentItemId === candidateItemId) {
    return { breaksMilestone: false };
  }
  const curSetItem = EQUIPMENT_SET_ITEM_MAP[currentItemId];
  if (!curSetItem?.setId) return { breaksMilestone: false };

  const candSetItem = EQUIPMENT_SET_ITEM_MAP[candidateItemId];
  if (candSetItem?.setId === curSetItem.setId) return { breaksMilestone: false };

  const setDef = EQUIPMENT_SET_MAP[curSetItem.setId];
  if (!setDef) return { breaksMilestone: false };

  const before = computeActiveEquipmentSetBonuses(player);
  const beforeSet = before.activeSets.find((s) => s.setDef.id === setDef.id);
  if (!beforeSet || beforeSet.activeMilestones.length === 0) return { breaksMilestone: false };

  const highestActive = beforeSet.activeMilestones[beforeSet.activeMilestones.length - 1];
  if (beforeSet.equippedCount - 1 < highestActive.requiredPieces) {
    return {
      breaksMilestone: true,
      setName: setDef.name,
      lostMilestoneName: highestActive.name,
      lostRequiredPieces: highestActive.requiredPieces,
    };
  }

  return { breaksMilestone: false };
}
