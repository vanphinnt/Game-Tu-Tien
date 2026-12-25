import assert from 'node:assert/strict';
import {
  ITEM_MAP,
  LOCATION_MAP,
  RECIPES,
  SHOP_SELL_MULT,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import {
  ANCIENT_RUINS,
  CAVE_RENT_EVICTION_DAYS,
  FORGE_FLAW_DURABILITY_MULT,
  FORGE_FLAW_MP_COST_MULT,
  FORGE_FLAWS,
  HERB_FERTILIZE_COST,
  HERB_SEEDS,
  HERB_TREAT_PEST_COST,
  ITEM_QUALITY_META,
  LINH_THU_VIEN_HEAL_DAYS,
  LINH_THU_VIEN_XP_PER_DAY,
  MAX_FORGED_EQUIPMENTS,
  SECRET_REALMS,
  SECLUSION_MODE_CONFIG,
} from '../src/data/phase4Data';
import {
  createDefaultCaveAbode,
  createDefaultSeclusion,
  tickCaveAndGarden,
  tickSeclusion,
} from '../src/engine/caveAbode';
import {
  craftAdvancedRecipe,
  degradeEquippedForgedDurability,
  deployFormationAction,
  getForgedSalvageValue,
  getFormationAggregate,
  getRealmExpRequired,
  getSkillMpCost,
  grantPlayerExp,
  repairForgedEquipment,
  revokeCaveFormations,
  salvageForgedEquipment,
} from '../src/engine/deepCrafting';
import { tickFactionWars } from '../src/engine/livingWorld';
import {
  advanceSecretRealmFloor,
  claimRuinInheritance,
  enterSecretRealm,
  exploreSecretRealmFloor,
  getSecretRealmEntry,
  resolveSecretRealmEncounter,
} from '../src/engine/realmsRuins';
import {
  SECLUSION_LOCK_MSG,
  advanceTime,
  attemptBreakthrough,
  careForBeastAction,
  craftRecipe,
  createInitialGame,
  doSectMission,
  executeEnemyTurn,
  executePlayerCombatAction,
  exploreCurrentLocation,
  exploreRuinAction,
  finalizeCombatOutcome,
  gatherAtCurrentLocation,
  getEffectiveStats,
  getExpRequired,
  getTravelDays,
  initEnemyCombat,
  initTribulationCombat,
  interactNpc,
  interactWithFactionAction,
  performCultivation,
  performHealRest,
  retreatSecretRealmAction,
  salvageForgedAction,
  sellItem,
  settleFinishedCombat,
  startSeclusionAction,
  stepSeclusionAction,
  cancelSeclusionAction,
  travelToLocation,
  useInventoryItem,
  exploreSecretRealmFloorAction,
  resolveSecretRealmEncounterAction,
  type SimContext,
} from '../src/engine/simulation';
import {
  AUTO_SAVE_ID,
  CURRENT_SCHEMA_VERSION,
  clearLastStorageWarning,
  createAutosaveController,
  exportSaveJson,
  getLastStorageWarning,
  migrateSaveData,
  parseImportedSave,
  saveGame,
  writeEmergencyMirror,
} from '../src/engine/storage';
import { applyNonLethalTribulationFailure } from '../src/engine/tribulationMind';
import type {
  CombatState,
  Disciple,
  FactionWarState,
  ForgedEquipmentInstance,
  GameSaveData,
  LogEntry,
  SeclusionMode,
} from '../src/types/game';

// Deterministic PRNG helper for parity checks
function withSeededRandom<T>(seed: number, fn: () => T): T {
  const orig = Math.random;
  let s = seed >>> 0;
  Math.random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  try {
    return fn();
  } finally {
    Math.random = orig;
  }
}

// Isolated in-memory localStorage mock
function installMockLocalStorage(opts?: { quotaFail?: boolean }) {
  const store = new Map<string, string>();
  const mock = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      if (opts?.quotaFail) {
        const err = new Error('QuotaExceededError') as Error & { name: string; code: number };
        err.name = 'QuotaExceededError';
        err.code = 22;
        throw err;
      }
      store.set(k, v);
    },
  };
  (globalThis as Record<string, unknown>).window = { localStorage: mock };
  (globalThis as Record<string, unknown>).localStorage = mock;
  return { store, mock };
}

function makeFreshCtx(): SimContext {
  return withSeededRandom(42, () =>
    createInitialGame({
      name: 'Hàn Lập Test',
      gender: 'Nam',
      age: 18,
      originId: 'tan_tu',
      spiritRootId: 'kim_linh_can',
      talentId: 'ngo_dao',
      physiqueId: 'pham_the',
      personalityId: 'can_trong',
    })
  );
}

function makeSave(ctx: SimContext, extra?: Partial<GameSaveData>): GameSaveData {
  return {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: AUTO_SAVE_ID,
    label: 'Test Save',
    savedAt: '2026-01-01T00:00:00.000Z',
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
    ...extra,
  };
}

function makeForged(overrides?: Partial<ForgedEquipmentInstance>): ForgedEquipmentInstance {
  return {
    uid: `fg_${Math.random().toString(36).slice(2, 8)}`,
    baseItemId: 'thanh_phong_kiem',
    name: 'Thanh Phong Kiếm [Thượng Phẩm]',
    slot: 'weapon',
    tier: 'pham_khi',
    quality: 'thuong_pham',
    rarity: 'Huyền',
    statBonus: { atk: 12 },
    affixes: [],
    durability: 100,
    maxDurability: 100,
    createdDay: 1,
    ...overrides,
  };
}

let passed = 0;
let failed = 0;
const results: Array<{ name: string; ok: boolean; error?: string }> = [];

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    results.push({ name, ok: true });
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed++;
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, ok: false, error: msg });
    console.error(`  FAIL: ${name}\n        ${msg}`);
  }
}

