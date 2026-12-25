import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ITEM_MAP,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import {
  CANONICAL_GRADE_META,
  CANONICAL_GRADE_ORDER,
  getDefaultMinRealmForGrade,
} from '../src/data/items/itemGradeConfig';
import {
  MAIN_QUALITY_ORDER,
  ORDINARY_QUALITY_ORDER,
  UNIFIED_QUALITY_META,
  getAllowedQualitiesForGrade,
  mapLegacyItemQualityToUnified,
  normalizeQualityForGrade,
} from '../src/data/items/itemQualityConfig';
import {
  computeEquipmentBonuses,
  computeItemStatBreakdown,
  tickActivePillBuffs,
} from '../src/engine/equipmentFoundation';
import { isEligibleForAutoEquip } from '../src/engine/equipmentScoring';
import {
  canActivateTalisman,
  canCastTechnique,
  canEquipItem,
  canLearnTechnique,
  canUsePill,
  getItemRealmRequirement,
} from '../src/engine/items/itemEligibility';
import {
  getEffectiveEnhanceCap,
  getEffectiveItemBaseStats,
  getEffectiveItemPrice,
  getItemGradeQualityBadge,
} from '../src/engine/items/itemStats';
import { evaluatePillConsumptionPlan } from '../src/engine/items/itemUsage';
import {
  computePillToxinGain,
  getPillBacklash,
} from '../src/engine/items/pillToxicity';
import {
  learnTechniqueManual,
  setSecretArtSlot,
  toggleSecondaryTechniqueSlot,
} from '../src/engine/items/techniqueManager';
import { getSkillMpCost } from '../src/engine/deepCrafting';
import {
  addItemToInventory,
  countItem,
  createInitialGame,
  equipItemToSlotAction,
  executePlayerCombatAction,
  getCultivationRatePerDay,
  initEnemyCombat,
  initTribulationCombat,
  pickAiPlayerCombatAction,
  sellItem,
  unequipItemFromSlotAction,
  useInventoryItem,
} from '../src/engine/simulation';
import {
  CURRENT_SCHEMA_VERSION,
  migrateSaveData,
} from '../src/engine/storage';
import type { ItemDef, PlayerState, SkillDef } from '../src/types/game';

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

function makeCtx(realmIndex = 0) {
  const ctx = createInitialGame({
    name: 'Kiểm Thử Hệ Thống',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'ngu_hanh_can',
    talentId: 'linh_khi_hoa_nhap',
    physiqueId: 'pham_the',
    personalityId: 'binh_tinh',
  });
  ctx.player.realmIndex = realmIndex;
  ctx.player.spiritStones = 100000;
  ctx.player.stats.rootBone = 40;
  ctx.player.stats.maxMp = 5000;
  ctx.player.stats.mp = 5000;
  ctx.player.stats.maxHp = 5000;
  ctx.player.stats.hp = 5000;
  return ctx;
}

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

// ============================================================================
// SR01. Registry & Module Architecture Integrity
// ============================================================================

test('SR01: Registry has zero duplicate IDs and 100% normalized grade/quality/flags', () => {
  const itemIds = new Set<string>();
  for (const it of ALL_ITEMS) {
    assert.equal(itemIds.has(it.id), false, `Duplicate item id: ${it.id}`);
    itemIds.add(it.id);

    assert.ok(it.grade && CANONICAL_GRADE_ORDER.includes(it.grade), `Missing/invalid grade on ${it.id}`);
    assert.ok(it.quality, `Missing quality on ${it.id}`);
    const allowedQ = getAllowedQualitiesForGrade(it.grade);
    assert.ok(
      allowedQ.includes(it.quality),
      `Item ${it.id} (${it.grade}) has invalid quality ${it.quality} (allowed: ${allowedQ.join(',')})`
    );
    assert.ok(
      typeof it.minRealm === 'number' && it.minRealm >= 0 && it.minRealm <= 9,
      `Invalid minRealm on ${it.id}: ${it.minRealm}`
    );
    assert.equal(typeof it.tradable, 'boolean', `Missing tradable flag on ${it.id}`);
    assert.equal(typeof it.craftable, 'boolean', `Missing craftable flag on ${it.id}`);
    assert.equal(typeof it.upgradable, 'boolean', `Missing upgradable flag on ${it.id}`);
    assert.equal(typeof it.isQuestItem, 'boolean', `Missing isQuestItem flag on ${it.id}`);
    assert.equal(it.statsPreScaled, true, `Expected statsPreScaled=true on ${it.id}`);
  }

  const techIds = new Set<string>();
  for (const t of ALL_TECHNIQUES) {
    assert.equal(techIds.has(t.id), false, `Duplicate technique id: ${t.id}`);
    techIds.add(t.id);
    assert.ok(t.grade && CANONICAL_GRADE_ORDER.includes(t.grade), `Invalid tech grade on ${t.id}`);
    assert.ok(t.quality && getAllowedQualitiesForGrade(t.grade).includes(t.quality), `Invalid tech quality on ${t.id}`);
    assert.ok(typeof t.minRealm === 'number' && t.minRealm >= 0 && t.minRealm <= 9);
    assert.ok(t.role === 'chu_tu' || t.role === 'phu_tu' || t.role === 'bi_thuat', `Missing role on ${t.id}`);
  }
});

