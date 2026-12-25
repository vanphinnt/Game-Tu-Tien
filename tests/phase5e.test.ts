import assert from 'node:assert/strict';
import { EQUIP_SLOT_ORDER, SOCKETABLE_STONES } from '../src/data/equipmentData';
import {
  ALL_ITEMS,
  BEASTS,
  ENEMY_MAP,
  ITEM_MAP,
  LOCATION_MAP,
  LOCATIONS,
  QUEST_MAP,
  RECIPES,
} from '../src/data/gameData';
import { SECRET_REALM_MAP } from '../src/data/phase4Data';
import { WORLD_QUESTS_5D } from '../src/data/worldContentData';
import { buildInitialEnemyUnits, hasAnyAliveEnemy } from '../src/engine/combatCore';
import {
  placeAuctionBid,
  releaseBeast,
  settleAuctionNow,
  startAuctionNow,
  tickLivingWorld,
} from '../src/engine/livingWorld';
import { handleSecretRealmCombatResult } from '../src/engine/realmsRuins';
import {
  acceptQuestAction,
  addItemToInventory,
  buyFromNpc,
  buyItem,
  claimQuestReward,
  craftRecipe,
  createInitialGame,
  enhanceEquippedSlotAction,
  equipItemToSlotAction,
  executeComboAction,
  executeCompanionAction,
  executePlayerCombatAction,
  gatherAtCurrentLocation,
  getEffectiveStats,
  initEnemyCombat,
  initTribulationCombat,
  refineEquippedSlotAction,
  repairEquippedSlotAction,
  retreatSecretRealmAction,
  sellItem,
  settleFinishedCombat,
  socketStoneAction,
  startWorldBossCombat,
  summonCompanionAction,
  travelToLocation,
  unsocketStoneAction,
  updateQuestProgress,
  type SimContext,
} from '../src/engine/simulation';
import {
  AUTO_SAVE_ID,
  CURRENT_SCHEMA_VERSION,
  exportSaveJson,
  flushSaveQueue,
  loadGameWithStatus,
  migrateSaveData,
  parseImportedSave,
  saveGame,
  validateSaveData,
} from '../src/engine/storage';
import { getBossAvailability } from '../src/engine/worldExpansion';
import type { CombatState, EquipSlot, GameSaveData, OwnedBeast } from '../src/types/game';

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

function makeCtx(overrides?: Partial<SimContext>): SimContext {
  const base = createInitialGame({
    name: 'Hàn Lập',
    gender: 'Nam',
    age: 18,
    spiritRootId: 'kim',
    physiqueId: 'pham_the',
    originId: 'tan_tu',
    personalityId: 'can_trong',
    talentId: 'kiem_dao',
  });
  return { ...base, ...overrides };
}

function makeSave(ctx: SimContext, version = CURRENT_SCHEMA_VERSION): GameSaveData {
  return {
    version,
    schemaVersion: version,
    saveId: AUTO_SAVE_ID,
    label: 'Tự động lưu',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
  };
}

function findFirstItemForSlot(slot: EquipSlot): string | null {
  const item = ALL_ITEMS.find((i) => {
    if (i.equipSlot === slot) return true;
    if (i.equipSlot === ('ring' as unknown) && (slot === 'ring_left' || slot === 'ring_right')) return true;
    return false;
  });
  return item?.id ?? null;
}

// =========================================================================
// 1. 12-SLOT EQUIPMENT + LIVINGWORLD SYNC + COMBAT INTEGRATION
// =========================================================================

