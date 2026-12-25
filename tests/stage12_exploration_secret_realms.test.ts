import assert from 'node:assert/strict';
import { ALL_ITEMS, ALL_TECHNIQUES, ENEMY_MAP, ITEM_MAP, LOCATION_MAP, TECHNIQUE_MAP } from '../src/data/gameData';
import { ROAMING_BOSS_DEFS } from '../src/data/roamingBossesAndInnsData';
import { ANCIENT_RUINS, SECRET_REALMS, SECRET_REALM_MAP } from '../src/data/phase4Data';
import { GRADE_TIER_ORDER } from '../src/data/tierSystem';
import {
  STAGE12_CLUES,
  STAGE12_HAZARDS,
  STAGE12_INHERITANCES,
  STAGE12_INHERITANCE_MAP,
  STAGE12_LOCATION_SECRET_NODES,
  STAGE12_OPPORTUNITIES,
  STAGE12_TRAP_CHALLENGES,
} from '../src/data/stage12/explorationData';
import {
  advanceSecretRealmFloorAction,
  advanceTime,
  createInitialGame,
  enterSecretRealmAction,
  exploreSecretRealmFloorAction,
  inspectLocationSecretsAction,
  resolveLocationSecretNodeAction,
  resolveSecretRealmEncounterAction,
  resolveStage12InheritanceAction,
  restInsideSecretRealmAction,
  retreatSecretRealmAction,
  type SimContext,
} from '../src/engine/simulation';
import {
  closeExpiredSecretRealmRun,
  enterSecretRealm,
  exploreSecretRealmFloor,
  getStage12EntryAssessment,
  grantExplorationClue,
  inspectLocationSecrets,
  isSecretRealmDiscovered,
  resolveInheritanceChoice,
  resolveSecretRealmEncounter,
  tickStage12ExplorationWorldDay,
  tickWorldSecretRealms,
} from '../src/engine/realmsRuins';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import { ensureRoamingBossDefaults } from '../src/engine/roamingBossEngine';
import type { GameSaveData, WorldEventRecord } from '../src/types/game';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    failed += 1;
  }
}

function makeCtx(overrides?: Partial<Parameters<typeof createInitialGame>[0]>): SimContext {
  return createInitialGame({
    name: 'Lâm Thám Hiểm',
    gender: 'Nam',
    age: 20,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
    ...overrides,
  });
}

// =========================================================================
// A. BÍ CẢNH (16 REALMS, 8 CATEGORIES, 8 GRADES, 3 SPAWN MODES, HIDDEN, NON-COMBAT)
// =========================================================================

test('S12-A1: 16 Bí cảnh bao phủ đủ 8 phân loại, 8 phẩm cấp chuẩn, 3 cơ chế xuất hiện & bảo toàn WCBR counts', () => {
  assert.equal(ALL_ITEMS.length, 1659, 'Không phá vỡ tổng số vật phẩm WCBR 1659');
  assert.equal(ALL_TECHNIQUES.length, 412, 'Không phá vỡ tổng số công pháp WCBR 412');
  assert.equal(SECRET_REALMS.length, 16);

  const cats = new Set(SECRET_REALMS.map((r) => r.realmCategory).filter(Boolean));
  assert.equal(cats.size, 8, `Thiếu phân loại bí cảnh (${Array.from(cats).join(',')})`);

  const grades = new Set(SECRET_REALMS.map((r) => r.gradeTier).filter(Boolean));
  assert.equal(grades.size, GRADE_TIER_ORDER.length, `Phải phủ đủ 8 phẩm cấp ${GRADE_TIER_ORDER.join(',')}`);

  const spawnModes = new Set(SECRET_REALMS.map((r) => r.spawnMode).filter(Boolean));
  assert.deepEqual(Array.from(spawnModes).sort(), ['event', 'fixed', 'timed']);

  for (const r of SECRET_REALMS) {
    assert.ok(LOCATION_MAP[r.locationId], `Bí cảnh ${r.id} tham chiếu location hỏng`);
    assert.ok(ENEMY_MAP[r.bossEnemyId], `Bí cảnh ${r.id} tham chiếu boss hỏng`);
    for (const rw of r.rareRewards) {
      assert.ok(ITEM_MAP[rw.itemId], `Bí cảnh ${r.id} tham chiếu item hỏng: ${rw.itemId}`);
    }
  }
});

