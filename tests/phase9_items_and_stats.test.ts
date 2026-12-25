import assert from 'node:assert/strict';
import { ALL_ITEMS, ITEM_MAP, RECIPES } from '../src/data/gameData';
import { FRAGMENT_ITEMS, FRAGMENT_RESTORATION_RECIPES } from '../src/data/fragmentItems';
import { computeEquipmentBonuses, computeItemStatBreakdown } from '../src/engine/equipmentFoundation';
import { buildItemInspectionData } from '../src/engine/itemMetadata';
import { createInitialGame, craftRecipe } from '../src/engine/simulation';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log('=== PHASE 9: ITEMS, HÓA THẦN, FRAGMENTS & SPLIT STAT BREAKDOWN ===');

test('1. Every item in ALL_ITEMS has explicit minRealm, recommendedRealm, effectiveMaxRealm & completeness', () => {
  assert.ok(ALL_ITEMS.length >= 750, `Expected enriched ALL_ITEMS >= 750, got ${ALL_ITEMS.length}`);
  for (const it of ALL_ITEMS) {
    assert.equal(typeof it.minRealm, 'number', `${it.id} missing minRealm`);
    assert.equal(typeof it.recommendedRealm, 'number', `${it.id} missing recommendedRealm`);
    assert.equal(typeof it.effectiveMaxRealm, 'number', `${it.id} missing effectiveMaxRealm`);
    assert.ok(it.minRealm! >= 0 && it.minRealm! <= 9, `${it.id} invalid minRealm ${it.minRealm}`);
    assert.ok(it.recommendedRealm! >= it.minRealm! && it.recommendedRealm! <= 9);
    assert.ok(it.effectiveMaxRealm! >= it.recommendedRealm! && it.effectiveMaxRealm! <= 9);
    assert.ok(it.completeness, `${it.id} missing completeness`);
  }
  const r9 = ALL_ITEMS.filter((it) => it.minRealm === 9);
  assert.ok(r9.length >= 30, `Expected >= 30 Đăng Tiên (minRealm === 9) items, got ${r9.length}`);
});

test('2. Hóa Thần (minRealm === 4) gap is filled across categories', () => {
  const r4 = ALL_ITEMS.filter((it) => it.minRealm === 4 && it.completeness === 'complete');
  assert.ok(r4.length >= 18, `Expected >= 18 complete Hóa Thần items, got ${r4.length}`);
  const cats = new Set(r4.map((i) => i.category));
  assert.ok(cats.has('phap_bao'));
  assert.ok(cats.has('dan_duoc'));
  assert.ok(cats.has('cong_phap'));
  assert.ok(cats.has('phu_luc'));
  assert.ok(cats.has('tran_ban'));
});

test('3. Fragment / remnant / damaged / ancient formula items map to valid targets & recipes', () => {
  assert.ok(FRAGMENT_ITEMS.length >= 12);
  for (const frag of FRAGMENT_ITEMS) {
    assert.notEqual(frag.completeness, 'complete');
    assert.ok(frag.restoresToItemId && ITEM_MAP[frag.restoresToItemId], `Invalid target for ${frag.id}`);
  }
  for (const rec of FRAGMENT_RESTORATION_RECIPES) {
    assert.ok(RECIPES.some((r) => r.id === rec.id), `Recipe ${rec.id} missing from RECIPES`);
    assert.ok(ITEM_MAP[rec.outputItemId], `Output ${rec.outputItemId} missing`);
    for (const ing of rec.ingredients) {
      assert.ok(ITEM_MAP[ing.itemId], `Ingredient ${ing.itemId} missing in ${rec.id}`);
    }
  }
});

test('4. Fragment restoration crafting consumes fragments and produces the complete item', () => {
  const sim = createInitialGame({
    name: 'Tester',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  const rec = FRAGMENT_RESTORATION_RECIPES[0]; // rec_restore_thanh_lien_pk
  const player = {
    ...sim.player,
    realmIndex: 3,
    professionExp: { ...sim.player.professionExp, luyen_khi: 500 },
    inventory: [
      ...sim.player.inventory,
      ...rec.ingredients.map((i) => ({ itemId: i.itemId, qty: i.qty })),
    ],
  };
  const res = craftRecipe({ ...sim, player }, rec, { rng: () => 0 });
  const inInv = res.ctx.player.inventory.some((it) => it.itemId === rec.outputItemId);
  const inForged = (res.ctx.player.forgedEquipments ?? []).some((f) => f.baseItemId === rec.outputItemId);
  const foundOutput = res.success && (inInv || inForged);
  assert.equal(foundOutput, true, 'Restoration recipe should craft real complete item');
});

test('5. Split stat breakdown sums EXACTLY to computeEquipmentBonuses with ZERO rounding drift', () => {
  const item = ALL_ITEMS.find((it) => it.category === 'phap_bao' && it.equipSlot === 'weapon' && (it.statBonus?.atk ?? 0) > 10)!;
  assert.ok(item);
  const sim = createInitialGame({
    name: 'Stats',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });

  for (const enhanceLevel of [0, 1, 3, 5, 7, 10]) {
    for (const refineLevel of [0, 1, 2, 4, 6]) {
      const player = {
        ...sim.player,
        equipped: { weapon: item.id },
        equipmentStates: {
          weapon: {
            enhanceLevel,
            refineLevel,
            durability: 100,
            maxDurability: 100,
            socketedStoneId: null,
            appraised: false,
            hiddenAffixIds: [],
          },
        },
      };
      const bonuses = computeEquipmentBonuses(player);
      const rows = computeItemStatBreakdown(item, player.equipmentStates.weapon);
      for (const row of rows) {
        assert.equal(
          row.base + row.enhanceBonus + row.refineBonus + row.gemBonus + row.affixBonus,
          row.total,
          `Sum mismatch for ${row.key} CH+${enhanceLevel} TL+${refineLevel}`
        );
        assert.equal(
          row.total,
          bonuses.stats[row.key] ?? 0,
          `Drift vs computeEquipmentBonuses for ${row.key} CH+${enhanceLevel} TL+${refineLevel}`
        );
      }
    }
  }
});

test('6. ItemDetailModal inspection exposes slot-keyed statBreakdowns and restoration hint', () => {
  const item = ALL_ITEMS.find((it) => it.id === 's9_r4_w_loi_dinh_kiem')!;
  const sim = createInitialGame({
    name: 'Inspect',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'loi_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  const player = {
    ...sim.player,
    equipped: { weapon: item.id },
    equipmentStates: {
      weapon: {
        enhanceLevel: 4,
        refineLevel: 2,
        durability: 120,
        maxDurability: 180,
        socketedStoneId: null,
        appraised: false,
        hiddenAffixIds: [],
      },
    },
  };
  const data = buildItemInspectionData({ itemId: item.id, player, world: sim.world });
  assert.ok(data);
  assert.equal(data!.enhanceLevel, 4);
  assert.equal(data!.refineLevel, 2);
  const atkRow = data!.statBreakdowns.find((r) => r.key === 'atk');
  assert.ok(atkRow);
  assert.ok(atkRow!.enhanceBonus > 0);
  assert.ok(atkRow!.refineBonus > 0);

  const fragData = buildItemInspectionData({ itemId: 'frag_kiem_huyen_loi', player, world: sim.world });
  assert.ok(fragData?.isIncomplete);
  assert.ok(fragData?.restorationHint?.includes('Huyền Lôi Hóa Thần Kiếm'));
});

console.log(`ALL ${passed}/6 ITEM & STAT BREAKDOWN TESTS PASSED`);
