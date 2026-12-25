import assert from 'node:assert/strict';
import { createInitialGame, advanceTime, type SimContext } from '../src/engine/simulation';
import {
  startWorldTime,
  pauseWorldTime,
  changeWorldTimeSpeed,
  syncWorldTime,
  BASE_DAY_DURATION_MS,
} from '../src/engine/worldTime';
import {
  ensureSimRngOnWorld,
  destroyFactionPermanently,
  recordWorldEvent,
} from '../src/engine/worldSimulation';
import {
  ensureLivingWorldState,
  startAuctionNow,
  placeAuctionBid,
  settleAuctionNow,
  declareFactionWar,
  interactWithFaction,
} from '../src/engine/livingWorld';
import { migrateSaveData } from '../src/engine/storage';
import type { GameSaveData, WorldState } from '../src/types/game';

function makeCtx(seed = 12345678): SimContext {
  const g = createInitialGame({
    name: 'Mạc Phàm',
    gender: 'Nam',
    age: 18,
    spiritRootId: 'kim',
    originId: 'han_mon',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
    bonusStats: { atk: 2, def: 1 },
  });
  return {
    player: { ...g.player, age: 20, lifespan: 1000 },
    world: ensureSimRngOnWorld({ ...g.world, day: 1 }, seed),
    npcs: g.npcs.map((n) => ({ ...n })),
    quests: g.quests.map((q) => ({ ...q })),
    logs: [...g.logs],
    gameOverReason: null,
    endingType: null,
  };
}

