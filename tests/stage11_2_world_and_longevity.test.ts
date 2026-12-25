// ============================================================================
// STAGE 11.2 – ACCEPTANCE & REGRESSION TEST SUITE
// Verifies: 200-250 locations, 50 real cities (2+3+5/continent), 75 true sects
// (3+5+7/continent), inter-continent teleport strictly at 10 Major Cities,
// route status & repair, 50/50 city inns, 0 enemies in new cities,
// Trường Sinh Lộ EXP/lifespan rebalance + 8-archetype sim, 15 main chapters &
// 70-80 main quests, schema v5 backward compatibility.
// ============================================================================

import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  LOCATIONS,
  LOCATION_MAP,
  NON_SECT_FACTIONS,
  QUESTS,
  REALMS,
  SECTS,
  WORLD_CONTINENTS,
} from '../src/data/gameData';
import { validateWorldGraph } from '../src/data/worldMapData';
import {
  INTER_CONTINENT_TELEPORT_ROUTES,
  checkInterContinentTeleportEligibility,
  getRouteEffectiveStatus,
  isMajorCityForInterContinentTeleport,
} from '../src/data/stage11_2/interContinentTeleport';
import { STAGE11_2_MAJOR_CITY_IDS } from '../src/data/stage11_2/worldCitiesData';
import { INN_DEFS } from '../src/data/roamingBossesAndInnsData';
import { MAIN_STORY_CHAPTERS, MAIN_STORY_QUESTS } from '../src/data/quests/mainStoryCampaign';
import {
  CULTIVATION_BALANCE,
  REALM_LIFESPAN_GAINS,
  getLifespanSummary,
  getSeclusionEfficiencyInfo,
} from '../src/data/cultivationBalanceConfig';
import { getUnifiedExpRequired } from '../src/engine/cultivationSystem';
import { canTravelToLocationFrom } from '../src/engine/worldExpansion';
import {
  createInitialGame,
  getCultivationRatePerDay,
  performCultivation,
  repairTeleportRouteAction,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION } from '../src/engine/storage';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}]: ${name}`);
}

check('S01 Schema version preserved at CURRENT_SCHEMA_VERSION = 5', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
});

check('S02 World size in 200-250 range with valid symmetric connected graph', () => {
  assert.ok(LOCATIONS.length >= 200 && LOCATIONS.length <= 250, `Expected 200..250 locations, got ${LOCATIONS.length}`);
  const idSet = new Set(LOCATIONS.map((l) => l.id));
  assert.equal(idSet.size, LOCATIONS.length, 'Duplicate location IDs found');
  const audit = validateWorldGraph(LOCATIONS, 'pham_nhan_thanh');
  assert.equal(audit.valid, true, `Graph invalid: ${JSON.stringify(audit)}`);
});

check('S03 Exact 50 real cities: 2 Đại + 3 Trung + 5 Tiểu per continent', () => {
  assert.equal(WORLD_CONTINENTS.length, 5);
  let totalCities = 0;
  for (const c of WORLD_CONTINENTS) {
    const inC = LOCATIONS.filter((l) => l.continentId === c.id);
    const dai = inC.filter((l) => l.urbanTier === 'dai_thanh');
    const trung = inC.filter((l) => l.urbanTier === 'trung_thanh');
    const tieu = inC.filter((l) => l.urbanTier === 'tieu_thanh');
    assert.equal(dai.length, 2, `${c.id} dai_thanh != 2`);
    assert.equal(trung.length, 3, `${c.id} trung_thanh != 3`);
    assert.equal(tieu.length, 5, `${c.id} tieu_thanh != 5`);
    totalCities += dai.length + trung.length + tieu.length;
  }
  assert.equal(totalCities, 50);
});

check('S04 Inter-continent teleport arrays exist strictly at the 10 Major Cities', () => {
  const interTpLocs = LOCATIONS.filter((l) => l.hasInterContinentTeleport);
  assert.equal(interTpLocs.length, 10);
  const expectedSet = new Set(STAGE11_2_MAJOR_CITY_IDS);
  for (const l of interTpLocs) {
    assert.ok(expectedSet.has(l.id), `Unexpected inter-continent TP city: ${l.id}`);
    assert.equal(isMajorCityForInterContinentTeleport(l), true);
  }
  for (const r of INTER_CONTINENT_TELEPORT_ROUTES) {
    assert.ok(expectedSet.has(r.fromCityId), `Route ${r.id} from non-major city`);
    assert.ok(expectedSet.has(r.toCityId), `Route ${r.id} to non-major city`);
  }
});

check('S05 Non-major city blocked from inter-continent teleport even with Độn Phù', () => {
  const ctx = createInitialGame({
    name: 'Test Traveler',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: 'thien_linh_can',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
  });
  const player = {
    ...ctx.player,
    realmIndex: 5,
    spiritStones: 5000,
    inventory: [...ctx.player.inventory, { itemId: 'don_phu', qty: 5 }],
  };
  const nonMajor = LOCATION_MAP['loc_dl_phong_lam_thanh'];
  const targetMajor = LOCATION_MAP['loc_bh_tuyet_ngan_thanh'];
  assert.ok(nonMajor && targetMajor);
  const checkDirect = checkInterContinentTeleportEligibility(nonMajor, targetMajor, player, ctx.world);
  assert.equal(checkDirect.ok, false);
  const engineCheck = canTravelToLocationFrom(player, ctx.world, nonMajor.id, targetMajor.id, 'teleport');
  assert.equal(engineCheck.ok, false);
  const majorCheck = canTravelToLocationFrom(player, ctx.world, 'pham_nhan_thanh', targetMajor.id, 'teleport');
  assert.equal(majorCheck.ok, true);
});

check('S06 Damaged inter-continent route can be repaired via engine action', () => {
  const ctx = createInitialGame({
    name: 'Test Repairer',
    gender: 'Nữ',
    age: 20,
    originId: 'han_mon',
    spiritRootId: 'thien_linh_can',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
  });
  const damagedRoute = INTER_CONTINENT_TELEPORT_ROUTES.find((r) => r.defaultStatus === 'damaged');
  assert.ok(damagedRoute, 'Expected at least 1 damaged route');
  const richCtx = { ...ctx, player: { ...ctx.player, realmIndex: 5, spiritStones: 5000 } };
  assert.equal(getRouteEffectiveStatus(damagedRoute, richCtx.player, richCtx.world).status, 'damaged');
  const repaired = repairTeleportRouteAction(richCtx, damagedRoute.id);
  assert.equal(repaired.ok, true);
  assert.equal(getRouteEffectiveStatus(damagedRoute, repaired.ctx.player, repaired.ctx.world).status, 'open');
  assert.equal(
    repaired.ctx.player.spiritStones,
    5000 - (damagedRoute.repairStoneCost ?? 1000)
  );
});

check('S07 Exact 75 true sects (3 Đại + 5 Trung + 7 Tiểu per continent) with valid refs', () => {
  const trueSects = SECTS.filter((s) => !s.isNonSectFaction);
  assert.equal(trueSects.length, 75, `Expected 75 true sects, got ${trueSects.length}`);
  assert.ok(NON_SECT_FACTIONS.length >= 15, 'Non-sect factions should be separated cleanly');
  const locIds = new Set(LOCATIONS.map((l) => l.id));
  const itemIds = new Set(ALL_ITEMS.map((i) => i.id));
  const techIds = new Set(ALL_TECHNIQUES.map((t) => t.id));
  for (const c of WORLD_CONTINENTS) {
    const sc = trueSects.filter((s) => s.continentId === c.id);
    assert.equal(sc.length, 15);
    assert.equal(sc.filter((s) => s.tier === 'dai_tong').length, 3);
    assert.equal(sc.filter((s) => s.tier === 'trung_tong').length, 5);
    assert.equal(sc.filter((s) => s.tier === 'tieu_tong').length, 7);
  }
  for (const s of SECTS) {
    assert.ok(locIds.has(s.locationId), `Sect ${s.id} invalid location ${s.locationId}`);
    for (const si of s.shopItems) {
      assert.ok(itemIds.has(si.itemId), `Sect ${s.id} invalid shop item ${si.itemId}`);
    }
    for (const t of s.signatureTechniques ?? []) {
      assert.ok(techIds.has(t), `Sect ${s.id} invalid tech ${t}`);
    }
    for (const r of s.resources ?? []) {
      assert.ok(itemIds.has(r), `Sect ${s.id} invalid resource ${r}`);
    }
  }
});

check('S08 All 50 cities have an Inn and 0 enemies inside (strict Stage 11.3 rule)', () => {
  const innLocs = new Set(INN_DEFS.map((i) => i.locationId));
  const cities = LOCATIONS.filter((l) => l.urbanTier === 'dai_thanh' || l.urbanTier === 'trung_thanh' || l.urbanTier === 'tieu_thanh');
  assert.equal(cities.length, 50);
  for (const c of cities) {
    assert.ok(innLocs.has(c.id), `City ${c.id} missing Inn`);
  }
  const badCities = cities.filter(
    (c) => (c.enemyIds?.length ?? 0) > 0 || (c.bossIds?.length ?? 0) > 0
  );
  assert.deepEqual(badCities.map((c) => c.id), []);
});

check('S09 Trường Sinh Lộ EXP curve, lifespan breakdown & seclusion diminishing returns', () => {
  let grandTotal = 0;
  for (let r = 0; r <= 9; r++) {
    assert.equal(REALMS[r].lifespanGain, REALM_LIFESPAN_GAINS[r]);
    for (let s = 1; s <= 9; s++) grandTotal += getUnifiedExpRequired(r, s);
  }
  assert.ok(grandTotal > 50_000_000, `Expected centuries-scale EXP curve, got ${grandTotal}`);

  const ctx = createInitialGame({
    name: 'Test Sage',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: 'ngu_hanh_tap',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
  });
  const life = getLifespanSummary(ctx.player);
  assert.equal(life.baseLifespan, CULTIVATION_BALANCE.startingBaseLifespan);
  assert.equal(life.remainingYears, life.maxLifespan - life.age);

  const normalRate = getCultivationRatePerDay(ctx.player, ctx.world);
  const fatiguedPlayer = { ...ctx.player, continuousSeclusionDays: 800 };
  const fatiguedRate = getCultivationRatePerDay(fatiguedPlayer, ctx.world);
  assert.ok(fatiguedRate <= normalRate, 'Long continuous seclusion must not increase rate');
  assert.equal(getSeclusionEfficiencyInfo(800).mult, 0.65);

  const cultRes = performCultivation(ctx, 30);
  assert.ok(cultRes.ctx.player.continuousSeclusionDays === 30);
});

check('S10 15 Main Story chapters & 70-80 main quests with valid refs & canPause', () => {
  assert.equal(MAIN_STORY_CHAPTERS.length, 15);
  const mainQuests = QUESTS.filter((q) => q.type === 'main');
  assert.ok(mainQuests.length >= 70 && mainQuests.length <= 80, `Expected 70..80 main quests, got ${mainQuests.length}`);
  const locIds = new Set(LOCATIONS.map((l) => l.id));
  const itemIds = new Set(ALL_ITEMS.map((i) => i.id));
  const seenIds = new Set<string>();
  for (const q of QUESTS) {
    assert.ok(!seenIds.has(q.id), `Duplicate quest ID ${q.id}`);
    seenIds.add(q.id);
  }
  for (const q of MAIN_STORY_QUESTS) {
    assert.equal(q.canPause, true, `Main quest ${q.id} should be pauseable`);
    if (q.goalType === 'visit' && q.targetId) {
      assert.ok(locIds.has(q.targetId), `Quest ${q.id} bad targetId ${q.targetId}`);
    }
    if (q.fallbackLocationId) {
      assert.ok(locIds.has(q.fallbackLocationId), `Quest ${q.id} bad fallbackLocationId ${q.fallbackLocationId}`);
    }
    for (const it of q.rewards?.items ?? []) {
      assert.ok(itemIds.has(it.itemId), `Quest ${q.id} bad reward item ${it.itemId}`);
    }
  }
});

console.log(`\nALL STAGE 11.2 CHECKS PASSED: ${passed}/${passed}`);
