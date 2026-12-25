import assert from 'node:assert/strict';
import {
  advanceTime,
  betrayNpcNarrativeAction,
  breakRomanceAction,
  confessRomanceAction,
  createInitialGame,
  executeDialogueChoiceAction,
  triggerEndingAction,
  updateQuestProgress,
} from '../src/engine/simulation';
import {
  adjustNpcRelationshipDimensions,
  evaluateEndings,
  getEligibleDialoguesForNpc,
  rollNarrativeOrigin,
} from '../src/engine/narrativeEngine';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import { FATE_BOONS, NARRATIVE_ORIGINS, STORY_ERAS, STORY_LAYERS } from '../src/data/storyBible';
import { DIALOGUE_TREES, NARRATIVE_ENDINGS, STAGE7_QUESTS, STORY_WORLD_EVENTS } from '../src/data/storyContent';
import { QUEST_MAP } from '../src/data/gameData';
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

function makeBaseInput(overrides: Partial<Parameters<typeof createInitialGame>[0]> = {}) {
  return {
    name: 'Lâm Phong',
    gender: 'Nam' as const,
    age: 18,
    originId: 'han_mon',
    spiritRootId: 'kim_linh_can',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
    ...overrides,
  };
}

function toSave(ctx: ReturnType<typeof createInitialGame>): GameSaveData {
  return {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'test_s7',
    label: 'Test Stage 7',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
    endingId: ctx.endingId ?? null,
    endingSummary: ctx.endingSummary,
  };
}

// 1. Canonical Story Bible & Content integrity
test('S7-01: Story Bible & content counts and canonical quest references', () => {
  assert.equal(STORY_ERAS.length, 6);
  assert.equal(STORY_LAYERS.length, 7);
  assert.equal(NARRATIVE_ORIGINS.length, 6);
  assert.equal(FATE_BOONS.length, 7);
  assert.equal(NARRATIVE_ENDINGS.length, 8);
  assert.equal(STAGE7_QUESTS.length, 22);
  assert.equal(DIALOGUE_TREES.length, 15);
  assert.equal(STORY_WORLD_EVENTS.length, 7);

  const init = createInitialGame(makeBaseInput({ narrativeOriginId: 'nguoi_mang_bi_mat', fateId: 'co_ngoc_tan_khuyet' }));
  const npcIds = new Set(init.npcs.map((n) => n.id));
  for (const q of STAGE7_QUESTS) {
    assert.ok(QUEST_MAP[q.id], `Quest ${q.id} missing from QUEST_MAP`);
    if (q.giverNpcId) {
      assert.ok(npcIds.has(q.giverNpcId), `Quest ${q.id} giverNpcId ${q.giverNpcId} missing from INITIAL_NPCS`);
    }
    if (q.fallbackNpcId) {
      assert.ok(npcIds.has(q.fallbackNpcId), `Quest ${q.id} fallbackNpcId ${q.fallbackNpcId} missing from INITIAL_NPCS`);
    }
  }
});

// 2. Origin randomizer + lock + never re-rolls on save/load migration
test('S7-02: Origin rolls deterministically, locks on start, and never re-rolls after save/load', () => {
  const r1 = rollNarrativeOrigin(12345);
  const r2 = rollNarrativeOrigin(12345);
  assert.equal(r1.originId, r2.originId);
  assert.equal(r1.seed, 12345);

  const ctx = createInitialGame(makeBaseInput({ narrativeOriginId: 'ke_bi_truc_xuat', originRollSeed: 42 }));
  assert.equal(ctx.player.narrative?.narrativeOriginId, 'ke_bi_truc_xuat');
  assert.equal(ctx.player.narrative?.originLocked, true);
  assert.ok(ctx.quests.some((q) => q.questId === 'q7_org_truc_xuat' && q.status === 'active'));
  assert.ok(ctx.quests.some((q) => q.questId === 'q7_org_pham_nhan' && q.status === 'locked'));

  const migrated = migrateSaveData(toSave(ctx));
  assert.equal(migrated.player.narrative?.narrativeOriginId, 'ke_bi_truc_xuat');
  assert.equal(migrated.player.narrative?.originLocked, true);
  assert.equal(migrated.schemaVersion, 5);
});

