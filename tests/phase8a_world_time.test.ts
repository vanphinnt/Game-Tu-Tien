import assert from 'node:assert/strict';
import {
  advanceTime,
  createInitialGame,
  initEnemyCombat,
  startSeclusionAction,
  type SimContext,
} from '../src/engine/simulation';
import {
  CURRENT_SCHEMA_VERSION,
  migrateSaveData,
  validateSaveData,
} from '../src/engine/storage';
import {
  BASE_DAY_DURATION_MS,
  MAX_OFFLINE_SIMULATION_DAYS,
  WORLD_TIME_SPEEDS,
  changeWorldTimeSpeed,
  createDefaultWorldTimeState,
  formatGameClock,
  normalizeWorldTimeState,
  pauseWorldTime,
  pauseWorldTimeIfNeeded,
  projectWorldTimeDisplay,
  startWorldTime,
  syncWorldTime,
  syncWorldTimeAsync,
} from '../src/engine/worldTime';
import type { ActiveEventModal, GameSaveData, WorldTimeSpeed } from '../src/types/game';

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

async function asyncTest(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error(err);
  }
}

function makeCtx(overrides?: Partial<SimContext>): SimContext {
  const base = createInitialGame({
    name: 'Lục Minh',
    gender: 'Nam',
    age: 18,
    spiritRootId: 'kim',
    originId: 'han_mon',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
    bonusStats: { atk: 2, def: 1 },
  });
  return { ...base, ...overrides };
}

function makeSaveFromCtx(ctx: SimContext, schemaVersion = CURRENT_SCHEMA_VERSION): GameSaveData {
  return {
    version: schemaVersion,
    schemaVersion,
    saveId: 'autosave',
    label: 'Tự động lưu',
    savedAt: '2026-12-22T00:00:00.000Z',
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
  };
}

const T0 = 1_766_400_000_000; // Fixed fake Unix epoch timestamp (ms)
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

test('1. Bắt đầu và tạm dừng thời gian, tôn trọng trạng thái chặn', () => {
  let ctx = makeCtx();
  assert.equal(ctx.world.worldTime?.running, false);
  assert.equal(ctx.world.worldTime?.speedMultiplier, 1);

  const started = startWorldTime(ctx, T0);
  assert.equal(started.ok, true);
  assert.equal(started.ctx.world.worldTime?.running, true);
  assert.equal(started.ctx.world.worldTime?.lastProcessedAt, T0);

  // Advance 3 hours (0.5 day at 1x) then pause -> flushes fractional progress
  const paused = pauseWorldTime(started.ctx, T0 + 3 * HOUR_MS, 'manual');
  assert.equal(paused.ok, true);
  assert.equal(paused.ctx.world.worldTime?.running, false);
  assert.equal(paused.ctx.world.worldTime?.pausedReason, 'manual');
  assert.equal(paused.ctx.world.day, 1);
  assert.ok(Math.abs((paused.ctx.world.worldTime?.fractionalDayProgress ?? 0) - 0.5) < 1e-9);
  assert.equal(formatGameClock(paused.ctx.world.worldTime?.fractionalDayProgress ?? 0), '12:00:00');

  // Cannot start while in combat, event modal, heart demon, or game over
  const combat = initEnemyCombat(paused.ctx.player, 'hoa_xa');
  const blockedCombat = startWorldTime(paused.ctx, T0 + 4 * HOUR_MS, { combat });
  assert.equal(blockedCombat.ok, false);
  assert.equal(blockedCombat.blockedReason, 'combat');
  assert.equal(blockedCombat.ctx.world.worldTime?.running, false);

  const dummyEvent: ActiveEventModal = {
    eventId: 'evt_test',
    category: 'co_duyen',
    title: 'Kỳ ngộ thử nghiệm',
    description: 'Đang chờ lựa chọn',
    choices: [{ id: 'c1', label: 'Tiếp tục', hint: 'Test' }],
  };
  const blockedEvent = startWorldTime(paused.ctx, T0 + 4 * HOUR_MS, { activeEvent: dummyEvent });
  assert.equal(blockedEvent.ok, false);
  assert.equal(blockedEvent.blockedReason, 'event');

  const demonCtx: SimContext = {
    ...paused.ctx,
    player: {
      ...paused.ctx.player,
      activeHeartDemon: {
        id: 'hd_test',
        title: 'Tâm ma',
        source: 'be_quan',
        description: 'Thức hải dao động',
        severity: 1,
        choices: [{ id: 'a', label: 'Trấn áp', hint: '', mode: 'mindset' }],
      },
    },
  };
  const blockedDemon = startWorldTime(demonCtx, T0 + 4 * HOUR_MS);
  assert.equal(blockedDemon.ok, false);
  assert.equal(blockedDemon.blockedReason, 'heart_demon');

  const deadCtx: SimContext = {
    ...paused.ctx,
    gameOverReason: 'Hết thọ nguyên',
    endingType: 'lifespan',
  };
  const blockedDead = startWorldTime(deadCtx, T0 + 4 * HOUR_MS);
  assert.equal(blockedDead.ok, false);
  assert.equal(blockedDead.blockedReason, 'game_over');
});

