import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ITEM_MAP,
  LOCATIONS,
  REALMS,
  RECIPES,
  SECT_MAP,
  SHOP_SELL_MULT,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import { getAllowedQualitiesForGrade } from '../src/data/items/itemQualityConfig';
import { getLocationShopItems } from '../src/data/shopCatalogData';
import { SYNTHESIS_RECIPES, SALVAGE_STONE_RATIO } from '../src/data/synthesisRecipesData';
import { getRequiredRealmForItem } from '../src/data/tierSystem';
import {
  canActivateTalisman,
  canCastTechnique,
  canEquipItem,
  canLearnTechnique,
  canUsePill,
  getItemEligibilityReason,
} from '../src/engine/items/itemEligibility';
import {
  PILL_BACKLASH_CONFIG,
  applyPillBacklashEffects,
  computePillToxinGain,
  getPillBacklash,
  getPillQualityToxinMult,
  isDetoxPill,
} from '../src/engine/items/pillToxicity';
import { getEffectiveItemBaseStats } from '../src/engine/items/itemStats';
import { validateAndMigrateEquippedGear } from '../src/engine/items/equipmentManager';
import {
  addItemToInventory,
  autoPlayPlayerTurnAction,
  createInitialGame,
  equipItemToSlotAction,
  executePlayerCombatAction,
  getCultivationRatePerDay,
  getEffectiveStats,
  getExpRequired,
  initEnemyCombat,
  sellItem,
  unequipItemFromSlotAction,
  useInventoryItem,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import { getSalvagePreview } from '../src/engine/synthesisEngine';
import { compareEquipmentCandidates } from '../src/engine/equipmentScoring';
import { ensurePhase5Defaults } from '../src/engine/equipmentFoundation';
import { rollDeterministicTalentBundle } from '../src/engine/cultivationSystem';
import type { CombatState, GameSaveData, PlayerState, SkillDef } from '../src/types/game';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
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

function makeCtx(realmIndex = 0, stage = 1) {
  const bundle = rollDeterministicTalentBundle(9001);
  const base = createInitialGame({
    name: 'Kiểm Toán Đạo Tổ',
    gender: 'Nam',
    age: 20,
    originId: 'han_mon',
    spiritRootId: bundle.spiritRootId,
    talentId: bundle.talentId,
    physiqueId: bundle.physiqueId,
    personalityId: bundle.personalityId,
    bonusStats: bundle.bonusStats,
    talentGenerationSeed: bundle.seed,
    spiritRoots: bundle.spiritRoots,
    rootAptitude: bundle.rootAptitude,
    talentRarityTier: bundle.rarityTier,
  });
  return {
    ...base,
    player: {
      ...base.player,
      realmIndex,
      stage,
      spiritStones: 500000,
    },
  };
}

function makeCombat(ctx: ReturnType<typeof makeCtx>, isTribulation = false): CombatState {
  const init = initEnemyCombat(ctx.player, 'son_tac');
  return {
    ...init,
    isTribulation,
    finished: false,
    isPlayerTurn: true,
    activeTurnActor: 'player',
  };
}

console.log('=== POST-REFORGE GAMEPLAY BALANCE AUDIT TESTS ===');

// 1. Schema & Realm System Invariants
test('A01: Preserves CURRENT_SCHEMA_VERSION = 5 and 10 major realms (0..9)', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  assert.equal(REALMS.length, 10);
  assert.equal(REALMS[0].name, 'Luyện Khí');
  assert.equal(REALMS[9].name, 'Đăng Tiên');
});

test('A02: realmDelta strictly compares major realm (Nguyên Anh tầng 9 vs Hóa Thần tầng 1 = +1)', () => {
  const ctx = makeCtx(3, 9);
  const r4Pill = ALL_ITEMS.find(
    (i) => i.category === 'dan_duoc' && getRequiredRealmForItem(i) === 4 && !isDetoxPill(i)
  );
  const r5Pill = ALL_ITEMS.find(
    (i) => i.category === 'dan_duoc' && getRequiredRealmForItem(i) === 5 && !isDetoxPill(i)
  );
  assert.ok(r4Pill && r5Pill);
  const check1 = canUsePill(ctx.player, r4Pill);
  assert.equal(check1.ok, true);
  assert.equal(check1.realmDelta, 1);
  assert.equal(check1.isOverRealm, true);

  const check2 = canUsePill(ctx.player, r5Pill);
  assert.equal(check2.ok, false);
  assert.equal(check2.code, 'over_realm_blocked');
  assert.equal(check2.realmDelta, 2);
});