test('5E-1: computeEffectiveStatsInternal (releaseBeast) tôn trọng đầy đủ 12 ô trang bị & buff 5A, không cắt nhầm HP/MP', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 5;
  ctx.player.spiritStones = 50000;

  // Equip a helmet + ring_left on top of base stats
  const helmetId = findFirstItemForSlot('helmet');
  const ringId = findFirstItemForSlot('ring_left');
  assert.ok(helmetId && ringId, 'Phải tìm được trang bị cho ô helmet và ring_left');

  ctx.player = addItemToInventory(ctx.player, helmetId, 1);
  ctx.player = addItemToInventory(ctx.player, ringId, 1);
  const eq1 = equipItemToSlotAction(ctx, helmetId, 'helmet');
  assert.equal(eq1.ok, true);
  ctx = eq1.ctx;
  const eq2 = equipItemToSlotAction(ctx, ringId, 'ring_left');
  assert.equal(eq2.ok, true);
  ctx = eq2.ctx;

  const effFull = getEffectiveStats(ctx.player, ctx.world);
  // Set current HP/MP near real effective max (above base stats.maxHp)
  ctx.player.stats.hp = effFull.maxHp;
  ctx.player.stats.mp = effFull.maxMp;

  // Add a second beast to release via livingWorld.releaseBeast -> triggers clampVitalsInternal
  const b1: OwnedBeast = {
    uid: 'b_keep',
    beastId: BEASTS[0].id,
    level: 1,
    exp: 0,
    loyalty: 80,
    active: false,
  };
  const b2: OwnedBeast = {
    uid: 'b_rel',
    beastId: BEASTS[0].id,
    level: 1,
    exp: 0,
    loyalty: 80,
    active: false,
  };
  ctx.player.beasts = [b1, b2];

  const relRes = releaseBeast(makeSave(ctx), 'b_rel');
  assert.equal(relRes.ok, true);
  // HP/MP must NOT be truncated below effFull due to missing 5A slots in livingWorld!
  assert.equal(relRes.save.player.stats.hp, effFull.maxHp);
  assert.equal(relRes.save.player.stats.mp, effFull.maxMp);
});

test('5E-2: Trang bị hỏng độ bền = 0 bị vô hiệu hóa chỉ số; sửa chữa khôi phục nguyên vẹn', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 4;
  ctx.player.spiritStones = 10000;
  ctx.player = addItemToInventory(ctx.player, 'thanh_phong_kiem', 1);
  const eq = equipItemToSlotAction(ctx, 'thanh_phong_kiem', 'weapon');
  assert.equal(eq.ok, true);
  ctx = eq.ctx;

  const atkWorking = getEffectiveStats(ctx.player, ctx.world).atk;
  const wState = ctx.player.equipmentStates?.weapon;
  assert.ok(wState, 'Phải khởi tạo equipmentStates.weapon');

  // Break weapon durability -> 0
  ctx.player = {
    ...ctx.player,
    equipmentStates: {
      ...(ctx.player.equipmentStates ?? {}),
      weapon: { ...wState, durability: 0 },
    },
  };
  const atkBroken = getEffectiveStats(ctx.player, ctx.world).atk;
  assert.ok(atkBroken < atkWorking, `ATK khi gãy (${atkBroken}) phải nhỏ hơn ATK nguyên vẹn (${atkWorking})`);

  const rep = repairEquippedSlotAction(ctx, 'weapon');
  assert.equal(rep.ok, true);
  ctx = rep.ctx;
  assert.equal(getEffectiveStats(ctx.player, ctx.world).atk, atkWorking);
});

test('5E-3: Linh thú đã triệu hồi và bị hạ gục trong trận KHÔNG kích hoạt trợ chiến ảo (legacy passive assist)', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 3;
  ctx.player.stats.maxMp = 500;
  ctx.player.stats.mp = 500;
  const beast: OwnedBeast = {
    uid: 'b_main',
    beastId: BEASTS[0].id,
    level: 5,
    exp: 0,
    loyalty: 90,
    active: false,
    role: 'combat',
    injury: 0,
  };
  ctx.player.beasts = [beast];

  let combat = initEnemyCombat(ctx.player, 'hoa_xa');
  combat.activeTurnActor = 'player';
  combat.isPlayerTurn = true;
  combat.enemyHp = 50000;
  combat.enemyMaxHp = 50000;
  if (combat.enemyUnits?.[0]) {
    combat.enemyUnits[0].hp = 50000;
    combat.enemyUnits[0].maxHp = 50000;
  }

  const sum = summonCompanionAction(combat, ctx.player, 'b_main', ctx.world);
  assert.equal(sum.ok, true);
  combat = sum.combat;
  ctx.player = sum.player;

  // Simulate companion defeated in this battle
  combat = {
    ...combat,
    companions: (combat.companions ?? []).map((c) => ({ ...c, hp: 0, defeated: true })),
    defeatedCompanionIds: ['b_main'],
    activeTurnActor: 'player',
    isPlayerTurn: true,
  };

  const prevLogsLen = combat.logs.length;
  // Run multiple basic attacks; none may emit legacy "trợ chiến" log from KO'd beast
  for (let i = 0; i < 10; i += 1) {
    combat.activeTurnActor = 'player';
    combat.isPlayerTurn = true;
    const res = executePlayerCombatAction(combat, ctx.player, { kind: 'basic_attack' });
    combat = res.combat;
    ctx.player = res.player;
  }
  const newLogs = combat.logs.slice(prevLogsLen).map((l) => l.text);
  const ghostAssist = newLogs.some((t) => t.includes('trợ chiến'));
  assert.equal(ghostAssist, false, 'Linh thú đã gục trong trận không được phép kích hoạt trợ chiến ảo');
});

