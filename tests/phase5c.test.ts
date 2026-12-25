import assert from 'node:assert/strict';
import {
  BASIC_ATTACK_SKILL,
  CLEANSE_SKILL,
  COUNTER_SKILL,
  DEFEND_SKILL,
  ELEMENT_COUNTER_MULT,
  ELEMENT_GENERATE_MULT,
  ELEMENT_RESIST_MULT,
  STATUS_META_MAP,
  TRIBULATION_WAVE_CONFIGS,
} from '../src/data/combatData';
import { ENEMY_MAP, TECHNIQUE_MAP } from '../src/data/gameData';
import {
  advanceTribulationWave,
  applyStatusEffect,
  cleanseStatusEffects,
  computeCombatDerivedStats,
  computeElementInteraction,
  evaluateEnemyAiSkill,
  getSkillLockReason,
  processTurnStartStatuses,
  resolveDefenseAndDamage,
  updateBossPhase,
} from '../src/engine/combatCore';
import {
  autoPlayCompanionTurnAction,
  createInitialGame,
  equipItemToSlotAction,
  executeComboAction,
  executeEnemyTurn,
  executePlayerCombatAction,
  getCombatDerivedStatsAction,
  getEffectiveStats,
  getExtendedStats,
  initEnemyCombat,
  initTribulationCombat,
  selectEnemyTargetAction,
  settleFinishedCombat,
  summonCompanionAction,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData, validateSaveData } from '../src/engine/storage';
import { p4AddItem } from '../src/engine/deepCrafting';
import type { GameSaveData, OwnedBeast, SkillDef, StatusEffect } from '../src/types/game';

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
    uid: overrides.uid ?? 'beast_5c_1',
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
    name: 'Lâm Tiêu',
    gender: 'Nam',
    age: 20,
    originId: 'tan_tu',
    spiritRootId: 'hoa_linh_can',
    talentId: 'ngo_dao',
    physiqueId: 'pham_the',
    personalityId: 'can_trong',
  });
  ctx.player.realmIndex = 2;
  ctx.player.stats.maxHp = 600;
  ctx.player.stats.hp = 600;
  ctx.player.stats.maxMp = 400;
  ctx.player.stats.mp = 400;
  ctx.player.stats.atk = 80;
  ctx.player.stats.def = 35;
  ctx.player.stats.spd = 32;
  ctx.player.stats.spiritSense = 40;
  ctx.player.beasts = beasts;
  return ctx;
}

const firstEnemyId = Object.keys(ENEMY_MAP)[0];

// 1. Multi-source combat derived stats (base / flatBonus / pctBonus)
test('1. Multi-source combat derived stats separate base, flatBonus, and pctBonus', () => {
  const ctx = makeCtx();
  const baseDerived = getCombatDerivedStatsAction(ctx.player, ctx.world, []);
  assert.ok(baseDerived.base.physAtk > 0);
  assert.ok(baseDerived.base.magAtk > 0);
  assert.ok(baseDerived.base.physDef > 0);
  assert.ok(baseDerived.base.magDef > 0);

  const buffed = getCombatDerivedStatsAction(ctx.player, ctx.world, [
    { id: 'atk_up', name: 'Tăng công kích', turns: 2, value: 0.25, isBuff: true },
    { id: 'def_up', name: 'Tăng phòng ngự', turns: 2, value: 0.2, isBuff: true },
  ]);
  assert.equal(buffed.pctBonus.atkPct, 25);
  assert.equal(buffed.pctBonus.defPct, 20);
  assert.ok(buffed.physAtk > baseDerived.physAtk);
  assert.ok(buffed.magAtk > baseDerived.magAtk);
  assert.ok(buffed.physDef > baseDerived.physDef);
  assert.ok(buffed.magDef > baseDerived.magDef);
});

