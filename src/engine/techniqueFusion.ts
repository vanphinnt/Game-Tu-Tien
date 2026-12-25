// ============================================================================
// STAGE 11.4 EXTENDED REFORGE – TECHNIQUE FUSION ENGINE (DUNG HỢP CÔNG PHÁP)
// Enforces all fusion preconditions in the engine:
//   - Cannot fuse twice (`completedFusionIds` & already-known result guard)
//   - Every component technique must be learned
//   - Every component technique must reach `vien_man` comprehension
//   - Realm, spirit stones, and catalyst items verified and consumed atomically
//   - Preserves all prior learned techniques and skills; adds fused technique
// ============================================================================

import { ITEM_MAP, REALMS, TECHNIQUE_MAP } from '../data/gameData';
import {
  TECHNIQUE_FUSION_RECIPES,
  TECHNIQUE_FUSION_RECIPE_MAP,
} from '../data/items/techniqueFusionData';
import type { LogEntry, PlayerState, TechniqueFusionRecipe } from '../types/game';
import {
  ensureTechniqueComprehensionDefaults,
  getTechniqueComprehensionStatus,
  normalizeComprehensionEntry,
} from './techniqueComprehension';

export interface FusionComponentCheck {
  techniqueId: string;
  name: string;
  learned: boolean;
  comprehensionLabel: string;
  comprehensionXp: number;
  isVienMan: boolean;
}

export interface FusionItemCheck {
  itemId: string;
  name: string;
  requiredQty: number;
  ownedQty: number;
  ok: boolean;
}

export interface TechniqueFusionEligibility {
  recipe: TechniqueFusionRecipe;
  resultName: string;
  alreadyCompleted: boolean;
  realmOk: boolean;
  minRealmRequired: number;
  minRealmName: string;
  stonesOk: boolean;
  components: FusionComponentCheck[];
  items: FusionItemCheck[];
  canFuse: boolean;
  missingReasons: string[];
}

function getOwnedItemCount(player: PlayerState, itemId: string): number {
  return (player.inventory ?? []).find((entry) => entry.itemId === itemId)?.qty ?? 0;
}

function consumeInventoryQty(
  inventory: PlayerState['inventory'],
  itemId: string,
  qty: number
): PlayerState['inventory'] {
  if (qty <= 0) return inventory;
  let remaining = qty;
  const next: PlayerState['inventory'] = [];
  for (const slot of inventory) {
    if (slot.itemId === itemId && remaining > 0) {
      const take = Math.min(slot.qty, remaining);
      remaining -= take;
      const left = slot.qty - take;
      if (left > 0) {
        next.push({ ...slot, qty: left });
      }
    } else {
      next.push(slot);
    }
  }
  return next;
}

export function evaluateTechniqueFusion(
  player: PlayerState,
  recipeOrId: TechniqueFusionRecipe | string
): TechniqueFusionEligibility | null {
  const recipe =
    typeof recipeOrId === 'string' ? TECHNIQUE_FUSION_RECIPE_MAP[recipeOrId] : recipeOrId;
  if (!recipe) return null;

  const pNorm = ensureTechniqueComprehensionDefaults(player);
  const resultTech = TECHNIQUE_MAP[recipe.resultTechniqueId];
  const resultName = resultTech?.name ?? recipe.name;

  const knownSet = new Set<string>([
    pNorm.activeTechniqueId,
    ...(pNorm.knownTechniqueIds ?? []),
    ...(pNorm.secondaryTechniqueIds ?? []),
    ...(pNorm.activeSecretArtId ? [pNorm.activeSecretArtId] : []),
  ]);

  const alreadyCompleted =
    (pNorm.completedFusionIds ?? []).includes(recipe.id) ||
    knownSet.has(recipe.resultTechniqueId);

  const minRealmRequired = recipe.minRealm ?? 0;
  const minRealmName = REALMS[minRealmRequired]?.name ?? `Cảnh giới ${minRealmRequired}`;
  const realmOk = pNorm.realmIndex >= minRealmRequired;
  const stonesOk = pNorm.spiritStones >= recipe.stoneCost;

  const components: FusionComponentCheck[] = recipe.componentTechniqueIds.map((tid) => {
    const tDef = TECHNIQUE_MAP[tid];
    const learned = knownSet.has(tid);
    const compStatus = tDef ? getTechniqueComprehensionStatus(pNorm, tDef) : null;
    const isVienMan = Boolean(learned && compStatus?.isVienMan);
    return {
      techniqueId: tid,
      name: tDef?.name ?? tid,
      learned,
      comprehensionLabel: compStatus?.label ?? 'Chưa học',
      comprehensionXp: compStatus?.entry.xp ?? 0,
      isVienMan,
    };
  });

  const items: FusionItemCheck[] = (recipe.requiredItems ?? []).map((req) => {
    const ownedQty = getOwnedItemCount(pNorm, req.itemId);
    return {
      itemId: req.itemId,
      name: ITEM_MAP[req.itemId]?.name ?? req.itemId,
      requiredQty: req.qty,
      ownedQty,
      ok: ownedQty >= req.qty,
    };
  });

  const missingReasons: string[] = [];
  if (!resultTech) {
    missingReasons.push('Công pháp đích chưa tồn tại trong thư viện.');
  }
  if (alreadyCompleted) {
    missingReasons.push('Đã hoàn thành dung hợp công pháp này trước đó.');
  }
  if (!realmOk) {
    missingReasons.push(`Cần đạt cảnh giới ${minRealmName} trở lên.`);
  }
  for (const c of components) {
    if (!c.learned) {
      missingReasons.push(`Chưa lĩnh ngộ công pháp nhánh "${c.name}".`);
    } else if (!c.isVienMan) {
      missingReasons.push(`"${c.name}" mới đạt ${c.comprehensionLabel}, cần Viên Mãn (300/300).`);
    }
  }
  if (!stonesOk) {
    missingReasons.push(`Thiếu linh thạch (cần ${recipe.stoneCost} LT).`);
  }
  for (const it of items) {
    if (!it.ok) {
      missingReasons.push(`Thiếu ${it.name} (${it.ownedQty}/${it.requiredQty}).`);
    }
  }

  return {
    recipe,
    resultName,
    alreadyCompleted,
    realmOk,
    minRealmRequired,
    minRealmName,
    stonesOk,
    components,
    items,
    canFuse: missingReasons.length === 0,
    missingReasons,
  };
}

