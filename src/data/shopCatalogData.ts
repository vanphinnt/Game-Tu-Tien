// ============================================================================
// WCBR 1.0 – REGIONAL, URBAN-TIERED & SECT SHOP CATALOGS
// - Strictly enforces city tier differentiation (dai_thanh > trung_thanh > tieu_thanh).
// - Guarantees essential goods never vanish in Đại thành thị.
// - Weighted elemental manual distribution: Dong Lam includes Thủy & Băng access,
//   all 10 elements reachable across continents with zero severe seed skew.
// - Strictly excludes sect-exclusive inheritance manuals & gear from city shops
//   and cross-sect treasury pools.
// - Respects worldProgressionConfig.ts continent realm ceilings (single source).
// ============================================================================

import type { ElementType, ItemDef, LocationDef, SectDef } from '../types/game';
import { getRequiredRealmForItem } from './tierSystem';
import { isItemSectExclusive } from './wcbr/worldCultivationBalanceData';
import {
  CONTINENT_PROGRESSION_MAP,
  KNOWN_FACTION_CONTINENT_MAP,
  getContinentProgression,
  getMaxShopRealmForLocation,
} from './worldProgressionConfig';

/**
 * Primary + secondary regional elements per continent.
 * Aligned with worldProgressionConfig.ts dominantElements; ensures Thủy & Băng
 * access in Đông Lâm and balanced cross-element reachability world-wide.
 */
const CONTINENT_PRIMARY_ELEMENTS: Record<string, ElementType[]> = {
  chau_dong_lam: ['Mộc', 'Thủy', 'Thổ', 'Kim', 'Vô'],
  chau_bac_huyen: ['Băng', 'Thủy', 'Quang', 'Phong', 'Ám'],
  chau_nam_viem: ['Hỏa', 'Thổ', 'Ám', 'Mộc', 'Kim'],
  chau_tay_kim: ['Kim', 'Phong', 'Lôi', 'Quang', 'Thổ'],
  chau_thuong_hai: ['Thủy', 'Lôi', 'Quang', 'Băng', 'Phong'],
};

const CONTINENT_SECONDARY_ELEMENTS: Record<string, ElementType[]> = {
  chau_dong_lam: ['Băng', 'Hỏa', 'Phong', 'Lôi', 'Quang', 'Ám'],
  chau_bac_huyen: ['Mộc', 'Kim', 'Thổ', 'Hỏa', 'Lôi'],
  chau_nam_viem: ['Thủy', 'Băng', 'Phong', 'Lôi', 'Quang'],
  chau_tay_kim: ['Hỏa', 'Mộc', 'Thủy', 'Băng', 'Ám'],
  chau_thuong_hai: ['Mộc', 'Kim', 'Thổ', 'Hỏa', 'Ám'],
};

const CONTINENT_TIER_RANGE: Record<string, [number, number]> = Object.fromEntries(
  Object.values(CONTINENT_PROGRESSION_MAP).map((c) => [c.id, [c.commonRealmMin, c.maxShopItemRealm]])
);

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickDiverse<T extends { id: string }>(pool: T[], count: number, seed: number): T[] {
  if (pool.length <= count || count <= 0) return pool.slice(0, Math.max(0, count));
  const picked: T[] = [];
  const used = new Set<string>();
  let cursor = seed % pool.length;
  const step = Math.max(1, (seed % 7) + 3);
  for (let i = 0; i < pool.length * 2 && picked.length < count; i++) {
    const item = pool[cursor % pool.length];
    if (!used.has(item.id)) {
      used.add(item.id);
      picked.push(item);
    }
    cursor += step;
  }
  return picked;
}

/**
 * Picks elemental manuals with deterministic weighted diversity so no single
 * element monopolizes a shop and regional dominant + secondary elements (e.g.
 * Thủy & Băng in Đông Lâm) both have guaranteed representation.
 */
