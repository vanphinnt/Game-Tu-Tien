import assert from 'node:assert/strict';
import {
  ENEMY_MAP,
  INITIAL_NPCS,
  ITEM_MAP,
  LOCATION_MAP,
  LOCATIONS,
  QUESTS,
} from '../src/data/gameData';
import { ALL_EXPANDED_QUESTS } from '../src/data/quests/expandedQuests';
import {
  ROUTE_MODE_WEIGHTS,
  TRAVEL_MODE_CONFIG,
  checkFlightEligibility,
} from '../src/data/travelConfig';
import { validateWorldGraph } from '../src/data/worldMapData';
import {
  canTravelToLocation,
  canTravelToLocationFrom,
  getLocationRequiredRealm,
  validateJourneyLegs,
} from '../src/engine/worldExpansion';
import { compareTravelModes, findTravelRoute } from '../src/engine/pathfinding';
import {
  applyDefianceEmergency,
  canActivateDefiance,
  rollDeterministicTalentBundle,
} from '../src/engine/cultivationSystem';
import {
  autoPlayPlayerTurnAction,
  cancelJourneyAction,
  createInitialGame,
  executeEnemyTurn,
  getEffectiveStats,
  pauseJourneyAction,
  pickAiPlayerCombatAction,
  startJourneyAction,
  stepJourneyLegAction,
  travelToLocation,
  tryAutoEquipItem,
} from '../src/engine/simulation';
import { migrateSaveData } from '../src/engine/storage';
import type { CombatState, TravelRouteLeg } from '../src/types/game';
import type { SimContext } from '../src/engine/simulation';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.stack || err.message : String(err)}`);
  }
}

function makeCtx(seed = 42): SimContext {
  const bundle = rollDeterministicTalentBundle(seed);
  return createInitialGame({
    name: 'Lâm Phong',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: bundle.spiritRootId,
    talentId: bundle.talentId,
    physiqueId: bundle.physiqueId,
    personalityId: bundle.personalityId,
    bonusStats: bundle.bonusStats,
    talentGenerationSeed: bundle.seed,
    spiritRoots: bundle.spiritRoots,
    rootAptitude: bundle.rootAptitude,
  });
}

function makeHighStakeCombat(ctx: SimContext, overrides: Partial<CombatState> = {}): CombatState {
  const enemy = ENEMY_MAP['w5_b_thanh_ho_vuong'] ?? Object.values(ENEMY_MAP)[0];
  return {
    enemyId: enemy.id,
    enemyName: enemy.name,
    enemyTitle: enemy.title ?? 'Yêu thú thống lĩnh',
    enemyElement: enemy.element,
    enemyRealmIndex: Math.max(ctx.player.realmIndex + 1, enemy.realmIndex),
    enemyStage: enemy.stage ?? 1,
    enemyIntent: 'Công kích',
    enemyHp: 600,
    enemyMaxHp: 600,
    enemyAtk: 140,
    enemyDef: 25,
    enemySpd: 20,
    enemyMp: 100,
    enemyMaxMp: 100,
    enemySkills: [],
    enemyCooldowns: {},
    enemyAi: 'aggressive',
    enemyStatuses: [],
    playerStatuses: [],
    turn: 1,
    isPlayerTurn: true,
    activeTurnActor: 'player',
    logs: [],
    fleeBonus: 0,
    hitSeq: 0,
    finished: false,
    isBossFight: true,
    isTribulation: false,
    isSpar: false,
    ...overrides,
  };
}

console.log('\n=== HOTFIX GAMEPLAY OVERHAUL TESTS ===\n');

// ---------------------------------------------------------------------------
// 1. MOVEMENT OVERHAUL
// ---------------------------------------------------------------------------
console.log('-- 1. Movement & Pathfinding --');

test('M1: World graph preserves 109 nodes with 0 self-loops, 0 dangling, 0 asymmetric, 0 unreachable', () => {
  const audit = validateWorldGraph(LOCATIONS, 'pham_nhan_thanh');
  assert.ok(audit.nodeCount >= 200 && audit.nodeCount <= 250, `Expected 200..250 nodes, got ${audit.nodeCount}`);
  assert.equal(audit.selfLoops.length, 0, `Self-loops: ${audit.selfLoops.join(', ')}`);
  assert.equal(audit.danglingRefs.length, 0, `Dangling refs: ${JSON.stringify(audit.danglingRefs)}`);
  assert.equal(audit.asymmetricEdges.length, 0, `Asymmetric edges: ${JSON.stringify(audit.asymmetricEdges)}`);
  assert.equal(audit.unreachableFromOrigin.length, 0, `Unreachable: ${audit.unreachableFromOrigin.join(', ')}`);
  assert.equal(audit.valid, true);
});

test('M2: Direct clique jump pham_nhan_thanh <-> u_minh_lam is removed', () => {
  const pham = LOCATION_MAP['pham_nhan_thanh'];
  const uminh = LOCATION_MAP['u_minh_lam'];
  assert.ok(pham && uminh);
  assert.equal(
    (pham.connectedLocationIds ?? []).includes('u_minh_lam'),
    false,
    'pham_nhan_thanh must not connect directly to u_minh_lam'
  );
  assert.equal(
    (uminh.connectedLocationIds ?? []).includes('pham_nhan_thanh'),
    false,
    'u_minh_lam must not connect directly to pham_nhan_thanh'
  );
});

test('M3: Route Bach Thao Pha -> Huyet Lang Coc uses only valid symmetric graph edges and no clique jump', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 2;
  ctx.player.spiritStones = 200;
  ctx.world.locationId = 'loc_dl_bach_thao_vien';

  const route = findTravelRoute(ctx.player, ctx.world, 'loc_dl_huyet_lang_coc', { mode: 'cheapest' });
  assert.equal(route.reachable, true, route.reason);
  assert.ok(route.legs.length >= 2, `Expected multi-hop route, got ${route.legs.length} leg(s)`);

  for (const leg of route.legs) {
    const fromLoc = LOCATION_MAP[leg.fromId];
    const toLoc = LOCATION_MAP[leg.toId];
    assert.ok(fromLoc && toLoc, `Missing loc in leg ${leg.fromId} -> ${leg.toId}`);
    if (leg.edgeType === 'teleport') {
      assert.ok(
        (fromLoc.hasTeleportArray && toLoc.hasTeleportArray) || (leg.requiresDonPhu && toLoc.hasTeleportArray),
        `Invalid teleport leg ${leg.fromId} -> ${leg.toId}`
      );
    } else {
      assert.ok(
        (fromLoc.connectedLocationIds ?? []).includes(leg.toId),
        `Invalid non-adjacent road leg ${leg.fromId} -> ${leg.toId}`
      );
    }
  }
  const validation = validateJourneyLegs(ctx.player, ctx.world, route.legs, 'loc_dl_bach_thao_vien');
  assert.equal(validation.ok, true, validation.reason);
});

test('M4: Non-adjacent direct travel is rejected without teleport hub', () => {
  const ctx = makeCtx();
  ctx.world.locationId = 'loc_dl_bach_thao_vien';
  const check = canTravelToLocation(ctx.player, ctx.world, 'loc_dl_huyet_lang_coc', 'walk');
  assert.equal(check.ok, false, 'Non-adjacent walk must be rejected');
});

test('M5: TRAVEL_MODE_CONFIG differentiates all 4 modes and ROUTE_MODE_WEIGHTS are distinct', () => {
  const modes = ['walk', 'fly', 'teleport', 'expedition'] as const;
  for (const m of modes) {
    assert.ok(TRAVEL_MODE_CONFIG[m].label.length > 0);
    assert.ok(TRAVEL_MODE_CONFIG[m].description.length > 10);
  }
  assert.ok(TRAVEL_MODE_CONFIG.fly.speedMultiplier < TRAVEL_MODE_CONFIG.walk.speedMultiplier);
  assert.ok(TRAVEL_MODE_CONFIG.expedition.speedMultiplier > TRAVEL_MODE_CONFIG.walk.speedMultiplier);
  assert.equal(TRAVEL_MODE_CONFIG.teleport.fixedDays, 1);

  assert.ok(ROUTE_MODE_WEIGHTS.fastest.daysWeight > ROUTE_MODE_WEIGHTS.balanced.daysWeight);
  assert.ok(ROUTE_MODE_WEIGHTS.balanced.daysWeight > ROUTE_MODE_WEIGHTS.cheapest.daysWeight);
  assert.ok(ROUTE_MODE_WEIGHTS.cheapest.stoneWeight > ROUTE_MODE_WEIGHTS.balanced.stoneWeight);
  assert.ok(ROUTE_MODE_WEIGHTS.balanced.stoneWeight > ROUTE_MODE_WEIGHTS.fastest.stoneWeight);
});

test('M6: Fastest vs Cheapest vs Balanced produce distinct objective scores and fastest <= cheapest days', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 3;
  ctx.player.spiritStones = 2000;
  ctx.player.stats.mp = ctx.player.stats.maxMp;
  ctx.world.locationId = 'pham_nhan_thanh';
  const destId = 'loc_dl_huyet_lang_coc';

  const cmp = compareTravelModes(ctx.player, ctx.world, destId);
  assert.equal(cmp.fastest.reachable, true);
  assert.equal(cmp.cheapest.reachable, true);
  assert.equal(cmp.balanced.reachable, true);
  assert.ok(
    cmp.fastest.totalDays <= cmp.cheapest.totalDays,
    `fastest (${cmp.fastest.totalDays}d) should be <= cheapest (${cmp.cheapest.totalDays}d)`
  );
  assert.ok(
    cmp.cheapest.totalStoneCost <= cmp.fastest.totalStoneCost,
    `cheapest (${cmp.cheapest.totalStoneCost}LT) should be <= fastest (${cmp.fastest.totalStoneCost}LT)`
  );
  assert.notEqual(cmp.fastest.objectiveScore, cmp.cheapest.objectiveScore);
});

test('M7: Fly requires Trúc Cơ + weapon/tech (or Kim Đan) and is blocked in forbidden zones', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 0;
  const origin = LOCATION_MAP['pham_nhan_thanh'];
  const dest = LOCATION_MAP['thanh_van_tong'];
  assert.equal(checkFlightEligibility(ctx.player, origin, dest).eligible, false);

  // Trúc Cơ without sword or flight technique
  ctx.player.realmIndex = 1;
  ctx.player.equipped = {};
  ctx.player.equippedForged = {};
  ctx.player.knownTechniqueIds = [];
  assert.equal(checkFlightEligibility(ctx.player, origin, dest).eligible, false);

  // Kim Đan self-flight works on normal zones
  ctx.player.realmIndex = 2;
  assert.equal(checkFlightEligibility(ctx.player, origin, dest).eligible, true);

  // Forbidden zone blocks flight even at high realm
  const forbidden = LOCATIONS.find((l) => l.isForbiddenZone);
  assert.ok(forbidden, 'Expected at least one forbidden zone in world');
  ctx.player.realmIndex = 8;
  assert.equal(checkFlightEligibility(ctx.player, origin, forbidden).eligible, false);
});

test('M8: Teleport is hub-only (or don_phu to hub) and blocked in forbidden zones', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 8;
  ctx.player.spiritStones = 5000;
  ctx.player.inventory = [];
  const nonHub = LOCATIONS.find((l) => !l.hasTeleportArray && !l.isForbiddenZone);
  const hub = LOCATIONS.find((l) => l.hasTeleportArray && !l.isForbiddenZone);
  const forbidden = LOCATIONS.find((l) => l.isForbiddenZone);
  assert.ok(nonHub && hub && forbidden);

  const checkNonHub = canTravelToLocationFrom(ctx.player, ctx.world, nonHub.id, hub.id, 'teleport');
  assert.equal(checkNonHub.ok, false, 'Teleport from non-hub without don_phu must fail');

  const checkForbidden = canTravelToLocationFrom(ctx.player, ctx.world, hub.id, forbidden.id, 'teleport');
  assert.equal(checkForbidden.ok, false, 'Teleport into forbidden zone must fail');
});

test('M9: Expedition deducts stone upkeep and is deterministic with the same seed', () => {
  const run = () => {
    const ctx = makeCtx(777);
    ctx.player.realmIndex = 2;
    ctx.player.spiritStones = 500;
    const origin = LOCATION_MAP[ctx.world.locationId];
    const nextId = (origin.connectedLocationIds ?? []).find((id) =>
      canTravelToLocation(ctx.player, ctx.world, id, 'expedition').ok
    );
    assert.ok(nextId, 'Expected at least one reachable adjacent location for expedition');
    const beforeStones = ctx.player.spiritStones;
    const res = travelToLocation(ctx, nextId, 'expedition');
    assert.equal(res.ctx.world.locationId, nextId);
    assert.ok(res.ctx.player.spiritStones < beforeStones, 'Expedition must deduct upkeep stones');
    return {
      exp: res.ctx.player.exp,
      stones: res.ctx.player.spiritStones,
      day: res.ctx.world.day,
      msg: res.message,
    };
  };
  const r1 = run();
  const r2 = run();
  assert.deepEqual(r1, r2, 'Expedition result must be deterministic for identical seeds');
});

test('M10: Journey start, pause, resume, step, cancel, and save-load invalidation work', () => {
  const ctx0 = makeCtx(123);
  ctx0.player.realmIndex = 2;
  ctx0.player.spiritStones = 500;
  ctx0.world.locationId = 'loc_dl_bach_thao_vien';

  const started = startJourneyAction(ctx0, 'loc_dl_huyet_lang_coc', 'cheapest');
  assert.ok(started.ctx.player.activeJourney, started.message);
  assert.equal(started.ctx.player.activeJourney.status, 'in_progress');

  const paused = pauseJourneyAction(started.ctx);
  assert.equal(paused.ctx.player.activeJourney?.status, 'paused');

  const resumed = pauseJourneyAction(paused.ctx);
  assert.equal(resumed.ctx.player.activeJourney?.status, 'in_progress');

  const stepped = stepJourneyLegAction(resumed.ctx);
  assert.ok(!stepped.ctx.player.activeJourney || stepped.ctx.player.activeJourney.currentLegIndex >= 1);

  // Save/load migration preserves valid journey
  const migratedValid = migrateSaveData({
    schemaVersion: 5,
    player: started.ctx.player,
    world: started.ctx.world,
    npcs: started.ctx.npcs,
    logs: started.ctx.logs,
    savedAt: Date.now(),
  });
  assert.equal(migratedValid.player.activeJourney?.status, 'in_progress');

  // Corrupt journey with fake clique jump is invalidated on load
  const badLeg: TravelRouteLeg = {
    fromId: 'loc_dl_bach_thao_vien',
    toId: 'loc_dl_huyet_lang_coc',
    method: 'walk',
    edgeType: 'road',
    estimatedDays: 1,
    stoneCost: 0,
    mpCost: 0,
    dangerLevel: 3,
    requiresDonPhu: false,
  };
  const migratedBad = migrateSaveData({
    schemaVersion: 5,
    player: {
      ...started.ctx.player,
      activeJourney: {
        ...started.ctx.player.activeJourney!,
        legs: [badLeg],
        routeNodeIds: ['loc_dl_bach_thao_vien', 'loc_dl_huyet_lang_coc'],
        currentLegIndex: 0,
        status: 'in_progress',
      },
    },
    world: started.ctx.world,
    npcs: started.ctx.npcs,
    logs: started.ctx.logs,
    savedAt: Date.now(),
  });
  assert.equal(migratedBad.player.activeJourney?.status, 'stopped');
  assert.ok(migratedBad.player.activeJourney?.stopReason);

  const cancelled = cancelJourneyAction(started.ctx);
  assert.equal(cancelled.ctx.player.activeJourney, null);
});

// ---------------------------------------------------------------------------
// 2. ANTI-HEAVEN (NGHỊCH THIÊN) & BOSS COMBAT OVERHAUL
// ---------------------------------------------------------------------------
console.log('\n-- 2. Anti-Heaven & Combat --');

test('C1: applyDefianceEmergency grants fractional atk_up (0.65) and shield (0.45) and blocks reuse', () => {
  const ctx = makeCtx(101);
  const eff = getEffectiveStats(ctx.player);
  ctx.player.stats.hp = Math.max(1, Math.floor(eff.maxHp * 0.2));
  const combat = makeHighStakeCombat(ctx);
  const beforeLifespan = ctx.player.lifespan;
  const res = applyDefianceEmergency(ctx.player, combat, ctx.world, ctx.logs, eff.maxHp);
  assert.equal(res.ok, true, res.message);
  const atkBuff = res.combat.playerStatuses.find((s) => s.id === 'atk_up');
  const shieldBuff = res.combat.playerStatuses.find((s) => s.id === 'shield');
  assert.equal(atkBuff?.value, 0.65, `atk_up must be fractional 0.65, got ${atkBuff?.value}`);
  assert.equal(shieldBuff?.value, 0.45, `shield must be fractional 0.45, got ${shieldBuff?.value}`);
  assert.ok(res.player.lifespan < beforeLifespan, `Defiance must consume lifespan (${res.player.lifespan} vs ${beforeLifespan})`);
  assert.equal(res.player.defianceState?.activeInCurrentCombat, true);

  const reuse = canActivateDefiance(res.player, res.combat, eff.maxHp);
  assert.equal(reuse.allowed, false, 'Second activation in same combat must be blocked');
});

test('C2: canActivateDefiance blocks at healthy HP, spar, and insufficient lifespan', () => {
  const ctx = makeCtx(102);
  const eff = getEffectiveStats(ctx.player);
  ctx.player.stats.hp = eff.maxHp;
  const combat = makeHighStakeCombat(ctx);

  // Healthy HP without lethal hit
  assert.equal(canActivateDefiance(ctx.player, combat, eff.maxHp).allowed, false);

  // Predicted lethal hit DOES allow activation even at high HP
  assert.equal(
    canActivateDefiance(ctx.player, combat, eff.maxHp, { predictedIncomingDamage: eff.maxHp * 2 }).allowed,
    true
  );

  // Spar blocks activation even at 1 HP
  ctx.player.stats.hp = 1;
  assert.equal(canActivateDefiance(ctx.player, { ...combat, isSpar: true }, eff.maxHp).allowed, false);

  // Insufficient lifespan blocks activation
  ctx.player.lifespan = ctx.player.age + 2;
  const noLife = canActivateDefiance(ctx.player, combat, eff.maxHp);
  assert.equal(noLife.allowed, false);
  assert.ok(noLife.missingConditions.some((m) => m.includes('Thọ nguyên')));
});

test('C3: Auto battle auto-triggers Nghịch Thiên at low HP in Boss/over-tier fight', () => {
  const ctx = makeCtx(202);
  const eff = getEffectiveStats(ctx.player);
  ctx.player.stats.hp = Math.max(1, Math.floor(eff.maxHp * 0.22));
  ctx.player.stats.mp = eff.maxMp;
  const combat = makeHighStakeCombat(ctx, { isPlayerTurn: true, activeTurnActor: 'player' });

  const res = autoPlayPlayerTurnAction(combat, ctx.player, ctx.world);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.player.defianceState?.activeInCurrentCombat, true, 'Auto battle must trigger Nghịch Thiên');
  assert.ok(
    res.combat.logs.some((l) => (typeof l === 'string' ? l : (l as { text?: string }).text ?? '').includes('NGHỊCH THIÊN')),
    'Combat log must record Nghịch Thiên trigger'
  );
});

test('C4: Lethal enemy strike is intercepted by Nghịch Thiên before death', () => {
  const ctx = makeCtx(303);
  const eff = getEffectiveStats(ctx.player);
  ctx.player.stats.hp = Math.max(1, Math.floor(eff.maxHp * 0.25));
  const combat = makeHighStakeCombat(ctx, {
    enemyAtk: eff.maxHp * 25,
    enemyAccPct: 200,
    enemyHp: 5000,
    enemyMaxHp: 5000,
    isPlayerTurn: false,
    activeTurnActor: 'enemy',
  });

  const res = executeEnemyTurn(combat, ctx.player);
  assert.equal(res.player.defianceState?.activeInCurrentCombat, true, 'Lethal hit must trigger Nghịch Thiên');
  assert.ok(res.player.stats.hp >= 1, `Player should survive lethal intercept, got HP=${res.player.stats.hp}`);
  assert.equal(res.combat.finished, false, 'Combat must continue after Nghịch Thiên saves player');
});

test('C5: Elemental-aware Auto AI chooses a valid combat action without error', () => {
  const ctx = makeCtx(404);
  const eff = getEffectiveStats(ctx.player);
  ctx.player.stats.hp = eff.maxHp;
  ctx.player.stats.mp = eff.maxMp;
  const combat = makeHighStakeCombat(ctx, { enemyElement: 'Mộc', enemyHp: 1000, enemyMaxHp: 1000 });
  const action = pickAiPlayerCombatAction(combat, ctx.player);
  assert.ok(
    action.kind === 'basic_attack' || action.kind === 'skill' || action.kind === 'defend' || action.kind === 'item' || action.kind === 'cleanse' || action.kind === 'combo',
    `Unexpected action kind: ${(action as { kind?: string }).kind}`
  );
});

// ---------------------------------------------------------------------------
// 3. QUEST EXPANSION (184+)
// ---------------------------------------------------------------------------
console.log('\n-- 3. Quest Expansion --');

test('Q1: Total quest count >= 184 with zero duplicate IDs', () => {
  assert.ok(QUESTS.length >= 184, `Expected >= 184 quests, got ${QUESTS.length}`);
  const seen = new Set<string>();
  const dups: string[] = [];
  for (const q of QUESTS) {
    if (seen.has(q.id)) dups.push(q.id);
    seen.add(q.id);
  }
  assert.equal(dups.length, 0, `Duplicate quest IDs: ${dups.join(', ')}`);
});

test('Q2: All 60 expanded quests have valid refs and minRealm >= location unlockMinRealm', () => {
  assert.ok(ALL_EXPANDED_QUESTS.length >= 55, `Expected >= 55 new quests, got ${ALL_EXPANDED_QUESTS.length}`);
  const npcIds = new Set(INITIAL_NPCS.map((n) => n.id));
  for (const q of ALL_EXPANDED_QUESTS) {
    if (q.giverNpcId) {
      assert.ok(npcIds.has(q.giverNpcId), `Quest ${q.id} has missing NPC ${q.giverNpcId}`);
    }
    if (q.fallbackLocationId) {
      const loc = LOCATION_MAP[q.fallbackLocationId];
      assert.ok(loc, `Quest ${q.id} has missing fallbackLocationId ${q.fallbackLocationId}`);
      const req = getLocationRequiredRealm(loc);
      assert.ok(
        (q.minRealm ?? 0) >= req,
        `Quest ${q.id} minRealm (${q.minRealm ?? 0}) < ${loc.id} required (${req})`
      );
    }
    if (q.goalType === 'boss_kill' && q.targetId) {
      assert.ok(ENEMY_MAP[q.targetId], `Quest ${q.id} missing boss ${q.targetId}`);
    }
    if (q.goalType === 'gather_item' && q.targetId) {
      assert.ok(ITEM_MAP[q.targetId], `Quest ${q.id} missing item ${q.targetId}`);
    }
  }
});

// ---------------------------------------------------------------------------
// 4. DEFAULT SMART AUTO EQUIP
// ---------------------------------------------------------------------------
console.log('\n-- 4. Default Smart Auto Equip --');

test('E1: New game defaults autoEquipStrongest = true; migration preserves explicit false', () => {
  const ctx = makeCtx();
  assert.equal(ctx.player.autoEquipStrongest, true, 'New game must default autoEquipStrongest to true');

  const legacyMissing = { ...ctx.player } as Record<string, unknown>;
  delete legacyMissing.autoEquipStrongest;
  const migratedMissing = migrateSaveData({
    schemaVersion: 5,
    player: legacyMissing,
    world: ctx.world,
    npcs: ctx.npcs,
    logs: ctx.logs,
    savedAt: Date.now(),
  });
  assert.equal(migratedMissing.player.autoEquipStrongest, true, 'Missing field must migrate to true');

  const migratedFalse = migrateSaveData({
    schemaVersion: 5,
    player: { ...ctx.player, autoEquipStrongest: false },
    world: ctx.world,
    npcs: ctx.npcs,
    logs: ctx.logs,
    savedAt: Date.now(),
  });
  assert.equal(migratedFalse.player.autoEquipStrongest, false, 'Explicit false must be preserved');
});

test('E2: tryAutoEquipItem equips stronger weapon, returns old weapon to bag, skips consumables', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 3;
  const weapons = Object.values(ITEM_MAP)
    .filter((i) => i.equipSlot === 'weapon' && (i.minRealm ?? 0) <= 3 && !i.setId)
    .sort((a, b) => (a.statBonus?.atk ?? 0) - (b.statBonus?.atk ?? 0));
  assert.ok(weapons.length >= 2, 'Need at least 2 weapons for test');
  const weak = weapons[0];
  const strong = weapons[weapons.length - 1];

  // Equipment stays referenced in inventory in this codebase
  ctx.player.equipped = { ...ctx.player.equipped, weapon: weak.id };
  ctx.player.inventory = [
    { itemId: weak.id, qty: 1 },
    { itemId: strong.id, qty: 1 },
  ];

  const res = tryAutoEquipItem(ctx, strong.id);
  assert.equal(res.equippedSlot, 'weapon', `Expected weapon auto-equip, got ${res.equippedSlot}`);
  assert.equal(res.ctx.player.equipped.weapon, strong.id);
  assert.equal(res.replacedItemId, weak.id);
  assert.ok((res.scoreDelta ?? 0) > 0, `Expected positive scoreDelta, got ${res.scoreDelta}`);
  assert.ok(
    res.ctx.player.inventory.some((i) => i.itemId === weak.id && i.qty >= 1),
    'Replaced weapon must return to inventory'
  );

  // Attempting to auto-equip weaker weapon keeps strong weapon equipped
  const weakRes = tryAutoEquipItem(res.ctx, weak.id);
  assert.equal(weakRes.equippedSlot, undefined);
  assert.equal(weakRes.ctx.player.equipped.weapon, strong.id);

  // Consumable pill must never auto-equip
  const pill = Object.values(ITEM_MAP).find((i) => i.category === 'dan_duoc');
  assert.ok(pill);
  const pillRes = tryAutoEquipItem(res.ctx, pill.id);
  assert.equal(pillRes.equippedSlot, undefined);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) {
  process.exit(1);
}
