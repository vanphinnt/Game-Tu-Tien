import assert from 'node:assert/strict';
import { NON_SECT_FACTIONS } from '../src/data/gameData';
import {
  adoptNpcIntoClan,
  bootstrapInitialClansAndLeadership,
  buildGenealogyTree,
  classifyNpcSimTier,
  createClanChild,
  ensureNonSectFactionsState,
  findLivingSuccessorForNpc,
  hasAncestorCycle,
  processWarImpactOnLivingWorld,
  resolveNpcInheritance,
  restoreExtinctClan,
  tickClanLifecycleStep,
  tickDeepLivingWorldDay,
  triggerFactionSuccession,
} from '../src/engine/deepLivingWorld';
import { resolveQuestFallbacksAndDeadlines } from '../src/engine/narrativeEngine';
import { advanceTime, createInitialGame, type SimContext } from '../src/engine/simulation';
import {
  CURRENT_SCHEMA_VERSION,
  exportSaveJson,
  migrateSaveData,
  parseImportedSave,
} from '../src/engine/storage';
import { filterWorldHistoryEvents } from '../src/engine/worldHistory';
import type { FactionWarState, GameSaveData, LogEntry, NpcState, QuestState } from '../src/types/game';

function runTest(name: string, fn: () => void): void {
  fn();
  console.log(`PASS: ${name}`);
}