function pickElementallyBalancedManuals(
  manualPool: ItemDef[],
  primaryElements: ElementType[],
  secondaryElements: ElementType[],
  count: number,
  seed: number
): ItemDef[] {
  if (manualPool.length === 0 || count <= 0) return [];
  const out: ItemDef[] = [];
  const used = new Set<string>();
  const usedElements = new Map<string, number>();

  const tryAdd = (it: ItemDef | undefined) => {
    if (!it || used.has(it.id)) return false;
    used.add(it.id);
    const el = it.element ?? 'Vô';
    usedElements.set(el, (usedElements.get(el) ?? 0) + 1);
    out.push(it);
    return true;
  };

  // Pass 1: Cover distinct primary elements first (one each, seeded)
  for (const el of primaryElements) {
    if (out.length >= count) break;
    const candidates = manualPool.filter((m) => m.element === el && !used.has(m.id));
    if (candidates.length > 0) {
      tryAdd(candidates[(seed + el.charCodeAt(0)) % candidates.length]);
    }
  }

  // Pass 2: Reserve slots for secondary elements (ensures Băng & exotic roots remain reachable)
  const secondaryQuota = Math.max(1, Math.floor(count * 0.35));
  let secAdded = 0;
  for (let i = 0; i < secondaryElements.length && secAdded < secondaryQuota && out.length < count; i++) {
    const el = secondaryElements[(seed + i) % secondaryElements.length];
    const candidates = manualPool.filter((m) => m.element === el && !used.has(m.id));
    if (candidates.length > 0 && tryAdd(candidates[(seed + i * 5) % candidates.length])) {
      secAdded++;
    }
  }

  // Pass 3: Fill remaining slots preferring least-represented elements
  const remaining = manualPool.filter((m) => !used.has(m.id));
  remaining.sort((a, b) => {
    const ca = usedElements.get(a.element ?? 'Vô') ?? 0;
    const cb = usedElements.get(b.element ?? 'Vô') ?? 0;
    if (ca !== cb) return ca - cb;
    return hashSeed(a.id + seed) - hashSeed(b.id + seed);
  });
  for (const it of remaining) {
    if (out.length >= count) break;
    tryAdd(it);
  }

  return out;
}

/**
 * Resolves the shop realm cap honoring worldProgressionConfig.ts and strict
 * urban tier differentiation: dai_thanh > trung_thanh >= tieu_thanh.
 */
export function resolveCityShopTierBounds(loc: LocationDef): {
  minR: number;
  maxR: number;
  tierKind: 'dai_thanh' | 'trung_thanh' | 'tieu_thanh' | 'sect' | 'other';
} {
  const contId = loc.continentId ?? 'chau_dong_lam';
  const [baseMinR, baseMaxR] = CONTINENT_TIER_RANGE[contId] ?? [0, 2];
  const contCap = getMaxShopRealmForLocation(loc);
  const contProg = getContinentProgression(contId);

  if (loc.urbanTier === 'dai_thanh' || loc.isMajorCity) {
    // Major cities stock from starter tier up to the FULL continent shop ceiling!
    const maxR = Math.min(contProg.maxShopItemRealm, Math.max(contCap, contProg.maxShopItemRealm));
    const minR = contId === 'chau_dong_lam' ? 0 : Math.max(0, baseMinR - 1);
    return { minR, maxR, tierKind: 'dai_thanh' };
  }
  if (loc.urbanTier === 'trung_thanh') {
    const maxR = Math.max(0, Math.min(contCap, contProg.maxShopItemRealm > 1 ? contProg.maxShopItemRealm - 1 : 1));
    const minR = Math.max(0, Math.min(baseMinR, maxR));
    return { minR, maxR, tierKind: 'trung_thanh' };
  }
  if (loc.urbanTier === 'tieu_thanh' || loc.type === 'thon_tran') {
    const maxR = Math.max(0, Math.min(contCap, contProg.maxShopItemRealm > 2 ? contProg.maxShopItemRealm - 2 : contId === 'chau_dong_lam' ? 1 : baseMinR));
    const minR = Math.max(0, Math.min(baseMinR, maxR));
    return { minR, maxR, tierKind: 'tieu_thanh' };
  }
  if (loc.type === 'tong_mon') {
    const minR = Math.max(0, Math.min(baseMinR, (loc.recommendedRealm ?? baseMinR) - 1));
    const maxR = Math.min(contCap, Math.max(baseMinR, Math.min(baseMaxR, (loc.recommendedRealm ?? baseMaxR) + 1)));
    return { minR, maxR, tierKind: 'sect' };
  }
  return { minR: Math.max(0, baseMinR - 1), maxR: contCap, tierKind: 'other' };
}

/**
 * Returns a distinct, location-themed, urban-tier-differentiated shop stock
 * for any market/city/sect location.
 * Strictly NEVER includes sect-exclusive inheritance manuals or gear.
 */
