import assert from 'node:assert/strict';
import { EQUIP_SLOT_ORDER } from '../src/data/equipmentData';
import {
  BREAKTHROUGH_MATERIAL_ITEMS,
  BREAKTHROUGH_REQUIREMENT_BUNDLES,
} from '../src/data/breakthroughMaterialsData';
import {
  EQUIPMENT_SETS,
  EQUIPMENT_SET_ITEMS,
  EQUIPMENT_SET_ITEM_MAP,
} from '../src/data/equipmentSetsData';
import { INN_DEFS, ROAMING_BOSS_DEFS } from '../src/data/roamingBossesAndInnsData';
import { STAGE11_QUESTS } from '../src/data/questProgressionData';
import { SALVAGE_STONE_RATIO, SYNTHESIS_RECIPES } from '../src/data/synthesisRecipesData';
import { ALL_ITEMS, ENEMIES, INITIAL_NPCS, ITEM_MAP, LOCATION_MAP, LOCATIONS, SECTS } from '../src/data/gameData';
import { SECRET_REALMS } from '../src/data/phase4Data';
import { getLocationShopItems } from '../src/data/shopCatalogData';
import {
  checkSetBonusBreakRisk,
  computeActiveEquipmentSetBonuses,
  getItemSetPopupInfo,
  getOwnedEquipmentSetProgress,
} from '../src/engine/equipmentSetEngine';
import { compareEquipmentCandidates } from '../src/engine/equipmentScoring';
import {
  advanceRoamingBosses,
  ensureRoamingBossDefaults,
  getRoamingBossesAtLocation,
  resolveRoamingBossDefeat,
  setRoamingBossInCombat,
} from '../src/engine/roamingBossEngine';
import {
  buyFromInnShop,
  inquireInnRumor,
  isRumorExpired,
  restAtInn,
} from '../src/engine/innEngine';
import { getStage11QuestCountByRealm, syncStage11Quests } from '../src/engine/questProgressionEngine';
import {
  getSalvagePreview,
  performSynthesisAction,
  salvageInventoryItemAction,
} from '../src/engine/synthesisEngine';
import {
  attemptBreakthrough,
  createInitialGame,
  executeEnemyTurn,
  executePlayerCombatAction,
  getEffectiveStats,
  getExpRequired,
  initEnemyCombat,
  synthesizeRecipeAction,
} from '../src/engine/simulation';
import { getTribulationMitigation } from '../src/engine/tribulationMind';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function makeCtx(seed = 777) {
  return createInitialGame({
    name: 'Đạo Hữu Test',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: 'kim_linh_can',
    talentId: 'thien_menh',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
    talentGenerationSeed: seed,
  });
}

// =========================================================================
// 1. EQUIPMENT SETS (27 classic 12-slot sets + 76 sect starter 4-slot sets = 103 sets / 628 items)
// =========================================================================
test('S11-EQ01: 27 classic 12-piece sets (324 items) + 76 sect starter 4-piece sets (304 items)', () => {
  const classicSets = EQUIPMENT_SETS.filter((s) => !s.id.startsWith('sect_set_'));
  const sectSets = EQUIPMENT_SETS.filter((s) => s.id.startsWith('sect_set_'));
  assert.equal(classicSets.length, 27);
  assert.equal(sectSets.length, SECTS.length);
  assert.equal(sectSets.length, 76);
  assert.equal(EQUIPMENT_SETS.length, 103);

  const uniqueItemIds = new Set(EQUIPMENT_SET_ITEMS.map((i) => i.id));
  assert.equal(uniqueItemIds.size, 628);
  assert.equal(EQUIPMENT_SET_ITEMS.length, 628);

  const classicItemIds = new Set<string>();
  for (const s of classicSets) {
    assert.equal(s.pieceIds.length, 12, `Classic set ${s.id} must have 12 pieces`);
    assert.equal(s.milestones.length, 4, `Classic set ${s.id} must have 4 milestones (3/6/9/12)`);
    assert.deepEqual(
      s.milestones.map((m) => m.requiredPieces),
      [3, 6, 9, 12]
    );
    const slots = s.pieceIds.map((pid) => EQUIPMENT_SET_ITEM_MAP[pid]?.equipSlot);
    assert.deepEqual(new Set(slots), new Set(EQUIP_SLOT_ORDER));
    for (const pid of s.pieceIds) {
      classicItemIds.add(pid);
      assert.ok(ITEM_MAP[pid], `Set item ${pid} must be registered in ITEM_MAP`);
    }
  }
  assert.equal(classicItemIds.size, 324);

  const sectItemIds = new Set<string>();
  for (const s of sectSets) {
    assert.equal(s.pieceIds.length, 4, `Sect starter set ${s.id} must have 4 pieces`);
    assert.deepEqual(
      s.milestones.map((m) => m.requiredPieces),
      [2, 4]
    );
    const slots = s.pieceIds.map((pid) => EQUIPMENT_SET_ITEM_MAP[pid]?.equipSlot);
    assert.equal(new Set(slots).size, 4, `Sect starter set ${s.id} slots must be distinct`);
    for (const pid of s.pieceIds) {
      sectItemIds.add(pid);
      const it = ITEM_MAP[pid];
      assert.ok(it, `Sect set item ${pid} must be registered in ITEM_MAP`);
      assert.equal(it.isSectExclusive, true);
      assert.equal(it.isSectStarterGear, true);
      assert.equal(it.statsPreScaled, true);
      assert.equal(it.tradable, false);
    }
  }
  assert.equal(sectItemIds.size, 304);
});

