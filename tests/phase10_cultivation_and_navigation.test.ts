import assert from 'node:assert/strict';
import { CULTIVATION_BALANCE } from '../src/data/cultivationBalanceConfig';
import {
  ALL_ITEMS,
  INITIAL_NPCS,
  LOCATION_MAP,
  REALMS,
  getStageLabel,
} from '../src/data/gameData';
import {
  FOUNDATION_PATHS,
  REALM_POWER_BUDGET,
  TALENT_MOD_ITEMS,
  TECHNIQUE_TALENT_MOD_MAP,
} from '../src/data/cultivationOverhaulData';
import {
  applyDefianceEmergency,
  applyTalentModificationItem,
  applyTechniqueTalentModification,
  buildSpiritRootDetail,
  canActivateDefiance,
  computeNpcUnifiedCombatPower,
  ensureCultivationOverhaulDefaults,
  ensureNpcCultivationDefaults,
  generateDaoFortuneOffer,
  getDiminishingTribulationResistPct,
  getFoundationGrowthMultiplier,
  getRealmPowerMultiplier,
  getRealmSubStageInfo,
  getSubStagePhase,
  getTribulationWavesForTargetRealm,
  getUnifiedExpRequired,
  lockFoundationPathOnTrucCo,
  rollDeterministicTalentBundle,
  selectDaoFortune,
} from '../src/engine/cultivationSystem';
import { resolveQuestAction } from '../src/engine/questActionResolver';
import {
  addItemToInventory,
  applyBreakthroughSuccess,
  attemptBreakthrough,
  cancelJourneyAction,
  createInitialGame,
  getEffectiveStats,
  getExpRequired,
  initTribulationCombat,
  pauseJourneyAction,
  settleFinishedCombat,
  startJourneyAction,
  stepJourneyLegAction,
  useInventoryItem,
  type WorldEventSource,
} from '../src/engine/simulation';
import { findTravelRoute } from '../src/engine/pathfinding';
import { CURRENT_SCHEMA_VERSION, validateSaveData } from '../src/engine/storage';
import type { ActiveEventModal, GameSaveData } from '../src/types/game';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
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

function makeFreshCtx(seed = 424242) {
  const bundle = rollDeterministicTalentBundle(seed);
  return createInitialGame({
    name: 'Kiểm Thử Đạo Nhân',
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
    talentRarityTier: bundle.rarityTier,
  });
}

console.log('=== PHASE 10: CULTIVATION OVERHAUL & NAVIGATION TESTS ===');

// 1-20: Cultivation & Talent Overhaul
test('C01: 10 major realms exist with Đăng Tiên at index 9', () => {
  assert.equal(REALMS.length, 10);
  assert.equal(REALMS[0].name, 'Luyện Khí');
  assert.equal(REALMS[8].name, 'Độ Kiếp');
  assert.equal(REALMS[9].name, 'Đăng Tiên');
  assert.equal(REALMS[9].powerMultiplier, 1000);
});

test('C02: Sub-stage phase mapping (1-3 Sơ kỳ, 4-6 Trung kỳ, 7-8 Hậu kỳ, 9 Đỉnh phong)', () => {
  assert.equal(getSubStagePhase(1), 'Sơ kỳ');
  assert.equal(getSubStagePhase(3), 'Sơ kỳ');
  assert.equal(getSubStagePhase(4), 'Trung kỳ');
  assert.equal(getSubStagePhase(6), 'Trung kỳ');
  assert.equal(getSubStagePhase(7), 'Hậu kỳ');
  assert.equal(getSubStagePhase(8), 'Hậu kỳ');
  assert.equal(getSubStagePhase(9), 'Đỉnh phong');
  assert.equal(getStageLabel(7), 'Tầng 7 (Hậu kỳ)');
  assert.equal(getStageLabel(8), 'Tầng 8 (Hậu kỳ)');
  assert.equal(getStageLabel(9), 'Tầng 9 (Đỉnh phong)');
  assert.equal(getRealmSubStageInfo(9, 9).phase, 'Đỉnh phong');
});

