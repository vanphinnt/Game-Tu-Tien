import assert from 'node:assert/strict';
import { ITEM_MAP, QUESTS, TECHNIQUE_MAP } from '../src/data/gameData';
import {
  advanceTime,
  applyBreakthroughSuccess,
  attemptBreakthrough,
  cancelTimedActivityAction,
  computePlayerCombatPower,
  createInitialGame,
  getBreakthroughChance,
  getCultivationRatePerDay,
  getEffectiveStats,
  getExpRequired,
  startTimedActivityAction,
  toggleAutoEquipStrongestAction,
  tryAutoEquipItem,
  type CreateCharacterInput,
  type SimContext,
} from '../src/engine/simulation';
import {
  collectActiveSpecialEffects,
  compareEquipmentCandidates,
  evaluateEquipmentPower,
  findAutoEquipRecommendation,
  isEligibleForAutoEquip,
} from '../src/engine/equipmentScoring';
import {
  checkCultivationPillPolicy,
  compareTechniques,
  getBreakthroughBreakdown,
  getEnlightenmentEffects,
  getTechniqueFullInfo,
  grantEnlightenment,
  rollDeterministicActivityDuration,
} from '../src/engine/cultivationRebalance';
import { resolveQuestAction } from '../src/engine/questActionResolver';
import {
  changeWorldTimeSpeed,
  ensureWorldTimeOnContext,
  startWorldTime,
  stepOneGameDay,
} from '../src/engine/worldTime';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

function makeSim(overrides?: Partial<CreateCharacterInput>): SimContext {
  return ensureWorldTimeOnContext(
    createInitialGame({
      name: 'Trần Vấn Đạo',
      gender: 'Nam',
      age: 18,
      originId: 'tan_tu',
      spiritRootId: 'kim_linh_can',
      talentId: 'ngo_tinh_cao',
      physiqueId: 'pham_the',
      personalityId: 'kien_dinh',
      ...overrides,
    })
  );
}

console.log('=== EXPANSION: GAMEPLAY EXPANSION & CULTIVATION REBALANCE ===');

// ---------------------------------------------------------------------------
// 1. Character Creation & Schema v5 Persistence Compatibility
// ---------------------------------------------------------------------------
test('1. Unified character creation preserves narrative origin & initializes optional v5 fields cleanly', () => {
  const sim = makeSim({ narrativeOriginId: 'phế_vật_tông_môn' as never });
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  assert.ok(sim.player.narrative);
  const rawSave = {
    version: 5,
    schemaVersion: 5,
    saveId: 'test_slot',
    label: 'Test',
    savedAt: new Date().toISOString(),
    player: {
      ...sim.player,
      autoEquipStrongest: undefined,
      enlightenment: undefined,
      breakthroughHistory: undefined,
      activeActivity: undefined,
    },
    world: sim.world,
    npcs: sim.npcs,
    quests: sim.quests,
    logs: sim.logs,
  };
  const migrated = migrateSaveData(rawSave);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(typeof migrated.player.autoEquipStrongest, 'boolean');
  assert.equal(typeof migrated.player.enlightenment, 'number');
  assert.ok(Array.isArray(migrated.player.breakthroughHistory));
  assert.equal(migrated.player.activeActivity, null);
});

// ---------------------------------------------------------------------------
// 2. Equipment Scoring, Comparison & Auto-Equip Safety
// ---------------------------------------------------------------------------
test('2. evaluateEquipmentPower & isEligibleForAutoEquip share unified scoring and block broken/incomplete/high-realm items', () => {
  const sim = makeSim();
  const lowWeapon = ITEM_MAP['eq_w_huyet_tram_dao'] ?? Object.values(ITEM_MAP).find((i) => i.equipSlot === 'weapon' && (i.minRealm ?? 0) === 0);
  const highWeapon = Object.values(ITEM_MAP).find((i) => i.equipSlot === 'weapon' && (i.minRealm ?? 0) >= 4);
  const fragItem = Object.values(ITEM_MAP).find((i) => i.completeness && i.completeness !== 'complete' && i.equipSlot);

  assert.ok(lowWeapon, 'Expected a weapon item');
  const s1 = evaluateEquipmentPower(lowWeapon!, null, sim.player);
  const s2 = evaluateEquipmentPower(lowWeapon!, null, sim.player);
  assert.equal(s1.totalScore, s2.totalScore, 'Score must be deterministic');

  const brokenCheck = isEligibleForAutoEquip(sim.player, lowWeapon!, {
    durability: 0,
    maxDurability: 100,
    enhanceLevel: 0,
    refineLevel: 0,
    appraised: true,
    hiddenAffixIds: [],
  });
  assert.equal(brokenCheck.eligible, false, 'Broken item must not be eligible');

  if (highWeapon) {
    const reqCheck = isEligibleForAutoEquip(sim.player, highWeapon, null);
    assert.equal(reqCheck.eligible, false, 'Unmet realm requirement must block auto-equip');
  }
  if (fragItem) {
    const fragCheck = isEligibleForAutoEquip(sim.player, fragItem, null);
    assert.equal(fragCheck.eligible, false, 'Incomplete fragment must block auto-equip');
  }
});

