import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ENEMIES,
  ENEMY_MAP,
  INITIAL_NPCS,
  ITEM_MAP,
  ITEMS,
  LOCATION_MAP,
  LOCATIONS,
  QUEST_MAP,
  QUESTS,
  RANDOM_EVENTS,
  SHOP_SELL_MULT,
  WORLD_CONTINENTS,
  WORLD_REGIONS_CLEAN,
} from '../src/data/gameData';
import { ANCIENT_RUINS, SECRET_REALMS } from '../src/data/phase4Data';
import {
  WORLD_EVENTS_5D,
  WORLD_NPCS_5D,
  WORLD_QUESTS_5D,
  WORLD_RUINS_5D,
  WORLD_SECRET_REALMS_5D,
} from '../src/data/worldContentData';
import { WORLD_BOSSES_5D, WORLD_MONSTERS_5D } from '../src/data/worldMonstersData';
import { WORLD_RESOURCES_5D } from '../src/data/worldResourcesData';
import { tickLivingWorld } from '../src/engine/livingWorld';
import {
  acceptQuestAction,
  claimQuestReward,
  createInitialGame,
  exploreCurrentLocation,
  gatherAtCurrentLocation,
  initEnemyCombat,
  resolveEventChoice,
  settleFinishedCombat,
  startWorldBossCombat,
  travelToLocation,
  updateQuestProgress,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData, validateSaveData } from '../src/engine/storage';
import {
  canTravelToLocation,
  filterEligibleWorldEvents,
  getBossAvailability,
  getLocationUnlockReason,
  isQuestUnlockEligible,
  LOCATION_EVENT_COOLDOWN_DAYS,
  TRAVEL_EVENT_COOLDOWN_DAYS,
} from '../src/engine/worldExpansion';
import type {
  ActiveEventModal,
  GameSaveData,
  MonsterEcosystemGroup,
  WorldResourceType,
} from '../src/types/game';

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

function makeCtx(overrides?: Partial<SimContext>): SimContext {
  const base = createInitialGame({
    name: 'Lâm Tiêu',
    gender: 'Nam',
    age: 18,
    spiritRootId: 'kim',
    physiqueId: 'pham_the',
    originId: 'tan_tu',
    personalityId: 'on_hoa',
    talentId: 'kiem_dao',
  });
  return {
    ...base,
    ...overrides,
  };
}

function findFirstBossLocation(): { locId: string; bossId: string } {
  for (const loc of LOCATIONS) {
    const bossId = loc.bossIds?.[0];
    if (bossId && ENEMY_MAP[bossId]?.isBoss) {
      return { locId: loc.id, bossId };
    }
  }
  throw new Error('Không tìm thấy địa điểm nào có Boss.');
}

// =========================================================================
// 1. DATA COUNTS & CROSS-REFERENCE INTEGRITY (10 tests)
// =========================================================================

test('1. 5 đại châu & 25 khu vực (5 khu vực mỗi đại châu)', () => {
  assert.equal(WORLD_CONTINENTS.length, 5);
  assert.equal(WORLD_REGIONS_CLEAN.length, 25);
  const cIds = new Set(WORLD_CONTINENTS.map((c) => c.id));
  const rIds = new Set(WORLD_REGIONS_CLEAN.map((r) => r.id));
  assert.equal(cIds.size, 5);
  assert.equal(rIds.size, 25);
  for (const c of WORLD_CONTINENTS) {
    assert.equal(c.regionIds.length, 5, `Đại châu ${c.id} phải có 5 khu vực`);
    for (const rid of c.regionIds) {
      const reg = WORLD_REGIONS_CLEAN.find((r) => r.id === rid);
      assert.ok(reg, `Thiếu khu vực ${rid}`);
      assert.equal(reg.continentId, c.id);
    }
  }
});

test('2. >= 100 địa điểm tương tác và đúng 5 cấm địa, không trùng ID', () => {
  assert.ok(LOCATIONS.length >= 100, `Cần >= 100 địa điểm, hiện có ${LOCATIONS.length}`);
  const ids = new Set(LOCATIONS.map((l) => l.id));
  assert.equal(ids.size, LOCATIONS.length, 'Trùng ID địa điểm');
  const forbidden = LOCATIONS.filter((l) => l.type === 'cam_dia');
  assert.equal(forbidden.length, 5, `Phải có đúng 5 cấm địa, hiện có ${forbidden.length}`);
});

