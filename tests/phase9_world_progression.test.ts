import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ENEMY_MAP,
  LOCATIONS,
  SECT_MAP,
  WORLD_CONTINENTS,
  WORLD_REGIONS_CLEAN,
} from '../src/data/gameData';
import {
  CONTINENT_PROGRESSION_CONFIGS,
  REALM_EXCEPTIONS,
  getContinentProgression,
  getMaxFactionLevelForContinent,
  isDocumentedRealmException,
} from '../src/data/worldProgressionConfig';
import { getExpandedSectShopEntries, getLocationShopItems } from '../src/data/shopCatalogData';
import { getRequiredRealmForItem } from '../src/data/tierSystem';
import { rollEnemyLootDrops } from '../src/engine/monsterLoot';
import { createInitialGame } from '../src/engine/simulation';
import { stepFactionsEconomyDay } from '../src/engine/worldSimulation';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log('=== PHASE 9: FIVE CONTINENTS, NPC, SECTS & SIMULATION BALANCE ===');

test('1. Exact 5 canonical continents preserved with original names', () => {
  const names = WORLD_CONTINENTS.map((c) => c.name);
  assert.deepEqual(names, [
    'Đông Lâm Đại Châu',
    'Bắc Huyền Băng Vực',
    'Nam Viêm Hỏa Vực',
    'Tây Kim Chiến Khư',
    'Thương Hải Vô Biên',
  ]);
  assert.equal(CONTINENT_PROGRESSION_CONFIGS.length, 5);
  assert.equal(WORLD_REGIONS_CLEAN.length, 25);
  assert.ok(LOCATIONS.length >= 200 && LOCATIONS.length <= 250, `Stage 11.2 world expected 200..250, got ${LOCATIONS.length}`);
});

test('2. Every continent progression config matches monotonic progression ceiling', () => {
  for (const c of CONTINENT_PROGRESSION_CONFIGS) {
    assert.ok(c.recommendedRealmMin <= c.commonRealmMin);
    assert.ok(c.commonRealmMin <= c.commonRealmMax);
    assert.ok(c.commonRealmMax <= c.normalMaxRealm);
    assert.ok(c.maxNpcBreakthroughRealm === c.normalMaxRealm);
    assert.ok(c.maxShopItemRealm === c.normalMaxRealm);
    assert.ok(c.maxFactionLevel >= 4 && c.maxFactionLevel <= 8);
  }
});

test('3. Documented over-tier exception registry preserves npc_co_thanh and all 9 unique enemy/boss anomalies', () => {
  assert.equal(isDocumentedRealmException('npc_co_thanh'), true);
  const sim = createInitialGame({
    name: 'Test',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  const coThanh = sim.npcs.find((n) => n.id === 'npc_co_thanh');
  assert.ok(coThanh);
  assert.equal(coThanh!.realmIndex, 3); // NEVER downgraded!

  for (const ex of REALM_EXCEPTIONS) {
    if (ex.entityType === 'npc') continue;
    assert.ok(ENEMY_MAP[ex.id], `Exception enemy ${ex.id} must exist`);
  }
});

test('4. Đông Lâm location shops and sect treasuries respect continent ceiling & exclude fragments', () => {
  const dlCap = getContinentProgression('chau_dong_lam').maxShopItemRealm;
  for (const loc of LOCATIONS.filter((l) => l.hasShop && l.continentId === 'chau_dong_lam')) {
    const stock = getLocationShopItems(loc, ALL_ITEMS);
    for (const it of stock) {
      assert.ok(getRequiredRealmForItem(it) <= dlCap, `${loc.id} stocked over-tier item ${it.id}`);
      assert.equal(it.completeness ?? 'complete', 'complete', `Shop stocked incomplete item ${it.id}`);
    }
  }
  const tvEntries = getExpandedSectShopEntries(SECT_MAP['thanh_van'], ALL_ITEMS);
  for (const entry of tvEntries) {
    const item = ALL_ITEMS.find((i) => i.id === entry.itemId);
    assert.ok(item);
    assert.equal(item!.completeness ?? 'complete', 'complete');
  }
});

test('5. Over-tier exception boss van_kiep_ma_ton drops fragments instead of complete far-above-tier gear', () => {
  const boss = ENEMY_MAP['van_kiep_ma_ton'];
  assert.ok(boss);
  let sawFragment = false;
  for (let i = 0; i < 10; i++) {
    const drops = rollEnemyLootDrops(boss, { isBossFirstKill: true, rng: () => (i * 0.09) % 0.99 });
    for (const d of drops) {
      const def = ALL_ITEMS.find((it) => it.id === d.itemId);
      if (def?.completeness && def.completeness !== 'complete') sawFragment = true;
    }
  }
  assert.equal(sawFragment, true, 'Over-tier exception boss should drop fragments');
});

test('6. Faction economy respects continent maxFactionLevel ceiling', () => {
  const sim = createInitialGame({
    name: 'Test',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  const dlMax = getMaxFactionLevelForContinent('chau_dong_lam');
  assert.equal(dlMax, 4);
  let world: typeof sim.world = {
    ...sim.world,
    factions: {
      ...sim.world.factions,
      thanh_van: {
        ...sim.world.factions!.thanh_van,
        level: dlMax,
        resources: 999999,
        manpower: 500,
      },
    },
  };
  for (let d = 0; d < 40; d++) {
    const res = stepFactionsEconomyDay(world, []);
    world = res.world;
  }
  assert.ok((world.factions!.thanh_van.level ?? 0) <= dlMax);
});

console.log(`ALL ${passed}/6 WORLD PROGRESSION TESTS PASSED`);