// 3. Fate Boon selection including declining fate
test('S7-03: All fate boons work and declining fate (khong_nhan_co_duyen) is valid with no hidden penalty', () => {
  const noFate = createInitialGame(makeBaseInput({ fateId: 'khong_nhan_co_duyen' }));
  assert.equal(noFate.player.narrative?.fateId, 'khong_nhan_co_duyen');
  assert.equal(noFate.player.narrative?.fateActive, false);
  assert.equal(noFate.player.narrative?.fateCostPaid, 0);

  const withFate = createInitialGame(makeBaseInput({ fateId: 'thien_dien_co_thu' }));
  assert.equal(withFate.player.narrative?.fateId, 'thien_dien_co_thu');
  assert.equal(withFate.player.narrative?.fateActive, true);
  assert.ok(withFate.quests.some((q) => q.questId === 'q7_fate_co_thu' && q.status === 'active'));
  assert.ok(noFate.quests.some((q) => q.questId === 'q7_fate_co_thu' && q.status === 'locked'));
});

// 4. Branching dialogue consequences (clues, layers, flags, World History, quest completion)
test('S7-04: Branching dialogue unlocks layers/clues, completes quest, and logs world event', () => {
  const ctx = createInitialGame(makeBaseInput({ narrativeOriginId: 'pham_nhan_cau_dao' }));
  const res = executeDialogueChoiceAction(ctx, 'dlg_main_tan_tich', 'start', 'record_and_share');
  assert.equal(res.ok, true);
  assert.ok(res.ctx.player.narrative?.discoveredLayers.includes('tan_tich'));
  assert.ok(res.ctx.player.narrative?.discoveredLayers.includes('di_bien'));
  assert.ok(res.ctx.player.narrative?.discoveredClues.some((c) => c.id === 'clue_tan_tich_bia'));
  assert.ok(res.ctx.player.narrative?.storyFlags.includes('warned_dong_lam'));
  assert.equal(res.ctx.quests.find((q) => q.questId === 'q7_main_tan_tich')?.status, 'completed');
  assert.ok(
    (res.ctx.world.worldEvents ?? []).some((e) => e.id === 's7_dlg_ev_dlg_main_tan_tich_record_and_share')
  );
  // Alternate branch check on fresh context
  const alt = executeDialogueChoiceAction(ctx, 'dlg_main_tan_tich', 'start', 'keep_for_leverage');
  assert.equal(alt.ok, true);
  assert.equal(alt.ctx.player.spiritStones, ctx.player.spiritStones + 120);
  assert.ok(alt.ctx.player.narrative?.storyFlags.includes('hoarded_array_warning'));
});

// 5. Quest deadline expiration & missable state
test('S7-05: Timed quest transitions to missed after deadlineDay', () => {
  let ctx = createInitialGame(makeBaseInput());
  const timed = ctx.quests.find((q) => q.questId === 'q7_timed_dai_hoi');
  assert.ok(timed && timed.deadlineDay !== undefined);
  assert.equal(timed!.status, 'active');

  ctx = advanceTime(ctx, (timed!.deadlineDay ?? 180) + 5, { suppressEvents: true }).ctx;
  const after = ctx.quests.find((q) => q.questId === 'q7_timed_dai_hoi');
  assert.equal(after?.status, 'missed');
});

// 6. Dead NPC fallback & Destroyed faction failure
test('S7-06: Dead NPC triggers fallback instead of softlock; destroyed faction fails faction quest', () => {
  let ctx = createInitialGame(makeBaseInput());
  const npcsWithDead = ctx.npcs.map((n) => (n.id === 'npc_to_nga' ? { ...n, alive: false } : n));
  const factionsDestroyed = {
    ...(ctx.world.factions ?? {}),
    thanh_van: { ...(ctx.world.factions!.thanh_van), destroyed: true },
  };
  ctx = { ...ctx, npcs: npcsWithDead, world: { ...ctx.world, factions: factionsDestroyed } };
  ctx = advanceTime(ctx, 2, { suppressEvents: true }).ctx;

  const tanTich = ctx.quests.find((q) => q.questId === 'q7_main_tan_tich');
  assert.equal(tanTich?.status, 'active');
  assert.equal(tanTich?.fallbackUsed, true);

  const facQuest = ctx.quests.find((q) => q.questId === 'q7_fac_thanh_van_1');
  assert.equal(facQuest?.status, 'failed');
});