// 2. Zero double-counting of equipment bonuses
test('2. Equipment bonuses are counted once without double-counting', () => {
  const ctx = makeCtx();
  const beforeEff = getEffectiveStats(ctx.player, ctx.world);
  const beforeDerived = getCombatDerivedStatsAction(ctx.player, ctx.world, []);

  // Equip a standard Phase 5A weapon if present
  const withItemCtx: SimContext = { ...ctx, player: p4AddItem(ctx.player, 'p5_vu_khi_thiet_kiem', 1) };
  const equipped = equipItemToSlotAction(withItemCtx, 'p5_vu_khi_thiet_kiem', 'weapon');
  const afterPlayer = equipped.ok ? equipped.ctx.player : withItemCtx.player;
  const afterEff = getEffectiveStats(afterPlayer, ctx.world);
  const afterDerived = getCombatDerivedStatsAction(afterPlayer, ctx.world, []);

  const effDeltaAtk = afterEff.atk - beforeEff.atk;
  const derivedDeltaPhysAtk = afterDerived.physAtk - beforeDerived.physAtk;
  assert.equal(derivedDeltaPhysAtk, effDeltaAtk);
  assert.equal(afterDerived.flatBonus.physAtk, afterEff.atk - afterPlayer.stats.atk);
});

// 3. Caps on crit, eva, acc, pen, statusRes, elementRes, critDmg
test('3. Derived combat stat caps hold under extreme bonuses', () => {
  const ctx = makeCtx();
  const statuses: StatusEffect[] = [
    { id: 'crit_up', name: 'Tăng chí mạng', turns: 2, value: 200, isBuff: true },
    { id: 'res_up', name: 'Tăng kháng tính', turns: 2, value: 200, isBuff: true },
    { id: 'spd_up', name: 'Tăng tốc độ', turns: 2, value: 5, isBuff: true },
  ];
  const ext = getExtendedStats(ctx.player, ctx.world);
  const eff = getEffectiveStats(ctx.player, ctx.world);
  const extremeExt = {
    ...ext,
    accPct: 500,
    evaPct: 500,
    critPct: 500,
    critDmgPct: 900,
    armorPenPct: 500,
    magPenPct: 500,
    statusResPct: 500,
    elementResPct: 500,
  };
  const d = computeCombatDerivedStats(ctx.player, eff, extremeExt, statuses, ctx.world);
  assert.ok(d.accPct <= 130);
  assert.ok(d.evaPct <= 65);
  assert.ok(d.critPct <= 85);
  assert.ok(d.critDmgPct <= 300);
  assert.ok(d.armorPenPct <= 75);
  assert.ok(d.magPenPct <= 75);
  assert.ok(d.statusResPct <= 80);
  assert.ok(d.elementResPct <= 65);
});

// 4. Physical damage formula (physAtk vs physDef)
test('4. Physical attack uses physDef, not magDef', () => {
  const lowPhys = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: true,
    atkElements: [],
    defElements: [],
    defPhysDef: 10,
    defMagDef: 200,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  const highPhys = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: true,
    atkElements: [],
    defElements: [],
    defPhysDef: 200,
    defMagDef: 10,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  assert.ok(lowPhys.finalDamage > highPhys.finalDamage);
});

// 5. Magical damage formula (magAtk vs magDef)
test('5. Magical attack uses magDef, not physDef', () => {
  const lowMag = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: false,
    atkElements: ['Hỏa'],
    defElements: ['Vô'],
    defPhysDef: 200,
    defMagDef: 10,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  const highMag = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: false,
    atkElements: ['Hỏa'],
    defElements: ['Vô'],
    defPhysDef: 10,
    defMagDef: 200,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  assert.ok(lowMag.finalDamage > highMag.finalDamage);
});