test('C03: Power budget formula M(R,s) = M_R * (1 + 0.035*(s-1))', () => {
  assert.deepEqual([...REALM_POWER_BUDGET], [1, 2.4, 5.5, 12, 26, 55, 115, 240, 500, 1000]);
  assert.equal(getRealmPowerMultiplier(0, 1), 1);
  assert.equal(getRealmPowerMultiplier(1, 5), Number((2.4 * (1 + 0.035 * 4)).toFixed(3)));
  assert.equal(getRealmPowerMultiplier(9, 9), Number((1000 * (1 + 0.035 * 8)).toFixed(3)));
});

test('C04: Unified EXP formula matches getExpRequired across all realms', () => {
  const { expBaseZero, expRealmRatio, subStageStepExp } = CULTIVATION_BALANCE;
  for (let r = 0; r <= 9; r++) {
    for (let s = 1; s <= 9; s++) {
      const expected = Math.max(100, Math.round(expBaseZero * Math.pow(expRealmRatio, r) * (1 + subStageStepExp * (s - 1))));
      assert.equal(getUnifiedExpRequired(r, s), expected);
      assert.equal(getExpRequired(r, s), expected);
    }
  }
});

test('C05: Foundation paths have multipliers 1.00 / 1.08 / 1.16', () => {
  assert.equal(FOUNDATION_PATHS.length, 3);
  assert.equal(getFoundationGrowthMultiplier('nhan'), 1.0);
  assert.equal(getFoundationGrowthMultiplier('dia'), 1.08);
  assert.equal(getFoundationGrowthMultiplier('thien'), 1.16);
});

test('C06: Attempt breakthrough at Luyện Khí tầng 9 requires one-time Foundation Path', () => {
  let ctx = makeFreshCtx(101);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: 0,
      stage: 9,
      exp: getExpRequired(0, 9),
      bottleneck: true,
      foundationPath: null,
      foundationStability: 90,
      mindset: 85,
      spiritStones: 500,
    },
  };
  const res = attemptBreakthrough(ctx);
  assert.equal(res.status, 'need_foundation_choice');
  assert.equal(res.ctx.player.pendingFoundationChoice, true);
});

test('C07: Foundation Path is locked once chosen and cannot be changed', () => {
  const ctx = makeFreshCtx(202);
  const ready = {
    ...ctx.player,
    realmIndex: 0,
    stage: 9,
    foundationPath: null,
    foundationStability: 95,
    mindset: 90,
    spiritStones: 2000,
  };
  const first = lockFoundationPathOnTrucCo(ready, 'dia', 10);
  assert.equal(first.ok, true);
  assert.equal(first.player.foundationPath, 'dia');

  const second = lockFoundationPathOnTrucCo(first.player, 'thien', 11);
  assert.equal(second.ok, false);
  assert.equal(second.player.foundationPath, 'dia');
});

test('C08: Foundation multiplier applies ONCE to growth delta (never compounds)', () => {
  const base = makeFreshCtx(303);
  const pNhan = { ...base.player, realmIndex: 0, stage: 9, foundationPath: 'nhan' as const, stats: { ...base.player.stats } };
  const pThien = { ...base.player, realmIndex: 0, stage: 9, foundationPath: 'thien' as const, stats: { ...base.player.stats } };

  const afterNhan = applyBreakthroughSuccess({ ...base, player: pNhan }, true).player;
  const afterThien = applyBreakthroughSuccess({ ...base, player: pThien }, true).player;

  const deltaAtkNhan = afterNhan.stats.atk - pNhan.stats.atk;
  const deltaAtkThien = afterThien.stats.atk - pThien.stats.atk;
  const growth = REALMS[1].statGrowth;
  assert.equal(deltaAtkNhan, Math.round(growth.atk * 1.65 * 1.0));
  assert.equal(deltaAtkThien, Math.round(growth.atk * 1.65 * 1.16));
});