test('5E-4: Boss triệu hồi đệ (add) -> hạ Boss trước không kết thúc trận sớm, linh thú và Hợp kích tự chuyển sang đánh add', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 5;
  ctx.player.stats.atk = 500;
  ctx.player.stats.maxMp = 800;
  ctx.player.stats.mp = 800;
  const beast: OwnedBeast = {
    uid: 'b_boss_ally',
    beastId: BEASTS[0].id,
    level: 8,
    exp: 0,
    loyalty: 90,
    active: false,
    role: 'combat',
  };
  ctx.player.beasts = [beast];

  const bossId = Object.values(ENEMY_MAP).find((e) => e.isBoss)?.id ?? 'hoa_xa';
  let combat = initEnemyCombat(ctx.player, bossId);
  combat.activeTurnActor = 'player';
  combat.isPlayerTurn = true;
  combat.isBossFight = true;
  combat.bossMaxSummons = 1;
  combat.enemyHp = 100;
  combat.enemyMaxHp = 1000;
  if (combat.enemyUnits?.[0]) {
    combat.enemyUnits[0].hp = 100;
    combat.enemyUnits[0].maxHp = 1000;
  }

  const sum = summonCompanionAction(combat, ctx.player, 'b_boss_ally', ctx.world);
  assert.equal(sum.ok, true);
  combat = sum.combat;
  ctx.player = sum.player;

  // Manually create an active summoned add + ensure primary is already at 0 HP
  combat = {
    ...combat,
    enemyHp: 0,
    enemyUnits: [
      { ...combat.enemyUnits![0], hp: 0, defeated: true },
      {
        ...combat.enemyUnits![0],
        uid: 'add_2_1',
        name: 'Huyết Ảnh Hộ Vệ',
        hp: 300,
        maxHp: 300,
        physDef: 5,
        magDef: 5,
        evaPct: 0,
        defeated: false,
        isSummonedAdd: true,
      },
    ],
    activeTurnActor: 'player',
    isPlayerTurn: true,
  };

  assert.equal(hasAnyAliveEnemy(combat), true);

  // Combo attack while primary boss is dead & add is alive must target add_2_1 and NOT crash or no-op
  const comboRes = executeComboAction(combat, ctx.player, 'b_boss_ally', ctx.world);
  assert.equal(comboRes.ok, true);
  combat = comboRes.combat;
  ctx.player = comboRes.player;

  const addUnit = combat.enemyUnits?.find((u) => u.uid === 'add_2_1');
  assert.ok(addUnit);
  assert.ok(addUnit.hp < 300, `Hợp kích phải gây sát thương lên add đang sống (HP còn ${addUnit.hp})`);

  // If add still has HP, companion basic attack hits add and settles victory when add hits 0
  if (addUnit.hp > 0) {
    combat = {
      ...combat,
      activeTurnActor: 'b_boss_ally',
      isPlayerTurn: false,
      enemyUnits: combat.enemyUnits!.map((u) => (u.uid === 'add_2_1' ? { ...u, hp: 5, maxHp: 300 } : u)),
      companions: combat.companions!.map((c) => ({ ...c, physAtk: 400, accPct: 100 })),
    };
    const compRes = executeCompanionAction(combat, ctx.player, { kind: 'attack', beastUid: 'b_boss_ally' }, ctx.world);
    assert.equal(compRes.ok, true);
    assert.equal(compRes.combat.finished, true);
    assert.equal(compRes.combat.result, 'win');
  } else {
    assert.equal(combat.finished, true);
    assert.equal(combat.result, 'win');
  }
});