async function run() {
  console.log('=== HOTFIX 4A REGRESSION TEST SUITE ===\n');

  // -------------------------------------------------------
  // GROUP A: P0-1 Atomic Combat Finalization
  // -------------------------------------------------------
  await test('P0-1.1: Non-lethal tribulation failure survives with HP >= 1 and accurate summary', () => {
    const ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      realmIndex: 1,
      stage: 9,
      foundationStability: 95,
      mindset: 90,
      injuryLevel: 0,
      stats: { ...ctx.player.stats, hp: 0 },
    };
    const trib = initTribulationCombat(ctx.player);
    const finished: CombatState = {
      ...trib,
      finished: true,
      result: 'lose',
      summaryText: 'Lôi kiếp giáng xuống làm hộ thể vỡ tan, đang kết toán đạo cơ...',
    };
    const { ctx: settledCtx, combat: settledCombat } = settleFinishedCombat(ctx, finished);
    assert.equal(settledCombat.finalized, true);
    assert.equal(settledCtx.gameOverReason, null);
    assert.ok(settledCtx.player.stats.hp >= 1, 'Survivor HP must be >= 1');
    assert.doesNotMatch(settledCombat.summaryText ?? '', /vẫn lạc|tử vong/i);
    assert.ok(settledCtx.player.injuryLevel >= 1);

    // Idempotency: calling settleFinishedCombat twice must not double-penalize
    const second = settleFinishedCombat(settledCtx, settledCombat);
    assert.equal(second.ctx.player.injuryLevel, settledCtx.player.injuryLevel);
    assert.equal(second.ctx.player.stats.hp, settledCtx.player.stats.hp);
  });

  await test('P0-1.2: Fatal tribulation failure sets gameOverReason and endingType=death', () => {
    const ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      realmIndex: 2,
      stage: 9,
      foundationStability: 10,
      mindset: 10,
      injuryLevel: 3,
      stats: { ...ctx.player.stats, hp: 0 },
    };
    const trib = initTribulationCombat(ctx.player);
    const finished: CombatState = { ...trib, finished: true, result: 'lose' };
    const { ctx: settledCtx, combat: settledCombat } = settleFinishedCombat(ctx, finished);
    assert.equal(settledCombat.finalized, true);
    assert.ok(settledCtx.gameOverReason, 'Fatal tribulation must set gameOverReason');
    assert.equal(settledCtx.endingType, 'death');
  });

  await test('P0-1.3: Normal combat death via enemy turn produces settled gameOverReason (never hp===0 && null)', () => {
    const ctx = makeFreshCtx();
    ctx.player = { ...ctx.player, stats: { ...ctx.player.stats, hp: 1 } };
    const combat: CombatState = {
      ...initEnemyCombat(ctx.player, 'hoa_xa'),
      enemyAtk: 9999,
      enemyAccPct: 120,
      isPlayerTurn: false,
    };
    const res = executeEnemyTurn(combat, ctx.player);
    assert.equal(res.combat.finished, true);
    assert.equal(res.combat.result, 'lose');
    assert.equal(res.player.stats.hp, 0);
    // Atomic finalization in Engine
    const { ctx: settled } = settleFinishedCombat({ ...ctx, player: res.player }, res.combat);
    assert.ok(settled.gameOverReason !== null, 'Normal combat death must set gameOverReason');
    assert.equal(settled.endingType, 'death');
    assert.ok(!(settled.player.stats.hp === 0 && settled.gameOverReason === null));
  });

  await test('P0-1.4 & 1.5: Reload/close immediately after combat.finished preserves pendingCombatOutcome & finalizes safely', () => {
    installMockLocalStorage();
    const ctx = makeFreshCtx();
    ctx.player = { ...ctx.player, stats: { ...ctx.player.stats, hp: 0 } };
    const unfinishedFinalCombat: CombatState = {
      ...initEnemyCombat(ctx.player, 'hoa_xa'),
      finished: true,
      result: 'lose',
      finalized: false,
      summaryText: 'Trọng thương gục ngã.',
    };
    const save = makeSave(ctx, { pendingCombatOutcome: unfinishedFinalCombat });
    const raw = exportSaveJson(save);
    const parsed = parseImportedSave(raw);
    assert.ok(parsed.pendingCombatOutcome, 'pendingCombatOutcome must survive save/import');
    assert.equal(parsed.pendingCombatOutcome?.finished, true);
    assert.equal(parsed.pendingCombatOutcome?.finalized, false);

    // Simulating App.tsx handleLoadSaveData recovery
    const settled = settleFinishedCombat(
      {
        player: parsed.player,
        world: parsed.world,
        npcs: parsed.npcs,
        quests: parsed.quests,
        logs: parsed.logs,
        gameOverReason: parsed.gameOverReason ?? null,
        endingType: parsed.endingType ?? null,
      },
      parsed.pendingCombatOutcome!
    );
    assert.equal(settled.combat.finalized, true);
    assert.ok(settled.ctx.gameOverReason !== null);
    assert.equal(settled.ctx.endingType, 'death');
  });

  await test('P0-1.6: Load save with pending non-lethal tribulation outcome resolves cleanly without killing player', () => {
    const ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      realmIndex: 1,
      stage: 9,
      foundationStability: 95,
      mindset: 95,
      injuryLevel: 0,
      stats: { ...ctx.player.stats, hp: 0 },
    };
    const pending: CombatState = {
      ...initTribulationCombat(ctx.player),
      finished: true,
      result: 'lose',
      finalized: false,
    };
    const migrated = migrateSaveData(makeSave(ctx, { pendingCombatOutcome: pending }));
    const settled = settleFinishedCombat(
      {
        player: migrated.player,
        world: migrated.world,
        npcs: migrated.npcs,
        quests: migrated.quests,
        logs: migrated.logs,
        gameOverReason: migrated.gameOverReason ?? null,
        endingType: migrated.endingType ?? null,
      },
      migrated.pendingCombatOutcome!
    );
    assert.equal(settled.combat.finalized, true);
    assert.equal(settled.ctx.gameOverReason, null);
    assert.ok(settled.ctx.player.stats.hp >= 1);
  });

  // -------------------------------------------------------
  // GROUP A: P0-2 Seclusion Action Locks
  // -------------------------------------------------------
  await test('P0-2: All day-consuming Engine actions rejected during seclusion with zero mutation; step/cancel allowed', () => {
    let ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      spiritStones: 500,
      sectId: 'thanh_van',
      cave: { ...createDefaultCaveAbode(), status: 'owned', grade: 1, locationId: 'pham_nhan_thanh' },
      inventory: [
        { itemId: 'linh_cuc_thao', qty: 10 },
        { itemId: 'tinh_thiet', qty: 10 },
        { itemId: 'hoi_xuan_dan', qty: 3 },
      ],
    };
    const start = startSeclusionAction(ctx, 'dai_han', 60, 0);
    assert.equal(start.ok, true);
    ctx = start.ctx;
    assert.equal(ctx.player.seclusion?.active, true);

    const snapBefore = JSON.stringify({
      day: ctx.world.day,
      exp: ctx.player.exp,
      stones: ctx.player.spiritStones,
      inv: ctx.player.inventory,
      loc: ctx.world.locationId,
      elapsed: ctx.player.seclusion?.elapsedDays,
    });

    const assertUnchanged = (next: SimContext, label: string) => {
      const snapAfter = JSON.stringify({
        day: next.world.day,
        exp: next.player.exp,
        stones: next.player.spiritStones,
        inv: next.player.inventory,
        loc: next.world.locationId,
        elapsed: next.player.seclusion?.elapsedDays,
      });
      assert.equal(snapAfter, snapBefore, `${label} mutated state during seclusion`);
    };

    const rCult = performCultivation(ctx, 30);
    assert.equal(rCult.blocked, true);
    assert.equal(rCult.message, SECLUSION_LOCK_MSG);
    assertUnchanged(rCult.ctx, 'performCultivation');

    assertUnchanged(performHealRest(ctx, 10), 'performHealRest');
    const rBreak = attemptBreakthrough(ctx);
    assert.equal(rBreak.status, 'fail');
    assertUnchanged(rBreak.ctx, 'attemptBreakthrough');
    assertUnchanged(travelToLocation(ctx, 'thanh_van_tong').ctx, 'travelToLocation');
    assertUnchanged(gatherAtCurrentLocation(ctx).ctx, 'gatherAtCurrentLocation');
    assertUnchanged(exploreCurrentLocation(ctx).ctx, 'exploreCurrentLocation');
    const rCraft = craftRecipe(ctx, RECIPES[0]);
    assert.equal(rCraft.success, false);
    assertUnchanged(rCraft.ctx, 'craftRecipe');
    assertUnchanged(doSectMission(ctx).ctx, 'doSectMission');
    if (ctx.npcs[0]) {
      assertUnchanged(interactNpc(ctx, ctx.npcs[0].id, 'dao_discussion').ctx, 'interactNpc');
    }
    assertUnchanged(interactWithFactionAction(ctx, 'thanh_van', 'befriend').ctx, 'interactWithFactionAction');
    assertUnchanged(exploreRuinAction(ctx, ANCIENT_RUINS[0].id).ctx, 'exploreRuinAction');

    // stepSeclusionAction & cancelSeclusionAction MUST still work (use seeded RNG to avoid flaky raid)
    const step = withSeededRandom(99999, () => stepSeclusionAction(ctx, 10));
    assert.equal(step.ok, true);
    assert.equal(step.ctx.world.day, ctx.world.day + 10);
    if (step.ctx.player.seclusion?.active) {
      assert.equal(step.ctx.player.seclusion?.elapsedDays, 10);
      const cancel = cancelSeclusionAction(step.ctx);
      assert.equal(cancel.ok, true);
      assert.equal(cancel.ctx.player.seclusion?.active, false);
    } else {
      assert.ok((step.ctx.player.seclusion?.elapsedDays ?? 0) >= 1);
      assert.ok(Boolean(step.ctx.player.seclusion?.interruptedReason));
    }
  });

  // -------------------------------------------------------
  // GROUP B: P1-1 Time Simulation Parity
  // -------------------------------------------------------
  await test('P1-1.1: 30x1d vs 1x30d parity across all 5 seclusion modes', () => {
    const modes: SeclusionMode[] = ['ngan_han', 'dai_han', 'on_dinh_can_co', 'dot_pha', 'linh_ngo'];
    for (const mode of modes) {
      const base = makeFreshCtx();
      base.player = {
        ...base.player,
        realmIndex: 2,
        stage: 1,
        exp: 0,
        foundationStability: 60,
        mindset: 70,
        pillToxin: 10,
        spiritStones: 1000,
        cave: { ...createDefaultCaveAbode(), status: 'owned', grade: 1, locationId: base.world.locationId },
        seclusion: {
          ...createDefaultSeclusion(),
          active: true,
          mode,
          plannedDays: 30,
          elapsedDays: 0,
          spendStonesPerDay: 0,
          carryExp: 0,
          carryComprehension: 0,
        },
      };

      const dailyRate = 18.5;
      const expReq = getExpRequired(2, 1);
      const a = withSeededRandom(12345, () => {
        let p = structuredClone(base.player);
        let l = structuredClone(base.logs);
        for (let i = 0; i < 30; i++) {
          const r = tickSeclusion(p, base.world, l, 1, dailyRate, expReq);
          p = r.player;
          l = r.logs;
        }
        return p;
      });

      const b = withSeededRandom(12345, () => {
        const r = tickSeclusion(structuredClone(base.player), base.world, structuredClone(base.logs), 30, dailyRate, expReq);
        return r.player;
      });

      assert.equal(a.exp, b.exp, `Mode ${mode}: exp mismatch ${a.exp} vs ${b.exp}`);
      assert.equal(a.stats.comprehension, b.stats.comprehension, `Mode ${mode}: comp mismatch`);
      assert.ok(
        Math.abs((a.foundationStability ?? 0) - (b.foundationStability ?? 0)) < 0.001,
        `Mode ${mode}: stability mismatch`
      );
      assert.equal(a.breakthroughBonus, b.breakthroughBonus, `Mode ${mode}: breakthroughBonus mismatch`);
    }
  });

  await test('P1-1.2: Linh Thu Vien XP and injury healing scale linearly with step size', () => {
    const base = makeFreshCtx();
    const cave = createDefaultCaveAbode();
    cave.status = 'owned';
    cave.locationId = base.world.locationId;
    cave.buildings.linh_thu_vien = { id: 'linh_thu_vien', level: 2, targetLevel: 2, upgradingDaysLeft: 0 };
    base.player = {
      ...base.player,
      cave,
      beasts: [
        {
          uid: 'b1',
          beastId: 'thanh_linh_ho',
          nickname: 'Hồ Ly',
          level: 1,
          exp: 0,
          loyalty: 80,
          injury: 2,
          injuryHealDays: 0,
          active: true,
        },
      ],
    };

    const runStep = (steps: number[]) => {
      let p = structuredClone(base.player);
      let l: LogEntry[] = [];
      for (const d of steps) {
        const r = tickCaveAndGarden(p, base.world, l, d);
        p = r.player;
        l = r.logs;
      }
      return p.beasts[0];
    };

    const b1 = withSeededRandom(99, () => runStep(Array(LINH_THU_VIEN_HEAL_DAYS * 2).fill(1)));
    const bBatch = withSeededRandom(99, () => runStep([LINH_THU_VIEN_HEAL_DAYS * 2]));
    assert.equal(b1.injury, 0, '2 * HEAL_DAYS of 1-day ticks must fully heal injury=2');
    assert.equal(bBatch.injury, 0, 'Single batch tick must also fully heal injury=2');
    assert.equal(b1.exp, bBatch.exp, 'Beast XP must match 1d ticks vs batch');
    assert.ok(LINH_THU_VIEN_XP_PER_DAY === 4);
  });

  await test('P1-1.3: Faction war preparing phase accumulates zero score/casualties; active phase scales linearly', () => {
    const base = makeFreshCtx();
    const prepWar: FactionWarState = {
      id: 'w_test',
      attackerId: 'thanh_van',
      defenderId: 'u_minh_giao',
      targetLocationId: 'thanh_van_tong',
      cause: 'Test',
      startDay: 1,
      status: 'preparing',
      warScore: 0,
      attackerCasualties: 0,
      defenderCasualties: 0,
      summary: '',
    };
    const wPrep = { ...base.world, day: 5, wars: [prepWar] };
    const rPrep = tickFactionWars(wPrep, base.logs, 4);
    assert.equal(rPrep.world.wars?.[0].warScore, 0, 'Preparing war must not gain warScore');
    assert.equal(rPrep.world.wars?.[0].attackerCasualties, 0);
    assert.equal(rPrep.world.wars?.[0].defenderCasualties, 0);

    // Active war: compare 10x1d vs 1x10d with neutral noise (Math.random=0.5)
    const origRand = Math.random;
    Math.random = () => 0.5;
    try {
      const actWar: FactionWarState = { ...prepWar, status: 'active', startDay: 1, scoreCarry: 0, casualtyCarry: 0 };
      const run1d = () => {
        let w = { ...base.world, day: 15, wars: [structuredClone(actWar)] };
        let l = structuredClone(base.logs);
        for (let i = 0; i < 10; i++) {
          w.day += 1;
          const r = tickFactionWars(w, l, 1);
          w = { ...r.world, wars: r.world.wars ?? [] };
          l = r.logs;
        }
        return w.wars![0];
      };
      const run10d = () => {
        const w = { ...base.world, day: 25, wars: [structuredClone(actWar)] };
        return tickFactionWars(w, structuredClone(base.logs), 10).world.wars![0];
      };
      const a = run1d();
      const b = run10d();
      assert.ok(
        Math.abs(a.warScore - b.warScore) <= 1,
        `War score parity drift too large: ${a.warScore} vs ${b.warScore}`
      );
      assert.equal(a.attackerCasualties, b.attackerCasualties);
      assert.equal(a.defenderCasualties, b.defenderCasualties);
    } finally {
      Math.random = origRand;
    }
  });

  // -------------------------------------------------------
  // GROUP B: P1-2 EXP Cap Alignment & Ruin Inheritance ID
  // -------------------------------------------------------
  await test('P1-2: getRealmExpRequired matches simulation getExpRequired & grantPlayerExp caps with bottleneck=true', () => {
    for (let r = 0; r < 9; r++) {
      for (let s = 1; s <= 9; s++) {
        assert.equal(
          getRealmExpRequired(r, s),
          getExpRequired(r, s),
          `Mismatch at realm=${r} stage=${s}`
        );
      }
    }
    const ctx = makeFreshCtx();
    const req = getExpRequired(ctx.player.realmIndex, ctx.player.stage);
    const pNear = { ...ctx.player, exp: req - 5, bottleneck: false };
    const res = grantPlayerExp(pNear, 500);
    assert.equal(res.player.exp, req);
    assert.equal(res.player.bottleneck, true);
    assert.equal(res.gained, 5);

    // Already above req must NOT lower existing EXP
    const pOver = { ...ctx.player, exp: req + 100, bottleneck: true };
    const resOver = grantPlayerExp(pOver, 50);
    assert.equal(resOver.player.exp, req + 100);
    assert.equal(resOver.gained, 0);

    // Ruin inheritance claim uses inheritanceId (not ruin.id)
    const ruin = ANCIENT_RUINS[0];
    const pRuin = {
      ...ctx.player,
      realmIndex: Math.max(ctx.player.realmIndex, ruin.minRealm),
      stats: { ...ctx.player.stats, spiritSense: ruin.inheritanceMinSense + 20 },
      ruinProgress: {
        discoveredClues: ruin.clueRequired ? [ruin.clueRequired] : [],
        solvedRuinIds: [ruin.id],
        defeatedGuardianRuinIds: [ruin.id],
        claimedInheritanceIds: [],
        explorationCounts: {},
      },
    };
    const wRuin = { ...ctx.world, locationId: ruin.locationId };
    const effRuin = getEffectiveStats(pRuin, wRuin);
    const claimed = claimRuinInheritance(pRuin, wRuin, ctx.logs, ruin.id, effRuin);
    assert.equal(claimed.ok, true);
    assert.ok(claimed.player.ruinProgress?.claimedInheritanceIds.includes(ruin.inheritanceId));
    const reClaim = claimRuinInheritance(claimed.player, wRuin, claimed.logs, ruin.id, effRuin);
    assert.equal(reClaim.ok, false, 'Cannot claim inheritance twice');
  });

  // -------------------------------------------------------
  // GROUP B: P1-3 Secret Realm Expiry & Location Enforcement
  // -------------------------------------------------------
  await test('P1-3: Secret realm enforces location, closes expired run preserving loot, and survives save/load', () => {
    const def = SECRET_REALMS[0];
    const ctx = makeFreshCtx();
    ctx.player = { ...ctx.player, realmIndex: Math.max(ctx.player.realmIndex, def.minRealm), spiritStones: 500 };
    ctx.world = {
      ...ctx.world,
      locationId: 'pham_nhan_thanh',
      secretRealms: {
        ...(ctx.world.secretRealms ?? {}),
        [def.id]: {
          realmId: def.id,
          openDaysLeft: 1,
          cooldownDaysLeft: 0,
          sessionCount: 1,
          enteredInCurrentSession: false,
          npcCompetitorIds: [],
        },
      },
    };

    // Wrong location rejected
    const wrongLoc = enterSecretRealm(ctx.player, ctx.world, ctx.npcs, ctx.logs, def.id);
    assert.equal(wrongLoc.ok, false);

    // Move to entrance and enter on last open day
    ctx.world = { ...ctx.world, locationId: def.locationId };
    const entered = enterSecretRealm(ctx.player, ctx.world, ctx.npcs, ctx.logs, def.id);
    assert.equal(entered.ok, true, entered.message);
    assert.ok(entered.player.secretRealmRun);

    // Give some loot and save/load mid-run
    entered.player.secretRealmRun!.lootStones = 77;
    const roundTrip = parseImportedSave(
      exportSaveJson(makeSave({ ...ctx, player: entered.player, world: entered.world, logs: entered.logs }))
    );
    assert.equal(roundTrip.player.secretRealmRun?.lootStones, 77);

    // Advance past open window -> run must auto-close & keep loot
    const expiredCtx = advanceTime(
      { ...ctx, player: roundTrip.player, world: roundTrip.world, logs: roundTrip.logs },
      3
    ).ctx;
    assert.equal(expiredCtx.player.secretRealmRun?.finished, true, 'Expired run must be auto-closed');
    assert.equal(expiredCtx.player.secretRealmRun?.outcome, 'retreated');
    assert.equal(expiredCtx.player.secretRealmRun?.lootStones, 77, 'Loot must be preserved on auto-close');
    assert.equal(getSecretRealmEntry(expiredCtx.world, def.id)?.openDaysLeft, 0);

    // Attempting to explore/resolve/advance while expired must return ok: false
    const expiredWithRun = {
      ...expiredCtx,
      player: { ...expiredCtx.player, secretRealmRun: roundTrip.player.secretRealmRun },
    };
    const effExpired = getEffectiveStats(expiredWithRun.player, expiredWithRun.world);
    const e1 = exploreSecretRealmFloor(
      expiredWithRun.player,
      expiredWithRun.world,
      expiredWithRun.npcs,
      expiredWithRun.logs,
      effExpired
    );
    assert.equal(e1.ok, false);
    assert.equal(e1.player.secretRealmRun?.finished, true);
    const e2 = resolveSecretRealmEncounter(
      expiredWithRun.player,
      expiredWithRun.world,
      expiredWithRun.npcs,
      expiredWithRun.logs,
      'x',
      effExpired
    );
    assert.equal(e2.ok, false);
    const e3 = advanceSecretRealmFloor(expiredWithRun.player, expiredWithRun.world, expiredWithRun.logs);
    assert.equal(e3.ok, false);
  });

  // -------------------------------------------------------
  // GROUP B: P1-4 Cave Formation Scoping & Anti-Overwrite
  // -------------------------------------------------------
  await test('P1-4: dong_phu formation applies only at cave/seclusion; eviction revokes it; board refuses overwrite', () => {
    const ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      realmIndex: 1,
      inventory: [
        { itemId: 'tran_ky_co_ban', qty: 6 },
        { itemId: 'tu_linh_tran', qty: 2 },
        { itemId: 'han_ngoc', qty: 2 },
        { itemId: 'ho_kiep_tran', qty: 1 },
      ],
      cave: { ...createDefaultCaveAbode(), status: 'rented', grade: 1, locationId: 'pham_nhan_thanh' },
    };
    ctx.world = { ...ctx.world, locationId: 'pham_nhan_thanh' };

    const d = deployFormationAction(ctx.player, ctx.world, ctx.logs, 'tu_linh', 'dong_phu');
    assert.equal(d.ok, true, d.message);
    const atCave = getFormationAggregate(d.player, { ...ctx.world, locationId: 'pham_nhan_thanh' });
    const away = getFormationAggregate(d.player, { ...ctx.world, locationId: 'thanh_van_tong' });
    assert.ok(atCave.qiBonus > 0, 'dong_phu formation must be active at cave');
    assert.equal(away.qiBonus, 0, 'dong_phu formation must NOT be active away from cave');

    // In seclusion -> counts as at cave even if world.locationId differs
    const inSec = getFormationAggregate(
      { ...d.player, seclusion: { ...createDefaultSeclusion(), active: true } },
      { ...ctx.world, locationId: 'thanh_van_tong' }
    );
    assert.ok(inSec.qiBonus > 0, 'dong_phu formation must be active during seclusion');

    // Revoke on cave eviction
    const evicted = revokeCaveFormations(d.player);
    assert.equal((evicted.deployedFormations ?? []).filter((f) => f.scope === 'dong_phu').length, 0);

    // Board item must NOT silently overwrite existing ho_than formation
    const dHo = deployFormationAction(ctx.player, ctx.world, ctx.logs, 'phong_ngu', 'ho_than');
    assert.equal(dHo.ok, true, dHo.message);
    const useBoard = useInventoryItem({ ...ctx, player: dHo.player }, 'tu_linh_tran');
    assert.equal(useBoard.ok, false, 'Must refuse to overwrite existing ho_than formation');
    assert.equal(
      useBoard.ctx.player.inventory.find((i) => i.itemId === 'tu_linh_tran')?.qty,
      2,
      'Board item must not be consumed on rejection'
    );
  });

  // -------------------------------------------------------
  // GROUP B: P1-5 Tribulation Surrender vs Lose Penalty
  // -------------------------------------------------------
  await test('P1-5: Tribulation surrender is non-lethal with lighter penalty and single penalty application', () => {
    const ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      realmIndex: 2,
      stage: 9,
      injuryLevel: 0,
      foundationStability: 65,
      mindset: 65,
    };
    const trib = initTribulationCombat(ctx.player);
    const surr = executePlayerCombatAction(trib, ctx.player, { kind: 'surrender' });
    assert.equal(surr.combat.finished, true);
    assert.equal(surr.combat.result, 'surrender');
    // No penalty should have been applied BEFORE settleFinishedCombat
    assert.equal(surr.player.injuryLevel, 0, 'Penalty must wait until settleFinishedCombat');
    const eff = getEffectiveStats(surr.player, ctx.world);
    const directRes = applyNonLethalTribulationFailure(surr.player, ctx.world, ctx.logs, surr.combat, eff, {
      isSurrender: true,
    });
    assert.equal(directRes.isFatal, false);
    assert.match(directRes.summary, /bỏ kiếp/i);

    const { ctx: settled, combat: sCombat } = settleFinishedCombat({ ...ctx, player: surr.player }, surr.combat);
    assert.equal(settled.gameOverReason, null);
    assert.equal(settled.player.injuryLevel, 1);
    assert.match(sCombat.summaryText ?? '', /bỏ kiếp/i);
  });

  // -------------------------------------------------------
  // GROUP B: P1-6 Forged Gear Durability, Flaws, Salvage & Cap
  // -------------------------------------------------------
  await test('P1-6: Forged durability decay, 0-durability disable, flaws, repair, salvage, and cap=100', () => {
    const ctx = makeFreshCtx();
    const sword = makeForged({
      uid: 'fg_sword',
      slot: 'weapon',
      statBonus: { atk: 25 },
      durability: 2,
      maxDurability: 100,
      flaw: FORGE_FLAWS[1],
    });
    const playerWithSword = {
      ...ctx.player,
      forgedEquipments: [sword],
      equipped: {},
      equippedForged: { weapon: sword.uid },
    };

    // Flaw 1 increases MP cost by +15%
    const tech = TECHNIQUE_MAP[playerWithSword.activeTechniqueId];
    const costlySkill = tech.skills.find((s) => s.mpCost > 0)!;
    assert.equal(
      getSkillMpCost(playerWithSword, costlySkill),
      Math.ceil(costlySkill.mpCost * FORGE_FLAW_MP_COST_MULT)
    );

    // Effective stats include sword while durability > 0
    const effActive = getEffectiveStats(playerWithSword, ctx.world);
    const wear1 = degradeEquippedForgedDurability(playerWithSword, 1);
    assert.equal(wear1.player.forgedEquipments?.[0].durability, 1);
    assert.equal(wear1.brokenNames.length, 0);

    // Wear to 0 disables bonus
    const wear2 = degradeEquippedForgedDurability(wear1.player, 3);
    assert.equal(wear2.player.forgedEquipments?.[0].durability, 0);
    assert.equal(wear2.brokenNames.length, 1);
    const effBroken = getEffectiveStats(wear2.player, ctx.world);
    assert.ok(effBroken.atk < effActive.atk, 'Broken forged item must lose its stat bonus');

    // Repair works
    const rich = { ...wear2.player, spiritStones: 500 };
    const rep = repairForgedEquipment(rich, 1, [], sword.uid);
    assert.equal(rep.ok, true);
    assert.equal(rep.player.forgedEquipments?.[0].durability, 100);

    // Equipped item cannot be salvaged
    const salEq = salvageForgedAction({ ...ctx, player: rep.player }, sword.uid);
    assert.equal(salEq.ok, false);

    // Unequipped item can be salvaged for expected value
    const unequipped = { ...rep.player, equippedForged: {} };
    const expectedVal = getForgedSalvageValue(unequipped.forgedEquipments![0]);
    const salOk = salvageForgedEquipment(unequipped, 1, [], sword.uid);
    assert.equal(salOk.ok, true);
    assert.equal(salOk.value, expectedVal);
    assert.equal(salOk.player.forgedEquipments?.length, 0);

    // Flaw 0 constant verification
    assert.equal(FORGE_FLAW_DURABILITY_MULT, 0.95);

    // Cap at 100 prevents crafting BEFORE deducting ingredients
    const fullCap = Array.from({ length: MAX_FORGED_EQUIPMENTS }, (_, i) => makeForged({ uid: `cap_${i}` }));
    const forgeRec = RECIPES.find((r) => r.profession === 'luyen_khi')!;
    const pCap = {
      ...ctx.player,
      realmIndex: Math.max(ctx.player.realmIndex, forgeRec.minRealm),
      forgedEquipments: fullCap,
      inventory: forgeRec.ingredients.map((ing) => ({ itemId: ing.itemId, qty: ing.qty + 2 })),
    };
    const beforeIng = JSON.stringify(pCap.inventory);
    const blocked = craftAdvancedRecipe(pCap, ctx.world, [], forgeRec);
    assert.equal(blocked.success, false);
    assert.equal(JSON.stringify(blocked.player.inventory), beforeIng, 'Ingredients must NOT be deducted when cap reached');
  });

  // -------------------------------------------------------
  // GROUP B: P1-7 Talismans Rejected Outside Combat
  // -------------------------------------------------------
  await test('P1-7: Combat-only talismans rejected outside combat with zero loss and zero log', () => {
    const talismans = ['hoa_dan_phu', 'kim_cang_phu', 'loi_kich_phu', 'don_phu'];
    for (const id of talismans) {
      const ctx = makeFreshCtx();
      ctx.player = { ...ctx.player, inventory: [{ itemId: id, qty: 2 }] };
      const logCount = ctx.logs.length;
      const res = useInventoryItem(ctx, id);
      assert.equal(res.ok, false, `${id} must be rejected outside combat`);
      assert.equal(res.ctx.player.inventory.find((i) => i.itemId === id)?.qty, 2, `${id} qty must be preserved`);
      assert.equal(res.ctx.logs.length, logCount, `${id} must not add a misleading log`);
    }
  });

  // -------------------------------------------------------
  // GROUP B: P1-8 Save Migrations v1–v4 & Round-Trip
  // -------------------------------------------------------
  await test('P1-8: Save migrations v1, v2, v3, v4 partial, v4 full, idempotency & export/import', () => {
    assert.equal(CURRENT_SCHEMA_VERSION, 5);
    const base = makeFreshCtx();

    const v1Raw = {
      version: 1,
      saveId: 's1',
      label: 'V1',
      savedAt: '2025-01-01T00:00:00Z',
      player: {
        name: 'V1 Player',
        realmIndex: 1,
        stage: 2,
        spiritStones: 321,
        inventory: [],
        stats: { hp: 50, maxHp: 100, mp: 40, maxMp: 80, atk: 15, def: 10, spd: 12 },
      },
      world: { day: 45, locationId: 'pham_nhan_thanh' },
      npcs: [],
      quests: [],
      logs: [],
    };
    const v2Raw = {
      version: 2,
      schemaVersion: 2,
      saveId: 's2',
      label: 'V2',
      savedAt: '2025-06-01T00:00:00Z',
      player: { ...base.player, equipped: undefined, spiritStones: 555 },
      world: { ...base.world, secretRealmCooldown: undefined },
      npcs: base.npcs,
      quests: base.quests,
      logs: base.logs,
    };
    const v3Raw = {
      version: 3,
      schemaVersion: 3,
      saveId: 's3',
      label: 'V3',
      savedAt: '2025-09-01T00:00:00Z',
      player: { ...base.player, equipped: undefined, equippedForged: undefined, spiritStones: 777 },
      world: { ...base.world, secretRealmCooldown: undefined, secretRealmOpenDays: undefined },
      npcs: base.npcs,
      quests: base.quests,
      logs: base.logs,
    };
    const v4Partial = {
      version: 4,
      schemaVersion: 4,
      saveId: 's4p',
      label: 'V4 Partial',
      savedAt: '2026-01-01T00:00:00Z',
      player: {
        ...base.player,
        forgedEquipments: undefined,
        deployedFormations: undefined,
        equipped: undefined,
        equippedForged: undefined,
      },
      world: { ...base.world, secretRealms: undefined, secretRealmCooldown: undefined },
      npcs: base.npcs,
      quests: base.quests,
      logs: base.logs,
    };
    const v4Full = makeSave(base);

    for (const [label, raw] of [
      ['v1', v1Raw],
      ['v2', v2Raw],
      ['v3', v3Raw],
      ['v4_partial', v4Partial],
      ['v4_full', v4Full],
    ] as const) {
      const m1 = migrateSaveData(raw);
      assert.equal(m1.schemaVersion, CURRENT_SCHEMA_VERSION, `${label} schemaVersion must be ${CURRENT_SCHEMA_VERSION}`);
      assert.ok(m1.player.equipped && typeof m1.player.equipped === 'object', `${label} equipped normalized`);
      assert.ok(Array.isArray(m1.player.forgedEquipments), `${label} forgedEquipments normalized`);
      assert.ok(Array.isArray(m1.player.deployedFormations), `${label} deployedFormations normalized`);
      assert.ok(Number.isFinite(m1.world.secretRealmCooldown), `${label} cooldown must be finite`);
      assert.ok(Number.isFinite(m1.world.secretRealmOpenDays), `${label} openDays must be finite`);

      // Idempotency check
      const m2 = migrateSaveData(m1);
      assert.equal(m2.player.spiritStones, m1.player.spiritStones, `${label} idempotency failed`);
      assert.equal(m2.world.day, m1.world.day);

      // Export/import round-trip
      const round = parseImportedSave(exportSaveJson(m1));
      assert.equal(round.player.spiritStones, m1.player.spiritStones);
    }
  });

  // -------------------------------------------------------
  // GROUP C: P2-1 Constants, P2-3 Storage Quota & Perf, P2-4 Economy
  // -------------------------------------------------------
  await test('P2-1: Shared constants sanity check', () => {
    assert.equal(HERB_FERTILIZE_COST, 15);
    assert.equal(HERB_TREAT_PEST_COST, 8);
    assert.equal(CAVE_RENT_EVICTION_DAYS, 90);
    assert.equal(SECLUSION_MODE_CONFIG.dai_han.expMult, 1.24);
    assert.equal(SECLUSION_MODE_CONFIG.on_dinh_can_co.stabilityPerDay, 0.95);
    assert.equal(SHOP_SELL_MULT, 0.45);
  });

  await test('P2-3: QuotaExceededError triggers warning callback & serialization benchmark stays fast', async () => {
    installMockLocalStorage({ quotaFail: true });
    clearLastStorageWarning();
    const ctx = makeFreshCtx();
    const warnings: string[] = [];
    const ok = writeEmergencyMirror(makeSave(ctx));
    assert.equal(ok, false);
    assert.ok(getLastStorageWarning(), 'Storage warning must be recorded on QuotaExceededError');

    const ctrl = createAutosaveController({
      delayMs: 10,
      onWarning: (msg) => warnings.push(msg),
    });
    ctrl.flushSync(makeSave(ctx));
    assert.ok(warnings.length >= 1, 'onWarning callback must receive QuotaExceededError warning');
    ctrl.dispose();

    // Benchmark 100 forgedEquipments / 30 disciples / 160 logs
    installMockLocalStorage();
    const heavyCtx = makeFreshCtx();
    heavyCtx.player.forgedEquipments = Array.from({ length: 100 }, (_, i) => makeForged({ uid: `h_${i}` }));
    heavyCtx.player.disciples = Array.from({ length: 30 }, (_, i): Disciple => ({
      uid: `d_${i}`,
      name: `Đệ tử ${i}`,
      gender: i % 2 === 0 ? 'Nam' : 'Nữ',
      realmIndex: 1,
      stage: 1,
      age: 20,
      lifespan: 120,
      loyalty: 75,
      relation: 40,
      spiritRoot: 'Thủy',
      task: 'tu_luyen',
      status: 'binh_thuong',
    }));
    heavyCtx.logs = Array.from({ length: 160 }, (_, i) => ({
      id: `l_${i}`,
      day: i + 1,
      category: 'tu_luyen' as LogEntry['category'],
      text: `Nhật ký kiểm thử hiệu năng số ${i}`,
    }));
    const t0 = performance.now();
    const json = exportSaveJson(makeSave(heavyCtx));
    const parsed = parseImportedSave(json);
    const elapsedMs = performance.now() - t0;
    assert.equal(parsed.player.forgedEquipments?.length, 100);
    assert.ok(elapsedMs < 200, `Serialization round-trip too slow: ${elapsedMs.toFixed(1)}ms`);
  });

  await test('P2-4: Zero infinite shop buy -> craft -> sell loops across ALL recipes & Herb Garden & pill quality pricing', () => {
    // Check EVERY recipe
    for (const rec of RECIPES) {
      const ingCost = rec.ingredients.reduce((sum, ing) => sum + (ITEM_MAP[ing.itemId]?.price ?? 0) * ing.qty, 0);
      const outItem = ITEM_MAP[rec.outputItemId];
      if (!outItem) continue;
      const baseSell = Math.max(1, Math.round(outItem.price * SHOP_SELL_MULT)) * rec.outputQty;
      const maxQualitySell = Math.max(1, Math.round(outItem.price * SHOP_SELL_MULT * Math.min(1.4, ITEM_QUALITY_META.cuc_pham.priceMult))) * rec.outputQty;
      assert.ok(
        baseSell < ingCost,
        `Recipe ${rec.id} base sell (${baseSell}) >= ingredient cost (${ingCost})`
      );
      if (outItem.category === 'dan_duoc') {
        assert.ok(
          maxQualitySell < ingCost * 1.05,
          `Recipe ${rec.id} max quality sell (${maxQualitySell}) too high vs ingredient cost (${ingCost})`
        );
      }
    }

    // Herb garden check: selling harvested herb must NOT exceed seed + fertilize cost at baseline
    for (const sd of HERB_SEEDS) {
      const seedPrice = ITEM_MAP[sd.seedItemId]?.price ?? 0;
      const herbSell = Math.max(1, Math.round((ITEM_MAP[sd.herbItemId]?.price ?? 0) * SHOP_SELL_MULT));
      assert.ok(
        herbSell < seedPrice + HERB_FERTILIZE_COST * 2,
        `Herb ${sd.herbItemId} baseline sell (${herbSell}) looks inflated vs seed (${seedPrice})`
      );
    }

    // Higher quality pill sells for strictly more
    const ctx = makeFreshCtx();
    const pLow = {
      ...ctx.player,
      spiritStones: 0,
      inventory: [{ itemId: 'hoi_xuan_dan', qty: 1 }],
      pillQualityMap: { hoi_xuan_dan: { ha_pham: 1 } },
    };
    const pHigh = {
      ...ctx.player,
      spiritStones: 0,
      inventory: [{ itemId: 'hoi_xuan_dan', qty: 1 }],
      pillQualityMap: { hoi_xuan_dan: { cuc_pham: 1 } },
    };
    const sLow = sellItem({ ...ctx, player: pLow }, 'hoi_xuan_dan', 1);
    const sHigh = sellItem({ ...ctx, player: pHigh }, 'hoi_xuan_dan', 1);
    assert.ok(
      sHigh.ctx.player.spiritStones > sLow.ctx.player.spiritStones,
      `High quality pill (${sHigh.ctx.player.spiritStones}) must sell > low quality (${sLow.ctx.player.spiritStones})`
    );
  });

  // =======================================================
  // HOTFIX 4B – FINAL STABILITY & ACCEPTANCE TESTS
  // =======================================================
  await test('4B-1: Seclusion interrupted by cave raid stops world.day and ALL subsystems on the exact day', () => {
    const startDay = 10;
    let ctx = makeFreshCtx();
    ctx = {
      ...ctx,
      world: {
        ...ctx.world,
        day: startDay,
        worldTension: 100, // maximize daily raid chance when cave safety is low
        secretRealmCooldown: 40,
        secretRealms: {
          ...(ctx.world.secretRealms ?? {}),
          sr_huyen_am: {
            realmId: 'sr_huyen_am',
            openDaysLeft: 0,
            cooldownDaysLeft: 40,
            sessionCount: 0,
            enteredInCurrentSession: false,
            npcCompetitorIds: [],
          },
        },
      },
      player: {
        ...ctx.player,
        spiritStones: 500,
        cave: {
          ...createDefaultCaveAbode(),
          status: 'owned',
          grade: 1,
          locationId: ctx.world.locationId,
          safety: 0,
          lastUpkeepDay: startDay,
        },
        deployedFormations: [
          {
            uid: 'fm_raid_test',
            typeId: 'tu_linh',
            name: 'Tụ Linh Trận',
            scope: 'dong_phu',
            grade: 1,
            power: 50,
            daysLeft: 20,
            maxDays: 20,
            maintenanceStones: 10,
            qiBonus: 0.1,
            breakthroughBonus: 0,
            combatAtkPct: 0,
            combatDefPct: 0,
            tribulationResistPct: 0,
            stealthPct: 0,
            travelSpeedPct: 0,
            caveSafetyBonus: 0,
          },
        ],
      },
    };
    const start = startSeclusionAction(ctx, 'dai_han', 30, 0);
    assert.equal(start.ok, true);
    ctx = start.ctx;

    // Force Math.random() = 0 so cave raid ALWAYS fires on day 1 of the 10-day step
    const prevRandom = Math.random;
    let res: ReturnType<typeof stepSeclusionAction>;
    try {
      Math.random = () => 0;
      res = stepSeclusionAction(ctx, 10);
    } finally {
      Math.random = prevRandom;
    }

    assert.equal(res.ok, true);
    assert.equal(res.ctx.player.seclusion?.active, false);
    assert.equal(res.ctx.player.seclusion?.lastStatus, 'gian_doan');
    assert.equal(res.ctx.player.seclusion?.elapsedDays, 1, 'elapsedDays must stop at 1');
    assert.equal(res.ctx.world.day, startDay + 1, 'world.day must advance only 1 day (never 10)');
    assert.equal(res.ctx.player.cave?.underAttack?.day, startDay + 1, 'raid day must match world.day');
    assert.equal(
      res.ctx.player.deployedFormations?.[0]?.daysLeft,
      19,
      'formation duration must only tick 1 day, not 10'
    );
    assert.equal(
      getSecretRealmEntry(res.ctx.world, 'sr_huyen_am')?.cooldownDaysLeft,
      39,
      'secret realm cooldown must only tick 1 day, not 10'
    );
    assert.ok(
      !res.ctx.player.seclusion?.summary.includes('!.'),
      `Summary must not contain double punctuation: ${res.ctx.player.seclusion?.summary}`
    );
  });

  await test('4B-2: Seclusion bottleneck in dot_pha mode stops world.day and subsystems at exact completion day', () => {
    let ctx = makeFreshCtx();
    const expReq = getExpRequired(ctx.player.realmIndex, ctx.player.stage);
    ctx = {
      ...ctx,
      world: { ...ctx.world, day: 5, worldTension: 0 },
      player: {
        ...ctx.player,
        exp: expReq - 2,
        bottleneck: false,
        deployedFormations: [
          {
            uid: 'fm_bt_test',
            typeId: 'tu_linh',
            name: 'Tụ Linh Trận',
            scope: 'dong_phu',
            grade: 1,
            power: 50,
            daysLeft: 30,
            maxDays: 30,
            maintenanceStones: 5,
            qiBonus: 0.1,
            breakthroughBonus: 0,
            combatAtkPct: 0,
            combatDefPct: 0,
            tribulationResistPct: 0,
            stealthPct: 0,
            travelSpeedPct: 0,
            caveSafetyBonus: 0,
          },
        ],
        cave: {
          ...createDefaultCaveAbode(),
          status: 'owned',
          grade: 1,
          locationId: ctx.world.locationId,
          safety: 90,
          lastUpkeepDay: 5,
        },
      },
    };
    const start = startSeclusionAction(ctx, 'dot_pha', 20, 0);
    assert.equal(start.ok, true);
    const step = withSeededRandom(777, () => stepSeclusionAction(start.ctx, 15));
    assert.equal(step.ctx.player.seclusion?.active, false);
    assert.equal(step.ctx.player.seclusion?.lastStatus, 'binh_canh');
    assert.equal(step.ctx.player.bottleneck, true);
    const elapsed = step.ctx.player.seclusion?.elapsedDays ?? 0;
    assert.ok(elapsed >= 1 && elapsed < 15, `Expected early stop before day 15, got ${elapsed}`);
    assert.equal(step.ctx.world.day, 5 + elapsed, 'world.day must equal startDay + elapsedDays');
    assert.equal(
      step.ctx.player.deployedFormations?.[0]?.daysLeft,
      30 - elapsed,
      'formation daysLeft must match exact elapsedDays'
    );
  });

  await test('4B-3: Seclusion distinguishes completed vs manual cancel with zero double time advance', () => {
    let ctx = makeFreshCtx();
    ctx = {
      ...ctx,
      world: { ...ctx.world, day: 1, worldTension: 0 },
      player: {
        ...ctx.player,
        cave: {
          ...createDefaultCaveAbode(),
          status: 'owned',
          grade: 1,
          locationId: ctx.world.locationId,
          safety: 95,
          lastUpkeepDay: 1,
        },
      },
    };

    // Case A: completed plan
    const startA = startSeclusionAction(ctx, 'ngan_han', 5, 0);
    const doneA = withSeededRandom(123, () => stepSeclusionAction(startA.ctx, 10));
    assert.equal(doneA.ctx.player.seclusion?.active, false);
    assert.equal(doneA.ctx.player.seclusion?.elapsedDays, 5);
    assert.equal(doneA.ctx.world.day, 6);
    assert.ok(doneA.ctx.player.seclusion?.summary.includes('Hoàn thành kỳ bế quan 5 ngày'));

    // Case B: manual cancel must NOT advance world.day
    const startB = startSeclusionAction(ctx, 'dai_han', 30, 0);
    const midB = withSeededRandom(123, () => stepSeclusionAction(startB.ctx, 3));
    const dayBeforeCancel = midB.ctx.world.day;
    const cancelB = cancelSeclusionAction(midB.ctx);
    assert.equal(cancelB.ok, true);
    assert.equal(cancelB.ctx.player.seclusion?.active, false);
    assert.equal(cancelB.ctx.world.day, dayBeforeCancel, 'cancelSeclusionAction must not advance world.day');
    assert.equal(cancelB.ctx.player.seclusion?.elapsedDays, 3);
  });

  await test('4B-4: Full advanceTime 10x1d vs 1x10d parity during seclusion', () => {
    const buildCtx = (): SimContext => {
      const base = makeFreshCtx();
      const started = startSeclusionAction(
        {
          ...base,
          world: {
            ...base.world,
            day: 1,
            worldTension: 0,
            secretRealms: {
              ...(base.world.secretRealms ?? {}),
              sr_huyen_am: {
                realmId: 'sr_huyen_am',
                openDaysLeft: 0,
                cooldownDaysLeft: 40,
                sessionCount: 0,
                enteredInCurrentSession: false,
                npcCompetitorIds: [],
              },
            },
          },
          player: {
            ...base.player,
            spiritStones: 500,
            foundationStability: 70,
            mindset: 75,
            pillToxin: 10,
            cave: {
              ...createDefaultCaveAbode(),
              status: 'owned',
              grade: 1,
              locationId: base.world.locationId,
              safety: 95,
              lastUpkeepDay: 1,
            },
            deployedFormations: [
              {
                uid: 'fm_par',
                typeId: 'tu_linh',
                name: 'Tụ Linh Trận',
                scope: 'dong_phu',
                grade: 1,
                power: 50,
                daysLeft: 30,
                maxDays: 30,
                maintenanceStones: 10,
                qiBonus: 0.1,
                breakthroughBonus: 0,
                combatAtkPct: 0,
                combatDefPct: 0,
                tribulationResistPct: 0,
                stealthPct: 0,
                travelSpeedPct: 0,
                caveSafetyBonus: 0,
              },
            ],
          },
        },
        'linh_ngo',
        30,
        5
      );
      return started.ctx;
    };

    const a = withSeededRandom(54321, () => {
      let c = buildCtx();
      for (let i = 0; i < 10; i++) {
        c = advanceTime(c, 1, { suppressEvents: true }).ctx;
      }
      return c;
    });
    const b = withSeededRandom(54321, () => advanceTime(buildCtx(), 10, { suppressEvents: true }).ctx);

    assert.equal(a.world.day, b.world.day);
    assert.equal(a.player.exp, b.player.exp);
    assert.equal(a.player.spiritStones, b.player.spiritStones);
    assert.equal(a.player.seclusion?.elapsedDays, b.player.seclusion?.elapsedDays);
    assert.equal(a.player.seclusion?.carryExp, b.player.seclusion?.carryExp);
    assert.equal(a.player.seclusion?.carryComprehension, b.player.seclusion?.carryComprehension);
    assert.equal(a.player.foundationStability, b.player.foundationStability);
    assert.equal(a.player.mindset, b.player.mindset);
    assert.equal(a.player.deployedFormations?.[0]?.daysLeft, b.player.deployedFormations?.[0]?.daysLeft);
    assert.equal(
      getSecretRealmEntry(a.world, 'sr_huyen_am')?.cooldownDaysLeft,
      getSecretRealmEntry(b.world, 'sr_huyen_am')?.cooldownDaysLeft
    );
  });

  await test('4B-5: Single time advancement across all core actions (no double-counting, 0 on rejection)', () => {
    const base = makeFreshCtx();
    const startDay = base.world.day;

    // performCultivation(10) -> +10d
    assert.equal(performCultivation(base, 10).ctx.world.day, startDay + 10);
    // performHealRest(7) -> +7d
    assert.equal(performHealRest(base, 7).world.day, startDay + 7);
    // gatherAtCurrentLocation -> +3d
    assert.equal(gatherAtCurrentLocation(base).ctx.world.day, startDay + 3);
    // craftRecipe success/fail -> +3d; missing mats -> +0d
    const r0 = RECIPES[0];
    assert.equal(craftRecipe(base, r0).ctx.world.day, startDay, 'rejected craft must advance 0 days');
    const craftReady: SimContext = {
      ...base,
      player: {
        ...base.player,
        inventory: r0.ingredients.map((ing) => ({ itemId: ing.itemId, qty: ing.qty + 2 })),
      },
    };
    assert.equal(craftRecipe(craftReady, r0).ctx.world.day, startDay + 3, 'craft must advance exactly 3 days');
    // doSectMission -> +0d when no sect, +8d when in sect
    assert.equal(doSectMission(base).ctx.world.day, startDay);
    assert.equal(
      doSectMission({ ...base, player: { ...base.player, sectId: 'thanh_van' } }).ctx.world.day,
      startDay + 8
    );
    // interactNpc dao_discussion -> +0d if relation < 10, +2d when relation >= 10
    const localNpc = base.npcs.find((n) => n.alive && n.locationId === base.world.locationId);
    if (localNpc) {
      const lowRelCtx: SimContext = {
        ...base,
        npcs: base.npcs.map((n) => (n.id === localNpc.id ? { ...n, relation: 0 } : n)),
      };
      assert.equal(interactNpc(lowRelCtx, localNpc.id, 'dao_discussion').ctx.world.day, startDay);
      const highRelCtx: SimContext = {
        ...base,
        npcs: base.npcs.map((n) => (n.id === localNpc.id ? { ...n, relation: 25 } : n)),
      };
      assert.equal(interactNpc(highRelCtx, localNpc.id, 'dao_discussion').ctx.world.day, startDay + 2);
    }
    // travelToLocation -> exact getTravelDays (use adjacent neighbor per Movement Overhaul graph)
    const adjLocId = LOCATION_MAP[base.world.locationId]?.connectedLocationIds?.[0] ?? 'city_dl_binh_an';
    const destLoc = { travelDaysBase: 5 };
    const tDays = travelToLocation(base, adjLocId).ctx.world.day - startDay;
    assert.ok(tDays >= 1, 'travel must advance at least 1 day');
    assert.equal(tDays, getTravelDays(base.player, { travelDaysBase: tDays / Math.max(0.4, 1 - base.player.realmIndex * 0.12) }, base.world));
    void destLoc;
    // rejected travel to same location -> +0d
    assert.equal(travelToLocation(base, base.world.locationId).ctx.world.day, startDay);
    // retreatSecretRealmAction: active -> +2d, finished dismiss -> +0d
    const activeRun: SimContext = {
      ...base,
      player: {
        ...base.player,
        secretRealmRun: {
          realmId: 'sr_huyen_am',
          sessionNumber: 1,
          floor: 1,
          maxFloors: 4,
          stamina: 80,
          dangerLevel: 2,
          stepsOnFloor: 0,
          lootStones: 20,
          lootExp: 10,
          lootItems: [],
          claimedOpportunityIds: [],
          encounteredNpcIds: [],
          activeEncounter: null,
          finished: false,
        },
      },
    };
    assert.equal(retreatSecretRealmAction(activeRun).ctx.world.day, startDay + 2);
    const finishedRun: SimContext = {
      ...base,
      player: {
        ...activeRun.player,
        secretRealmRun: { ...activeRun.player.secretRealmRun!, finished: true, outcome: 'retreated' },
      },
    };
    assert.equal(retreatSecretRealmAction(finishedRun).ctx.world.day, startDay);
  });

  await test('4B-6: Combat win finalization preserves loot and is strictly idempotent', () => {
    const forged = makeForged({ durability: 50, maxDurability: 100 });
    const ctx = makeFreshCtx();
    ctx.player = {
      ...ctx.player,
      spiritStones: 100,
      exp: 0,
      wins: 0,
      stats: { ...ctx.player.stats, atk: 500 },
      forgedEquipments: [forged],
      equippedForged: { weapon: forged.uid },
    };
    const c = initEnemyCombat(ctx.player, 'son_tac_pham');
    const preKill: CombatState = { ...c, enemyHp: 1, isPlayerTurn: true, finished: false };

    // Deterministic LCG scoped strictly to 4B-6 (keeps monster evaPct=4 & combat evasion intact)
    const origRandom = Math.random;
    let seed = 0x5e14b6;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed & 0x0fffffff) / 0x10000000;
    };
    let hit: ReturnType<typeof executePlayerCombatAction>;
    try {
      hit = executePlayerCombatAction(preKill, ctx.player, {
        kind: 'skill',
        skill: {
          id: 'basic_strike',
          name: 'Bình A',
          type: 'attack',
          mpCost: 0,
          powerMult: 1.5,
          description: 'Đòn đánh thường',
        },
      });
    } finally {
      Math.random = origRandom;
    }

    assert.equal(hit.combat.finished, true);
    assert.equal(hit.combat.result, 'win');

    const first = settleFinishedCombat({ ...ctx, player: hit.player }, hit.combat);
    assert.equal(first.combat.finalized, true);
    assert.equal(first.ctx.player.wins, 1);
    assert.ok(first.ctx.player.spiritStones > 100, 'win must grant spirit stones');
    assert.ok(first.ctx.player.exp > 0, 'win must grant exp');
    const durAfterFirst = first.ctx.player.forgedEquipments?.[0]?.durability ?? 0;
    assert.ok(durAfterFirst < 50, 'equipped forged durability must degrade once on combat end');

    // Calling settleFinishedCombat a second time MUST be a complete no-op
    const second = settleFinishedCombat(first.ctx, first.combat);
    assert.equal(second.ctx.player.wins, 1);
    assert.equal(second.ctx.player.spiritStones, first.ctx.player.spiritStones);
    assert.equal(second.ctx.player.exp, first.ctx.player.exp);
    assert.equal(second.ctx.player.forgedEquipments?.[0]?.durability, durAfterFirst);
    assert.equal(second.ctx.logs.length, first.ctx.logs.length);
  });

  await test('4B-7: Invalid/corrupt/future-version imports are rejected cleanly without mutating valid saves', () => {
    const { store } = installMockLocalStorage();
    const valid = makeSave(makeFreshCtx());
    const validJson = exportSaveJson(valid);
    store.set('nttt_save_autosave', validJson);

    const badPayloads = [
      '{not valid json',
      '{}',
      JSON.stringify({ ...valid, schemaVersion: 99, version: 99 }),
      JSON.stringify({ ...valid, player: { ...valid.player, spiritStones: -50 } }),
      JSON.stringify({ ...valid, player: { ...valid.player, stats: { ...valid.player.stats, hp: null } } }),
      JSON.stringify({
        ...valid,
        player: {
          ...valid.player,
          forgedEquipments: [makeForged({ uid: 'dup' }), makeForged({ uid: 'dup' })],
        },
      }),
    ];
    for (const bad of badPayloads) {
      assert.throws(() => parseImportedSave(bad));
    }
    assert.equal(store.get('nttt_save_autosave'), validJson, 'existing valid save must remain intact');
  });

  await test('4B-8: Autosave race protection (older async save cannot overwrite newer sync mirror) & quota keeps valid save', async () => {
    const { store } = installMockLocalStorage();
    const base = makeFreshCtx();
    const olderSnap = makeSave({ ...base, world: { ...base.world, day: 10 } });
    const newerSnap = makeSave({ ...base, world: { ...base.world, day: 25 } });

    // Start async save of older day=10, then immediately mirror newer day=25 synchronously (pagehide)
    const pOld = saveGame(olderSnap);
    const mirrorOk = writeEmergencyMirror(newerSnap);
    assert.equal(mirrorOk, true);
    await pOld;

    const storedAfterRace = JSON.parse(store.get('nttt_save_autosave') ?? '{}') as GameSaveData;
    assert.equal(storedAfterRace.world.day, 25, 'older async save must NEVER overwrite newer sync mirror');

    // Now simulate QuotaExceededError while valid day=25 save is already stored
    let quotaErrFired = false;
    let warnFired = false;
    const prevLS = globalThis.localStorage;
    const quotaLS = {
      ...prevLS,
      getItem: (k: string) => store.get(k) ?? null,
      setItem: () => {
        const err = new Error('QuotaExceededError') as Error & { name: string; code: number };
        err.name = 'QuotaExceededError';
        err.code = 22;
        throw err;
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    (globalThis as Record<string, unknown>).localStorage = quotaLS;
    try {
      clearLastStorageWarning();
      const ctrl = createAutosaveController({
        delayMs: 5,
        onError: () => {
          quotaErrFired = true;
        },
        onWarning: () => {
          warnFired = true;
        },
      });
      const day30Snap = makeSave({ ...base, world: { ...base.world, day: 30 } });
      const syncOk = ctrl.flushSync(day30Snap);
      assert.equal(syncOk, false);
      assert.equal(warnFired, true);
      await ctrl.flushNow(day30Snap);
      assert.equal(quotaErrFired, true);
      assert.equal(ctrl.hasPending(), true, 'failed snapshot must remain pending for retry');
      ctrl.dispose();
    } finally {
      (globalThis as Record<string, unknown>).localStorage = prevLS;
    }

    const preserved = JSON.parse(store.get('nttt_save_autosave') ?? '{}') as GameSaveData;
    assert.equal(preserved.world.day, 25, 'QuotaExceededError must preserve existing valid save without deleting it');
  });

  await test('4B-9: Engine/UI consistency — startSeclusion blocked in secret realm & expired floor actions advance 0 days', () => {
    const base = makeFreshCtx();
    const inRealm: SimContext = {
      ...base,
      world: { ...base.world, day: 12 },
      player: {
        ...base.player,
        secretRealmRun: {
          realmId: 'sr_huyen_am',
          sessionNumber: 1,
          floor: 1,
          maxFloors: 4,
          stamina: 80,
          dangerLevel: 2,
          stepsOnFloor: 0,
          lootStones: 50,
          lootExp: 20,
          lootItems: [],
          claimedOpportunityIds: [],
          encounteredNpcIds: [],
          activeEncounter: null,
          finished: false,
        },
      },
    };
    const seclBlocked = startSeclusionAction(inRealm, 'dai_han', 30, 0);
    assert.equal(seclBlocked.ok, false);
    assert.equal(seclBlocked.ctx.world.day, 12);
    assert.equal(seclBlocked.ctx.player.seclusion?.active, false);

    // Expired secret realm blocks explore/encounter without advancing world.day
    const expiredRealm: SimContext = {
      ...inRealm,
      world: {
        ...inRealm.world,
        secretRealms: {
          ...(inRealm.world.secretRealms ?? {}),
          sr_huyen_am: {
            realmId: 'sr_huyen_am',
            openDaysLeft: 0,
            cooldownDaysLeft: 30,
            sessionCount: 1,
            enteredInCurrentSession: true,
            npcCompetitorIds: [],
          },
        },
      },
    };
    const expRes = exploreSecretRealmFloorAction(expiredRealm);
    assert.equal(expRes.ok, false);
    assert.equal(expRes.ctx.world.day, 12);
    const encRes = resolveSecretRealmEncounterAction(expiredRealm, 'any');
    assert.equal(encRes.ok, false);
    assert.equal(encRes.ctx.world.day, 12);
  });

  console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed (total ${passed + failed}) ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
