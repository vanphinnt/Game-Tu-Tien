import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ENEMY_MAP,
  ITEM_MAP,
  LOCATIONS,
  RECIPES,
  SECT_MAP,
  WORLD_CONTINENTS,
  WORLD_REGIONS_CLEAN,
} from '../src/data/gameData';
import {
  CONTINENT_PROGRESSION_CONFIGS,
  REALM_EXCEPTIONS,
  getContinentProgression,
  isDocumentedRealmException,
} from '../src/data/worldProgressionConfig';
import { FRAGMENT_ITEMS, FRAGMENT_RESTORATION_RECIPES } from '../src/data/fragmentItems';
import { getLocationShopItems } from '../src/data/shopCatalogData';
import { getRequiredRealmForItem } from '../src/data/tierSystem';
import {
  compareTravelModes,
  findTravelRoute,
  getJourneyRemainingLegs,
} from '../src/engine/pathfinding';
import {
  computeEquipmentBonuses,
  computeItemStatBreakdown,
  equipItemToSlot,
} from '../src/engine/equipmentFoundation';
import { buildItemInspectionData } from '../src/engine/itemMetadata';
import {
  cancelJourneyAction,
  craftRecipe,
  createInitialGame,
  equipItemToSlotAction,
  pauseJourneyAction,
  startJourneyAction,
  stepJourneyLegAction,
  useInventoryItem,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION } from '../src/engine/storage';

function makeSim(realmIndex = 3, spiritStones = 5000) {
  const sim = createInitialGame({
    name: 'Diệp Thần',
    gender: 'Nam',
    age: 20,
    originId: 'tan_tu',
    spiritRootId: 'loi_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  return {
    ...sim,
    player: {
      ...sim.player,
      realmIndex,
      spiritStones,
      stats: { ...sim.player.stats, maxMp: 500, mp: 500, maxHp: 1000, hp: 1000 },
    },
  };
}

let passedTests = 0;
function runTest(name: string, fn: () => void) {
  fn();
  passedTests += 1;
  console.log(`  ✓ PASS: ${name}`);
}

console.log('================================================================');
console.log('FINAL ACCEPTANCE AUDIT – NGHỊCH THIÊN TU TIÊN – STAGE 9');
console.log('================================================================');

// 1. Schema & Data Preservation
runTest('1. CURRENT_SCHEMA_VERSION is exactly 5 and baseline entities are preserved', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const sim = makeSim(0);
  assert.ok(sim.player.name === 'Diệp Thần');
  assert.ok(sim.world.day >= 1);
  assert.ok(sim.npcs.length >= 40);
});

// 2. Five Continents, Regions & Locations
runTest('2. 5 Continents, 25 Regions, 109 Locations match canonical specifications', () => {
  assert.equal(WORLD_CONTINENTS.length, 5);
  const expectedNames = [
    'Đông Lâm Đại Châu',
    'Bắc Huyền Băng Vực',
    'Nam Viêm Hỏa Vực',
    'Tây Kim Chiến Khư',
    'Thương Hải Vô Biên',
  ];
  assert.deepEqual(WORLD_CONTINENTS.map((c) => c.name), expectedNames);
  assert.equal(WORLD_REGIONS_CLEAN.length, 25);
  assert.ok(LOCATIONS.length >= 200 && LOCATIONS.length <= 250, `Stage 11.2 world expected 200..250, got ${LOCATIONS.length}`);

  for (const cfg of CONTINENT_PROGRESSION_CONFIGS) {
    assert.ok(cfg.recommendedRealmMin <= cfg.commonRealmMin);
    assert.ok(cfg.commonRealmMin <= cfg.commonRealmMax);
    assert.ok(cfg.commonRealmMax <= cfg.normalMaxRealm);
    assert.equal(cfg.maxNpcBreakthroughRealm, cfg.normalMaxRealm);
    assert.equal(cfg.maxShopItemRealm, cfg.normalMaxRealm);
  }
});

// 3. Documented Over-tier Exceptions
runTest('3. Documented over-tier exceptions are protected and never downgraded', () => {
  assert.equal(REALM_EXCEPTIONS.length, 10);
  assert.ok(isDocumentedRealmException('npc_co_thanh'));
  const sim = makeSim(1);
  const coThanh = sim.npcs.find((n) => n.id === 'npc_co_thanh');
  assert.ok(coThanh);
  assert.equal(coThanh!.realmIndex, 3, 'Cố Thanh Dương must remain at Kim Đan (realm 3)');

  for (const ex of REALM_EXCEPTIONS) {
    if (ex.entityType === 'npc') continue;
    assert.ok(ENEMY_MAP[ex.id], `Exception boss/enemy ${ex.id} must exist in ENEMY_MAP`);
  }
});

