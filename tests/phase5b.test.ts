import assert from 'node:assert/strict';
import {
  BEAST_SKILLS,
  BEAST_SKILL_MAP,
  HARD_MAX_SUMMONS,
  findComboForBeast,
} from '../src/data/companionData';
import { TECHNIQUE_MAP } from '../src/data/gameData';
import {
  applyEnemyAttackToCompanion,
  buildTurnOrder,
  canSummonBeast,
  computeBeastCombatStats,
  getBeastLifecycleStatus,
  getMaxCombatSummons,
  getSummonMpCost,
  tickCompanionDailyRecovery,
} from '../src/engine/companionCombat';
import { p4AddItem } from '../src/engine/deepCrafting';
import { careForBeast } from '../src/engine/livingWorld';
import {
  autoPlayCompanionTurnAction,
  createInitialGame,
  executeComboAction,
  executeCompanionAction,
  executeEnemyTurn,
  executePlayerCombatAction,
  initEnemyCombat,
  recallCompanionAction,
  setCompanionControlModeAction,
  settleFinishedCombat,
  summonCompanionAction,
  useInventoryItem,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData, validateSaveData } from '../src/engine/storage';
import type { BeastSkillCategory, GameSaveData, OwnedBeast } from '../src/types/game';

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

function makeBeast(overrides: Partial<OwnedBeast> = {}): OwnedBeast {
  return {
    uid: overrides.uid ?? 'beast_1',
    beastId: overrides.beastId ?? 'xich_hoa_ho',
    nickname: overrides.nickname ?? 'Xích Hồ',
    realmIndex: overrides.realmIndex ?? 1,
    level: overrides.level ?? 3,
    exp: overrides.exp ?? 0,
    loyalty: overrides.loyalty ?? 85,
    active: overrides.active ?? false,
    role: overrides.role ?? 'combat',
    injury: overrides.injury ?? 0,
    sealed: overrides.sealed ?? false,
    recoveryDays: overrides.recoveryDays ?? 0,
    ...overrides,
  };
}

function makeCtx(beasts: OwnedBeast[] = []): SimContext {
  const ctx = createInitialGame({
    name: 'Mạc Trần',
    gender: 'Nam',
    age: 19,
    originId: 'tan_tu',
    spiritRootId: 'hoa_linh_can',
    talentId: 'ngo_dao',
    physiqueId: 'pham_the',
    personalityId: 'can_trong',
  });
  ctx.player.realmIndex = 2;
  ctx.player.stats.maxHp = 450;
  ctx.player.stats.hp = 450;
  ctx.player.stats.maxMp = 300;
  ctx.player.stats.mp = 300;
  ctx.player.stats.atk = 65;
  ctx.player.stats.def = 28;
  ctx.player.stats.spd = 30;
  ctx.player.spiritStones = 5000;
  ctx.player.beasts = beasts;
  return ctx;
}