test('2. Tính đúng ngày và HH:mm:ss ở tất cả 13 mức tốc độ (0.25x..72x)', () => {
  const expectedAfterSixHours: Record<WorldTimeSpeed, { days: number; clock: string }> = {
    0.25: { days: 0, clock: '06:00:00' }, // 6h * 0.25 / 6h = 0.25 day
    0.5: { days: 0, clock: '12:00:00' },  // 6h * 0.5 / 6h = 0.5 day
    1: { days: 1, clock: '00:00:00' },    // 6h * 1 / 6h = 1 day
    2: { days: 2, clock: '00:00:00' },    // 6h * 2 / 6h = 2 days
    4: { days: 4, clock: '00:00:00' },    // 6h * 4 / 6h = 4 days
    8: { days: 8, clock: '00:00:00' },    // 6h * 8 / 6h = 8 days
    12: { days: 12, clock: '00:00:00' },
    18: { days: 18, clock: '00:00:00' },
    24: { days: 24, clock: '00:00:00' },
    36: { days: 36, clock: '00:00:00' },
    48: { days: 48, clock: '00:00:00' },
    60: { days: 60, clock: '00:00:00' },
    72: { days: 72, clock: '00:00:00' },  // 6h * 72 / 6h = 72 days (1 game day / 5 real minutes)
  };

  for (const speed of WORLD_TIME_SPEEDS) {
    let ctx = makeCtx();
    ctx = startWorldTime(ctx, T0).ctx;
    ctx = changeWorldTimeSpeed(ctx, speed, T0).ctx;
    const synced = syncWorldTime(ctx, T0 + BASE_DAY_DURATION_MS);
    const exp = expectedAfterSixHours[speed];
    assert.equal(synced.daysAdvanced, exp.days, `speed ${speed}x daysAdvanced`);
    assert.equal(synced.ctx.world.day, 1 + exp.days, `speed ${speed}x world.day`);
    assert.equal(
      formatGameClock(synced.ctx.world.worldTime?.fractionalDayProgress ?? 0),
      exp.clock,
      `speed ${speed}x clock`
    );
  }

  // Also test 8x fractional clock after 22 minutes 30 seconds (= 0.5 day at 8x -> 12:00:00)
  let ctx8 = startWorldTime(makeCtx(), T0).ctx;
  ctx8 = changeWorldTimeSpeed(ctx8, 8, T0).ctx;
  const halfDay8x = syncWorldTime(ctx8, T0 + 22 * MINUTE_MS + 30_000);
  assert.equal(halfDay8x.daysAdvanced, 0);
  assert.equal(formatGameClock(halfDay8x.ctx.world.worldTime?.fractionalDayProgress ?? 0), '12:00:00');
  assert.equal(formatGameClock(0.9999999), '23:59:59');
});