test('SR01b: Layer dependency boundaries have zero circular back-edges (data -> engine/ui, items -> sim/ui)', () => {
  const root = process.cwd();
  for (const file of walkTsFiles(path.join(root, 'src/data'))) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      /from\s+['"][^'"]*\/(engine|components)\//.test(content),
      false,
      `Data layer ${file} must not import engine/components`
    );
  }
  for (const file of walkTsFiles(path.join(root, 'src/engine/items'))) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      /from\s+['"][^'"]*\/components\//.test(content),
      false,
      `Engine items module ${file} must not import UI components`
    );
    assert.equal(
      /from\s+['"][^'"]*simulation['"]/.test(content),
      false,
      `Engine items module ${file} must not import simulation.ts (no circular edge)`
    );
  }
});

// ============================================================================
// SR02. Strict Grade <-> Quality Separation
// ============================================================================

test('SR02: Grade and Quality are strictly separated across Phàm vs Hoàng..Tiên', () => {
  assert.deepEqual(ORDINARY_QUALITY_ORDER, ['ordinary', 'refined']);
  assert.deepEqual(MAIN_QUALITY_ORDER, ['low', 'mid', 'high', 'extreme']);

  // Pham normalizes ordinary/refined; never mixes with main qualities
  assert.equal(normalizeQualityForGrade('pham', 'low'), 'ordinary');
  assert.equal(normalizeQualityForGrade('pham', 'mid'), 'ordinary');
  assert.equal(normalizeQualityForGrade('pham', 'high'), 'refined');
  assert.equal(normalizeQualityForGrade('pham', 'extreme'), 'refined');

  // Hoang..Tien normalize low/mid/high/extreme
  for (const g of ['hoang', 'huyen', 'dia', 'thien', 'tien'] as const) {
    assert.equal(normalizeQualityForGrade(g, 'ordinary'), 'mid');
    assert.equal(normalizeQualityForGrade(g, 'refined'), 'high');
    assert.equal(normalizeQualityForGrade(g, 'extreme'), 'extreme');
  }

  // Legacy cuc_pham and hoan_my map to extreme (hoang..tien) with ZERO toxin
  assert.equal(mapLegacyItemQualityToUnified('cuc_pham', 'huyen'), 'extreme');
  assert.equal(mapLegacyItemQualityToUnified('hoan_my', 'dia'), 'extreme');
  assert.equal(UNIFIED_QUALITY_META.extreme.toxinMult, 0);

  // Unified badge displays separated [Phẩm giai · Phẩm chất]
  assert.ok(getItemGradeQualityBadge(ITEM_MAP.truc_co_dan).includes('·'));
  assert.equal(CANONICAL_GRADE_META.pham.defaultMinRealm, 0);
  assert.equal(getDefaultMinRealmForGrade('tien'), 8);
});

// ============================================================================
// SR03. 10 Realms Boundary Gating (Equip, Pills, Techniques, Talismans)
// ============================================================================

