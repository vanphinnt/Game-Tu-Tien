import assert from 'node:assert/strict';
import { LOCATIONS, LOCATION_MAP, TECHNIQUE_MAP } from '../src/data/gameData';
import {
  MAX_CUSTOM_BEAST_SKILLS,
  addCustomBeastSkill,
  getBeastSkillById,
  pickAiCompanionAction,
  removeCustomBeastSkill,
  sanitizeCustomBeastSkills,
} from '../src/engine/companionCombat';
import {
  autoPlayPlayerTurnAction,
  createInitialGame,
  executeCompanionAction,
  initEnemyCombat,
  pickAiPlayerCombatAction,
  setAutoBattleModeAction,
  travelToLocation,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData, validateSaveData } from '../src/engine/storage';
import {
  canTravelToLocation,
  getLocationRequiredRealm,
  getLocationUnlockReason,
} from '../src/engine/worldExpansion';
import type { GameSaveData, OwnedBeast } from '../src/types/game';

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
    uid: overrides.uid ?? 'beast_custom_1',
    beastId: overrides.beastId ?? 'xich_hoa_ho',
    nickname: overrides.nickname ?? 'Xích Linh',
    realmIndex: overrides.realmIndex ?? 1,
    level: overrides.level ?? 3,
    exp: overrides.exp ?? 0,
    loyalty: overrides.loyalty ?? 90,
    active: overrides.active ?? true,
    role: overrides.role ?? 'combat',
    injury: overrides.injury ?? 0,
    sealed: overrides.sealed ?? false,
    recoveryDays: overrides.recoveryDays ?? 0,
    ...overrides,
  };
}

function makeCtx(beasts: OwnedBeast[] = []): SimContext {
  const ctx = createInitialGame({
    name: 'Lăng Phong',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'hoa_linh_can',
    talentId: 'ngo_dao',
    physiqueId: 'pham_the',
    personalityId: 'can_trong',
  });
  ctx.player.beasts = beasts;
  return ctx;
}

// 1. Custom beast skill creation, cap, and removal
test('Custom beast skills validate name, enforce max 3 cap, and remove cleanly', () => {
  const ctx = makeCtx([makeBeast()]);

  const badName = addCustomBeastSkill(ctx.player, 'beast_custom_1', {
    name: 'A',
    category: 'phap_thuat',
    element: 'Hỏa',
    powerTier: 'light',
  });
  assert.equal(badName.ok, false);

  let p = ctx.player;
  const createdIds: string[] = [];
  for (let i = 1; i <= MAX_CUSTOM_BEAST_SKILLS; i++) {
    const res = addCustomBeastSkill(p, 'beast_custom_1', {
      name: `Hỏa Trảo ${i}`,
      category: i === 3 ? 'hoi_phuc' : 'phap_thuat',
      element: 'Hỏa',
      powerTier: i === 2 ? 'heavy' : 'medium',
      effectId: i === 1 ? 'burn' : undefined,
    });
    assert.equal(res.ok, true);
    assert.ok(res.skill?.isCustom);
    createdIds.push(res.skill!.id);
    p = res.player;
  }

  const overCap = addCustomBeastSkill(p, 'beast_custom_1', {
    name: 'Vượt giới hạn',
    category: 'vat_ly',
    element: 'Kim',
    powerTier: 'light',
  });
  assert.equal(overCap.ok, false);
  assert.equal(p.beasts[0].customSkills?.length, MAX_CUSTOM_BEAST_SKILLS);

  const removed = removeCustomBeastSkill(p, 'beast_custom_1', createdIds[0]);
  assert.equal(removed.ok, true);
  assert.equal(removed.player.beasts[0].customSkills?.length, MAX_CUSTOM_BEAST_SKILLS - 1);
  assert.ok(!(removed.player.beasts[0].skillIds ?? []).includes(createdIds[0]));
});

