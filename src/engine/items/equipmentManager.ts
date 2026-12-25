import { EQUIP_SLOT_META, EQUIP_SLOT_ORDER } from '../../data/equipmentData';
import { ITEM_MAP } from '../../data/gameData';
import type { EquipSlot, EquipmentInstanceState, ItemDef, PlayerState } from '../../types/game';
import type { LegacyEquippedNotice } from '../../types/item';
import { canEquipItem, getItemRealmRequirement } from './itemEligibility';
import { getEffectiveMaxDurability } from './itemStats';

export function countEquippedItemCopies(player: PlayerState, itemId: string): number {
  let count = 0;
  for (const slot of EQUIP_SLOT_ORDER) {
    if (player.equipped[slot] === itemId) count += 1;
  }
  return count;
}

export function resolveEquipmentInstance(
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

/**
 * Idempotent save migration / gear validation:
 * - Preserves ALL legacy equipped gear from prior versions even if its normalized minRealm is now above player.realmIndex.
 * - Flags incompatible worn slots in `player.legacyEquippedNotices` (shown cleanly in UI, bonuses remain active until unequipped).
 * - Never deletes player items, sockets, or forged equipment.
 */
export function validateAndMigrateEquippedGear(player: PlayerState): {
  player: PlayerState;
  legacyNotices: LegacyEquippedNotice[];
} {
  const legacyNotices: LegacyEquippedNotice[] = [];
  const nextStates = { ...(player.equipmentStates ?? {}) };
  let statesChanged = false;

  for (const slot of EQUIP_SLOT_ORDER) {
    const itemId = player.equipped?.[slot];
    if (!itemId) continue;
    const item = ITEM_MAP[itemId];
    if (!item) continue;

    if (!nextStates[slot]) {
      nextStates[slot] = resolveEquipmentInstance(player, slot, itemId);
      statesChanged = true;
    }

    const check = canEquipItem(player, item, { slot });
    if (!check.ok && (check.code === 'realm_too_low' || check.code === 'root_bone_low' || check.code === 'element_mismatch')) {
      legacyNotices.push({
        slot,
        itemId: item.id,
        itemName: item.name,
        reason: check.reason ?? `Chưa đủ điều kiện ô ${EQUIP_SLOT_META[slot]?.label ?? slot}`,
        requiredRealm: check.requiredRealm,
        playerRealm: player.realmIndex,
      });
    }
  }

  for (const slot of EQUIP_SLOT_ORDER) {
    if (player.equipped?.[slot]) continue;
    const forgedUid = player.equippedForged?.[slot];
    if (!forgedUid) continue;
    const forged = (player.forgedEquipments ?? []).find((f) => f.uid === forgedUid);
    if (!forged) continue;
    const baseItem = ITEM_MAP[forged.baseItemId];
    if (!baseItem) continue;
    const reqRealm = getItemRealmRequirement(baseItem);
    if (player.realmIndex < reqRealm) {
      legacyNotices.push({
        slot,
        itemId: forged.baseItemId,
        itemName: forged.name,
        reason: `Pháp bảo rèn đúc vượt cảnh (${reqRealm} > ${player.realmIndex})`,
        requiredRealm: reqRealm,
        playerRealm: player.realmIndex,
      });
    }
  }

  const prevNotices = player.legacyEquippedNotices ?? [];
  const sameNotices =
    prevNotices.length === legacyNotices.length &&
    prevNotices.every(
      (n, idx) =>
        n.slot === legacyNotices[idx].slot &&
        n.itemId === legacyNotices[idx].itemId &&
        n.reason === legacyNotices[idx].reason
    );

  if (!statesChanged && sameNotices) {
    return { player, legacyNotices };
  }

  return {
    player: {
      ...player,
      equipmentStates: statesChanged ? nextStates : player.equipmentStates,
      legacyEquippedNotices: legacyNotices.length > 0 ? legacyNotices : undefined,
    },
    legacyNotices,
  };
}

export function clearLegacyNoticeForSlot(player: PlayerState, slot: EquipSlot): PlayerState {
  const existing = player.legacyEquippedNotices;
  if (!existing || existing.length === 0) return player;
  const filtered = existing.filter((n) => n.slot !== slot);
  if (filtered.length === existing.length) return player;
  return {
    ...player,
    legacyEquippedNotices: filtered.length > 0 ? filtered : undefined,
  };
}

export function checkEquipEligibilityStrict(
  player: PlayerState,
  item: ItemDef,
  slot: EquipSlot
): { ok: boolean; reason?: string } {
  const check = canEquipItem(player, item, { slot });
  if (!check.ok) {
    return { ok: false, reason: check.reason ?? 'Chưa đủ điều kiện trang bị.' };
  }
  return { ok: true };
}