test('3. Đổi tốc độ giữa chừng giữ nguyên phần lẻ và không tính trùng', () => {
  // Run 3 hours at 1x -> 0.5 day (12:00:00). Switch to 4x, then run 45 real minutes -> +0.5 day = 1 full day!
  let ctx = startWorldTime(makeCtx(), T0).ctx;
  const tSwitch = T0 + 3 * HOUR_MS;
  const switched = changeWorldTimeSpeed(ctx, 4, tSwitch);
  assert.equal(switched.ctx.world.day, 1);
  assert.equal(switched.ctx.world.worldTime?.speedMultiplier, 4);
  assert.ok(Math.abs((switched.ctx.world.worldTime?.fractionalDayProgress ?? 0) - 0.5) < 1e-9);
  assert.equal(switched.ctx.world.worldTime?.lastProcessedAt, tSwitch);

  const after = syncWorldTime(switched.ctx, tSwitch + 45 * MINUTE_MS);
  assert.equal(after.daysAdvanced, 1);
  assert.equal(after.ctx.world.day, 2);
  assert.ok((after.ctx.world.worldTime?.fractionalDayProgress ?? 1) < 1e-9);
  assert.equal(formatGameClock(after.ctx.world.worldTime?.fractionalDayProgress ?? 0), '00:00:00');
});

test('4. Cộng dồn fractionalDayProgress qua nhiều tick ngắn và chu kỳ pause/resume', () => {
  let ctx = startWorldTime(makeCtx(), T0).ctx;

  // Tick 1: +2h at 1x (1/3 day = 08:00:00)
  ctx = syncWorldTime(ctx, T0 + 2 * HOUR_MS).ctx;
  assert.equal(ctx.world.day, 1);
  assert.equal(formatGameClock(ctx.world.worldTime?.fractionalDayProgress ?? 0), '08:00:00');

  // Tick 2: +2h at 1x (2/3 day = 16:00:00)
  ctx = syncWorldTime(ctx, T0 + 4 * HOUR_MS).ctx;
  assert.equal(ctx.world.day, 1);
  assert.equal(formatGameClock(ctx.world.worldTime?.fractionalDayProgress ?? 0), '16:00:00');

  // Pause at T0 + 4h, leave paused for 48 real hours (must NOT add time!)
  ctx = pauseWorldTime(ctx, T0 + 4 * HOUR_MS, 'manual').ctx;
  const pausedDay = ctx.world.day;
  const resumeAt = T0 + 52 * HOUR_MS;
  ctx = startWorldTime(ctx, resumeAt).ctx;
  assert.equal(ctx.world.day, pausedDay);
  assert.equal(formatGameClock(ctx.world.worldTime?.fractionalDayProgress ?? 0), '16:00:00');

  // Tick 3: +2h after resume -> crosses full day boundary (1 + 0 = day 2, 00:00:00)
  const finalSync = syncWorldTime(ctx, resumeAt + 2 * HOUR_MS);
  assert.equal(finalSync.daysAdvanced, 1);
  assert.equal(finalSync.ctx.world.day, 2);
  assert.equal(formatGameClock(finalSync.ctx.world.worldTime?.fractionalDayProgress ?? 0), '00:00:00');
});

test('5. Đóng game và mở lại (running=true bù ngày; running=false giữ nguyên)', () => {
  // Case A: running = true, offline for 24 real hours at 1x (= 4 game days)
  let runningCtx = startWorldTime(makeCtx(), T0).ctx;
  const savedRunning = migrateSaveData(makeSaveFromCtx(runningCtx));
  const reopenedAt = T0 + 24 * HOUR_MS;
  const loadedRunningCtx: SimContext = {
    player: savedRunning.player,
    world: savedRunning.world,
    npcs: savedRunning.npcs,
    quests: savedRunning.quests,
    logs: savedRunning.logs,
    gameOverReason: savedRunning.gameOverReason,
    endingType: savedRunning.endingType,
  };
  const syncA = syncWorldTime(loadedRunningCtx, reopenedAt);
  assert.equal(syncA.daysAdvanced, 4);
  assert.equal(syncA.ctx.world.day, 5);
  assert.equal(syncA.ctx.world.worldTime?.lastProcessedAt, reopenedAt);
  // Compare with direct advanceTime to confirm engine consistency
  const baseline = advanceTime(makeCtx(), 4, { suppressEvents: true }).ctx;
  assert.equal(syncA.ctx.world.day, baseline.world.day);

  // Case B: running = false, offline for 24 real hours -> 0 days advanced
  const pausedCtx = pauseWorldTime(runningCtx, T0 + 1 * HOUR_MS, 'manual').ctx;
  const savedPaused = migrateSaveData(makeSaveFromCtx(pausedCtx));
  const loadedPausedCtx: SimContext = {
    player: savedPaused.player,
    world: savedPaused.world,
    npcs: savedPaused.npcs,
    quests: savedPaused.quests,
    logs: savedPaused.logs,
    gameOverReason: savedPaused.gameOverReason,
    endingType: savedPaused.endingType,
  };
  const syncB = syncWorldTime(loadedPausedCtx, T0 + 25 * HOUR_MS);
  assert.equal(syncB.daysAdvanced, 0);
  assert.equal(syncB.ctx.world.day, pausedCtx.world.day);
  assert.equal(syncB.ctx.world.worldTime?.running, false);
});