// 6. Elemental counter/resist/generate (10 elements + NO countering for 'Vô')
test('6. 10-element matrix counters/resists/generates properly and Vô stays neutral', () => {
  assert.equal(computeElementInteraction(['Hỏa'], ['Kim']).mult, ELEMENT_COUNTER_MULT);
  assert.equal(computeElementInteraction(['Hỏa'], ['Kim']).relation, 'khac');
  assert.equal(computeElementInteraction(['Kim'], ['Hỏa']).mult, ELEMENT_RESIST_MULT);
  assert.equal(computeElementInteraction(['Kim'], ['Hỏa']).relation, 'bi_khac');
  assert.equal(computeElementInteraction(['Mộc'], ['Hỏa']).mult, ELEMENT_GENERATE_MULT);
  assert.equal(computeElementInteraction(['Mộc'], ['Hỏa']).relation, 'sinh');
  assert.equal(computeElementInteraction(['Quang'], ['Ám']).relation, 'khac');
  assert.equal(computeElementInteraction(['Ám'], ['Quang']).relation, 'khac');
  assert.equal(computeElementInteraction(['Lôi'], ['Ám']).relation, 'khac');
  assert.equal(computeElementInteraction(['Băng'], ['Phong']).relation, 'khac');
  assert.equal(computeElementInteraction(['Vô'], ['Hỏa']).mult, 1);
  assert.equal(computeElementInteraction([], ['Kim']).relation, 'trung_lap');
});

// 7. Elemental resistance & conditional immunity (mien_nhiem)
test('7. Elemental resistance reduces damage and immunity negates matching elements', () => {
  const resisted = computeElementInteraction(['Hỏa'], ['Vô'], { Hỏa: 40 }, 0, [], 0);
  assert.ok(resisted.mult < 1);
  assert.equal(resisted.resAppliedPct, 40);

  const immune = computeElementInteraction(['Hỏa'], ['Hỏa'], {}, 0, ['Hỏa'], 0);
  assert.equal(immune.relation, 'mien_nhiem');
  assert.equal(immune.mult, 0);

  const dualVsSingleImmune = computeElementInteraction(['Hỏa', 'Phong'], ['Vô'], {}, 0, ['Hỏa'], 0);
  assert.notEqual(dualVsSingleImmune.relation, 'mien_nhiem');
  assert.ok(dualVsSingleImmune.mult > 0);
});

// 8. Resistance penetration (ignoreResPct)
test('8. Resistance penetration reduces effective elemental resistance', () => {
  const noPen = computeElementInteraction(['Lôi'], ['Vô'], { Lôi: 50 }, 0, [], 0);
  const withPen = computeElementInteraction(['Lôi'], ['Vô'], { Lôi: 50 }, 30, [], 0);
  assert.ok(withPen.resAppliedPct < noPen.resAppliedPct);
  assert.ok(withPen.mult > noPen.mult);
});

// 9. Burn DOT & Fire-on-Freeze melt bonus
test('9. Burn deals DOT each turn and Fire melts Freeze for bonus damage', () => {
  const tick = processTurnStartStatuses(
    [{ id: 'burn', name: 'Thiêu đốt', turns: 2, value: 0.06, isBuff: false, stacks: 1 }],
    200,
    100,
    'Địch',
    1,
    []
  );
  assert.equal(tick.hpDelta, -12);

  const frozenHit = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: false,
    atkElements: ['Hỏa'],
    defElements: ['Vô'],
    defPhysDef: 10,
    defMagDef: 10,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [{ id: 'freeze', name: 'Đóng băng', turns: 1, value: 1, isBuff: false }],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  const normalHit = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: false,
    atkElements: ['Hỏa'],
    defElements: ['Vô'],
    defPhysDef: 10,
    defMagDef: 10,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  assert.ok(frozenHit.finalDamage > normalHit.finalDamage);
});

// 10. Poison DOT & stacking
test('10. Poison stacks up to maxStacks and scales DOT damage', () => {
  let list: StatusEffect[] = [];
  for (let i = 0; i < 5; i += 1) {
    list = applyStatusEffect(
      list,
      { id: 'poison', name: 'Trúng độc', turns: 3, value: 0.05, isBuff: false },
      { skipResist: true }
    ).next;
  }
  const p = list.find((s) => s.id === 'poison');
  assert.ok(p);
  assert.equal(p.stacks, STATUS_META_MAP.poison.maxStacks);
  const tick = processTurnStartStatuses(list, 200, 100, 'Địch', 1, []);
  assert.equal(tick.hpDelta, -30); // 200 * 0.05 * 3
});

