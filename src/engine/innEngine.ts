import { ITEM_MAP, LOCATION_MAP, REALMS } from '../data/gameData';
import { EQUIPMENT_SET_ITEM_MAP } from '../data/equipmentSetsData';
import { INN_MAP_BY_LOCATION, ROAMING_BOSS_DEFS } from '../data/roamingBossesAndInnsData';
import { canPurchaseItemByRealm } from '../data/tierSystem';
import type { InnDef, InnRumorEntry, InnRumorTier, LogEntry, PlayerState, WorldState } from '../types/game';
import { p4AddItem, p4Log } from './deepCrafting';
import { ensureRoamingBossDefaults } from './roamingBossEngine';

export function getInnAtLocation(locationId: string): InnDef | null {
  return INN_MAP_BY_LOCATION[locationId] ?? null;
}

export const INN_RUMOR_COST: Record<InnRumorTier, number> = {
  free: 0,
  low: 15,
  mid: 45,
  high: 110,
  quest: 65,
};

export const INN_RUMOR_LABEL: Record<InnRumorTier, string> = {
  free: 'Chuyện phiếm miễn phí',
  low: 'Tin vặt địa phương',
  mid: 'Tình báo khu vực (Boss)',
  high: 'Mật báo chính xác (Boss + Hạn rời)',
  quest: 'Đầu mối nhiệm vụ',
};

/**
 * Rest at an Inn to recover partial HP/MP & advance World Time.
 * Intentionally does NOT instantly cure deep foundation, soul, or severe tribulation injuries.
 */
export function restAtInn(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  days: number,
  maxHp: number,
  maxMp: number
): {
  player: PlayerState;
  world: WorldState;
  logs: LogEntry[];
  ok: boolean;
  message: string;
  daysAdvanced: number;
} {
  const inn = getInnAtLocation(world.locationId);
  if (!inn) {
    return { player, world, logs, ok: false, message: 'Địa điểm này không có quán trọ.', daysAdvanced: 0 };
  }
  const safeDays = Math.max(1, Math.min(7, Math.round(days)));
  const totalCost = inn.restCostPerDay * safeDays;
  if (player.spiritStones < totalCost) {
    return {
      player,
      world,
      logs,
      ok: false,
      message: `Cần ${totalCost} linh thạch để thuê phòng ${safeDays} ngày tại ${inn.name}.`,
      daysAdvanced: 0,
    };
  }

  const hpGain = Math.round(maxHp * inn.restHpPct * safeDays);
  const mpGain = Math.round(maxMp * inn.restMpPct * safeDays);
  const nextHp = Math.min(maxHp, player.stats.hp + hpGain);
  const nextMp = Math.min(maxMp, player.stats.mp + mpGain);
  // Only soothe minor fatigue/injury by at most 1 after >= 3 days; deep wounds persist
  const injuryDelta = safeDays >= 3 && player.injuryLevel === 1 ? 1 : 0;

  const nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones - totalCost,
    injuryLevel: Math.max(0, player.injuryLevel - injuryDelta),
    stats: {
      ...player.stats,
      hp: nextHp,
      mp: nextMp,
    },
  };

  const msg = `Nghỉ ngơi ${safeDays} ngày tại ${inn.name} (-${totalCost} LT): hồi ${nextHp - player.stats.hp} HP, ${nextMp - player.stats.mp} MP${injuryDelta > 0 ? ', đỡ vết thương nhẹ' : ''}. (Trọng thương căn cơ/thần hồn vẫn cần bế quan hoặc đan dược.)`;
  return {
    player: nextPlayer,
    world,
    logs: p4Log(logs, world.day, 'tu_luyen', msg),
    ok: true,
    message: msg,
    daysAdvanced: safeDays,
  };
}

/**
 * Buy basic supplies from an Inn shop (hard-blocked from ever selling Upper set gear).
 */
