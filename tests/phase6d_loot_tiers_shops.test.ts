import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ENEMIES,
  LOCATIONS,
  SECTS,
} from '../src/data/gameData';
import {
  ALL_CATALOG_ELEMENTS,
  EXPANDED_EQUIPMENT_ITEMS,
  EXPANDED_TECHNIQUES,
  TIER_BANDS,
} from '../src/data/catalogExpansionData';
import { EQUIP_SLOT_ORDER } from '../src/data/equipmentData';
import { getExpandedSectShopEntries, getLocationShopItems } from '../src/data/shopCatalogData';
import {
  GRADE_TIER_META,
  GRADE_TIER_ORDER,
  canPurchaseItemByRealm,
  resolveGradeInfo,
} from '../src/data/tierSystem';
import { rollEnemyLootDrops } from '../src/engine/monsterLoot';
import { buyItem, buySectItem, createInitialGame } from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION } from '../src/engine/storage';
import type { WeaponArchetype } from '../src/types/game';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error(err);
  }
}

test('Grade tier system has 8 distinct colored tiers and Hạ/Trung/Thượng/Cực sub-grades', () => {
  assert.equal(GRADE_TIER_ORDER.length, 8);
  const colors = new Set<string>();
  for (const t of GRADE_TIER_ORDER) {
    const meta = GRADE_TIER_META[t];
    assert.ok(!colors.has(meta.color), `Duplicate tier color on ${t}: ${meta.color}`);
    colors.add(meta.color);
  }
  assert.equal(GRADE_TIER_META.pham.hasSubGrade, false);
  for (const mid of ['hoang', 'huyen', 'dia', 'thien'] as const) {
    assert.equal(GRADE_TIER_META[mid].hasSubGrade, true);
  }
  const info = resolveGradeInfo({ gradeTier: 'huyen', subGrade: 'cuc' });
  assert.equal(info.label, 'Huyền cấp · Cực');
  assert.equal(info.color, GRADE_TIER_META.huyen.color);
});

test('Expanded techniques provide >= 2 techniques per element for every grade tier', () => {
  assert.equal(EXPANDED_TECHNIQUES.length, TIER_BANDS.length * ALL_CATALOG_ELEMENTS.length * 2);
  for (const band of TIER_BANDS) {
    for (const el of ALL_CATALOG_ELEMENTS) {
      const count = ALL_TECHNIQUES.filter((t) => t.gradeTier === band.tier && t.element === el).length;
      assert.ok(count >= 2, `Tier ${band.tier} element ${el} expected >= 2 techniques, got ${count}`);
    }
  }
});

test('Expanded equipment provides >= 2 items per weapon subtype and >= 2 per slot across all 12 slots per tier', () => {
  assert.equal(EXPANDED_EQUIPMENT_ITEMS.length, TIER_BANDS.length * (7 * 2 + 11 * 2));
  const weaponSubtypes: WeaponArchetype[] = ['kiem', 'dao', 'thuong', 'kich', 'cung', 'phi_kiem', 'phap_truong'];
  for (const band of TIER_BANDS) {
    for (const wp of weaponSubtypes) {
      const count = ALL_ITEMS.filter(
        (i) => i.gradeTier === band.tier && i.equipSlot === 'weapon' && i.weaponArchetype === wp
      ).length;
      assert.ok(count >= 2, `Tier ${band.tier} weapon ${wp} expected >= 2 items, got ${count}`);
    }
    for (const slot of EQUIP_SLOT_ORDER) {
      const count = ALL_ITEMS.filter((i) => i.gradeTier === band.tier && i.equipSlot === slot).length;
      assert.ok(count >= 2, `Tier ${band.tier} slot ${slot} expected >= 2 items, got ${count}`);
    }
  }
});