test('S11-EQ02: 3/6/9/12 bonuses activate correctly and exclude broken or under-realm pieces', () => {
  const ctx = makeCtx();
  const r1Ha = EQUIPMENT_SETS.find((s) => s.realmIndex === 1 && s.tier === 'ha')!;
  const p = {
    ...ctx.player,
    realmIndex: 1,
    equipped: {} as typeof ctx.player.equipped,
    inventory: [] as typeof ctx.player.inventory,
    equipmentStates: {} as NonNullable<typeof ctx.player.equipmentStates>,
  };

  // Equip 3 valid pieces -> milestone 3 active
  for (let i = 0; i < 3; i += 1) {
    const pid = r1Ha.pieceIds[i];
    const slot = EQUIPMENT_SET_ITEM_MAP[pid].equipSlot!;
    p.equipped[slot] = pid;
  }
  const b3 = computeActiveEquipmentSetBonuses(p);
  assert.equal(b3.activeSets[0]?.equippedCount, 3);
  assert.deepEqual(
    b3.activeSets[0]?.activeMilestones.map((m) => m.requiredPieces),
    [3]
  );

  // Check effective stats reflect active set bonus
  const statsWith3 = getEffectiveStats(p, ctx.world);
  const pNoSet = { ...p, equipped: {} };
  const statsNoSet = getEffectiveStats(pNoSet, ctx.world);
  assert.ok(statsWith3.atk > statsNoSet.atk || statsWith3.maxHp > statsNoSet.maxHp);

  // Break 1 piece (durability = 0) -> drops below 3 -> milestone disabled!
  const firstPid = r1Ha.pieceIds[0];
  const firstSlot = EQUIPMENT_SET_ITEM_MAP[firstPid].equipSlot!;
  p.equipmentStates![firstSlot] = {
    durability: 0,
    maxDurability: 100,
    enhanceLevel: 0,
    refineLevel: 0,
    appraised: true,
    socketedStoneId: null,
    hiddenAffixIds: [],
  };
  const bBroken = computeActiveEquipmentSetBonuses(p);
  assert.equal(bBroken.activeSets[0]?.equippedCount, 2);
  assert.equal(bBroken.activeSets[0]?.activeMilestones.length, 0);

  // Under-realm player -> excluded completely
  p.equipmentStates = {};
  p.realmIndex = 0;
  const bUnder = computeActiveEquipmentSetBonuses(p);
  assert.equal(bUnder.activeSets.length, 0);
});

test('S11-EQ03: Set bonus break guard blocks auto-equip recommendation and exposes popup progress', () => {
  const ctx = makeCtx();
  const r1Ha = EQUIPMENT_SETS.find((s) => s.realmIndex === 1 && s.tier === 'ha')!;
  const p = {
    ...ctx.player,
    realmIndex: 2,
    autoEquipStrongest: true,
    equipped: {} as typeof ctx.player.equipped,
    inventory: [] as typeof ctx.player.inventory,
  };
  for (let i = 0; i < 3; i += 1) {
    const pid = r1Ha.pieceIds[i];
    p.equipped[EQUIPMENT_SET_ITEM_MAP[pid].equipSlot!] = pid;
  }
  const slotToSwap = EQUIPMENT_SET_ITEM_MAP[r1Ha.pieceIds[0]].equipSlot!;
  // Try comparing with a higher-realm item from a DIFFERENT set
  const r2Ha = EQUIPMENT_SETS.find((s) => s.realmIndex === 2 && s.tier === 'ha')!;
  const otherCandidate = r2Ha.pieceIds.find((pid) => EQUIPMENT_SET_ITEM_MAP[pid].equipSlot === slotToSwap)!;

  const risk = checkSetBonusBreakRisk(p, slotToSwap, otherCandidate);
  assert.equal(risk.breaksMilestone, true);
  assert.equal(risk.lostRequiredPieces, 3);

  const cmp = compareEquipmentCandidates(p, otherCandidate, slotToSwap);
  assert.ok(cmp);
  assert.equal(cmp.recommended, false, 'Auto-equip must block breaking an active set milestone');

  const popupInfo = getItemSetPopupInfo(p, r1Ha.pieceIds[3]);
  assert.ok(popupInfo);
  assert.equal(popupInfo.ownedCount, 4);
  assert.equal(popupInfo.equippedCount, 3);
  assert.equal(popupInfo.nextMilestone?.requiredPieces, 6);

  const owned = getOwnedEquipmentSetProgress(p);
  assert.equal(owned.length, 1);
  assert.equal(owned[0].equippedCount, 3);
});