// 2. Pill Quality, Toxin & Backlash
test('A03: Extreme/Cực phẩm quality yields strictly 0 new toxin on ALL pills (including pham-grade)', () => {
  const ctx = makeCtx(0, 1);
  const pills = ALL_ITEMS.filter((i) => i.category === 'dan_duoc');
  assert.ok(pills.length >= 40);
  for (const pill of pills) {
    assert.equal(getPillQualityToxinMult(pill, 'extreme'), 0, `${pill.id} extreme toxinMult must be 0`);
    assert.equal(getPillQualityToxinMult(pill, 'cuc_pham'), 0, `${pill.id} cuc_pham toxinMult must be 0`);
    assert.equal(getPillQualityToxinMult(pill, 'hoan_my'), 0, `${pill.id} hoan_my toxinMult must be 0`);
    assert.equal(computePillToxinGain(ctx.player, pill, 'extreme'), 0, `${pill.id} extreme toxin must be 0`);
    assert.equal(computePillToxinGain(ctx.player, pill, 'cuc_pham'), 0, `${pill.id} cuc_pham toxin must be 0`);
  }
});

test('A04: Extreme pill preserves pre-existing toxin and still triggers over-realm (+1) backlash on regular pills (while breakthrough pills have 0 backlash)', () => {
  let ctx = makeCtx(1, 9);
  ctx.player = {
    ...ctx.player,
    pillToxin: 42,
    stats: { ...ctx.player.stats, hp: 200, maxHp: 200, mp: 200, maxMp: 200 },
    inventory: addItemToInventory(ctx.player, 'bo_huyet_dan', 1).inventory,
    pillQualityMap: { bo_huyet_dan: { cuc_pham: 1 } },
  };
  const beforeStab = ctx.player.foundationStability ?? 85;
  const res = useInventoryItem(ctx, 'bo_huyet_dan', 'cuc_pham');
  assert.equal(res.ok, true);
  assert.equal(res.ctx.player.pillToxin, 42, 'Pre-existing toxin must NOT be cleared by extreme pill');
  assert.ok((res.ctx.player.overRealmPillSlowdownDays ?? 0) > 0, 'Over-realm +1 extreme regular pill MUST apply slowdown backlash');
  assert.ok((res.ctx.player.foundationStability ?? 85) < beforeStab, 'Over-realm +1 extreme regular pill MUST reduce stability');

  // Stage 11.4: Breakthrough aid pills have 0 toxin and 0 backlash
  let btCtx = makeCtx(0, 9);
  btCtx.player = {
    ...btCtx.player,
    pillToxin: 42,
    exp: getExpRequired(0, 9),
    foundationStability: 88,
    inventory: addItemToInventory(btCtx.player, 'truc_co_dan', 1).inventory,
    pillQualityMap: { truc_co_dan: { cuc_pham: 1 } },
  };
  const btRes = useInventoryItem(btCtx, 'truc_co_dan', 'cuc_pham');
  assert.equal(btRes.ok, true);
  assert.equal(btRes.ctx.player.pillToxin, 42);
  assert.equal(btRes.ctx.player.overRealmPillSlowdownDays ?? 0, 0);
  assert.equal(btRes.ctx.player.foundationStability, 88);
});

test('A05: Toxin thresholds (0, 50, 80, 95, 100) and detox pill bypass at >= 95', () => {
  const normalPill = ITEM_MAP['hoi_xuan_dan'];
  const detoxPill = ITEM_MAP['thanh_doc_dan'];
  assert.ok(normalPill && detoxPill);
  for (const t of [0, 50, 80]) {
    const p = { ...makeCtx(0, 1).player, pillToxin: t };
    assert.equal(canUsePill(p, normalPill).ok, true, `toxin ${t} should allow normal pill`);
  }
  for (const t of [95, 100]) {
    const p = { ...makeCtx(0, 1).player, pillToxin: t };
    assert.equal(canUsePill(p, normalPill).ok, false, `toxin ${t} should block normal pill`);
    assert.equal(canUsePill(p, normalPill).code, 'toxin_too_high');
    assert.equal(canUsePill(p, detoxPill).ok, true, `toxin ${t} should allow detox pill`);
  }
});