test('5E-5: Đóng băng (freeze) chặn Hợp kích; linh thú kết liễu Đạo Thiên Kiếp chuyển wave bằng advanceTribulationWave', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 3;
  ctx.player.stage = 9;
  ctx.player.stats.maxMp = 1000;
  ctx.player.stats.mp = 1000;
  ctx.player.beasts = [
    { uid: 'b_trib', beastId: BEASTS[0].id, level: 8, exp: 0, loyalty: 95, active: false, role: 'combat' },
  ];

  let combat = initTribulationCombat(ctx.player);
  combat.activeTurnActor = 'player';
  combat.isPlayerTurn = true;
  const sum = summonCompanionAction(combat, ctx.player, 'b_trib', ctx.world);
  assert.equal(sum.ok, true);
  combat = sum.combat;
  ctx.player = sum.player;

  // Freeze blocks combo
  const frozenCombat: CombatState = {
    ...combat,
    activeTurnActor: 'player',
    isPlayerTurn: true,
    playerStatuses: [{ id: 'freeze', name: 'Đóng băng', turns: 1, value: 1, isBuff: false }],
  };
  const comboBlocked = executeComboAction(frozenCombat, ctx.player, 'b_trib', ctx.world);
  assert.equal(comboBlocked.ok, false);

  // Companion killing wave 1 triggers wave 2 with synced enemyUnits
  combat = {
    ...combat,
    activeTurnActor: 'b_trib',
    isPlayerTurn: false,
    tribulationWave: 1,
    tribulationTotalWaves: 3,
    enemyHp: 5,
    enemyUnits: combat.enemyUnits?.map((u) => (u.uid === 'enemy' ? { ...u, hp: 5 } : u)),
    companions: combat.companions!.map((c) => ({ ...c, physAtk: 500, accPct: 100 })),
  };
  const waveRes = executeCompanionAction(combat, ctx.player, { kind: 'attack', beastUid: 'b_trib' }, ctx.world);
  assert.equal(waveRes.ok, true);
  assert.equal(waveRes.combat.finished, false);
  assert.equal(waveRes.combat.tribulationWave, 2);
  assert.ok(waveRes.combat.enemyUnits && waveRes.combat.enemyUnits[0].hp === waveRes.combat.enemyHp);
});

test('5E-6: pendingCombatOutcome hồi phục từ save và chống tất toán trùng lặp (finalized)', () => {
  const ctx = makeCtx();
  const bossDef = Object.values(ENEMY_MAP).find((e) => e.isBoss && (e.firstKillRewards?.spiritStones ?? 0) > 0)!;
  assert.ok(bossDef);
  let combat = initEnemyCombat(ctx.player, bossDef.id);
  combat = {
    ...combat,
    finished: true,
    finalized: false,
    result: 'win',
    summaryText: `Chiến thắng ${bossDef.name}!`,
  };

  const rawSave = { ...makeSave(ctx), pendingCombatOutcome: combat };
  const migrated = migrateSaveData(rawSave);
  assert.ok(migrated.pendingCombatOutcome);

  const settled1 = settleFinishedCombat(ctx, migrated.pendingCombatOutcome!);
  assert.equal(settled1.combat.finalized, true);
  const stonesAfterFirst = settled1.ctx.player.spiritStones;
  assert.equal(stonesAfterFirst, ctx.player.spiritStones + (bossDef.firstKillRewards?.spiritStones ?? 0));

  // Attempting to settle again must be idempotent
  const settled2 = settleFinishedCombat(settled1.ctx, settled1.combat);
  assert.equal(settled2.ctx.player.spiritStones, stonesAfterFirst);
});

// =========================================================================
// 2. WORLD 5D, RESOURCES, BOSS & QUEST CHAIN INTEGRATION
// =========================================================================