export function getLocationShopItems(
  loc: LocationDef,
  allItems: ItemDef[],
  maxItems = 36
): ItemDef[] {
  if (!loc.hasShop) return [];
  const seed = hashSeed(loc.id);
  const contId = loc.continentId ?? 'chau_dong_lam';
  const primaryElements = CONTINENT_PRIMARY_ELEMENTS[contId] ?? ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];
  const secondaryElements = CONTINENT_SECONDARY_ELEMENTS[contId] ?? ['Băng', 'Lôi', 'Phong', 'Quang', 'Ám'];
  const { minR, maxR, tierKind } = resolveCityShopTierBounds(loc);

  // Strict non-exclusive buyable pool
  const buyable = allItems.filter(
    (it) =>
      !it.sellOnly &&
      !it.isFoundationTreasure &&
      !isItemSectExclusive(it) &&
      it.price > 0 &&
      it.setTier !== 'thuong' &&
      (!it.completeness || it.completeness === 'complete')
  );

  // Ensure major/urban markets maintain a sane capacity for essential categories
  const effectiveMax =
    tierKind === 'dai_thanh' ? Math.max(maxItems, 44) :
    tierKind === 'trung_thanh' ? Math.max(maxItems, 30) :
    maxItems;

  const inTier = (it: ItemDef, padMin = 0, padMax = 0) => {
    const reqR = getRequiredRealmForItem(it);
    return reqR >= Math.max(0, minR - padMin) && reqR <= Math.min(9, maxR + padMax);
  };

  // Priority realm-breakthrough pills (guaranteed within realm cap so Luyện Khí players can always buy Trúc Cơ Đan)
  const priorityPills = buyable.filter(
    (it) =>
      it.category === 'dan_duoc' &&
      (it.id === 'truc_co_dan' || it.id === 'ket_dan_dan' || it.id === 'hoi_xuan_dan' || it.id === 'tu_khi_dan') &&
      inTier(it, 1, 0)
  );

  // Category pools
  const pillsPool = buyable.filter((it) => it.category === 'dan_duoc' && inTier(it, 1, 0));
  const weaponPool = buyable.filter((it) => it.category === 'phap_bao' && it.equipSlot === 'weapon' && inTier(it, 0, 0));
  const armorPool = buyable.filter((it) => it.category === 'phap_bao' && (it.equipSlot === 'armor' || it.equipSlot === 'pants' || it.equipSlot === 'helmet' || it.equipSlot === 'boots') && inTier(it, 0, 0));
  const accessoryPool = buyable.filter((it) => it.category === 'phap_bao' && (it.equipSlot === 'necklace' || it.equipSlot === 'ring_left' || it.equipSlot === 'ring_right' || it.equipSlot === 'jade' || it.equipSlot === 'treasure' || it.equipSlot === 'gloves' || it.equipSlot === 'offhand') && inTier(it, 0, 0));
  const talismanPool = buyable.filter((it) => it.category === 'phu_luc' && inTier(it, 2, 0));
  const formationPool = buyable.filter((it) => it.category === 'tran_ban' && inTier(it, 2, 0));
  const cauldronPool = buyable.filter((it) => it.category === 'dan_lo' && inTier(it, 2, 0));
  const herbMatPool = buyable.filter((it) => it.category === 'linh_thao' && inTier(it, 2, 0));
  const oreMatPool = buyable.filter((it) => it.category === 'khoang_thach' && inTier(it, 2, 0));
  const talismanMatPool = buyable.filter(
    (it) =>
      (it.category === 'khoang_thach' || it.category === 'linh_thao') &&
      (it.id.includes('chu_sa') || it.id.includes('phu') || it.id.includes('muc') || it.element === 'Hỏa' || it.element === 'Phong') &&
      inTier(it, 2, 0)
  );
  const cultSupportPool = buyable.filter(
    (it) =>
      ((it.category === 'dan_duoc' && it.pillMeta?.primaryGroup === 'cultivation') || it.category === 'hat_giong') &&
      inTier(it, 1, 0)
  );

  // Common manuals ONLY (never Tiên heritage, never sect-exclusive)
  const manualPool = buyable.filter(
    (it) =>
      it.category === 'cong_phap' &&
      inTier(it, 1, 0) &&
      it.gradeTier !== 'tien' &&
      it.grade !== 'tien' &&
      it.rarity !== 'Tiên' &&
      !isItemSectExclusive(it)
  );

  // Fallback pools (if a higher-tier continent has narrow exact matches for cauldron/formation/talisman)
  const safePick = (pool: ItemDef[], fallback: ItemDef[], n: number, offset: number) =>
    pickDiverse(pool.length > 0 ? pool : fallback, n, seed + offset);

  const chosen: ItemDef[] = [...priorityPills];

  if (tierKind === 'dai_thanh') {
    // Đại thành thị: GUARANTEED full essential supply line
    chosen.push(
      ...safePick(pillsPool, buyable.filter((i) => i.category === 'dan_duoc' && inTier(i, 1, 0)), 5, 11),
      ...safePick(weaponPool, buyable.filter((i) => i.equipSlot === 'weapon' && inTier(i, 1, 0)), 4, 23),
      ...safePick(armorPool, buyable.filter((i) => i.equipSlot === 'armor' && inTier(i, 1, 0)), 4, 31),
      ...safePick(accessoryPool, buyable.filter((i) => (i.equipSlot === 'jade' || i.equipSlot === 'necklace') && inTier(i, 1, 0)), 4, 41),
      ...safePick(talismanPool, buyable.filter((i) => i.category === 'phu_luc' && inTier(i, 2, 0)), 3, 53),
      ...safePick(formationPool, buyable.filter((i) => i.category === 'tran_ban' && inTier(i, 2, 0)), 3, 61),
      ...safePick(cauldronPool, [], 2, 67),
      ...safePick(herbMatPool, buyable.filter((i) => i.category === 'linh_thao' && inTier(i, 2, 0)), 3, 73),
      ...safePick(oreMatPool, buyable.filter((i) => i.category === 'khoang_thach' && inTier(i, 2, 0)), 3, 79),
      ...safePick(talismanMatPool, oreMatPool, 2, 83),
      ...safePick(cultSupportPool, pillsPool, 2, 89),
      ...pickElementallyBalancedManuals(manualPool, primaryElements, secondaryElements, 10, seed + 97)
    );
  } else if (tierKind === 'trung_thanh') {
    // Trung thành thị: strong balanced variety, narrower high-tier ceiling than Đại thành thị
    chosen.push(
      ...safePick(pillsPool, buyable.filter((i) => i.category === 'dan_duoc' && inTier(i, 1, 0)), 4, 11),
      ...safePick(weaponPool, buyable.filter((i) => i.equipSlot === 'weapon' && inTier(i, 1, 0)), 3, 23),
      ...safePick(armorPool, buyable.filter((i) => i.equipSlot === 'armor' && inTier(i, 1, 0)), 3, 31),
      ...safePick(accessoryPool, buyable.filter((i) => (i.equipSlot === 'jade' || i.equipSlot === 'necklace') && inTier(i, 1, 0)), 2, 41),
      ...safePick(talismanPool, buyable.filter((i) => i.category === 'phu_luc' && inTier(i, 2, 0)), 2, 53),
      ...safePick(formationPool, buyable.filter((i) => i.category === 'tran_ban' && inTier(i, 2, 0)), 2, 61),
      ...safePick(cauldronPool, [], 1, 67),
      ...safePick(herbMatPool, buyable.filter((i) => i.category === 'linh_thao' && inTier(i, 2, 0)), 2, 73),
      ...safePick(oreMatPool, buyable.filter((i) => i.category === 'khoang_thach' && inTier(i, 2, 0)), 2, 79),
      ...pickElementallyBalancedManuals(manualPool, primaryElements, secondaryElements, 6, seed + 97)
    );
  } else if (tierKind === 'tieu_thanh') {
    // Tiểu thành thị: essentials, low-tier gear, common pills/talismans/materials & few low manuals
    chosen.push(
      ...safePick(pillsPool, buyable.filter((i) => i.category === 'dan_duoc' && inTier(i, 1, 0)), 3, 11),
      ...safePick(weaponPool, buyable.filter((i) => i.equipSlot === 'weapon' && inTier(i, 1, 0)), 2, 23),
      ...safePick(armorPool, buyable.filter((i) => i.equipSlot === 'armor' && inTier(i, 1, 0)), 2, 31),
      ...safePick(talismanPool, buyable.filter((i) => i.category === 'phu_luc' && inTier(i, 2, 0)), 2, 53),
      ...safePick(herbMatPool, buyable.filter((i) => i.category === 'linh_thao' && inTier(i, 2, 0)), 2, 73),
      ...safePick(oreMatPool, buyable.filter((i) => i.category === 'khoang_thach' && inTier(i, 2, 0)), 2, 79),
      ...pickElementallyBalancedManuals(manualPool, primaryElements, secondaryElements, 4, seed + 97)
    );
  } else {
    // Sect hub general shop (still excludes sect-exclusive manuals!)
    chosen.push(
      ...safePick(pillsPool, buyable.filter((i) => i.category === 'dan_duoc'), 4, 11),
      ...safePick(weaponPool, buyable.filter((i) => i.equipSlot === 'weapon'), 3, 23),
      ...safePick(armorPool, buyable.filter((i) => i.equipSlot === 'armor'), 3, 31),
      ...safePick(accessoryPool, [], 2, 41),
      ...safePick(talismanPool, [], 2, 53),
      ...safePick(formationPool, [], 2, 61),
      ...safePick(cauldronPool, [], 1, 67),
      ...pickElementallyBalancedManuals(manualPool, primaryElements, secondaryElements, 6, seed + 97)
    );
  }

  // Deduplicate and preserve balanced category coverage while sorting nicely
  const dedup = Array.from(new Map(chosen.map((it) => [it.id, it])).values());
  const finalSorted = dedup.sort(
    (a, b) => getRequiredRealmForItem(a) - getRequiredRealmForItem(b) || a.price - b.price
  );
  if (finalSorted.length <= effectiveMax) return finalSorted;

  // Ensure truncation never drops truc_co_dan or the sole item of an essential category
  const mustKeep = new Set<string>();
  for (const id of ['truc_co_dan', 'ket_dan_dan', 'hoi_xuan_dan', 'tu_khi_dan']) {
    if (dedup.some((i) => i.id === id)) mustKeep.add(id);
  }
  const seenCat = new Set<string>();
  for (const it of finalSorted) {
    if (!seenCat.has(it.category)) {
      seenCat.add(it.category);
      mustKeep.add(it.id);
    }
  }
  const kept = finalSorted.filter((it) => mustKeep.has(it.id));
  const rest = finalSorted.filter((it) => !mustKeep.has(it.id));
  return [...kept, ...rest.slice(0, Math.max(0, effectiveMax - kept.length))].sort(
    (a, b) => getRequiredRealmForItem(a) - getRequiredRealmForItem(b) || a.price - b.price
  );
}