// 11. Stun skips turn
test('11. Stun sets stunned=true and skips enemy action', () => {
  const ctx = makeCtx();
  const c = initEnemyCombat(ctx.player, firstEnemyId);
  const stunnedCombat = {
    ...c,
    isPlayerTurn: false,
    activeTurnActor: 'enemy',
    enemyStatuses: [{ id: 'stun' as const, name: 'Choáng', turns: 1, value: 1, isBuff: false }],
  };
  const hpBefore = ctx.player.stats.hp;
  const res = executeEnemyTurn(stunnedCombat, ctx.player);
  assert.equal(res.player.stats.hp, hpBefore);
  assert.equal(res.combat.isPlayerTurn, true);
});

// 12. Freeze skips turn
test('12. Freeze sets frozen=true and skips action', () => {
  const tick = processTurnStartStatuses(
    [{ id: 'freeze', name: 'Đóng băng', turns: 2, value: 1, isBuff: false }],
    300,
    200,
    'Tu sĩ',
    1,
    []
  );
  assert.equal(tick.frozen, true);
  assert.equal(tick.next[0].turns, 1);
});

// 13. Status stacking rules (stack, refresh bounded by maxTurns, replace_stronger)
test('13. Status stack, refresh (bounded by maxTurns), and replace_stronger rules work', () => {
  // stack (armor_break max 2)
  let s1: StatusEffect[] = [];
  s1 = applyStatusEffect(s1, { id: 'armor_break', name: 'Phá giáp', turns: 2, value: 0.16, isBuff: false }, { skipResist: true }).next;
  s1 = applyStatusEffect(s1, { id: 'armor_break', name: 'Phá giáp', turns: 2, value: 0.16, isBuff: false }, { skipResist: true }).next;
  s1 = applyStatusEffect(s1, { id: 'armor_break', name: 'Phá giáp', turns: 99, value: 0.16, isBuff: false }, { skipResist: true }).next;
  assert.equal(s1[0].stacks, 2);
  assert.equal(s1[0].turns, STATUS_META_MAP.armor_break.maxTurns);

  // replace_stronger (shield)
  let s2: StatusEffect[] = [];
  s2 = applyStatusEffect(s2, { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: 0.35, isBuff: true }, { skipResist: true }).next;
  s2 = applyStatusEffect(s2, { id: 'shield', name: 'Hộ thuẫn', turns: 3, value: 0.2, isBuff: true }, { skipResist: true }).next;
  assert.equal(s2[0].value, 0.35);
  s2 = applyStatusEffect(s2, { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: 0.5, isBuff: true }, { skipResist: true }).next;
  assert.equal(s2[0].value, 0.5);
});

// 14. Status expiration clears effect cleanly
test('14. Expired statuses are removed cleanly after final turn tick', () => {
  const tick = processTurnStartStatuses(
    [
      { id: 'weak', name: 'Suy yếu', turns: 1, value: 0.2, isBuff: false },
      { id: 'atk_up', name: 'Tăng công', turns: 2, value: 0.2, isBuff: true },
    ],
    200,
    100,
    'Tu sĩ',
    1,
    []
  );
  assert.equal(tick.next.length, 1);
  assert.equal(tick.next[0].id, 'atk_up');
  assert.equal(tick.next[0].turns, 1);
});

// 15. Cleanse removes debuffs & grants cc_immune blocking CC
test('15. Cleanse removes debuffs and cc_immune blocks subsequent CC', () => {
  const cleansed = cleanseStatusEffects(
    [
      { id: 'poison', name: 'Trúng độc', turns: 2, value: 0.05, isBuff: false },
      { id: 'weak', name: 'Suy yếu', turns: 2, value: 0.2, isBuff: false },
      { id: 'atk_up', name: 'Tăng công', turns: 2, value: 0.2, isBuff: true },
    ],
    2,
    true
  );
  assert.equal(cleansed.removed.length, 2);
  assert.equal(cleansed.next.length, 1);
  assert.equal(cleansed.next[0].id, 'atk_up');

  const withImm = applyStatusEffect(
    cleansed.next,
    { id: 'cc_immune', name: 'Miễn khống chế', turns: 1, value: 1, isBuff: true },
    { skipResist: true }
  ).next;
  const blocked = applyStatusEffect(
    withImm,
    { id: 'stun', name: 'Choáng', turns: 2, value: 1, isBuff: false },
    { skipResist: true }
  );
  assert.equal(blocked.applied, false);
  assert.equal(blocked.next.some((s) => s.id === 'stun'), false);
});