export function listTechniqueFusionStatuses(player: PlayerState): TechniqueFusionEligibility[] {
  return TECHNIQUE_FUSION_RECIPES.map((r) => evaluateTechniqueFusion(player, r)).filter(
    (x): x is TechniqueFusionEligibility => Boolean(x)
  );
}

export function performTechniqueFusion(
  player: PlayerState,
  recipeId: string,
  options?: { day?: number; logs?: LogEntry[]; autoEquip?: boolean }
): {
  player: PlayerState;
  ok: boolean;
  message: string;
  logs: LogEntry[];
  resultTechniqueId?: string;
} {
  const logs = options?.logs ?? [];
  const evalRes = evaluateTechniqueFusion(player, recipeId);
  if (!evalRes) {
    return { player, ok: false, message: 'Công thức dung hợp công pháp không tồn tại.', logs };
  }
  if (!evalRes.canFuse) {
    return {
      player,
      ok: false,
      message: evalRes.missingReasons[0] ?? 'Chưa đủ điều kiện dung hợp công pháp.',
      logs,
    };
  }

  const { recipe } = evalRes;
  const resultTech = TECHNIQUE_MAP[recipe.resultTechniqueId];
  if (!resultTech) {
    return { player, ok: false, message: 'Không tìm thấy công pháp dung hợp đích.', logs };
  }

  const pNorm = ensureTechniqueComprehensionDefaults(player);
  let nextInventory = [...pNorm.inventory];
  for (const req of recipe.requiredItems ?? []) {
    nextInventory = consumeInventoryQty(nextInventory, req.itemId, req.qty);
  }

  // Preserve ALL previously learned techniques and comprehension records!
  const nextKnown = Array.from(new Set([...(pNorm.knownTechniqueIds ?? []), resultTech.id]));
  const nextCompleted = Array.from(new Set([...(pNorm.completedFusionIds ?? []), recipe.id]));
  const nextComprehension = {
    ...(pNorm.techniqueComprehension ?? {}),
    [resultTech.id]:
      pNorm.techniqueComprehension?.[resultTech.id] ?? normalizeComprehensionEntry({ xp: 0 }),
  };

  let nextActiveId = pNorm.activeTechniqueId;
  let nextSecondary = [...(pNorm.secondaryTechniqueIds ?? [])];
  if (options?.autoEquip && pNorm.realmIndex >= resultTech.minRealm) {
    nextActiveId = resultTech.id;
    nextSecondary = nextSecondary.filter((id) => id !== resultTech.id);
  }

  const nextPlayer: PlayerState = {
    ...pNorm,
    spiritStones: Math.max(0, pNorm.spiritStones - recipe.stoneCost),
    inventory: nextInventory,
    knownTechniqueIds: nextKnown,
    completedFusionIds: nextCompleted,
    techniqueComprehension: nextComprehension,
    activeTechniqueId: nextActiveId,
    secondaryTechniqueIds: nextSecondary,
  };

  const msg = `Dung hợp thành công "${resultTech.name}"! Toàn bộ công pháp nhánh và kỹ năng trước đây vẫn được bảo toàn.`;
  const nextLogs: LogEntry[] =
    options?.logs !== undefined
      ? [
          ...logs,
          {
            id: `fusion_${recipe.id}_${options.day ?? 1}_${logs.length + 1}`,
            day: options.day ?? 1,
            category: 'tu_luyen',
            text: msg,
          },
        ]
      : logs;

  return {
    player: nextPlayer,
    ok: true,
    message: msg,
    logs: nextLogs,
    resultTechniqueId: resultTech.id,
  };
}
