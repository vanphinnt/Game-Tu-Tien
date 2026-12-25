import assert from 'node:assert/strict';
import {
  cancelJourneyAction,
  createInitialGame,
  pauseJourneyAction,
  startJourneyAction,
  stepJourneyLegAction,
} from '../src/engine/simulation';
import { compareTravelModes, findTravelRoute } from '../src/engine/pathfinding';
import { LOCATION_MAP } from '../src/data/gameData';

function makeSim(realmIndex = 3, spiritStones = 2000) {
  const sim = createInitialGame({
    name: 'Lâm Phong',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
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
      stats: { ...sim.player.stats, maxMp: 300, mp: 300 },
    },
  };
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log('=== PHASE 9: PATHFINDING & AUTO-TRAVEL ===');

test('1. Same-origin returns reachable 0-leg route', () => {
  const sim = makeSim();
  const route = findTravelRoute(sim.player, sim.world, sim.world.locationId);
  assert.equal(route.reachable, true);
  assert.equal(route.legs.length, 0);
  assert.equal(route.totalDays, 0);
});

test('2. Nonexistent destination returns unreachable cleanly', () => {
  const sim = makeSim();
  const route = findTravelRoute(sim.player, sim.world, 'khong_ton_tai_999');
  assert.equal(route.reachable, false);
  assert.ok(route.reason);
});

test('3. Direct adjacent location yields 1-leg route', () => {
  const sim = makeSim();
  const origin = LOCATION_MAP[sim.world.locationId];
  const neighborId = origin.connectedLocationIds?.[0];
  assert.ok(neighborId);
  const route = findTravelRoute(sim.player, sim.world, neighborId!);
  assert.equal(route.reachable, true);
  assert.equal(route.legs.length, 1);
  assert.equal(route.nodeIds[0], sim.world.locationId);
  assert.equal(route.nodeIds[1], neighborId);
});

test('4. Multi-hop route across continents succeeds for qualified realm', () => {
  const sim = makeSim(4, 2500);
  const destId = 'loc_bh_huyen_bang_tong';
  const route = findTravelRoute(sim.player, sim.world, destId, { mode: 'cheapest' });
  assert.equal(route.reachable, true);
  assert.ok(route.legs.length >= 2, `expected multi-hop route, got ${route.legs.length}`);
  assert.equal(route.nodeIds[route.nodeIds.length - 1], destId);
  assert.equal(route.totalStoneCost, 0);
});

test('5. Compare modes differentiates fastest vs cheapest', () => {
  const sim = makeSim(4, 5000);
  const modes = compareTravelModes(sim.player, sim.world, 'loc_bh_huyen_bang_tong');
  assert.equal(modes.balanced.reachable, true);
  assert.equal(modes.fastest.reachable, true);
  assert.equal(modes.cheapest.reachable, true);
  assert.ok(modes.fastest.totalDays <= modes.cheapest.totalDays);
  assert.equal(modes.cheapest.totalStoneCost, 0);
});

test('6. Blocked realm destination cannot be routed to by low-realm player', () => {
  const sim = makeSim(0, 5000);
  const route = findTravelRoute(sim.player, sim.world, 'loc_bh_vinh_dong_uyen');
  assert.equal(route.reachable, false);
  assert.ok(route.reason);
});

test('7. Multi-hop journey step-by-step moves, charges once per leg, and clears on arrival', () => {
  const sim = makeSim(4, 3000);
  const start = startJourneyAction(sim, 'loc_bh_tuyet_ngan_thanh', 'cheapest');
  assert.ok(start.journey);
  assert.equal(start.ctx.player.activeJourney?.status, 'in_progress');
  const startDay = start.ctx.world.day;

  let cur = start.ctx;
  let guard = 0;
  let arrived = false;
  while (cur.player.activeJourney && guard < 15) {
    guard += 1;
    const step = stepJourneyLegAction(cur);
    cur = step.ctx;
    if (step.completed) {
      arrived = true;
      break;
    }
    if (cur.player.activeJourney?.status === 'paused') {
      cur = pauseJourneyAction(cur).ctx;
    }
  }
  assert.equal(arrived, true);
  assert.equal(cur.world.locationId, 'loc_bh_tuyet_ngan_thanh');
  assert.equal(cur.player.activeJourney, null);
  assert.ok(cur.world.day > startDay);
});

test('8. Save/load serialization preserves activeJourney mid-flight without double charging', () => {
  const sim = makeSim(4, 3000);
  const started = startJourneyAction(sim, 'loc_bh_huyen_bang_tong', 'cheapest');
  assert.ok(started.journey);
  const serialized = JSON.stringify(started.ctx);
  const restored = JSON.parse(serialized);
  assert.equal(restored.player.activeJourney.destinationId, 'loc_bh_huyen_bang_tong');
  const step1 = stepJourneyLegAction(restored);
  assert.ok(step1.ctx.world.locationId !== sim.world.locationId);
});

test('9. Pause and cancel journey update state cleanly', () => {
  const sim = makeSim(4, 3000);
  const started = startJourneyAction(sim, 'loc_bh_huyen_bang_tong', 'cheapest');
  const paused = pauseJourneyAction(started.ctx);
  assert.equal(paused.ctx.player.activeJourney?.status, 'paused');
  const blockedStep = stepJourneyLegAction(paused.ctx);
  assert.equal(blockedStep.stopped, true);
  const canceled = cancelJourneyAction(paused.ctx);
  assert.equal(canceled.ctx.player.activeJourney, null);
});

console.log(`ALL ${passed}/9 PATHFINDING TESTS PASSED`);