test('3. Toàn bộ đồ thị địa điểm liên thông BFS từ pham_nhan_thanh', () => {
  const visited = new Set<string>(['pham_nhan_thanh']);
  const queue = ['pham_nhan_thanh'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const loc = LOCATION_MAP[cur];
    assert.ok(loc, `Địa điểm ${cur} không tồn tại`);
    for (const next of loc.connectedLocationIds ?? []) {
      assert.ok(LOCATION_MAP[next], `Liên kết hỏng ${cur} -> ${next}`);
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  assert.equal(
    visited.size,
    LOCATIONS.length,
    `BFS chỉ tới được ${visited.size}/${LOCATIONS.length} địa điểm`
  );
});

test('4. >= 80 tài nguyên thế giới mới phủ đủ 11 nhóm phân loại', () => {
  assert.ok(WORLD_RESOURCES_5D.length >= 80, `Cần >= 80 tài nguyên, hiện có ${WORLD_RESOURCES_5D.length}`);
  const resIds = new Set(WORLD_RESOURCES_5D.map((r) => r.id));
  assert.equal(resIds.size, WORLD_RESOURCES_5D.length, 'Trùng ID tài nguyên 5D');
  const allItemIds = new Set(ALL_ITEMS.map((i) => i.id));
  assert.equal(allItemIds.size, ALL_ITEMS.length, 'Trùng ID trong ALL_ITEMS');

  const types = new Set<WorldResourceType>();
  for (const r of WORLD_RESOURCES_5D) {
    assert.ok(r.resourceMeta, `Tài nguyên ${r.id} thiếu resourceMeta`);
    types.add(r.resourceMeta.resourceType);
    assert.ok(ITEM_MAP[r.id], `Tài nguyên ${r.id} chưa được merge vào ITEM_MAP`);
  }
  assert.ok(types.size >= 11, `Cần phủ đủ 11 nhóm tài nguyên, hiện có ${types.size}`);
});

test('5. >= 60 quái vật thường mới phủ đủ 10 hệ sinh thái', () => {
  assert.ok(WORLD_MONSTERS_5D.length >= 60, `Cần >= 60 quái, hiện có ${WORLD_MONSTERS_5D.length}`);
  const mIds = new Set(WORLD_MONSTERS_5D.map((m) => m.id));
  assert.equal(mIds.size, WORLD_MONSTERS_5D.length, 'Trùng ID quái 5D');
  const groups = new Set<MonsterEcosystemGroup>();
  for (const m of WORLD_MONSTERS_5D) {
    assert.ok(m.monsterGroup, `Quái ${m.id} thiếu monsterGroup`);
    groups.add(m.monsterGroup);
    assert.ok(ENEMY_MAP[m.id], `Quái ${m.id} chưa có trong ENEMY_MAP`);
    assert.ok(m.skills.length >= 1, `Quái ${m.id} thiếu kỹ năng`);
  }
  assert.ok(groups.size >= 10, `Cần đủ 10 hệ sinh thái, hiện có ${groups.size}`);
});

test('6. >= 20 Boss mới có firstKillRewards, repeatRewards và respawnCooldownDays', () => {
  assert.ok(WORLD_BOSSES_5D.length >= 20, `Cần >= 20 Boss mới, hiện có ${WORLD_BOSSES_5D.length}`);
  const bIds = new Set(WORLD_BOSSES_5D.map((b) => b.id));
  assert.equal(bIds.size, WORLD_BOSSES_5D.length, 'Trùng ID Boss 5D');
  for (const b of WORLD_BOSSES_5D) {
    assert.equal(b.isBoss, true);
    assert.ok(b.firstKillRewards, `Boss ${b.id} thiếu firstKillRewards`);
    assert.ok(b.repeatRewards, `Boss ${b.id} thiếu repeatRewards`);
    assert.ok((b.respawnCooldownDays ?? 0) > 0, `Boss ${b.id} thiếu respawnCooldownDays`);
    for (const d of [...(b.firstKillRewards.items ?? []), ...(b.repeatRewards.items ?? [])]) {
      assert.ok(ITEM_MAP[d.itemId], `Boss ${b.id} rơi vật phẩm không tồn tại: ${d.itemId}`);
    }
  }
  const allEnemyIds = new Set(ENEMIES.map((e) => e.id));
  assert.equal(allEnemyIds.size, ENEMIES.length, 'Trùng ID trong ENEMIES');
});

test('7. Bí cảnh (16) và Di tích cổ (12) hợp lệ, không trùng ID hoặc tham chiếu hỏng', () => {
  assert.equal(WORLD_SECRET_REALMS_5D.length, 8);
  assert.equal(SECRET_REALMS.length, 16);
  assert.equal(WORLD_RUINS_5D.length, 5);
  assert.equal(ANCIENT_RUINS.length, 12);

  const srIds = new Set(SECRET_REALMS.map((s) => s.id));
  assert.equal(srIds.size, SECRET_REALMS.length);
  for (const sr of SECRET_REALMS) {
    assert.ok(LOCATION_MAP[sr.locationId], `Bí cảnh ${sr.id} thiếu location ${sr.locationId}`);
    assert.ok(ENEMY_MAP[sr.bossEnemyId], `Bí cảnh ${sr.id} thiếu boss ${sr.bossEnemyId}`);
    for (const eid of sr.enemyPool) {
      assert.ok(ENEMY_MAP[eid], `Bí cảnh ${sr.id} thiếu enemy ${eid}`);
    }
    for (const r of sr.rareRewards) {
      assert.ok(ITEM_MAP[r.itemId], `Bí cảnh ${sr.id} thiếu item ${r.itemId}`);
    }
  }

  const ruinIds = new Set(ANCIENT_RUINS.map((r) => r.id));
  assert.equal(ruinIds.size, ANCIENT_RUINS.length);
  for (const ruin of ANCIENT_RUINS) {
    assert.ok(LOCATION_MAP[ruin.locationId], `Di tích ${ruin.id} thiếu location ${ruin.locationId}`);
    assert.ok(ENEMY_MAP[ruin.guardianEnemyId], `Di tích ${ruin.id} thiếu guardian ${ruin.guardianEnemyId}`);
  }
});

test('8. >= 30 NPC mới (>= 40 tổng), không trùng ID, địa điểm hợp lệ', () => {
  assert.ok(WORLD_NPCS_5D.length >= 30, `Cần >= 30 NPC mới, hiện có ${WORLD_NPCS_5D.length}`);
  assert.ok(INITIAL_NPCS.length >= 40);
  const npcIds = new Set(INITIAL_NPCS.map((n) => n.id));
  assert.equal(npcIds.size, INITIAL_NPCS.length);
  for (const n of INITIAL_NPCS) {
    assert.ok(LOCATION_MAP[n.locationId], `NPC ${n.id} ở địa điểm không tồn tại ${n.locationId}`);
  }
});

test('9. >= 30 nhiệm vụ mới, đủ 5 chuỗi nhiệm vụ nhiều bước hợp lệ', () => {
  assert.ok(WORLD_QUESTS_5D.length >= 30, `Cần >= 30 nhiệm vụ mới, hiện có ${WORLD_QUESTS_5D.length}`);
  const qIds = new Set(QUESTS.map((q) => q.id));
  assert.equal(qIds.size, QUESTS.length, 'Trùng ID nhiệm vụ');

  const chainStarts = WORLD_QUESTS_5D.filter((q) => q.chainId && !q.prevQuestId && q.nextQuestId);
  assert.ok(chainStarts.length >= 5, `Cần >= 5 chuỗi nhiệm vụ, hiện có ${chainStarts.length}`);
  for (const q of QUESTS) {
    if (q.prevQuestId) assert.ok(QUEST_MAP[q.prevQuestId], `Quest ${q.id} prev hỏng: ${q.prevQuestId}`);
    if (q.nextQuestId) assert.ok(QUEST_MAP[q.nextQuestId], `Quest ${q.id} next hỏng: ${q.nextQuestId}`);
    if (q.rewards.items) {
      for (const it of q.rewards.items) {
        assert.ok(ITEM_MAP[it.itemId], `Quest ${q.id} reward item hỏng: ${it.itemId}`);
      }
    }
  }
});

test('10. Toàn bộ địa điểm có gatherPool/enemyIds/bossIds/npcIds hợp lệ & events không trùng ID', () => {
  const npcSet = new Set(INITIAL_NPCS.map((n) => n.id));
  for (const loc of LOCATIONS) {
    assert.ok(loc.gatherPool.length > 0, `Địa điểm ${loc.id} thiếu gatherPool`);
    for (const g of loc.gatherPool) {
      assert.ok(ITEM_MAP[g.itemId], `Địa điểm ${loc.id} gather item hỏng: ${g.itemId}`);
    }
    for (const eid of loc.enemyIds) {
      assert.ok(ENEMY_MAP[eid], `Địa điểm ${loc.id} enemy hỏng: ${eid}`);
    }
    for (const bid of loc.bossIds ?? []) {
      assert.ok(ENEMY_MAP[bid]?.isBoss, `Địa điểm ${loc.id} boss hỏng: ${bid}`);
    }
    for (const nid of loc.npcIds ?? []) {
      assert.ok(npcSet.has(nid), `Địa điểm ${loc.id} npc hỏng: ${nid}`);
    }
  }
  const evIds = new Set(RANDOM_EVENTS.map((e) => e.id));
  assert.equal(evIds.size, RANDOM_EVENTS.length, 'Trùng ID sự kiện');
  assert.ok(WORLD_EVENTS_5D.length >= 16);
});

// =========================================================================
// 2. TRAVEL & UNLOCK RULES (6 tests)
// =========================================================================

test('11. Di chuyển bộ tới điểm liền kề hợp lệ tăng ngày và ghi visitedLocations', () => {
  const ctx = makeCtx();
  const origin = LOCATION_MAP[ctx.world.locationId];
  const neighborId = origin.connectedLocationIds!.find(
    (id) => id !== 'bi_canh' && !getLocationUnlockReason(ctx.player, ctx.world, id)
  )!;
  const startDay = ctx.world.day;
  const res = travelToLocation(ctx, neighborId, 'walk');
  assert.equal(res.ctx.world.locationId, neighborId);
  assert.ok(res.ctx.world.day > startDay);
  assert.ok(res.ctx.player.visitedLocations.includes(neighborId));
});

test('12. Từ chối di chuyển bộ tới địa điểm không liền kề', () => {
  const ctx = makeCtx();
  const farLoc = LOCATIONS.find(
    (l) => l.id !== ctx.world.locationId && !(LOCATION_MAP[ctx.world.locationId].connectedLocationIds ?? []).includes(l.id)
  )!;
  const check = canTravelToLocation(ctx.player, ctx.world, farLoc.id, 'walk');
  assert.equal(check.ok, false);
  const res = travelToLocation(ctx, farLoc.id, 'walk');
  assert.equal(res.ctx.world.locationId, ctx.world.locationId);
});

test('13. Ngự kiếm phi hành khóa dưới Trúc Cơ và tốn MP khi đủ cảnh giới', () => {
  const ctx0 = makeCtx();
  const neighbor = LOCATION_MAP[ctx0.world.locationId].connectedLocationIds!.find(
    (id) => id !== 'bi_canh' && !getLocationUnlockReason(ctx0.player, ctx0.world, id)
  )!;
  assert.equal(canTravelToLocation(ctx0.player, ctx0.world, neighbor, 'fly').ok, false);

  const ctx1 = makeCtx({
    player: {
      ...ctx0.player,
      realmIndex: 2,
      stats: { ...ctx0.player.stats, mp: 100, maxMp: 100 },
    },
  });
  const flyCheck = canTravelToLocation(ctx1.player, ctx1.world, neighbor, 'fly');
  assert.equal(flyCheck.ok, true);
  assert.ok(flyCheck.mpCost > 0);
  const resWalk = travelToLocation(ctx1, neighbor, 'walk');
  const resFly = travelToLocation(ctx1, neighbor, 'fly');
  assert.equal(resFly.ctx.world.locationId, neighbor);
  assert.ok(resFly.ctx.player.stats.mp < resWalk.ctx.player.stats.mp);
});

test('14. Truyền tống tốn linh thạch từ thành có trận pháp, và tốn Độn Phù nếu nơi đi không có trận', () => {
  const tpLocs = LOCATIONS.filter((l) => l.hasTeleportArray && !l.unlockMinRealm);
  assert.ok(tpLocs.length >= 2);
  const originTp = tpLocs[0];
  const destTp = tpLocs[1];

  const ctxTp = makeCtx({
    world: { ...makeCtx().world, locationId: originTp.id },
    player: { ...makeCtx().player, realmIndex: 3, spiritStones: 500 },
  });
  const check = canTravelToLocation(ctxTp.player, ctxTp.world, destTp.id, 'teleport');
  assert.equal(check.ok, true);
  const res = travelToLocation(ctxTp, destTp.id, 'teleport');
  assert.equal(res.ctx.world.locationId, destTp.id);
  assert.equal(res.ctx.player.spiritStones, 500 - check.stoneCost);

  const nonTpOrigin = LOCATIONS.find((l) => !l.hasTeleportArray && !l.unlockMinRealm)!;
  const ctxNoTp = makeCtx({
    world: { ...makeCtx().world, locationId: nonTpOrigin.id },
    player: { ...makeCtx().player, realmIndex: 3, spiritStones: 500, inventory: [] },
  });
  assert.equal(canTravelToLocation(ctxNoTp.player, ctxNoTp.world, destTp.id, 'teleport').ok, false);

  const ctxWithTalisman = {
    ...ctxNoTp,
    player: { ...ctxNoTp.player, inventory: [{ itemId: 'don_phu', qty: 1 }] },
  };
  const resTal = travelToLocation(ctxWithTalisman, destTp.id, 'teleport');
  assert.equal(resTal.ctx.world.locationId, destTp.id);
  assert.equal(
    resTal.ctx.player.inventory.find((i) => i.itemId === 'don_phu')?.qty ?? 0,
    0
  );
});

test('15. Viễn chinh (expedition) tốn nhiều ngày hơn đi bộ', () => {
  const ctx = makeCtx();
  const neighbor = LOCATION_MAP[ctx.world.locationId].connectedLocationIds!.find(
    (id) => id !== 'bi_canh' && !getLocationUnlockReason(ctx.player, ctx.world, id)
  )!;
  const walkCheck = canTravelToLocation(ctx.player, ctx.world, neighbor, 'walk');
  const expCheck = canTravelToLocation(ctx.player, ctx.world, neighbor, 'expedition');
  assert.equal(expCheck.ok, true);
  assert.ok(expCheck.days >= walkCheck.days);
  const startDay = ctx.world.day;
  const res = travelToLocation(ctx, neighbor, 'expedition');
  assert.equal(res.ctx.world.locationId, neighbor);
  assert.equal(res.ctx.world.day, startDay + expCheck.days);
});

test('16. Khóa di chuyển vào cấm địa / địa điểm yêu cầu cảnh giới cao và khi đang bế quan', () => {
  const ctx = makeCtx();
  const highLoc = LOCATIONS.find((l) => (l.unlockMinRealm ?? 0) >= 3)!;
  assert.ok(highLoc);
  const reason = getLocationUnlockReason(ctx.player, ctx.world, highLoc.id);
  assert.ok(reason && reason.length > 0);
  const resLocked = travelToLocation(ctx, highLoc.id, 'teleport');
  assert.equal(resLocked.ctx.world.locationId, ctx.world.locationId);

  const neighbor = LOCATION_MAP[ctx.world.locationId].connectedLocationIds!.find(
    (id) => id !== 'bi_canh' && !getLocationUnlockReason(ctx.player, ctx.world, id)
  )!;
  const secluded: SimContext = {
    ...ctx,
    player: {
      ...ctx.player,
      seclusion: {
        ...ctx.player.seclusion!,
        active: true,
        plannedDays: 10,
        elapsedDays: 0,
      },
    },
  };
  const resSec = travelToLocation(secluded, neighbor, 'walk');
  assert.equal(resSec.ctx.world.locationId, ctx.world.locationId);
});

// =========================================================================
// 3. EXPLORATION & RESOURCE GATHERING (4 tests)
// =========================================================================

test('17. Khám phá lần đầu thưởng linh thạch/tu vi đúng một lần duy nhất', () => {
  const ctx = makeCtx();
  const stonesBefore = ctx.player.spiritStones;
  const r1 = exploreCurrentLocation(ctx);
  assert.ok(r1.ctx.player.exploredLocationIds?.includes(ctx.world.locationId));
  assert.ok(r1.message.includes('Khám phá lần đầu'));
  assert.ok(r1.ctx.player.spiritStones > stonesBefore);

  const r2 = exploreCurrentLocation(r1.ctx);
  assert.ok(!r2.message.includes('Khám phá lần đầu'));
  const occurrences = (r2.ctx.player.exploredLocationIds ?? []).filter(
    (id) => id === ctx.world.locationId
  ).length;
  assert.equal(occurrences, 1);
});

test('18. Thu thập tài nguyên ghi nhận nodeHarvestCounts và làm suy giảm tài nguyên địa phương', () => {
  const ctx = makeCtx();
  const locId = ctx.world.locationId;
  const beforeAbundance = ctx.world.locationResources?.[locId] ?? 100;
  const g1 = gatherAtCurrentLocation(ctx);
  assert.ok(g1.foundItem && g1.foundItem.qty >= 1);
  assert.equal(g1.ctx.player.nodeHarvestCounts?.[locId], 1);
  const afterAbundance = g1.ctx.world.locationResources?.[locId] ?? 100;
  assert.ok(afterAbundance < beforeAbundance);
});

test('19. Tài nguyên địa phương hồi phục theo thời gian qua tickLivingWorld', () => {
  const ctx = makeCtx();
  const locId = ctx.world.locationId;
  const depletedWorld = {
    ...ctx.world,
    locationResources: { ...(ctx.world.locationResources ?? {}), [locId]: 25 },
  };
  const ticked = tickLivingWorld(depletedWorld, ctx.player, ctx.npcs, ctx.logs, 30);
  const recovered = ticked.world.locationResources?.[locId] ?? 0;
  assert.ok(recovered > 25, `Tài nguyên phải hồi phục sau 30 ngày, hiện là ${recovered}`);
});

test('20. Thu thập và khám phá bị khóa khi nhân vật đang bế quan', () => {
  const base = makeCtx();
  const secluded: SimContext = {
    ...base,
    player: {
      ...base.player,
      seclusion: {
        ...base.player.seclusion!,
        active: true,
        plannedDays: 10,
        elapsedDays: 0,
      },
    },
  };
  const g = gatherAtCurrentLocation(secluded);
  assert.equal(g.foundItem, undefined);
  assert.equal(g.ctx.world.day, secluded.world.day);
  const e = exploreCurrentLocation(secluded);
  assert.equal(e.ctx.world.day, secluded.world.day);
});

// =========================================================================
// 4. WORLD BOSS SYSTEM & 5C COMBAT INTEGRATION (4 tests)
// =========================================================================

test('21. startWorldBossCombat từ chối nếu Boss không có mặt tại địa điểm hiện tại', () => {
  const { locId, bossId } = findFirstBossLocation();
  const ctx = makeCtx();
  assert.notEqual(ctx.world.locationId, locId);
  const launch = startWorldBossCombat(ctx, bossId);
  assert.equal(launch.ok, false);
  assert.equal(launch.combat, null);
});

test('22. Khởi tạo trận Boss qua Combat Engine 5C khi đứng đúng địa điểm', () => {
  const { locId, bossId } = findFirstBossLocation();
  const ctx = makeCtx({
    world: { ...makeCtx().world, locationId: locId },
    player: { ...makeCtx().player, realmIndex: 3 },
  });
  const launch = startWorldBossCombat(ctx, bossId);
  assert.equal(launch.ok, true);
  assert.ok(launch.combat);
  assert.equal(launch.combat.enemyId, bossId);
  assert.equal(ENEMY_MAP[launch.combat.enemyId!].isBoss, true);
  assert.ok((launch.combat.turnOrder ?? []).length >= 2);
});

test('23. Hạ Boss lần đầu nhận firstKillRewards và kích hoạt cooldown tái xuất', () => {
  const { locId, bossId } = findFirstBossLocation();
  const boss = ENEMY_MAP[bossId];
  const ctx = makeCtx({
    world: { ...makeCtx().world, locationId: locId, day: 10 },
    player: { ...makeCtx().player, realmIndex: 4, spiritStones: 0, reputation: 0 },
  });
  const combat = initEnemyCombat(ctx.player, bossId);
  const wonCombat = { ...combat, finished: true, result: 'win' as const, finalized: false };
  const settled = settleFinishedCombat(ctx, wonCombat);

  assert.ok(settled.ctx.player.defeatedBossIds?.includes(bossId));
  assert.equal(settled.ctx.player.bossLastKillDay?.[bossId], 10);
  assert.ok(settled.ctx.player.spiritStones >= (boss.firstKillRewards?.spiritStones ?? 0));

  const availNow = getBossAvailability(settled.ctx.player, settled.ctx.world, bossId);
  assert.equal(availNow.ok, false);
  assert.ok(availNow.cooldownLeft > 0);
  assert.equal(startWorldBossCombat(settled.ctx, bossId).ok, false);
});

test('24. Sau khi hết cooldown tái xuất, tái chiến Boss chỉ nhận repeatRewards', () => {
  const { locId, bossId } = findFirstBossLocation();
  const boss = ENEMY_MAP[bossId];
  const cd = boss.respawnCooldownDays ?? 30;
  const ctxAfterFirst: SimContext = makeCtx({
    world: { ...makeCtx().world, locationId: locId, day: 10 + cd },
    player: {
      ...makeCtx().player,
      realmIndex: 4,
      spiritStones: 0,
      reputation: 0,
      defeatedBossIds: [bossId],
      bossLastKillDay: { [bossId]: 10 },
    },
  });
  const avail = getBossAvailability(ctxAfterFirst.player, ctxAfterFirst.world, bossId);
  assert.equal(avail.ok, true);
  assert.equal(avail.isFirstKill, false);

  const launch = startWorldBossCombat(ctxAfterFirst, bossId);
  assert.equal(launch.ok, true);
  const wonCombat = { ...launch.combat!, finished: true, result: 'win' as const, finalized: false };
  const settled = settleFinishedCombat(ctxAfterFirst, wonCombat);

  const expectedBase = boss.repeatRewards?.spiritStones ?? 0;
  assert.equal(settled.ctx.player.spiritStones, expectedBase);
  assert.equal(
    (settled.ctx.player.defeatedBossIds ?? []).filter((id) => id === bossId).length,
    1
  );
  assert.equal(settled.ctx.player.bossLastKillDay?.[bossId], 10 + cd);
});

// =========================================================================
// 5. QUEST CHAINS & PROGRESS UPDATES (4 tests)
// =========================================================================

test('25. Nhiệm vụ chuỗi q5_* có prevQuestId/minRealm khởi đầu ở trạng thái locked', () => {
  const ctx = makeCtx();
  const chained = WORLD_QUESTS_5D.find((q) => q.prevQuestId)!;
  const qs = ctx.quests.find((q) => q.questId === chained.id);
  assert.ok(qs);
  assert.equal(qs.status, 'locked');
  const elig = isQuestUnlockEligible(ctx.player, ctx.quests, chained.id);
  assert.equal(elig.ok, false);
  const acc = acceptQuestAction(ctx, chained.id);
  assert.equal(acc.ok, false);
});

test('26. claimQuestReward ngăn nhận thưởng 2 lần và tự mở khóa nextQuestId khi đủ cảnh giới', () => {
  const startQ = WORLD_QUESTS_5D.find((q) => q.chainId && !q.prevQuestId && q.nextQuestId)!;
  const nextDef = QUEST_MAP[startQ.nextQuestId!];
  const base = makeCtx();
  const ctx: SimContext = {
    ...base,
    player: {
      ...base.player,
      realmIndex: Math.max(startQ.minRealm ?? 0, nextDef.minRealm ?? 0),
      spiritStones: 0,
    },
    quests: base.quests.map((q) =>
      q.questId === startQ.id ? { ...q, status: 'completed', progress: startQ.targetCount } : q
    ),
  };

  const claimed = claimQuestReward(ctx, startQ.id);
  assert.equal(claimed.ctx.quests.find((q) => q.questId === startQ.id)?.status, 'claimed');
  assert.equal(claimed.ctx.player.spiritStones, startQ.rewards.spiritStones ?? 0);
  assert.equal(claimed.ctx.quests.find((q) => q.questId === nextDef.id)?.status, 'active');

  // Double-claim must NOT grant extra stones
  const stonesAfterFirst = claimed.ctx.player.spiritStones;
  const claimedAgain = claimQuestReward(claimed.ctx, startQ.id);
  assert.equal(claimedAgain.ctx.player.spiritStones, stonesAfterFirst);
});

test('27. updateQuestProgress xử lý chính xác explore_loc, boss_kill và visit', () => {
  const exploreQ = WORLD_QUESTS_5D.find((q) => q.goalType === 'explore_loc');
  const bossQ = WORLD_QUESTS_5D.find((q) => q.goalType === 'boss_kill');
  const visitQ = WORLD_QUESTS_5D.find((q) => q.goalType === 'visit' && q.targetId);
  assert.ok(exploreQ && bossQ && visitQ);

  const base = makeCtx();
  const ctx: SimContext = {
    ...base,
    player: {
      ...base.player,
      exploredLocationIds: [exploreQ.targetId!],
      defeatedBossIds: [bossQ.targetId!],
      visitedLocations: [...base.player.visitedLocations, visitQ.targetId!],
    },
    quests: base.quests.map((q) => {
      if (q.questId === bossQ.prevQuestId) {
        return { ...q, status: 'claimed' as const, progress: QUEST_MAP[bossQ.prevQuestId!].targetCount };
      }
      if (q.questId === exploreQ.id || q.questId === bossQ.id || q.questId === visitQ.id) {
        return { ...q, status: 'active' as const, progress: 0 };
      }
      return q;
    }),
  };

  const updated = updateQuestProgress(ctx);
  assert.equal(updated.quests.find((q) => q.questId === exploreQ.id)?.status, 'completed');
  assert.equal(updated.quests.find((q) => q.questId === bossQ.id)?.status, 'completed');
  assert.equal(updated.quests.find((q) => q.questId === visitQ.id)?.status, 'completed');
});

test('28. updateQuestProgress xử lý ruin_clear và secret_realm_clear', () => {
  const ruinQ = WORLD_QUESTS_5D.find((q) => q.goalType === 'ruin_clear');
  const srQ = WORLD_QUESTS_5D.find((q) => q.goalType === 'secret_realm_clear');
  assert.ok(ruinQ && srQ);

  const base = makeCtx();
  const ctx: SimContext = {
    ...base,
    player: {
      ...base.player,
      ruinProgress: {
        solvedRuinIds: [ruinQ.targetId!],
        defeatedGuardianRuinIds: [ruinQ.targetId!],
        claimedInheritanceIds: ['inh_dummy'],
        discoveredClues: [],
        explorationCounts: {},
      },
      secretRealmRun: {
        realmId: srQ.targetId!,
        sessionNumber: 1,
        floor: 3,
        maxFloors: 3,
        stamina: 50,
        dangerLevel: 40,
        stepsOnFloor: 3,
        claimedOpportunityIds: [],
        encounteredNpcIds: [],
        activeEncounter: null,
        lootStones: 0,
        lootExp: 0,
        lootItems: [],
        finished: true,
        outcome: 'cleared',
      },
    },
    quests: base.quests.map((q) => {
      if (q.questId === ruinQ.id || q.questId === srQ.id) {
        return { ...q, status: 'active' as const, progress: 0 };
      }
      return q;
    }),
  };

  // First verify Luyện Khí (realm 0) CANNOT complete higher-realm ruin/secret-realm quests
  const lowRealmUpdated = updateQuestProgress(ctx);
  assert.equal(lowRealmUpdated.quests.find((q) => q.questId === ruinQ.id)?.status, 'active');
  assert.equal(lowRealmUpdated.quests.find((q) => q.questId === srQ.id)?.status, 'active');

  // Now satisfy realm and chain prerequisites
  const eligibleCtx: SimContext = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: Math.max(ruinQ.minRealm ?? 0, srQ.minRealm ?? 0),
    },
    quests: ctx.quests.map((q) => {
      if (q.questId === ruinQ.prevQuestId) {
        return { ...q, status: 'claimed' as const, progress: QUEST_MAP[ruinQ.prevQuestId!].targetCount };
      }
      return q;
    }),
  };

  const updated = updateQuestProgress(eligibleCtx);
  assert.equal(updated.quests.find((q) => q.questId === ruinQ.id)?.status, 'completed');
  assert.equal(updated.quests.find((q) => q.questId === srQ.id)?.status, 'completed');
});