test('3. Auto-equip toggle, recommendation & tryAutoEquipItem respect forged heirloom protection', () => {
  let sim = makeSim();
  const starterWeapon = Object.values(ITEM_MAP).find(
    (i) => i.equipSlot === 'weapon' && (i.minRealm ?? 0) <= sim.player.realmIndex && (!i.completeness || i.completeness === 'complete')
  )!;
  assert.ok(starterWeapon);

  // Add item to bag
  sim = {
    ...sim,
    player: {
      ...sim.player,
      inventory: [...sim.player.inventory, { itemId: starterWeapon.id, qty: 1 }],
    },
  };

  // Enabled by default after gameplay overhaul
  assert.equal(sim.player.autoEquipStrongest, true);

  // Explicitly disabled -> no recommendation
  sim = toggleAutoEquipStrongestAction(sim, false).ctx;
  assert.equal(sim.player.autoEquipStrongest, false);
  assert.equal(findAutoEquipRecommendation(sim.player, starterWeapon.id), null);

  // Re-enable auto-equip
  const enabled = toggleAutoEquipStrongestAction(sim, true);
  sim = enabled.ctx;
  assert.equal(sim.player.autoEquipStrongest, true);

  const cmp = compareEquipmentCandidates(sim.player, starterWeapon.id);
  assert.ok(cmp);
  const autoRes = tryAutoEquipItem(sim, starterWeapon.id);
  if (cmp!.recommended) {
    assert.equal(autoRes.equippedSlot, cmp!.targetSlot);
    assert.equal(autoRes.ctx.player.equipped[cmp!.targetSlot], starterWeapon.id);
  }

  // Never auto-replace forged heirloom equipment
  const withForged: SimContext = {
    ...sim,
    player: {
      ...sim.player,
      equipped: { ...sim.player.equipped, weapon: undefined },
      equippedForged: { ...sim.player.equippedForged, weapon: 'forged_test_1' },
      forgedEquipments: [
        {
          uid: 'forged_test_1',
          name: 'Cổ Kiếm Rèn Đúc',
          slot: 'weapon',
          quality: 'huyen',
          minRealm: 0,
          durability: 100,
          maxDurability: 100,
          statBonus: { atk: 1 },
          createdDay: 1,
        } as never,
      ],
    },
  };
  assert.equal(findAutoEquipRecommendation(withForged.player, starterWeapon.id), null);
});

// ---------------------------------------------------------------------------
// 3. Special Effects (Non-stacking stackGroup, Broken Ignored) & Techniques
// ---------------------------------------------------------------------------
test('4. collectActiveSpecialEffects enforces non-stacking stackGroup, caps, and ignores durability 0', () => {
  const sim = makeSim();
  const specialItems = Object.values(ITEM_MAP).filter((i) => i.specialEffects && i.specialEffects.length > 0 && i.equipSlot);
  assert.ok(specialItems.length >= 2, 'Expected equipment items with specialEffects');

  const first = specialItems[0]!;
  const fx = collectActiveSpecialEffects({
    ...sim.player,
    equipped: { ...sim.player.equipped, [first.equipSlot!]: first.id },
    equipmentStates: {
      ...(sim.player.equipmentStates ?? {}),
      [first.equipSlot!]: {
        durability: 0,
        maxDurability: 100,
        enhanceLevel: 0,
        refineLevel: 0,
        appraised: true,
        hiddenAffixIds: [],
      },
    },
  });
  const baseFx = collectActiveSpecialEffects({ ...sim.player, equipped: {} });
  assert.equal(fx.dmgReductionPct, baseFx.dmgReductionPct, 'Broken equipment must not contribute dmgReductionPct');
  assert.equal(fx.reflectPct, baseFx.reflectPct, 'Broken equipment must not contribute reflectPct');
  assert.equal(fx.bossDmgPct, baseFx.bossDmgPct, 'Broken equipment must not contribute bossDmgPct');

  // Verify caps are bounded
  assert.ok(fx.dmgReductionPct <= 35);
  assert.ok(fx.reflectPct <= 28);
  assert.ok(fx.bossDmgPct <= 40);
  assert.ok(fx.lowHpDmgPct <= 40);

  // Verify technique comparison & info helpers
  const techA = TECHNIQUE_MAP['p5_tu_linh_tam_phap'] ?? Object.values(TECHNIQUE_MAP)[0]!;
  const techB = TECHNIQUE_MAP['p5_chien_than_quyet'] ?? Object.values(TECHNIQUE_MAP)[1]!;
  const infoA = getTechniqueFullInfo(techA, sim.player);
  assert.ok(infoA.worldSources.length > 0);
  assert.ok(infoA.elementSynergy.length > 0);
  const tCmp = compareTechniques(techB, techA, sim.player);
  assert.equal(tCmp.nextTech.id, techB.id);
  assert.equal(typeof tCmp.cultMultDelta, 'number');
});