// 16. Skill blocked when insufficient MP (zero turn/cooldown consumed)
test('16. Skill blocked on insufficient MP without advancing turn or cooldown', () => {
  const ctx = makeCtx();
  ctx.player.stats.mp = 0;
  const combat = initEnemyCombat(ctx.player, firstEnemyId);
  const costlySkill: SkillDef = {
    id: 'expensive_test',
    name: 'Tuyệt Kỹ Tốn MP',
    type: 'spell',
    mpCost: 50,
    powerMult: 2,
    cooldown: 3,
    description: '',
  };
  const lock = getSkillLockReason(ctx.player, combat, costlySkill, 50);
  assert.ok(lock && lock.includes('Thiếu MP'));
  const res = executePlayerCombatAction(combat, ctx.player, { kind: 'skill', skill: costlySkill });
  assert.equal(res.combat, combat);
  assert.equal(res.player.stats.mp, 0);
});

// 17. Skill blocked while on cooldown & decrements cleanly once per turn
test('17. Cooldown blocks reuse and decrements once per player action', () => {
  const ctx = makeCtx();
  const combat = initEnemyCombat(ctx.player, firstEnemyId);
  const afterCounter = executePlayerCombatAction(combat, ctx.player, { kind: 'counter' });
  assert.ok((afterCounter.combat.playerCooldowns?.[COUNTER_SKILL.id] ?? 0) > 0);

  const cdLeft = afterCounter.combat.playerCooldowns![COUNTER_SKILL.id];
  const onPlayerTurnAgain = { ...afterCounter.combat, isPlayerTurn: true, activeTurnActor: 'player' };
  assert.ok(getSkillLockReason(afterCounter.player, onPlayerTurnAgain, COUNTER_SKILL, COUNTER_SKILL.mpCost)?.includes('Hồi'));

  const blocked = executePlayerCombatAction(onPlayerTurnAgain, afterCounter.player, { kind: 'counter' });
  assert.equal(blocked.combat, onPlayerTurnAgain);

  const afterBasic = executePlayerCombatAction(onPlayerTurnAgain, afterCounter.player, { kind: 'basic_attack' });
  assert.equal(afterBasic.combat.playerCooldowns?.[COUNTER_SKILL.id] ?? 0, cdLeft - 1);
});

// 18. Skill blocked when no valid alive target (enemyHp === 0)
test('18. Offensive skill is locked when no alive enemy remains', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, firstEnemyId);
  const deadEnemy = {
    ...base,
    enemyHp: 0,
    enemyUnits: (base.enemyUnits ?? []).map((u) => ({ ...u, hp: 0, defeated: true })),
  };
  const lock = getSkillLockReason(ctx.player, deadEnemy, BASIC_ATTACK_SKILL, 0);
  assert.equal(lock, 'Không có mục tiêu');
});

// 19. Dead enemy/add unit cannot act or be selected
test('19. Dead enemy add cannot be selected or take a turn', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, firstEnemyId);
  const withDeadAdd = {
    ...base,
    enemyUnits: [
      ...(base.enemyUnits ?? []),
      {
        uid: 'add_dead',
        name: 'Ảnh Ma Đã Chết',
        element: 'Ám' as const,
        elements: ['Ám' as const],
        realmIndex: 1,
        stage: 0,
        hp: 0,
        maxHp: 100,
        mp: 50,
        maxMp: 50,
        physAtk: 20,
        magAtk: 20,
        physDef: 10,
        magDef: 10,
        spd: 15,
        accPct: 90,
        evaPct: 5,
        critPct: 5,
        critResPct: 0,
        statusResPct: 0,
        resMap: {},
        immunities: [],
        aiStyle: 'aggressive' as const,
        skills: [],
        cooldowns: {},
        statuses: [],
        defeated: true,
        isSummonedAdd: true,
      },
    ],
  };
  const selected = selectEnemyTargetAction(withDeadAdd, 'add_dead');
  assert.notEqual(selected.selectedEnemyTargetId, 'add_dead');

  const hpBefore = ctx.player.stats.hp;
  const deadActorCombat = { ...withDeadAdd, isPlayerTurn: false, activeTurnActor: 'add_dead' };
  const turnRes = executeEnemyTurn(deadActorCombat, ctx.player);
  assert.equal(turnRes.player.stats.hp, hpBefore);
});

