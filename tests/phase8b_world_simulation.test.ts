import assert from 'node:assert/strict';
import { LOCATION_MAP, REALMS } from '../src/data/gameData';
import { SECRET_REALMS, SECRET_REALM_MAP } from '../src/data/phase4Data';
import {
  declareFactionWar,
  ensureLivingWorldState,
  interactWithFaction,
  placeAuctionBid,
  settleAuctionNow,
  startAuctionNow,
  tickFactionWars,
  tickLivingWorld,
} from '../src/engine/livingWorld';
import {
  closeExpiredSecretRealmRun,
  enterSecretRealm,
  tickWorldSecretRealms,
} from '../src/engine/realmsRuins';
import {
  advanceTime,
  createInitialGame,
  getCultivationRatePerDay,
  getExpRequired,
  startSeclusionAction,
  type SimContext,
} from '../src/engine/simulation';
import {
  CURRENT_SCHEMA_VERSION,
  migrateSaveData,
  validateSaveData,
} from '../src/engine/storage';
import {
  DEFAULT_WORLD_SIM_SEED,
  WORLD_OPPORTUNITIES,
  destroyFactionPermanently,
  getLocationReqRealm,
  nextWorldRandom,
  recomputeSimFactionPower,
  recordWorldEvent,
  stepAutonomousNpcsDay,
} from '../src/engine/worldSimulation';
import {
  BASE_DAY_DURATION_MS,
  WORLD_TIME_SPEEDS,
  changeWorldTimeSpeed,
  startWorldTime,
  syncWorldTime,
  syncWorldTimeAsync,
} from '../src/engine/worldTime';
import type { GameSaveData } from '../src/types/game';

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