/**
 * Returns expanded, sect-themed treasury offerings combining original sect entries
 * (including THIS sect's 2 exclusive signature manuals) with additional common
 * tier-appropriate gear & manuals distinct per sect.
 * NEVER leaks another sect's exclusive manuals!
 */
export function getExpandedSectShopEntries(
  sect: SectDef,
  allItems: ItemDef[]
): Array<{ itemId: string; contribCost: number }> {
  const existing = new Set(sect.shopItems.map((e) => e.itemId));
  const out = [...sect.shopItems];

  const isThanhVan = sect.id === 'thanh_van';
  const favoredElements: ElementType[] = isThanhVan
    ? ['Kim', 'Mộc', 'Thủy', 'Quang', 'Phong']
    : ['Hỏa', 'Ám', 'Lôi', 'Băng', 'Thổ'];
  const seed = hashSeed(`sect_${sect.id}`);

  const sectContinentId = sect.continentId ?? KNOWN_FACTION_CONTINENT_MAP[sect.id] ?? 'chau_dong_lam';
  const maxSectShopRealm = getContinentProgression(sectContinentId).maxShopItemRealm;

  const buyable = allItems.filter(
    (it) =>
      !it.sellOnly &&
      !it.isFoundationTreasure &&
      !isItemSectExclusive(it) &&
      it.setTier !== 'thuong' &&
      !existing.has(it.id) &&
      (!it.completeness || it.completeness === 'complete') &&
      (it.category === 'cong_phap' || (it.category === 'phap_bao' && it.equipSlot)) &&
      !(it.category === 'cong_phap' && (it.gradeTier === 'tien' || it.grade === 'tien' || it.rarity === 'Tiên')) &&
      (!it.element || favoredElements.includes(it.element))
  );

  // Pick 2 common complete items per tier up to the sect's continent ceiling
  for (let r = 0; r <= maxSectShopRealm; r++) {
    const tierPool = buyable.filter((it) => getRequiredRealmForItem(it) === r);
    const picked = pickDiverse(tierPool, 2, seed + r * 29);
    for (const item of picked) {
      if (existing.has(item.id)) continue;
      existing.add(item.id);
      const contribCost = Math.max(25, Math.round(item.price * 0.45 + r * 80));
      out.push({ itemId: item.id, contribCost });
    }
  }

  return out;
}