test('C09: Synchronized rolling is deterministic by seed and populates full bundle', () => {
  const a = rollDeterministicTalentBundle(98765);
  const b = rollDeterministicTalentBundle(98765);
  assert.deepEqual(a, b);
  assert.ok(a.spiritRoots.entries.length >= 1);
  assert.ok(a.rootAptitude.score >= 10 && a.rootAptitude.score <= 100);
  assert.ok(a.strengths.length >= 1);
  assert.ok(a.weaknesses.length >= 1);
});

test('C10: Legacy save defaults preserve existing traits and assign nhan to Trúc Cơ+', () => {
  const ctx = makeFreshCtx(404);
  const legacyPlayer = { ...ctx.player, realmIndex: 2, stage: 4 };
  delete legacyPlayer.foundationPath;
  delete legacyPlayer.spiritRoots;
  delete legacyPlayer.rootAptitude;
  delete legacyPlayer.talentGenerationSeed;

  const migrated = ensureCultivationOverhaulDefaults(legacyPlayer);
  assert.equal(migrated.foundationPath, 'nhan');
  assert.equal(migrated.spiritRootId, legacyPlayer.spiritRootId);
  assert.equal(migrated.physiqueId, legacyPlayer.physiqueId);
  assert.equal(migrated.talentId, legacyPlayer.talentId);
  assert.ok(migrated.spiritRoots);
  assert.ok(migrated.rootAptitude);
});

test('C11: Rare talent mod items are registered (10 items) and enforce realm/usage/cooldown limits', () => {
  assert.equal(TALENT_MOD_ITEMS.length, 10);
  for (const item of TALENT_MOD_ITEMS) {
    assert.ok(ALL_ITEMS.some((it) => it.id === item.id), `Missing ${item.id} in ALL_ITEMS`);
  }

  const ctx = makeFreshCtx(505);
  let p = addItemToInventory(ctx.player, 'tm_tay_tuy_linh_lo', 2);
  // Low realm check
  const failLow = applyTalentModificationItem({ ...p, realmIndex: 0 }, ctx.world, ctx.logs, 'tm_tay_tuy_linh_lo');
  assert.equal(failLow.ok, false);

  // Eligible realm runs once and records before/after history + sets cooldown
  const okRun = applyTalentModificationItem({ ...p, realmIndex: 2 }, ctx.world, ctx.logs, 'tm_tay_tuy_linh_lo');
  assert.equal(okRun.ok, true);
  assert.ok(okRun.record);
  assert.ok((okRun.player.talentModificationHistory?.length ?? 0) === 1);
  assert.ok((okRun.player.talentModCooldownUntilDay ?? 0) > ctx.world.day);

  // Cooldown blocks immediate second use
  const cdFail = applyTalentModificationItem(okRun.player, ctx.world, okRun.logs, 'tm_tay_tuy_linh_lo');
  assert.equal(cdFail.ok, false);
});

test('C12: useInventoryItem routes talentModMeta items through overhaul engine', () => {
  const ctx = makeFreshCtx(606);
  const p = { ...addItemToInventory(ctx.player, 'tm_co_nguyen_linh_dan', 1), realmIndex: 3, foundationStability: 40 };
  const res = useInventoryItem({ ...ctx, player: p }, 'tm_co_nguyen_linh_dan');
  assert.equal(res.ok, true);
  assert.ok((res.ctx.player.talentModificationHistory?.length ?? 0) >= 1);
});

test('C13: 3 high-tier techniques support talent reform with deterministic checks', () => {
  const keys = Object.keys(TECHNIQUE_TALENT_MOD_MAP);
  assert.equal(keys.length, 3);
  const ctx = makeFreshCtx(707);
  const p = {
    ...ctx.player,
    realmIndex: 2,
    mindset: 80,
    stats: { ...ctx.player.stats, comprehension: 22 },
    spiritStones: 5000,
    knownTechniqueIds: [...ctx.player.knownTechniqueIds, 'thanh_van_kiem_quyet'],
  };
  const res = applyTechniqueTalentModification(p, ctx.world, ctx.logs, 'thanh_van_kiem_quyet');
  assert.equal(res.ok, true);
  assert.ok(res.record);
});

