import assert from 'node:assert/strict';
import { settleAuctionNow } from '../src/engine/livingWorld';
import { applyBreakthroughSuccess, createInitialGame } from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import {
  classifyWorldHistoryCategory,
  filterWorldHistoryEvents,
  getOfflineActivitySummary,
  getWorldEventImportance,
  resolveHistoryEntityTargets,
  retainBoundedWorldEvents,
} from '../src/engine/worldHistory';
import { destroyFactionPermanently, recordWorldEvent } from '../src/engine/worldSimulation';
import type { GameSaveData, WorldEventRecord } from '../src/types/game';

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

function makeStarterCtx() {
  return createInitialGame({
    name: 'Lich Su Tu Si',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'hoa',
    talentId: 'kiem_dao_thong_hieu',
    physiqueId: 'pham_the',
    personalityId: 'cuong_truc',
  });
}

test('Category classification and importance defaults cover all event kinds', () => {
  assert.equal(classifyWorldHistoryCategory({ kind: 'npc_dot_pha' }), 'npc');
  assert.equal(classifyWorldHistoryCategory({ kind: 'the_luc_thang_cap' }), 'faction');
  assert.equal(classifyWorldHistoryCategory({ kind: 'dau_gia_ket_thuc' }), 'faction');
  assert.equal(classifyWorldHistoryCategory({ kind: 'chien_tranh_ket_thuc' }), 'war');
  assert.equal(classifyWorldHistoryCategory({ kind: 'bien_dong_linh_khi' }), 'world_shift');
  assert.equal(classifyWorldHistoryCategory({ kind: 'truyen_thua_doat' }), 'secret_realm');
  assert.equal(classifyWorldHistoryCategory({ kind: 'player_cot_moc' }), 'player_milestone');

  assert.equal(getWorldEventImportance({ kind: 'player_cot_moc' }), 'critical');
  assert.equal(getWorldEventImportance({ kind: 'the_luc_suy_tuyet' }), 'critical');
  assert.equal(getWorldEventImportance({ kind: 'npc_dot_pha' }), 'major');
  assert.equal(getWorldEventImportance({ kind: 'bien_dong_linh_khi' }), 'normal');
});

test('retainBoundedWorldEvents preserves active + critical/major events when bounding history', () => {
  const events: WorldEventRecord[] = [];
  events.push({
    id: 'active_1',
    kind: 'bien_dong_linh_khi',
    title: 'Active Anomaly',
    summary: 'Still ongoing',
    startDay: 10,
    endDay: 25,
    status: 'active',
    processed: true,
    importance: 'normal',
  });
  events.push({
    id: 'crit_old',
    kind: 'player_cot_moc',
    title: 'Ancient Breakthrough',
    summary: 'Critical milestone',
    startDay: 5,
    status: 'resolved',
    processed: true,
    importance: 'critical',
  });
  for (let i = 0; i < 260; i++) {
    events.push({
      id: `routine_${i}`,
      kind: 'bien_dong_linh_khi',
      title: `Routine ${i}`,
      summary: 'Minor fluctuation',
      startDay: 50 + i,
      status: 'expired',
      processed: true,
      importance: 'normal',
    });
  }

  const bounded = retainBoundedWorldEvents(events, 220);
  assert.equal(bounded.length, 221); // 1 active + 220 inactive
  assert.ok(bounded.some((e) => e.id === 'active_1'), 'Active event preserved');
  assert.ok(bounded.some((e) => e.id === 'crit_old'), 'Old critical milestone preserved');
});

test('recordWorldEvent never prunes processedEventIds across 300+ events', () => {
  const ctx = makeStarterCtx();
  let world = ctx.world;
  let logs = ctx.logs;

  for (let i = 0; i < 310; i++) {
    const res = recordWorldEvent(world, logs, {
      id: `evt_dedup_${i}`,
      kind: 'bien_dong_linh_khi',
      title: `Dị tượng ${i}`,
      summary: 'Mô tả ngắn',
      startDay: i + 1,
      status: 'resolved',
    });
    assert.equal(res.recorded, true);
    world = res.world;
    logs = res.logs;
  }

  assert.equal(world.processedEventIds?.length, 310);

  // Attempting to re-record event #0 from >300 events ago MUST be rejected
  const dup = recordWorldEvent(world, logs, {
    id: 'evt_dedup_0',
    kind: 'bien_dong_linh_khi',
    title: 'Duplicate 0',
    summary: 'Should not duplicate',
    startDay: 400,
    status: 'resolved',
  });
  assert.equal(dup.recorded, false);
});