export function buyFromInnShop(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  itemId: string,
  qty = 1
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const inn = getInnAtLocation(world.locationId);
  if (!inn) return { player, logs, ok: false, message: 'Địa điểm hiện tại không có quán trọ.' };
  if (!inn.shopItemIds.includes(itemId)) {
    return { player, logs, ok: false, message: 'Quán trọ này không bán vật phẩm này.' };
  }
  const setItem = EQUIPMENT_SET_ITEM_MAP[itemId];
  if (setItem?.setTier === 'thuong') {
    return { player, logs, ok: false, message: 'Trang bị Thượng cấp không bày bán tại quán trọ.' };
  }
  const item = ITEM_MAP[itemId];
  if (!item) return { player, logs, ok: false, message: 'Vật phẩm không tồn tại.' };
  const realmCheck = canPurchaseItemByRealm(player.realmIndex, item);
  if (!realmCheck.ok) {
    if (item.sellOnly || item.isFoundationTreasure) {
      return { player, logs, ok: false, message: `${item.name} là kỳ vật độc quyền không bày bán tại quán trọ.` };
    }
    const reqName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
    return {
      player,
      logs,
      ok: false,
      message: realmCheck.isPillException
        ? `Tu vi chưa đủ để mua đan dược ${item.name} (chỉ vượt tối đa +1 đại cảnh giới, đan dược thuộc ${reqName}).`
        : `Tu vi chưa đủ để mua ${item.name} (cần đạt tối thiểu ${reqName}; chỉ đan dược được mua vượt +1 cảnh giới).`,
    };
  }

  const safeQty = Math.max(1, Math.min(20, Math.round(qty)));
  const totalCost = item.price * safeQty;
  if (player.spiritStones < totalCost) {
    return { player, logs, ok: false, message: `Cần ${totalCost} linh thạch để mua ${safeQty}x ${item.name}.` };
  }

  let nextPlayer = p4AddItem(player, itemId, safeQty);
  nextPlayer = { ...nextPlayer, spiritStones: nextPlayer.spiritStones - totalCost };
  const msg = `Mua ${safeQty}x ${item.name} tại ${inn.name} (-${totalCost} LT).`;
  return { player: nextPlayer, logs: p4Log(logs, world.day, 'tu_luyen', msg), ok: true, message: msg };
}

/**
 * Gather timestamped, expiring rumors from an Inn tied directly to live Roaming Boss state.
 */