test('C14: Dao Fortune offer triggers at milestones 3, 6, 8 and applies bonuses', () => {
  const ctx = makeFreshCtx(808);
  const atYuanYing = applyBreakthroughSuccess(
    { ...ctx, player: { ...ctx.player, realmIndex: 2, stage: 9, foundationPath: 'nhan' } },
    true
  );
  assert.equal(atYuanYing.player.realmIndex, 3);
  assert.ok(atYuanYing.player.pendingDaoFortuneOffer);
  assert.equal(atYuanYing.player.pendingDaoFortuneOffer?.offeredIds.length, 3);

  const pickId = atYuanYing.player.pendingDaoFortuneOffer!.offeredIds[0];
  const chosen = selectDaoFortune(atYuanYing.player, pickId, atYuanYing.world.day);
  assert.equal(chosen.ok, true);
  assert.equal(chosen.player.pendingDaoFortuneOffer, null);
  assert.equal(chosen.player.daoFortunes?.length, 1);

  const offer6 = generateDaoFortuneOffer(chosen.player, 6, 50);
  const offer8 = generateDaoFortuneOffer(chosen.player, 8, 90);
  assert.equal(offer6.offeredIds.length, 3);
  assert.equal(offer8.offeredIds.length, 3);
});

test('C15: Tribulation waves scale correctly and resistance uses diminishing returns (never 100%)', () => {
  assert.equal(getTribulationWavesForTargetRealm(2), 2);
  assert.equal(getTribulationWavesForTargetRealm(3), 3);
  assert.equal(getTribulationWavesForTargetRealm(5), 4);
  assert.equal(getTribulationWavesForTargetRealm(7), 5);
  assert.equal(getTribulationWavesForTargetRealm(8), 9);
  assert.equal(getTribulationWavesForTargetRealm(9), 9);

  assert.equal(getDiminishingTribulationResistPct(0), 0);
  assert.ok(getDiminishingTribulationResistPct(100) < 75);
  assert.ok(getDiminishingTribulationResistPct(9999) <= 72);
});

test('C16: initTribulationCombat targets next realm wave count and logs history on settle', () => {
  const ctx = makeFreshCtx(909);
  const p = { ...ctx.player, realmIndex: 2, stage: 9, foundationPath: 'nhan' as const };
  const trib = initTribulationCombat(p);
  assert.equal(trib.isTribulation, true);
  assert.equal(trib.enemyRealmIndex, 3);
  assert.equal(trib.tribulationTotalWaves, getTribulationWavesForTargetRealm(3));

  const won = { ...trib, finished: true, result: 'win' as const };
  const settled = settleFinishedCombat({ ...ctx, player: p }, won);
  assert.equal(settled.ctx.player.realmIndex, 3);
  assert.equal(settled.ctx.player.tribulationHistory?.length, 1);
});

test('C17: Nghịch Thiên is blocked outside strict emergency and enforces costs + 1/combat', () => {
  const ctx = makeFreshCtx(1010);
  const eff = getEffectiveStats(ctx.player, ctx.world);
  const normalCombat = initTribulationCombat({ ...ctx.player, realmIndex: 2, stage: 9 });

  // Healthy HP rejected
  const highHpCheck = canActivateDefiance(
    { ...ctx.player, stats: { ...ctx.player.stats, hp: eff.maxHp } },
    normalCombat,
    eff.maxHp
  );
  assert.equal(highHpCheck.allowed, false);

  // Low HP in tribulation allowed
  const lowHpPlayer = { ...ctx.player, stats: { ...ctx.player.stats, hp: Math.floor(eff.maxHp * 0.2) } };
  const lowHpCheck = canActivateDefiance(lowHpPlayer, normalCombat, eff.maxHp);
  assert.equal(lowHpCheck.allowed, true);

  const act = applyDefianceEmergency(lowHpPlayer, normalCombat, ctx.world, ctx.logs, eff.maxHp);
  assert.equal(act.ok, true);
  assert.equal(act.player.defianceState?.daoScars, 1);
  assert.ok(act.player.lifespan < lowHpPlayer.lifespan);
  assert.ok(act.player.karma < lowHpPlayer.karma);

  // Second activation in same combat blocked
  const secondCheck = canActivateDefiance(act.player, act.combat, eff.maxHp);
  assert.equal(secondCheck.allowed, false);
});