// ---------------------------------------------------------------------------
// 4. Smart Quest Navigation (QuestActionResolver)
// ---------------------------------------------------------------------------
test('5. resolveQuestAction resolves Stage 7 & legacy quests cleanly without crashing', () => {
  const sim = makeSim();
  for (const qDef of QUESTS.slice(0, 20)) {
    const res = resolveQuestAction(
      { questId: qDef.id, progress: 0, status: 'active' },
      sim.player,
      sim.world,
      sim.npcs
    );
    assert.ok(res.label.length > 0, `Quest ${qDef.id} should return a non-empty label`);
    assert.ok(res.targetRoute.section.length > 0, `Quest ${qDef.id} should return a valid route section`);
  }

  const claimed = resolveQuestAction(
    { questId: QUESTS[0]!.id, progress: 0, status: 'claimed' },
    sim.player,
    sim.world,
    sim.npcs
  );
  assert.equal(claimed.feasible, false);

  const missed = resolveQuestAction(
    { questId: QUESTS[0]!.id, progress: 0, status: 'missed' },
    sim.player,
    sim.world,
    sim.npcs
  );
  assert.equal(missed.feasible, false);
});

// ---------------------------------------------------------------------------
// 5. Deterministic Timed Activities & "Sang ngày mới" HUD Button
// ---------------------------------------------------------------------------
test('6. Deterministic timed activity duration, completion (no double reward), and cancellation', () => {
  let sim = makeSim();
  const r1 = rollDeterministicActivityDuration(sim.player, sim.world, 'gather', { targetId: 'herb' });
  const r2 = rollDeterministicActivityDuration(sim.player, sim.world, 'gather', { targetId: 'herb' });
  assert.equal(r1.durationDays, r2.durationDays, 'Duration roll must be deterministic for identical inputs');
  assert.equal(r1.seed, r2.seed);

  const start = startTimedActivityAction(sim, 'explore', 'Thám hiểm ngoại vi', { spentStones: 0 });
  assert.equal(start.ok, true);
  assert.ok(start.activity);
  sim = start.ctx;

  // Cannot start second overlapping activity
  const overlap = startTimedActivityAction(sim, 'gather', 'Thu thập linh thảo');
  assert.equal(overlap.ok, false);

  // Advance exactly until completion
  const days = start.activity!.durationDays;
  const adv = advanceTime(sim, days, { suppressEvents: true });
  sim = adv.ctx;
  assert.equal(sim.player.activeActivity?.status, 'completed');
  assert.equal(sim.player.activeActivity?.rewardClaimed, true);

  // Advancing more days must NOT double-reward
  const stonesAfterComplete = sim.player.spiritStones;
  const enlAfterComplete = sim.player.enlightenment ?? 0;
  const adv2 = advanceTime(sim, 3, { suppressEvents: true });
  assert.equal(adv2.ctx.player.activeActivity?.rewardClaimed, true);
  assert.ok(adv2.ctx.player.enlightenment === enlAfterComplete);
  assert.ok(adv2.ctx.player.spiritStones >= stonesAfterComplete);

  // Cancellation flow
  let simCancel = makeSim();
  const s = startTimedActivityAction(simCancel, 'hunt', 'Săn yêu thú', { spentStones: 5 });
  assert.equal(s.ok, true);
  const c = cancelTimedActivityAction(s.ctx);
  assert.equal(c.ok, true);
  assert.equal(c.ctx.player.activeActivity?.status, 'cancelled');
  assert.equal(c.ctx.player.spiritStones, s.ctx.player.spiritStones, 'Cancel should not refund spent stones');
});