export function inquireInnRumor(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  tier: InnRumorTier
): {
  player: PlayerState;
  logs: LogEntry[];
  ok: boolean;
  message: string;
  rumor?: InnRumorEntry;
} {
  const inn = getInnAtLocation(world.locationId);
  if (!inn) return { player, logs, ok: false, message: 'Không có quán trọ tại đây.' };

  const cost = INN_RUMOR_COST[tier];
  if (player.spiritStones < cost) {
    return { player, logs, ok: false, message: `Cần ${cost} linh thạch để hỏi ${INN_RUMOR_LABEL[tier].toLowerCase()}.` };
  }

  // Cooldown guard for free rumor to prevent spam
  const cdKey = `rumor_free_${inn.id}`;
  if (tier === 'free' && (player.innCooldowns?.[cdKey] ?? 0) > world.day) {
    return {
      player,
      logs,
      ok: false,
      message: 'Khách quán chưa có thêm chuyện mới, hãy quay lại ngày mai hoặc trả phí hỏi mật báo.',
    };
  }

  const safeWorld = ensureRoamingBossDefaults(world);
  // Pick the roaming boss closest to player's realm (fallback to realm 1)
  const targetDef =
    ROAMING_BOSS_DEFS.find((d) => d.realmIndex === Math.max(1, Math.min(9, player.realmIndex))) ??
    ROAMING_BOSS_DEFS[0];
  const bossState = safeWorld.roamingBosses![targetDef.id];
  const locName = LOCATION_MAP[bossState.currentLocationId]?.name ?? bossState.currentLocationId;
  const daysLeft = Math.max(1, bossState.departDay - safeWorld.day);

  let title = '';
  let content = '';
  let expiresDay = safeWorld.day + 14;
  let linkedBossId: string | undefined;
  let linkedLocationId: string | undefined;

  if (tier === 'free') {
    title = `Lời đồn tại ${inn.name}`;
    content = inn.npcs[0]?.rumorHint ?? 'Tu sĩ qua lại gần đây nhắc tới nhiều biến động linh khí trong vùng.';
    expiresDay = safeWorld.day + 10;
  } else if (tier === 'low') {
    title = `Động tĩnh vùng ${locName}`;
    content = bossState.alive
      ? `Có người nghe tiếng yêu thú mạnh cấp ${targetDef.realmIndex} quanh đại châu hiện tại. Nếu muốn rõ tung tích, hãy hỏi mật báo cao hơn.`
      : `${targetDef.name} vừa bị trọng thương ẩn tích, có thể hồi phục sau khoảng ${Math.max(1, bossState.respawnDay - safeWorld.day)} ngày.`;
    expiresDay = safeWorld.day + 12;
  } else if (tier === 'mid') {
    title = `Tung tích ${targetDef.name}`;
    content = bossState.alive
      ? `Thợ săn xác nhận ${targetDef.name} đang xuất hiện tại ${locName}. Hãy hành động sớm trước khi nó di chuyển!`
      : `${targetDef.name} chưa tái xuất; dự kiến khoảng ${Math.max(1, bossState.respawnDay - safeWorld.day)} ngày nữa sẽ xuất hiện lại.`;
    expiresDay = bossState.alive ? Math.min(bossState.departDay, safeWorld.day + 15) : bossState.respawnDay;
    linkedBossId = targetDef.id;
    linkedLocationId = bossState.alive ? bossState.currentLocationId : undefined;
  } else if (tier === 'high') {
    title = `Mật báo chính xác · ${targetDef.name}`;
    content = bossState.alive
      ? `[ĐÃ XÁC THỰC] ${targetDef.name} hiện ở ${locName}, sẽ ở lại tối đa ${daysLeft} ngày nữa (rời đi ngày ${bossState.departDay}). Đánh bại rơi nguyên liệu đột phá và có tỷ lệ rơi trang bị bộ Thượng cấp.`
      : `[ĐÃ XÁC THỰC] ${targetDef.name} đang trong chu kỳ hồi sinh, tái xuất vào ngày ${bossState.respawnDay}.`;
    expiresDay = bossState.alive ? bossState.departDay : bossState.respawnDay;
    linkedBossId = targetDef.id;
    linkedLocationId = bossState.alive ? bossState.currentLocationId : undefined;
  } else {
    title = `Đầu mối nhiệm vụ · ${inn.name}`;
    content = `Hãy kiểm tra Bảng Nhiệm Vụ theo cảnh giới hiện tại và chuẩn bị nguyên liệu đột phá tại phường thị hoặc săn Boss lưu động.`;
    expiresDay = safeWorld.day + 20;
  }

  const rumor: InnRumorEntry = {
    id: `rm_${inn.id}_${tier}_d${safeWorld.day}_${(player.innRumors?.length ?? 0) + 1}`,
    innId: inn.id,
    locationId: world.locationId,
    tier,
    title,
    content,
    costStones: cost,
    recordedDay: safeWorld.day,
    expiresDay,
    linkedBossId,
    linkedLocationId,
    verified: tier === 'high',
  };

  const nextCooldowns = { ...(player.innCooldowns ?? {}) };
  if (tier === 'free') {
    nextCooldowns[cdKey] = safeWorld.day + 1;
  }

  const nextRumors = [rumor, ...(player.innRumors ?? [])].slice(0, 25);
  const nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones - cost,
    innRumors: nextRumors,
    innCooldowns: nextCooldowns,
  };

  const msg = cost > 0 ? `Thu thập tin tức tại ${inn.name} (-${cost} LT): ${title}` : `${title}: ${content}`;
  return { player: nextPlayer, logs: p4Log(logs, safeWorld.day, 'nhan_mach', msg), ok: true, message: msg, rumor };
}

export function isRumorExpired(rumor: InnRumorEntry, currentDay: number): boolean {
  return currentDay > rumor.expiresDay;
}