// 7. Autonomous story world events fire & are idempotent across save/load
test('S7-07: Autonomous story world events fire without player action and never duplicate', () => {
  let ctx = createInitialGame(makeBaseInput());
  ctx = advanceTime(ctx, 200, { suppressEvents: true }).ctx;
  const firedStoryIds = (ctx.world.worldEvents ?? []).filter((e) => e.id.startsWith('s7_ev_')).map((e) => e.id);
  assert.ok(firedStoryIds.length >= 2, `Expected >=2 story events by day 201, got ${firedStoryIds.length}`);

  const loaded = migrateSaveData(toSave(ctx));
  const resumedCtx = {
    ...ctx,
    player: loaded.player,
    world: loaded.world,
    npcs: loaded.npcs,
    quests: loaded.quests,
    logs: loaded.logs,
  };
  const afterMore = advanceTime(resumedCtx, 10, { suppressEvents: true }).ctx;
  for (const id of firedStoryIds) {
    const count = (afterMore.world.worldEvents ?? []).filter((e) => e.id === id).length;
    assert.equal(count, 1, `Story event ${id} duplicated after save/load!`);
  }
});

// 8. Legacy v4 save migration preserves player & adds locked Stage 7 origin without re-rolling
test('S7-08: Legacy save without player.narrative migrates cleanly to Stage 7 defaults', () => {
  const ctx = createInitialGame(makeBaseInput({ originId: 'gia_toc' }));
  const save = toSave(ctx);
  delete (save.player as { narrative?: unknown }).narrative;
  save.schemaVersion = 4;
  save.version = 4;

  const migrated = migrateSaveData(save);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.player.narrative?.narrativeOriginId, 'tu_tien_gia_toc');
  assert.equal(migrated.player.narrative?.originLocked, true);
  assert.equal(migrated.player.narrative?.fateId, 'khong_nhan_co_duyen');
});

// 9. Multi-dimensional relationships, romance refusal, bonding, breakup & betrayal
test('S7-09: Multi-dim relationships & optional romance respect NPC agency, refusal, bonding, breakup, and betrayal', () => {
  let ctx = createInitialGame(makeBaseInput());

  // Refusal when low relation
  const refuse = confessRomanceAction(ctx, 'npc_to_nga');
  assert.equal(refuse.accepted, false);
  assert.equal(refuse.ctx.player.narrative?.npcRelationships?.npc_to_nga?.romanceStatus, 'rejected');

  // Advance past cooldown and raise dimensions
  ctx = { ...refuse.ctx, world: { ...refuse.ctx.world, day: 60 } };
  const boosted = adjustNpcRelationshipDimensions(ctx.player, ctx.npcs, 'npc_to_nga', {
    affection: 70,
    trust: 65,
    respect: 55,
  });
  ctx = { ...ctx, player: boosted.player, npcs: boosted.npcs };

  const accept = confessRomanceAction(ctx, 'npc_to_nga');
  assert.equal(accept.accepted, true);
  assert.equal(accept.ctx.player.narrative?.partnerNpcId, 'npc_to_nga');

  // Breakup
  const broke = breakRomanceAction(accept.ctx, 'npc_to_nga', 'Đạo lộ bất đồng');
  assert.equal(broke.ok, true);
  assert.equal(broke.ctx.player.narrative?.partnerNpcId, null);
  assert.equal(broke.ctx.player.narrative?.npcRelationships?.npc_to_nga?.romanceStatus, 'broken');

  // Betrayal blocks future romance
  const betray = betrayNpcNarrativeAction(ctx, 'npc_su_nu', 'Lợi dụng dược liệu');
  assert.ok((betray.ctx.player.narrative?.npcRelationships?.npc_su_nu?.grudge ?? 0) >= 40);
  const afterBetray = confessRomanceAction(betray.ctx, 'npc_su_nu');
  assert.equal(afterBetray.accepted, false);
});