test('6. Tải save cũ chưa có worldTime -> mặc định tạm dừng, 1x, không tự chạy', () => {
  const ctx = makeCtx();
  const legacySave = makeSaveFromCtx(ctx, 5);
  delete (legacySave.world as unknown as Record<string, unknown>).worldTime;
  assert.equal(validateSaveData(legacySave), true);

  const migrated = migrateSaveData(legacySave);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.ok(migrated.world.worldTime);
  assert.equal(migrated.world.worldTime?.running, false);
  assert.equal(migrated.world.worldTime?.speedMultiplier, 1);
  assert.equal(migrated.world.worldTime?.fractionalDayProgress, 0);
  assert.equal(migrated.world.worldTime?.lastProcessedAt, 0);
  assert.equal(migrated.world.day, 1);

  // Also check v4 legacy save without worldTime
  const v4Save = makeSaveFromCtx(ctx, 4);
  delete (v4Save.world as unknown as Record<string, unknown>).worldTime;
  const migratedV4 = migrateSaveData(v4Save);
  assert.equal(migratedV4.world.worldTime?.running, false);
  assert.equal(migratedV4.world.worldTime?.speedMultiplier, 1);
});

test('7. Gọi sync nhiều lần cùng thời điểm hoặc liên tiếp không cộng trùng thời gian', () => {
  const ctx = startWorldTime(makeCtx(), T0).ctx;
  const t1 = T0 + 12 * HOUR_MS; // 2 days at 1x

  const first = syncWorldTime(ctx, t1);
  assert.equal(first.daysAdvanced, 2);
  assert.equal(first.ctx.world.day, 3);

  const secondSameTs = syncWorldTime(first.ctx, t1);
  assert.equal(secondSameTs.daysAdvanced, 0);
  assert.equal(secondSameTs.ctx.world.day, 3);

  const thirdSameTs = syncWorldTime(secondSameTs.ctx, t1);
  assert.equal(thirdSameTs.daysAdvanced, 0);
  assert.equal(thirdSameTs.ctx.world.day, 3);

  // Sub-millisecond projectWorldTimeDisplay matches fractional clock cleanly
  const projected = projectWorldTimeDisplay(
    first.ctx.world.day,
    first.ctx.world.worldTime,
    t1 + 3 * HOUR_MS
  );
  assert.equal(projected.day, 3);
  assert.equal(projected.clockText, '12:00:00');
});

test('8. Đồng hồ hệ thống bị lùi (now < lastProcessedAt) không trừ ngày và cảnh báo an toàn', () => {
  let ctx = startWorldTime(makeCtx(), T0).ctx;
  ctx = syncWorldTime(ctx, T0 + 9 * HOUR_MS).ctx; // day 2, fractional = 0.5
  assert.equal(ctx.world.day, 2);
  const savedFrac = ctx.world.worldTime?.fractionalDayProgress ?? 0;
  assert.ok(Math.abs(savedFrac - 0.5) < 1e-9);

  // System clock jumps backwards by 24 hours
  const backwardsTs = T0 - 15 * HOUR_MS;
  const anomaly = syncWorldTime(ctx, backwardsTs);
  assert.equal(anomaly.clockMovedBackward, true);
  assert.equal(anomaly.daysAdvanced, 0);
  assert.equal(anomaly.ctx.world.day, 2);
  assert.ok(Math.abs((anomaly.ctx.world.worldTime?.fractionalDayProgress ?? 0) - 0.5) < 1e-9);
  assert.equal(anomaly.ctx.world.worldTime?.lastProcessedAt, backwardsTs);
  assert.ok(typeof anomaly.warning === 'string' && anomaly.warning.length > 0);
});

