// ============================================================================
// MONSTER & BOSS LOOT ENGINE
// Rolls rich, realistic post-battle item drops (materials, pills, stones,
// realm/element-matched equipment & technique manuals) for every enemy/boss.
// ============================================================================

import type { EnemyDef, ItemDef } from '../types/game';
import { ALL_ITEMS, ITEM_MAP } from '../data/gameData';
import { getFragmentDropPoolForEnemyRealm } from '../data/fragmentItems';
import {
  DEFAULT_BOSS_LOOT_RATES,
  DEFAULT_REGULAR_LOOT_RATES,
  ECOSYSTEM_MATERIAL_POOLS,
  ELEMENT_CRAFT_MATERIAL_POOLS,
  ELEMENT_STONE_DROPS,
  EXPLICIT_ENEMY_LOOT_OVERRIDES,
  REALM_DIVERSITY_LOOT_POOLS,
  REALM_PILL_DROPS,
  getTierForRealm,
} from '../data/monsterLootData';
import { REALM_EXCEPTION_MAP, getContinentProgression } from '../data/worldProgressionConfig';

export interface LootRewardItem {
  itemId: string;
  qty: number;
}

export interface RollLootOptions {
  isBossFirstKill?: boolean;
  rng?: () => number;
}

function pickOne<T>(list: T[], rng: () => number): T | undefined {
  if (list.length === 0) return undefined;
  const idx = Math.min(list.length - 1, Math.floor(rng() * list.length));
  return list[idx];
}

export function mergeLootItems(items: LootRewardItem[]): LootRewardItem[] {
  const map = new Map<string, number>();
  for (const it of items) {
    if (!it.itemId || it.qty <= 0 || !ITEM_MAP[it.itemId]) continue;
    map.set(it.itemId, (map.get(it.itemId) ?? 0) + it.qty);
  }
  return Array.from(map.entries()).map(([itemId, qty]) => ({ itemId, qty }));
}

function isCompleteLootItem(it: ItemDef): boolean {
  if (it.isSectExclusive || it.exclusiveSectId) return false;
  return !it.completeness || it.completeness === 'complete';
}

function getEquipPoolForEnemy(def: EnemyDef, maxAllowedRealm?: number): ItemDef[] {
  const cap = maxAllowedRealm ?? def.realmIndex + 1;
  const tier = getTierForRealm(Math.min(def.realmIndex, cap));
  const exact = ALL_ITEMS.filter(
    (it) =>
      isCompleteLootItem(it) &&
      it.category === 'phap_bao' &&
      it.equipSlot &&
      it.gradeTier === tier &&
      (it.minRealm ?? 0) <= cap &&
      it.element === def.element
  );
  if (exact.length > 0) return exact;
  const sameTier = ALL_ITEMS.filter(
    (it) =>
      isCompleteLootItem(it) &&
      it.category === 'phap_bao' &&
      it.equipSlot &&
      it.gradeTier === tier &&
      (it.minRealm ?? 0) <= cap
  );
  if (sameTier.length > 0) return sameTier;
  return ALL_ITEMS.filter(
    (it) => isCompleteLootItem(it) && it.category === 'phap_bao' && it.equipSlot && (it.minRealm ?? 0) <= cap
  );
}

function getManualPoolForEnemy(def: EnemyDef, maxAllowedRealm?: number): ItemDef[] {
  const cap = maxAllowedRealm ?? def.realmIndex + 1;
  const tier = getTierForRealm(Math.min(def.realmIndex, cap));
  const exact = ALL_ITEMS.filter(
    (it) =>
      isCompleteLootItem(it) &&
      it.category === 'cong_phap' &&
      it.gradeTier === tier &&
      (it.minRealm ?? 0) <= cap &&
      it.element === def.element
  );
  if (exact.length > 0) return exact;
  const sameTier = ALL_ITEMS.filter(
    (it) =>
      isCompleteLootItem(it) &&
      it.category === 'cong_phap' &&
      it.gradeTier === tier &&
      (it.minRealm ?? 0) <= cap
  );
  if (sameTier.length > 0) return sameTier;
  return ALL_ITEMS.filter(
    (it) => isCompleteLootItem(it) && it.category === 'cong_phap' && (it.minRealm ?? 0) <= cap
  );
}