test('A06: Centralized PILL_BACKLASH_CONFIG slowdown cap matches storage, equipmentFoundation, and simulation', () => {
  const ctx = makeCtx(1, 1);
  const inflated: PlayerState = {
    ...ctx.player,
    overRealmPillSlowdownDays: 10,
    overRealmPillSlowdownPct: 99,
  };
  const norm = ensurePhase5Defaults(inflated);
  assert.equal(norm.overRealmPillSlowdownPct, PILL_BACKLASH_CONFIG.maxSlowdownPct);

  const save: GameSaveData = {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'audit',
    label: 'audit',
    savedAt: new Date().toISOString(),
    player: inflated,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  const migrated = migrateSaveData(save);
  assert.equal(migrated.player.overRealmPillSlowdownPct, PILL_BACKLASH_CONFIG.maxSlowdownPct);

  const backlash = getPillBacklash(ctx.player, ITEM_MAP['p5_dan_khai_ngo']);
  assert.notEqual(backlash.severity, 'none');
  const applied = applyPillBacklashEffects(ctx.player, backlash, 200, 200, null);
  assert.equal(applied.player.overRealmPillSlowdownPct, PILL_BACKLASH_CONFIG.slowdownPctBySeverity[backlash.severity]);
  assert.equal(applied.player.overRealmPillSlowdownDays, PILL_BACKLASH_CONFIG.slowdownDaysBySeverity[backlash.severity]);

  const rateNormal = getCultivationRatePerDay(ctx.player, ctx.world);
  const rateSlowed = getCultivationRatePerDay(applied.player, ctx.world);
  assert.ok(rateSlowed < rateNormal, 'Backlash slowdown must reduce cultivation rate');
});

// 3. Technique Overdrive & Guard
test('A07: Technique Overdrive: 1x same realm, 3x +1 realm, blocked at +2, no turn/MP loss on fail', () => {
  const ctx = makeCtx(1, 1);
  const combat = makeCombat(ctx);
  const sameSkill: SkillDef = { id: 'sk_same', name: 'Đồng Cảnh', element: 'Kim', mpCost: 10, powerMult: 1.2, type: 'attack', minRealm: 1, description: 'Chiêu kiểm thử đồng cảnh.' };
  const over1Skill: SkillDef = { id: 'sk_over1', name: 'Vượt +1', element: 'Kim', mpCost: 10, powerMult: 1.6, type: 'attack', minRealm: 2, description: 'Chiêu kiểm thử vượt +1 cảnh giới.' };
  const over2Skill: SkillDef = { id: 'sk_over2', name: 'Vượt +2', element: 'Kim', mpCost: 10, powerMult: 2.2, type: 'attack', minRealm: 3, description: 'Chiêu kiểm thử vượt +2 cảnh giới.' };

  const pRich = { ...ctx.player, stats: { ...ctx.player.stats, mp: 100 } };
  assert.equal(canCastTechnique(pRich, combat, sameSkill, 10).effectiveMpCost, 10);
  assert.equal(canCastTechnique(pRich, combat, over1Skill, 10).isOverdrive, true);
  assert.equal(canCastTechnique(pRich, combat, over1Skill, 10).effectiveMpCost, 30);
  assert.equal(canCastTechnique(pRich, combat, over2Skill, 10).ok, false);

  const pPoor = { ...ctx.player, stats: { ...ctx.player.stats, mp: 20 } };
  const blocked = canCastTechnique(pPoor, combat, over1Skill, 10);
  assert.equal(blocked.ok, false);
  const res = executePlayerCombatAction(combat, pPoor, { kind: 'skill', skill: over1Skill });
  assert.equal(res.player.stats.mp, 20, 'Insufficient MP must not deduct MP');
  assert.equal(res.combat.turn, combat.turn, 'Insufficient MP must not advance turn');
  assert.equal(res.combat.playerCooldowns?.[over1Skill.id] ?? 0, 0, 'Insufficient MP must not trigger cooldown');
});

test('A08: Mid-turn status-tick MP seal aborts skill cast cleanly without free execution', () => {
  const ctx = makeCtx(1, 1);
  const combat = makeCombat(ctx);
  const sealedCombat: CombatState = {
    ...combat,
    playerStatuses: [{ id: 'mp_seal', name: 'Phong ấn', turns: 2, value: 1, isBuff: false }],
  };
  const tech = TECHNIQUE_MAP[ctx.player.activeTechniqueId];
  const paidSkill = tech.skills.find((s) => s.mpCost > 0);
  assert.ok(paidSkill);
  const res = executePlayerCombatAction(sealedCombat, ctx.player, { kind: 'skill', skill: paidSkill });
  assert.equal(res.combat, sealedCombat, 'Sealed player must be rejected before executing skill');
  assert.equal(res.player.stats.mp, ctx.player.stats.mp);
});

test('A09: Auto-combat never crashes or bypasses realm/MP locks', () => {
  const ctx = makeCtx(0, 1);
  const combat = makeCombat(ctx);
  const out = autoPlayPlayerTurnAction(combat, ctx.player, ctx.world);
  assert.ok(out.combat);
  assert.ok(out.player.stats.mp >= 0);
});

// 4. Talismans
test('A10: Core talismans have explicit talismanMeta; all shield talismans are balanced ratios (0..0.7)', () => {
  for (const id of ['hoa_dan_phu', 'kim_cang_phu', 'loi_kich_phu', 'don_phu']) {
    const def = ITEM_MAP[id];
    assert.ok(def?.talismanMeta, `${id} must have explicit talismanMeta`);
  }
  const shieldTalismans = ALL_ITEMS.filter((i) => i.category === 'phu_luc' && i.consumable?.shield);
  assert.ok(shieldTalismans.length >= 6);
  for (const t of shieldTalismans) {
    const val = t.consumable!.shield!;
    assert.ok(val > 0 && val <= 0.7, `${t.id} shield value ${val} must be a proportional ratio in (0, 0.7]`);
  }
});

test('A11: Spirit-stone mobility talismans cost 0 MP at +1; tribulation blocks flee; failed use keeps item', () => {
  const ctx = makeCtx(0, 9);
  const donPhu = { ...ITEM_MAP['don_phu'], minRealm: 1 }; // simulate +1 realm mobility talisman
  const combat = makeCombat(ctx, false);
  const check = canActivateTalisman(ctx.player, combat, donPhu);
  assert.equal(check.ok, true);
  assert.equal(check.usesSpiritStonePower, true);
  assert.equal(check.mpCost, 0, 'Spirit-stone-powered mobility talisman must cost 0 MP');

  const trib = makeCombat(ctx, true);
  const fleeOnly = { ...ITEM_MAP['p5_phu_than_hanh'] };
  const tribCheck = canActivateTalisman(ctx.player, trib, fleeOnly);
  assert.equal(tribCheck.ok, false);

  const pWithItem = addItemToInventory(ctx.player, 'hoa_dan_phu', 1);
  const failWorld = useInventoryItem({ ...ctx, player: pWithItem }, 'hoa_dan_phu');
  assert.equal(failWorld.ok, false);
  assert.equal(failWorld.ctx.player.inventory.find((i) => i.itemId === 'hoa_dan_phu')?.qty, 1, 'Failed world talisman use must NOT consume item');

  const worldTalInspect = getItemEligibilityReason(ctx.player, {
    ...ITEM_MAP['p5_phu_than_hanh'],
    talismanMeta: { group: 'toc_hanh', scope: 'world', target: 'self' },
  }, 'inspect');
  assert.equal(worldTalInspect.ok, true, 'World-scoped talisman inspect outside combat must NOT fail against fake combat state');
});

// 5. Full Registry & Data Integrity (including WCBR 1.0 sect-exclusive & starter sets)
test('A12: Full registry integrity (1659 items, 412 techniques, zero dupes, valid grade/quality, statsPreScaled, zero shop leaks)', () => {
  assert.equal(ALL_ITEMS.length, 1659); // 1203 base + 152 exclusive manuals + 304 sect starter gear
  assert.equal(ALL_TECHNIQUES.length, 412); // 260 base + 152 exclusive sect techniques

  const exclManuals = ALL_ITEMS.filter((i) => i.isSectExclusive && !i.isSectStarterGear);
  const sectStarters = ALL_ITEMS.filter((i) => i.isSectStarterGear);
  assert.equal(exclManuals.length, 152, 'Expected 152 sect-exclusive manual items');
  assert.equal(sectStarters.length, 304, 'Expected 304 sect starter equipment pieces (76 × 4)');

  const seenItems = new Set<string>();
  for (const it of ALL_ITEMS) {
    assert.ok(!seenItems.has(it.id), `Duplicate item ID: ${it.id}`);
    seenItems.add(it.id);
    assert.ok(it.name && it.category && it.grade && it.quality && typeof it.minRealm === 'number', `Missing meta on ${it.id}`);
    assert.ok(it.minRealm >= 0 && it.minRealm <= 9, `Out-of-bounds minRealm on ${it.id}: ${it.minRealm}`);
    assert.ok(getAllowedQualitiesForGrade(it.grade!).includes(it.quality!), `Invalid quality ${it.quality} for grade ${it.grade} on ${it.id}`);
    if (it.equipSlot && it.statBonus) {
      assert.equal(it.statsPreScaled, true, `${it.id} must stay statsPreScaled=true`);
      const effBase = getEffectiveItemBaseStats(it);
      assert.deepEqual(effBase, it.statBonus, `Base stats must never double-multiply on ${it.id}`);
    }
    if (it.isBreakthroughMaterial) {
      assert.equal(it.isQuestItem, false, `Breakthrough material ${it.id} must not be falsely flagged isQuestItem`);
    }
    if (it.isSectExclusive || it.exclusiveSectId) {
      assert.equal(it.isSectExclusive, true, `Exclusive item ${it.id} missing isSectExclusive=true`);
      assert.ok(it.exclusiveSectId && SECT_MAP[it.exclusiveSectId], `Exclusive item ${it.id} has invalid exclusiveSectId`);
      assert.equal(it.tradable, false, `Exclusive item ${it.id} must not be tradable`);
    }
  }

  // Verify zero sect-exclusive items leak into any city/location shop
  for (const loc of LOCATIONS) {
    for (const it of getLocationShopItems(loc, ALL_ITEMS, 60)) {
      assert.ok(it && !it.isSectExclusive && !it.exclusiveSectId, `Leak of exclusive item ${it?.id} in shop ${loc.id}`);
    }
  }

  const seenTechs = new Set<string>();
  let exclTechCount = 0;
  for (const tech of ALL_TECHNIQUES) {
    assert.ok(!seenTechs.has(tech.id), `Duplicate technique ID: ${tech.id}`);
    seenTechs.add(tech.id);
    assert.ok(tech.name && tech.grade && tech.quality && typeof tech.minRealm === 'number', `Missing meta on ${tech.id}`);
    assert.ok(tech.minRealm >= 0 && tech.minRealm <= 9, `Out-of-bounds minRealm on ${tech.id}`);
    assert.ok(getAllowedQualitiesForGrade(tech.grade!).includes(tech.quality!), `Invalid quality ${tech.quality} for grade ${tech.grade} on ${tech.id}`);
    if (tech.isSectExclusive || tech.exclusiveSectId) {
      exclTechCount += 1;
      assert.equal(tech.isSectExclusive, true, `Exclusive tech ${tech.id} missing isSectExclusive=true`);
      assert.ok(tech.exclusiveSectId && SECT_MAP[tech.exclusiveSectId], `Exclusive tech ${tech.id} invalid sect`);
    }
  }
  assert.equal(exclTechCount, 152, 'Expected 152 sect-exclusive techniques');
});

// 6. Economy & Anti-Exploit
test('A13: Zero crafting/synthesis/salvage arbitrage and quest items cannot be sold/salvaged', () => {
  for (const r of RECIPES) {
    const out = ITEM_MAP[r.outputItemId];
    if (!out) continue;
    const inCost = r.ingredients.reduce((s, ing) => s + (ITEM_MAP[ing.itemId]?.price ?? 0) * ing.qty, 0);
    const mult = out.category === 'dan_duoc' ? SHOP_SELL_MULT * 1.4 : SHOP_SELL_MULT;
    const maxSell = Math.floor(out.price * mult) * r.outputQty;
    assert.ok(maxSell <= inCost, `Recipe arbitrage detected on ${r.id}: maxSell=${maxSell} > inCost=${inCost}`);
  }
  for (const r of SYNTHESIS_RECIPES) {
    const out = ITEM_MAP[r.outputItemId];
    if (!out) continue;
    const inCost = (r.stoneCost ?? 0) + r.inputs.reduce((s, ing) => s + (ITEM_MAP[ing.itemId]?.price ?? 0) * ing.qty, 0);
    const mult = out.category === 'dan_duoc' ? SHOP_SELL_MULT * 1.4 : SHOP_SELL_MULT;
    const maxSell = Math.floor(out.price * mult) * r.outputQty;
    assert.ok(maxSell <= inCost, `Synthesis arbitrage detected on ${r.id}: maxSell=${maxSell} > inCost=${inCost}`);
  }
  assert.ok(SALVAGE_STONE_RATIO < 1);
  assert.ok(SHOP_SELL_MULT < 1);

  const btItem = ITEM_MAP['bt_tuc_mach_thao'];
  assert.equal(getSalvagePreview(btItem.id).canSalvage, false);

  const qItem = { ...ALL_ITEMS[0], id: 'quest_test_audit', name: 'Tín Vật Kiểm Toán', isQuestItem: true };
  ITEM_MAP[qItem.id] = qItem;
  try {
    const ctx = makeCtx(0, 1);
    const pWithQ = addItemToInventory(ctx.player, qItem.id, 1);
    const sellRes = sellItem({ ...ctx, player: pWithQ }, qItem.id, 1);
    assert.equal(sellRes.ok, false, 'Quest item must NOT be sellable');
    assert.equal(getSalvagePreview(qItem.id).canSalvage, false, 'Quest item must NOT be salvageable');
  } finally {
    delete ITEM_MAP[qItem.id];
  }
});

// 7. Equipment Legacy Migration & Auto-Equip Rules
test('A14: Legacy over-realm equipped gear preserved on load; unequip blocks re-equip; over-realm tech blocked', () => {
  const highWeapon = ALL_ITEMS.find((i) => i.equipSlot === 'weapon' && getRequiredRealmForItem(i) >= 5);
  assert.ok(highWeapon);
  const ctx = makeCtx(1, 1);
  const pLegacy: PlayerState = {
    ...ctx.player,
    equipped: { ...ctx.player.equipped, weapon: highWeapon.id },
    inventory: addItemToInventory(ctx.player, highWeapon.id, 1).inventory,
  };
  const mig = validateAndMigrateEquippedGear(pLegacy);
  assert.equal(mig.player.equipped.weapon, highWeapon.id, 'Legacy equipped gear must be preserved on load');
  assert.ok(mig.legacyNotices.some((n) => n.slot === 'weapon' && n.itemId === highWeapon.id));

  const unEq = unequipItemFromSlotAction({ ...ctx, player: mig.player }, 'weapon');
  assert.equal(unEq.ok, true);
  const reEq = equipItemToSlotAction(unEq.ctx, highWeapon.id, 'weapon');
  assert.equal(reEq.ok, false, 'Re-equipping over-realm gear after unequip must be blocked');
  assert.equal(canEquipItem(unEq.ctx.player, highWeapon).ok, false);

  const highTech = ALL_TECHNIQUES.find((t) => getRequiredRealmForItem(t) >= 4);
  assert.ok(highTech);
  assert.equal(canLearnTechnique(ctx.player, highTech).ok, false);

  const cmp = compareEquipmentCandidates(ctx.player, highWeapon.id);
  assert.ok(cmp && cmp.recommended === false, 'Auto-equip must never recommend over-realm equipment');
});

// 8. Combat Stat Scaling Sanity Check across Realms 0..9
test('A15: Equipment weapon ATK and effective stats scale cleanly without anomalies across realms 0..9', () => {
  let prevMaxAtk = 0;
  for (let r = 0; r <= 9; r++) {
    const weapons = ALL_ITEMS.filter((i) => i.equipSlot === 'weapon' && getRequiredRealmForItem(i) === r);
    assert.ok(weapons.length > 0, `Realm ${r} must have at least 1 weapon`);
    const maxAtk = Math.max(...weapons.map((w) => w.statBonus?.atk ?? 0));
    assert.ok(maxAtk >= prevMaxAtk, `Realm ${r} max weapon ATK (${maxAtk}) should not drop below realm ${r - 1} (${prevMaxAtk})`);
    prevMaxAtk = maxAtk;

    const ctx = makeCtx(r, 5);
    const eff = getEffectiveStats(ctx.player);
    assert.ok(Number.isFinite(eff.maxHp) && eff.maxHp > 0);
    assert.ok(Number.isFinite(eff.atk) && eff.atk > 0);
    assert.ok(Number.isFinite(eff.def) && eff.def >= 0);
  }
});

console.log(`\nPost-Reforge Audit Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
