import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BREAKTHROUGH_REQUIREMENT_BUNDLES,
  TRUC_CO_FOUNDATION_BUNDLES,
  getBreakthroughRequirementBundle,
} from '../src/data/breakthroughMaterialsData';
import { FOUNDATION_PATHS, MAJOR_REALM_REQUIREMENTS } from '../src/data/cultivationOverhaulData';
import { REALMS, getFullRealmName } from '../src/data/gameData';
import {
  checkFoundationPathBreakthroughReadiness,
  getCultivationProgressSummary,
  getUnifiedExpRequired,
} from '../src/engine/cultivationSystem';
import {
  addItemToInventory,
  attemptBreakthrough,
  chooseFoundationPathAction,
  countItem,
  createInitialGame,
  getBreakthroughButtonState,
  getCultivationRatePerDay,
  getExpRequired,
  performCultivation,
  type SimContext,
} from '../src/engine/simulation';
import {
  CURRENT_SCHEMA_VERSION,
  migrateSaveData,
  validateSaveData,
} from '../src/engine/storage';
import {
  BASE_DAY_DURATION_MS,
  WORLD_TIME_SPEEDS,
  WORLD_TIME_SPEED_OPTIONS,
  changeWorldTimeSpeed,
  formatGameClock,
  pauseWorldTime,
  projectWorldTimeDisplay,
  startWorldTime,
  stepOneGameDay,
  syncWorldTime,
  syncWorldTimeAsync,
} from '../src/engine/worldTime';
import type { GameSaveData, WorldTimeSpeed } from '../src/types/game';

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

function makeCtx(seed = 808080): SimContext {
  const ctx = createInitialGame({
    name: 'Lâm Phàm',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: 'song_linh_can',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
  });
  return {
    ...ctx,
    player: {
      ...ctx.player,
      age: 20,
      lifespan: 400,
      foundationStability: 88,
      mindset: 80,
    },
    world: {
      ...ctx.world,
      simRngState: seed,
    },
  };
}

function toSave(ctx: SimContext): GameSaveData {
  return {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'hotfix_test',
    label: 'Hotfix Test Save',
    savedAt: '2026-12-23T00:00:00.000Z',
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
  };
}

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

const T0 = Date.UTC(2026, 5, 1, 0, 0, 0);
const MINUTE_MS = 60 * 1000;

// =========================================================================
// GROUP A: CULTIVATION PANEL ORDER, PREVIEW & BUTTON STATE
// =========================================================================

test('A1. CultivationPanel sắp xếp đúng: 1. Tổng quan cảnh giới -> 2. Đột phá cảnh giới -> 3. Ngộ tính · Đạo tâm · Kinh mạch', () => {
  const src = readSrc('src/components/CultivationPanel.tsx');
  const idx1 = src.indexOf('1. Tổng quan cảnh giới');
  const idx2 = src.indexOf('2. Đột phá cảnh giới');
  const idx3 = src.indexOf('3. Ngộ tính · Đạo tâm · Kinh mạch');
  assert.ok(idx1 > 0 && idx2 > idx1 && idx3 > idx2, 'Strict section order 1 -> 2 -> 3 must hold');

  // Direct inline Đúc Thành Đạo Cơ lock UI must NOT exist in CultivationPanel
  assert.ok(!src.includes('lockFoundationPathOnTrucCo'), 'CultivationPanel must not import or lock Đạo Cơ directly');
  assert.ok(!src.includes('Xác lập Nhân Đạo'), 'CultivationPanel must not render inline confirm lock buttons');
  assert.ok(src.includes('Chế độ xem trước'), 'CultivationPanel keeps read-only preview switcher for Trúc Cơ');
});