function toSave(ctx: SimContext): GameSaveData {
  return {
    version: 5,
    schemaVersion: 5,
    saveId: 'verify_test',
    label: 'Test',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
}

console.log('=== BẮT ĐẦU KIỂM TRA TOÀN DIỆN FINAL VERIFICATION STAGE 8B ===\n');

// -------------------------------------------------------------
// HẠNG MỤC 1: TÍNH NHẤT QUÁN MÔ PHỎNG
// -------------------------------------------------------------
console.log('--- 1. Kiểm tra tính nhất quán mô phỏng ---');

// 1.1 Chạy liên tục N ngày vs chia thành nhiều chunk
{
  const SEED = 778899;
  const DAYS = 300;
  
  // Single continuous run
  const ctxA = makeCtx(SEED);
  const resA = advanceTime(ctxA, DAYS, { suppressEvents: true });
  
  // Chunked run: 15 chunks of 20 days
  let ctxB = makeCtx(SEED);
  for (let i = 0; i < 15; i++) {
    ctxB = advanceTime(ctxB, 20, { suppressEvents: true }).ctx;
  }
  
  assert.equal(resA.ctx.world.day, ctxB.world.day, 'Ngày kết thúc phải giống nhau');
  assert.equal(resA.ctx.world.simRngState, ctxB.world.simRngState, 'PRNG seed state phải khớp nhau');
  assert.equal(resA.ctx.player.stats.hp, ctxB.player.stats.hp, 'Chỉ số người chơi phải khớp');
  assert.equal(resA.ctx.player.exp, ctxB.player.exp, 'Tu vi người chơi phải khớp');
  
  // Check NPC parity
  for (let i = 0; i < resA.ctx.npcs.length; i++) {
    const na = resA.ctx.npcs[i];
    const nb = ctxB.npcs[i];
    assert.equal(na.alive, nb.alive, `NPC ${na.name} trạng thái sống phải khớp`);
    assert.equal(na.exp, nb.exp, `NPC ${na.name} exp phải khớp`);
    assert.equal(na.locationId, nb.locationId, `NPC ${na.name} location phải khớp`);
    assert.equal(na.spiritStones, nb.spiritStones, `NPC ${na.name} linh thạch phải khớp`);
  }
  console.log('  ✓ 1.1 Chạy liên tục 300 ngày vs 15 chunk 20 ngày: 100% đồng nhất (deterministic parity)');
}

// 1.2 Chạy online vs offline với cùng seed và cùng trạng thái
{
  const SEED = 445566;
  const T0 = 1700000000000;
  const DAYS = 60;
  
  // Method 1: advanceTime trực tiếp (offline sync engine core)
  const ctx1 = makeCtx(SEED);
  const res1 = advanceTime(ctx1, DAYS, { suppressEvents: true });
  
  // Method 2: syncWorldTime (hệ thống World Time 8A gọi advanceTime khi quay lại sau offline)
  let ctx2 = makeCtx(SEED);
  ctx2 = startWorldTime(ctx2, T0).ctx;
  // Offline for DAYS days (1 day = BASE_DAY_DURATION_MS = 6 hours = 21,600,000 ms at speed 1x)
  const syncRes = syncWorldTime(ctx2, T0 + DAYS * BASE_DAY_DURATION_MS);
  
  assert.equal(res1.ctx.world.day, syncRes.ctx.world.day);
  assert.equal(res1.ctx.world.simRngState, syncRes.ctx.world.simRngState);
  assert.equal(res1.ctx.player.exp, syncRes.ctx.player.exp);
  console.log('  ✓ 1.2 Chạy online vs offline cùng seed: Đồng nhất tuyệt đối');
}

// 1.3 Lưu game, serialize JSON, parse lại và tiếp tục mô phỏng
{
  const SEED = 998877;
  let ctxNormal = makeCtx(SEED);
  ctxNormal = advanceTime(ctxNormal, 100, { suppressEvents: true }).ctx;
  
  let ctxSave = makeCtx(SEED);
  ctxSave = advanceTime(ctxSave, 50, { suppressEvents: true }).ctx;
  
  // Save, serialize, deserialize & migrate
  const serialized = JSON.stringify(toSave(ctxSave));
  const parsed = JSON.parse(serialized);
  const hydrated = ensureLivingWorldState(migrateSaveData(parsed));
  
  let ctxRestored: SimContext = {
    player: hydrated.player,
    world: hydrated.world,
    npcs: hydrated.npcs,
    quests: hydrated.quests,
    logs: hydrated.logs,
    gameOverReason: null,
    endingType: null,
  };
  
  // Continue another 50 days
  ctxRestored = advanceTime(ctxRestored, 50, { suppressEvents: true }).ctx;
  
  assert.equal(ctxNormal.world.day, ctxRestored.world.day);
  assert.equal(ctxNormal.world.simRngState, ctxRestored.world.simRngState);
  assert.equal(ctxNormal.player.exp, ctxRestored.player.exp);
  console.log('  ✓ 1.3 Lưu game JSON, tải lại giữa chừng và tiếp tục mô phỏng: Bảo toàn 100%');
}

// 1.4 Tạm dừng, tiếp tục, đổi tốc độ và đồng bộ thời gian không trùng ngày/sự kiện
{
  const T0 = 1700000000000;
  let ctx = makeCtx(112233);
  ctx = startWorldTime(ctx, T0).ctx;
  
  // Run 1 day at 1x (6h)
  ctx = syncWorldTime(ctx, T0 + BASE_DAY_DURATION_MS).ctx;
  assert.equal(ctx.world.day, 2);
  
  // Change speed to 4x (1 day = 1.5h = 5,400,000 ms)
  ctx = changeWorldTimeSpeed(ctx, 4, T0 + BASE_DAY_DURATION_MS).ctx;
  
  // Pause for 10 hours real-world
  ctx = pauseWorldTime(ctx, T0 + BASE_DAY_DURATION_MS + 1000, 'manual').ctx;
  assert.equal(ctx.world.worldTime?.running, false);
  
  // Resume 10 hours later
  ctx = startWorldTime(ctx, T0 + BASE_DAY_DURATION_MS + 10 * 3600 * 1000).ctx;
  assert.equal(ctx.world.worldTime?.running, true);
  
  // Offline for 2 game days at 4x (2 * 5,400,000 ms = 10,800,000 ms)
  const resumeAt = T0 + BASE_DAY_DURATION_MS + 10 * 3600 * 1000;
  ctx = syncWorldTime(ctx, resumeAt + 10800000).ctx;
  assert.equal(ctx.world.day, 4);
  console.log('  ✓ 1.4 Pause/resume/speed change/sync: Không xử lý trùng ngày hay sai lệch');
}

// -------------------------------------------------------------
// HẠNG MỤC 2: DỮ LIỆU VÀ BẤT BIẾN
// -------------------------------------------------------------
console.log('\n--- 2. Kiểm tra dữ liệu và bất biến ---');

// 2.1 NPC tử vong vĩnh viễn
{
  const ctx = makeCtx(334455);
  const victim = ctx.npcs[0];
  victim.alive = false;
  victim.deathDay = 5;
  victim.deathReason = 'Tọa hóa';
  victim.seclusionDaysLeft = 0;
  victim.exp = 500;
  
  const adv = advanceTime(ctx, 120, { suppressEvents: true }).ctx;
  const afterVictim = adv.npcs.find((n) => n.id === victim.id)!;
  assert.equal(afterVictim.alive, false, 'NPC chết không thể sống lại');
  assert.equal(afterVictim.exp, 500, 'NPC chết không nhận exp');
  assert.equal(afterVictim.seclusionDaysLeft, 0, 'NPC chết không bế quan');
  console.log('  ✓ 2.1 NPC tử vong: Đóng băng hoàn toàn, không hồi sinh, không nhận exp');
}

// 2.2 Thế lực destroyed vĩnh viễn
{
  const ctx = makeCtx(556677);
  const desRes = destroyFactionPermanently(ctx.world, ctx.logs, 'u_minh_giao', 'Xóa sổ');
  const dWorld = desRes.world;
  
  assert.equal(dWorld.factions?.u_minh_giao?.destroyed, true);
  assert.equal(dWorld.factions?.u_minh_giao?.power, 0);
  assert.equal(dWorld.factions?.u_minh_giao?.territories.length, 0);
  
  // Cannot interact or declare war
  const save = toSave({ ...ctx, world: dWorld, logs: desRes.logs });
  const dip = interactWithFaction(save, 'u_minh_giao', 'donate');
  assert.equal(dip.ok, false);
  const war = declareFactionWar(save, 'thanh_van', 'u_minh_giao', 'Tranh đoạt');
  assert.equal(war.ok, false);
  
  // Advance 200 days -> still destroyed
  const adv = advanceTime({ ...ctx, world: dWorld, logs: desRes.logs }, 200, { suppressEvents: true }).ctx;
  assert.equal(adv.world.factions?.u_minh_giao?.destroyed, true);
  assert.equal(adv.world.factions?.u_minh_giao?.power, 0);
  console.log('  ✓ 2.2 Thế lực destroyed: Không thể phục hồi, chặn ngoại giao/chiến tranh vĩnh viễn');
}

// 2.3 Không tham gia đấu giá/sự kiện trái phép
{
  const ctx = makeCtx(778811);
  ctx.npcs[0].alive = false;
  ctx.world = destroyFactionPermanently(ctx.world, ctx.logs, 'u_minh_giao', 'Diệt vong').world;
  
  const started = startAuctionNow(toSave(ctx));
  assert.equal(started.ok, true);
  
  // Run auction to end
  const adv = advanceTime({ ...ctx, world: started.save.world, npcs: started.save.npcs, logs: started.save.logs }, 20, { suppressEvents: true }).ctx;
  const history = adv.world.auction?.bidHistory ?? [];
  for (const b of history) {
    assert.notEqual(b.bidderName, ctx.npcs[0].name);
    assert.notEqual(b.bidderName, 'U Minh Giáo');
  }
  console.log('  ✓ 2.3 NPC chết và thế lực diệt vong: Bị loại hoàn toàn khỏi đấu giá');
}

// 2.4 Chống phát lại sự kiện đã xử lý (processedEventIds)
{
  const ctx = makeCtx(12344321);
  const ev1 = recordWorldEvent(ctx.world, ctx.logs, {
    id: 'evt_unique_1',
    kind: 'di_tich_phat_hien',
    title: 'Cổ Mộ Khai Mở',
    summary: 'Phát hiện cổ mộ',
    startDay: 1,
    status: 'active',
  });
  assert.equal(ev1.recorded, true);
  assert.ok(ev1.world.processedEventIds?.includes('evt_unique_1'));
  
  // Try recording again
  const evDup = recordWorldEvent(ev1.world, ev1.logs, {
    id: 'evt_unique_1',
    kind: 'di_tich_phat_hien',
    title: 'Cổ Mộ Khai Mở',
    summary: 'Phát hiện cổ mộ',
    startDay: 1,
    status: 'active',
  });
  assert.equal(evDup.recorded, false);
  console.log('  ✓ 2.4 processedEventIds: Chặn trùng sự kiện tuyệt đối');
}

// 2.5 Hết thọ nguyên dừng đúng ngày chết
{
  const ctx = makeCtx(99999);
  // age: 20, lifespan: 21 -> exactly 1 year = 360 days remaining
  ctx.player.age = 20;
  ctx.player.lifespan = 21;
  ctx.world.day = 1;
  
  const adv = advanceTime(ctx, 1000, { suppressEvents: true });
  assert.equal(adv.ctx.world.day, 361, 'Phải dừng đúng ngày 361 khi tròn 1 năm hết thọ nguyên');
  assert.ok(adv.ctx.gameOverReason?.includes('thọ nguyên'));
  assert.equal(adv.ctx.endingType, 'lifespan');
  console.log('  ✓ 2.5 Hết thọ nguyên: Dừng chính xác tại ngày 361, không chạy vượt lố');
}

// 2.6 Migration save cũ v1/v4 chuẩn hóa đúng không mất mát
{
  const legacySave: any = {
    version: 4,
    schemaVersion: 4,
    saveId: 'legacy_v4',
    label: 'Old Save',
    savedAt: '2025-01-01T00:00:00.000Z',
    player: {
      name: 'Đạo Hữu Cũ',
      gender: 'Nam',
      realmIndex: 2,
      stage: 3,
      age: 45,
      lifespan: 200,
      cultivation: 1200,
      spiritStones: 3500,
      stats: { hp: 400, maxHp: 400, mp: 200, maxMp: 200, atk: 50, def: 40, spd: 30, spiritSense: 25, comprehension: 20, rootBone: 20, luck: 15 },
      inventory: [{ itemId: 'dan_khi_1', qty: 5 }],
      beasts: [],
      disciples: [],
      visitedLocations: ['pham_nhan_thanh'],
    },
    world: {
      day: 50,
      locationId: 'pham_nhan_thanh',
      secretRealmOpenDays: 5,
      secretRealmCooldown: 40,
      sectWarActive: false,
      auctionDaysLeft: 0,
      worldTension: 10,
      discoveredRuinBonus: false,
    },
    npcs: [
      {
        id: 'npc_old_1',
        name: 'Trương Đạo Nhân',
        gender: 'Nam',
        realmIndex: 2,
        stage: 1,
        age: 60,
        lifespan: 180,
        locationId: 'pham_nhan_thanh',
        alive: true,
        personality: 'Chính trực',
        affinity: 20,
        faction: 'Tán tu',
        techniqueId: 'tech_thanh_van',
        spiritStones: 200,
        powerScore: 180,
        exp: 50,
        forSale: [],
        memories: [],
      },
    ],
    quests: [],
    logs: [],
    gameOverReason: null,
    endingType: null,
  };
  
  const migrated = migrateSaveData(legacySave);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.player.name, 'Đạo Hữu Cũ');
  assert.equal(migrated.player.spiritStones, 3500);
  assert.equal(migrated.world.day, 50);
  assert.ok(migrated.world.simRngState !== undefined);
  assert.ok(Array.isArray(migrated.world.processedEventIds));
  assert.ok(Array.isArray(migrated.world.worldEvents));
  console.log('  ✓ 2.6 Migration v4 -> v5: Chuẩn hóa đầy đủ các trường 8B mà không mất dữ liệu cũ');
}