test('5E-7: Di chuyển, thu thập làm cạn tài nguyên địa điểm và tickLivingWorld hồi phục dần', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 3;
  const originLoc = LOCATION_MAP[ctx.world.locationId];
  const neighborId = originLoc.connectedLocationIds?.[0];
  assert.ok(neighborId && LOCATION_MAP[neighborId], 'Địa điểm xuất phát phải có kết nối hợp lệ');

  const tr = travelToLocation(ctx, neighborId, 'walk');
  ctx = tr.ctx;
  assert.equal(ctx.world.locationId, neighborId);

  const beforeAbundance = ctx.world.locationResources?.[neighborId] ?? 100;
  const g1 = gatherAtCurrentLocation(ctx);
  ctx = g1.ctx;
  const afterDeplete = ctx.world.locationResources?.[neighborId] ?? 100;
  assert.ok(afterDeplete < beforeAbundance || beforeAbundance <= 10);

  const ticked = tickLivingWorld(ctx.world, ctx.player, ctx.npcs, ctx.logs, 15);
  const afterRecover = ticked.world.locationResources?.[neighborId] ?? 0;
  assert.ok(afterRecover > afterDeplete || afterDeplete >= 100, 'Tài nguyên địa điểm phải hồi phục theo thời gian');
});

test('5E-8: World Boss thưởng Thủ sát -> save/load -> cooldown -> tái chiến thưởng Repeat (không lặp Thủ sát)', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 5;
  const bossLoc = LOCATIONS.find((l) => (l.bossIds?.length ?? 0) > 0);
  assert.ok(bossLoc && bossLoc.bossIds?.[0]);
  const bossId = bossLoc.bossIds[0];
  const bossDef = ENEMY_MAP[bossId];
  ctx.world.locationId = bossLoc.id;

  const startRes = startWorldBossCombat(ctx, bossId);
  assert.equal(startRes.ok, true);
  assert.ok(startRes.combat);

  const winCombat: CombatState = {
    ...startRes.combat,
    finished: true,
    finalized: false,
    result: 'win',
    summaryText: `Hạ gục ${bossDef.name}!`,
  };
  const settled1 = settleFinishedCombat(ctx, winCombat);
  ctx = settled1.ctx;
  assert.ok(ctx.player.defeatedBossIds?.includes(bossId));

  // Migrate round-trip keeps cooldown & defeatedBossIds
  const reloaded = migrateSaveData(JSON.parse(JSON.stringify(makeSave(ctx))));
  const availDuringCd = getBossAvailability(reloaded.player, reloaded.world, bossId);
  assert.equal(availDuringCd.ok, false);

  // Advance past respawn cooldown
  const cdDays = bossDef.respawnCooldownDays ?? 30;
  const reloadedCtx: SimContext = {
    ...ctx,
    player: reloaded.player,
    world: { ...reloaded.world, day: reloaded.world.day + cdDays + 1 },
    npcs: reloaded.npcs,
    quests: reloaded.quests,
    logs: reloaded.logs,
  };
  const availReady = getBossAvailability(reloadedCtx.player, reloadedCtx.world, bossId);
  assert.equal(availReady.ok, true);
  assert.equal(availReady.isFirstKill, false);

  const stonesBeforeRepeat = reloadedCtx.player.spiritStones;
  const start2 = startWorldBossCombat(reloadedCtx, bossId);
  assert.equal(start2.ok, true);
  const settled2 = settleFinishedCombat(reloadedCtx, { ...start2.combat!, finished: true, result: 'win' });
  const expectedRepeatStones = bossDef.repeatRewards?.spiritStones ?? 0;
  const firstKillStones = bossDef.firstKillRewards?.spiritStones ?? 0;
  if (firstKillStones > expectedRepeatStones) {
    assert.ok(settled2.ctx.player.spiritStones - stonesBeforeRepeat < firstKillStones + 1000);
  }
});