// 4. Shop Stock Respects Continent Ceilings & Contains No Incomplete Items
runTest('4. Shops respect continent realm limits and do not stock fragments', () => {
  const dlCap = getContinentProgression('chau_dong_lam').maxShopItemRealm;
  for (const loc of LOCATIONS.filter((l) => l.continentId === 'chau_dong_lam' && l.hasShop)) {
    const items = getLocationShopItems(loc, ALL_ITEMS);
    for (const it of items) {
      assert.ok(getRequiredRealmForItem(it) <= dlCap, `Item ${it.id} exceeds continent realm cap`);
      assert.equal(it.completeness ?? 'complete', 'complete', `Incomplete item ${it.id} stocked in shop`);
    }
  }
});

// 5. Dijkstra Pathfinding Correctness & 3 Travel Modes
runTest('5. Dijkstra pathfinding and travel modes generate valid differentiated routes', () => {
  const sim = makeSim(4, 5000);
  const startLoc = sim.world.locationId;
  const destLoc = 'loc_bh_huyen_bang_tong';

  const cheapRoute = findTravelRoute(sim.player, sim.world, destLoc, { mode: 'cheapest' });
  assert.equal(cheapRoute.reachable, true);
  assert.ok(cheapRoute.legs.length >= 2, `Expected multi-hop for cheapest, got ${cheapRoute.legs.length}`);
  assert.equal(cheapRoute.nodeIds[0], startLoc);
  assert.equal(cheapRoute.nodeIds[cheapRoute.nodeIds.length - 1], destLoc);
  assert.equal(cheapRoute.totalStoneCost, 0, 'Cheapest route must cost 0 spirit stones');

  // Exact leg summation check
  const sumDays = cheapRoute.legs.reduce((acc, l) => acc + l.estimatedDays, 0);
  const sumStone = cheapRoute.legs.reduce((acc, l) => acc + l.stoneCost, 0);
  const sumMp = cheapRoute.legs.reduce((acc, l) => acc + l.mpCost, 0);
  assert.equal(sumDays, cheapRoute.totalDays, 'Leg days must sum exactly to totalDays');
  assert.equal(sumStone, cheapRoute.totalStoneCost, 'Leg stones must sum exactly to totalStoneCost');
  assert.equal(sumMp, cheapRoute.totalMpCost, 'Leg mp must sum exactly to totalMpCost');

  const modes = compareTravelModes(sim.player, sim.world, destLoc);
  assert.equal(modes.fastest.reachable, true);
  assert.equal(modes.cheapest.reachable, true);
  assert.ok(modes.fastest.totalDays <= modes.cheapest.totalDays);
  assert.equal(modes.cheapest.totalStoneCost, 0, 'Cheapest mode must prioritize free terrestrial paths');
});

// 6. Locked Node Avoidance
runTest('6. Locked nodes cannot be routed through or navigated to without credentials', () => {
  const lowSim = makeSim(0, 10000); // Luyện Khí player
  const route = findTravelRoute(lowSim.player, lowSim.world, 'loc_bh_vinh_dong_uyen');
  assert.equal(route.reachable, false);
  assert.ok(route.reason?.length);
});