test('SR03: Equipment strict <= realmIndex, Pills <= +1 (blocked >= +2), Talismans <= +1 across all 10 realms (0..9)', () => {
  for (let r = 0; r <= 9; r++) {
    const ctx = makeCtx(r);
    ctx.player.stats.rootBone = 200; // bypass rootBone secondary constraint

    // Equipment check
    const exactEquip = ALL_ITEMS.find((i) => i.equipSlot && !i.reqElement && getItemRealmRequirement(i) === r);
    if (exactEquip) {
      assert.equal(canEquipItem(ctx.player, exactEquip).ok, true, `Realm ${r} should equip minRealm=${r} (${exactEquip.id})`);
    }
    const higherEquip = ALL_ITEMS.find((i) => i.equipSlot && getItemRealmRequirement(i) === r + 1);
    if (higherEquip) {
      assert.equal(canEquipItem(ctx.player, higherEquip).ok, false, `Realm ${r} must NOT equip minRealm=${r + 1}`);
    }

    // Pill check: +1 allowed, >= +2 blocked
    const pillPlus1: ItemDef = {
      id: `test_pill_r${r + 1}`,
      name: `Đan R${r + 1}`,
      category: 'dan_duoc',
      rarity: 'Huyền',
      grade: 'huyen',
      quality: 'mid',
      minRealm: Math.min(9, r + 1),
      price: 100,
      description: 'Test pill',
      consumable: { hp: 100 },
    };
    const pillPlus2: ItemDef = {
      ...pillPlus1,
      id: `test_pill_r${r + 2}`,
      minRealm: r + 2,
    };
    assert.equal(canUsePill(ctx.player, pillPlus1).ok, true, `Realm ${r} should allow <= +1 pill`);
    if (r + 2 <= 9) {
      assert.equal(canUsePill(ctx.player, pillPlus2).ok, false, `Realm ${r} must block +2 pill`);
      assert.equal(canUsePill(ctx.player, pillPlus2).code, 'over_realm_blocked');
    }

    // Talisman check: +1 allowed, >= +2 blocked
    const talPlus1: ItemDef = {
      id: `test_tal_r${r + 1}`,
      name: `Phù R${r + 1}`,
      category: 'phu_luc',
      rarity: 'Huyền',
      grade: 'huyen',
      quality: 'mid',
      minRealm: Math.min(9, r + 1),
      price: 100,
      description: 'Test tal',
      talismanMeta: { group: 'hoa', scope: 'combat', target: 'enemy', element: 'Hỏa', powerMult: 1.5 },
      consumable: { combatDmg: 200 },
    };
    const combat = initEnemyCombat(ctx.player, 'yeu_lang');
    assert.equal(canActivateTalisman(ctx.player, combat, talPlus1).ok, true, `Realm ${r} should allow <= +1 talisman`);
    if (r + 2 <= 9) {
      const talPlus2: ItemDef = { ...talPlus1, id: `test_tal_r${r + 2}`, minRealm: r + 2 };
      assert.equal(canActivateTalisman(ctx.player, combat, talPlus2).ok, false, `Realm ${r} must block +2 talisman`);
    }
  }
});

// ============================================================================
// SR04. Pill Toxicity, Extreme Quality (0 Toxin), Backlash, Anti-Spam & Auto-Combat
// ============================================================================