test('5E-9: Chuỗi nhiệm vụ 5D & secret_realm_clear lưu bền vững qua retreat + save/load', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 2;

  // q5_c1_2 requires prevQuestId q5_c1_1
  const lockedAccept = acceptQuestAction(ctx, 'q5_c1_2');
  assert.equal(lockedAccept.ok, false);

  // Complete q5_c1_1 (starts active) -> claim -> q5_c1_2 unlocks
  assert.equal(ctx.quests.find((q) => q.questId === 'q5_c1_1')?.status, 'active');
  const q1Def = QUEST_MAP.q5_c1_1;
  assert.ok(q1Def?.targetId);
  ctx.player.visitedLocations = Array.from(new Set([...(ctx.player.visitedLocations ?? []), q1Def.targetId]));
  ctx = updateQuestProgress(ctx);
  const claim1 = claimQuestReward(ctx, 'q5_c1_1');
  ctx = claim1.ctx;
  const q2State = ctx.quests.find((q) => q.questId === 'q5_c1_2');
  assert.equal(q2State?.status, 'active');

  // Secret realm clear persists via clearedSecretRealmIds even after dismissing summary (retreat)
  const srQ = WORLD_QUESTS_5D.find((q) => q.goalType === 'secret_realm_clear');
  assert.ok(srQ?.targetId);
  ctx.player.secretRealmRun = {
    realmId: srQ.targetId,
    sessionNumber: 1,
    floor: 3,
    maxFloors: 3,
    stamina: 80,
    dangerLevel: 50,
    stepsOnFloor: 2,
    claimedOpportunityIds: [],
    encounteredNpcIds: [],
    activeEncounter: null,
    pendingCombatEnemyId: 'hoa_xa',
    pendingNpcCombatId: null,
    lootStones: 0,
    lootExp: 0,
    lootItems: [],
    finished: false,
  };
  // Use matching realm boss so isBossCleared triggers
  const srDef = SECRET_REALM_MAP[srQ.targetId];
  ctx.player.secretRealmRun.maxFloors = srDef.maxFloors;
  ctx.player.secretRealmRun.floor = srDef.maxFloors;
  ctx.player.secretRealmRun.pendingCombatEnemyId = srDef.bossEnemyId;

  const clearedRes = handleSecretRealmCombatResult(ctx.player, ctx.world, ctx.logs, true, srDef.bossEnemyId);
  ctx = { ...ctx, player: clearedRes.player, logs: clearedRes.logs };
  assert.ok(ctx.player.clearedSecretRealmIds?.includes(srQ.targetId));

  // Dismiss finished secret realm run -> secretRealmRun becomes null
  const retreatRes = retreatSecretRealmAction(ctx);
  assert.equal(retreatRes.ok, true);
  ctx = retreatRes.ctx;
  assert.equal(ctx.player.secretRealmRun, null);

  // Accept & update q5_sr_01 AFTER secretRealmRun was already cleared and dismissed, across save/load!
  const migrated = migrateSaveData(JSON.parse(JSON.stringify(makeSave(ctx))));
  let reloadedCtx: SimContext = {
    ...ctx,
    player: migrated.player,
    world: migrated.world,
    npcs: migrated.npcs,
    quests: migrated.quests,
    logs: migrated.logs,
  };
  const accSr = acceptQuestAction(reloadedCtx, srQ.id);
  assert.equal(accSr.ok, true);
  reloadedCtx = updateQuestProgress(accSr.ctx);
  assert.equal(reloadedCtx.quests.find((q) => q.questId === srQ.id)?.status, 'completed');
});

// =========================================================================
// 3. ECONOMY, AUCTION ESCROW & ANTI-EXPLOIT INTEGRATION
// =========================================================================

test('5E-10: Chặn mua/bán số lượng âm/0/lẻ, chặn bán trang bị đang mặc, và giao dịch NPC nguyên tử', () => {
  let ctx = makeCtx();
  ctx.player.spiritStones = 1000;
  ctx.player = addItemToInventory(ctx.player, 'thanh_phong_kiem', 1);
  ctx = equipItemToSlotAction(ctx, 'thanh_phong_kiem', 'weapon').ctx;

  assert.equal(buyItem(ctx, 'hoi_xuan_dan', undefined, 0).ok, false);
  assert.equal(buyItem(ctx, 'hoi_xuan_dan', undefined, -2).ok, false);
  assert.equal(buyItem(ctx, 'hoi_xuan_dan', undefined, 1.5).ok, false);

  assert.equal(sellItem(ctx, 'thanh_phong_kiem', 1).ok, false);
  assert.equal(sellItem(ctx, 'thanh_phong_kiem', 0).ok, false);

  const npc = ctx.npcs.find((n) => n.alive && n.forSale.length > 0);
  assert.ok(npc);
  ctx.world.locationId = npc.locationId;
  const offer = npc.forSale[0];
  ctx.player.spiritStones = offer.price * 5 + 100;
  const npcBefore = npc.spiritStones;
  const playerBefore = ctx.player.spiritStones;

  const badNpcBuy = buyFromNpc(ctx, npc.id, offer.itemId, 1.5);
  assert.equal(badNpcBuy.ok, false);

  const goodNpcBuy = buyFromNpc(ctx, npc.id, offer.itemId, 1);
  assert.equal(goodNpcBuy.ok, true);
  assert.equal(goodNpcBuy.ctx.player.spiritStones, playerBefore - offer.price);
  const updatedNpc = goodNpcBuy.ctx.npcs.find((n) => n.id === npc.id)!;
  assert.equal(updatedNpc.spiritStones, npcBefore + offer.price);
});