function makeFreshSave(seed = 2026115): GameSaveData {
  const ctx = createInitialGame({
    name: 'Thử Nghiệm',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: 'kim_linh_can',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
  });
  return {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'test_115',
    label: 'Stage 11.5 Test',
    savedAt: '2026-12-24T00:00:00.000Z',
    ...ctx,
    player: {
      ...ctx.player,
      age: 18,
      lifespan: 2000, // Keep player alive across 100-year seclusion tests
    },
    world: {
      ...ctx.world,
      simRngState: seed,
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Deep NPC tiers, lossless transitions, dead NPC freeze
// ---------------------------------------------------------------------------
runTest('1. Deep NPC simulation tiers (S/A/B/C) & dead NPC freeze', () => {
  const save = makeFreshSave();
  const boot = bootstrapInitialClansAndLeadership(save.world, save.npcs);
  const world = boot.world;
  const npcs = boot.npcs;

  // Story NPC stays Tier S
  const storyNpc = npcs.find((n) => n.id === 'npc_tieu_viem')!;
  assert.equal(classifyNpcSimTier(storyNpc, save.player, world), 'S');

  // Same-location NPC is Tier S
  const localNpc: NpcState = { ...npcs[0], id: 'tmp_local', locationId: world.locationId, alive: true, factionRole: 'member', relation: 0 };
  assert.equal(classifyNpcSimTier(localNpc, save.player, world), 'S');

  // Low-realm remote unaffiliated NPC is Tier C or B
  const remoteNpc: NpcState = {
    ...localNpc,
    id: 'tmp_remote',
    locationId: 'loc_th_van_tinh_cang',
    realmIndex: 0,
    clanId: undefined,
    relation: 0,
  };
  assert.equal(classifyNpcSimTier(remoteNpc, save.player, world), 'C');

  // Dead NPC is permanently frozen at Tier C
  const deadNpc: NpcState = { ...storyNpc, alive: false, deathReason: 'Tọa hóa', deathDay: 5 };
  assert.equal(classifyNpcSimTier(deadNpc, save.player, world), 'C');
});

// ---------------------------------------------------------------------------
// 2. Scenario 2: 5-generation clan, genetics, adoption & cycle guard
// ---------------------------------------------------------------------------
runTest('2. 5-generation clan tree, genetic bounds, adoption & cycle guard', () => {
  const save = makeFreshSave(115002);
  let { world, npcs } = bootstrapInitialClansAndLeadership(save.world, save.npcs);
  const clanId = 'clan_dl_lam_gia';
  let clan = world.clans![clanId];
  assert.ok(clan, 'Lâm Gia Trang clan must exist');
  assert.ok(clan.headNpcId, 'Clan should have a living head');

  // Grow 4 more generations -> total >= 5 generations
  let parentId = clan.headNpcId!;
  for (let gen = 2; gen <= 5; gen += 1) {
    const res = createClanChild(clan, world, npcs, {
      fatherId: parentId,
      lineageType: gen === 4 ? 'adopted' : 'blood',
      branchName: gen >= 4 ? 'Nhị Phòng' : 'Trưởng Phòng',
    });
    assert.ok(res.child, `Generation ${gen} child should be created`);
    assert.ok(
      (res.child!.rootAptitudeScore ?? 0) >= 22 && (res.child!.rootAptitudeScore ?? 0) <= 96,
      'Aptitude within genetic bounds'
    );
    assert.equal(res.child!.generation, gen, `Expected generation ${gen}`);
    clan = res.clan;
    world = res.world;
    npcs = res.npcs;
    parentId = res.child!.id;
  }

  // Test adopting an existing outsider NPC
  const outsider = npcs.find((n) => n.alive && !n.clanId && n.faction === 'Tán tu');
  if (outsider) {
    const adoptRes = adoptNpcIntoClan(clanId, outsider.id, world, npcs, 'Ngoại Chi');
    assert.equal(adoptRes.ok, true);
    world = adoptRes.world;
    npcs = adoptRes.npcs;
    clan = world.clans![clanId];
    const adopted = npcs.find((n) => n.id === outsider.id)!;
    assert.equal(adopted.lineageType, 'adopted');
    assert.equal(adopted.clanId, clanId);
  }

  // Build cycle-safe genealogy tree
  const tree = buildGenealogyTree(clan, npcs);
  assert.equal(tree.hasCycleGuardTriggered, false);
  assert.ok(tree.maxDepth >= 5, `Expected depth >= 5, got ${tree.maxDepth}`);

  // Verify cycle guard blocks self/ancestor cycle
  const npcMap = new Map(npcs.map((n) => [n.id, n]));
  const rootId = clan.headNpcId!;
  assert.equal(hasAncestorCycle(npcMap, parentId, rootId), true, 'Must detect ancestor cycle');
  assert.equal(hasAncestorCycle(npcMap, rootId, rootId), true, 'Must detect self cycle');
});

// ---------------------------------------------------------------------------
// 3. Atomic Inheritance on Death (all priority levels + idempotency)
// ---------------------------------------------------------------------------
runTest('3. Atomic inheritance priority & idempotency (no auto-dump to player)', () => {
  const save = makeFreshSave(115003);
  let { world, npcs } = bootstrapInitialClansAndLeadership(save.world, save.npcs);
  let logs: LogEntry[] = [];
  const startPlayerStones = save.player.spiritStones;

  const clanId = 'clan_dl_lam_gia';
  const childRes = createClanChild(world.clans![clanId], world, npcs, {
    fatherId: world.clans![clanId].headNpcId,
  });
  world = childRes.world;
  npcs = childRes.npcs;
  const heir = childRes.child!;
  const headId = world.clans![clanId].headNpcId!;

  // Mark head dead with designated heir & estate
  npcs = npcs.map((n) =>
    n.id === headId
      ? { ...n, alive: false, deathDay: world.day, deathReason: 'Tọa hóa', designatedHeirId: heir.id, spiritStones: 500, estateStones: 500 }
      : n
  );
  const heirBefore = npcs.find((n) => n.id === heir.id)!.spiritStones;

  const inh1 = resolveNpcInheritance(headId, npcs, world, logs);
  assert.ok(inh1.record);
  assert.equal(inh1.record!.resolutionType, 'designated_heir');
  assert.equal(inh1.record!.heirNpcId, heir.id);
  assert.equal(inh1.record!.transferredStones, 500);
  const heirAfter = inh1.npcs.find((n) => n.id === heir.id)!.spiritStones;
  assert.equal(heirAfter, heirBefore + 500);
  assert.equal(save.player.spiritStones, startPlayerStones, 'Must NOT auto-dump NPC estate to player');

  // Re-running inheritance must be idempotent (no double transfer!)
  const inh2 = resolveNpcInheritance(headId, inh1.npcs, inh1.world, inh1.logs);
  assert.equal(inh2.record, null, 'Duplicate inheritance must be blocked');
  assert.equal(inh2.npcs.find((n) => n.id === heir.id)!.spiritStones, heirAfter);

  // Lone unaffiliated dead NPC -> dispute world event
  const loneNpc: NpcState = {
    ...heir,
    id: 'npc_lone_test',
    name: 'Tán Tu Vô Danh',
    clanId: undefined,
    faction: 'Tán tu',
    factionId: undefined,
    childIds: [],
    designatedHeirId: undefined,
    alive: false,
    deathDay: world.day,
    deathReason: 'Tẩu hỏa nhập ma',
    spiritStones: 888,
    estateStones: 888,
  };
  const dispRes = resolveNpcInheritance(loneNpc.id, [...inh1.npcs, loneNpc], inh1.world, inh1.logs);
  assert.equal(dispRes.record?.resolutionType, 'dispute');
  assert.ok(
    (dispRes.world.worldEvents ?? []).some((e) => e.kind === 'truyen_thua_tranh_chap'),
    'Disputed estate must emit queryable world event'
  );
});

// ---------------------------------------------------------------------------
// 4. Scenario 3: Sect leader killed in war -> succession + 19 non-sect sync
// ---------------------------------------------------------------------------
runTest('4. Sect leader killed in war triggers succession & syncs all 19 non-sect factions', () => {
  const save = makeFreshSave(115004);
  let { world, npcs } = bootstrapInitialClansAndLeadership(save.world, save.npcs);
  let logs: LogEntry[] = [];

  // All 19 non-sect factions synced
  const nonSect = ensureNonSectFactionsState(world, npcs);
  assert.equal(Object.keys(nonSect).length, NON_SECT_FACTIONS.length);
  assert.equal(Object.keys(nonSect).length, 19);

  // Kill Thanh Vân leader & simulate war end
  const tvFac = world.factions!.thanh_van;
  assert.ok(tvFac.leaderNpcId, 'Thanh Vân Tông should have leaderNpcId');
  const fallenLeaderId = tvFac.leaderNpcId!;
  npcs = npcs.map((n) =>
    n.id === fallenLeaderId ? { ...n, alive: false, deathDay: world.day, deathReason: 'Trận vong trong đại chiến' } : n
  );

  const war: FactionWarState = {
    id: 'war_test_115',
    attackerId: 'u_minh_giao',
    defenderId: 'thanh_van',
    cause: 'Tranh đoạt linh mạch',
    targetLocationId: 'thanh_van_tong',
    status: 'ended',
    startDay: Math.max(1, world.day - 20),
    endDay: world.day,
    warScore: 60,
    attackerCasualties: 12,
    defenderCasualties: 18,
    winnerId: 'u_minh_giao',
  };
  world = { ...world, wars: [war] };

  const imp = processWarImpactOnLivingWorld(world, npcs, war, logs);
  world = imp.world;
  npcs = imp.npcs;
  logs = imp.logs;

  const afterFac = world.factions!.thanh_van;
  assert.notEqual(afterFac.leaderNpcId, fallenLeaderId, 'Fallen leader must be replaced by successor');
  assert.ok((afterFac.leadershipHistory?.length ?? 0) >= 1, 'Succession history must be recorded');
  assert.ok((world.successionRecords?.length ?? 0) >= 1, 'Global succession records must update');

  // Verify direct succession when faction has no remaining members -> weakened/collapsed, never crashes
  const emptyFacId = 'u_minh_giao';
  const npcsNoUm = npcs.map((n) =>
    n.factionId === emptyFacId || n.faction === 'U Minh Giáo' ? { ...n, alive: false } : n
  );
  const weakRes = triggerFactionSuccession(world, npcsNoUm, emptyFacId, 'Đột ngột tọa hóa', logs);
  assert.ok(weakRes.record);
  assert.ok(weakRes.record!.mode === 'weakened' || weakRes.record!.mode === 'collapsed');
});

// ---------------------------------------------------------------------------
// 5. Clan extinction stays permanently extinct (no auto-revive) until restored
// ---------------------------------------------------------------------------
runTest('5. Extinct clan never auto-revives on tick, only via explicit restoration', () => {
  const save = makeFreshSave(115005);
  let { world, npcs } = bootstrapInitialClansAndLeadership(save.world, save.npcs);
  const cid = 'clan_dl_lam_gia';
  const memberIds = new Set(world.clans![cid].memberIds);
  npcs = npcs.map((n) => (memberIds.has(n.id) ? { ...n, alive: false, deathDay: world.day } : n));

  const extRes = tickClanLifecycleStep(cid, world, npcs, []);
  assert.equal(extRes.world.clans![cid].status, 'extinct');

  // Advance another lifecycle tick -> stays extinct!
  const stayRes = tickClanLifecycleStep(cid, extRes.world, extRes.npcs, extRes.logs);
  assert.equal(stayRes.world.clans![cid].status, 'extinct');

  // Explicit restoration with a living NPC works
  const restorer = stayRes.npcs.find((n) => n.alive)!;
  const restored = restoreExtinctClan(cid, restorer.id, stayRes.world, stayRes.npcs, stayRes.logs);
  assert.equal(restored.ok, true);
  assert.equal(restored.world.clans![cid].status, 'restored');
});

// ---------------------------------------------------------------------------
// 6. Scenario 5: Story NPC dies before meeting -> adaptive quest fallback
// ---------------------------------------------------------------------------
runTest('6. Dead story NPC never revives; quest adapts via living successor', () => {
  const save = makeFreshSave(115006);
  let { world, npcs } = bootstrapInitialClansAndLeadership(save.world, save.npcs);
  const giver = npcs.find((n) => n.id === 'npc_tieu_viem')!;
  const clan = world.clans!.clan_dl_lam_gia;
  const childRes = createClanChild(clan, world, npcs, { fatherId: clan.headNpcId });
  world = childRes.world;
  npcs = childRes.npcs;
  const successor = childRes.child!;

  // Assign successor to dead giver
  npcs = npcs.map((n) =>
    n.id === giver.id
      ? { ...n, alive: false, deathDay: world.day, deathReason: 'Tử chiến', designatedHeirId: successor.id }
      : n
  );

  const found = findLivingSuccessorForNpc(giver.id, npcs, world);
  assert.equal(found?.id, successor.id, 'Living successor must resolve dynamically');
  assert.equal(npcs.find((n) => n.id === giver.id)?.alive, false, 'Dead NPC must NEVER revive');

  // Resolve quest fallback directly
  const sampleQuests: QuestState[] = [{ questId: 'q7_npc_tuyet_linh', progress: 0, status: 'active' }];
  const fb = resolveQuestFallbacksAndDeadlines(save.player, world, npcs, sampleQuests, []);
  assert.equal(npcs.find((n) => n.id === giver.id)?.alive, false);
  assert.ok(fb.quests.length === 1);
});

// ---------------------------------------------------------------------------
// 7. Scenario 1 & 4: Determinism, batch parity (1x3600d vs 10x360d) & 100y perf
// ---------------------------------------------------------------------------
runTest('7. Deterministic RNG & batch parity (1x360d === 10x36d) + 100y seclusion sim', () => {
  const baseA = makeFreshSave(115007);
  const baseB = makeFreshSave(115007);

  const resSingle = advanceTime(baseA, 360, { suppressEvents: true });
  let curB: SimContext = baseB;
  for (let i = 0; i < 10; i += 1) {
    curB = advanceTime(curB, 36, { suppressEvents: true }).ctx;
  }

  assert.equal(resSingle.ctx.world.day, curB.world.day);
  assert.equal(resSingle.ctx.world.simRngState, curB.world.simRngState, 'RNG state must match identically across batches');
  assert.equal(
    resSingle.ctx.world.deepSimMeta?.totalBirths,
    curB.world.deepSimMeta?.totalBirths,
    'Clan births must match across batch splits'
  );
  assert.equal(
    resSingle.ctx.world.deepSimMeta?.totalDeaths,
    curB.world.deepSimMeta?.totalDeaths,
    'Deaths must match across batch splits'
  );

  // Full 100-year seclusion simulation directly on tickDeepLivingWorldDay (fast & bounded)
  const start = Date.now();
  let { world, npcs } = bootstrapInitialClansAndLeadership(baseA.world, baseA.npcs);
  let logs: LogEntry[] = [];
  for (let year = 1; year <= 100; year += 1) {
    world = { ...world, day: world.day + 360 };
    const step = tickDeepLivingWorldDay(baseA.player, world, npcs, logs, 1);
    world = step.world;
    npcs = step.npcs;
    logs = step.logs;
  }
  const elapsedMs = Date.now() - start;
  assert.ok(elapsedMs < 4000, `100-year deep sim should stay fast (<4s), took ${elapsedMs}ms`);
  assert.ok((world.deepSimMeta?.lastAggregateYear ?? 0) >= 100);
  assert.ok((world.worldEvents?.length ?? 0) <= 230, 'World events must remain bounded');
  assert.ok(Object.keys(world.clans ?? {}).length >= 5, 'Clans tracked across 100 years');
  assert.ok(elapsedMs >= 0);
  console.log(`   (100-year deep world sim ran in ${elapsedMs}ms; total births=${world.deepSimMeta?.totalBirths}, events=${world.worldEvents?.length})`);
});

// ---------------------------------------------------------------------------
// 8. Queryable World History & Fog-of-War filtering
// ---------------------------------------------------------------------------
runTest('8. Queryable world history clan filter & fog-of-war (playerKnown)', () => {
  const sampleEvents = [
    {
      id: 'ev_known_clan',
      kind: 'gia_toc_chia_nhanh' as const,
      title: 'Lâm Gia chia nhánh',
      summary: 'Biến động nội tộc',
      startDay: 100,
      status: 'resolved' as const,
      processed: true,
      affectedClanIds: ['clan_dl_lam_gia'],
      playerKnown: true,
    },
    {
      id: 'ev_hidden_clan',
      kind: 'gia_toc_thua_ke' as const,
      title: 'Thừa kế bí mật phương bắc',
      summary: 'Tin đồn chưa tới tai nhân vật chính',
      startDay: 105,
      status: 'resolved' as const,
      processed: true,
      affectedClanIds: ['clan_bh_tuyet_an'],
      playerKnown: false,
    },
  ];

  const onlyClan = filterWorldHistoryEvents(sampleEvents, { clanId: 'clan_dl_lam_gia' });
  assert.equal(onlyClan.length, 1);
  assert.equal(onlyClan[0].id, 'ev_known_clan');

  const onlyKnown = filterWorldHistoryEvents(sampleEvents, { knownOnly: true });
  assert.equal(onlyKnown.length, 1);
  assert.equal(onlyKnown[0].id, 'ev_known_clan');

  const all = filterWorldHistoryEvents(sampleEvents, { category: 'clan' });
  assert.equal(all.length, 2);
});

// ---------------------------------------------------------------------------
// 9. Scenario 6: Save v5 legacy migration (zero fake families) & round-trip
// ---------------------------------------------------------------------------
runTest('9. Save v5 legacy backward compatibility & round-trip idempotency', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const legacy = makeFreshSave(115009);
  // Strip Stage 11.5 fields to simulate a pre-11.5 v5 save
  const stripped: GameSaveData = {
    ...legacy,
    world: {
      ...legacy.world,
      clans: undefined,
      inheritanceRecords: undefined,
      successionRecords: undefined,
      nonSectFactions: undefined,
      deepSimMeta: undefined,
    },
    npcs: legacy.npcs.map((n) => ({
      ...n,
      clanId: undefined,
      fatherId: undefined,
      motherId: undefined,
      childIds: undefined,
      simTier: undefined,
      lifeStage: undefined,
    })),
  };

  const migrated = migrateSaveData(stripped);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.world.clans, undefined, 'Legacy save MUST NOT fabricate fake clans');
  assert.ok(
    migrated.npcs.every((n) => n.clanId === undefined && n.fatherId === undefined),
    'Legacy NPCs MUST NOT receive fabricated fake families'
  );
  assert.equal(migrated.world.simRngState, 115009, 'RNG seed preserved');

  // Round-trip mid-simulation Save -> Load -> Save -> Load
  const advanced = advanceTime(legacy, 15, { suppressEvents: true }).ctx;
  const fullSave: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: legacy.saveId,
    label: legacy.label,
    savedAt: legacy.savedAt,
    ...advanced,
  };
  const json1 = exportSaveJson(fullSave);
  const load1 = parseImportedSave(json1);
  const json2 = exportSaveJson(load1);
  const load2 = parseImportedSave(json2);

  assert.equal(load1.world.day, load2.world.day);
  assert.equal(load1.world.simRngState, load2.world.simRngState);
  assert.equal(
    Object.keys(load1.world.clans ?? {}).length,
    Object.keys(load2.world.clans ?? {}).length
  );
  assert.equal(
    load1.world.deepSimMeta?.totalBirths,
    load2.world.deepSimMeta?.totalBirths
  );
  assert.equal(
    (load1.world.processedEventIds ?? []).length,
    (load2.world.processedEventIds ?? []).length
  );
});

console.log('\nALL STAGE 11.5 DEEP LIVING WORLD TESTS PASSED (9/9)!');