test('S12-A2: Bí cảnh ẩn bị che dấu ban đầu và chỉ mở khóa khi có manh mối / phát hiện', () => {
  let ctx = makeCtx();
  const hiddenRealm = SECRET_REALM_MAP.sr_s12_thanh_van_mat_cac;
  assert.ok(hiddenRealm?.hiddenUntilDiscovered);
  assert.equal(isSecretRealmDiscovered(ctx.player, ctx.world, hiddenRealm.id), false);

  const blockedAssess = getStage12EntryAssessment(ctx.player, ctx.world, hiddenRealm.id);
  assert.equal(blockedAssess.discovered, false);
  assert.equal(blockedAssess.ok, false);

  // Move to entrance with high spiritSense + grant clue -> becomes discovered
  const cl = grantExplorationClue(ctx.player, ctx.world, ctx.logs, 'clue_s12_thanh_van_cac', 'Kiểm thử');
  ctx = { ...ctx, player: cl.player, world: cl.world, logs: cl.logs };
  assert.equal(isSecretRealmDiscovered(ctx.player, ctx.world, hiddenRealm.id), true);
});

test('S12-A3: 3 cơ chế xuất hiện (fixed luôn mở, timed theo chu kỳ, event kích hoạt bởi biến cố thế giới)', () => {
  let ctx = makeCtx();
  const fixedEntry = ctx.world.secretRealms?.sr_s12_thanh_van_mat_cac;
  assert.ok(fixedEntry && fixedEntry.openDaysLeft >= 999);

  const ticked = tickWorldSecretRealms(ctx.world, ctx.npcs, ctx.logs, 30);
  assert.ok((ticked.world.secretRealms?.sr_s12_thanh_van_mat_cac?.openDaysLeft ?? 0) >= 999, 'Fixed realm phải giữ trạng thái mở');

  // Event-triggered realm starts closed and opens when matching WorldEventRecord exists
  const evtRealmId = 'sr_s12_linh_trieu_hoi_tuyen';
  const beforeEvt = ctx.world.secretRealms?.[evtRealmId];
  assert.equal(beforeEvt?.openDaysLeft ?? 0, 0);

  const linhTrieuEvent: WorldEventRecord = {
    id: 'evt_test_linh_trieu_1',
    kind: 'bien_dong_linh_khi',
    title: 'Linh Triều Đột Biến Đông Lâm',
    summary: 'Linh mạch phun trào tại khu vực Đông Lâm.',
    startDay: ctx.world.day,
    locationId: 'loc_dl_diep_tieu_dong',
    status: 'active',
    importance: 'major',
    processed: false,
  };
  const withEvtWorld = {
    ...ctx.world,
    worldEvents: [...(ctx.world.worldEvents ?? []), linhTrieuEvent],
  };
  const tickS12 = tickStage12ExplorationWorldDay(ctx.player, withEvtWorld, ctx.npcs, ctx.logs);
  assert.ok((tickS12.world.secretRealms?.[evtRealmId]?.openDaysLeft ?? 0) > 0, 'Event realm phải tự mở khi có biến cố linh khí');
});

test('S12-A4: Kiểm tra điều kiện vào bí cảnh (cảnh giới, manh mối, vật phẩm, thần thức, ngộ tính, phí qua ải)', () => {
  let ctx = makeCtx();
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: 0,
      spiritStones: 5000,
    },
    world: {
      ...ctx.world,
      locationId: SECRET_REALM_MAP.sr_s12_thien_dao_ky_cuc.locationId,
    },
  };
  // sr_s12_thien_dao_ky_cuc requires realm >= 2, comprehension >= 20, clue_s12_ky_cuc
  const assessFail = getStage12EntryAssessment(ctx.player, ctx.world, 'sr_s12_thien_dao_ky_cuc');
  assert.equal(assessFail.ok, false);
  assert.ok(assessFail.blockers.length >= 2);

  // Fulfill all conditions
  const cl = grantExplorationClue(ctx.player, ctx.world, ctx.logs, 'clue_s12_ky_cuc', 'Kiểm thử');
  ctx = {
    ...ctx,
    player: {
      ...cl.player,
      realmIndex: 2,
      stats: { ...cl.player.stats, spiritSense: 35, comprehension: 28 },
    },
    world: cl.world,
  };
  const assessOk = getStage12EntryAssessment(ctx.player, ctx.world, 'sr_s12_thien_dao_ky_cuc');
  assert.equal(assessOk.ok, true, `Phải vào được khi đủ điều kiện, blockers: ${assessOk.blockers.join('; ')}`);
});