// 10. All 8 Endings evaluation, exclusions & triggering summary
test('S7-10: All 8 endings evaluate cleanly with exclusions and trigger complete epilogue summary', () => {
  const base = createInitialGame(makeBaseInput());

  const initEvals = evaluateEndings(base.player, base.world, base.npcs, base.quests);
  assert.equal(initEvals.length, 8);
  assert.ok(initEvals.every((e) => !e.eligible));

  // Qualifying for truong_sinh_van_dao & vo_danh_van_co
  const highCtx = {
    ...base,
    player: {
      ...base.player,
      realmIndex: 7,
      mindset: 80,
      karma: 10,
      narrative: {
        ...base.player.narrative!,
        stance: 'thu_thien' as const,
        discoveredLayers: ['tan_tich', 'di_bien', 'thuong_co', 'nghich_thien', 'thien_dien'] as const as any,
        arrayIntegrity: 80,
      },
    },
  };
  const evals = evaluateEndings(highCtx.player, highCtx.world, highCtx.npcs, highCtx.quests);
  assert.equal(evals.find((e) => e.endingId === 'truong_sinh_van_dao')?.eligible, true);
  assert.equal(evals.find((e) => e.endingId === 'nghich_thien_pha_dao')?.excluded, true);
  assert.equal(evals.find((e) => e.endingId === 'ma_chu_duong_the')?.eligible, false);

  const triggered = triggerEndingAction(highCtx, 'truong_sinh_van_dao');
  assert.equal(triggered.ok, true);
  assert.equal(triggered.ctx.endingId, 'truong_sinh_van_dao');
  assert.ok(triggered.ctx.endingSummary?.epilogue.length);
  assert.ok((triggered.ctx.endingSummary?.factionFateSummary.length ?? 0) > 0);
  assert.ok((triggered.ctx.endingSummary?.npcFateSummary.length ?? 0) > 0);

  // Save/load preserves endingSummary
  const migrated = migrateSaveData(toSave(triggered.ctx));
  assert.equal(migrated.endingId, 'truong_sinh_van_dao');
  assert.equal(migrated.endingSummary?.title, triggered.ctx.endingSummary?.title);
});

// 11. Audit Regression: oneTime dialogue cannot be exploited twice
test('S7-11: oneTime dialogue rejects repeat execution and prevents duplicate rewards', () => {
  const ctx = createInitialGame(makeBaseInput());
  const first = executeDialogueChoiceAction(ctx, 'dlg_main_tan_tich', 'start', 'keep_for_leverage');
  assert.equal(first.ok, true);
  const stonesAfterFirst = first.ctx.player.spiritStones;
  assert.equal(stonesAfterFirst, ctx.player.spiritStones + 120);

  const second = executeDialogueChoiceAction(first.ctx, 'dlg_main_tan_tich', 'start', 'keep_for_leverage');
  assert.equal(second.ok, false);
  assert.equal(second.ctx.player.spiritStones, stonesAfterFirst);
});

// 12. Audit Regression: Fallback NPC handles dialogue & receives relation deltas when primary NPC is dead
test('S7-12: Fallback NPC runs dialogue and receives relation deltas without mutating dead primary NPC', () => {
  let ctx = createInitialGame(makeBaseInput());
  ctx = {
    ...ctx,
    npcs: ctx.npcs.map((n) => (n.id === 'npc_to_nga' ? { ...n, alive: false, relation: 0 } : n)),
  };
  const fallbackDlgs = getEligibleDialoguesForNpc('w5_npc_08', ctx.player, ctx.world, ctx.npcs, ctx.quests);
  assert.ok(fallbackDlgs.some((d) => d.id === 'dlg_main_tan_tich'));

  const fbBefore = ctx.player.narrative?.npcRelationships?.w5_npc_08?.interest ?? 0;
  const deadBefore = ctx.player.narrative?.npcRelationships?.npc_to_nga?.interest ?? 0;
  const res = executeDialogueChoiceAction(ctx, 'dlg_main_tan_tich', 'start', 'keep_for_leverage', 'w5_npc_08');
  assert.equal(res.ok, true);
  assert.equal(res.ctx.quests.find((q) => q.questId === 'q7_main_tan_tich')?.status, 'completed');
  assert.ok((res.ctx.player.narrative?.npcRelationships?.w5_npc_08?.interest ?? 0) > fbBefore);
  assert.equal(res.ctx.player.narrative?.npcRelationships?.npc_to_nga?.interest ?? 0, deadBefore);
});

// 13. Audit Regression: Destroyed faction / failed / claimed quests hide their dialogues
test('S7-13: Destroyed faction or failed/missed/claimed quest suppresses dialogue trigger', () => {
  let ctx = createInitialGame(makeBaseInput());
  ctx = {
    ...ctx,
    world: {
      ...ctx.world,
      factions: {
        ...(ctx.world.factions ?? {}),
        thanh_van: { ...(ctx.world.factions!.thanh_van), destroyed: true },
      },
    },
    quests: ctx.quests.map((q) => (q.questId === 'q7_fac_thanh_van_1' ? { ...q, status: 'failed' as const } : q)),
  };
  const dlgs = getEligibleDialoguesForNpc('npc_diep_phong', ctx.player, ctx.world, ctx.npcs, ctx.quests);
  assert.ok(!dlgs.some((d) => d.id === 'dlg_fac_thanh_van'));
});

