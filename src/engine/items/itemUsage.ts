import { ITEM_QUALITY_META, ITEM_QUALITY_ORDER } from '../../data/phase4Data';
import type { CombatState, ItemDef, ItemQuality, PlayerState } from '../../types/game';
import type { PillBacklashEffect } from '../../types/item';
import { canActivateTalisman, canUsePill, getItemRealmRequirement } from './itemEligibility';
import { getEffectivePillPotencyMult } from './itemStats';
import {
  applyPillBacklashEffects,
  computePillToxinGain,
  getPillBacklash,
  isDetoxPill,
  isFoundationGuardPill,
} from './pillToxicity';

export function peekNextPillQuality(
  player: PlayerState,
  itemId: string,
  preferred?: ItemQuality
): ItemQuality {
  const invQty = player.inventory.find((x) => x.itemId === itemId)?.qty ?? 0;
  if (invQty <= 0) return preferred ?? 'trung_pham';

  const entry = player.pillQualityMap?.[itemId] ?? {};
  const mapped: Partial<Record<ItemQuality, number>> = {};
  let mappedSum = 0;
  for (const q of ITEM_QUALITY_ORDER) {
    const cnt = Math.max(0, Math.floor(entry[q] ?? 0));
    const take = Math.min(cnt, Math.max(0, invQty - mappedSum));
    if (take > 0) {
      mapped[q] = take;
      mappedSum += take;
    }
  }
  const unmapped = Math.max(0, invQty - mappedSum);
  if (unmapped > 0) {
    mapped.trung_pham = (mapped.trung_pham ?? 0) + unmapped;
  }
  const available = ITEM_QUALITY_ORDER.filter((q) => (mapped[q] ?? 0) > 0);
  if (available.length === 0) return preferred ?? 'trung_pham';
  if (preferred && available.includes(preferred)) return preferred;
  return available[available.length - 1];
}

export interface PillUsageEvaluation {
  ok: boolean;
  reason: string | null;
  warning: string | null;
  usedQuality: ItemQuality;
  potencyMult: number;
  toxinGain: number;
  backlash: PillBacklashEffect;
  isOverRealm: boolean;
  realmDelta: number;
  expCapFactor: number;
}

export function evaluatePillConsumptionPlan(
  player: PlayerState,
  item: ItemDef,
  opts?: {
    chosenQuality?: ItemQuality;
    inCombat?: boolean;
    furnaceToxinReducePct?: number;
  }
): PillUsageEvaluation {
  const eligibility = canUsePill(player, item, { inCombat: opts?.inCombat });
  const usedQuality = opts?.chosenQuality ?? peekNextPillQuality(player, item.id);
  const potencyMult = getEffectivePillPotencyMult(item, usedQuality);
  const toxinGain = computePillToxinGain(
    player,
    item,
    usedQuality,
    opts?.furnaceToxinReducePct ?? 0
  );
  const backlash = getPillBacklash(player, item);
  const expCapFactor = item.consumable?.exp && player.bottleneck ? 0.15 : 1;

  return {
    ok: eligibility.ok,
    reason: eligibility.reason,
    warning: eligibility.warning,
    usedQuality,
    potencyMult,
    toxinGain,
    backlash,
    isOverRealm: eligibility.isOverRealm,
    realmDelta: eligibility.realmDelta,
    expCapFactor,
  };
}