test('S11-EQ04: Upper sets NEVER appear in normal shops or inn shops', () => {
  const upperIds = new Set(EQUIPMENT_SET_ITEMS.filter((i) => i.setTier === 'thuong').map((i) => i.id));
  assert.ok(upperIds.size === 9 * 12);

  for (const inn of INN_DEFS) {
    for (const id of inn.shopItemIds) {
      assert.equal(upperIds.has(id), false, `Inn ${inn.id} must NOT sell Upper set piece ${id}`);
    }
  }
  for (const loc of Object.values(LOCATION_MAP)) {
    if (!loc.hasShop) continue;
    const shopItems = getLocationShopItems(loc, ALL_ITEMS, 50);
    for (const it of shopItems) {
      assert.equal(upperIds.has(it.id), false, `Shop at ${loc.id} must NOT sell Upper set piece ${it.id}`);
    }
  }
});

// =========================================================================
// 2. BREAKTHROUGH MATERIALS (27 items across 8 categories, realms 1..9)
// =========================================================================
test('S11-BT01: 27 breakthrough materials across 8 categories and bundles for realms 1..9', () => {
  assert.equal(BREAKTHROUGH_MATERIAL_ITEMS.length, 27);
  const cats = new Set(BREAKTHROUGH_MATERIAL_ITEMS.map((m) => m.breakthroughMatCategory));
  assert.equal(cats.size, 8);
  for (let r = 1; r <= 9; r += 1) {
    const b = BREAKTHROUGH_REQUIREMENT_BUNDLES[r];
    assert.ok(b, `Missing breakthrough bundle for realm ${r}`);
    assert.ok(b.spiritStones > 0);
    assert.equal(b.materials.length, 3);
    for (const m of b.materials) {
      const def = ITEM_MAP[m.itemId];
      assert.ok(def, `Breakthrough mat ${m.itemId} missing in ITEM_MAP`);
      assert.ok((def.acquisitionSources?.length ?? 0) >= 2, `Mat ${m.itemId} needs multi-source anti-hardlock`);
    }
  }
});

test('S11-BT02: Major breakthrough rejects missing materials, enforces technique cap, and consumes when present', () => {
  const ctx = makeCtx();
  const capped = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: 1,
      stage: 9,
      exp: getExpRequired(1, 9),
      bottleneck: true,
      foundationPath: 'nhan' as const,
      foundationStability: 90,
      mindset: 85,
      spiritStones: 5000,
      activeTechniqueId: 'dan_khi_quyet',
      knownTechniqueIds: ['dan_khi_quyet'],
      inventory: [],
    },
  };
  const capFailRes = attemptBreakthrough(capped);
  assert.equal(capFailRes.status, 'fail');
  assert.ok(capFailRes.message.includes('truyền thừa') || capFailRes.message.includes('Trúc Cơ'));

  const readyMissing = {
    ...capped,
    player: {
      ...capped.player,
      activeTechniqueId: 'chu_tuoc_chan_kinh',
      knownTechniqueIds: ['dan_khi_quyet', 'chu_tuoc_chan_kinh'],
    },
  };
  const failRes = attemptBreakthrough(readyMissing);
  assert.equal(failRes.status, 'fail');
  assert.ok(failRes.message.includes('Thiếu nguyên liệu đột phá'));

  const bundle2 = BREAKTHROUGH_REQUIREMENT_BUNDLES[2];
  const readyFull = {
    ...readyMissing,
    player: {
      ...readyMissing.player,
      lastHeartDemonDay: readyMissing.world.day,
      inventory: bundle2.materials.map((m) => ({ itemId: m.itemId, qty: m.qty })),
    },
  };
  const okRes = attemptBreakthrough(readyFull);
  // Kim Đan triggers tribulation or direct result; either way materials must be consumed!
  assert.ok(okRes.status === 'need_tribulation' || okRes.status === 'success' || okRes.status === 'fail');
  assert.notEqual(okRes.message.includes('Thiếu nguyên liệu đột phá'), true);
  assert.equal(okRes.ctx.player.spiritStones, 5000 - bundle2.spiritStones);
  for (const m of bundle2.materials) {
    assert.equal(okRes.ctx.player.inventory.find((i) => i.itemId === m.itemId)?.qty ?? 0, 0);
  }
});