test('SR04: Extreme quality adds 0 toxin without clearing existing toxin; +1 triggers backlash even on extreme', () => {
  const ctx = makeCtx(0);
  ctx.player.pillToxin = 35;
  ctx.player.foundationStability = 90;
  ctx.player.pillCooldowns = {};

  // Same realm Hoàng pill (tu_khi_dan) vs +1 over-realm pill (truc_co_dan) vs Phàm pill (hoi_xuan_dan)
  const trucCoDan = ITEM_MAP.truc_co_dan; // minRealm: 1 (hoang)
  const tuKhiDan = ITEM_MAP.tu_khi_dan; // minRealm: 0 (hoang)
  const hoiXuan = ITEM_MAP.hoi_xuan_dan; // minRealm: 0 (pham)

  // Hoàng..Tiên extreme (cuc_pham) and hoan_my produce exact 0 toxin; Phàm refined < ordinary
  assert.ok(computePillToxinGain(ctx.player, tuKhiDan, 'trung_pham') > 0);
  assert.equal(computePillToxinGain(ctx.player, tuKhiDan, 'cuc_pham'), 0, 'Cực phẩm (Hoàng+) must produce 0 toxin');
  assert.equal(computePillToxinGain(ctx.player, tuKhiDan, 'hoan_my'), 0, 'Hoàn mỹ must produce 0 toxin');
  assert.equal(computePillToxinGain(ctx.player, trucCoDan, 'cuc_pham'), 0, '+1 Cực phẩm also produces 0 toxin');
  assert.ok(
    computePillToxinGain(ctx.player, hoiXuan, 'thuong_pham') <=
      computePillToxinGain(ctx.player, hoiXuan, 'ha_pham')
  );

  // Consume cuc_pham tu_khi_dan: pillToxin stays 35 (neither increases nor decreases!)
  ctx.player = addItemToInventory(ctx.player, 'tu_khi_dan', 1);
  ctx.player.pillQualityMap = { tu_khi_dan: { cuc_pham: 1 } };
  const useSame = useInventoryItem(ctx, 'tu_khi_dan', 'cuc_pham');
  assert.equal(useSame.ok, true, useSame.message);
  assert.equal(useSame.ctx.player.pillToxin, 35, 'Cực phẩm must NOT clear pre-existing pillToxin');

  // Over-realm +1 cuc_pham regular pill (bo_huyet_dan at realm 1) -> 0 toxin added, STILL suffers backlash & cultivation slowdown!
  let overCtx = makeCtx(1);
  overCtx.world.locationId = 'dong_phu';
  overCtx.player.pillToxin = 20;
  overCtx.player.stats.hp = 1000;
  overCtx.player.stats.maxHp = 1000;
  overCtx.player.stats.mp = 1000;
  overCtx.player.stats.maxMp = 1000;
  overCtx.player.foundationStability = 90;
  overCtx.player = addItemToInventory(overCtx.player, 'bo_huyet_dan', 1);
  overCtx.player.pillQualityMap = { bo_huyet_dan: { cuc_pham: 1 } };

  const boHuyetDan = ITEM_MAP.bo_huyet_dan;
  const expectedBacklash = getPillBacklash(overCtx.player, boHuyetDan);
  assert.notEqual(expectedBacklash.severity, 'none');

  // Breakthrough aid pill (truc_co_dan) has 0 toxin and 0 backlash
  assert.equal(getPillBacklash(makeCtx(0).player, trucCoDan).severity, 'none');

  const overRes = useInventoryItem(overCtx, 'bo_huyet_dan', 'cuc_pham');
  assert.equal(overRes.ok, true);
  assert.equal(overRes.ctx.player.pillToxin, 20, '+1 cuc_pham pill adds 0 toxin');
  assert.ok(overRes.ctx.player.stats.hp < 1000, 'Over-realm pill backlash must reduce HP even on cuc_pham');
  assert.ok((overRes.ctx.player.foundationStability ?? 90) < 90, 'Over-realm pill backlash must reduce foundationStability');
  assert.ok((overRes.ctx.player.overRealmPillSlowdownDays ?? 0) > 0, 'Over-realm pill must apply cultivation slowdown days');
  assert.ok((overRes.ctx.player.overRealmPillSlowdownPct ?? 0) > 0);

  // Slowdown lowers daily cultivation rate, then clears after days pass
  const baseRate = getCultivationRatePerDay(overCtx.player, overCtx.world);
  const slowedRate = getCultivationRatePerDay(overRes.ctx.player, overRes.ctx.world);
  assert.ok(slowedRate < baseRate, `Expected slowedRate (${slowedRate}) < baseRate (${baseRate})`);

  const ticked = tickActivePillBuffs(overRes.ctx.player, 20);
  assert.equal(ticked.overRealmPillSlowdownDays ?? 0, 0);
  assert.equal(ticked.overRealmPillSlowdownPct ?? 0, 0);
});