// 2. Custom beast skill deploys into combat, executes, and AI can pick it
test('Custom beast skill executes in combat, heals/damages properly, and survives v5 migration', () => {
  const ctx = makeCtx([makeBeast({ realmIndex: 2, level: 5 })]);
  const added = addCustomBeastSkill(ctx.player, 'beast_custom_1', {
    name: 'Viêm Long Phá',
    category: 'phap_thuat',
    element: 'Hỏa',
    powerTier: 'heavy',
    effectId: 'burn',
  });
  assert.equal(added.ok, true);
  const customSk = added.skill!;

  const combat = initEnemyCombat(added.player, 'son_tac_pham');
  const unit = combat.companions![0];
  assert.ok(unit.skillIds.includes(customSk.id));
  assert.ok(getBeastSkillById(customSk.id, unit.customSkills));

  const aiPick = pickAiCompanionAction(
    { ...combat, enemyHp: 1500, enemyMaxHp: 1500 },
    unit,
    added.player
  );
  assert.equal(aiPick.kind, 'skill');

  const readyCombat = {
    ...combat,
    activeTurnActor: unit.uid,
    isPlayerTurn: false,
    enemyHp: 1500,
    enemyMaxHp: 1500,
  };
  const castRes = executeCompanionAction(readyCombat, added.player, {
    kind: 'skill',
    beastUid: unit.uid,
    skillId: customSk.id,
    target: 'enemy',
  });
  assert.equal(castRes.ok, true);
  const dodged = castRes.combat.logs.some((l) => l.text.includes('trượt'));
  assert.ok(castRes.combat.enemyHp < 1500 || dodged, 'Custom beast skill must hit or log a dodge');
  if (!dodged) {
    assert.equal(castRes.combat.lastHit?.element, customSk.element);
  }
  assert.equal(castRes.combat.companions![0].mp, unit.mp - customSk.mpCost);

  // Verify schema v5 save round-trip preserves customSkills
  const save: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'test_6b',
    label: 'Test 6B',
    savedAt: '2026-12-22T00:00:00.000Z',
    player: added.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  assert.equal(validateSaveData(save), true);
  const migrated = migrateSaveData(JSON.parse(JSON.stringify(save)));
  assert.equal(migrated.player.beasts[0].customSkills?.length, 1);
  assert.equal(migrated.player.beasts[0].customSkills?.[0].name, 'Viêm Long Phá');
  assert.equal(sanitizeCustomBeastSkills([{ id: 'bad', name: 'X' }]).length, 0);
});