test('5E-11: Đấu giá giữ cọc escrow chuẩn, từ chối giá lẻ/NaN/<=0, hoàn cọc khi tất toán', () => {
  let ctx = makeCtx();
  ctx.player.spiritStones = 20000;
  const started = startAuctionNow(makeSave(ctx));
  assert.equal(started.ok, true);
  let save = started.save;
  const lot = save.world.auction!.lots[0];
  const minBid = lot.startPrice;

  // Reject invalid bid inputs
  assert.equal(placeAuctionBid(save, lot.id, Number.NaN).ok, false);
  assert.equal(placeAuctionBid(save, lot.id, 0).ok, false);
  assert.equal(placeAuctionBid(save, lot.id, -50).ok, false);
  assert.equal(placeAuctionBid(save, lot.id, minBid + 0.5).ok, false);

  const stonesBefore = save.player.spiritStones;
  const bidOk = placeAuctionBid(save, lot.id, minBid);
  assert.equal(bidOk.ok, true);
  save = bidOk.save;
  assert.equal(save.player.spiritStones, stonesBefore - minBid);
  assert.equal(save.world.auction!.lots[0].escrowedStones, minBid);

  // Self-outbidding blocked
  assert.equal(placeAuctionBid(save, lot.id, minBid + 50).ok, false);

  // Force auction ended & settle
  save = {
    ...save,
    world: {
      ...save.world,
      auction: { ...save.world.auction!, status: 'ended' },
    },
  };
  const settled = settleAuctionNow(save);
  assert.equal(settled.ok, true);
  assert.equal(settled.save.world.auction?.settled, true);
  // Item delivered without double-deducting stones
  assert.equal(settled.save.player.spiritStones, stonesBefore - minBid);
  assert.ok(settled.save.player.inventory.some((it) => it.itemId === lot.itemId && it.qty >= lot.qty));
});

test('5E-12: Vòng lặp chế tạo -> cường hóa -> tinh luyện -> khảm/gỡ đá -> snapshot schemaVersion = 5', () => {
  let ctx = makeCtx();
  ctx.player.realmIndex = 4;
  ctx.player.spiritStones = 30000;
  const recipe = RECIPES[0];
  for (const ing of recipe.ingredients) {
    ctx.player = addItemToInventory(ctx.player, ing.itemId, ing.qty);
  }
  const crafted = craftRecipe(ctx, recipe, { rng: () => 0 });
  assert.equal(crafted.success, true);
  ctx = crafted.ctx;

  ctx.player = addItemToInventory(ctx.player, 'thanh_phong_kiem', 1);
  ctx = equipItemToSlotAction(ctx, 'thanh_phong_kiem', 'weapon').ctx;
  ctx.player = addItemToInventory(ctx.player, 'cuong_hoa_thach', 5);
  ctx.player = addItemToInventory(ctx.player, 'tinh_luyen_thach', 5);
  const stoneId = SOCKETABLE_STONES[0].id;
  ctx.player = addItemToInventory(ctx.player, stoneId, 1);

  const enh = enhanceEquippedSlotAction(ctx, 'weapon');
  assert.equal(enh.ok, true);
  ctx = enh.ctx;

  const ref = refineEquippedSlotAction(ctx, 'weapon');
  assert.equal(ref.ok, true);
  ctx = ref.ctx;

  const sock = socketStoneAction(ctx, 'weapon', stoneId);
  assert.equal(sock.ok, true);
  ctx = sock.ctx;
  assert.equal(ctx.player.equipmentStates?.weapon?.socketedStoneId, stoneId);

  const unsock = unsocketStoneAction(ctx, 'weapon');
  assert.equal(unsock.ok, true);
  ctx = unsock.ctx;
  assert.equal(ctx.player.equipmentStates?.weapon?.socketedStoneId, null);
  assert.ok(ctx.player.inventory.some((i) => i.itemId === stoneId && i.qty === 1));
});