test('SR04b: Failed pill use deducts 0 pills and adds 0 toxin; Auto Combat skips +1 pills unless opted in', () => {
  const ctx = makeCtx(0);
  const ketDanDan = ITEM_MAP.ket_dan_dan; // minRealm: 2 (+2 over Realm 0!)
  assert.equal(getItemRealmRequirement(ketDanDan), 2);
  ctx.player = addItemToInventory(ctx.player, 'ket_dan_dan', 2);
  ctx.player.pillToxin = 15;

  const failRes = useInventoryItem(ctx, 'ket_dan_dan');
  assert.equal(failRes.ok, false);
  assert.equal(countItem(failRes.ctx.player, 'ket_dan_dan'), 2, 'Blocked pill use must consume 0 pills');
  assert.equal(failRes.ctx.player.pillToxin, 15, 'Blocked pill use must add 0 toxin');

  // Auto-combat check: Realm 0 low HP with only a Realm-1 healing pill in bag
  const r1HealPill = ALL_ITEMS.find(
    (i) => i.category === 'dan_duoc' && getItemRealmRequirement(i) === 1 && (i.consumable?.hp ?? 0) > 0
  );
  if (r1HealPill) {
    const aiCtx = makeCtx(0);
    aiCtx.player.stats.hp = 100;
    aiCtx.player = addItemToInventory(aiCtx.player, r1HealPill.id, 1);
    aiCtx.player.combatAutoOverRealmPill = false;
    const combat = initEnemyCombat(aiCtx.player, 'yeu_lang');

    const choiceNoOptIn = pickAiPlayerCombatAction(combat, aiCtx.player);
    assert.notEqual(
      choiceNoOptIn.kind === 'item' ? choiceNoOptIn.itemId : null,
      r1HealPill.id,
      'Auto-combat must skip +1 over-realm pill by default'
    );

    aiCtx.player.combatAutoOverRealmPill = true;
    const choiceOptIn = pickAiPlayerCombatAction(combat, aiCtx.player);
    assert.equal(
      choiceOptIn.kind === 'item' ? choiceOptIn.itemId : null,
      r1HealPill.id,
      'Auto-combat may use +1 pill when combatAutoOverRealmPill is enabled'
    );
  }
});

// ============================================================================
// SR05. Technique Separation (Learn / Equip / Cast Overdrive) & Talismans
// ============================================================================