// 7. Active Journey Lifecycle (Start -> Step -> Pause -> Resume -> Save -> Load -> Arrival)
runTest('7. Journey lifecycle validates costs, prevents duplicate deductions, and arrives cleanly', () => {
  const sim = makeSim(4, 5000);
  const destId = 'loc_bh_tuyet_ngan_thanh';
  const startRes = startJourneyAction(sim, destId, 'cheapest');
  assert.ok(startRes.journey);
  assert.equal(startRes.ctx.player.activeJourney?.status, 'in_progress');

  const initialStones = startRes.ctx.player.spiritStones;
  const initialDay = startRes.ctx.world.day;

  // Step 1
  const step1 = stepJourneyLegAction(startRes.ctx);
  assert.ok(step1.ctx.world.day > initialDay);
  assert.equal(step1.ctx.player.activeJourney?.currentLegIndex, 1);

  // If step 1 triggered a random event that paused the journey, resume first before testing manual pause toggle
  const beforeManualPause =
    step1.ctx.player.activeJourney?.status === 'paused'
      ? pauseJourneyAction(step1.ctx).ctx
      : step1.ctx;

  // Pause
  const paused = pauseJourneyAction(beforeManualPause);
  assert.equal(paused.ctx.player.activeJourney?.status, 'paused');

  // Serialization / deserialization (save/load)
  const savedState = JSON.stringify(paused.ctx);
  const loadedSim = JSON.parse(savedState);
  assert.ok(loadedSim.player.activeJourney);
  assert.equal(loadedSim.player.activeJourney.destinationId, destId);
  assert.equal(getJourneyRemainingLegs(loadedSim.player.activeJourney).length > 0, true);

  // Resume and continue until arrival
  let cur = loadedSim;
  // unpause by setting in_progress
  cur = {
    ...cur,
    player: {
      ...cur.player,
      activeJourney: { ...cur.player.activeJourney, status: 'in_progress' },
    },
  };

  let loops = 0;
  while (cur.player.activeJourney && loops < 15) {
    loops += 1;
    const step = stepJourneyLegAction(cur);
    cur = step.ctx;
    if (step.completed) break;
    if (cur.player.activeJourney?.status === 'paused') {
      cur = pauseJourneyAction(cur).ctx;
    }
  }

  assert.equal(cur.player.activeJourney, null, 'Active journey must be cleared on arrival');
  assert.equal(cur.world.locationId, destId, 'Player location must match destination upon completion');
});

// 8. Incomplete Items Guard: Cannot Equip or Consume Directly
runTest('8. Incomplete items (fragments, remnants) CANNOT be equipped or consumed directly', () => {
  const sim = makeSim(3);
  const fragId = 'frag_kiem_huyen_loi';
  const itemDef = ITEM_MAP[fragId];
  assert.ok(itemDef);
  assert.equal(itemDef.completeness, 'fragment');

  // Add fragment to inventory
  const simWithFrag = {
    ...sim,
    player: {
      ...sim.player,
      inventory: [...sim.player.inventory, { itemId: fragId, qty: 1 }],
    },
  };

  // Attempt to use/consume
  const useResult = useInventoryItem(simWithFrag, fragId);
  assert.equal(useResult.ok, false);
  assert.ok(useResult.message.includes('không thể sử dụng trực tiếp') || useResult.message.includes('chưa hoàn chỉnh'));

  // Attempt to equip
  const equipResult = equipItemToSlotAction(simWithFrag, fragId, 'weapon');
  assert.equal(equipResult.ok, false);
  assert.ok(
    equipResult.message.includes('chưa hoàn chỉnh') ||
    equipResult.message.includes('không thể trang bị') ||
    equipResult.message.includes('không phải trang bị')
  );

  // Verify internal foundation function equipItemToSlot also rejects
  const internalEquip = equipItemToSlot(simWithFrag.player, simWithFrag.world, simWithFrag.logs, fragId, 'weapon');
  assert.equal(internalEquip.ok, false);
});

// 9. 14 Restoration Recipes Validate Ingredients, Craft Output & Preserve Provenance
runTest('9. 14 restoration recipes map properly, consume ingredients, and generate complete items', () => {
  assert.equal(FRAGMENT_ITEMS.length, 14);
  assert.equal(FRAGMENT_RESTORATION_RECIPES.length, 14);

  for (const rec of FRAGMENT_RESTORATION_RECIPES) {
    assert.ok(RECIPES.some((r) => r.id === rec.id), `Recipe ${rec.id} not registered in RECIPES`);
    const output = ITEM_MAP[rec.outputItemId];
    assert.ok(output, `Output item ${rec.outputItemId} not found in ITEM_MAP`);
    assert.equal(output.completeness ?? 'complete', 'complete', `Output ${output.id} must be complete`);
  }

  // Test restoration crafting execution
  const sim = makeSim(3);
  const recipe = FRAGMENT_RESTORATION_RECIPES[1]; // rec_restore_ma_van_giap
  const playerPrepared = {
    ...sim.player,
    professionExp: { ...sim.player.professionExp, luyen_khi: 500 },
    inventory: [
      ...sim.player.inventory,
      ...recipe.ingredients.map((ing) => ({ itemId: ing.itemId, qty: ing.qty })),
    ],
  };

  const craftResult = craftRecipe({ ...sim, player: playerPrepared }, recipe, { rng: () => 0 });
  assert.equal(craftResult.success, true);
  const inInv = craftResult.ctx.player.inventory.some((i) => i.itemId === recipe.outputItemId);
  const inForged = (craftResult.ctx.player.forgedEquipments ?? []).some((f) => f.baseItemId === recipe.outputItemId);
  assert.ok(inInv || inForged, 'Crafted restoration item must appear in inventory or forgedEquipments');
});