// 14. Audit Regression: Targetless secret_realm_clear quest completes cleanly
test('S7-14: Targetless secret_realm_clear quest (q7_main_di_bien) completes on clearing any secret realm', () => {
  let ctx = createInitialGame(makeBaseInput());
  ctx = {
    ...ctx,
    quests: ctx.quests.map((q) => (q.questId === 'q7_main_di_bien' ? { ...q, status: 'active' as const } : q)),
    player: { ...ctx.player, clearedSecretRealmIds: ['sr_huyen_am'] },
  };
  const updated = updateQuestProgress(ctx);
  assert.equal(updated.quests.find((q) => q.questId === 'q7_main_di_bien')?.status, 'completed');
});

// 15. Audit Regression: Romance cooldown, legacy npc.relation sync & persistence
test('S7-15: Romance cooldown blocks immediate re-confession and multi-dim syncs npc.relation across save/load', () => {
  let ctx = createInitialGame(makeBaseInput());
  const firstRefuse = confessRomanceAction(ctx, 'npc_to_nga');
  assert.equal(firstRefuse.accepted, false);

  const immediateRetry = confessRomanceAction(firstRefuse.ctx, 'npc_to_nga');
  assert.equal(immediateRetry.ok, false);
  assert.equal(immediateRetry.accepted, false);

  const boosted = adjustNpcRelationshipDimensions(immediateRetry.ctx.player, immediateRetry.ctx.npcs, 'npc_to_nga', {
    affection: 60,
    trust: 50,
    respect: 40,
  });
  const npcSynced = boosted.npcs.find((n) => n.id === 'npc_to_nga');
  assert.ok((npcSynced?.relation ?? 0) > 20);

  const migrated = migrateSaveData(toSave({ ...immediateRetry.ctx, player: boosted.player, npcs: boosted.npcs }));
  assert.equal(migrated.player.narrative?.npcRelationships?.npc_to_nga?.romanceStatus, 'rejected');
  assert.equal(migrated.npcs.find((n) => n.id === 'npc_to_nga')?.relation, npcSynced?.relation);
});

// 16. Audit Regression: Cannot trigger conflicting simultaneous endings
test('S7-16: Triggering a second ending is blocked once endingId or gameOverReason is set', () => {
  const base = createInitialGame(makeBaseInput());
  const richCtx = {
    ...base,
    player: {
      ...base.player,
      realmIndex: 7,
      mindset: 80,
      karma: 10,
      narrative: { ...base.player.narrative!, stance: 'thu_thien' as const, arrayIntegrity: 80 },
    },
  };
  const first = triggerEndingAction(richCtx, 'truong_sinh_van_dao');
  assert.equal(first.ok, true);
  const second = triggerEndingAction(first.ctx, 'vo_danh_van_co');
  assert.equal(second.ok, false);
  assert.equal(second.ctx.endingId, 'truong_sinh_van_dao');
});

// 17. Audit Regression: Legacy v1..v5 saves without narrative all migrate cleanly preserving assets
test('S7-17: Legacy v1..v5 saves missing narrative migrate to v5 without losing stones/items/realm', () => {
  for (const oldVer of [1, 2, 3, 4, 5]) {
    const base = createInitialGame(makeBaseInput({ originId: 'tan_tu' }));
    const save = toSave({
      ...base,
      player: { ...base.player, spiritStones: 777, realmIndex: 2, stage: 4 },
    });
    delete (save.player as { narrative?: unknown }).narrative;
    save.schemaVersion = oldVer;
    save.version = oldVer;
    const migrated = migrateSaveData(save);
    assert.equal(migrated.schemaVersion, 5);
    assert.equal(migrated.player.spiritStones, 777);
    assert.equal(migrated.player.realmIndex, 2);
    assert.equal(migrated.player.narrative?.narrativeOriginId, 'tan_tu_luu_lac');
    assert.equal(migrated.player.narrative?.originLocked, true);
  }
});

console.log(`\nStage 7 Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