// 20. turnOrder never contains duplicate entries
test('20. Boss summon adds and companion summon never duplicate turnOrder entries', () => {
  const ctx = makeCtx([makeBeast()]);
  let c = initEnemyCombat(ctx.player, firstEnemyId);
  c = {
    ...c,
    isBossFight: true,
    bossPhase: 1,
    bossMaxSummons: 2,
    bossSummonedCount: 0,
    enemyHp: Math.floor(c.enemyMaxHp * 0.4),
    enemyUnits: (c.enemyUnits ?? []).map((u, idx) =>
      idx === 0 ? { ...u, hp: Math.floor(u.maxHp * 0.4), isBoss: true } : u
    ),
  };
  const phased = updateBossPhase(c);
  const summoned = summonCompanionAction(phased, ctx.player, 'beast_5c_1', ctx.world);
  const order = summoned.combat.turnOrder ?? [];
  assert.equal(order.length, new Set(order).size);
});

// 21. AI selects legal skills across styles
test('21. AI selects appropriate legal skills across aggressive, defensive, survival, control, mage, tactical', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, firstEnemyId);
  const skills: SkillDef[] = [
    { id: 'atk', name: 'Trảm', type: 'attack', mpCost: 0, powerMult: 1.2, description: '' },
    { id: 'mag', name: 'Hỏa Cầu', type: 'spell', mpCost: 15, powerMult: 1.4, element: 'Hỏa', description: '' },
    { id: 'def', name: 'Hộ Thuẫn', type: 'defense', mpCost: 10, powerMult: 0, description: '' },
    { id: 'heal', name: 'Hồi Xuân', type: 'heal', mpCost: 15, powerMult: 0.3, description: '' },
    { id: 'ctrl', name: 'Huyền Băng', type: 'control', mpCost: 15, powerMult: 0.8, element: 'Băng', description: '' },
  ];
  const survivalChoice = evaluateEnemyAiSkill(base, ctx.player, {
    aiStyle: 'survival',
    skills,
    hp: 20,
    maxHp: 200,
    mp: 100,
    statuses: [],
  });
  assert.equal(survivalChoice.id, 'heal');

  for (const style of ['aggressive', 'defensive', 'control', 'mage', 'tactical'] as const) {
    const pick = evaluateEnemyAiSkill(base, ctx.player, {
      aiStyle: style,
      skills,
      hp: 150,
      maxHp: 200,
      mp: 100,
      statuses: [],
    });
    assert.ok(skills.some((s) => s.id === pick.id));
  }
});

// 22. AI never cheats MP, mp_seal, or cooldowns
test('22. AI falls back to 0-MP basic attack when sealed, on cooldown, or out of MP', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, firstEnemyId);
  const onlyCostly: SkillDef[] = [
    { id: 'ult', name: 'Đại Chiêu', type: 'spell', mpCost: 40, powerMult: 2.5, cooldown: 3, description: '' },
  ];
  const noMp = evaluateEnemyAiSkill(base, ctx.player, {
    aiStyle: 'aggressive',
    skills: onlyCostly,
    hp: 100,
    maxHp: 100,
    mp: 0,
    statuses: [],
  });
  assert.equal(noMp.mpCost, 0);

  const sealed = evaluateEnemyAiSkill(base, ctx.player, {
    aiStyle: 'aggressive',
    skills: onlyCostly,
    hp: 100,
    maxHp: 100,
    mp: 200,
    statuses: [{ id: 'mp_seal', name: 'Phong ấn', turns: 2, value: 1, isBuff: false }],
  });
  assert.equal(sealed.mpCost, 0);

  const onCd = evaluateEnemyAiSkill(base, ctx.player, {
    aiStyle: 'aggressive',
    skills: onlyCostly,
    hp: 100,
    maxHp: 100,
    mp: 200,
    cooldowns: { ult: 2 },
    statuses: [],
  });
  assert.equal(onCd.mpCost, 0);
});