test('A2. getBreakthroughButtonState phản ánh đúng trạng thái khóa, thiếu nguyên liệu, và sẵn sàng 100% Trúc Cơ', () => {
  let ctx = makeCtx();
  const reqStage1 = getExpRequired(0, 1);

  // EXP chưa đủ -> nút khóa + giải thích lý do rõ
  const lowExpState = getBreakthroughButtonState(ctx.player, ctx.world);
  assert.equal(lowExpState.basicReady, false);
  assert.equal(lowExpState.canOpenOrBreak, false);
  assert.ok(lowExpState.reason?.includes('Tu vi chưa đủ'));

  // EXP đủ ở Luyện Khí Tầng 1 (tiểu cảnh giới) -> sáng ngay, không mở popup
  ctx = { ...ctx, player: { ...ctx.player, exp: reqStage1 } };
  const minorReady = getBreakthroughButtonState(ctx.player, ctx.world);
  assert.equal(minorReady.isMajor, false);
  assert.equal(minorReady.requiresPrepModal, false);
  assert.equal(minorReady.isLit, true);
  assert.equal(minorReady.buttonLabel, 'Đột phá');

  // Luyện Khí Tầng 9 đủ EXP nhưng thiếu nguyên liệu -> mở được popup kiểm tra nhưng nút KHÔNG sáng (isLit=false)
  const reqStage9 = getExpRequired(0, 9);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      stage: 9,
      exp: reqStage9,
      spiritStones: 50,
      inventory: [],
      foundationPath: null,
    },
  };
  const lackMatState = getBreakthroughButtonState(ctx.player, ctx.world);
  assert.equal(lackMatState.isMajor, true);
  assert.equal(lackMatState.requiresPrepModal, true);
  assert.equal(lackMatState.basicReady, true);
  assert.equal(lackMatState.materialsReady, false);
  assert.equal(lackMatState.canOpenOrBreak, true);
  assert.equal(lackMatState.isLit, false);
  assert.ok(lackMatState.missingSummary.length > 0);
  assert.equal(lackMatState.buttonLabel, 'Xung kích đại cảnh giới');

  // Thêm đủ nguyên liệu cho Nhân Đạo Cơ -> isLit=true
  let readyPlayer = { ...ctx.player, spiritStones: 150 };
  readyPlayer = addItemToInventory(readyPlayer, 'truc_co_dan', 1);
  const fullReadyState = getBreakthroughButtonState(readyPlayer, ctx.world);
  assert.equal(fullReadyState.materialsReady, true);
  assert.equal(fullReadyState.isLit, true);
});

// =========================================================================
// GROUP B: FULLSCREEN BREAKTHROUGH MODAL & DETERMINISTIC TRÚC CƠ + REALMS 2..9
// =========================================================================

test('B1. Trúc Cơ Đạo Cơ tách riêng bộ nguyên liệu, khóa từng lựa chọn tới khi đủ 100%, và đột phá 100% không phụ thuộc RNG/Tâm Ma', () => {
  assert.equal(FOUNDATION_PATHS.length, 3);
  assert.ok(TRUC_CO_FOUNDATION_BUNDLES.nhan.spiritStones === 150);
  assert.ok(TRUC_CO_FOUNDATION_BUNDLES.dia.spiritStones === 280);
  assert.ok(TRUC_CO_FOUNDATION_BUNDLES.thien.spiritStones === 480);

  let ctx = makeCtx();
  const req9 = getExpRequired(0, 9);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      stage: 9,
      exp: req9,
      spiritStones: 150,
      foundationPath: null,
      foundationStability: 88,
      mindset: 80,
      karma: -60, // Normally risky for Heart Demon, must NOT affect deterministic Trúc Cơ
    },
  };
  ctx.player = addItemToInventory(ctx.player, 'truc_co_dan', 1);

  // Chỉ đủ Nhân Đạo Cơ -> Địa Đạo & Thiên Đạo bị khóa!
  const rNhan = checkFoundationPathBreakthroughReadiness(ctx.player, 'nhan');
  const rDia = checkFoundationPathBreakthroughReadiness(ctx.player, 'dia');
  const rThien = checkFoundationPathBreakthroughReadiness(ctx.player, 'thien');
  assert.equal(rNhan.ok, true);
  assert.equal(rDia.ok, false);
  assert.equal(rThien.ok, false);

  // Không thể chọn Địa Đạo nếu thiếu nguyên liệu
  const blockedDia = chooseFoundationPathAction(ctx, 'dia', { requireMaterials: true });
  assert.equal(blockedDia.ok, false);
  assert.equal(blockedDia.ctx.player.foundationPath, null);

  // Xác lập Nhân Đạo Cơ KHÔNG trừ trước Trúc Cơ Đan hay 150 LT
  const chosenNhan = chooseFoundationPathAction(ctx, 'nhan', { requireMaterials: true });
  assert.equal(chosenNhan.ok, true);
  assert.equal(chosenNhan.ctx.player.foundationPath, 'nhan');
  assert.equal(chosenNhan.ctx.player.spiritStones, 150);
  assert.equal(countItem(chosenNhan.ctx.player, 'truc_co_dan'), 1);

  // Đổi sang lựa chọn khác bị chặn vĩnh viễn
  const reChoose = chooseFoundationPathAction(chosenNhan.ctx, 'thien', { requireMaterials: true });
  assert.equal(reChoose.ok, false);

  // Đột phá Trúc Cơ tiêu hao đúng 1 lần -> 100% thành công lên Trúc Cơ Tầng 1
  const bt = attemptBreakthrough(chosenNhan.ctx);
  assert.equal(bt.status, 'success');
  assert.equal(bt.ctx.player.realmIndex, 1);
  assert.equal(bt.ctx.player.stage, 1);
  assert.equal(bt.ctx.player.spiritStones, 0);
  assert.equal(countItem(bt.ctx.player, 'truc_co_dan'), 0);
});