// =========================================================================
// 6. CONTROLLED WORLD EVENTS & ANTI-SPAM (3 tests)
// =========================================================================

test('29. Sự kiện oneTime và cooldownDays được lọc chính xác bởi filterEligibleWorldEvents', () => {
  const oneTimeEv = RANDOM_EVENTS.find((e) => e.oneTime)!;
  const cdEv = RANDOM_EVENTS.find((e) => (e.cooldownDays ?? 0) > 0 && !e.oneTime)!;
  assert.ok(oneTimeEv && cdEv);

  const base = makeCtx();
  const locId = oneTimeEv.locationIds?.[0] ?? cdEv.locationIds?.[0] ?? base.world.locationId;
  const ctx: SimContext = {
    ...base,
    world: { ...base.world, locationId: locId, day: 10 },
    player: {
      ...base.player,
      realmIndex: 5,
      completedEventIds: [oneTimeEv.id],
      eventCooldowns: { [cdEv.id]: 9 },
    },
  };

  const pool = filterEligibleWorldEvents(ctx.player, ctx.world, locId);
  assert.ok(!pool.some((e) => e.id === oneTimeEv.id), 'Sự kiện oneTime không được lặp lại');
  assert.ok(!pool.some((e) => e.id === cdEv.id), 'Sự kiện đang cooldown không được xuất hiện');

  const afterCd = filterEligibleWorldEvents(
    ctx.player,
    { ...ctx.world, day: 10 + (cdEv.cooldownDays ?? 20) },
    locId
  );
  assert.ok(
    !afterCd.some((e) => e.id === oneTimeEv.id),
    'Sự kiện oneTime vẫn phải bị chặn sau thời gian dài'
  );
});