test('filterWorldHistoryEvents filters by category, continent, entity, day range, search, and sorts newest first', () => {
  const events: WorldEventRecord[] = [
    {
      id: 'e1',
      kind: 'chien_tranh_bung_no',
      title: 'Chiến sự Thanh Vân',
      summary: 'Xung đột tại Thanh Vân Trấn',
      startDay: 12,
      locationId: 'phuong_thi',
      continentId: 'dong_vuc',
      status: 'resolved',
      processed: true,
      affectedFactionIds: ['thanh_van_tong', 'u_minh_giao'],
      importance: 'major',
    },
    {
      id: 'e2',
      kind: 'npc_dot_pha',
      title: 'Lâm Thanh Đột Phá',
      summary: 'Đột phá Kim Đan',
      startDay: 40,
      locationId: 'phuong_thi',
      continentId: 'dong_vuc',
      status: 'resolved',
      processed: true,
      affectedNpcIds: ['npc_lam_thanh'],
      importance: 'critical',
    },
  ];

  const all = filterWorldHistoryEvents(events);
  assert.equal(all[0].id, 'e2');
  assert.equal(all[1].id, 'e1');

  assert.equal(filterWorldHistoryEvents(events, { category: 'war' }).length, 1);
  assert.equal(filterWorldHistoryEvents(events, { npcId: 'npc_lam_thanh' }).length, 1);
  assert.equal(filterWorldHistoryEvents(events, { factionId: 'u_minh_giao' }).length, 1);
  assert.equal(filterWorldHistoryEvents(events, { importance: 'critical' }).length, 1);
  assert.equal(filterWorldHistoryEvents(events, { dayFrom: 20, dayTo: 50 }).length, 1);
  assert.equal(filterWorldHistoryEvents(events, { search: 'Kim Đan' }).length, 1);
});

test('resolveHistoryEntityTargets disables deep-links safely for dead NPCs and destroyed factions', () => {
  const ctx = makeStarterCtx();
  const factionIds = Object.keys(ctx.world.factions ?? {});
  assert.ok(factionIds.length >= 2, 'Expected at least 2 initial factions');
  const [victimFactionId, liveFactionId] = factionIds;

  const targetNpc = { ...ctx.npcs[0], alive: false, deathDay: 25 };
  const otherNpc = { ...ctx.npcs[1], alive: true };
  const destroyedRes = destroyFactionPermanently(ctx.world, ctx.logs, victimFactionId, 'Đã sụp đổ');

  const targets = resolveHistoryEntityTargets(
    {
      id: 'e_dead_check',
      kind: 'the_luc_suy_tuyet',
      title: 'Biến cố tử trận',
      summary: 'Kiểm tra liên kết',
      startDay: 26,
      locationId: 'phuong_thi',
      status: 'resolved',
      processed: true,
      affectedNpcIds: [targetNpc.id, otherNpc.id],
      affectedFactionIds: [victimFactionId, liveFactionId],
    },
    destroyedRes.world,
    [targetNpc, otherNpc]
  );

  assert.equal(targets.npcs[0].alive, false);
  assert.equal(targets.npcs[0].canNavigate, false);
  assert.ok(targets.npcs[0].disabledReason?.includes('vẫn lạc'));

  assert.equal(targets.npcs[1].alive, true);
  assert.equal(targets.npcs[1].canNavigate, true);

  assert.equal(targets.factions[0].destroyed, true);
  assert.equal(targets.factions[0].canNavigate, false);
  assert.ok(targets.factions[0].disabledReason?.includes('diệt vong'));

  assert.equal(targets.factions[1].destroyed, false);
  assert.equal(targets.factions[1].canNavigate, true);

  assert.equal(targets.location?.canNavigate, true);
});

test('getOfflineActivitySummary aggregates exact elapsed window and handles quiet periods', () => {
  const ctx = makeStarterCtx();
  const quiet = getOfflineActivitySummary(ctx.world, 2, 10, 9);
  assert.equal(quiet.isQuiet, true);
  assert.equal(quiet.elapsedDays, 9);
  assert.equal(quiet.totalEvents, 0);

  const r1 = recordWorldEvent(ctx.world, ctx.logs, {
    id: 'w_before',
    kind: 'bien_dong_linh_khi',
    title: 'Before window',
    summary: 'Old',
    startDay: 1,
    status: 'resolved',
  });
  const r2 = recordWorldEvent(r1.world, r1.logs, {
    id: 'w_inside_major',
    kind: 'player_cot_moc',
    title: 'Inside Critical',
    summary: 'Major breakthrough',
    startDay: 7,
    status: 'resolved',
  });

  const summary = getOfflineActivitySummary(r2.world, 2, 10, 9);
  assert.equal(summary.isQuiet, false);
  assert.equal(summary.totalEvents, 1);
  assert.equal(summary.highlights[0].event.id, 'w_inside_major');
});

test('Player major breakthrough and auction settlement emit Stage 8C world events & legacy saves stay v5 compatible', () => {
  const ctx = makeStarterCtx();
  ctx.player.stage = 9;
  const brk = applyBreakthroughSuccess(ctx, true);
  assert.ok((brk.world.worldEvents ?? []).some((e) => e.kind === 'player_cot_moc'));

  // Auction settlement event
  const endedAuctionWorld = {
    ...brk.world,
    auction: {
      id: 'auc_test_round_1',
      locationId: 'phuong_thi',
      round: 1,
      status: 'ended' as const,
      startDay: 1,
      endDay: 3,
      settled: false,
      lots: [],
      bidHistory: [],
    },
  };
  const aucSave: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'auc_test',
    label: 'Test',
    savedAt: new Date().toISOString(),
    player: brk.player,
    world: endedAuctionWorld,
    npcs: brk.npcs,
    quests: brk.quests,
    logs: brk.logs,
    gameOverReason: null,
    endingType: null,
  };
  const aucRes = settleAuctionNow(aucSave);
  assert.equal(aucRes.ok, true);
  assert.ok((aucRes.save.world.worldEvents ?? []).some((e) => e.kind === 'dau_gia_ket_thuc'));

  // Legacy migration safety
  const migrated = migrateSaveData(aucSave);
  assert.equal(migrated.schemaVersion, 5);
});

console.log(`\nWorld History Tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