// 23. Boss transitions cleanly through Phase 2 (with add summon) and Phase 3 idempotently
test('23. Boss phases 2 & 3 trigger once each with add summon and stay idempotent', () => {
  const ctx = makeCtx();
  let c = initEnemyCombat(ctx.player, firstEnemyId);
  c = {
    ...c,
    isBossFight: true,
    bossPhase: 1,
    bossMaxSummons: 2,
    bossSummonedCount: 0,
    enemyHp: Math.floor(c.enemyMaxHp * 0.5),
    enemyUnits: (c.enemyUnits ?? []).map((u, idx) =>
      idx === 0 ? { ...u, hp: Math.floor(u.maxHp * 0.5), isBoss: true } : u
    ),
  };
  const p2 = updateBossPhase(c);
  assert.equal(p2.bossPhase, 2);
  assert.equal((p2.enemyUnits ?? []).filter((u) => u.isSummonedAdd).length, 1);

  // Calling again at same HP must be idempotent
  const p2Again = updateBossPhase(p2);
  assert.equal(p2Again.bossPhase, 2);
  assert.equal((p2Again.enemyUnits ?? []).filter((u) => u.isSummonedAdd).length, 1);

  const p3In = {
    ...p2Again,
    enemyHp: Math.floor(p2Again.enemyMaxHp * 0.2),
    enemyUnits: (p2Again.enemyUnits ?? []).map((u, idx) =>
      idx === 0 ? { ...u, hp: Math.floor(u.maxHp * 0.2) } : u
    ),
  };
  const p3 = updateBossPhase(p3In);
  assert.equal(p3.bossPhase, 3);
  const p3Again = updateBossPhase(p3);
  assert.equal(p3Again.bossPhase, 3);
});

// 24. Companion combat (5B) still works cleanly with upgraded Engine
test('24. Summoned companion executes AI turn cleanly alongside 5C engine', () => {
  const ctx = makeCtx([makeBeast()]);
  const combat = initEnemyCombat(ctx.player, firstEnemyId);
  const summoned = summonCompanionAction(combat, ctx.player, 'beast_5c_1', ctx.world);
  assert.equal(summoned.ok, true);
  const compTurn = {
    ...summoned.combat,
    isPlayerTurn: false,
    activeTurnActor: 'beast_5c_1',
  };
  const res = autoPlayCompanionTurnAction(compTurn, summoned.player, ctx.world);
  assert.equal(res.ok, true);
  assert.ok(res.combat.enemyHp <= compTurn.enemyHp);
});

// 25. Combo attack (Hợp kích) does not grant free extra turns
test('25. Combo attack ends player turn and sets cooldown without free extra turns', () => {
  const ctx = makeCtx([makeBeast()]);
  const combat = initEnemyCombat(ctx.player, firstEnemyId);
  const summoned = summonCompanionAction(combat, ctx.player, 'beast_5c_1', ctx.world);
  assert.equal(summoned.ok, true);
  const readyCombat = { ...summoned.combat, isPlayerTurn: true, activeTurnActor: 'player' };
  const combo = executeComboAction(readyCombat, summoned.player, 'beast_5c_1', ctx.world);
  assert.equal(combo.ok, true);
  assert.equal(combo.combat.isPlayerTurn, false);
  assert.ok((combo.combat.comboCooldown ?? 0) > 0);
});

// 26. Tribulation waves transition with distinct elements & effects until final wave
test('26. Tribulation waves advance across configured distinct elements', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 3;
  let trib = initTribulationCombat(ctx.player);
  const seenElements = new Set<string>([trib.enemyElement]);
  let wavesSeen = 1;
  while (wavesSeen < (trib.tribulationTotalWaves ?? 1) && wavesSeen < TRIBULATION_WAVE_CONFIGS.length) {
    trib = { ...trib, enemyHp: 0 };
    trib = advanceTribulationWave(trib);
    wavesSeen += 1;
    seenElements.add(trib.enemyElement);
  }
  assert.ok(wavesSeen >= 2);
  assert.ok(seenElements.size >= 2);
});