test('30. resolveEventChoice xử lý lựa chọn sự kiện w5_ev_* (nhân quả, danh vọng, linh thạch)', () => {
  const base = makeCtx();
  const ctx: SimContext = {
    ...base,
    player: { ...base.player, spiritStones: 200, karma: 0, reputation: 0 },
  };
  const evDef = WORLD_EVENTS_5D.find((e) => e.id === 'w5_ev_tu_si_thuong')!;
  const modal: ActiveEventModal = {
    eventId: evDef.id,
    title: evDef.title,
    category: evDef.category,
    description: evDef.description,
    choices: evDef.choices.map((c) => ({ ...c })),
  };
  const rHelp = resolveEventChoice(ctx, modal, 'help');
  assert.equal(rHelp.ctx.player.spiritStones, 160);
  assert.ok((rHelp.ctx.player.karma ?? 0) > 0);
  assert.ok(rHelp.ctx.player.reputation >= 18);
  assert.equal(rHelp.ctx.player.eventCooldowns?.['w5_ev_tu_si_thuong'], ctx.world.day);

  const rRob = resolveEventChoice(ctx, modal, 'rob');
  assert.ok(rRob.ctx.player.spiritStones > 200);
  assert.ok((rRob.ctx.player.karma ?? 0) < 0);
});