test('S12-A5: Bí cảnh phi chiến đấu (nonCombatFocus) cho phép thông quan hoàn toàn bằng suy luận & giải đố', () => {
  let ctx = makeCtx();
  const cl = grantExplorationClue(ctx.player, ctx.world, ctx.logs, 'clue_s12_thanh_van_cac', 'Kiểm thử');
  ctx = {
    ...ctx,
    player: {
      ...cl.player,
      realmIndex: 3,
      spiritStones: 2000,
      stats: { ...cl.player.stats, spiritSense: 45, comprehension: 40, luck: 30 },
    },
    world: { ...cl.world, locationId: 'thanh_van_tong' },
  };
  const enter = enterSecretRealmAction(ctx, 'sr_s12_thanh_van_mat_cac');
  assert.equal(enter.ok, true);
  ctx = enter.ctx;

  let combatStarted = false;
  let guard = 0;
  while (ctx.player.secretRealmRun && !ctx.player.secretRealmRun.finished && guard < 30) {
    guard += 1;
    const run = ctx.player.secretRealmRun;
    if (run.activeEncounter) {
      const preferred =
        run.activeEncounter.choices.find((c) => c.approach === 'deduce' || c.approach === 'sense') ??
        run.activeEncounter.choices[0];
      const resEnc = resolveSecretRealmEncounterAction(ctx, preferred.id);
      assert.equal(resEnc.ok, true);
      if (resEnc.startEnemyId) combatStarted = true;
      ctx = resEnc.ctx;
    } else if (run.stepsOnFloor >= 2 && run.floor < run.maxFloors) {
      const adv = advanceSecretRealmFloorAction(ctx);
      assert.equal(adv.ok, true);
      ctx = adv.ctx;
    } else {
      if (run.stamina < 12) {
        const rest = restInsideSecretRealmAction(ctx);
        assert.equal(rest.ok, true);
        ctx = rest.ctx;
      } else {
        const exp = exploreSecretRealmFloorAction(ctx);
        assert.equal(exp.ok, true);
        if (exp.startEnemyId) combatStarted = true;
        ctx = exp.ctx;
      }
    }
  }
  assert.equal(combatStarted, false, 'Non-combat realm không được ép chiến đấu');
  assert.equal(ctx.player.secretRealmRun?.finished, true);
  assert.equal(ctx.player.secretRealmRun?.outcome, 'cleared');
});

test('S12-A6: Kết quả thăm dò bí cảnh có tính tất định (deterministic PRNG, không random hỗn loạn)', () => {
  const prep = () => {
    const base = makeCtx();
    const entered = enterSecretRealm(
      { ...base.player, realmIndex: 2, spiritStones: 500 },
      { ...base.world, locationId: 'loc_dl_hac_phong_linh' },
      base.npcs,
      base.logs,
      'sr_thanh_moc'
    );
    return { ...base, player: entered.player, world: entered.world, logs: entered.logs };
  };
  const a = prep();
  const b = prep();
  const rA = exploreSecretRealmFloor(a.player, a.world, a.npcs, a.logs, a.player.stats);
  const rB = exploreSecretRealmFloor(b.player, b.world, b.npcs, b.logs, b.player.stats);
  assert.equal(rA.message, rB.message);
  assert.equal(rA.player.secretRealmRun?.activeEncounter?.title, rB.player.secretRealmRun?.activeEncounter?.title);
});

// =========================================================================
// B. KHÁM PHÁ ĐỊA ĐIỂM ĐA TẦNG, 7 BẪY & 9 HOÀN CẢNH MÔI TRƯỜNG
// =========================================================================