test('Monster & Boss loot engine always drops real items (materials, gear, manuals for bosses)', () => {
  const regular = ENEMIES.find((e) => !e.isBoss)!;
  const boss = ENEMIES.find((e) => e.isBoss)!;
  assert.ok(regular && boss);

  // Even with pessimistic RNG (0.99), guaranteed drop ensures >= 1 real item on regular kills
  const regDrops = rollEnemyLootDrops(regular, { rng: () => 0.99 });
  assert.ok(regDrops.length >= 1, `Expected >= 1 guaranteed item from ${regular.id}`);

  // Boss first kill must drop gear + manual + materials/pills
  const bossDrops = rollEnemyLootDrops(boss, { isBossFirstKill: true, rng: () => 0.05 });
  assert.ok(bossDrops.length >= 3, `Expected >= 3 items from boss ${boss.id}, got ${bossDrops.length}`);
  const hasGear = bossDrops.some((d) => ALL_ITEMS.find((i) => i.id === d.itemId)?.equipSlot);
  const hasManual = bossDrops.some((d) => ALL_ITEMS.find((i) => i.id === d.itemId)?.category === 'cong_phap');
  assert.ok(hasGear, `Boss ${boss.id} should drop equipment`);
  assert.ok(hasManual, `Boss ${boss.id} first kill should drop a technique manual`);
});

test('Regional shops are diverse per location/sect and enforce +1 major realm purchase gating', () => {
  const shopLocs = LOCATIONS.filter((l) => l.hasShop);
  assert.ok(shopLocs.length >= 4);
  const sets = shopLocs.slice(0, 6).map((l) => new Set(getLocationShopItems(l, ALL_ITEMS, 28).map((i) => i.id)));
  // Ensure two distinct shops do not have identical catalogs
  let diffPairs = 0;
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const sameCount = Array.from(sets[i]).filter((id) => sets[j].has(id)).length;
      if (sameCount < sets[i].size) diffPairs++;
    }
  }
  assert.ok(diffPairs > 0, 'Expected location shops to offer distinct item selections');

  // Sect shops expanded & distinct
  assert.ok(SECTS.length >= 2);
  const s0 = getExpandedSectShopEntries(SECTS[0], ALL_ITEMS);
  const s1 = getExpandedSectShopEntries(SECTS[1], ALL_ITEMS);
  assert.ok(s0.length > SECTS[0].shopItems.length);
  assert.ok(s1.length > SECTS[1].shopItems.length);

  // Realm gating: Non-pills (phap_bao) cannot exceed player's current realm; dan_duoc pills allow +1 realm
  const highItem = ALL_ITEMS.find((i) => i.category === 'phap_bao' && (i.minRealm ?? 0) === 3)!;
  const trucCoPill = ALL_ITEMS.find((i) => i.id === 'truc_co_dan')!;
  assert.ok(highItem);
  assert.ok(trucCoPill);
  assert.equal(canPurchaseItemByRealm(0, highItem).ok, false);
  assert.equal(canPurchaseItemByRealm(2, highItem).ok, false);
  assert.equal(canPurchaseItemByRealm(3, highItem).ok, true);
  assert.equal(canPurchaseItemByRealm(0, trucCoPill).ok, true);

  const state = createInitialGame({
    name: 'Test Tu Sĩ',
    gender: 'Nam',
    age: 16,
    originId: 'tan_tu',
    spiritRootId: 'tam_linh_can',
    talentId: 'dan_dao_ky_tai',
    physiqueId: 'pham_the',
    personalityId: 'on_hoa',
  });
  const richCtx = {
    ...state,
    player: { ...state.player, realmIndex: 0, spiritStones: 999999, sectId: SECTS[0].id, sectContrib: 99999 },
  };
  const buyBlocked = buyItem(richCtx, highItem.id);
  assert.equal(buyBlocked.ok, false, 'buyItem must block items exceeding +1 major realm');

  const highSectEntry = s0.find((e) => {
    const def = ALL_ITEMS.find((i) => i.id === e.itemId);
    return def && (def.minRealm ?? 0) >= 2;
  });
  if (highSectEntry) {
    const sectBlocked = buySectItem(richCtx, highSectEntry.itemId);
    assert.equal(sectBlocked.ok, false, 'buySectItem must block items exceeding +1 major realm');
  }
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
});

console.log(`Phase 6D Loot/Tiers/Shops summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