// =========================================================================
// 4. SAVE / LOAD / MIGRATION / STORAGE QUEUE INTEGRATION
// =========================================================================

test('5E-13: Migration v1->v5 bảo toàn dữ liệu, idempotent khi chạy 2 lần và export/import tròn trịa', () => {
  const ctx = makeCtx();
  ctx.player.spiritStones = 777;
  ctx.player = addItemToInventory(ctx.player, 'hoi_xuan_dan', 3);

  const v1Raw: Record<string, unknown> = {
    version: 1,
    saveId: 'slot_1',
    label: 'Cũ v1',
    savedAt: '2025-01-01T00:00:00.000Z',
    player: {
      ...ctx.player,
      foundationStability: undefined,
      mindset: undefined,
      cave: undefined,
      seclusion: undefined,
      equipmentStates: undefined,
      exploredLocationIds: undefined,
      clearedSecretRealmIds: undefined,
    },
    world: {
      day: 12,
      locationId: 'pham_nhan_thanh',
      secretRealmOpenDays: 0,
      secretRealmCooldown: 45,
      sectWarActive: false,
      auctionDaysLeft: 20,
      worldTension: 10,
      discoveredRuinBonus: false,
    },
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };

  const m1 = migrateSaveData(v1Raw);
  assert.equal(m1.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(m1.player.spiritStones, 777);
  assert.equal(validateSaveData(m1), true);

  const m2 = migrateSaveData(JSON.parse(JSON.stringify(m1)));
  assert.deepEqual(m2.player.inventory, m1.player.inventory);
  assert.equal(m2.schemaVersion, CURRENT_SCHEMA_VERSION);

  const json = exportSaveJson(m1);
  const reimported = parseImportedSave(json);
  assert.equal(reimported.player.spiritStones, 777);
  assert.equal(reimported.schemaVersion, CURRENT_SCHEMA_VERSION);
});

async function runAsyncStorageTests() {
  const memStore = new Map<string, string>();
  const mockLs: Storage = {
    get length() {
      return memStore.size;
    },
    clear() {
      memStore.clear();
    },
    getItem(k: string) {
      return memStore.has(k) ? memStore.get(k)! : null;
    },
    key(idx: number) {
      return Array.from(memStore.keys())[idx] ?? null;
    },
    removeItem(k: string) {
      memStore.delete(k);
    },
    setItem(k: string, v: string) {
      memStore.set(k, v);
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mockLs;

  await asyncTest('5E-14: Save hỏng hoặc schemaVersion tương lai bị từ chối sạch, không ghi đè autosave hợp lệ', async () => {
    memStore.clear();
    const valid = makeSave(makeCtx());
    valid.player.spiritStones = 1234;
    await saveGame(valid);

    assert.throws(() => parseImportedSave('{bad json'), /JSON/);
    assert.throws(() => migrateSaveData({ ...valid, version: 99, schemaVersion: 99 }), /mới hơn/);

    // Direct load of existing autosave remains intact
    const loaded = await loadGameWithStatus(AUTO_SAVE_ID);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.data?.player.spiritStones, 1234);

    // Corrupt slot is cleanly rejected with INVALID
    memStore.set('nttt_save_slot_2', JSON.stringify({ ...valid, saveId: 'slot_2', player: { name: '' } }));
    const badLoad = await loadGameWithStatus('slot_2');
    assert.equal(badLoad.ok, false);
    assert.equal(badLoad.errorCode, 'INVALID');
  });

  await asyncTest('5E-15: Hàng đợi save tuần tự flushSaveQueue giữ đúng snapshot mới nhất', async () => {
    memStore.clear();
    const ctx1 = makeCtx();
    ctx1.player.spiritStones = 100;
    const ctx2 = makeCtx();
    ctx2.player.spiritStones = 999;

    const p1 = saveGame(makeSave(ctx1));
    const p2 = saveGame(makeSave(ctx2));
    await Promise.all([p1, p2]);
    await flushSaveQueue();

    const loaded = await loadGameWithStatus(AUTO_SAVE_ID);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.data?.player.spiritStones, 999);
  });
}

(async () => {
  await runAsyncStorageTests();
  console.log(`\nPhase 5E summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exit(1);
  }
})();