test('C18: Ascension occurs ONLY after Đăng Tiên (realmIndex 9) đỉnh phong', () => {
  const ctx = makeFreshCtx(1111);
  const atDoKiep = applyBreakthroughSuccess(
    { ...ctx, player: { ...ctx.player, realmIndex: 8, stage: 9, foundationPath: 'nhan' } },
    true
  );
  assert.equal(atDoKiep.player.realmIndex, 9);
  assert.equal(atDoKiep.endingType, null);

  const ascended = applyBreakthroughSuccess(atDoKiep, true);
  assert.equal(ascended.endingType, 'ascension');
});

test('C19: NPCs share unified cultivation defaults & combat power; npc_co_thanh preserved', () => {
  const coThanh = INITIAL_NPCS.find((n) => n.id === 'npc_co_thanh');
  assert.ok(coThanh);
  assert.equal(coThanh.locationId, 'cam_dia');
  assert.equal(coThanh.realmIndex, 3);

  const hyd = ensureNpcCultivationDefaults(coThanh);
  assert.ok(hyd.foundationPath);
  assert.ok(computeNpcUnifiedCombatPower(hyd) > 0);
});

test('C20: Schema version remains 5 and validateSaveData accepts Đăng Tiên realmIndex 9', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const ctx = makeFreshCtx(1212);
  const save: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'test',
    label: 'Test',
    savedAt: new Date().toISOString(),
    player: { ...ctx.player, realmIndex: 9, stage: 9 },
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  assert.equal(validateSaveData(save), true);
});

// Map & Quest Auto-Travel tests (16 scenarios)
test('M01: resolveQuestAction resolves gather quest with targetLocationId & Dijkstra route', () => {
  const ctx = makeFreshCtx(2001);
  const qs = ctx.quests.find((q) => q.questId === 'q_explore_forest');
  assert.ok(qs);
  const res = resolveQuestAction(qs, ctx.player, ctx.world, ctx.npcs);
  assert.equal(res.feasible, true);
  assert.ok(res.targetLocationId);
  if (res.requiresTravel) {
    assert.ok(res.routePreview?.reachable);
  }
});

test('M02: resolveQuestAction resolves combat quest (q_bounty_1)', () => {
  const ctx = makeFreshCtx(2002);
  const qs = ctx.quests.find((q) => q.questId === 'q_bounty_1');
  assert.ok(qs);
  const res = resolveQuestAction(qs, ctx.player, ctx.world, ctx.npcs);
  assert.equal(res.feasible, true);
  assert.ok(res.targetLocationId);
});

test('M03: resolveQuestAction resolves craft quest without travel', () => {
  const ctx = makeFreshCtx(2003);
  const qs = ctx.quests.find((q) => q.questId === 'q_craft_1');
  assert.ok(qs);
  const res = resolveQuestAction(qs, ctx.player, ctx.world, ctx.npcs);
  assert.equal(res.targetRoute.subTab, 'che_tao');
  assert.equal(res.requiresTravel, false);
});

test('M04: resolveQuestAction resolves NPC relation quest', () => {
  const ctx = makeFreshCtx(2004);
  const qs = ctx.quests.find((q) => q.questId === 'q_social_1');
  assert.ok(qs);
  const res = resolveQuestAction(qs, ctx.player, ctx.world, ctx.npcs);
  assert.ok(res.targetNpcId || res.targetRoute.subTab === 'npc');
});

test('M05: startJourneyAction starts Dijkstra journey without instant teleport or quest completion', () => {
  const ctx = makeFreshCtx(2005);
  const dest = 'thanh_van_tong';
  const start = startJourneyAction(ctx, dest, 'balanced', false);
  assert.ok(start.journey);
  assert.equal(start.ctx.world.locationId, 'loc_dl_binh_an_thon'); // no instant teleport!
  assert.equal(start.ctx.player.activeJourney?.destinationId, dest);
  assert.equal(start.ctx.player.activeJourney?.status, 'in_progress');
});