// 3. Unified Auto-Battle toggle & AI player combat turn
test('Unified autoBattle toggle controls both player and companion and executes legal turns', () => {
  const ctx = makeCtx([makeBeast({ realmIndex: 2, level: 4 })]);
  ctx.player.realmIndex = 2;
  ctx.player.stats.maxHp = 500;
  ctx.player.stats.hp = 500;
  ctx.player.stats.maxMp = 300;
  ctx.player.stats.mp = 300;
  ctx.player.stats.atk = 70;
  ctx.player.stats.spd = 50;

  let combat = initEnemyCombat(ctx.player, 'son_tac_pham');
  assert.equal(combat.autoBattle, undefined);

  combat = setAutoBattleModeAction(combat, true);
  assert.equal(combat.autoBattle, true);
  assert.equal(combat.companionControlMode, 'auto');

  const autoRes = autoPlayPlayerTurnAction(
    { ...combat, activeTurnActor: 'player', isPlayerTurn: true, enemyHp: 2000, enemyMaxHp: 2000 },
    ctx.player,
    ctx.world
  );
  assert.equal(autoRes.ok, true);
  assert.ok(autoRes.combat.enemyHp < 2000 || autoRes.combat.activeTurnActor !== 'player');

  // Low HP triggers heal or defend
  const lowHpPlayer = { ...ctx.player, stats: { ...ctx.player.stats, hp: 50 } };
  const lowChoice = pickAiPlayerCombatAction(
    { ...combat, activeTurnActor: 'player', isPlayerTurn: true, comboCooldown: 2 },
    lowHpPlayer
  );
  assert.ok(
    lowChoice.kind === 'defend' || lowChoice.kind === 'item' || (lowChoice.kind === 'skill' && lowChoice.skill.type === 'heal'),
    `Expected survival choice at low HP, got ${lowChoice.kind}`
  );

  // Zero MP chooses a legal 0-MP skill or basic_attack
  const noMpPlayer = { ...ctx.player, stats: { ...ctx.player.stats, mp: 0 }, inventory: [] };
  const fallback = pickAiPlayerCombatAction(
    { ...combat, activeTurnActor: 'player', isPlayerTurn: true },
    noMpPlayer
  );
  assert.ok(
    fallback.kind === 'basic_attack' || (fallback.kind === 'skill' && fallback.skill.mpCost === 0),
    `Expected 0-MP action, got ${fallback.kind}`
  );
  // mp_seal blocks MP-costing skills (0-MP skills or basic_attack remain legal per getSkillLockReason)
  const sealedPlayer = { ...ctx.player, stats: { ...ctx.player.stats, mp: 100 }, inventory: [] };
  const sealedFallback = pickAiPlayerCombatAction(
    {
      ...combat,
      activeTurnActor: 'player',
      isPlayerTurn: true,
      playerStatuses: [{ id: 'mp_seal', name: 'Phong linh', turns: 2, value: 1, isBuff: false }],
    },
    sealedPlayer
  );
  assert.ok(
    sealedFallback.kind === 'basic_attack' || (sealedFallback.kind === 'skill' && sealedFallback.skill.mpCost === 0),
    `Expected basic_attack or 0-MP skill under mp_seal, got ${sealedFallback.kind}`
  );

  // When all technique skills are on cooldown and no items remain, strictly fall back to basic_attack
  const activeTech = TECHNIQUE_MAP[noMpPlayer.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const allOnCooldown = Object.fromEntries(activeTech.skills.map((s) => [s.id, 3]));
  const strictFallback = pickAiPlayerCombatAction(
    {
      ...combat,
      activeTurnActor: 'player',
      isPlayerTurn: true,
      comboCooldown: 3,
      playerCooldowns: allOnCooldown,
    },
    noMpPlayer
  );
  assert.equal(strictFallback.kind, 'basic_attack');

  // Toggle OFF returns both to manual
  const off = setAutoBattleModeAction(combat, false);
  assert.equal(off.autoBattle, false);
  assert.equal(off.companionControlMode, 'manual');
});

// 4. Realm-gated map travel prevents low-realm players from entering dangerous zones
test('Realm-gated travel blocks Luyện Khí from high-danger zones & continents across all methods', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 0;
  ctx.player.spiritStones = 10000;
  ctx.player.inventory = [{ itemId: 'don_phu', qty: 5 }];

  assert.equal(getLocationRequiredRealm('pham_nhan_thanh'), 0);
  assert.equal(getLocationRequiredRealm('thanh_van_tong'), 0);
  assert.equal(getLocationRequiredRealm('u_minh_lam'), 0);
  assert.ok(getLocationRequiredRealm('bi_canh') >= 1);
  assert.ok(getLocationRequiredRealm('di_tich') >= 2);
  assert.ok(getLocationRequiredRealm('cam_dia') >= 4);
  assert.ok(getLocationRequiredRealm('loc_th_van_tinh_cang') >= 4);
  assert.ok(getLocationRequiredRealm('loc_bh_tuyet_ngan_thanh') >= 2);
  assert.ok(getLocationRequiredRealm('loc_tk_kiem_tong') >= 3);

  for (const dangerousId of ['cam_dia', 'di_tich', 'loc_th_van_tinh_cang', 'loc_bh_tuyet_ngan_thanh', 'loc_tk_kiem_tong']) {
    assert.ok(getLocationUnlockReason(ctx.player, ctx.world, dangerousId));
    for (const method of ['walk', 'fly', 'teleport', 'expedition'] as const) {
      assert.equal(canTravelToLocation(ctx.player, ctx.world, dangerousId, method).ok, false);
      const res = travelToLocation(ctx, dangerousId, method);
      assert.equal(res.ctx.world.locationId, ctx.world.locationId);
    }
  }
});

// 5. BFS reachability per realm 0..8
test('Every realm 0..8 has 100% BFS reachability to all unlocked locations', () => {
  for (let realm = 0; realm <= 8; realm++) {
    const eligible = LOCATIONS.filter((l) => getLocationRequiredRealm(l) <= realm);
    const visited = new Set<string>(['pham_nhan_thanh']);
    const queue = ['pham_nhan_thanh'];
    while (queue.length > 0) {
      const cur = LOCATION_MAP[queue.shift()!];
      for (const nextId of cur.connectedLocationIds ?? []) {
        const nextLoc = LOCATION_MAP[nextId];
        if (!nextLoc || visited.has(nextId) || getLocationRequiredRealm(nextLoc) > realm) continue;
        visited.add(nextId);
        queue.push(nextId);
      }
    }
    const unreachable = eligible.filter((l) => !visited.has(l.id)).map((l) => l.id);
    assert.equal(
      unreachable.length,
      0,
      `Realm ${realm} has unreachable locations: ${unreachable.join(', ')}`
    );
  }
});

console.log(`\nPhase 6B features test summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