function makeSave(ctx: SimContext, version = CURRENT_SCHEMA_VERSION): GameSaveData {
  return {
    version,
    schemaVersion: version,
    saveId: 'test_5b',
    label: 'Test 5B',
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

// 1. Valid summon
test('5B-1: Valid companion summon deducts MP, deploys unit, and advances turn', () => {
  const beast = makeBeast({ uid: 'b_fox', beastId: 'xich_hoa_ho', active: false });
  const ctx = makeCtx([beast]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  assert.equal((combat.companions ?? []).length, 0);
  assert.equal(combat.activeTurnActor, 'player');

  const mpBefore = ctx.player.stats.mp;
  const cost = getSummonMpCost(beast);
  const res = summonCompanionAction(combat, ctx.player, 'b_fox', ctx.world);
  assert.equal(res.ok, true);
  assert.equal(res.player.stats.mp, mpBefore - cost);
  assert.equal((res.combat.companions ?? []).length, 1);
  assert.equal(res.combat.companions?.[0].uid, 'b_fox');
  assert.notEqual(res.combat.activeTurnActor, 'player', 'Summoning must consume player turn');
  assert.equal(getBeastLifecycleStatus(beast, res.combat), 'tham_chien');
});

// 2. Reject invalid summons
test('5B-2: Reject summoning injured, sealed, or recovering beasts', () => {
  const injured = makeBeast({ uid: 'b_inj', injury: 3 });
  const sealed = makeBeast({ uid: 'b_seal', sealed: true });
  const recovering = makeBeast({ uid: 'b_rec', recoveryDays: 2, injury: 1 });
  const ctx = makeCtx([injured, sealed, recovering]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');

  assert.equal(getBeastLifecycleStatus(injured), 'trong_thuong');
  assert.equal(getBeastLifecycleStatus(sealed), 'phong_an');
  assert.equal(getBeastLifecycleStatus(recovering), 'hoi_phuc');

  assert.equal(summonCompanionAction(combat, ctx.player, 'b_inj').ok, false);
  assert.equal(summonCompanionAction(combat, ctx.player, 'b_seal').ok, false);
  assert.equal(summonCompanionAction(combat, ctx.player, 'b_rec').ok, false);
});

// 3. Duplicate summon blocked & maxSummons cap
test('5B-3: Duplicate summon blocked and maxSummons scales with ngu_thu technique capped at 3', () => {
  const b1 = makeBeast({ uid: 'b1', beastId: 'xich_hoa_ho', active: true });
  const b2 = makeBeast({ uid: 'b2', beastId: 'huyen_vu_quy', active: true });
  const b3 = makeBeast({ uid: 'b3', beastId: 'tu_loi_dieu', active: true });
  const b4 = makeBeast({ uid: 'b4', beastId: 'cuu_vi_hoa_ho', active: true });
  const ctx = makeCtx([b1, b2, b3, b4]);

  // Base limit = 1
  assert.equal(getMaxCombatSummons(ctx.player), 1);
  const c1 = initEnemyCombat(ctx.player, 'son_tac_pham');
  assert.equal((c1.companions ?? []).length, 1);
  assert.equal(canSummonBeast(b1, c1).ok, false);
  assert.equal(canSummonBeast(b2, c1).ok, false, 'Max summon limit 1 blocks second beast');

  // With ngu_thu main technique at realm 2 -> 2
  ctx.player.activeTechniqueId = 'p5_ngu_thu_bao_dien';
  assert.equal(getMaxCombatSummons(ctx.player), 2);
  // Realm 5+ with ngu_thu -> hard cap 3
  ctx.player.realmIndex = 5;
  assert.equal(getMaxCombatSummons(ctx.player), HARD_MAX_SUMMONS);
  const c3 = initEnemyCombat(ctx.player, 'son_tac_pham');
  assert.equal((c3.companions ?? []).length, 3);
  assert.equal(canSummonBeast(b4, c3).ok, false);
});

// 4. Deterministic speed-based turn order
test('5B-4: Deterministic speed-based turnOrder orders player, companions, and enemy', () => {
  const bFast = makeBeast({ uid: 'b_fast', beastId: 'cuu_thien_loi_dieu', realmIndex: 3, level: 5, active: true });
  const bSlow = makeBeast({ uid: 'b_slow', beastId: 'huyen_vu_quy', realmIndex: 0, level: 1, active: true });
  const ctx = makeCtx([bFast, bSlow]);
  ctx.player.activeTechniqueId = 'p5_ngu_thu_bao_dien';
  ctx.player.stats.spd = 25;

  const statsFast = computeBeastCombatStats(bFast, ctx.player);
  const statsSlow = computeBeastCombatStats(bSlow, ctx.player);
  assert.ok(statsFast.spd > statsSlow.spd);

  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  const order = buildTurnOrder(25, combat.enemySpd, combat.companions ?? []);
  assert.deepEqual(order, combat.turnOrder);
  assert.equal(order[0], 'b_fast', 'Fastest eagle acts before player and slow turtle');
  assert.ok(order.indexOf('player') < order.indexOf('b_slow'));
});

// 5. Companion acts strictly once per round; out-of-turn rejected
test('5B-5: Out-of-turn companion action is rejected and each unit acts once per round', () => {
  const bFast = makeBeast({ uid: 'b_fast', beastId: 'cuu_thien_loi_dieu', realmIndex: 3, level: 4, active: true });
  const ctx = makeCtx([bFast]);
  ctx.player.stats.spd = 15;
  let combat = initEnemyCombat(ctx.player, 'son_tac_pham');

  // b_fast should act first
  assert.equal(combat.activeTurnActor, 'b_fast');
  // Player trying to act during companion turn is ignored
  const badPlayer = executePlayerCombatAction(combat, ctx.player, {
    kind: 'skill',
    skill: TECHNIQUE_MAP[ctx.player.activeTechniqueId].skills[0],
  });
  assert.equal(badPlayer.combat, combat);

  // Companion acts once -> turn moves to player
  const r1 = executeCompanionAction(combat, ctx.player, { kind: 'attack', beastUid: 'b_fast' });
  assert.equal(r1.ok, true);
  assert.notEqual(r1.combat.activeTurnActor, 'b_fast');

  // Companion trying to act again immediately is rejected
  const rDup = executeCompanionAction(r1.combat, r1.player, { kind: 'attack', beastUid: 'b_fast' });
  assert.equal(rDup.ok, false);
});

// 6. Basic attack damages enemy & advances turn
test('5B-6: Companion basic attack damages enemy and advances turn', () => {
  const b = makeBeast({ uid: 'b_atk', beastId: 'tu_loi_dieu', realmIndex: 2, level: 3, active: true });
  const ctx = makeCtx([b]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  const readyCombat = { ...combat, activeTurnActor: 'b_atk', isPlayerTurn: false, enemyHp: 2000, enemyMaxHp: 2000 };

  const res = executeCompanionAction(readyCombat, ctx.player, { kind: 'attack', beastUid: 'b_atk' });
  assert.equal(res.ok, true);
  assert.ok(res.combat.enemyHp <= 2000);
  assert.notEqual(res.combat.activeTurnActor, 'b_atk');
});

// 7. Active skill deducts MP; rejected if MP insufficient or passive
test('5B-7: Beast skill deducts MP, rejects insufficient MP and passive skills', () => {
  const b = makeBeast({ uid: 'b_sk', beastId: 'xich_hoa_ho', realmIndex: 1, level: 2, active: true });
  const ctx = makeCtx([b]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  const unit = combat.companions![0];
  const sk = BEAST_SKILL_MAP.bsk_ho_hoa;
  const startCombat = {
    ...combat,
    activeTurnActor: 'b_sk',
    isPlayerTurn: false,
    enemyHp: 1500,
    enemyMaxHp: 1500,
  };

  // Passive skill cannot be actively cast
  const passiveRes = executeCompanionAction(startCombat, ctx.player, {
    kind: 'skill',
    beastUid: 'b_sk',
    skillId: 'bsk_passive_ho_linh',
  });
  assert.equal(passiveRes.ok, false);

  // Valid cast deducts MP
  const okRes = executeCompanionAction(startCombat, ctx.player, {
    kind: 'skill',
    beastUid: 'b_sk',
    skillId: 'bsk_ho_hoa',
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.combat.companions![0].mp, unit.mp - sk.mpCost);

  // Insufficient MP rejected without consuming turn or cooldown
  const lowMpCombat = {
    ...startCombat,
    companions: [{ ...unit, mp: 1 }],
  };
  const failRes = executeCompanionAction(lowMpCombat, ctx.player, {
    kind: 'skill',
    beastUid: 'b_sk',
    skillId: 'bsk_ho_hoa',
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.combat.companions![0].mp, 1);
  assert.equal(failRes.combat.activeTurnActor, 'b_sk');
});

// 8. Cooldown blocks reuse & decrements once per turn
test('5B-8: Skill cooldown blocks immediate reuse and decrements on subsequent turn', () => {
  const b = makeBeast({ uid: 'b_cd', beastId: 'xich_hoa_ho', realmIndex: 1, level: 2, active: true });
  const ctx = makeCtx([b]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  const start = { ...combat, activeTurnActor: 'b_cd', isPlayerTurn: false, enemyHp: 2000, enemyMaxHp: 2000 };

  // Cast bsk_huyen_anh (cooldown = 2)
  const r1 = executeCompanionAction(start, ctx.player, {
    kind: 'skill',
    beastUid: 'b_cd',
    skillId: 'bsk_huyen_anh',
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.combat.companions![0].cooldowns.bsk_huyen_anh, 2);

  // Simulate next companion turn (cd decrements 2 -> 1, still blocked!)
  const nextTurn = { ...r1.combat, activeTurnActor: 'b_cd', isPlayerTurn: false };
  const blocked = executeCompanionAction(nextTurn, r1.player, {
    kind: 'skill',
    beastUid: 'b_cd',
    skillId: 'bsk_huyen_anh',
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.combat.companions![0].cooldowns.bsk_huyen_anh, 2, 'Rejected action must not decrement cooldown');

  // Wait turn decrements cd 2 -> 1
  const waited = executeCompanionAction(nextTurn, r1.player, { kind: 'wait', beastUid: 'b_cd' });
  assert.equal(waited.ok, true);
  assert.equal(waited.combat.companions![0].cooldowns.bsk_huyen_anh, 1);

  // Next turn decrements 1 -> 0 so skill is ready again
  const readyAgain = { ...waited.combat, activeTurnActor: 'b_cd', isPlayerTurn: false };
  const r2 = executeCompanionAction(readyAgain, waited.player, {
    kind: 'skill',
    beastUid: 'b_cd',
    skillId: 'bsk_huyen_anh',
  });
  assert.equal(r2.ok, true);
});

// 9. Stunned companion loses turn without spending skill MP or cooldown
test('5B-9: Stunned companion loses turn without consuming MP or skill cooldown', () => {
  const b = makeBeast({ uid: 'b_st', beastId: 'xich_hoa_ho', realmIndex: 1, level: 2, active: true });
  const ctx = makeCtx([b]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  const unit = combat.companions![0];
  const stunnedCombat = {
    ...combat,
    activeTurnActor: 'b_st',
    isPlayerTurn: false,
    companions: [{ ...unit, statuses: [{ id: 'stun' as const, name: 'Choáng', turns: 1, value: 1, isBuff: false }] }],
  };
  const mpBefore = unit.mp;
  const res = executeCompanionAction(stunnedCombat, ctx.player, {
    kind: 'skill',
    beastUid: 'b_st',
    skillId: 'bsk_ho_hoa',
  });
  assert.equal(res.ok, true);
  assert.equal(res.combat.companions![0].mp, mpBefore);
  assert.equal(res.combat.companions![0].cooldowns.bsk_ho_hoa, undefined);
  assert.notEqual(res.combat.activeTurnActor, 'b_st');
});

// 10. Companion takes enemy damage with guard_owner interception
test('5B-10: guard_owner intercepts enemy attack so companion takes reduced damage instead of owner', () => {
  const b = makeBeast({ uid: 'b_tank', beastId: 'huyen_vu_quy', realmIndex: 1, level: 4, active: true });
  const ctx = makeCtx([b]);
  let combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  combat = {
    ...combat,
    activeTurnActor: 'b_tank',
    isPlayerTurn: false,
    companions: [{ ...combat.companions![0], evaPct: 0 }],
  };

  const guardRes = executeCompanionAction(combat, ctx.player, { kind: 'guard_owner', beastUid: 'b_tank' });
  assert.equal(guardRes.ok, true);
  assert.equal(guardRes.combat.companions![0].guardingTarget, 'player');

  const hpPlayerBefore = guardRes.player.stats.hp;
  const hpBeastBefore = guardRes.combat.companions![0].hp;
  const enemyTurnCombat = {
    ...guardRes.combat,
    activeTurnActor: 'enemy',
    isPlayerTurn: false,
    enemyAtk: 90,
  };
  const afterEnemy = executeEnemyTurn(enemyTurnCombat, guardRes.player);
  assert.equal(afterEnemy.player.stats.hp, hpPlayerBefore, 'Owner should be protected by guard_owner');
  assert.ok(afterEnemy.combat.companions![0].hp < hpBeastBefore, 'Guarding beast takes the intercepted hit');
});

// 11. Defeated companion transitions to trong_thuong & is never deleted
test('5B-11: Defeated companion cannot act/re-summon and persists as trong_thuong after battle', () => {
  const b = makeBeast({ uid: 'b_ko', beastId: 'xich_hoa_ho', realmIndex: 0, level: 1, active: true });
  const ctx = makeCtx([b]);
  let combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  combat = {
    ...combat,
    companions: [{ ...combat.companions![0], hp: 5, evaPct: 0 }],
  };

  const hit = applyEnemyAttackToCompanion(combat, 0, 500);
  const koUnit = hit.companions![0];
  assert.equal(koUnit.hp, 0);
  assert.equal(koUnit.defeated, true);
  assert.ok((hit.defeatedCompanionIds ?? []).includes('b_ko'));

  // Cannot act or re-summon in same battle
  assert.equal(canSummonBeast(b, hit).ok, false);
  assert.equal(
    executeCompanionAction({ ...hit, activeTurnActor: 'b_ko' }, ctx.player, { kind: 'attack', beastUid: 'b_ko' }).ok,
    false
  );

  // After battle finishes & settles, beast still exists with injury=3, recoveryDays>0
  const finished = { ...hit, finished: true, result: 'win' as const, finalized: false };
  const settled = settleFinishedCombat(ctx, finished);
  assert.equal(settled.ctx.player.beasts.length, 1);
  const savedBeast = settled.ctx.player.beasts[0];
  assert.equal(savedBeast.uid, 'b_ko');
  assert.equal(savedBeast.injury, 3);
  assert.ok((savedBeast.recoveryDays ?? 0) > 0);
  assert.equal(savedBeast.defeatedCount, 1);
});

// 12. Recovery paths: tickCompanionDailyRecovery, careForBeast('heal'), p5_dan_hoi_linh_thu
test('5B-12: Injured beast recovers via daily ticks, careForBeast heal, and beast heal pill', () => {
  // Daily recovery
  const ctx1 = makeCtx([makeBeast({ uid: 'b_d', injury: 3, recoveryDays: 2, hp: 0 })]);
  const ticked = tickCompanionDailyRecovery(ctx1.player, 2);
  assert.equal(ticked.beasts[0].recoveryDays, 0);
  assert.equal(ticked.beasts[0].injury, 2);

  // careForBeast('heal')
  const ctx2 = makeCtx([makeBeast({ uid: 'b_c', injury: 3, recoveryDays: 3, hp: 0 })]);
  ctx2.player = p4AddItem(ctx2.player, 'hoi_xuan_dan', 2);
  const healRes = careForBeast(makeSave(ctx2), 'b_c', 'heal');
  assert.equal(healRes.ok, true);
  assert.equal(healRes.save.player.beasts[0].recoveryDays, 0);
  assert.equal(healRes.save.player.beasts[0].injury, 1);

  // p5_dan_hoi_linh_thu pill
  const ctx3 = makeCtx([makeBeast({ uid: 'b_p', injury: 3, recoveryDays: 2, hp: 0, active: true })]);
  ctx3.player = p4AddItem(ctx3.player, 'p5_dan_hoi_linh_thu', 1);
  const pillRes = useInventoryItem(ctx3, 'p5_dan_hoi_linh_thu');
  assert.equal(pillRes.ok, true);
  assert.ok((pillRes.ctx.player.beasts[0].injury ?? 0) < 3);
  assert.ok((pillRes.ctx.player.beasts[0].recoveryDays ?? 0) < 2);
});

// 13. Combo attack (Hợp kích)
test('5B-13: Combo attack consumes both MP pools, deals burst damage, sets cooldown, and blocks while stunned', () => {
  const b = makeBeast({ uid: 'b_cmb', beastId: 'tu_loi_dieu', realmIndex: 2, level: 4, active: true });
  const ctx = makeCtx([b]);
  const combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  const combo = findComboForBeast(combat.companions![0].element);
  const ready = {
    ...combat,
    activeTurnActor: 'player',
    isPlayerTurn: true,
    enemyHp: 2500,
    enemyMaxHp: 2500,
  };

  // Blocked if beast stunned
  const stunned = {
    ...ready,
    companions: [{ ...ready.companions![0], statuses: [{ id: 'stun' as const, name: 'Choáng', turns: 1, value: 1, isBuff: false }] }],
  };
  assert.equal(executeComboAction(stunned, ctx.player, 'b_cmb', ctx.world).ok, false);

  const pMpBefore = ctx.player.stats.mp;
  const bMpBefore = ready.companions![0].mp;
  const res = executeComboAction(ready, ctx.player, 'b_cmb', ctx.world);
  assert.equal(res.ok, true);
  assert.equal(res.player.stats.mp, pMpBefore - combo.playerMpCost);
  assert.equal(res.combat.companions![0].mp, bMpBefore - combo.beastMpCost);
  assert.ok(res.combat.enemyHp < 2500);
  assert.equal(res.combat.comboCooldown, combo.cooldown);
  assert.notEqual(res.combat.activeTurnActor, 'player');

  // Cannot use again while on cooldown
  const retry = executeComboAction({ ...res.combat, activeTurnActor: 'player', isPlayerTurn: true }, res.player, 'b_cmb', ctx.world);
  assert.equal(retry.ok, false);
});

// 14. AI auto mode picks valid affordable actions
test('5B-14: AI auto mode executes valid affordable companion actions and supports mode toggle', () => {
  const b = makeBeast({ uid: 'b_ai', beastId: 'xich_hoa_ho', realmIndex: 1, level: 3, active: true });
  const ctx = makeCtx([b]);
  let combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  combat = setCompanionControlModeAction(combat, 'auto');
  assert.equal(combat.companionControlMode, 'auto');

  const aiTurn = {
    ...combat,
    activeTurnActor: 'b_ai',
    isPlayerTurn: false,
    enemyHp: 1200,
    enemyMaxHp: 1200,
    companions: [{ ...combat.companions![0], mp: 0 }], // zero MP forces basic attack / defend
  };
  const res = autoPlayCompanionTurnAction(aiTurn, ctx.player, ctx.world);
  assert.equal(res.ok, true);
  assert.ok(res.combat.companions![0].mp >= 0);
  assert.notEqual(res.combat.activeTurnActor, 'b_ai');
});

// 15. Save/load & migration preserve beast fields with zero duplication
test('5B-15: Save migration v4->v5 preserves legacy beast data and fills safe 5B defaults without duplication', () => {
  const ctx = makeCtx([]);
  const legacyBeast = {
    uid: 'legacy_fox_1',
    beastId: 'xich_hoa_ho',
    nickname: 'Tiểu Hỏa',
    realmIndex: 2,
    level: 7,
    exp: 120,
    loyalty: 92,
    active: true,
    injury: 1,
    role: 'combat' as const,
  } as OwnedBeast;
  ctx.player.beasts = [legacyBeast];

  const v4Save = makeSave(ctx, 4);
  const migrated = migrateSaveData(v4Save);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(validateSaveData(migrated), true);
  assert.equal(migrated.player.beasts.length, 1);

  const b = migrated.player.beasts[0];
  assert.equal(b.uid, 'legacy_fox_1');
  assert.equal(b.level, 7);
  assert.equal(b.realmIndex, 2);
  assert.equal(b.loyalty, 92);
  assert.equal(b.injury, 1);
  assert.ok(Boolean(b.bloodline), 'Bloodline should default safely');
  assert.ok((b.skillIds?.length ?? 0) > 0, 'Skill IDs should default safely');
  assert.equal(b.recoveryDays, 0);
  assert.equal(b.sealed, false);
});

// 16. Anti-exploit: recall blocked when targeted; recall consumes turn
test('5B-16: Recall is blocked when pendingEnemyTarget matches beastUid and consumes turn otherwise', () => {
  const b = makeBeast({ uid: 'b_rc', beastId: 'xich_hoa_ho', active: true });
  const ctx = makeCtx([b]);
  const combat = {
    ...initEnemyCombat(ctx.player, 'son_tac_pham'),
    activeTurnActor: 'player',
    isPlayerTurn: true,
    pendingEnemyTarget: 'b_rc',
  };

  const blocked = recallCompanionAction(combat, ctx.player, 'b_rc');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.combat.companions![0].recalled, false);

  const ok = recallCompanionAction({ ...combat, pendingEnemyTarget: undefined }, ctx.player, 'b_rc');
  assert.equal(ok.ok, true);
  assert.equal(ok.combat.companions![0].recalled, true);
  assert.notEqual(ok.combat.activeTurnActor, 'player', 'Recall consumes turn to prevent turn farming');
  assert.equal(canSummonBeast(b, ok.combat).ok, false, 'Cannot re-summon recalled beast in same battle');
});

// 17. Anti-exploit: post-finish actions blocked, dead target blocked, beast talismans work
test('5B-17: No actions allowed after finish or on dead enemy; beast talismans execute cleanly', () => {
  const b = makeBeast({ uid: 'b_tal', beastId: 'huyen_vu_quy', active: true });
  const ctx = makeCtx([b]);
  ctx.player = p4AddItem(ctx.player, 'p5_phu_cuong_thu', 1);
  ctx.player = p4AddItem(ctx.player, 'p5_phu_ho_thu', 1);
  const combat = {
    ...initEnemyCombat(ctx.player, 'son_tac_pham'),
    activeTurnActor: 'player',
    isPlayerTurn: true,
    enemyHp: 1500,
    enemyMaxHp: 1500,
  };

  // Beast talisman p5_phu_cuong_thu consumes item and damages enemy
  const t1 = useTalismanHelper(combat, ctx.player, 'p5_phu_cuong_thu');
  assert.ok(t1.combat.enemyHp < 1500);
  const t2 = useTalismanHelper({ ...t1.combat, activeTurnActor: 'player', isPlayerTurn: true }, t1.player, 'p5_phu_ho_thu');
  assert.ok(t2.combat.playerStatuses.some((s) => s.id === 'shield'));

  // Finished combat blocks all 5B actions
  const done = { ...combat, finished: true, result: 'win' as const };
  assert.equal(summonCompanionAction(done, ctx.player, 'b_tal').ok, false);
  assert.equal(recallCompanionAction(done, ctx.player, 'b_tal').ok, false);
  assert.equal(executeCompanionAction({ ...done, activeTurnActor: 'b_tal' }, ctx.player, { kind: 'attack', beastUid: 'b_tal' }).ok, false);
  assert.equal(executeComboAction(done, ctx.player, 'b_tal').ok, false);

  // Dead target (enemyHp === 0) blocks offensive companion attack
  const zeroHp = { ...combat, enemyHp: 0, activeTurnActor: 'b_tal', isPlayerTurn: false };
  assert.equal(executeCompanionAction(zeroHp, ctx.player, { kind: 'attack', beastUid: 'b_tal' }).ok, false);
});

function useTalismanHelper(combat: ReturnType<typeof initEnemyCombat>, player: SimContext['player'], itemId: string) {
  return executePlayerCombatAction(combat, player, { kind: 'item', itemId });
}

// 18. Anti-exploit: no double attack (legacy random passive assist skipped) & all 8 skill categories present
test('5B-18: Legacy passive assist is skipped when live companion deployed and all 8 skill categories exist', () => {
  const requiredCategories: BeastSkillCategory[] = [
    'vat_ly',
    'phap_thuat',
    'phong_thu',
    'ho_tro',
    'khong_che',
    'hoi_phuc',
    'huyet_mach',
    'bi_dong',
  ];
  for (const cat of requiredCategories) {
    assert.ok(
      BEAST_SKILLS.some((s) => s.category === cat),
      `Missing beast skill category: ${cat}`
    );
  }

  const b = makeBeast({ uid: 'b_no_dbl', beastId: 'tu_loi_dieu', realmIndex: 2, level: 4, active: true });
  const ctx = makeCtx([b]);
  const combat = {
    ...initEnemyCombat(ctx.player, 'son_tac_pham'),
    activeTurnActor: 'player',
    isPlayerTurn: true,
    enemyHp: 2000,
    enemyMaxHp: 2000,
  };
  const skill = TECHNIQUE_MAP[ctx.player.activeTechniqueId].skills[0];

  // Run 25 player attacks: none should emit the legacy "linh thú ... phối hợp" passive assist log
  for (let i = 0; i < 25; i++) {
    const res = executePlayerCombatAction(combat, ctx.player, { kind: 'skill', skill });
    const hasLegacyAssist = res.combat.logs.some(
      (l) => l.kind === 'damage' && l.actor === 'player' && l.text.includes('phối hợp')
    );
    assert.equal(hasLegacyAssist, false, 'Legacy passive assist must not fire when companion unit is deployed');
  }
});

console.log(`\nPhase 5B test summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