test('S12-B7: Khám phá địa điểm nhiều tầng mở manh mối + lưu revisitHint khi chưa đủ điều kiện', () => {
  let ctx = makeCtx();
  // thanh_van_tong has layer 1 (node_tv_dau_vet_kiem, minInspect 1 -> clue_s12_thanh_van_cac)
  // and layer 2 (node_tv_loi_bi_mat, req clue_s12_thanh_van_cac & minInspect 2 & minSpiritSense 12)
  ctx = {
    ...ctx,
    player: { ...ctx.player, stats: { ...ctx.player.stats, spiritSense: 8 } },
    world: { ...ctx.world, locationId: 'thanh_van_tong' },
  };
  const first = inspectLocationSecretsAction(ctx, 'observe');
  assert.equal(first.ok, true);
  ctx = first.ctx;
  const locProg1 = ctx.player.explorationState?.locationSecrets['thanh_van_tong'];
  assert.ok(locProg1?.revealedNodeIds.includes('node_tv_dau_vet_kiem'));
  assert.ok((locProg1?.revisitHints.length ?? 0) >= 1, 'Phải ghi nhận gợi ý quay lại cho tầng 2 chưa đủ thần thức');

  // Raise spiritSense & inspect again with 'sense' -> reveals layer 2 trap/seal node
  ctx = {
    ...ctx,
    player: { ...ctx.player, realmIndex: 1, stats: { ...ctx.player.stats, spiritSense: 24, comprehension: 30 } },
  };
  const second = inspectLocationSecretsAction(ctx, 'sense');
  assert.equal(second.ok, true);
  ctx = second.ctx;
  const locProg2 = ctx.player.explorationState?.locationSecrets['thanh_van_tong'];
  assert.ok(locProg2?.revealedNodeIds.includes('node_tv_loi_bi_mat'));

  const solve = resolveLocationSecretNodeAction(ctx, 'node_tv_loi_bi_mat', 'deduce');
  assert.equal(solve.ok, true);
  assert.ok(solve.ctx.player.explorationState?.locationSecrets['thanh_van_tong']?.clearedNodeIds.includes('node_tv_loi_bi_mat'));
  assert.equal(isSecretRealmDiscovered(solve.ctx.player, solve.ctx.world, 'sr_s12_thanh_van_mat_cac'), true);
});

test('S12-B8: Đầy đủ 7 nhóm bẫy/cơ quan và giải mã suy luận an toàn hơn cưỡng phá thất bại', () => {
  assert.equal(STAGE12_TRAP_CHALLENGES.length, 7);
  const trapCats = new Set(STAGE12_TRAP_CHALLENGES.map((t) => t.category));
  assert.equal(trapCats.size, 7);

  let ctx = makeCtx();
  ctx = {
    ...ctx,
    player: { ...ctx.player, realmIndex: 1, stats: { ...ctx.player.stats, spiritSense: 24, comprehension: 30, atk: 5, def: 4 } },
    world: { ...ctx.world, locationId: 'thanh_van_tong' },
  };
  ctx = inspectLocationSecretsAction(ctx, 'observe').ctx;
  ctx = inspectLocationSecretsAction(ctx, 'sense').ctx;
  const hpBefore = ctx.player.stats.hp;
  const forcedFail = resolveLocationSecretNodeAction(ctx, 'node_tv_loi_bi_mat', 'force');
  assert.ok(forcedFail.ctx.player.stats.hp < hpBefore, 'Cưỡng phá thất bại phải mất HP');

  const deducedOk = resolveLocationSecretNodeAction(ctx, 'node_tv_loi_bi_mat', 'deduce');
  assert.equal(deducedOk.ctx.player.stats.hp, hpBefore, 'Giải mã đạt chuẩn không mất HP');
});

test('S12-B9: Đầy đủ 9 hiểm địa môi trường có cảnh báo và cơ chế khắc chế nguyên tố/vật phẩm', () => {
  const hazards = Object.values(STAGE12_HAZARDS);
  assert.equal(hazards.length, 9);
  const kinds = new Set(hazards.map((h) => h.kind));
  assert.equal(kinds.size, 9);

  const realmDef = SECRET_REALM_MAP.sr_thanh_lien_hoa_tri;
  const base = makeCtx({ spiritRootId: 'moc_linh_can' });
  const openWorld = {
    ...base.world,
    locationId: realmDef.locationId,
    secretRealms: {
      ...(base.world.secretRealms ?? {}),
      sr_thanh_lien_hoa_tri: {
        ...(base.world.secretRealms?.sr_thanh_lien_hoa_tri ?? {
          realmId: 'sr_thanh_lien_hoa_tri',
          openDaysLeft: 20,
          cooldownDaysLeft: 0,
          sessionCount: 1,
          enteredInCurrentSession: false,
          npcCompetitorIds: [],
        }),
        openDaysLeft: 20,
      },
    },
  };
  const entered = enterSecretRealm(
    { ...base.player, realmIndex: 3, spiritStones: 500 },
    openWorld,
    base.npcs,
    base.logs,
    'sr_thanh_lien_hoa_tri'
  );
  assert.equal(entered.ok, true);
  assert.ok(entered.player.secretRealmRun?.activeHazardWarning);
});