test('31. Hằng số anti-spam sự kiện di chuyển & địa điểm được thiết lập hợp lý', () => {
  assert.ok(TRAVEL_EVENT_COOLDOWN_DAYS >= 3);
  assert.ok(LOCATION_EVENT_COOLDOWN_DAYS >= 5);
  const base = makeCtx();
  const origin = LOCATION_MAP[base.world.locationId];
  const neighbor = origin.connectedLocationIds!.find(
    (id) => id !== 'bi_canh' && !getLocationUnlockReason(base.player, base.world, id)
  )!;
  const ctxRecent: SimContext = {
    ...base,
    world: { ...base.world, day: 10 },
    player: {
      ...base.player,
      lastTravelEventDay: 9,
      locationEventLastDay: { [neighbor]: 8 },
    },
  };
  const r = travelToLocation(ctxRecent, neighbor, 'walk');
  assert.equal(r.triggeredEvent, null);
});

// =========================================================================
// 7. PERSISTENCE & MIGRATION COMPATIBILITY (2 tests)
// =========================================================================

test('32. CURRENT_SCHEMA_VERSION === 5 và migrate bản lưu cũ v1/v4 giữ nguyên tài sản & thêm mặc định 5D', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const fresh = makeCtx();
  const legacyV4: Record<string, unknown> = {
    saveId: 'test_v4',
    label: 'Save V4',
    savedAt: new Date().toISOString(),
    version: 4,
    schemaVersion: 4,
    player: {
      ...fresh.player,
      spiritStones: 777,
      exploredLocationIds: undefined,
      defeatedBossIds: undefined,
      bossLastKillDay: undefined,
      completedEventIds: undefined,
      eventCooldowns: undefined,
      locationEventLastDay: undefined,
      locationExploreLastDay: undefined,
      nodeHarvestCounts: undefined,
    },
    world: fresh.world,
    npcs: fresh.npcs,
    quests: fresh.quests,
    logs: fresh.logs,
    gameOverReason: null,
    endingType: null,
  };
  const migrated = migrateSaveData(legacyV4);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.player.spiritStones, 777);
  assert.ok(Array.isArray(migrated.player.exploredLocationIds));
  assert.ok(Array.isArray(migrated.player.defeatedBossIds));
  assert.ok(Array.isArray(migrated.player.completedEventIds));
  assert.equal(typeof migrated.player.bossLastKillDay, 'object');
  assert.equal(typeof migrated.player.eventCooldowns, 'object');
  assert.equal(typeof migrated.player.nodeHarvestCounts, 'object');
});