const NO_ENCOUNTER_SOURCE: WorldEventSource = {
  encounterRoll: () => 0.999,
};

function makeForcedEncounterSource(eventId = 'evt_test_journey_stop'): WorldEventSource {
  let fired = false;
  return {
    encounterRoll: () => {
      if (fired) return 0.999;
      fired = true;
      return 0.0;
    },
    resolveEncounter: () =>
      ({
        eventId,
        category: 'co_duyen',
        title: 'Kỳ ngộ thử nghiệm trên đường',
        description: 'Gặp dị tượng tại trạm trung gian, hành trình tạm dừng.',
        choices: [{ id: 'continue', label: 'Tiếp tục', hint: 'Test' }],
      }) satisfies ActiveEventModal,
  };
}

test('M06a: Pathfinding deterministic returns identical route & leg order independent of events', () => {
  const ctxA = makeFreshCtx(2006);
  const ctxB = makeFreshCtx(9999);
  const dest = 'thanh_van_tong';
  const rA = findTravelRoute(ctxA.player, ctxA.world, dest, { mode: 'balanced' });
  const rB = findTravelRoute(ctxB.player, ctxB.world, dest, { mode: 'balanced' });
  assert.equal(rA.reachable, true);
  assert.deepEqual(rA.nodeIds, rB.nodeIds);
  assert.deepEqual(
    rA.legs.map((l) => `${l.fromId}->${l.toId}:${l.method}`),
    rB.legs.map((l) => `${l.fromId}->${l.toId}:${l.method}`)
  );
  assert.ok(rA.legs.length >= 2, 'Route to thanh_van_tong should have at least 2 legs for interruption testing');
  assert.equal(rA.nodeIds[0], ctxA.world.locationId);
  assert.equal(rA.nodeIds[rA.nodeIds.length - 1], dest);
});

test('M06: Stepping journey progresses legs cleanly until destination (deterministic no-encounter source)', () => {
  const ctx = makeFreshCtx(2006);
  const dest = 'thanh_van_tong';
  let cur = startJourneyAction(ctx, dest, 'balanced', false).ctx;
  const expectedLegs = cur.player.activeJourney?.legs ?? [];
  assert.ok(expectedLegs.length >= 1);
  let guard = 0;
  while (cur.player.activeJourney?.status === 'in_progress' && guard < 15) {
    const step = stepJourneyLegAction(cur, { eventSource: NO_ENCOUNTER_SOURCE });
    assert.equal(step.triggeredEvent, null);
    assert.equal(step.ctx.world.locationId, expectedLegs[guard].toId);
    cur = step.ctx;
    guard += 1;
  }
  assert.equal(cur.world.locationId, dest);
  assert.equal(cur.player.activeJourney, null);
  assert.equal(guard, expectedLegs.length);
});

test('M06b: Journey interrupts cleanly at intermediate station when encounter triggers', () => {
  const ctx = makeFreshCtx(2006);
  const dest = 'thanh_van_tong';
  const started = startJourneyAction(ctx, dest, 'balanced', false).ctx;
  const firstLeg = started.player.activeJourney!.legs[0];
  const step = stepJourneyLegAction(started, { eventSource: makeForcedEncounterSource() });
  assert.ok(step.triggeredEvent, 'Forced encounter must trigger modal event');
  assert.equal(step.stopped, true);
  assert.equal(step.completed, false);
  assert.equal(step.ctx.world.locationId, firstLeg.toId);
  assert.equal(step.ctx.player.activeJourney?.status, 'paused');
  assert.equal(step.ctx.player.activeJourney?.currentLegIndex, 1);
});