test('7. stepOneGameDay advances exactly 1 day, preserves running/speed/fraction, and respects blockers', () => {
  let sim = makeSim();
  const now = 1_700_000_000_000;
  sim = changeWorldTimeSpeed(sim, 4, now).ctx;
  sim = startWorldTime(sim, now).ctx;
  sim = {
    ...sim,
    world: {
      ...sim.world,
      worldTime: { ...sim.world.worldTime!, fractionalDayProgress: 0.42 },
    },
  };
  const beforeDay = sim.world.day;
  const stepped = stepOneGameDay(sim, now);
  assert.equal(stepped.ok, true);
  assert.equal(stepped.daysAdvanced, 1);
  assert.equal(stepped.ctx.world.day, beforeDay + 1);
  assert.equal(stepped.ctx.world.worldTime?.running, true);
  assert.equal(stepped.ctx.world.worldTime?.speedMultiplier, 4);
  assert.ok(Math.abs((stepped.ctx.world.worldTime?.fractionalDayProgress ?? 0) - 0.42) < 1e-6);

  // Blocked during heart demon
  const hdSim: SimContext = {
    ...stepped.ctx,
    player: {
      ...stepped.ctx.player,
      activeHeartDemon: { id: 'hd1', title: 'Tâm ma', description: '', severity: 1, choices: [] } as never,
    },
  };
  const blocked = stepOneGameDay(hdSim, now);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.daysAdvanced, 0);
});

// ---------------------------------------------------------------------------
// 6. Cultivation Rebalance, Breakthrough Breakdown, Pills & Combat Power
// ---------------------------------------------------------------------------
test('8. Cultivation rate, enlightenment, breakthrough breakdown, history & pill anti-exploit policy', () => {
  const sim = makeSim();
  const baseRate = getCultivationRatePerDay(sim.player, sim.world);
  const enlRes = grantEnlightenment(sim.player, 60, 'tham_ngo');
  const enlPlayer = enlRes.player;
  assert.ok(enlRes.gained >= 60);
  assert.ok((enlPlayer.enlightenment ?? 0) >= 60);
  const enlFx = getEnlightenmentEffects(enlPlayer);
  assert.ok(enlFx.cultivationBonusPct > 0);
  assert.ok(getCultivationRatePerDay(enlPlayer, sim.world) > baseRate, 'Cultivation rate must increase with enlightenment');

  const expReq = getExpRequired(sim.player.realmIndex, sim.player.stage);
  const effStats = getEffectiveStats(sim.player, sim.world);
  const bd = getBreakthroughBreakdown(sim.player, expReq, effStats, sim.world);
  assert.equal(getBreakthroughChance(sim.player, sim.world), bd.clampedChance, 'getBreakthroughChance must delegate to breakdown');

  // Breakthrough success updates combat power and records history
  const powerBefore = computePlayerCombatPower(sim.player, sim.world);
  const readyCtx: SimContext = {
    ...sim,
    player: {
      ...sim.player,
      exp: 999999,
      breakthroughBonus: 100,
    },
  };
  const afterBreak = applyBreakthroughSuccess(readyCtx, false);
  const powerAfter = computePlayerCombatPower(afterBreak.player, afterBreak.world);
  assert.ok(powerAfter > powerBefore, 'Combat power must scale upward after breakthrough');
  assert.ok((afterBreak.player.breakthroughHistory ?? []).length >= 1, 'Breakthrough history must be recorded');

  // Pill anti-exploit policy: toxin >= 95, bottleneck 15% cap, breakthrough +45% cap
  const cultPill = Object.values(ITEM_MAP).find((i) => i.category === 'dan_duoc' && i.consumable?.exp);
  if (cultPill) {
    const highToxinPolicy = checkCultivationPillPolicy({ ...sim.player, pillToxin: 96 }, cultPill);
    assert.equal(highToxinPolicy.ok, false, 'High toxin >= 95 must block cultivation pills');
    const bottleneckPolicy = checkCultivationPillPolicy({ ...sim.player, bottleneck: true }, cultPill);
    assert.equal(bottleneckPolicy.expCapFactor, 0.15, 'Bottleneck must cap cultivation pill exp at 15%');
  }
  const btPill = Object.values(ITEM_MAP).find((i) => i.category === 'dan_duoc' && i.consumable?.breakthroughBonus);
  if (btPill) {
    const capPolicy = checkCultivationPillPolicy({ ...sim.player, breakthroughBonus: 45 }, btPill);
    assert.equal(capPolicy.ok, false, 'Breakthrough bonus cap (+45%) must block extra pills');
  }

  // Attempt breakthrough without enough exp fails safely
  const failRes = attemptBreakthrough(sim);
  assert.notEqual(failRes.status, 'success');
});

console.log(`\nALL EXPANSION TESTS PASSED: ${passed}/${passed}`);