test('SR05: Technique Learn/Equip strict, Overdrive (+1 = 3.0x MP, >=+2 blocked, insufficient MP = 0 loss)', () => {
  const ctx = makeCtx(0);
  // Realm 2 technique cannot be learned at Realm 0
  const r2Tech = ALL_TECHNIQUES.find((t) => getItemRealmRequirement(t) >= 2 && t.skills.length > 0)!;
  assert.ok(r2Tech);
  assert.equal(canLearnTechnique(ctx.player, r2Tech).ok, false);

  // Realm 0 learns a Realm 1 technique -> cannot learn at Realm 0
  const r1Tech = ALL_TECHNIQUES.find((t) => getItemRealmRequirement(t) === 1 && t.skills.length > 0)!;
  assert.ok(r1Tech);
  assert.equal(canLearnTechnique(ctx.player, r1Tech).ok, false);
  assert.equal(learnTechniqueManual(ctx.player, r1Tech.id).ok, false);

  // Equip secondary max = 2 & secret_art role guard
  const r0Ctx = makeCtx(4);
  const learnableR0To4 = ALL_TECHNIQUES.filter(
    (t) =>
      getItemRealmRequirement(t) <= 4 &&
      t.role !== 'bi_thuat' &&
      !r0Ctx.player.knownTechniqueIds.includes(t.id)
  );
  for (const t of learnableR0To4.slice(0, 4)) {
    const lr = learnTechniqueManual(r0Ctx.player, t.id);
    if (lr.ok) r0Ctx.player = lr.player;
  }
  const nonPrimaryNonConflict = r0Ctx.player.knownTechniqueIds.filter((id) => {
    const t = TECHNIQUE_MAP[id];
    const main = TECHNIQUE_MAP[r0Ctx.player.activeTechniqueId];
    return id !== r0Ctx.player.activeTechniqueId && t && t.role !== 'bi_thuat' && (!t.conflictGroup || t.conflictGroup !== main?.conflictGroup);
  });
  if (nonPrimaryNonConflict.length >= 3) {
    let p = r0Ctx.player;
    const s1 = toggleSecondaryTechniqueSlot(p, nonPrimaryNonConflict[0]);
    assert.equal(s1.ok, true);
    p = s1.player;
    const s2 = toggleSecondaryTechniqueSlot(p, nonPrimaryNonConflict[1]);
    assert.equal(s2.ok, true);
    p = s2.player;
    const s3 = toggleSecondaryTechniqueSlot(p, nonPrimaryNonConflict[2]);
    assert.equal(s3.ok, false, 'Max 2 secondary techniques');
  }

  // Test non-secret-art cannot go into secret_art slot
  assert.equal(setSecretArtSlot(r0Ctx.player, r0Ctx.player.activeTechniqueId).ok, false);

  // Overdrive combat cast: skill with minRealm = player.realmIndex + 1 costs 3.0x MP
  const cCtx = makeCtx(1);
  const testSkill: SkillDef = {
    id: 'test_overdrive_skill',
    name: 'Lăng Tiêu Kiếm Quyết',
    description: 'Overdrive test skill',
    type: 'attack',
    mpCost: 20,
    cooldown: 2,
    powerMult: 1.5,
    minRealm: 2, // +1 over Realm 1
  };
  const baseMp = getSkillMpCost(cCtx.player, testSkill);
  const combat = initEnemyCombat(cCtx.player, 'yeu_lang');

  // Enough for 1x MP, NOT enough for 3.0x MP -> blocked with 0 MP/turn/cooldown loss!
  const lowMpPlayer: PlayerState = {
    ...cCtx.player,
    stats: { ...cCtx.player.stats, mp: baseMp * 2 },
  };
  const checkLow = canCastTechnique(lowMpPlayer, combat, testSkill, baseMp);
  assert.equal(checkLow.ok, false);
  assert.equal(checkLow.isOverdrive, true);
  assert.equal(checkLow.effectiveMpCost, Math.ceil(baseMp * 3));

  const failedAction = executePlayerCombatAction(combat, lowMpPlayer, {
    kind: 'skill',
    skill: testSkill,
  });
  assert.equal(failedAction.player.stats.mp, baseMp * 2, 'Blocked overdrive skill must consume 0 MP');
  assert.equal(failedAction.combat.isPlayerTurn, true, 'Blocked overdrive skill must not consume turn');
  assert.equal(failedAction.combat.playerCooldowns?.[testSkill.id] ?? 0, 0);

  // Enough for 3.0x MP -> casts and deducts 3.0x MP (compared against identical 1.0x same-realm skill)
  const fullMpPlayer: PlayerState = {
    ...cCtx.player,
    stats: { ...cCtx.player.stats, mp: 1000 },
  };
  const sameRealmSkill: SkillDef = { ...testSkill, id: 'test_same_skill', minRealm: 1 };
  const checkSame = canCastTechnique(fullMpPlayer, combat, sameRealmSkill, baseMp);
  assert.equal(checkSame.isOverdrive, false);
  assert.equal(checkSame.effectiveMpCost, baseMp);
  const sameAction = executePlayerCombatAction(combat, fullMpPlayer, {
    kind: 'skill',
    skill: sameRealmSkill,
  });

  const checkOk = canCastTechnique(fullMpPlayer, combat, testSkill, baseMp);
  assert.equal(checkOk.ok, true);
  assert.equal(checkOk.mpMultiplier, 3.0);
  const okAction = executePlayerCombatAction(combat, fullMpPlayer, {
    kind: 'skill',
    skill: testSkill,
  });
  assert.equal(
    sameAction.player.stats.mp - okAction.player.stats.mp,
    checkOk.effectiveMpCost - checkSame.effectiveMpCost,
    'Overdrive skill must consume exact 3.0x MP delta vs 1.0x same-realm skill'
  );
  assert.ok(okAction.combat.logs.some((l) => l.text.includes('×3.0')));

  // >= +2 skill hard blocked
  const skillPlus2: SkillDef = { ...testSkill, id: 'test_blocked_skill', minRealm: 3 };
  assert.equal(canCastTechnique(fullMpPlayer, combat, skillPlus2, baseMp).ok, false);
});