test('9. Tự động tạm dừng khi vào trận chiến (flush trước khi pause)', () => {
  let ctx = startWorldTime(makeCtx(), T0).ctx;
  const combat = initEnemyCombat(ctx.player, 'hoa_xa');

  // Player enters combat 9 real hours later (= 1.5 days at 1x)
  const res = pauseWorldTimeIfNeeded(ctx, T0 + 9 * HOUR_MS, { combat });
  assert.equal(res.ctx.world.day, 2);
  assert.equal(formatGameClock(res.ctx.world.worldTime?.fractionalDayProgress ?? 0), '12:00:00');
  assert.equal(res.ctx.world.worldTime?.running, false);
  assert.equal(res.ctx.world.worldTime?.pausedReason, 'combat');

  // While fighting for another 12 real hours, sync must not advance
  const whileCombat = syncWorldTime(res.ctx, T0 + 21 * HOUR_MS, { combat });
  assert.equal(whileCombat.daysAdvanced, 0);
  assert.equal(whileCombat.ctx.world.day, 2);
});

test('10. Tự động tạm dừng khi có Random Event modal hoặc Tâm Ma', () => {
  const ctx = startWorldTime(makeCtx(), T0).ctx;
  const evt: ActiveEventModal = {
    eventId: 'evt_pause',
    category: 'co_duyen',
    title: 'Động phủ cổ tu',
    description: 'Phát hiện cửa đá khép hờ',
    choices: [{ id: 'open', label: 'Mở cửa', hint: 'Thăm dò' }],
  };

  const evtPause = pauseWorldTimeIfNeeded(ctx, T0 + 6 * HOUR_MS, { activeEvent: evt });
  assert.equal(evtPause.ctx.world.day, 2);
  assert.equal(evtPause.ctx.world.worldTime?.running, false);
  assert.equal(evtPause.ctx.world.worldTime?.pausedReason, 'event');

  // Heart demon triggers after 3 hours running (= 0.5 day = 12:00:00 at 1x) -> flush 3h and auto-pause
  const runningCtx = startWorldTime(makeCtx(), T0).ctx;
  const demonTriggerPause = pauseWorldTimeIfNeeded(runningCtx, T0 + 3 * HOUR_MS, {
    blockers: { hasHeartDemon: true },
  });
  assert.equal(demonTriggerPause.ctx.world.worldTime?.running, false);
  assert.equal(demonTriggerPause.ctx.world.worldTime?.pausedReason, 'heart_demon');
  assert.equal(formatGameClock(demonTriggerPause.ctx.world.worldTime?.fractionalDayProgress ?? 0), '12:00:00');

  // If a save already has activeHeartDemon while marked running, sync must NOT advance past it
  const alreadyDemonCtx: SimContext = {
    ...startWorldTime(makeCtx(), T0).ctx,
    player: {
      ...makeCtx().player,
      activeHeartDemon: {
        id: 'hd_1',
        title: 'Tâm ma thử thách',
        source: 'dot_pha',
        description: 'Thức hải dậy sóng',
        severity: 2,
        choices: [{ id: 'calm', label: 'Tĩnh tâm', hint: '', mode: 'mindset' }],
      },
    },
  };
  const blockedSync = syncWorldTime(alreadyDemonCtx, T0 + 12 * HOUR_MS);
  assert.equal(blockedSync.daysAdvanced, 0);
  assert.equal(blockedSync.stoppedReason, 'heart_demon');
  assert.equal(blockedSync.ctx.world.worldTime?.running, false);
});