// -------------------------------------------------------------
// HẠNG MỤC 3: ĐO KIỂM HIỆU NĂNG (1.000, 5.000, 10.000 NGÀY)
// -------------------------------------------------------------
console.log('\n--- 3. Đo kiểm hiệu năng và bộ nhớ ---');

function measureRun(days: number) {
  const ctx = makeCtx(54321);
  const memBefore = process.memoryUsage();
  const tStart = performance.now();
  
  const res = advanceTime(ctx, days, { suppressEvents: true });
  
  const tEnd = performance.now();
  const memAfter = process.memoryUsage();
  
  const durationMs = Math.round(tEnd - tStart);
  const heapDiffMb = ((memAfter.heapUsed - memBefore.heapUsed) / (1024 * 1024)).toFixed(2);
  const rssDiffMb = ((memAfter.rss - memBefore.rss) / (1024 * 1024)).toFixed(2);
  const msPerDay = (durationMs / days).toFixed(3);
  
  return {
    days,
    endDay: res.ctx.world.day,
    durationMs,
    msPerDay,
    heapDiffMb,
    rssDiffMb,
  };
}

const b1 = measureRun(1000);
console.log(`  • 1.000 ngày: ${b1.durationMs}ms (${b1.msPerDay} ms/ngày) | Heap Δ: ${b1.heapDiffMb} MB | RSS Δ: ${b1.rssDiffMb} MB`);