test('SR05b: Talismans allow +1 (0 MP for spirit-stone mobility, >0 MP for elemental); Tribulation blocks flee', () => {
  const ctx = makeCtx(0);
  const combat = initEnemyCombat(ctx.player, 'yeu_lang');

  // Realm 1 offensive talisman (p5_phu_loi_kích: group='loi', minRealm=1) -> +1 requires MP channeling
  const lightningTal = ITEM_MAP.p5_phu_loi_kích;
  assert.equal(getItemRealmRequirement(lightningTal), 1);
  const checkNoMp = canActivateTalisman(
    { ...ctx.player, stats: { ...ctx.player.stats, mp: 0 } },
    combat,
    lightningTal
  );
  assert.equal(checkNoMp.ok, false, 'Over-realm +1 elemental talisman must require channeling MP');
  assert.ok(checkNoMp.mpCost > 0);

  const checkWithMp = canActivateTalisman(ctx.player, combat, lightningTal);
  assert.equal(checkWithMp.ok, true);
  assert.ok(checkWithMp.mpCost > 0);

  // Pre-charged spirit-stone mobility talisman (toc_hanh) -> 0 MP even at +1
  const mobilityPlus1: ItemDef = {
    ...ITEM_MAP.p5_phu_than_hanh,
    minRealm: 1,
  };
  const mobCheck = canActivateTalisman(
    { ...ctx.player, stats: { ...ctx.player.stats, mp: 0 } },
    combat,
    mobilityPlus1
  );
  assert.equal(mobCheck.ok, true);
  assert.equal(mobCheck.usesSpiritStonePower, true);
  assert.equal(mobCheck.mpCost, 0);

  // Tribulation blocks pure flee talisman
  const tribCombat = initTribulationCombat(ctx.player);
  const tribFlee = canActivateTalisman(ctx.player, tribCombat, ITEM_MAP.p5_phu_than_hanh);
  assert.equal(tribFlee.ok, false);
});

// ============================================================================
// SR06. Equipment Breakdown Parity, Auto-Equip & Quest Lock
// ============================================================================

test('SR06: 1:1 parity between computeItemStatBreakdown and computeEquipmentBonuses, AutoEquip & Quest Lock', () => {
  const ctx = makeCtx(4);
  const eqItems = ALL_ITEMS.filter(
    (i) => i.equipSlot && i.statBonus && getItemRealmRequirement(i) <= 4
  ).slice(0, 6);

  for (const item of eqItems) {
    const slot = item.equipSlot!;
    const p: PlayerState = {
      ...ctx.player,
      equipped: { [slot]: item.id },
      equipmentStates: {
        [slot]: {
          enhanceLevel: 3,
          refineLevel: 2,
          durability: 90,
          maxDurability: 100,
          socketedStoneId: 'da_cong_kich_ha',
          appraised: true,
          hiddenAffixIds: ['aff_thien_co'],
        },
      },
    };
    const breakdown = computeItemStatBreakdown(item, p.equipmentStates?.[slot]);
    const totalBonuses = computeEquipmentBonuses(p);
    assert.ok(breakdown.length > 0, `Expected non-empty breakdown for ${item.id}`);

    for (const row of breakdown) {
      assert.equal(
        row.total,
        totalBonuses.stats[row.key] ?? 0,
        `Stat ${row.key} mismatch on ${item.id}: breakdown=${row.total} vs bonuses=${totalBonuses.stats[row.key] ?? 0}`
      );
    }

    // No double-multiplication on default stats
    assert.deepEqual(getEffectiveItemBaseStats(item), { ...item.statBonus });
    // Quality override scaling differs sensibly for non-pham high vs extreme
    if (item.grade !== 'pham' && item.statBonus?.atk) {
      const lowStats = getEffectiveItemBaseStats(item, 'low');
      const extStats = getEffectiveItemBaseStats(item, 'extreme');
      assert.ok((extStats.atk ?? 0) >= (lowStats.atk ?? 0));
      assert.ok(getEffectiveItemPrice(item, 'extreme') > getEffectiveItemPrice(item, 'low'));
      assert.ok(getEffectiveEnhanceCap(item) >= 4);
    }
  }

  // Auto-equip rejects over-realm items & protects heirloom items
  const r0 = makeCtx(0);
  const r2Armor = ALL_ITEMS.find((i) => i.equipSlot === 'armor' && getItemRealmRequirement(i) >= 2)!;
  assert.equal(isEligibleForAutoEquip(r0.player, r2Armor).eligible, false);

  // Quest lock blocks selling
  const qItem: ItemDef = {
    id: 'quest_test_jade',
    name: 'Ngọc Bội Nhiệm Vụ',
    category: 'di_vat',
    rarity: 'Hoàng',
    grade: 'hoang',
    quality: 'mid',
    minRealm: 0,
    price: 50,
    description: 'Quest item',
    isQuestItem: true,
  };
  ITEM_MAP[qItem.id] = qItem;
  try {
    const qCtx = makeCtx(0);
    qCtx.player = addItemToInventory(qCtx.player, qItem.id, 1);
    const stonesBefore = qCtx.player.spiritStones;
    const sellRes = sellItem(qCtx, qItem.id, 1);
    assert.equal(countItem(sellRes.ctx.player, qItem.id), 1, 'Quest item must NOT be sold');
    assert.equal(sellRes.ctx.player.spiritStones, stonesBefore);
  } finally {
    delete ITEM_MAP[qItem.id];
  }
});