function makeCtx(seed = DEFAULT_WORLD_SIM_SEED, overrides?: Partial<SimContext>): SimContext {
  const base = createInitialGame({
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
    ...base,
    world: {
      ...base.world,
      simRngState: seed,
    },
    ...overrides,
  };
}

function toSave(ctx: SimContext, schemaVersion = CURRENT_SCHEMA_VERSION): GameSaveData {
  return {
    version: schemaVersion,
    schemaVersion,
    saveId: 'autosave',
    label: 'Test Save',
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

const T0 = 1_766_500_000_000;
const HOUR_MS = 60 * 60 * 1000;

test('1. NPC tự tu luyện khi thời gian thế giới chạy', () => {
  let ctx = makeCtx(123456);
  const initialTotalExp = ctx.npcs.reduce((sum, n) => sum + (n.alive ? n.exp + n.stage * 100 + n.realmIndex * 1000 : 0), 0);
  ctx = startWorldTime(ctx, T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 8, T0).ctx;

  // 15 game days at 8x (45 min * 15)
  const res = syncWorldTime(ctx, T0 + 15 * 45 * 60 * 1000);
  assert.equal(res.daysAdvanced, 15);
  const afterTotalExp = res.ctx.npcs.reduce((sum, n) => sum + (n.alive ? n.exp + n.stage * 100 + n.realmIndex * 1000 : 0), 0);
  assert.ok(afterTotalExp > initialTotalExp, 'Tổng tu vi/tầng bậc NPC phải tăng khi thời gian chạy');
  assert.ok(res.ctx.npcs.some((n) => (n.lastActionDay ?? 0) > 1), 'NPC phải có cập nhật lastActionDay');
});

test('2. NPC đột phá thành công và thất bại/tẩu hỏa theo quy tắc', () => {
  // Part A: Find a deterministic seed where NPC breaks through successfully
  let successObserved = false;
  let failureObserved = false;
  let lethalObserved = false;

  for (let seed = 100; seed < 360 && (!successObserved || !failureObserved || !lethalObserved); seed += 1) {
    const base = makeCtx(seed);
    const targetNpc = {
      ...base.npcs[0],
      realmIndex: 1,
      stage: 9,
      exp: getExpRequired(1, 9) + 50,
      spiritStones: 300,
      seclusionDaysLeft: 2,
      lifespan: 300,
      age: 30,
    };
    const res = stepAutonomousNpcsDay([targetNpc], { ...base.world, day: 10 }, base.logs, 0);
    const after = res.npcs[0];
    if (after.alive && after.realmIndex === 2 && after.stage === 1) {
      successObserved = true;
      assert.ok(after.lifespan > targetNpc.lifespan, 'Đột phá đại cảnh giới phải tăng thọ nguyên NPC');
      assert.ok(after.powerScore > targetNpc.powerScore, 'Đột phá phải tăng powerScore NPC');
    } else if (after.alive && after.exp < targetNpc.exp) {
      failureObserved = true;
    } else if (!after.alive && after.deathReason?.includes('Tẩu hỏa')) {
      lethalObserved = true;
      assert.ok(
        (res.world.worldEvents ?? []).some((e) => e.kind === 'cao_thu_van_lac' && e.affectedNpcIds?.includes(after.id)),
        'Tử vong do tẩu hỏa phải ghi nhận sự kiện cao_thu_van_lac'
      );
    }
  }

  assert.ok(successObserved, 'Phải quan sát được NPC đột phá thành công');
  assert.ok(failureObserved, 'Phải quan sát được NPC đột phá thất bại (tụt exp)');
  assert.ok(lethalObserved, 'Phải quan sát được NPC tẩu hỏa vẫn lạc theo tỷ lệ quy định');
});

test('3. NPC chỉ di chuyển tới địa điểm hợp lệ (connectedLocationIds, truyền tống, cảnh giới, khóa)', () => {
  let ctx = makeCtx(777888);
  let invalidMoves = 0;
  let totalMoves = 0;

  for (let d = 0; d < 60; d += 1) {
    const prevLocs = new Map(ctx.npcs.map((n) => [n.id, n.locationId]));
    const prevOpenHuyenAm = (ctx.world.secretRealms?.sr_huyen_am?.openDaysLeft ?? ctx.world.secretRealmOpenDays ?? 0) > 0;
    const step = advanceTime(ctx, 1, { suppressEvents: true });
    ctx = step.ctx;
    const postOpenHuyenAm = (ctx.world.secretRealms?.sr_huyen_am?.openDaysLeft ?? ctx.world.secretRealmOpenDays ?? 0) > 0;

    for (const npc of ctx.npcs) {
      const prevId = prevLocs.get(npc.id);
      if (!prevId || prevId === npc.locationId) continue;
      totalMoves += 1;
      const prevLoc = LOCATION_MAP[prevId];
      const nextLoc = LOCATION_MAP[npc.locationId];
      if (!prevLoc || !nextLoc) {
        invalidMoves += 1;
        continue;
      }
      const isAdjacent = (prevLoc.connectedLocationIds ?? []).includes(nextLoc.id);
      const isValidTeleport = Boolean(prevLoc.hasTeleportArray && nextLoc.hasTeleportArray && npc.realmIndex >= 1);
      const meetsRealm = npc.realmIndex >= getLocationReqRealm(nextLoc);
      const notItemLocked = !nextLoc.unlockItemId && !nextLoc.unlockClueId;
      const secretRealmOk = nextLoc.id !== 'bi_canh' || prevOpenHuyenAm || postOpenHuyenAm;

      if ((!isAdjacent && !isValidTeleport) || !meetsRealm || !notItemLocked || !secretRealmOk) {
        invalidMoves += 1;
      }
    }
  }

  assert.ok(totalMoves > 0, 'Trong 60 ngày NPC phải có di chuyển giữa các địa điểm');
  assert.equal(invalidMoves, 0, `Không được phép có di chuyển bất hợp lệ (phát hiện ${invalidMoves})`);
});

test('4. NPC tử vong không bao giờ hồi sinh qua tick hay save/load', () => {
  let ctx = makeCtx(445566);
  const targetId = ctx.npcs[0].id;
  // Set NPC 0 close to lifespan death (on day 361 year ticks +1)
  ctx = {
    ...ctx,
    npcs: ctx.npcs.map((n, i) =>
      i === 0 ? { ...n, age: 199, lifespan: 200, seclusionDaysLeft: 5 } : n
    ),
    player: { ...ctx.player, age: 20, lifespan: 500 },
  };

  // Run 365 days -> crosses day 361 (year 2), NPC 0 must die of old age
  ctx = advanceTime(ctx, 365, { suppressEvents: true }).ctx;
  const deadNpc = ctx.npcs.find((n) => n.id === targetId)!;
  assert.equal(deadNpc.alive, false);
  assert.ok(deadNpc.deathDay && deadNpc.deathDay <= 366);
  assert.equal(deadNpc.seclusionDaysLeft, 0);

  const frozenSnapshot = {
    exp: deadNpc.exp,
    locationId: deadNpc.locationId,
    spiritStones: deadNpc.spiritStones,
  };

  // Save/migrate & advance another 60 days: must stay dead and frozen
  const migrated = migrateSaveData(toSave(ctx));
  const afterLoadCtx: SimContext = {
    ...ctx,
    player: migrated.player,
    world: migrated.world,
    npcs: migrated.npcs,
    quests: migrated.quests,
    logs: migrated.logs,
  };
  const later = advanceTime(afterLoadCtx, 60, { suppressEvents: true }).ctx;
  const laterNpc = later.npcs.find((n) => n.id === targetId)!;
  assert.equal(laterNpc.alive, false);
  assert.equal(laterNpc.exp, frozenSnapshot.exp);
  assert.equal(laterNpc.locationId, frozenSnapshot.locationId);
  assert.equal(laterNpc.spiritStones, frozenSnapshot.spiritStones);
});

test('5. Thế lực tăng trưởng và suy yếu dựa trên thu/chi và tài nguyên', () => {
  const ctx = makeCtx(991122);
  const facs = { ...(ctx.world.factions ?? {}) };
  facs.thanh_van = recomputeSimFactionPower({
    ...facs.thanh_van,
    resources: 4000,
    manpower: 50,
    territories: ['thanh_van_tong', 'pham_nhan_thanh', 'phuong_thi'],
  });
  // Make u_minh_giao high-upkeep & strapped for resources on a single barren territory
  facs.u_minh_giao = recomputeSimFactionPower({
    ...facs.u_minh_giao,
    level: 5,
    resources: 15,
    manpower: 90,
    territories: ['cam_dia'],
    upkeepCarry: 0,
  });

  const w0 = {
    ...ctx.world,
    factions: facs,
    locationResources: {
      ...(ctx.world.locationResources ?? {}),
      thanh_van_tong: 100,
      pham_nhan_thanh: 100,
      phuong_thi: 100,
      cam_dia: 5,
    },
  };

  const ticked = tickLivingWorld(w0, ctx.player, ctx.npcs, ctx.logs, 45);
  const strongAfter = ticked.world.factions!.thanh_van;
  const weakAfter = ticked.world.factions!.u_minh_giao;

  assert.ok(strongAfter.resources > 4000, `Thế lực giàu mạnh phải tích lũy tài nguyên (hiện ${strongAfter.resources})`);
  assert.ok(weakAfter.resources === 0, 'Thế lực thâm hụt phải cạn kiệt tài nguyên');
  assert.ok(weakAfter.manpower < 90, `Thế lực kiệt quệ phải suy giảm nhân lực (hiện ${weakAfter.manpower})`);
  assert.ok(weakAfter.power < facs.u_minh_giao.power, 'Thế lực suy yếu phải giảm chiến lực');
});

test('6. Chiến tranh cập nhật đúng thời gian và phản ánh thực lực/tài nguyên/nhân lực', () => {
  let ctx = makeCtx(314159);
  ctx = {
    ...ctx,
    player: { ...ctx.player, factionName: 'Thiên Kiếm Môn', factionLevel: 3, factionReputation: 200 },
  };
  const save0 = ensureLivingWorldState(toSave(ctx));
  // Make attacker overwhelmingly stronger than defender, and defender broke (0 resources -> 0.65x penalty)
  const facs = { ...(save0.world.factions ?? {}) };
  facs.thanh_van = {
    ...facs.thanh_van,
    power: 3200,
    manpower: 160,
    resources: 8000,
    level: 5,
  };
  facs.u_minh_giao = {
    ...facs.u_minh_giao,
    power: 600,
    manpower: 20,
    resources: 0,
    territories: ['u_minh_lam'],
  };

  const declared = declareFactionWar(
    { ...save0, world: { ...save0.world, factions: facs } },
    'thanh_van',
    'u_minh_giao',
    'Tranh đoạt linh mạch U Minh Lâm'
  );
  assert.equal(declared.ok, true);

  // Days 1..8: still preparing -> 0 warScore, 0 casualties
  const prepTick = tickFactionWars(declared.save.world, declared.save.logs, 8);
  const wPrep = prepTick.world.wars![0];
  assert.equal(wPrep.status, 'preparing');
  assert.equal(wPrep.warScore, 0);
  assert.equal(wPrep.attackerCasualties, 0);

  // Advance another 75 days: war enters active & resolves in favor of stronger Thanh Van
  const battleTick = tickFactionWars(
    { ...prepTick.world, day: prepTick.world.day + 75 },
    prepTick.logs,
    75
  );
  const wAfter = battleTick.world.wars![0];
  assert.ok(wAfter.warScore > 0 || wAfter.winnerId === 'thanh_van', 'Bên mạnh & dồi dào tài nguyên phải chiếm ưu thế/thắng lợi');
  assert.ok(wAfter.attackerCasualties > 0 && wAfter.defenderCasualties > 0, 'Giao tranh phải phát sinh tổn thất nhân lực');
});

test('7. Thế lực bị tiêu diệt (destroyed: true) không tự phục hồi sau save/load/tick', () => {
  const ctx = makeCtx(654321);
  const destroyedRes = destroyFactionPermanently(
    ctx.world,
    ctx.logs,
    'u_minh_giao',
    'U Minh Giáo bị liên minh chính đạo xóa sổ hoàn toàn.',
    'thanh_van'
  );
  const destroyedWorld = destroyedRes.world;
  assert.equal(destroyedWorld.factions?.u_minh_giao?.destroyed, true);
  assert.equal(destroyedWorld.factions?.u_minh_giao?.power, 0);
  assert.equal(destroyedWorld.factions?.u_minh_giao?.territories.length, 0);
  assert.ok(destroyedWorld.destroyedFactionIds?.includes('u_minh_giao'));

  // Diplomacy & war declaration against destroyed faction must fail
  const saveDestroyed = toSave({ ...ctx, world: destroyedWorld, logs: destroyedRes.logs });
  const dip = interactWithFaction(saveDestroyed, 'u_minh_giao', 'donate');
  assert.equal(dip.ok, false);

  // Migrate/save/load and advance 40 days -> must remain destroyed!
  const migrated = migrateSaveData(saveDestroyed);
  const hydrated = ensureLivingWorldState(migrated);
  assert.equal(hydrated.world.factions?.u_minh_giao?.destroyed, true);

  const after40 = advanceTime(
    {
      ...ctx,
      player: hydrated.player,
      world: hydrated.world,
      npcs: hydrated.npcs,
      quests: hydrated.quests,
      logs: hydrated.logs,
    },
    40,
    { suppressEvents: true }
  ).ctx;
  assert.equal(after40.world.factions?.u_minh_giao?.destroyed, true);
  assert.equal(after40.world.factions?.u_minh_giao?.power, 0);
  assert.equal(after40.world.factions?.u_minh_giao?.territories.length, 0);

  // NPCs formerly in U Minh Giáo should sever ties cleanly
  const formerMember = after40.npcs.find((n) => n.id === 'npc_huyet_sat');
  if (formerMember?.alive) {
    assert.equal(formerMember.faction, 'Tán tu');
  }
});

test('8. Tài nguyên địa điểm tái tạo theo resourceRegenDays và suy giảm khi bị chiếm đóng/khai thác', () => {
  const ctx = makeCtx(224466);
  const fastLocId = 'pham_nhan_thanh'; // dangerLevel 1 -> regenDays = 6
  const slowLocId = 'cam_dia'; // dangerLevel 5 -> regenDays = 14
  const occupiedLocId = 'u_minh_lam';

  const w0 = {
    ...ctx.world,
    day: 10,
    locationResources: {
      ...(ctx.world.locationResources ?? {}),
      [fastLocId]: 20,
      [slowLocId]: 20,
      [occupiedLocId]: 60,
    },
    locationOccupiedUntilDay: {
      [occupiedLocId]: 25,
    },
  };

  // Run 12 days (day 11..22): occupiedLocId is occupied throughout, so it degrades instead of regenerating
  const mid = tickLivingWorld(w0, ctx.player, ctx.npcs, ctx.logs, 12);
  const fastVal = mid.world.locationResources![fastLocId];
  const slowVal = mid.world.locationResources![slowLocId];
  const occVal = mid.world.locationResources![occupiedLocId];

  assert.ok(fastVal > 20 && slowVal > 20, 'Khu vực bình thường phải phục hồi tài nguyên');
  assert.ok(fastVal > slowVal, `Địa điểm nguy hiểm thấp (${fastVal}) phải hồi phục nhanh hơn cấm địa (${slowVal})`);
  assert.ok(occVal < 60, `Khu vực đang bị thú triều chiếm đóng phải suy giảm tài nguyên (hiện ${occVal})`);

  // After occupation expires (advance 30 more days up to day 52), occupiedLocId recovers
  const afterClear = tickLivingWorld({ ...mid.world, day: 52 }, ctx.player, ctx.npcs, mid.logs, 30);
  assert.ok(
    afterClear.world.locationResources![occupiedLocId] > occVal,
    'Sau khi thú triều rút đi, tài nguyên địa điểm phải hồi phục trở lại'
  );
});

test('9. Đấu giá mở/đóng/tất toán không thanh toán trùng & loại bỏ NPC chết/thế lực diệt vong', () => {
  let ctx = makeCtx(889900);
  ctx = { ...ctx, player: { ...ctx.player, spiritStones: 5000 } };

  // Mark most NPCs dead and destroy U Minh Giao before opening auction
  const deadNpcId = ctx.npcs[0].id;
  ctx = {
    ...ctx,
    npcs: ctx.npcs.map((n, i) => (i === 0 ? { ...n, alive: false, spiritStones: 99999 } : { ...n, spiritStones: 9999 })),
    world: destroyFactionPermanently(ctx.world, ctx.logs, 'u_minh_giao', 'Đã diệt vong').world,
  };

  const started = startAuctionNow(toSave(ctx));
  assert.equal(started.ok, true);
  const lot0 = started.save.world.auction!.lots[0];
  const bidAmt = lot0.startPrice + 20;

  const bidded = placeAuctionBid(started.save, lot0.id, bidAmt);
  assert.equal(bidded.ok, true);
  assert.equal(bidded.save.player.spiritStones, 5000 - bidAmt);

  let aucCtx: SimContext = {
    ...ctx,
    player: bidded.save.player,
    world: bidded.save.world,
    npcs: bidded.save.npcs,
    logs: bidded.save.logs,
  };
  aucCtx = startWorldTime(aucCtx, T0).ctx;

  // Advance 16 game days (6h * 16 = 96h) -> auction closes ('ended'), dead NPC / destroyed faction never appear in bids
  const closedSync = syncWorldTime(aucCtx, T0 + 16 * BASE_DAY_DURATION_MS);
  const aucEnded = closedSync.ctx.world.auction!;
  assert.equal(aucEnded.status, 'ended');
  for (const h of aucEnded.bidHistory) {
    assert.notEqual(h.bidderName, ctx.npcs[0].name, 'NPC đã chết không được phép đấu giá');
    assert.notEqual(h.bidderName, 'U Minh Giáo', 'Thế lực đã diệt vong không được phép đấu giá');
  }

  // Advance 8 more days -> auto-settles safely once
  const settledSync = syncWorldTime(closedSync.ctx, T0 + 24 * BASE_DAY_DURATION_MS);
  assert.equal(settledSync.ctx.world.auction?.status, 'settled');
  assert.equal(settledSync.ctx.world.auction?.settled, true);

  // Manual settle call afterward must refuse double settlement
  const stonesBeforeDouble = settledSync.ctx.player.spiritStones;
  const doubleSettle = settleAuctionNow(toSave(settledSync.ctx));
  assert.equal(doubleSettle.ok, false);
  assert.equal(doubleSettle.save.player.spiritStones, stonesBeforeDouble);
});

test('10. Bí cảnh mở/đóng đúng lịch, đóng phiên quá hạn và chỉ chọn NPC sống đủ cảnh giới', () => {
  let ctx = makeCtx(112233);
  const srId = 'sr_thanh_moc';
  const def = SECRET_REALM_MAP[srId]!;
  // Put player at Thanh Moc location, Realm sufficient, enter secret realm on day 1 (openDaysLeft = 10)
  ctx = {
    ...ctx,
    player: { ...ctx.player, realmIndex: def.minRealm, spiritStones: 500 },
    world: { ...ctx.world, locationId: def.locationId },
  };
  const entered = enterSecretRealm(ctx.player, ctx.world, ctx.npcs, ctx.logs, srId);
  assert.equal(entered.ok, true);
  ctx = { ...ctx, player: entered.player, world: entered.world, logs: entered.logs };
  assert.equal(ctx.player.secretRealmRun?.finished, false);

  // Advance across full open duration + cooldown -> secret realm closes, closes active run, then reopens next cycle
  const openDays = ctx.world.secretRealms![srId].openDaysLeft;
  const afterClose = advanceTime(ctx, openDays + 1, { suppressEvents: true }).ctx;
  assert.equal(afterClose.world.secretRealms![srId].openDaysLeft, 0);
  assert.equal(afterClose.player.secretRealmRun?.finished, true, 'Phiên bí cảnh quá hạn phải tự động đóng');
  assert.ok(
    (afterClose.world.worldEvents ?? []).some((e) => e.kind === 'bi_canh_dong' && e.locationId === def.locationId),
    'Đóng bí cảnh phải ghi nhận sự kiện bi_canh_dong'
  );

  // Advance through full cooldown -> next session opens with valid alive & high-realm NPC competitors
  const cdDays = afterClose.world.secretRealms![srId].cooldownDaysLeft;
  const nextOpen = tickWorldSecretRealms(
    { ...afterClose.world, day: afterClose.world.day + cdDays },
    afterClose.npcs,
    afterClose.logs,
    cdDays
  );
  const entryAfter = nextOpen.world.secretRealms![srId];
  assert.ok(entryAfter.openDaysLeft > 0, 'Bí cảnh phải mở lại đúng chu kỳ');
  assert.equal(entryAfter.sessionCount, 2);
  for (const nid of entryAfter.npcCompetitorIds) {
    const npc = afterClose.npcs.find((n) => n.id === nid);
    assert.ok(npc && npc.alive && npc.realmIndex >= def.minRealm, 'NPC tranh đoạt bí cảnh phải còn sống và đủ cảnh giới');
  }
  const sanityClose = closeExpiredSecretRealmRun(ctx.player, nextOpen.world, nextOpen.logs);
  assert.ok(sanityClose.player);
  assert.ok(SECRET_REALMS.length >= 4);
});

test('11. Sự kiện thế giới offline không mở modal tương tác & tạo ảnh hưởng thực', () => {
  let ctx = makeCtx(556677);
  ctx = { ...ctx, player: { ...ctx.player, age: 20, lifespan: 400 } };
  ctx = startWorldTime(ctx, T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 8, T0).ctx;

  // Simulate 90 game days offline via syncWorldTime (never pops interactive modal)
  const syncRes = syncWorldTime(ctx, T0 + 90 * 45 * 60 * 1000);
  assert.equal(syncRes.daysAdvanced, 90);
  const events = syncRes.ctx.world.worldEvents ?? [];
  assert.ok(events.length > 0, 'Sau 90 ngày tự vận hành phải sinh sự kiện thế giới');
  assert.ok(syncRes.ctx.world.worldEventsHistory!.length > 1, 'Lịch sử sự kiện thế giới phải được ghi nhận');

  // Verify direct advanceTime(..., { suppressEvents: true }) returns triggeredEvent === null
  const adv = advanceTime(ctx, 30, { suppressEvents: true });
  assert.equal(adv.triggeredEvent, null, 'Mô phỏng tự động nền không được mở ActiveEventModal');

  // Verify qiModifier event actually impacts getCultivationRatePerDay
  const baseWorld = { ...ctx.world, locationId: 'pham_nhan_thanh' };
  const baseRate = getCultivationRatePerDay(ctx.player, baseWorld);
  const qiSurgeWorld = {
    ...baseWorld,
    qiVolatility: 1.25,
    worldEvents: [
      {
        id: 'evt_test_qi_surge',
        kind: 'bien_dong_linh_khi' as const,
        title: 'Linh Triều',
        summary: 'Tăng linh khí',
        startDay: 1,
        endDay: 20,
        status: 'active' as const,
        processed: true,
        qiModifier: 0.2,
      },
    ],
  };
  const boostedRate = getCultivationRatePerDay(ctx.player, qiSurgeWorld);
  assert.ok(boostedRate > baseRate);
  assert.ok(WORLD_OPPORTUNITIES.length >= 8);
});

test('12. Sự kiện đã xử lý (processedEventIds) không phát lại sau lưu/tải save', () => {
  const ctx = makeCtx(102030);
  const first = recordWorldEvent(ctx.world, ctx.logs, {
    id: 'evt_unique_once_d15',
    kind: 'di_tich_phat_hien',
    title: 'Di Tích Cổ Xuất Thế',
    summary: 'Phát hiện cổ tích mới.',
    startDay: 15,
    status: 'active',
  });
  assert.equal(first.recorded, true);
  assert.ok(first.world.processedEventIds?.includes('evt_unique_once_d15'));

  const migrated = migrateSaveData(toSave({ ...ctx, world: first.world, logs: first.logs }));
  assert.ok(migrated.world.processedEventIds?.includes('evt_unique_once_d15'));

  const duplicate = recordWorldEvent(migrated.world, migrated.logs, {
    id: 'evt_unique_once_d15',
    kind: 'di_tich_phat_hien',
    title: 'Di Tích Cổ Xuất Thế',
    summary: 'Phát hiện cổ tích mới.',
    startDay: 15,
    status: 'active',
  });
  assert.equal(duplicate.recorded, false, 'Sự kiện đã nằm trong processedEventIds không được phát lại');
  assert.equal(
    (duplicate.world.worldEvents ?? []).filter((e) => e.id === 'evt_unique_once_d15').length,
    1
  );
});

test('13. Mô phỏng nhiều chunk (N x 1d vs M x kd với cùng seed) cho kết quả đồng nhất', () => {
  const seed = 987654321;
  let stepOneByOne = makeCtx(seed);
  stepOneByOne = { ...stepOneByOne, player: { ...stepOneByOne.player, age: 20, lifespan: 400 } };

  let stepChunked = makeCtx(seed);
  stepChunked = { ...stepChunked, player: { ...stepChunked.player, age: 20, lifespan: 400 } };

  // Run 45 x 1 day
  for (let i = 0; i < 45; i += 1) {
    stepOneByOne = advanceTime(stepOneByOne, 1, { suppressEvents: true }).ctx;
  }

  // Run 3 x 15 days
  for (let i = 0; i < 3; i += 1) {
    stepChunked = advanceTime(stepChunked, 15, { suppressEvents: true }).ctx;
  }

  assert.equal(stepOneByOne.world.day, stepChunked.world.day);
  assert.equal(stepOneByOne.world.simRngState, stepChunked.world.simRngState, 'PRNG state phải khớp tuyệt đối giữa 45x1d và 3x15d');
  assert.equal(stepOneByOne.world.qiVolatility, stepChunked.world.qiVolatility);
  assert.deepEqual(stepOneByOne.world.locationResources, stepChunked.world.locationResources);
  assert.deepEqual(stepOneByOne.world.claimedWorldOpportunityIds, stepChunked.world.claimedWorldOpportunityIds);
  assert.deepEqual(stepOneByOne.world.processedEventIds, stepChunked.world.processedEventIds);

  assert.equal(stepOneByOne.npcs.length, stepChunked.npcs.length);
  for (let i = 0; i < stepOneByOne.npcs.length; i += 1) {
    const a = stepOneByOne.npcs[i];
    const b = stepChunked.npcs[i];
    assert.equal(a.alive, b.alive);
    assert.equal(a.exp, b.exp);
    assert.equal(a.stage, b.stage);
    assert.equal(a.realmIndex, b.realmIndex);
    assert.equal(a.locationId, b.locationId);
    assert.equal(a.spiritStones, b.spiritStones);
  }

  for (const fid of Object.keys(stepOneByOne.world.factions ?? {})) {
    const fa = stepOneByOne.world.factions![fid];
    const fb = stepChunked.world.factions![fid];
    assert.equal(fa.resources, fb.resources);
    assert.equal(fa.manpower, fb.manpower);
    assert.equal(fa.power, fb.power);
    assert.equal(fa.destroyed ?? false, fb.destroyed ?? false);
  }
});

test('14. Mô phỏng thời gian dài (> 360, > 1.000 ngày) không bị cắt ngưỡng kỹ thuật 360', () => {
  let ctx = makeCtx(192837);
  ctx = { ...ctx, player: { ...ctx.player, age: 20, lifespan: 1000 } };

  // Directly simulate 1,100 days (> 360 and > 1,000) in a single advanceTime call
  const longRun = advanceTime(ctx, 1100, { suppressEvents: true }).ctx;
  assert.equal(longRun.world.day, 1101);
  assert.equal(longRun.player.age, 23, 'Phải cộng đủ 3 năm tuổi qua 1.100 ngày');

  // Verify NPCs aged 3 years and continued progressing far beyond 360 steps
  const baselineNpc0 = ctx.npcs[0];
  const afterNpc0 = longRun.npcs[0];
  if (afterNpc0.alive) {
    assert.equal(afterNpc0.age, baselineNpc0.age + 3);
  }
  assert.ok((longRun.world.auctionRound ?? 0) >= 8, `Sau 1.100 ngày phải trải qua nhiều kỳ đấu giá (hiện ${longRun.world.auctionRound})`);
  assert.ok((longRun.world.worldEvents?.length ?? 0) >= 3, 'Thế giới phải ghi nhận nhiều biến cố suốt 1.100 ngày');
});

test('15. Khi người chơi tử vong (hết thọ nguyên khi offline), toàn bộ mô phỏng dừng đúng ngày chết', () => {
  let ctx = makeCtx(445500);
  ctx = {
    ...ctx,
    player: { ...ctx.player, age: 84, lifespan: 85 },
  };
  ctx = startWorldTime(ctx, T0).ctx;
  ctx = changeWorldTimeSpeed(ctx, 8, T0).ctx;

  // Player has 1 game year left (day 1 -> day 361). Simulate 900 days offline.
  const syncRes = syncWorldTime(ctx, T0 + 900 * 45 * 60 * 1000);
  assert.equal(syncRes.daysAdvanced, 360);
  assert.equal(syncRes.ctx.world.day, 361);
  assert.equal(syncRes.ctx.endingType, 'lifespan');
  assert.ok(syncRes.ctx.gameOverReason);
  assert.equal(syncRes.ctx.world.worldTime?.running, false);
  assert.equal(syncRes.ctx.world.worldTime?.pausedReason, 'game_over');

  // Every NPC action & world event must halt at or before day 361
  for (const n of syncRes.ctx.npcs) {
    assert.ok((n.lastActionDay ?? 1) <= 361, 'NPC không được tiếp tục hành động sau ngày người chơi chết');
  }
  for (const ev of syncRes.ctx.world.worldEvents ?? []) {
    assert.ok(ev.startDay <= 361, 'Sự kiện thế giới không được phát sinh sau ngày người chơi chết');
  }

  // Attempting advanceTime or syncWorldTime post-death changes nothing
  const directAfter = advanceTime(syncRes.ctx, 30, { suppressEvents: true }).ctx;
  assert.equal(directAfter.world.day, 361);
  assert.equal(directAfter.world.simRngState, syncRes.ctx.world.simRngState);
});

await asyncTest('16. Regression test hệ thống hiện có (Stage 8A, bế quan, ký quỹ đấu giá, migration v4->v5)', async () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  assert.deepEqual([...WORLD_TIME_SPEEDS], [0.25, 0.5, 1, 2, 4, 8, 12, 18, 24, 36, 48, 60, 72]);

  // Seclusion + async offline catch-up parity
  let seclCtx = makeCtx(707070);
  seclCtx = {
    ...seclCtx,
    player: { ...seclCtx.player, age: 20, lifespan: 500, spiritStones: 800, mindset: 95, foundationStability: 95 },
  };
  const startedSecl = startSeclusionAction(seclCtx, 'ngan_han', 5, 0);
  assert.equal(startedSecl.ok, true);
  seclCtx = startWorldTime(startedSecl.ctx, T0).ctx;
  seclCtx = changeWorldTimeSpeed(seclCtx, 8, T0).ctx;

  const asyncRes = await syncWorldTimeAsync(seclCtx, T0 + 40 * 45 * 60 * 1000, {
    daysPerSlice: 30,
    yieldFn: async () => Promise.resolve(),
  });
  assert.equal(asyncRes.daysAdvanced, 40);
  assert.equal(asyncRes.ctx.world.day, 41);
  assert.equal(asyncRes.ctx.player.seclusion?.active, false);

  // Legacy v4 save missing Stage 8A/8B fields migrates safely without reviving dead entities
  const legacyBase = toSave(makeCtx(1234), 4);
  legacyBase.npcs[1].alive = false;
  legacyBase.npcs[1].deathReason = 'Tử chiến';
  delete (legacyBase.world as unknown as Record<string, unknown>).worldTime;
  delete (legacyBase.world as unknown as Record<string, unknown>).simRngState;
  delete (legacyBase.world as unknown as Record<string, unknown>).worldEvents;
  delete (legacyBase.world as unknown as Record<string, unknown>).processedEventIds;

  assert.equal(validateSaveData(legacyBase), true);
  const migrated = migrateSaveData(legacyBase);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.world.worldTime?.running, false);
  assert.equal(typeof migrated.world.simRngState, 'number');
  assert.equal(migrated.npcs[1].alive, false);
  assert.ok(Array.isArray(migrated.world.worldEvents));
  assert.ok(Array.isArray(migrated.world.processedEventIds));

  // Verify nextWorldRandom deterministic sequence sanity
  const wA = { ...makeCtx(42).world };
  const wB = { ...makeCtx(42).world };
  assert.equal(nextWorldRandom(wA), nextWorldRandom(wB));
  assert.equal(BASE_DAY_DURATION_MS, 6 * HOUR_MS);
});

console.log(`\nPhase 8B Independent World Simulation Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
