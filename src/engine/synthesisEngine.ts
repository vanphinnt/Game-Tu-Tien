import { ITEM_MAP } from '../data/gameData';
import { SALVAGE_STONE_RATIO, SYNTHESIS_RECIPE_MAP } from '../data/synthesisRecipesData';
import type { LogEntry, PlayerState, SynthesisHistoryEntry, SynthesisRecipeDef, WorldState } from '../types/game';
import { p4AddItem, p4GetItemQty, p4Log, p4RemoveItem } from './deepCrafting';
import { appendItemProvenance } from './itemMetadata';
import { isQuestLockedItem } from './items/itemEligibility';

function deterministicPct(seedKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100;
}

/**
 * Deterministic Synthesis action — never rerollable by save/load!
 */
export function performSynthesisAction(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  recipeId: string
): {
  player: PlayerState;
  logs: LogEntry[];
  ok: boolean;
  success: boolean;
  daysCost: number;
  message: string;
} {
  const rec: SynthesisRecipeDef | undefined = SYNTHESIS_RECIPE_MAP[recipeId];
  if (!rec) {
    return { player, logs, ok: false, success: false, daysCost: 0, message: 'Công thức hợp thành không tồn tại.' };
  }
  if (player.realmIndex < rec.minRealm) {
    return { player, logs, ok: false, success: false, daysCost: 0, message: 'Chưa đạt cảnh giới yêu cầu để hợp thành.' };
  }
  if (player.spiritStones < rec.stoneCost) {
    return { player, logs, ok: false, success: false, daysCost: 0, message: `Cần ${rec.stoneCost} linh thạch để hợp thành.` };
  }
  for (const inp of rec.inputs) {
    if (p4GetItemQty(player, inp.itemId) < inp.qty) {
      const nm = ITEM_MAP[inp.itemId]?.name ?? inp.itemId;
      return { player, logs, ok: false, success: false, daysCost: 0, message: `Thiếu nguyên liệu: ${nm} (cần ${inp.qty}).` };
    }
  }

  let nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones - rec.stoneCost,
    professionExp: {
      ...player.professionExp,
      [rec.profession]: player.professionExp[rec.profession] + rec.expGain,
    },
  };
  for (const inp of rec.inputs) {
    nextPlayer = p4RemoveItem(nextPlayer, inp.itemId, inp.qty);
  }

  // Deterministic roll keyed by recipeId + history length + profession exp (prevents save/load reroll)
  const profExp = player.professionExp[rec.profession] ?? 0;
  const profBonus = Math.min(14, Math.floor(profExp / 60) * 2);
  const successPct = Math.min(98, rec.baseSuccessPct + profBonus);
  const roll = deterministicPct(`${rec.id}:${(player.synthesisHistory?.length ?? 0)}:${profExp}`);
  const success = roll < successPct;

  const outDef = ITEM_MAP[rec.outputItemId];
  let message = '';
  if (success) {
    nextPlayer = p4AddItem(nextPlayer, rec.outputItemId, rec.outputQty);
    nextPlayer.alchemyCount = (nextPlayer.alchemyCount ?? 0) + 1;
    nextPlayer = appendItemProvenance(nextPlayer, rec.outputItemId, rec.outputQty, {
      sourceType: 'craft',
      sourceLabel: `Hợp thành: ${rec.name}`,
      day: world.day,
    });
    message = `Hợp thành thành công: nhận ${rec.outputQty}x ${outDef?.name ?? rec.outputItemId}! (+${rec.expGain} EXP nghề)`;
  } else {
    // Partial consolation dust so failure feels fair without refunding inputs
    const refundStones = Math.floor(rec.stoneCost * 0.2);
    nextPlayer.spiritStones += refundStones;
    message = `Hợp thành thất bại (${roll}/${successPct}%). Thu hồi được ${refundStones} LT phế liệu.`;
  }

  const entry: SynthesisHistoryEntry = {
    id: `syn_${rec.id}_d${world.day}_${(player.synthesisHistory?.length ?? 0) + 1}`,
    recipeId: rec.id,
    recipeName: rec.name,
    day: world.day,
    success,
    outputItemId: rec.outputItemId,
    outputQty: success ? rec.outputQty : 0,
    note: message,
  };
  nextPlayer.synthesisHistory = [entry, ...(nextPlayer.synthesisHistory ?? [])].slice(0, 40);

  return {
    player: nextPlayer,
    logs: p4Log(logs, world.day, 'che_tao', message),
    ok: true,
    success,
    daysCost: rec.daysCost,
    message,
  };
}

/**
 * Anti-exploit Salvage: strictly recovers LESS value than base item price (50% spirit stones).
 */
export function getSalvagePreview(itemId: string): { canSalvage: boolean; stones: number; reason?: string } {
  const def = ITEM_MAP[itemId];
  if (!def) return { canSalvage: false, stones: 0, reason: 'Vật phẩm không hợp lệ.' };
  if (def.isSpecialRelic) return { canSalvage: false, stones: 0, reason: 'Di vật đặc biệt không thể phân giải.' };
  if (def.isBreakthroughMaterial || def.isFoundationTreasure) return { canSalvage: false, stones: 0, reason: 'Nguyên liệu đột phá / Đạo Cơ không thể phân giải.' };
  if (isQuestLockedItem(def)) return { canSalvage: false, stones: 0, reason: 'Vật phẩm nhiệm vụ quan trọng không thể phân giải.' };
  if (!def.equipSlot && def.category !== 'phap_bao' && def.category !== 'tran_ban') {
    return { canSalvage: false, stones: 0, reason: 'Chỉ phân giải trang bị, pháp bảo hoặc trận bàn.' };
  }
  const stones = Math.max(1, Math.floor(def.price * SALVAGE_STONE_RATIO));
  return { canSalvage: true, stones };
}

export function salvageInventoryItemAction(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  itemId: string,
  qty = 1
): { player: PlayerState; logs: LogEntry[]; ok: boolean; stonesGained: number; message: string } {
  const preview = getSalvagePreview(itemId);
  if (!preview.canSalvage) {
    return { player, logs, ok: false, stonesGained: 0, message: preview.reason ?? 'Không thể phân giải.' };
  }
  const owned = p4GetItemQty(player, itemId);
  const equippedCopies = Object.values(player.equipped ?? {}).filter((id) => id === itemId).length;
  const spare = owned - equippedCopies;
  const safeQty = Math.max(1, Math.round(qty));
  if (spare < safeQty) {
    return { player, logs, ok: false, stonesGained: 0, message: 'Không đủ số lượng dư (không thể phân giải đồ đang mặc).' };
  }

  let nextPlayer = p4RemoveItem(player, itemId, safeQty);
  const stonesGained = preview.stones * safeQty;
  nextPlayer = {
    ...nextPlayer,
    spiritStones: nextPlayer.spiritStones + stonesGained,
  };
  const def = ITEM_MAP[itemId];
  const msg = `Phân giải ${safeQty}x ${def?.name ?? itemId}, thu hồi ${stonesGained} linh thạch.`;
  return {
    player: nextPlayer,
    logs: p4Log(logs, world.day, 'che_tao', msg),
    ok: true,
    stonesGained,
    message: msg,
  };
}