// ============================================================================
// SR07. Save Migration & Legacy Equipped Preservation (CURRENT_SCHEMA_VERSION = 5)
// ============================================================================

test('SR07: Save migration keeps v5, preserves legacy over-realm equipped gear + bonuses idempotently, and locks re-equip on unequip', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const base = makeCtx(0);
  const overRealmWeapon = ALL_ITEMS.find(
    (i) => i.equipSlot === 'weapon' && getItemRealmRequirement(i) >= 2 && (i.statBonus?.atk ?? 0) > 0
  )!;
  assert.ok(overRealmWeapon);

  const legacySave = {
    ...base,
    version: 4,
    schemaVersion: 4,
    savedAt: new Date().toISOString(),
    player: {
      ...addItemToInventory(base.player, overRealmWeapon.id, 1),
      realmIndex: 0,
      equipped: { weapon: overRealmWeapon.id },
    },
  };

  const migrated1 = migrateSaveData(legacySave);
  assert.equal(migrated1.schemaVersion, 5);
  assert.equal(migrated1.player.equipped.weapon, overRealmWeapon.id, 'Legacy equipped weapon must remain equipped');
  assert.ok(
    (migrated1.player.legacyEquippedNotices ?? []).some(
      (n) => n.slot === 'weapon' && n.itemId === overRealmWeapon.id
    ),
    'Legacy equipped notice must be recorded'
  );

  // Bonuses still apply while equipped
  const bonuses = computeEquipmentBonuses(migrated1.player);
  assert.ok((bonuses.stats.atk ?? 0) > 0, 'Preserved legacy item must keep granting stats');

  // Strict idempotency
  const migrated2 = migrateSaveData(migrated1);
  assert.deepEqual(
    migrated2.player.legacyEquippedNotices,
    migrated1.player.legacyEquippedNotices
  );

  // Unequip removes item cleanly, clears legacy notice, and blocks re-equip until reaching realm!
  const unequipRes = unequipItemFromSlotAction(migrated1, 'weapon');
  assert.equal(unequipRes.ctx.player.equipped.weapon, undefined);
  assert.equal((unequipRes.ctx.player.legacyEquippedNotices ?? []).length, 0);
  assert.equal(countItem(unequipRes.ctx.player, overRealmWeapon.id), 1);

  const reEquipRes = equipItemToSlotAction(unequipRes.ctx, overRealmWeapon.id, 'weapon');
  assert.equal(reEquipRes.ok, false, 'Re-equipping unequipped over-realm gear must be blocked');
  assert.equal(reEquipRes.ctx.player.equipped.weapon, undefined);

  // evaluatePillConsumptionPlan sanity check
  const plan = evaluatePillConsumptionPlan(base.player, ITEM_MAP.tu_khi_dan, {
    chosenQuality: 'cuc_pham',
  });
  assert.equal(plan.ok, true);
  assert.equal(plan.toxinGain, 0);
});

console.log(`\nSystem Reforge summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