test('11. Nhân vật chết do hết thọ nguyên khi offline dừng đúng thời điểm chết', () => {
  // Set player age = 83, lifespan = 85 -> 2 game years (720 days) left before reaching 85
  let ctx = makeCtx();
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      age: 83,
      lifespan: 85,
    },
  };
  ctx = startWorldTime(ctx, T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 8, T0).ctx;

  // Simulate 1,500 game days offline at 8x (= 1500 * 45 minutes) -> well past lifespan
  const hugeElapsedMs = 1500 * 45 * MINUTE_MS;
  const syncRes = syncWorldTime(ctx, T0 + hugeElapsedMs);

  assert.equal(syncRes.stoppedReason, 'game_over');
  assert.ok(syncRes.ctx.gameOverReason);
  assert.equal(syncRes.ctx.endingType, 'lifespan');
  assert.equal(syncRes.ctx.player.age, 85);
  // Must stop right on the year boundary day when age hit 85 (day 1 + 720 = 721), NOT 1501!
  assert.equal(syncRes.ctx.world.day, 721);
  assert.equal(syncRes.daysAdvanced, 720);
  assert.equal(syncRes.ctx.world.worldTime?.running, false);
  assert.equal(syncRes.ctx.world.worldTime?.pausedReason, 'game_over');

  // Calling sync again later must NEVER advance past death
  const afterDeath = syncWorldTime(syncRes.ctx, T0 + hugeElapsedMs + 100 * HOUR_MS);
  assert.equal(afterDeath.daysAdvanced, 0);
  assert.equal(afterDeath.ctx.world.day, 721);
});

await asyncTest('12. Bù thời gian lớn (hàng trăm/nghìn ngày), bế quan từng ngày & async chunking', async () => {
  // Part A: Large offline catch-up with long-lived cultivator (lifespan = 500) over 1,200 game days
  let ctx = makeCtx();
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      age: 20,
      lifespan: 500,
    },
  };
  ctx = startWorldTime(ctx, T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 8, T0).ctx;

  const targetDays = 1200;
  const elapsedMs = targetDays * 45 * MINUTE_MS;
  const asyncRes = await syncWorldTimeAsync(ctx, T0 + elapsedMs, {
    daysPerSlice: 240,
    yieldFn: async () => Promise.resolve(),
  });
  assert.equal(asyncRes.daysAdvanced, targetDays);
  assert.equal(asyncRes.ctx.world.day, 1 + targetDays);
  assert.equal(asyncRes.ctx.player.age, 20 + Math.floor(targetDays / 360));
  assert.equal(asyncRes.ctx.world.worldTime?.running, true);
  assert.equal(asyncRes.ctx.gameOverReason, null);

  // Part B: Seclusion transition mid-offline sync (5-day seclusion + 10 remaining days = 15 total)
  let seclCtx = makeCtx();
  seclCtx = {
    ...seclCtx,
    player: {
      ...seclCtx.player,
      age: 20,
      lifespan: 200,
      spiritStones: 500,
      mindset: 95,
      foundationStability: 95,
    },
  };
  const seclStart = startSeclusionAction(seclCtx, 'ngan_han', 5, 0);
  assert.equal(seclStart.ok, true);
  seclCtx = startWorldTime(seclStart.ctx, T0).ctx;
  seclCtx = changeWorldTimeSpeed(seclCtx, 8, T0).ctx;

  const seclSync = syncWorldTime(seclCtx, T0 + 15 * 45 * MINUTE_MS);
  assert.equal(seclSync.daysAdvanced, 15);
  assert.equal(seclSync.ctx.world.day, 16);
  assert.equal(seclSync.ctx.player.seclusion?.active, false);

  // Part C: Extreme future clock jump clamp protection
  const extremeCtx = startWorldTime(
    {
      ...makeCtx(),
      player: { ...makeCtx().player, age: 20, lifespan: 100_000 },
    },
    T0
  ).ctx;
  const clamped = syncWorldTime(
    extremeCtx,
    T0 + (MAX_OFFLINE_SIMULATION_DAYS + 500) * BASE_DAY_DURATION_MS
  );
  assert.equal(clamped.clampedLargeGap, true);
  assert.equal(clamped.daysAdvanced, MAX_OFFLINE_SIMULATION_DAYS);
  assert.ok(clamped.warning);

  // Sanity check defaults
  const def = createDefaultWorldTimeState(0);
  assert.deepEqual(normalizeWorldTimeState(undefined), def);
});

console.log(`\nPhase 8A World Time Tests Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