// =========================================================================
// 3. ROAMING BOSSES & INNS
// =========================================================================
test('S11-RB01: 9 Roaming Bosses valid locations, stay <= 30d, deterministic relocation, combat lock', () => {
  assert.equal(ROAMING_BOSS_DEFS.length, 9);
  for (const def of ROAMING_BOSS_DEFS) {
    assert.ok(def.stayMaxDays <= 30, `Boss ${def.id} stay must be <= 30 days`);
    for (const locId of def.validLocationIds) {
      assert.ok(LOCATION_MAP[locId], `Boss ${def.id} references invalid location ${locId}`);
    }
  }

  const ctx = makeCtx();
  let world = ensureRoamingBossDefaults({ ...ctx.world, day: 1 });
  const b1Def = ROAMING_BOSS_DEFS[0];
  const b1Init = world.roamingBosses![b1Def.id];
  const initLoc = b1Init.currentLocationId;

  // Lock boss in combat and advance 40 days -> must NOT relocate
  world = setRoamingBossInCombat(world, b1Def.id, true);
  world = advanceRoamingBosses({ ...world, day: 41 });
  assert.equal(world.roamingBosses![b1Def.id].currentLocationId, initLoc);

  // Unlock and advance past depart day -> relocates deterministically & idempotently
  world = setRoamingBossInCombat(world, b1Def.id, false);
  const wA = advanceRoamingBosses({ ...world, day: 60, lastRoamingBossProcessedDay: 41 });
  const wB = advanceRoamingBosses({ ...world, day: 60, lastRoamingBossProcessedDay: 41 });
  assert.equal(wA.roamingBosses![b1Def.id].currentLocationId, wB.roamingBosses![b1Def.id].currentLocationId);
  assert.equal(advanceRoamingBosses(wA).roamingBosses![b1Def.id].cycleIndex, wA.roamingBosses![b1Def.id].cycleIndex);

  const locBosses = getRoamingBossesAtLocation(wA, wA.roamingBosses![b1Def.id].currentLocationId);
  assert.ok(locBosses.some((b) => b.def.id === b1Def.id));

  // Defeat triggers separate respawn cycle & guarantees breakthrough material drop
  const defeated = resolveRoamingBossDefeat(wA, b1Def.id);
  assert.equal(defeated.world.roamingBosses![b1Def.id].alive, false);
  assert.ok(defeated.respawnDay > wA.day);
  assert.ok(defeated.rewards.some((r) => r.itemId === b1Def.guaranteedBreakthroughMatId));
});

test('S11-INN01: 50 Inns across 5 continents (all 50 cities), partial rest heal, Upper block, expiring rumors', () => {
  assert.equal(INN_DEFS.length, 50);
  for (const inn of INN_DEFS) {
    assert.ok(LOCATION_MAP[inn.locationId], `Inn ${inn.id} has invalid location ${inn.locationId}`);
  }
  const ctx = makeCtx();
  const inn = INN_DEFS[0];
  const worldAtInn = ensureRoamingBossDefaults({ ...ctx.world, locationId: inn.locationId });
  const damagedPlayer = {
    ...ctx.player,
    spiritStones: 500,
    injuryLevel: 2,
    stats: { ...ctx.player.stats, hp: 10, mp: 5 },
  };
  const restRes = restAtInn(damagedPlayer, worldAtInn, [], 1, 140, 80);
  assert.equal(restRes.ok, true);
  assert.ok(restRes.player.stats.hp > 10 && restRes.player.stats.hp < 140, 'Inn rest should heal partially');
  assert.equal(restRes.player.injuryLevel, 2, 'Deep injuries must NOT be instantly cured by 1-day inn rest');

  // High-tier rumor points to live boss state & expires after departDay/respawnDay
  const rumorRes = inquireInnRumor(restRes.player, worldAtInn, [], 'high');
  assert.equal(rumorRes.ok, true);
  assert.ok(rumorRes.rumor?.verified);
  assert.equal(isRumorExpired(rumorRes.rumor!, worldAtInn.day), false);
  assert.equal(isRumorExpired(rumorRes.rumor!, rumorRes.rumor!.expiresDay + 1), true);

  // Hard block Upper set purchase at Inn
  const upperId = EQUIPMENT_SET_ITEMS.find((i) => i.setTier === 'thuong')!.id;
  const buyRes = buyFromInnShop(restRes.player, worldAtInn, [], upperId, 1);
  assert.equal(buyRes.ok, false);
});