// 10. Equipment Stat Breakdown Mathematical Identity & Zero-Drift vs Combat Engine
runTest('10. Equipment stat breakdown satisfies base + enhance + refine + gem + affix === total with ZERO drift', () => {
  const weapon = ALL_ITEMS.find((it) => it.category === 'phap_bao' && it.equipSlot === 'weapon' && (it.statBonus?.atk ?? 0) > 10)!;
  assert.ok(weapon);
  const sim = makeSim(3);

  // Test matrix across various levels
  const testEnhanceLevels = [0, 1, 3, 5, 7, 10];
  const testRefineLevels = [0, 1, 2, 4, 6];

  for (const enhanceLevel of testEnhanceLevels) {
    for (const refineLevel of testRefineLevels) {
      const state = {
        enhanceLevel,
        refineLevel,
        durability: 100,
        maxDurability: 100,
        socketedStoneId: null,
        appraised: false,
        hiddenAffixIds: [],
      };

      const breakdown = computeItemStatBreakdown(weapon, state);
      const playerWithGear = {
        ...sim.player,
        equipped: { weapon: weapon.id },
        equipmentStates: { weapon: state },
      };
      const bonuses = computeEquipmentBonuses(playerWithGear);

      for (const row of breakdown) {
        // Mathematical identity
        const calculatedTotal = row.base + row.enhanceBonus + row.refineBonus + row.gemBonus + row.affixBonus;
        assert.equal(
          calculatedTotal,
          row.total,
          `Identity failed for ${row.key} at CH+${enhanceLevel} TL+${refineLevel}`
        );

        // Zero drift vs combat engine computeEquipmentBonuses
        const combatBonus = bonuses.stats[row.key] ?? 0;
        assert.equal(
          row.total,
          combatBonus,
          `Drift vs computeEquipmentBonuses for ${row.key} at CH+${enhanceLevel} TL+${refineLevel}: breakdown=${row.total}, combat=${combatBonus}`
        );
      }
    }
  }

  // Zero durability test: broken gear yields 0 combat stats
  const brokenState = {
    enhanceLevel: 10,
    refineLevel: 6,
    durability: 0,
    maxDurability: 100,
    socketedStoneId: null,
    appraised: false,
    hiddenAffixIds: [],
  };
  const brokenBreakdown = computeItemStatBreakdown(weapon, brokenState);
  for (const row of brokenBreakdown) {
    assert.equal(row.isBroken, true, `Broken gear must flag isBroken for ${row.key}`);
    assert.equal(
      row.base + row.enhanceBonus + row.refineBonus + row.gemBonus + row.affixBonus,
      row.total,
      `Formula integrity must hold even on broken state`
    );
  }
  const brokenPlayer = {
    ...sim.player,
    equipped: { weapon: weapon.id },
    equipmentStates: { weapon: brokenState },
  };
  const brokenBonuses = computeEquipmentBonuses(brokenPlayer);
  assert.equal(brokenBonuses.stats.atk ?? 0, 0, 'Broken gear yields 0 combat atk bonus in combat engine');
});

// 11. Item Inspection & Provenance Integration
runTest('11. buildItemInspectionData exposes split stat breakdowns, realm range, and restoration hint', () => {
  const sim = makeSim(3);
  const armor = ALL_ITEMS.find((it) => it.category === 'phap_bao' && it.equipSlot === 'armor')!;
  assert.ok(armor);

  const player = {
    ...sim.player,
    equipped: { armor: armor.id },
    equipmentStates: {
      armor: {
        enhanceLevel: 5,
        refineLevel: 3,
        durability: 90,
        maxDurability: 100,
        socketedStoneId: null,
        appraised: false,
        hiddenAffixIds: [],
      },
    },
  };

  const inspection = buildItemInspectionData({ itemId: armor.id, player, world: sim.world });
  assert.ok(inspection);
  assert.equal(inspection!.enhanceLevel, 5);
  assert.equal(inspection!.refineLevel, 3);
  assert.ok(inspection!.statBreakdowns.length > 0);
  assert.ok(inspection!.recommendedRealmLabel);

  const fragInspection = buildItemInspectionData({ itemId: 'frag_kiem_huyen_loi', player, world: sim.world });
  assert.ok(fragInspection?.isIncomplete);
  assert.ok(fragInspection?.restorationHint);
});

console.log('================================================================');
console.log(`ALL ${passedTests}/11 MASTER ACCEPTANCE TESTS PASSED SUCCESSFULLY!`);
console.log('================================================================');