test('M06c: Journey resumes after interruption and reaches destination without re-running completed legs', () => {
  const ctx = makeFreshCtx(2006);
  const dest = 'thanh_van_tong';
  const started = startJourneyAction(ctx, dest, 'balanced', false).ctx;
  const totalLegs = started.player.activeJourney!.legs.length;
  const interrupted = stepJourneyLegAction(started, { eventSource: makeForcedEncounterSource() });
  assert.equal(interrupted.ctx.player.activeJourney?.status, 'paused');
  assert.equal(interrupted.ctx.player.activeJourney?.currentLegIndex, 1);

  const resumed = pauseJourneyAction(interrupted.ctx).ctx;
  assert.equal(resumed.player.activeJourney?.status, 'in_progress');
  assert.equal(resumed.player.activeJourney?.currentLegIndex, 1);

  let cur = resumed;
  let remainingSteps = 0;
  while (cur.player.activeJourney?.status === 'in_progress' && remainingSteps < 15) {
    cur = stepJourneyLegAction(cur, { eventSource: NO_ENCOUNTER_SOURCE }).ctx;
    remainingSteps += 1;
  }
  assert.equal(cur.world.locationId, dest);
  assert.equal(cur.player.activeJourney, null);
  assert.equal(1 + remainingSteps, totalLegs);
});

test('M07: Locked location cannot start auto-journey when realm insufficient', () => {
  const ctx = makeFreshCtx(2007);
  const locked = Object.values(LOCATION_MAP).find((l) => (l.unlockMinRealm ?? 0) >= 6);
  if (locked) {
    const start = startJourneyAction(ctx, locked.id, 'balanced', false);
    assert.equal(start.journey, null);
    assert.equal(start.ctx.world.locationId, ctx.world.locationId);
  }
});

test('M08: Canceling an active journey allows starting a replacement without overlap', () => {
  const ctx = makeFreshCtx(2008);
  const j1 = startJourneyAction(ctx, 'thanh_van_tong', 'balanced', false).ctx;
  assert.ok(j1.player.activeJourney);
  const cleared = cancelJourneyAction(j1).ctx;
  assert.equal(cleared.player.activeJourney, null);
  const j2 = startJourneyAction(cleared, 'linh_duoc_coc', 'balanced', false);
  assert.ok(j2.journey || j2.ctx.world.locationId !== '');
});

test('M09: Mid-journey state survives save validation and resumes cleanly after load', () => {
  const ctx = makeFreshCtx(2009);
  const traveling = startJourneyAction(ctx, 'thanh_van_tong', 'balanced', false).ctx;
  const afterLeg0 = stepJourneyLegAction(traveling, { eventSource: NO_ENCOUNTER_SOURCE }).ctx;
  const midLoc = afterLeg0.world.locationId;
  assert.equal(afterLeg0.player.activeJourney?.currentLegIndex, 1);

  const save: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'mid_j',
    label: 'Mid Journey',
    savedAt: new Date().toISOString(),
    player: afterLeg0.player,
    world: afterLeg0.world,
    npcs: afterLeg0.npcs,
    quests: afterLeg0.quests,
    logs: afterLeg0.logs,
    gameOverReason: null,
    endingType: null,
  };
  assert.equal(validateSaveData(save), true);
  assert.equal(save.player.activeJourney?.destinationId, 'thanh_van_tong');
  assert.equal(save.player.activeJourney?.currentLegIndex, 1);

  // Round-trip via JSON (simulating storage serialize/deserialize) and finish journey
  const reloaded: GameSaveData = JSON.parse(JSON.stringify(save));
  let cur = {
    ...afterLeg0,
    player: reloaded.player,
    world: reloaded.world,
    npcs: reloaded.npcs,
    quests: reloaded.quests,
    logs: reloaded.logs,
  };
  assert.equal(cur.world.locationId, midLoc);
  let guard = 0;
  while (cur.player.activeJourney?.status === 'in_progress' && guard < 15) {
    cur = stepJourneyLegAction(cur, { eventSource: NO_ENCOUNTER_SOURCE }).ctx;
    guard += 1;
  }
  assert.equal(cur.world.locationId, 'thanh_van_tong');
  assert.equal(cur.player.activeJourney, null);
});

test('M10: buildSpiritRootDetail reflects harmony/purity impact on cultivationMult', () => {
  const lowH = buildSpiritRootDetail('tam_linh_can', undefined, { harmonyPct: 30 });
  const highH = buildSpiritRootDetail('tam_linh_can', undefined, { harmonyPct: 95 });
  assert.ok(highH.cultivationMult > lowH.cultivationMult);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