// =========================================================================
// 4. QUEST PROGRESSION (Realm-based, legacy preserved)
// =========================================================================
test('S11-Q01: Realm quest distribution, unique IDs, legacy preservation & deadline expiry', () => {
  const counts = getStage11QuestCountByRealm();
  assert.ok((counts[0] ?? 0) >= 6, 'Luyện Khí must have >= 6 starter quests');
  for (let r = 1; r <= 9; r += 1) {
    assert.ok((counts[r] ?? 0) >= 1, `Realm ${r} must have at least 1 Stage 11 quest`);
  }
  const uniqueIds = new Set(STAGE11_QUESTS.map((q) => q.id));
  assert.equal(uniqueIds.size, STAGE11_QUESTS.length);

  const ctx = makeCtx();
  const legacyQuest = { questId: 'q_legacy_custom', progress: 2, status: 'active' as const };
  const synced = syncStage11Quests(ctx.player, ctx.world, [legacyQuest]);
  assert.ok(synced.some((q) => q.questId === 'q_legacy_custom' && q.progress === 2));

  // Timed quest unlocks at Kim Đan (realm 2) and expires cleanly past deadline
  const kdPlayer = { ...ctx.player, realmIndex: 2 };
  const kdSynced = syncStage11Quests(kdPlayer, ctx.world, synced);
  const timed = kdSynced.find((q) => q.status === 'active' && q.deadlineDay !== undefined);
  assert.ok(timed, 'Should have at least one timed Stage 11 quest active at realm 2');
  const onDeadline = syncStage11Quests(kdPlayer, { ...ctx.world, day: timed.deadlineDay! }, kdSynced);
  assert.equal(onDeadline.find((q) => q.questId === timed.questId)?.status, 'active');
  const afterDeadline = syncStage11Quests(kdPlayer, { ...ctx.world, day: timed.deadlineDay! + 1 }, kdSynced);
  assert.equal(afterDeadline.find((q) => q.questId === timed.questId)?.status, 'missed');
});

// =========================================================================
// 5. SYNTHESIS & SALVAGE
// =========================================================================
test('S11-SYN01: Deterministic synthesis rejects missing mats/realm and salvage prevents exploit loops', () => {
  assert.ok(SYNTHESIS_RECIPES.length >= 10);
  const upperIds = new Set(EQUIPMENT_SET_ITEMS.filter((i) => i.setTier === 'thuong').map((i) => i.id));
  for (const r of SYNTHESIS_RECIPES) {
    assert.equal(upperIds.has(r.outputItemId), false, 'Synthesis must NEVER craft Upper boss-exclusive set pieces');
  }

  const ctx = makeCtx();
  const rec = SYNTHESIS_RECIPES[0];
  const missRes = performSynthesisAction(ctx.player, ctx.world, [], rec.id);
  assert.equal(missRes.ok, false);

  const readyPlayer = {
    ...ctx.player,
    realmIndex: Math.max(ctx.player.realmIndex, rec.minRealm),
    spiritStones: rec.stoneCost + 1000,
    inventory: rec.inputs.map((inp) => ({ itemId: inp.itemId, qty: inp.qty * 2 })),
  };
  const run1 = performSynthesisAction(readyPlayer, ctx.world, [], rec.id);
  const run2 = performSynthesisAction(readyPlayer, ctx.world, [], rec.id);
  assert.equal(run1.ok, true);
  assert.equal(run1.success, run2.success, 'Synthesis roll must be deterministic (anti-save/load reroll)');

  // Salvage strictly recovers LESS than base price
  const r1Piece = EQUIPMENT_SETS.find((s) => s.realmIndex === 1 && s.tier === 'ha')!.pieceIds[0];
  const preview = getSalvagePreview(r1Piece);
  assert.equal(preview.canSalvage, true);
  assert.ok(preview.stones < ITEM_MAP[r1Piece].price);
  assert.equal(SALVAGE_STONE_RATIO, 0.5);

  const salvPlayer = {
    ...ctx.player,
    inventory: [{ itemId: r1Piece, qty: 2 }],
    equipped: {},
  };
  const salvRes = salvageInventoryItemAction(salvPlayer, ctx.world, [], r1Piece, 1);
  assert.equal(salvRes.ok, true);
  assert.equal(salvRes.stonesGained, preview.stones);
});