test('B2. BreakthroughPrepModal dùng chung cho đại cảnh giới 2..9, khóa cuộn nền đúng cách và nằm dưới ItemDetailModal', () => {
  const modalSrc = readSrc('src/components/BreakthroughPrepModal.tsx');
  const itemModalSrc = readSrc('src/components/ItemDetailModal.tsx');

  assert.ok(modalSrc.includes('CHUẨN BỊ ĐỘT PHÁ'));
  assert.ok(modalSrc.includes('getBreakthroughRequirementBundle'));
  assert.ok(modalSrc.includes('getMajorRealmRequirementChecklist'));
  assert.ok(modalSrc.includes('overscroll-contain'));
  // Scroll lock effect must only depend on [open], not inspectItemId
  assert.ok(modalSrc.includes('}, [open]);'), 'Scroll lock cleanup must not re-fire when inspectItemId toggles');
  assert.ok(modalSrc.includes('z-[60]'));
  assert.ok(itemModalSrc.includes('z-[70]'), 'ItemDetailModal must stack above BreakthroughPrepModal');

  // Verify bundles and requirements exist for every major realm 2..9
  for (let targetRealm = 2; targetRealm <= 9; targetRealm += 1) {
    const bundle = getBreakthroughRequirementBundle(targetRealm);
    assert.ok(bundle && bundle.materials.length > 0, `Bundle missing for realm ${targetRealm}`);
    assert.ok(BREAKTHROUGH_REQUIREMENT_BUNDLES[targetRealm]);
    assert.ok(MAJOR_REALM_REQUIREMENTS[targetRealm], `Major realm requirements missing for ${targetRealm}`);
  }
});

// =========================================================================
// GROUP C: OVERVIEW PANEL SYNCHRONIZATION
// =========================================================================

test('C1. OverviewPanel và CultivationPanel dùng chung getBreakthroughButtonState & requestBreakthrough', () => {
  const appSrc = readSrc('src/App.tsx');
  const overviewSrc = readSrc('src/components/OverviewPanel.tsx');
  const cultSrc = readSrc('src/components/CultivationPanel.tsx');

  assert.ok(overviewSrc.includes('getBreakthroughButtonState(player, world)'));
  assert.ok(overviewSrc.includes('onClick={onBreakthrough}'));
  assert.ok(cultSrc.includes('getBreakthroughButtonState(player, world)'));
  assert.ok(cultSrc.includes('onClick={onBreakthrough}'));
  // Both panels receive the exact same requestBreakthrough callback in App.tsx
  const overviewMatches = appSrc.match(/onBreakthrough=\{requestBreakthrough\}/g) ?? [];
  assert.equal(overviewMatches.length, 2, 'OverviewPanel and CultivationPanel must share requestBreakthrough');
});

// =========================================================================
// GROUP D: THANH TU VI TRÊN WORLD TIME (SINGLE SOURCE OF TRUTH)
// =========================================================================

