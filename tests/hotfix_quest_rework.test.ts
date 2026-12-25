import assert from 'node:assert/strict';
import {
  MAIN_STORY_CHAPTERS,
  MAIN_STORY_QUESTS,
  QUEST_CATEGORIES,
  resolveQuestCategory,
} from '../src/data/quests';
import { QUEST_MAP, QUESTS, REALMS } from '../src/data/gameData';
import { STAGE11_QUESTS } from '../src/data/questProgressionData';
import { computeBalancedQuestRewardsV2 } from '../src/data/quests/rewardBalance';
import { resolveQuestAction } from '../src/engine/questActionResolver';
import {
  canAcceptQuest,
  canClaimQuestReward,
  canCompleteQuest,
  canProgressQuest,
  canUnlockQuest,
  checkQuestEligibility,
  dispatchQuestEvent,
  getQuestCountsByCategory,
  syncAllQuests,
} from '../src/engine/questCore';
import {
  acceptQuestAction,
  advanceTime,
  claimQuestReward,
  createInitialGame,
  doSectMission,
  executeDialogueChoiceAction,
  setTrackedQuestAction,
  toggleMainStoryPausedAction,
  updateQuestProgress,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import type { GameSaveData, QuestState } from '../src/types/game';

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL: ${name}`);
    console.error('   ', err instanceof Error ? err.message : err);
  }
}

function makeFresh(seed = 101) {
  return createInitialGame({
    name: 'KiemThuNhan',
    gender: 'Nam',
    age: 16,
    originId: 'pham_nhan',
    spiritRootId: 'kim_moc_thuy',
    talentId: 'kien_tam',
    physiqueId: 'pham_the',
    personalityId: 'on_hoa',
    originRollSeed: seed,
  });
}

console.log('=== MASTER HOTFIX: QUEST SYSTEM REWORK TEST SUITE ===');

runTest('1. Luyện Khí (realm 0) KHÔNG thể mở/nhận/tiến độ/hoàn thành/nhận thưởng nhiệm vụ Trúc Cơ..Đăng Tiên', () => {
  const ctx = makeFresh();
  assert.equal(ctx.player.realmIndex, 0);

  const highRealmQuests = QUESTS.filter((q) => (q.minRealm ?? 0) >= 1);
  assert.ok(highRealmQuests.length >= 25, `Cần nhiều nhiệm vụ cảnh giới >= 1, hiện có ${highRealmQuests.length}`);

  // None of them may start active
  for (const def of highRealmQuests) {
    const qs = ctx.quests.find((q) => q.questId === def.id);
    assert.ok(qs, `Thiếu questState cho ${def.id}`);
    assert.equal(qs.status, 'locked', `${def.id} (minRealm=${def.minRealm}) không được phép active ở Luyện Khí!`);

    assert.equal(canUnlockQuest(ctx.player, ctx.world, ctx.npcs, ctx.quests, def.id).ok, false, `canUnlockQuest leaked for ${def.id}`);
    assert.equal(canAcceptQuest(ctx.player, ctx.world, ctx.npcs, ctx.quests, def.id).ok, false, `canAcceptQuest leaked for ${def.id}`);

    const acc = acceptQuestAction(ctx, def.id);
    assert.equal(acc.ok, false, `acceptQuestAction leaked for ${def.id}`);

    // Even if forced active/completed, guards must block progress, complete, and claim
    const forcedActive = ctx.quests.map((q) =>
      q.questId === def.id ? { ...q, status: 'active' as const, progress: def.targetCount } : q
    );
    assert.equal(canProgressQuest(ctx.player, ctx.world, ctx.npcs, forcedActive, def.id).ok, false, `canProgressQuest leaked for ${def.id}`);
    assert.equal(canCompleteQuest(ctx.player, ctx.world, ctx.npcs, forcedActive, def.id).ok, false, `canCompleteQuest leaked for ${def.id}`);

    const forcedDone = ctx.quests.map((q) =>
      q.questId === def.id ? { ...q, status: 'completed' as const, progress: def.targetCount } : q
    );
    assert.equal(canClaimQuestReward(ctx.player, ctx.world, ctx.npcs, forcedDone, def.id).ok, false, `canClaimQuestReward leaked for ${def.id}`);
    const claimRes = claimQuestReward({ ...ctx, quests: forcedDone }, def.id);
    assert.equal(claimRes.ok, false, `claimQuestReward leaked for ${def.id}`);
  }

  // Specific check: Đại Thừa (realm 7) Stage 11 quest
  const daiThua = STAGE11_QUESTS.find((q) => q.minRealm === 7);
  assert.ok(daiThua, 'Phải có nhiệm vụ Đại Thừa trong STAGE11_QUESTS');
  const dtElig = checkQuestEligibility(ctx.player, ctx.world, ctx.npcs, ctx.quests, daiThua.id, 'accept');
  assert.equal(dtElig.ok, false);
  assert.equal(dtElig.realmLocked, true);
  assert.ok(dtElig.reason?.includes(REALMS[7].name), `Lý do khóa phải nêu rõ ${REALMS[7].name}, nhận được: ${dtElig.reason}`);
});

runTest('2. Đủ 11 loại nhiệm vụ độc lập đều có dữ liệu thực và resolveQuestCategory hợp lệ', () => {
  const ctx = makeFresh();
  const counts = getQuestCountsByCategory(ctx.quests);
  assert.equal(QUEST_CATEGORIES.length, 11);
  for (const cat of QUEST_CATEGORIES) {
    assert.ok(counts[cat] >= 1, `Danh mục ${cat} phải có ít nhất 1 nhiệm vụ, hiện có ${counts[cat]}`);
  }
  for (const def of QUESTS) {
    const cat = resolveQuestCategory(def);
    assert.ok(QUEST_CATEGORIES.includes(cat), `Category không hợp lệ cho ${def.id}: ${cat}`);
  }
});

runTest('3. Cốt truyện chính 10 chương liên kết tuần tự theo cảnh giới 0..9 và hỗ trợ tạm hoãn Sandbox', () => {
  assert.equal(MAIN_STORY_CHAPTERS.length, 15);
  for (let i = 0; i < 10; i++) {
    assert.equal(MAIN_STORY_CHAPTERS[i].chapter, i + 1);
    assert.equal(MAIN_STORY_CHAPTERS[i].recommendedRealm, i);
    assert.ok(MAIN_STORY_CHAPTERS[i].questIds.length >= 1);
    for (const qId of MAIN_STORY_CHAPTERS[i].questIds) {
      assert.ok(QUEST_MAP[qId], `Main story quest ${qId} missing from QUEST_MAP`);
    }
  }
  const ctx = makeFresh();
  assert.equal(ctx.quests.find((q) => q.questId === 'q_ms_c01_01')?.status, 'active');
  assert.equal(ctx.quests.find((q) => q.questId === 'q_ms_c01_02')?.status, 'locked');
  assert.equal(ctx.quests.find((q) => q.questId === 'q_ms_c10_01')?.status, 'locked');

  // Cannot skip straight to Chapter 2 or Chapter 10
  for (const q of MAIN_STORY_QUESTS.slice(1)) {
    assert.equal(acceptQuestAction(ctx, q.id).ok, false, `Không được nhảy cóc vào ${q.id}`);
  }

  // Pause & resume Main Story sandbox toggle
  const paused = toggleMainStoryPausedAction(ctx, true);
  assert.equal(paused.player.questSystemState?.pausedMainStory, true);
  const resumed = toggleMainStoryPausedAction(paused, false);
  assert.equal(resumed.player.questSystemState?.pausedMainStory, false);
});

runTest('4. Cô lập tiến độ sau khi tiếp nhận (baselineCounter chặn chiến thắng/thu thập/chế tạo cũ)', () => {
  const base = makeFresh();
  // Give player pre-existing stats BEFORE accepting daily quests
  const seasoned = {
    ...base,
    player: {
      ...base.player,
      wins: 25,
      alchemyCount: 10,
      questSystemState: {
        ...base.player.questSystemState!,
        stats: {
          ...base.player.questSystemState!.stats,
          gatheredTotal: 50,
          craftedTotal: 20,
          sectMissionsTotal: 8,
        },
      },
    },
    quests: base.quests.map((q) => (q.questId === 'q_daily_combat' ? { ...q, status: 'locked' as const, progress: 0 } : q)),
  };

  const acc = acceptQuestAction(seasoned, 'q_daily_combat');
  assert.equal(acc.ok, true);
  const dq = acc.ctx.quests.find((q) => q.questId === 'q_daily_combat')!;
  assert.equal(dq.status, 'active', 'Pre-existing wins MUST NOT auto-complete newly accepted quest!');
  assert.equal(dq.progress, 0);
  assert.equal(dq.baselineCounter, 25);

  // Recalculating progress without new wins stays at 0
  const recalc = updateQuestProgress(acc.ctx);
  assert.equal(recalc.quests.find((q) => q.questId === 'q_daily_combat')?.progress, 0);

  // Adding 1 new win increments progress to 1
  const afterWin = dispatchQuestEvent(
    { ...recalc, player: { ...recalc.player, wins: 26 } },
    { kind: 'combat_win' }
  );
  assert.equal(afterWin.quests.find((q) => q.questId === 'q_daily_combat')?.progress, 1);
});

runTest('5. Nhiệm vụ ngày làm mới theo world.day và chặn nhận thưởng vượt dailyLimit', () => {
  const base = makeFresh();
  const readyDaily = {
    ...base,
    quests: base.quests.map((q) =>
      q.questId === 'q_daily_gather'
        ? { ...q, status: 'completed' as const, progress: QUEST_MAP.q_daily_gather.targetCount }
        : q
    ),
  };

  const claimed = claimQuestReward(readyDaily, 'q_daily_gather');
  assert.equal(claimed.ok, true);
  assert.equal(claimed.ctx.player.questSystemState?.dailyClaimedCountToday, 1);
  assert.equal(claimed.ctx.quests.find((q) => q.questId === 'q_daily_gather')?.claimedDay, claimed.ctx.world.day);

  // Re-accept on same day must be blocked
  const reAccSameDay = acceptQuestAction(claimed.ctx, 'q_daily_gather');
  assert.equal(reAccSameDay.ok, false);

  // Advance 1 game day -> daily quest resets and becomes active again!
  const nextDay = advanceTime(claimed.ctx, 1, { suppressEvents: true }).ctx;
  assert.equal(nextDay.player.questSystemState?.dailyClaimedCountToday, 0);
  const dqNext = nextDay.quests.find((q) => q.questId === 'q_daily_gather');
  assert.equal(dqNext?.status, 'active');
  assert.equal(dqNext?.progress, 0);

  // Exceeding dailyLimit blocks claim
  const cappedCtx = {
    ...nextDay,
    player: {
      ...nextDay.player,
      questSystemState: {
        ...nextDay.player.questSystemState!,
        dailyClaimedCountToday: nextDay.player.questSystemState!.dailyLimit,
      },
    },
    quests: nextDay.quests.map((q) =>
      q.questId === 'q_daily_gather'
        ? { ...q, status: 'completed' as const, progress: QUEST_MAP.q_daily_gather.targetCount }
        : q
    ),
  };
  const capRes = claimQuestReward(cappedCtx, 'q_daily_gather');
  assert.equal(capRes.ok, false);
});

runTest('6. Chống nhân bản phần thưởng (double-claim / tx replay) và lưu trackedQuestId không tự nhảy', () => {
  const base = makeFresh();
  const pinned = setTrackedQuestAction(base, 'q_ms_c01_01');
  assert.equal(pinned.player.questSystemState?.trackedQuestId, 'q_ms_c01_01');

  const completedCtx = {
    ...pinned,
    quests: pinned.quests.map((q) =>
      q.questId === 'q_ms_c01_01'
        ? { ...q, status: 'completed' as const, progress: QUEST_MAP.q_ms_c01_01.targetCount }
        : q
    ),
  };
  const stonesBefore = completedCtx.player.spiritStones;
  const first = claimQuestReward(completedCtx, 'q_ms_c01_01');
  assert.equal(first.ok, true);
  assert.ok(first.ctx.player.spiritStones > stonesBefore);
  assert.ok(first.ctx.player.questSystemState?.claimedTxIds['q_ms_c01_01']);

  // Tamper status back to completed while claimedTxIds remains -> MUST STILL BLOCK replay!
  const stonesAfterFirst = first.ctx.player.spiritStones;
  const tampered = {
    ...first.ctx,
    quests: first.ctx.quests.map((q) =>
      q.questId === 'q_ms_c01_01' ? { ...q, status: 'completed' as const } : q
    ),
  };
  const replay = claimQuestReward(tampered, 'q_ms_c01_01');
  assert.equal(replay.ok, false);
  assert.equal(replay.ctx.player.spiritStones, stonesAfterFirst);

  // syncAllQuests does NOT auto-switch trackedQuestId
  const synced = syncAllQuests(first.ctx.player, first.ctx.world, first.ctx.npcs, first.ctx.quests);
  assert.equal(synced.player.questSystemState?.trackedQuestId, 'q_ms_c01_01');
});

runTest('7. Migration bản lưu lỗi (Luyện Khí đang active Đại Thừa) idempotent & giữ CURRENT_SCHEMA_VERSION = 5', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const fresh = makeFresh();
  const daiThua = STAGE11_QUESTS.find((q) => q.minRealm === 7)!;
  const customQuest: QuestState = { questId: 'custom_legacy_q', progress: 2, status: 'active' };
  const save: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'slot_1',
    label: 'TestSave',
    savedAt: new Date().toISOString(),
    player: fresh.player,
    world: fresh.world,
    npcs: fresh.npcs,
    quests: fresh.quests,
    logs: fresh.logs,
    gameOverReason: null,
    endingType: null,
    endingId: null,
  };

  // Inject corrupted active Đại Thừa quest + valid claimed quest + custom quest
  save.quests = save.quests.map((q) => {
    if (q.questId === daiThua.id) return { ...q, status: 'active' as const, progress: 1 };
    if (q.questId === 'q_main_1') return { ...q, status: 'claimed' as const, progress: 1 };
    return q;
  });
  save.quests.push(customQuest);

  const migrated1 = migrateSaveData(save);
  assert.equal(migrated1.schemaVersion, 5);
  const quarantined = migrated1.quests.find((q) => q.questId === daiThua.id)!;
  assert.equal(quarantined.status, 'locked');
  assert.equal(quarantined.progress, 0);
  assert.ok(quarantined.quarantinedReason?.includes(REALMS[7].name));

  // Valid claimed quest and custom quest preserved
  assert.equal(migrated1.quests.find((q) => q.questId === 'q_main_1')?.status, 'claimed');
  assert.equal(migrated1.quests.find((q) => q.questId === 'custom_legacy_q')?.progress, 2);

  // Idempotent on second migration run
  const migrated2 = migrateSaveData(migrated1);
  assert.equal(migrated2.quests.find((q) => q.questId === daiThua.id)?.status, 'locked');
  assert.equal(migrated2.quests.find((q) => q.questId === 'q_main_1')?.status, 'claimed');
  assert.equal(migrated2.quests.length, migrated1.quests.length);
});

runTest('8. Đường cong phần thưởng cân bằng (không còn lạm phát 2.05^9 = 640x)', () => {
  const r0 = computeBalancedQuestRewardsV2(0, { category: 'main_story' });
  const r9 = computeBalancedQuestRewardsV2(9, { category: 'main_story' });
  const ratio = (r9.spiritStones ?? 0) / Math.max(1, r0.spiritStones ?? 1);
  assert.ok(ratio > 15 && ratio < 40, `Tỉ lệ phần thưởng realm 9/0 phải hợp lý (~29x), thực tế: ${ratio.toFixed(2)}x`);

  const dailyR0 = computeBalancedQuestRewardsV2(0, { category: 'daily' });
  assert.ok((dailyR0.spiritStones ?? 0) < (r0.spiritStones ?? 0), 'Thưởng nhiệm vụ ngày phải thấp hơn cốt truyện chính');
});

runTest('9. Nhiệm vụ tông môn & sự kiện thế giới & điều hướng resolveQuestAction cho goalType mới', () => {
  const base = makeFresh();
  // Sect mission requires sect membership
  assert.equal(acceptQuestAction(base, 'q_sect_01').ok, false);

  const inSect = { ...base, player: { ...base.player, sectId: 'thanh_van', sectRank: 0 } };
  const accSect = acceptQuestAction(inSect, 'q_sect_01');
  assert.equal(accSect.ok, true);
  const doneSect = doSectMission(accSect.ctx).ctx;
  assert.ok((doneSect.quests.find((q) => q.questId === 'q_sect_01')?.progress ?? 0) >= 1);

  // Navigation resolver covers new goalTypes
  const sampleTypes = ['q_gat_01_lk', 'q_cr_01_lk', 'q_sect_01', 'q_cp_01', 'q_we_01'];
  for (const id of sampleTypes) {
    const def = QUEST_MAP[id];
    assert.ok(def, `Missing ${id}`);
    const nav = resolveQuestAction({ questId: id, progress: 0, status: 'active' }, inSect.player, inSect.world, inSect.npcs);
    assert.ok(nav.targetRoute?.section, `Missing targetRoute for ${id}`);
  }
});

runTest('10. Dialogue completion guard chặn đối thoại tự hoàn thành nhiệm vụ vượt cảnh giới', () => {
  const ctx = makeFresh();
  const res = executeDialogueChoiceAction(ctx, 'dlg_to_nga_ruin', 'root', 'coop');
  // Sanity: dialogue handler executes cleanly and never marks any realm>0 quest completed for realm 0
  const invalidDone = res.ctx.quests.filter((q) => {
    const d = QUEST_MAP[q.questId];
    return q.status === 'completed' && d && (d.minRealm ?? 0) > ctx.player.realmIndex;
  });
  assert.equal(invalidDone.length, 0);
});

console.log(`\nKết quả: ${passed} PASS / ${failed} FAIL`);
if (failed > 0) process.exit(1);