// 27. settleFinishedCombat clears transient combat statuses/stances cleanly
test('27. settleFinishedCombat clears transient statuses and stances', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, firstEnemyId);
  const finished = {
    ...base,
    finished: true,
    result: 'win' as const,
    enemyHp: 0,
    playerDefending: true,
    playerCounterStance: true,
    enemyCounterStance: true,
    playerStatuses: [{ id: 'burn' as const, name: 'Thiêu đốt', turns: 2, value: 0.06, isBuff: false }],
    enemyStatuses: [{ id: 'poison' as const, name: 'Trúng độc', turns: 2, value: 0.05, isBuff: false }],
  };
  const settled = settleFinishedCombat(ctx, finished);
  assert.equal(settled.combat.playerStatuses.length, 0);
  assert.equal(settled.combat.enemyStatuses.length, 0);
  assert.equal(settled.combat.playerDefending, false);
  assert.equal(settled.combat.playerCounterStance, false);
  assert.equal(settled.combat.enemyCounterStance, false);
});

// 28. No actions allowed after combat.finished === true
test('28. Actions are strictly rejected after combat finishes', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, firstEnemyId);
  const done = { ...base, finished: true, result: 'win' as const };
  const pRes = executePlayerCombatAction(done, ctx.player, { kind: 'basic_attack' });
  const eRes = executeEnemyTurn(done, ctx.player);
  assert.equal(pRes.combat, done);
  assert.equal(eRes.combat, done);
});

// 29. Anti-exploit: heal_ban blocks regen/lifesteal & heavy_wound halves healing
test('29. heal_ban blocks regen/lifesteal and heavy_wound halves healing', () => {
  const banned = processTurnStartStatuses(
    [
      { id: 'heal_ban', name: 'Cấm hồi phục', turns: 2, value: 1, isBuff: false },
      { id: 'regen', name: 'Hồi phục', turns: 2, value: 0.1, isBuff: true },
    ],
    500,
    200,
    'Tu sĩ',
    1,
    []
  );
  assert.equal(banned.hpDelta, 0);

  const wounded = processTurnStartStatuses(
    [
      { id: 'heavy_wound', name: 'Trọng thương', turns: 2, value: 0.45, isBuff: false },
      { id: 'regen', name: 'Hồi phục', turns: 2, value: 0.1, isBuff: true },
    ],
    500,
    200,
    'Tu sĩ',
    1,
    []
  );
  assert.equal(wounded.hpDelta, 25); // 50% of 50

  const lsBlocked = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1,
    realmSuppression: 1,
    isPhysical: true,
    atkElements: [],
    defElements: [],
    defPhysDef: 10,
    defMagDef: 10,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    lifestealPct: 30,
    attackerStatuses: [{ id: 'heal_ban', name: 'Cấm hồi phục', turns: 2, value: 1, isBuff: false }],
    defenderStatuses: [],
    rolls: { hit: 0, crit: 99, variance: 1 },
  });
  assert.equal(lsBlocked.lifestealHeal, 0);
});

// 30. Old v4/v5 saves migrate and remain valid with CURRENT_SCHEMA_VERSION = 5
test('30. Legacy v4 save migrates cleanly to schema v5 and validates', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const ctx = makeCtx();
  const v4Save: GameSaveData = {
    version: 4,
    schemaVersion: 4,
    saveId: 'legacy_v4',
    label: 'Save V4',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    endingType: null,
    gameOverReason: null,
  };
  const migrated = migrateSaveData(v4Save);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(validateSaveData(migrated), true);
  // Ensure player technique skill list stays intact
  assert.ok((TECHNIQUE_MAP[migrated.player.activeTechniqueId]?.skills.length ?? 0) > 0);
  // Ensure universal skills stay valid definitions
  assert.equal(DEFEND_SKILL.mpCost, 0);
  assert.equal(CLEANSE_SKILL.cleanseDebuffs, 2);
});

console.log(`\nPhase 5C Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