test('D1. Thanh Tu Vi nằm ngay trên World Time trong CharacterStatusBar và dùng chung getCultivationProgressSummary', () => {
  const hudSrc = readSrc('src/components/ui/CharacterStatusBar.tsx');
  const idxTuVi = hudSrc.indexOf('aria-label="Thanh Tu Vi"');
  const idxWorld = hudSrc.indexOf('Row 3: World Time Control Strip');
  assert.ok(idxTuVi > 0 && idxWorld > idxTuVi, 'Thanh Tu Vi must appear strictly above World Time');

  // Normal stage percentage
  const base = makeCtx();
  const s1 = getCultivationProgressSummary(base.player);
  assert.equal(s1.expRequired, getUnifiedExpRequired(0, 1));
  assert.equal(s1.isPeakReady, false);
  assert.equal(s1.isAscensionMax, false);

  // Peak ready (stage 9, realmIndex < 9, exp >= req) -> Đỉnh Phong state
  const peakReq = getUnifiedExpRequired(2, 9);
  const peakSummary = getCultivationProgressSummary({
    ...base.player,
    realmIndex: 2,
    stage: 9,
    exp: peakReq,
  });
  assert.equal(peakSummary.isPeakReady, true);
  assert.equal(peakSummary.isAscensionMax, false);

  // Ascension max (realmIndex 9, stage 9, exp >= req) -> Đăng Tiên Viên Mãn
  const ascReq = getUnifiedExpRequired(9, 9);
  const ascSummary = getCultivationProgressSummary({
    ...base.player,
    realmIndex: 9,
    stage: 9,
    exp: ascReq,
  });
  assert.equal(ascSummary.isAscensionMax, true);
  assert.equal(ascSummary.fullRealmName, getFullRealmName(9, 9));
});

// =========================================================================
// GROUP E: WORLD TIME 72x (5 REAL MINUTES PER GAME DAY) & SIMULATION PARITY
// =========================================================================

test('E1. Danh sách tốc độ giữ nguyên 0.25x..8x, mở rộng tới 72x, và 72x = 5 phút thực tế / 1 ngày game', () => {
  assert.deepEqual(
    [...WORLD_TIME_SPEEDS],
    [0.25, 0.5, 1, 2, 4, 8, 12, 18, 24, 36, 48, 60, 72]
  );
  assert.equal(BASE_DAY_DURATION_MS / 72, 5 * MINUTE_MS);
  const opt72 = WORLD_TIME_SPEED_OPTIONS.find((o) => o.speed === 72);
  assert.equal(opt72?.realPerGameDay, '5 phút');

  let ctx = startWorldTime(makeCtx(), T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 72, T0).ctx;

  // 2m30s at 72x -> 0.5 day (12:00:00)
  const half = syncWorldTime(ctx, T0 + 2.5 * MINUTE_MS);
  assert.equal(half.daysAdvanced, 0);
  assert.equal(half.ctx.world.day, 1);
  assert.equal(formatGameClock(half.ctx.world.worldTime?.fractionalDayProgress ?? 0), '12:00:00');

  // 5m00s at 72x -> exact +1 day
  const oneDay = syncWorldTime(half.ctx, T0 + 5 * MINUTE_MS);
  assert.equal(oneDay.daysAdvanced, 1);
  assert.equal(oneDay.ctx.world.day, 2);
  assert.equal(formatGameClock(oneDay.ctx.world.worldTime?.fractionalDayProgress ?? 0), '00:00:00');

  // 10m00s from T0 -> +2 days
  const twoDays = syncWorldTime(ctx, T0 + 10 * MINUTE_MS);
  assert.equal(twoDays.daysAdvanced, 2);
  assert.equal(twoDays.ctx.world.day, 3);

  // Project display matches clock without mutating
  const projected = projectWorldTimeDisplay(ctx.world.day, ctx.world.worldTime, T0 + 2.5 * MINUTE_MS, false);
  assert.equal(projected.day, 1);
  assert.equal(projected.clockText, '12:00:00');
});