/**
 * Roll post-battle loot drops for any defeated EnemyDef (regular monster OR boss).
 * Always guarantees at least 1 real item (material/pill) so kills never feel empty.
 */
export function rollEnemyLootDrops(def: EnemyDef, options: RollLootOptions = {}): LootRewardItem[] {
  const rng = options.rng ?? Math.random;
  const override = EXPLICIT_ENEMY_LOOT_OVERRIDES[def.id];
  const collected: LootRewardItem[] = [];

  // 1. Honor explicit base def.loot entries first
  for (const l of def.loot ?? []) {
    if (ITEM_MAP[l.itemId] && rng() <= l.chance) {
      const qty = l.minQty + Math.floor(rng() * (l.maxQty - l.minQty + 1));
      if (qty > 0) collected.push({ itemId: l.itemId, qty });
    }
  }

  // 2. Explicit override bonus consumables
  for (const l of override?.bonusConsumables ?? []) {
    if (ITEM_MAP[l.itemId] && rng() <= l.chance) {
      const qty = l.minQty + Math.floor(rng() * (l.maxQty - l.minQty + 1));
      if (qty > 0) collected.push({ itemId: l.itemId, qty });
    }
  }

  // 3. Guarantee at least 1 realm-matched material / specialty / relic / pill drop
  // Respecting realm cap so weak monsters never drop far-above-realm materials
  const clampedRealm = Math.min(8, Math.max(0, def.realmIndex));
  const exceptionEntry = REALM_EXCEPTION_MAP[def.id];
  const continentMaxRealm = exceptionEntry?.restrictLootToFragments
    ? getContinentProgression(exceptionEntry.continentId).normalMaxRealm
    : undefined;
  const maxCompleteRealm = continentMaxRealm !== undefined ? continentMaxRealm : def.realmIndex + 1;

  const isRealmSafeMaterial = (id: string): boolean => {
    const it = ITEM_MAP[id];
    if (!it) return false;
    return (it.minRealm ?? 0) <= maxCompleteRealm;
  };

  const ecoPool = ((def.monsterGroup && ECOSYSTEM_MATERIAL_POOLS[def.monsterGroup]) || []).filter(isRealmSafeMaterial);
  const realmDiversityPool = (REALM_DIVERSITY_LOOT_POOLS[clampedRealm] ?? []).filter(isRealmSafeMaterial);
  const elementCraftPool = (ELEMENT_CRAFT_MATERIAL_POOLS[def.element] ?? []).filter(isRealmSafeMaterial);

  const matPool = Array.from(
    new Set([
      ...(override?.guaranteedMaterials ?? []).filter(isRealmSafeMaterial),
      ...realmDiversityPool,
      ...elementCraftPool,
      ...ecoPool,
      ...(REALM_PILL_DROPS[clampedRealm] ?? ['hoi_xuan_dan']).filter(isRealmSafeMaterial),
    ])
  );

  if (collected.length === 0 || def.isBoss) {
    const guaranteedId = pickOne(matPool, rng);
    if (guaranteedId) {
      collected.push({ itemId: guaranteedId, qty: def.isBoss ? 2 : 1 });
    }
  } else if (matPool.length > 0 && rng() <= 0.55) {
    const bonusMatId = pickOne(matPool, rng);
    if (bonusMatId) {
      collected.push({ itemId: bonusMatId, qty: 1 });
    }
  }

  // 4. Pill / consumable bonus roll
  const pillChance = def.isBoss ? DEFAULT_BOSS_LOOT_RATES.pillDropChance : DEFAULT_REGULAR_LOOT_RATES.pillDropChance;
  if (rng() <= pillChance) {
    const pills = (REALM_PILL_DROPS[clampedRealm] ?? ['hoi_xuan_dan']).filter(isRealmSafeMaterial);
    const pillId = pickOne(pills, rng);
    if (pillId) collected.push({ itemId: pillId, qty: def.isBoss ? 2 : 1 });
  }

  // 5. Elemental socketable stone roll
  const stoneChance = def.isBoss ? DEFAULT_BOSS_LOOT_RATES.stoneDropChance : DEFAULT_REGULAR_LOOT_RATES.stoneDropChance;
  const stoneId = ELEMENT_STONE_DROPS[def.element] ?? 'kham_kim_tinh';
  if (ITEM_MAP[stoneId] && rng() <= stoneChance) {
    collected.push({ itemId: stoneId, qty: 1 });
  }

  // 6. Equipment drops (guaranteed for bosses, generous chance for regular enemies)
  const equipPool = getEquipPoolForEnemy(def, maxCompleteRealm);
  if (def.isBoss) {
    const eqCount = override?.bossGuaranteedEquipment ?? DEFAULT_BOSS_LOOT_RATES.bossGuaranteedEquipment;
    for (let i = 0; i < eqCount; i++) {
      const eq = pickOne(equipPool, rng);
      if (eq) collected.push({ itemId: eq.id, qty: 1 });
    }
  } else {
    const eqChance = override?.equipmentDropChance ?? DEFAULT_REGULAR_LOOT_RATES.equipmentDropChance;
    if (rng() <= eqChance) {
      const eq = pickOne(equipPool, rng);
      if (eq) collected.push({ itemId: eq.id, qty: 1 });
    }
  }

  // 7. Technique manual drops
  const manualPool = getManualPoolForEnemy(def, maxCompleteRealm);
  if (def.isBoss) {
    const firstKill = Boolean(options.isBossFirstKill);
    const manualCount = firstKill
      ? (override?.bossFirstKillManuals ?? DEFAULT_BOSS_LOOT_RATES.bossFirstKillManuals)
      : rng() <= DEFAULT_BOSS_LOOT_RATES.bossRepeatManualChance
        ? 1
        : 0;
    for (let i = 0; i < manualCount; i++) {
      const man = pickOne(manualPool, rng);
      if (man) collected.push({ itemId: man.id, qty: 1 });
    }
  } else {
    const manChance = override?.manualDropChance ?? DEFAULT_REGULAR_LOOT_RATES.manualDropChance;
    if (rng() <= manChance) {
      const man = pickOne(manualPool, rng);
      if (man) collected.push({ itemId: man.id, qty: 1 });
    }
  }

  // 8. Fragment / remnant drop for over-tier exception entities or high-tier bosses
  if (continentMaxRealm !== undefined) {
    const fragPool = getFragmentDropPoolForEnemyRealm(def.realmIndex, continentMaxRealm).filter((id) => Boolean(ITEM_MAP[id]));
    const fragId = pickOne(fragPool, rng);
    if (fragId && (def.isBoss || rng() <= 0.65)) {
      collected.push({ itemId: fragId, qty: def.isBoss ? 2 : 1 });
    }
  }

  return mergeLootItems(collected);
}

/**
 * Preview notable drop categories/items for World tab location info.
 */
export function getEnemyLootPreview(def: EnemyDef): {
  tierLabel: string;
  guaranteed: string[];
  canDropGear: boolean;
  canDropManual: boolean;
} {
  const override = EXPLICIT_ENEMY_LOOT_OVERRIDES[def.id];
  const baseIds = [
    ...(def.loot?.map((l) => l.itemId) ?? []),
    ...(override?.guaranteedMaterials ?? []),
    ...(def.firstKillRewards?.items?.map((i) => i.itemId) ?? []),
  ];
  const names = Array.from(new Set(baseIds.map((id) => ITEM_MAP[id]?.name).filter((n): n is string => Boolean(n))));
  return {
    tierLabel: getTierForRealm(def.realmIndex),
    guaranteed: names.slice(0, 3),
    canDropGear: true,
    canDropManual: true,
  };
}