// =========================================================================
// 6. SAVE v5 BACKWARD COMPATIBILITY
// =========================================================================
test('S11-SAVE01: Keeps CURRENT_SCHEMA_VERSION=5 and migrates legacy saves cleanly', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const ctx = makeCtx();
  const rawSave = {
    saveId: 'test_s11',
    label: 'Test',
    savedAt: new Date().toISOString(),
    version: 5,
    schemaVersion: 5,
    player: { ...ctx.player },
    world: { ...ctx.world, roamingBosses: undefined },
    npcs: ctx.npcs,
    quests: [],
    logs: [],
    gameOverReason: null,
    endingType: null,
  };
  const migrated = migrateSaveData(rawSave);
  assert.equal(migrated.schemaVersion, 5);
  assert.ok(migrated.world.roamingBosses && Object.keys(migrated.world.roamingBosses).length === 9);
  assert.ok(migrated.quests.some((q) => q.questId.startsWith('q_s11_')));
});

// =========================================================================
// 7. STAGE 11.1 AUDIT REGRESSION TESTS
// =========================================================================
test('S11.1-SYN01: Zero sell/salvage arbitrage across all synthesis recipes & breakthrough salvage blocked', () => {
  const categoryExpected: Record<string, string[]> = {
    material: ['nguyen_lieu', 'linh_thao', 'khoang_thach', 'yeu_dan', 'di_vat', 'tran_ban'],
    equipment: ['phap_bao', 'khi_cu'],
    technique: ['cong_phap'],
    talisman: ['phu_luc'],
    formation: ['tran_ban'],
  };

  for (const rec of SYNTHESIS_RECIPES) {
    const outItem = ITEM_MAP[rec.outputItemId];
    assert.ok(outItem, `Synthesis output ${rec.outputItemId} missing in ITEM_MAP`);
    assert.ok(
      (categoryExpected[rec.category] ?? []).includes(outItem.category),
      `Recipe ${rec.id} category ${rec.category} mismatches output ${outItem.id} (${outItem.category})`
    );

    const inputCost =
      rec.stoneCost +
      rec.inputs.reduce((sum, inp) => {
        const def = ITEM_MAP[inp.itemId];
        assert.ok(def, `Synthesis input ${inp.itemId} missing in ITEM_MAP (${rec.id})`);
        return sum + def.price * inp.qty;
      }, 0);

    const sellReturn = Math.floor(outItem.price * 0.5) * rec.outputQty;
    const salvReturn = Math.max(1, Math.floor(outItem.price * SALVAGE_STONE_RATIO)) * rec.outputQty;
    assert.ok(
      sellReturn < inputCost,
      `Sell arbitrage in ${rec.id}: sell=${sellReturn} >= inputCost=${inputCost}`
    );
    assert.ok(
      salvReturn < inputCost,
      `Salvage arbitrage in ${rec.id}: salv=${salvReturn} >= inputCost=${inputCost}`
    );
  }

  for (const mat of BREAKTHROUGH_MATERIAL_ITEMS) {
    const preview = getSalvagePreview(mat.id);
    assert.equal(preview.canSalvage, false, `Breakthrough material ${mat.id} must NOT be salvageable`);
  }
});

test('S11.1-MAT01: All 27 breakthrough materials have >= 2 repeatable sources and Co Thanh is preserved', () => {
  const roamingEnemyIds = new Set(ROAMING_BOSS_DEFS.map((b) => b.enemyId));

  for (const mat of BREAKTHROUGH_MATERIAL_ITEMS) {
    const sources = new Set<string>();
    for (const loc of LOCATIONS) {
      if ((loc.gatherPool ?? []).some((g) => g.itemId === mat.id)) sources.add(`gather:${loc.id}`);
    }
    for (const en of ENEMIES) {
      if (roamingEnemyIds.has(en.id)) continue;
      if ((en.loot ?? []).some((l) => l.itemId === mat.id)) sources.add(`enemy:${en.id}`);
    }
    for (const sr of SECRET_REALMS) {
      if ((sr.rareRewards ?? []).some((r) => r.itemId === mat.id)) sources.add(`secret:${sr.id}`);
    }
    for (const syn of SYNTHESIS_RECIPES) {
      if (syn.outputItemId === mat.id) sources.add(`syn:${syn.id}`);
    }
    for (const inn of INN_DEFS) {
      if (inn.shopItemIds.includes(mat.id)) sources.add(`inn:${inn.id}`);
    }
    for (const rb of ROAMING_BOSS_DEFS) {
      if (rb.guaranteedBreakthroughMatId === mat.id || rb.bonusBreakthroughMatIds.includes(mat.id)) {
        sources.add(`rb:${rb.id}`);
      }
    }
    assert.ok(
      sources.size >= 3,
      `Breakthrough material ${mat.id} needs >= 3 repeatable sources, found ${sources.size}: ${Array.from(sources).join(',')}`
    );
  }

  const coThanh = INITIAL_NPCS.find((n) => n.id === 'npc_co_thanh');
  assert.ok(coThanh, 'npc_co_thanh must remain preserved');
  assert.equal(coThanh.locationId, 'cam_dia');
  assert.equal(coThanh.realmIndex, 3);
});