test('E2. 72x không nhân hệ số Tu Vi / thưởng hoạt động và mô phỏng nhiều chunk khớp 100% từng ngày', () => {
  const base1x = changeWorldTimeSpeed(makeCtx(424242), 1, T0).ctx;
  const base72x = changeWorldTimeSpeed(makeCtx(424242), 72, T0).ctx;

  // Cultivation rate must NOT depend on worldTime speedMultiplier
  assert.equal(
    getCultivationRatePerDay(base1x.player, base1x.world),
    getCultivationRatePerDay(base72x.player, base72x.world)
  );

  // Syncing 24h at 72x (= 288 game days) in 1 jump vs 12 x 2h steps produces identical simulation state
  const origRandom = Math.random;
  Math.random = () => 0.5;
  try {
    const c1 = performCultivation(base1x, 10);
    const c72 = performCultivation(base72x, 10);
    assert.equal(c1.gained, c72.gained);
  } finally {
    Math.random = origRandom;
  }

  let runningSingle = startWorldTime(base72x, T0).ctx;
  const singleJump = syncWorldTime(runningSingle, T0 + 24 * 60 * MINUTE_MS);
  assert.equal(singleJump.daysAdvanced, 288);

  let runningStepped = startWorldTime(base72x, T0).ctx;
  for (let i = 1; i <= 12; i += 1) {
    runningStepped = syncWorldTime(runningStepped, T0 + i * 2 * 60 * MINUTE_MS).ctx;
  }
  assert.equal(runningStepped.world.day, singleJump.ctx.world.day);
  assert.equal(runningStepped.world.simRngState, singleJump.ctx.world.simRngState);
  assert.equal(runningStepped.npcs.length, singleJump.ctx.npcs.length);
  for (let i = 0; i < runningStepped.npcs.length; i += 1) {
    assert.equal(runningStepped.npcs[i].exp, singleJump.ctx.npcs[i].exp);
    assert.equal(runningStepped.npcs[i].locationId, singleJump.ctx.npcs[i].locationId);
  }
});

await asyncTest('E3. Save/load giữ speedMultiplier=72, schema=5, và syncWorldTimeAsync ổn định với 72x', async () => {
  let ctx = startWorldTime(makeCtx(919191), T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 72, T0).ctx;
  // Advance 2m30s (0.5 day fractional progress) then save
  ctx = syncWorldTime(ctx, T0 + 2.5 * MINUTE_MS).ctx;
  const saved = toSave(ctx);
  assert.equal(validateSaveData(saved), true);
  const migrated = migrateSaveData(saved);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.world.worldTime?.speedMultiplier, 72);
  assert.equal(migrated.world.worldTime?.running, true);
  assert.ok(Math.abs((migrated.world.worldTime?.fractionalDayProgress ?? 0) - 0.5) < 1e-9);

  // Resume +400 game days later (= 2000 real minutes at 72x)
  const resumedCtx: SimContext = {
    player: migrated.player,
    world: migrated.world,
    npcs: migrated.npcs,
    quests: migrated.quests,
    logs: migrated.logs,
    gameOverReason: migrated.gameOverReason,
    endingType: migrated.endingType,
  };
  const asyncSync = await syncWorldTimeAsync(resumedCtx, T0 + 2.5 * MINUTE_MS + 400 * 5 * MINUTE_MS, {
    daysPerSlice: 120,
    yieldFn: async () => Promise.resolve(),
  });
  assert.equal(asyncSync.daysAdvanced, 400);
  assert.equal(asyncSync.ctx.world.day, 401);

  // Step 1 day preserves 72x & running state, pause cleanly halts
  const stepped = stepOneGameDay(asyncSync.ctx, T0 + 2.5 * MINUTE_MS + 400 * 5 * MINUTE_MS);
  assert.equal(stepped.ok, true);
  assert.equal(stepped.ctx.world.day, 402);
  assert.equal(stepped.ctx.world.worldTime?.speedMultiplier, 72);
  assert.equal(stepped.ctx.world.worldTime?.running, true);

  const paused = pauseWorldTime(stepped.ctx, T0 + 2.5 * MINUTE_MS + 400 * 5 * MINUTE_MS, 'manual');
  assert.equal(paused.ctx.world.worldTime?.running, false);
  assert.equal(paused.ctx.world.worldTime?.speedMultiplier, 72);

  // Verify old Speed type coverage compiles cleanly
  const allSpeeds: WorldTimeSpeed[] = [...WORLD_TIME_SPEEDS];
  assert.equal(allSpeeds.includes(72), true);
});

console.log(`\nHotfix UI/UX & World Time 72x Tests Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