test('33. Save/validate bản lưu v5 đầy đủ dữ liệu 5D (Boss, khám phá, quest locked, cooldown) không mất mát', () => {
  const fresh = makeCtx();
  const save: GameSaveData = {
    saveId: 'test_v5_5d',
    label: 'Save 5D',
    savedAt: new Date().toISOString(),
    version: 5,
    schemaVersion: 5,
    player: {
      ...fresh.player,
      exploredLocationIds: ['pham_nhan_thanh', 'thanh_van_tong'],
      defeatedBossIds: ['w5_b_huyet_lang_vuong'],
      bossLastKillDay: { w5_b_huyet_lang_vuong: 25 },
      completedEventIds: ['w5_ev_truyen_thua_co'],
      eventCooldowns: { w5_ev_tu_si_thuong: 20 },
      nodeHarvestCounts: { pham_nhan_thanh: 4 },
    },
    world: fresh.world,
    npcs: fresh.npcs,
    quests: fresh.quests,
    logs: fresh.logs,
    gameOverReason: null,
    endingType: null,
  };
  assert.equal(validateSaveData(save), true);
  const roundTripped = migrateSaveData(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(roundTripped.player.exploredLocationIds, ['pham_nhan_thanh', 'thanh_van_tong']);
  assert.deepEqual(roundTripped.player.defeatedBossIds, ['w5_b_huyet_lang_vuong']);
  assert.equal(roundTripped.player.bossLastKillDay?.w5_b_huyet_lang_vuong, 25);
  assert.equal(roundTripped.player.nodeHarvestCounts?.pham_nhan_thanh, 4);
  assert.deepEqual(roundTripped.player.completedEventIds, ['w5_ev_truyen_thua_co']);
});

// =========================================================================
// 8. ANTI-EXPLOIT & ECONOMY SANITY (2 tests)
// =========================================================================

test('34. Không có vật phẩm cửa hàng (ITEMS) nào mua rồi bán lại sinh lời dương', () => {
  for (const item of ITEMS) {
    if (item.sellOnly) continue;
    const sellPrice = Math.floor(item.price * SHOP_SELL_MULT);
    assert.ok(
      sellPrice <= item.price,
      `Vật phẩm ${item.id} cho phép mua ${item.price} bán ${sellPrice}!`
    );
  }
  assert.ok(SHOP_SELL_MULT < 1);
});

test('35. Tài nguyên thô 5D không bị đưa vào ITEMS cửa hàng để chống vòng lặp mua-bán', () => {
  const shopIds = new Set(ITEMS.map((i) => i.id));
  for (const res of WORLD_RESOURCES_5D) {
    assert.equal(shopIds.has(res.id), false, `Tài nguyên ${res.id} không nên nằm trong danh mục mua bán cơ bản`);
    assert.ok(res.price > 0);
  }
});

console.log(`\nPhase 5D summary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