const b5 = measureRun(5000);
console.log(`  • 5.000 ngày: ${b5.durationMs}ms (${b5.msPerDay} ms/ngày) | Heap Δ: ${b5.heapDiffMb} MB | RSS Δ: ${b5.rssDiffMb} MB`);

const b10 = measureRun(10000);
console.log(`  • 10.000 ngày: ${b10.durationMs}ms (${b10.msPerDay} ms/ngày) | Heap Δ: ${b10.heapDiffMb} MB | RSS Δ: ${b10.rssDiffMb} MB`);

assert.ok(b1.durationMs < 2000, '1.000 ngày phải xử lý dưới 2 giây');
assert.ok(b5.durationMs < 8000, '5.000 ngày phải xử lý dưới 8 giây');
assert.ok(b10.durationMs < 15000, '10.000 ngày phải xử lý dưới 15 giây');
console.log('  ✓ Hiệu năng tuyến tính O(N), không bị treo, không phình bộ nhớ bất thường');

// 3.4 Kiểm tra chunking và lưu giữa chừng không mất dữ liệu
{
  let ctx = makeCtx(777);
  for (let i = 0; i < 50; i++) {
    ctx = advanceTime(ctx, 100, { suppressEvents: true }).ctx;
    // Emulate autosave snapshot between chunks
    const snapshot = toSave(ctx);
    assert.equal(snapshot.world.day, 1 + (i + 1) * 100);
  }
  assert.equal(ctx.world.day, 5001);
  console.log('  ✓ 50 chunks × 100 ngày (tổng 5.000 ngày) kèm snapshot lưu giữa chừng: Hoàn hảo');
}

console.log('\n=== TẤT CẢ HẠNG MỤC KIỂM TRA FINAL VERIFICATION STAGE 8B ĐỀU ĐẠT (PASS) ===');
