import assert from 'node:assert/strict';
import { ALL_ITEMS, ITEM_MAP } from '../src/data/gameData';
import {
  buildItemInspectionData,
  classifyItemTaxonomy,
  getItemProvenanceSummary,
  getItemWorldSources,
  pruneProvenanceToInventory,
} from '../src/engine/itemMetadata';
import {
  addItemToInventory,
  buyItem,
  createInitialGame,
  gatherAtCurrentLocation,
  removeItemFromInventory,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import type { GameSaveData, InventoryItem, ItemCategory } from '../src/types/game';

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

function makeStarterCtx() {
  return createInitialGame({
    name: 'Kiem Tra Vat Pham',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim',
    talentId: 'kiem_dao_thong_hieu',
    physiqueId: 'pham_the',
    personalityId: 'cuong_truc',
  });
}

test('Classify all items across 3-level taxonomy cleanly without blanks', () => {
  assert.ok(ALL_ITEMS.length >= 700, `Expected 700+ items, found ${ALL_ITEMS.length}`);
  const seenCategories = new Set<ItemCategory>();
  for (const item of ALL_ITEMS) {
    seenCategories.add(item.category);
    const tax = classifyItemTaxonomy(item);
    assert.ok(tax.categoryLabel.trim().length > 0, `Missing categoryLabel for ${item.id}`);
    assert.ok(tax.subtypeLabel.trim().length > 0, `Missing subtypeLabel for ${item.id}`);
    assert.ok(tax.gradeLabel.trim().length > 0, `Missing gradeLabel for ${item.id}`);
    assert.ok(tax.gradeColor.startsWith('#'), `Invalid gradeColor for ${item.id}`);
  }
  assert.ok(seenCategories.size >= 8);
});

test('Equip slots classify into distinct human-readable equipment subtypes', () => {
  const equipItems = ALL_ITEMS.filter((i) => Boolean(i.equipSlot));
  assert.ok(equipItems.length > 0);
  const slotLabels = new Set<string>();
  for (const item of equipItems) {
    const tax = classifyItemTaxonomy(item);
    slotLabels.add(tax.subtypeLabel);
  }
  assert.ok(slotLabels.size >= 10, `Expected >= 10 distinct equip subtype labels, got ${slotLabels.size}`);
});

test('Provenance records across acquisition paths and trims FIFO on removal', () => {
  const ctx = makeStarterCtx();
  let player = addItemToInventory(ctx.player, 'huyet_linh_dan', 2, {
    sourceType: 'loot_enemy',
    sourceLabel: 'Nhặt từ yêu thú',
    day: 5,
  });
  player = addItemToInventory(player, 'huyet_linh_dan', 1, {
    sourceType: 'shop',
    sourceLabel: 'Phường thị Thanh Vân',
    day: 9,
  });

  const beforeSummary = getItemProvenanceSummary(player, 'huyet_linh_dan');
  assert.equal(beforeSummary.attributedQty, 3);
  assert.equal(beforeSummary.entries.length, 2);
  // getItemProvenanceSummary returns newest entries first
  assert.equal(beforeSummary.entries[0].sourceType, 'shop');
  assert.equal(beforeSummary.entries[1].sourceType, 'loot_enemy');

  // Removing 2 consumes FIFO from the oldest loot_enemy entry (2)
  player = removeItemFromInventory(player, 'huyet_linh_dan', 2);
  const afterSummary = getItemProvenanceSummary(player, 'huyet_linh_dan');
  assert.equal(afterSummary.attributedQty, 1);
  assert.equal(afterSummary.entries.length, 1);
  assert.equal(afterSummary.entries[0].sourceType, 'shop');
  assert.equal(afterSummary.entries[0].day, 9);
});

test('buyItem and gatherAtCurrentLocation attach genuine ItemAcquisitionSource', () => {
  const ctx = makeStarterCtx();
  ctx.player.spiritStones = 5000;
  // Travel or stay at a location with shop & gatherPool; starting location has shop
  const buyRes = buyItem(ctx, 'hoi_xuan_dan', 1);
  assert.ok(buyRes.ok);
  const buyProv = getItemProvenanceSummary(buyRes.ctx.player, 'hoi_xuan_dan');
  assert.ok(buyProv.entries.some((e) => e.sourceType === 'shop'));

  // Test gather at thanh_van_son_mach which has gatherPool
  const gatherCtx = {
    ...buyRes.ctx,
    world: { ...buyRes.ctx.world, locationId: 'thanh_van_son_mach' },
  };
  const gatherRes = gatherAtCurrentLocation(gatherCtx);
  assert.ok(gatherRes.ctx.world.day > gatherCtx.world.day);
  if (gatherRes.foundItem) {
    const gatherProv = getItemProvenanceSummary(gatherRes.ctx.player, gatherRes.foundItem.itemId);
    assert.ok(gatherProv.entries.some((e) => e.sourceType === 'gather'));
  }
});

test('pruneProvenanceToInventory caps untracked provenance cleanly and never fabricates legacy origins', () => {
  const ctx = makeStarterCtx();
  // Simulate legacy save v4 without itemProvenance
  const legacyInv: InventoryItem[] = [{ itemId: 'hoi_xuan_dan', qty: 4 }];
  const legacySave: GameSaveData = {
    version: 4,
    schemaVersion: 4,
    saveId: 'legacy_test',
    label: 'Legacy',
    savedAt: new Date().toISOString(),
    player: {
      ...ctx.player,
      inventory: legacyInv,
      itemProvenance: undefined,
    },
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };

  const migrated = migrateSaveData(legacySave);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(migrated.schemaVersion, 5);

  const summary = getItemProvenanceSummary(migrated.player, 'hoi_xuan_dan');
  assert.equal(summary.attributedQty, 0);
  assert.equal(summary.unknownQty, 4);
  assert.equal(summary.entries.length, 0);

  const inspected = buildItemInspectionData({
    itemId: 'hoi_xuan_dan',
    player: migrated.player,
  });
  assert.ok(inspected);
  assert.equal(inspected.provenance.entries.length, 0);
  assert.equal(inspected.provenance.unknownQty, 4);

  const pruned = pruneProvenanceToInventory({
    ...ctx.player,
    inventory: [{ itemId: 'hoi_xuan_dan', qty: 3 }],
    equipped: {},
    itemProvenance: {
      hoi_xuan_dan: [{ sourceType: 'quest', sourceLabel: 'NV', qty: 10, day: 1 }],
    },
  });
  assert.equal(pruned.itemProvenance?.hoi_xuan_dan?.[0].qty, 3);
});

test('World sources & inspection builder omit empty placeholders and compute equip compare deltas', () => {
  const ctx = makeStarterCtx();
  const sword =
    ALL_ITEMS.find((i) => i.equipSlot === 'weapon' && (i.minRealm ?? 0) >= 1) ??
    ALL_ITEMS.find((i) => i.equipSlot === 'weapon') ??
    ITEM_MAP['thanh_phong_kiem'];
  assert.ok(sword);

  const inspection = buildItemInspectionData({
    itemId: sword.id,
    player: ctx.player,
  });
  assert.ok(inspection);
  assert.ok(inspection.taxonomy.subtypeLabel.length > 0);
  assert.ok(inspection.statRows.length > 0);
  assert.ok(Array.isArray(inspection.compareDeltaRows));

  const herb = ALL_ITEMS.find((i) => i.category === 'linh_thao');
  assert.ok(herb);
  const sources = getItemWorldSources(herb.id);
  assert.ok(Array.isArray(sources));
});

console.log(`\nItem Inspection Tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