export function applyCombatPillEffects(
  player: PlayerState,
  combat: CombatState,
  item: ItemDef,
  opts: {
    maxHp: number;
    maxMp: number;
    usedQuality: ItemQuality;
    potencyMult: number;
    pillEffMult: number;
    furnaceToxinReducePct: number;
    healBanned: boolean;
    heavyWounded: boolean;
  }
): {
  player: PlayerState;
  combat: CombatState;
  summaryParts: string[];
  toxinGain: number;
  backlashNote: string | null;
} {
  const c = item.consumable ?? {};
  const qMeta = ITEM_QUALITY_META[opts.usedQuality] ?? ITEM_QUALITY_META.trung_pham;
  const curToxin = player.pillToxin ?? 0;
  const toxinEfficiency = curToxin >= 55 ? 0.8 : 1;
  const effMult = opts.potencyMult * toxinEfficiency * opts.pillEffMult;
  let nextPlayer: PlayerState = { ...player, stats: { ...player.stats } };
  let nextCombat: CombatState = { ...combat, logs: [...combat.logs] };
  const summaryParts: string[] = [];

  if (c.hp) {
    const rawHeal = Math.round(c.hp * effMult);
    const healed = opts.healBanned ? 0 : opts.heavyWounded ? Math.round(rawHeal * 0.5) : rawHeal;
    if (healed > 0) {
      nextPlayer.stats.hp = Math.min(opts.maxHp, nextPlayer.stats.hp + healed);
      nextCombat.hitSeq += 1;
      nextCombat.lastHit = {
        target: 'player',
        amount: healed,
        text: `+${healed}`,
        key: nextCombat.hitSeq,
        element: 'Mộc',
        attacker: 'player',
      };
      summaryParts.push(`hồi ${healed} HP`);
      nextCombat.logs.push({
        turn: nextCombat.turn,
        actor: 'player',
        text: `Dùng ${item.name} [${qMeta.label}], hồi ${healed} Sinh mệnh.`,
        kind: 'heal',
      });
    } else {
      nextCombat.logs.push({
        turn: nextCombat.turn,
        actor: 'player',
        text: `Bị [Cấm hồi phục], ${item.name} không thể hồi HP!`,
        kind: 'debuff',
      });
    }
  }

  if (c.mp) {
    const mpGain = Math.round(c.mp * effMult);
    nextPlayer.stats.mp = Math.min(opts.maxMp, nextPlayer.stats.mp + mpGain);
    summaryParts.push(`hồi ${mpGain} MP`);
    nextCombat.logs.push({
      turn: nextCombat.turn,
      actor: 'player',
      text: `Dùng ${item.name} [${qMeta.label}], hồi ${mpGain} Linh lực.`,
      kind: 'heal',
    });
  }

  if (isDetoxPill(item)) {
    const detoxAmt = Math.round((item.pillMeta?.detoxAmount ?? 30) * opts.potencyMult);
    nextPlayer.pillToxin = Math.max(0, curToxin - detoxAmt);
    summaryParts.push(`-${detoxAmt} đan độc`);
  } else if (isFoundationGuardPill(item)) {
    const stabGain = Math.round(14 * opts.potencyMult);
    nextPlayer.foundationStability = Math.min(100, (nextPlayer.foundationStability ?? 85) + stabGain);
    nextPlayer.mindset = Math.min(100, (nextPlayer.mindset ?? 75) + 6);
    summaryParts.push(`+${stabGain} căn cơ`);
  }

  const toxinGain = computePillToxinGain(
    nextPlayer,
    item,
    opts.usedQuality,
    opts.furnaceToxinReducePct
  );
  if (toxinGain > 0) {
    nextPlayer.pillToxin = Math.min(100, (nextPlayer.pillToxin ?? 0) + toxinGain);
    summaryParts.push(`+${toxinGain} đan độc`);
  } else if (item.category === 'dan_duoc' && !isDetoxPill(item) && !isFoundationGuardPill(item)) {
    summaryParts.push('+0 đan độc');
  }

  let backlashNote: string | null = null;
  const reqRealm = getItemRealmRequirement(item);
  if (reqRealm > player.realmIndex) {
    const backlash = getPillBacklash(nextPlayer, item);
    const applied = applyPillBacklashEffects(
      nextPlayer,
      backlash,
      opts.maxHp,
      opts.maxMp,
      nextCombat
    );
    nextPlayer = applied.player;
    if (applied.combat) nextCombat = applied.combat;
    backlashNote = applied.note;
    if (backlashNote) {
      nextCombat.logs.push({
        turn: nextCombat.turn,
        actor: 'system',
        text: backlashNote,
        kind: 'debuff',
      });
    }
  }

  return {
    player: nextPlayer,
    combat: nextCombat,
    summaryParts,
    toxinGain,
    backlashNote,
  };
}

export function validateCombatItemUsage(
  player: PlayerState,
  combat: CombatState,
  item: ItemDef
): {
  ok: boolean;
  reason: string | null;
  kind: 'pill' | 'talisman' | 'other';
  mpCost: number;
  isOverRealm: boolean;
} {
  if (item.category === 'phu_luc') {
    const tCheck = canActivateTalisman(player, combat, item);
    return {
      ok: tCheck.ok,
      reason: tCheck.reason,
      kind: 'talisman',
      mpCost: tCheck.mpCost,
      isOverRealm: tCheck.isOverRealm,
    };
  }
  if (item.category === 'dan_duoc') {
    const c = item.consumable;
    if (!c || (!c.hp && !c.mp && !c.shield && !c.combatDmg && !c.stunTurns && !c.fleeBonus)) {
      return {
        ok: false,
        reason: 'Đan dược này không dùng trực tiếp trong chiến đấu.',
        kind: 'pill',
        mpCost: 0,
        isOverRealm: false,
      };
    }
    const pCheck = canUsePill(player, item, { inCombat: true });
    return {
      ok: pCheck.ok,
      reason: pCheck.reason,
      kind: 'pill',
      mpCost: 0,
      isOverRealm: pCheck.isOverRealm,
    };
  }
  return {
    ok: false,
    reason: 'Vật phẩm này không thể sử dụng trong chiến đấu.',
    kind: 'other',
    mpCost: 0,
    isOverRealm: false,
  };
}