test('S11.1-Q02: synthesizeRecipeAction updates alchemyCount and craft quest progress', () => {
  const ctx = makeCtx();
  const rec = SYNTHESIS_RECIPES.find((r) => r.minRealm === 0) ?? SYNTHESIS_RECIPES[0];
  const craftQuest = { questId: 'q_s11_lk_craft_entry', progress: 0, status: 'active' as const };
  const readyCtx = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: Math.max(ctx.player.realmIndex, rec.minRealm),
      spiritStones: rec.stoneCost + 1000,
      alchemyCount: 0,
      inventory: rec.inputs.map((inp) => ({ itemId: inp.itemId, qty: inp.qty * 3 })),
    },
    quests: [craftQuest] as typeof ctx.quests,
  };
  let cur = readyCtx;
  let successHit = false;
  for (let i = 0; i < 6; i += 1) {
    const res = synthesizeRecipeAction(cur, rec.id);
    assert.equal(res.ok, true);
    cur = res.ctx;
    if (res.success) {
      successHit = true;
      break;
    }
  }
  assert.equal(successHit, true, 'At least one synthesis attempt should succeed');
  assert.ok(cur.player.alchemyCount >= 1, 'Synthesis success must increment alchemyCount');
  const qAfter = cur.quests.find((q) => q.questId === 'q_s11_lk_craft_entry');
  assert.equal(qAfter?.status, 'completed', 'Craft quest must complete after synthesis');
});

test('S11.1-SET01: Set tribulationWardPct, lifestealPulsePct, lowHpShieldPct & unequip break check', () => {
  const ctx = makeCtx();

  // 1) Lower set 9/12 -> tribulationWardPct integrated into getTribulationMitigation
  const r2Ha = EQUIPMENT_SETS.find((s) => s.realmIndex === 2 && s.tier === 'ha')!;
  const pHa = { ...ctx.player, realmIndex: 2, equipped: {} as typeof ctx.player.equipped };
  for (let i = 0; i < 9; i += 1) {
    const pid = r2Ha.pieceIds[i];
    pHa.equipped[EQUIPMENT_SET_ITEM_MAP[pid].equipSlot!] = pid;
  }
  const baseMit = getTribulationMitigation({ ...ctx.player, realmIndex: 2, equipped: {} }, getEffectiveStats(ctx.player, ctx.world), ctx.world);
  const setMit = getTribulationMitigation(pHa, getEffectiveStats(pHa, ctx.world), ctx.world);
  assert.ok(setMit.gearResistPct > baseMit.gearResistPct, 'Set 9/12 tribulation_ward must boost tribulation gearResistPct');

  // Unequip risk detection
  const firstSlot = EQUIPMENT_SET_ITEM_MAP[r2Ha.pieceIds[0]].equipSlot!;
  const unequipRisk = checkSetBonusBreakRisk(pHa, firstSlot, '');
  assert.equal(unequipRisk.breaksMilestone, true, 'Unequipping from 9/12 must report milestone break risk');

  // 2) Middle set 9/12 -> lifestealPulsePct triggers on player attack and stamps cooldown
  const r1Trung = EQUIPMENT_SETS.find((s) => s.realmIndex === 1 && s.tier === 'trung')!;
  const pTrung = {
    ...ctx.player,
    realmIndex: 4,
    equipped: {} as typeof ctx.player.equipped,
    stats: { ...ctx.player.stats, hp: 40 },
  };
  for (let i = 0; i < 9; i += 1) {
    const pid = r1Trung.pieceIds[i];
    pTrung.equipped[EQUIPMENT_SET_ITEM_MAP[pid].equipSlot!] = pid;
  }
  const combatAtk = initEnemyCombat(pTrung, ENEMIES[0].id);
  combatAtk.turn = 2;
  combatAtk.enemyEvaPct = 0;
  combatAtk.enemyHp = 5000;
  combatAtk.enemyMaxHp = 5000;
  const atkRes = executePlayerCombatAction(combatAtk, pTrung, { kind: 'basic_attack' });
  assert.equal(atkRes.combat.lastSetLifestealTurn, 2, 'lifestealPulsePct must trigger and record lastSetLifestealTurn');
  assert.ok(atkRes.combat.logs.some((l) => l.text.includes('Huyết mạch bộ trang bị hấp thu')));
  assert.ok(atkRes.player.stats.hp > 40, 'Player HP must increase from lifestealPulsePct');
  // Cooldown check (cooldownTurns = 4): turn 3 must NOT trigger pulse again
  const atkTurn3 = executePlayerCombatAction(
    { ...atkRes.combat, isPlayerTurn: true, activeTurnActor: 'player', turn: 3 },
    atkRes.player,
    { kind: 'basic_attack' }
  );
  assert.equal(atkTurn3.combat.lastSetLifestealTurn, 2, 'lifestealPulsePct must stay on cooldown during turn 3');

  // 3) Upper set 9/12 -> lowHpShieldPct triggers via turn diff even when turn % 5 !== 1
  const r2Thuong = EQUIPMENT_SETS.find((s) => s.realmIndex === 2 && s.tier === 'thuong')!;
  const pThuong = {
    ...ctx.player,
    realmIndex: 3,
    equipped: {} as typeof ctx.player.equipped,
  };
  for (let i = 0; i < 9; i += 1) {
    const pid = r2Thuong.pieceIds[i];
    pThuong.equipped[EQUIPMENT_SET_ITEM_MAP[pid].equipSlot!] = pid;
  }
  const effThuong = getEffectiveStats(pThuong, ctx.world);
  pThuong.stats = { ...pThuong.stats, hp: Math.max(20, Math.floor(effThuong.maxHp * 0.25)) };
  const combatDef = initEnemyCombat(pThuong, ENEMIES[0].id);
  combatDef.isPlayerTurn = false;
  combatDef.activeTurnActor = 'enemy';
  combatDef.turn = 3; // turn % 5 === 3 (old modulo bug would have skipped this!)
  combatDef.enemyMp = 0; // force basic attack skill rather than mpCost-16 defense buff
  combatDef.enemyAccPct = 500; // guarantee hit on turn 3 so lowHpShieldPct check is deterministic
  const enemyTurnRes = executeEnemyTurn(combatDef, pThuong);
  if (enemyTurnRes.player.stats.hp > 0) {
    assert.ok(
      enemyTurnRes.combat.playerStatuses.some((s) => s.id === 'shield' && s.name === 'Hộ Thuẫn Bộ Trang Bị'),
      'lowHpShieldPct must activate on turn 3 via cooldown diff when HP < 35%'
    );
    assert.equal(enemyTurnRes.combat.lastSetShieldTurn, 3);
  }
});