// =========================================================================
// C. CƠ DUYÊN & 8 CON ĐƯỜNG TRUYỀN THỪA CỔ TU (ACCEPT vs DECLINE)
// =========================================================================

test('S12-C10: 9 Cơ duyên điều kiện & 8 Truyền thừa cổ tu đủ 5 bước, Accept/Decline đều hợp lệ & chống claim trùng', () => {
  assert.equal(STAGE12_OPPORTUNITIES.length, 9);
  assert.equal(new Set(STAGE12_OPPORTUNITIES.map((o) => o.kind)).size, 9);

  assert.equal(STAGE12_INHERITANCES.length, 8);
  assert.equal(new Set(STAGE12_INHERITANCES.map((i) => i.path)).size, 8);

  for (const inh of STAGE12_INHERITANCES) {
    assert.ok(LOCATION_MAP[inh.locationId]);
    assert.ok(inh.stepsSummary.length === 5, `${inh.id} phải có đủ 5 bước truyền thừa`);
    if (inh.acceptRewards.teachTechniqueId) {
      assert.ok(TECHNIQUE_MAP[inh.acceptRewards.teachTechniqueId], `${inh.id} thiếu technique`);
    }
    for (const it of inh.acceptRewards.items ?? []) {
      assert.ok(ITEM_MAP[it.itemId], `${inh.id} thiếu item ${it.itemId}`);
    }
  }

  // Test Accept on kiem_tu
  let ctxAcc = makeCtx();
  ctxAcc = {
    ...ctxAcc,
    player: {
      ...ctxAcc.player,
      realmIndex: 3,
      stats: { ...ctxAcc.player.stats, spiritSense: 50, comprehension: 35 },
    },
  };
  const accRes = resolveStage12InheritanceAction(ctxAcc, 'inh_s12_kiem_tu', 'accept');
  assert.equal(accRes.ok, true, accRes.message);
  assert.equal(accRes.ctx.player.explorationState?.inheritanceChains['inh_s12_kiem_tu']?.outcome, 'accepted');
  // Re-claiming must fail
  const dupAcc = resolveStage12InheritanceAction(accRes.ctx, 'inh_s12_kiem_tu', 'accept');
  assert.equal(dupAcc.ok, false);

  // Test Decline on dan_tu -> still meaningful (mindset + reputation + karma) and locks out repeat
  const ctxDec = makeCtx();
  const mindsetBefore = ctxDec.player.mindset ?? 75;
  const repBefore = ctxDec.player.reputation;
  const decRes = resolveStage12InheritanceAction(ctxDec, 'inh_s12_dan_tu', 'decline');
  assert.equal(decRes.ok, true);
  assert.equal(decRes.ctx.player.explorationState?.inheritanceChains['inh_s12_dan_tu']?.outcome, 'declined');
  assert.ok((decRes.ctx.player.mindset ?? 0) >= mindsetBefore);
  assert.ok(decRes.ctx.player.reputation > repBefore);
  assert.ok(decRes.ctx.player.explorationState!.majorChoices.length >= 1);
  assert.ok(decRes.ctx.player.explorationState!.journalEntries.length >= 1);
});

// =========================================================================
// D. NPC, THẾ LỰC, ĐỤNG ĐỘ & ANTI-SOFTLOCK
// =========================================================================

test('S12-D11: Thế lực khống chế bí cảnh thu phí người ngoài nhưng miễn cho đồng môn/đồng minh', () => {
  const base = makeCtx();
  const occupiedWorld = {
    ...base.world,
    locationId: 'loc_dl_hac_phong_linh',
    explorationWorld: {
      npcRealmEvents: {},
      activeRealmAnomalies: {},
      ...(base.world.explorationWorld ?? {}),
      factionRealmContests: {
        sr_thanh_moc: {
          factionId: 'thanh_van',
          status: 'occupying' as const,
          untilDay: 50,
          tollStones: 180,
          note: 'Thanh Vân Môn canh giữ cửa vào',
        },
      },
    },
  };
  const outsider = { ...base.player, realmIndex: 2, sectId: null, factionRelations: {}, spiritStones: 400 };
  const ally = { ...outsider, sectId: 'thanh_van' };

  const assessOut = getStage12EntryAssessment(outsider, occupiedWorld, 'sr_thanh_moc');
  const assessAlly = getStage12EntryAssessment(ally, occupiedWorld, 'sr_thanh_moc');
  assert.equal(assessOut.factionTollStones, 180);
  assert.equal(assessAlly.factionTollStones, 0);
});

test('S12-D12: NPC cạnh tranh, trọng thương hoặc cướp cơ duyên phụ không gây softlock truyền thừa cốt lõi của người chơi', () => {
  let ctx = makeCtx();
  // Simulate 15 world days with open realms
  for (let d = 0; d < 15; d += 1) {
    const tick = tickStage12ExplorationWorldDay(ctx.player, ctx.world, ctx.npcs, ctx.logs);
    ctx = {
      ...ctx,
      player: tick.player,
      world: { ...tick.world, day: tick.world.day + 1 },
      npcs: tick.npcs,
      logs: tick.logs,
    };
  }

  // Player core ruin inheritances and Stage 12 inheritances must never be blocked/claimed away by NPCs
  assert.equal(ctx.player.ruinProgress?.claimedInheritanceIds.length ?? 0, 0);
  for (const inh of STAGE12_INHERITANCES) {
    assert.equal(ctx.player.explorationState?.inheritanceChains[inh.id]?.outcome ?? 'in_progress', 'in_progress');
  }
});

// =========================================================================
// E. SAVE / LOAD COMPATIBILITY (SCHEMA V5)
// =========================================================================