test('S11.1-SAVE02: migrateSaveData preserves activeJourney and mid-respawn roamingBosses', () => {
  const ctx = makeCtx();
  const bossId = ROAMING_BOSS_DEFS[0].id;
  const baseRoaming = ensureRoamingBossDefaults(ctx.world);
  const worldWithState = {
    ...baseRoaming,
    roamingBosses: {
      ...baseRoaming.roamingBosses!,
      [bossId]: {
        bossId,
        currentLocationId: ROAMING_BOSS_DEFS[0].validLocationIds[0],
        arrivedDay: 10,
        departDay: 35,
        alive: false,
        respawnDay: 55,
        inCombat: false,
        cycleIndex: 2,
      },
    },
  };
  const rawSave = {
    saveId: 'test_s11_1',
    label: 'Audit',
    savedAt: new Date().toISOString(),
    version: 5,
    schemaVersion: 5,
    player: {
      ...ctx.player,
      activeJourney: {
        id: 'j_audit_1',
        originId: 'thanh_lam_tran',
        destinationId: 'tiet_khi_son',
        mode: 'cheapest' as const,
        routeNodeIds: ['thanh_lam_tran', 'tiet_khi_son'],
        legs: [],
        currentLegIndex: 0,
        status: 'in_progress' as const,
        startedDay: 10,
      },
    },
    world: worldWithState,
    npcs: ctx.npcs,
    quests: [{ questId: 'q_custom_preserve', progress: 1, status: 'active' as const }],
    logs: [],
    gameOverReason: null,
    endingType: null,
  };
  const m1 = migrateSaveData(rawSave);
  const m2 = migrateSaveData(m1);
  assert.equal(m2.player.activeJourney?.destinationId, 'tiet_khi_son');
  assert.equal(m2.world.roamingBosses?.[bossId]?.alive, false);
  assert.equal(m2.world.roamingBosses?.[bossId]?.respawnDay, 55);
  assert.ok(m2.quests.some((q) => q.questId === 'q_custom_preserve'));
});

console.log(`\nALL STAGE 11 & 11.1 TESTS PASSED: ${passed}/${passed}`);