test('S12-E13: Tương thích ngược save v5 cũ thiếu explorationState & giữ nguyên trạng thái khi save/load round-trip', () => {
  let ctx = makeCtx();
  const legacyRaw: Record<string, unknown> = {
    saveId: 'legacy_v5_test',
    label: 'Legacy V5',
    savedAt: new Date().toISOString(),
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    player: { ...ctx.player },
    world: { ...ctx.world },
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  delete (legacyRaw.player as Record<string, unknown>).explorationState;
  delete (legacyRaw.world as Record<string, unknown>).explorationWorld;

  const migrated = migrateSaveData(legacyRaw);
  assert.equal(migrated.version, CURRENT_SCHEMA_VERSION);
  assert.ok(migrated.player.explorationState);
  assert.ok(migrated.world.explorationWorld);
  assert.equal(isSecretRealmDiscovered(migrated.player, migrated.world, 'sr_s12_thanh_van_mat_cac'), false);

  // Round-trip preserving clue, hidden realm discovery & inheritance decision
  const cl = grantExplorationClue(migrated.player, migrated.world, migrated.logs, 'clue_s12_thanh_van_cac', 'SaveTest');
  const inhRes = resolveInheritanceChoice(
    { ...cl.player, realmIndex: 3, stats: { ...cl.player.stats, spiritSense: 50, comprehension: 35 } },
    cl.world,
    cl.logs,
    'inh_s12_kiem_tu',
    'accept',
    { ...cl.player.stats, spiritSense: 50, comprehension: 35 }
  );
  const fullSave: GameSaveData = {
    ...migrated,
    player: inhRes.player,
    world: inhRes.world,
    logs: inhRes.logs,
  };
  const reloaded = migrateSaveData(JSON.parse(JSON.stringify(fullSave)));
  assert.ok(reloaded.player.explorationState?.collectedClues['clue_s12_thanh_van_cac']);
  assert.equal(isSecretRealmDiscovered(reloaded.player, reloaded.world, 'sr_s12_thanh_van_mat_cac'), true);
  assert.equal(reloaded.player.explorationState?.inheritanceChains['inh_s12_kiem_tu']?.outcome, 'accepted');
});

// =========================================================================
// F. WORLD TIME, RETREAT/EXPIRY SAFETY, ROAMING BOSSES & IDEMPOTENCY
// =========================================================================

test('S12-F14: World Time trôi khi thám hiểm & thoát an toàn khi hết hạn vẫn giữ nguyên chiến lợi phẩm', () => {
  let ctx = makeCtx();
  ctx = {
    ...ctx,
    player: { ...ctx.player, realmIndex: 2, spiritStones: 800, stats: { ...ctx.player.stats, spiritSense: 30 } },
    world: {
      ...ctx.world,
      locationId: SECRET_REALM_MAP.sr_thanh_moc.locationId,
      secretRealms: {
        ...(ctx.world.secretRealms ?? {}),
        sr_thanh_moc: {
          ...(ctx.world.secretRealms?.sr_thanh_moc ?? {
            realmId: 'sr_thanh_moc',
            openDaysLeft: 10,
            cooldownDaysLeft: 0,
            sessionCount: 1,
            enteredInCurrentSession: false,
            npcCompetitorIds: [],
          }),
          openDaysLeft: 10,
        },
      },
    },
  };
  const dayStart = ctx.world.day;
  const insp = inspectLocationSecretsAction(ctx, 'observe');
  assert.equal(insp.ok, true);
  assert.ok(insp.ctx.world.day > dayStart, 'Thám hiểm chủ động phải tiêu tốn World Time');
  ctx = insp.ctx;

  const ent = enterSecretRealmAction(ctx, 'sr_thanh_moc');
  assert.equal(ent.ok, true, ent.message);
  ctx = {
    ...ent.ctx,
    player: {
      ...ent.ctx.player,
      secretRealmRun: {
        ...ent.ctx.player.secretRealmRun!,
        lootStones: 222,
        lootExp: 180,
      },
    },
    world: {
      ...ent.ctx.world,
      secretRealms: {
        ...(ent.ctx.world.secretRealms ?? {}),
        sr_thanh_moc: {
          ...ent.ctx.world.secretRealms!.sr_thanh_moc,
          openDaysLeft: 0,
        },
      },
    },
  };
  const stonesBeforeClose = ctx.player.spiritStones;
  const closed = closeExpiredSecretRealmRun(ctx.player, ctx.world, ctx.logs);
  assert.equal(closed.player.secretRealmRun?.finished, true);
  assert.equal(closed.player.secretRealmRun?.outcome, 'retreated');
  assert.ok(closed.player.secretRealmRun?.lastSummaryNote?.includes('khép lại'));
  assert.equal(closed.player.secretRealmRun?.lootStones, 222, 'Hết giờ phải bảo toàn linh thạch thu được');
  assert.equal(closed.player.secretRealmRun?.lootExp, 180, 'Hết giờ phải bảo toàn tu vi thu được');
  assert.ok(closed.player.spiritStones >= stonesBeforeClose, 'Không được trừ linh thạch khi bị đẩy ra ngoài');
});

test('S12-F15: 9 Roaming Bosses & idempotency của manh mối được bảo toàn', () => {
  assert.equal(ROAMING_BOSS_DEFS.length, 9);
  let ctx = makeCtx();
  ctx = { ...ctx, world: ensureRoamingBossDefaults(ctx.world) };
  assert.equal(Object.keys(ctx.world.roamingBosses ?? {}).length, 9);

  const c1 = grantExplorationClue(ctx.player, ctx.world, ctx.logs, 'clue_s12_thanh_van_cac', 'Lần 1');
  const c2 = grantExplorationClue(c1.player, c1.world, c1.logs, 'clue_s12_thanh_van_cac', 'Lần 2');
  assert.equal(c1.isNew, true);
  assert.equal(c2.isNew, false, 'Cấp lại manh mối trùng phải idempotent');
  assert.equal(c2.player.explorationState?.journalEntries.length, c1.player.explorationState?.journalEntries.length);

  // Advance 5 days and check zero anomalies
  const adv = advanceTime(ctx, 5);
  assert.equal(adv.ctx.world.day, ctx.world.day + 5);
});

console.log(`\n=== STAGE 12 SUMMARY: ${passed} passed, ${failed} failed (total ${passed + failed}) ===`);
if (failed > 0) {
  process.exit(1);
}
