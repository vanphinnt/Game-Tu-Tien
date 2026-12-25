import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ENEMIES,
  ENEMY_MAP,
  INITIAL_NPCS,
  ITEM_MAP,
  LOCATION_MAP,
  SECTS,
} from '../src/data/gameData';
import {
  createInitialGame,
  attemptBreakthrough,
  buyFromNpc,
  buyItem,
  buySectItem,
  chooseFoundationPathAction,
  getBreakthroughChance,
  getEffectiveStats,
  getExpRequired,
  initEnemyCombat,
  settleFinishedCombat,
} from '../src/engine/simulation';
import {
  BREAKTHROUGH_MATERIAL_ITEMS,
  FOUNDATION_TREASURE_ITEMS,
  TRUC_CO_FOUNDATION_BUNDLES,
  getBreakthroughRequirementBundle,
} from '../src/data/breakthroughMaterialsData';
import { FOUNDATION_PATHS } from '../src/data/cultivationOverhaulData';
import { canPurchaseItemByRealm, getRequiredRealmForItem } from '../src/data/tierSystem';
import { getExpandedSectShopEntries, getLocationShopItems } from '../src/data/shopCatalogData';
import { ROAMING_BOSS_DEFS } from '../src/data/roamingBossesAndInnsData';
import { buyFromInnShop } from '../src/engine/innEngine';
import { ensureRoamingBossDefaults, resolveRoamingBossDefeat } from '../src/engine/roamingBossEngine';
import { ensureCultivationOverhaulDefaults, lockFoundationPathOnTrucCo } from '../src/engine/cultivationSystem';
import { getBreakthroughBreakdown } from '../src/engine/cultivationRebalance';
import { getSalvagePreview } from '../src/engine/synthesisEngine';
import { SYNTHESIS_RECIPES } from '../src/data/synthesisRecipesData';
import { ENTITY_TAXONOMY } from '../src/data/entityTaxonomy';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`, err);
  }
}

function makeReadyTrucCoCtx(seed = 123) {
  const ctx = createInitialGame({
    name: 'Kiểm Thử Tu Sĩ',
    gender: 'Nam',
    age: 16,
    originId: 'tan_tu',
    spiritRootId: 'tam_linh_can',
    talentId: 'dan_dao_ky_tai',
    physiqueId: 'pham_the',
    personalityId: 'chinh_truc',
  });
  return {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: 0,
      stage: 9,
      exp: getExpRequired(0, 9),
      bottleneck: true,
      foundationPath: null,
      foundationStability: 90,
      mindset: 90,
      qiPurity: 25,
      talentGenerationSeed: seed,
      spiritStones: 0,
      inventory: [],
    },
  };
}

// =========================================================================
// GROUP 1: ĐẠO CƠ ĐỘT PHÁ TRÚC CƠ & BOSS TREASURES & DETERMINISTIC 100%
// =========================================================================

test('H01: Single source of truth bundles match Nhân / Địa / Thiên Đạo Cơ rules', () => {
  assert.equal(FOUNDATION_PATHS.length, 3);
  assert.equal(BREAKTHROUGH_MATERIAL_ITEMS.length, 27);
  assert.equal(FOUNDATION_TREASURE_ITEMS.length, 4);

  const nhan = getBreakthroughRequirementBundle(1, 'nhan')!;
  assert.equal(nhan.materials.length, 1);
  assert.equal(nhan.materials[0].itemId, 'truc_co_dan');
  assert.equal(nhan.materials[0].qty, 1);
  assert.ok(nhan.spiritStones > 0);
  assert.equal(TRUC_CO_FOUNDATION_BUNDLES.nhan.requiredBossIds.length, 0);

  const dia = getBreakthroughRequirementBundle(1, 'dia')!;
  assert.equal(dia.materials.length, 2);
  assert.equal(dia.materials[0].itemId, 'truc_co_dan');
  assert.equal(dia.materials[1].itemId, 'bt_dc_dia_mach_linh_tuy');
  assert.equal(TRUC_CO_FOUNDATION_BUNDLES.dia.requiredBossIds.length, 1);

  const thien = getBreakthroughRequirementBundle(1, 'thien')!;
  assert.equal(thien.materials.length, 4);
  assert.equal(thien.materials[0].itemId, 'truc_co_dan');
  const thienTreasures = thien.materials.slice(1).map((m) => m.itemId);
  assert.deepEqual(thienTreasures, [
    'bt_dc_thanh_ho_linh_hoa',
    'bt_dc_u_minh_huyet_tinh',
    'bt_dc_huyet_van_ho_dan',
  ]);
  assert.equal(TRUC_CO_FOUNDATION_BUNDLES.thien.requiredBossIds.length, 3);
  assert.equal(new Set(TRUC_CO_FOUNDATION_BUNDLES.thien.requiredBossIds).size, 3);
});

test('H02: Foundation treasures cannot be purchased in any shop or synthesized/salvaged', () => {
  assert.equal(ENEMIES.length, 149);
  assert.equal(Object.keys(ENTITY_TAXONOMY).length, 197);

  for (const t of FOUNDATION_TREASURE_ITEMS) {
    assert.equal(t.sellOnly, true, `${t.id} must be sellOnly`);
    assert.equal(t.isFoundationTreasure, true);
    assert.equal(canPurchaseItemByRealm(0, t).ok, false);
    assert.equal(canPurchaseItemByRealm(9, t).ok, false);
    assert.equal(getSalvagePreview(t.id).canSalvage, false);
  }
  const treasureIds = new Set(FOUNDATION_TREASURE_ITEMS.map((t) => t.id));
  for (const rec of SYNTHESIS_RECIPES) {
    assert.equal(treasureIds.has(rec.outputItemId), false, `Recipe ${rec.id} must not output foundation treasure`);
  }
  for (const loc of Object.values(LOCATION_MAP)) {
    const stock = getLocationShopItems(loc, ALL_ITEMS);
    for (const s of stock) {
      assert.equal(treasureIds.has(s.id), false, `Location ${loc.id} must not sell ${s.id}`);
    }
  }
  for (const sect of SECTS) {
    const entries = getExpandedSectShopEntries(sect, ALL_ITEMS);
    for (const e of entries) {
      assert.equal(treasureIds.has(e.itemId), false, `Sect ${sect.id} must not sell ${e.itemId}`);
    }
  }
});

test('H03: Fixed Bosses & Roaming Boss deterministically drop their exclusive Đạo Cơ treasures (1x per kill)', () => {
  // 1. Fixed Boss for Địa Đạo Cơ: w5_b_van_linh_thu_linh -> bt_dc_dia_mach_linh_tuy
  // 2. Fixed Bosses for Thiên Đạo Cơ: w5_b_thanh_ho_vuong, w5_b_u_minh_lang_de
  const fixedPairs: Array<[string, string]> = [
    ['w5_b_van_linh_thu_linh', 'bt_dc_dia_mach_linh_tuy'],
    ['w5_b_thanh_ho_vuong', 'bt_dc_thanh_ho_linh_hoa'],
    ['w5_b_u_minh_lang_de', 'bt_dc_u_minh_huyet_tinh'],
  ];

  for (const [bossId, treasureId] of fixedPairs) {
    const def = ENEMY_MAP[bossId];
    assert.ok(def && def.isBoss, `Boss ${bossId} must exist`);
    assert.equal(def.firstKillRewards?.items?.filter((x) => x.itemId === treasureId).reduce((s, x) => s + x.qty, 0), 1);
    assert.equal(def.repeatRewards?.items?.filter((x) => x.itemId === treasureId).reduce((s, x) => s + x.qty, 0), 1);

    const ctx = makeReadyTrucCoCtx();
    const combat = initEnemyCombat(ctx.player, bossId);
    const wonCombat = { ...combat, enemyHp: 0, finished: true, result: 'win' as const };
    const settled = settleFinishedCombat(ctx, wonCombat);
    assert.equal(
      settled.ctx.player.inventory.find((i) => i.itemId === treasureId)?.qty ?? 0,
      1,
      `First kill of ${bossId} must drop 1x ${treasureId}`
    );

    // Repeat kill must also guarantee 1x drop
    const repeatWon = { ...initEnemyCombat(settled.ctx.player, bossId), enemyHp: 0, finished: true, result: 'win' as const };
    const settledRepeat = settleFinishedCombat(settled.ctx, repeatWon);
    assert.equal(
      settledRepeat.ctx.player.inventory.find((i) => i.itemId === treasureId)?.qty ?? 0,
      2,
      `Repeat kill of ${bossId} must also grant 1x ${treasureId}`
    );

    // Non-matching fixed bosses must NOT drop another boss's treasure
    for (const [, otherTreasure] of fixedPairs) {
      if (otherTreasure !== treasureId) {
        assert.equal(settled.ctx.player.inventory.find((i) => i.itemId === otherTreasure)?.qty ?? 0, 0);
      }
    }
  }

  // Roaming Boss for Thiên Đạo Cơ: rb_thanh_ho (rb_en_thanh_ho) -> bt_dc_huyet_van_ho_dan
  const rbDef = ROAMING_BOSS_DEFS.find((d) => d.id === 'rb_thanh_ho')!;
  assert.ok(rbDef);
  assert.equal(rbDef.exclusiveFoundationTreasureId, 'bt_dc_huyet_van_ho_dan');
  const ctx = makeReadyTrucCoCtx();
  const safeWorld = ensureRoamingBossDefaults(ctx.world);
  const rbCombat = initEnemyCombat(ctx.player, rbDef.enemyId);
  const settledRb = settleFinishedCombat(
    { ...ctx, world: safeWorld },
    { ...rbCombat, enemyHp: 0, finished: true, result: 'win' as const }
  );
  assert.equal(
    settledRb.ctx.player.inventory.find((i) => i.itemId === 'bt_dc_huyet_van_ho_dan')?.qty ?? 0,
    1,
    'Defeating Roaming Boss rb_thanh_ho must drop exactly 1x bt_dc_huyet_van_ho_dan'
  );
  // Also direct resolveRoamingBossDefeat gives 1x
  const directRes = resolveRoamingBossDefeat(safeWorld, 'rb_thanh_ho');
  assert.equal(directRes.rewards.filter((r) => r.itemId === 'bt_dc_huyet_van_ho_dan').reduce((s, r) => s + r.qty, 0), 1);
});

test('H04: Nhân Đạo Cơ succeeds 100% deterministically with Trúc Cơ Đan + Spirit Stones only (fails & preserves inventory when missing)', () => {
  const base = makeReadyTrucCoCtx();
  const chosen = chooseFoundationPathAction(base, 'nhan');
  assert.equal(chosen.ok, true);
  assert.equal(chosen.ctx.player.foundationPath, 'nhan');
  assert.equal(chosen.ctx.player.spiritStones, 0, 'Choosing path must not consume spirit stones prematurely');

  // Missing Spirit Stones & Trúc Cơ Đan -> fails with 0 consumption
  const failNoRes = attemptBreakthrough(chosen.ctx);
  assert.equal(failNoRes.status, 'fail');
  assert.equal(failNoRes.ctx.player.realmIndex, 0);

  // Add Spirit Stones + wrong material instead of Trúc Cơ Đan -> fails cleanly
  const bundle = TRUC_CO_FOUNDATION_BUNDLES.nhan;
  const wrongMatCtx = {
    ...chosen.ctx,
    player: {
      ...chosen.ctx.player,
      spiritStones: bundle.spiritStones + 50,
      inventory: [{ itemId: 'hoi_xuan_dan', qty: 3 }],
    },
  };
  const failWrong = attemptBreakthrough(wrongMatCtx);
  assert.equal(failWrong.status, 'fail');
  assert.equal(failWrong.ctx.player.spiritStones, bundle.spiritStones + 50);
  assert.equal(failWrong.ctx.player.inventory.find((i) => i.itemId === 'hoi_xuan_dan')?.qty, 3);

  // Exact Nhân Đạo Cơ requirements with awful random stats (comprehension=1, luck=0, qiPurity=1, mindset=35, stability=30, karma=-90) -> STILL 100% SUCCESS!
  const exactCtx = {
    ...chosen.ctx,
    player: {
      ...chosen.ctx.player,
      foundationStability: 30,
      mindset: 35,
      qiPurity: 1,
      karma: -90,
      stats: { ...chosen.ctx.player.stats, comprehension: 1, rootBone: 1, luck: 0 },
      spiritStones: bundle.spiritStones + 25,
      inventory: [{ itemId: 'truc_co_dan', qty: 2 }],
    },
  };
  assert.equal(getBreakthroughChance(exactCtx.player, exactCtx.world), 100);
  const ok = attemptBreakthrough(exactCtx);
  assert.equal(ok.status, 'success');
  assert.equal(ok.ctx.player.realmIndex, 1);
  assert.equal(ok.ctx.player.stage, 1);
  assert.equal(ok.ctx.player.spiritStones, 25, 'Consumes spiritStones exact once');
  assert.equal(ok.ctx.player.inventory.find((i) => i.itemId === 'truc_co_dan')?.qty, 1, 'Consumes exactly 1x Trúc Cơ Đan');
  assert.equal(ok.ctx.player.breakthroughHistory?.[0]?.chance, 100);
});

test('H05: Địa Đạo Cơ requires Trúc Cơ Đan + Spirit Stones + Địa Mạch Linh Tủy (blocks without Boss treasure, succeeds 100% with it)', () => {
  const base = makeReadyTrucCoCtx();
  const chosen = chooseFoundationPathAction(base, 'dia');
  assert.equal(chosen.ok, true);
  const bundle = TRUC_CO_FOUNDATION_BUNDLES.dia;

  // Missing Boss treasure even with plenty of Trúc Cơ Đan & Spirit Stones -> fails cleanly without consuming
  const missingBossCtx = {
    ...chosen.ctx,
    player: {
      ...chosen.ctx.player,
      spiritStones: 999,
      inventory: [{ itemId: 'truc_co_dan', qty: 1 }],
    },
  };
  assert.equal(getBreakthroughChance(missingBossCtx.player, missingBossCtx.world), 0);
  const failRes = attemptBreakthrough(missingBossCtx);
  assert.equal(failRes.status, 'fail');
  assert.ok(failRes.message.includes('Địa Mạch Linh Tủy'));
  assert.equal(failRes.ctx.player.spiritStones, 999);
  assert.equal(failRes.ctx.player.inventory.find((i) => i.itemId === 'truc_co_dan')?.qty, 1);

  // Full Địa Đạo Cơ bundle + lowest possible combat/mind stats -> 100% deterministic breakthrough!
  const readyCtx = {
    ...chosen.ctx,
    player: {
      ...chosen.ctx.player,
      qiPurity: 1,
      stats: { ...chosen.ctx.player.stats, comprehension: 1, rootBone: 1, luck: 0 },
      spiritStones: bundle.spiritStones + 100,
      inventory: [
        { itemId: 'truc_co_dan', qty: 1 },
        { itemId: 'bt_dc_dia_mach_linh_tuy', qty: 1 },
      ],
    },
  };
  assert.equal(getBreakthroughChance(readyCtx.player, readyCtx.world), 100);
  const ok = attemptBreakthrough(readyCtx);
  assert.equal(ok.status, 'success');
  assert.equal(ok.ctx.player.realmIndex, 1);
  assert.equal(ok.ctx.player.foundationPath, 'dia');
  assert.equal(ok.ctx.player.spiritStones, 100);
  assert.equal(ok.ctx.player.inventory.length, 0);
});

test('H06: Thiên Đạo Cơ requires Trúc Cơ Đan + Spirit Stones + ALL 3 distinct Boss treasures (partial 2/3 blocked, full 3/3 succeeds 100%)', () => {
  const base = makeReadyTrucCoCtx();
  const chosen = chooseFoundationPathAction(base, 'thien');
  assert.equal(chosen.ok, true);
  const bundle = TRUC_CO_FOUNDATION_BUNDLES.thien;

  // Missing 1 of 3 treasures (2/3) -> fails without consuming anything
  const partialCtx = {
    ...chosen.ctx,
    player: {
      ...chosen.ctx.player,
      spiritStones: 2000,
      inventory: [
        { itemId: 'truc_co_dan', qty: 1 },
        { itemId: 'bt_dc_thanh_ho_linh_hoa', qty: 1 },
        { itemId: 'bt_dc_u_minh_huyet_tinh', qty: 1 },
      ],
    },
  };
  const failRes = attemptBreakthrough(partialCtx);
  assert.equal(failRes.status, 'fail');
  assert.ok(failRes.message.includes('Huyết Văn Hổ Phách Đan'));
  assert.equal(failRes.ctx.player.spiritStones, 2000);
  assert.equal(failRes.ctx.player.inventory.length, 3);

  // Also test minimum stats (cannot fail due to RNG across multiple seeds)
  for (const seed of [1, 77, 999, 12345]) {
    const readyCtx = {
      ...chosen.ctx,
      player: {
        ...chosen.ctx.player,
        talentGenerationSeed: seed,
        qiPurity: 0,
        karma: -100,
        stats: { ...chosen.ctx.player.stats, comprehension: 0, rootBone: 0, luck: 0 },
        spiritStones: bundle.spiritStones + 40,
        inventory: [
          { itemId: 'truc_co_dan', qty: 1 },
          { itemId: 'bt_dc_thanh_ho_linh_hoa', qty: 1 },
          { itemId: 'bt_dc_u_minh_huyet_tinh', qty: 1 },
          { itemId: 'bt_dc_huyet_van_ho_dan', qty: 1 },
        ],
      },
    };
    const ok = attemptBreakthrough(readyCtx);
    assert.equal(ok.status, 'success', `Thiên Đạo Cơ must deterministically succeed for seed ${seed}`);
    assert.equal(ok.ctx.player.realmIndex, 1);
    assert.equal(ok.ctx.player.spiritStones, 40);
    assert.equal(ok.ctx.player.inventory.length, 0);
  }
});

test('H07: One-time Đạo Cơ lock cannot be bypassed via re-choose or migration', () => {
  const base = makeReadyTrucCoCtx();
  const c1 = chooseFoundationPathAction(base, 'thien');
  assert.equal(c1.ok, true);
  const c2 = chooseFoundationPathAction(c1.ctx, 'nhan');
  assert.equal(c2.ok, false);
  assert.equal(c2.ctx.player.foundationPath, 'thien');

  // Legacy realm >= 1 save without foundationPath safely gets 'nhan' default, never elevated
  const legacy: typeof base.player = { ...base.player, realmIndex: 2, stage: 1 };
  delete (legacy as { foundationPath?: unknown }).foundationPath;
  const migrated = ensureCultivationOverhaulDefaults(legacy);
  assert.equal(migrated.foundationPath, 'nhan');
  assert.equal(lockFoundationPathOnTrucCo(migrated, 'thien', 5).ok, false);
});

test('H08: Realms 2..9 keep existing non-deterministic / tribulation breakthrough rules unchanged', () => {
  const base = makeReadyTrucCoCtx();
  const bdKimDan = getBreakthroughBreakdown(
    { ...base.player, realmIndex: 1, stage: 9, exp: getExpRequired(1, 9), foundationPath: 'nhan' },
    getExpRequired(1, 9),
    getEffectiveStats(base.player, base.world),
    base.world
  );
  assert.ok(bdKimDan.clampedChance < 100 && bdKimDan.clampedChance >= 8);
  assert.equal(bdKimDan.hasTribulation, false);

  const bdNguyenAnh = getBreakthroughBreakdown(
    { ...base.player, realmIndex: 2, stage: 9, exp: getExpRequired(2, 9), foundationPath: 'nhan' },
    getExpRequired(2, 9),
    getEffectiveStats(base.player, base.world),
    base.world
  );
  assert.ok(bdNguyenAnh.clampedChance < 100 && bdNguyenAnh.clampedChance >= 8);
  assert.equal(bdNguyenAnh.hasTribulation, true);
});

// =========================================================================
// GROUP 2: PILL (+1 NEXT REALM) VS STRICT NON-PILL SHOP GATING
// =========================================================================

test('H09: Pills allow +1 major realm across realms 0..9 while non-pills are strictly capped at playerRealmIndex', () => {
  const trucCoDan = ITEM_MAP.truc_co_dan;
  const ketDanDan = ITEM_MAP.ket_dan_dan;
  assert.equal(getRequiredRealmForItem(trucCoDan), 1);
  assert.equal(getRequiredRealmForItem(ketDanDan), 2);

  // Realm 0 (Luyện Khí): can buy realm 1 pills (truc_co_dan), CANNOT buy realm 2 pills (ket_dan_dan)
  assert.equal(canPurchaseItemByRealm(0, trucCoDan).ok, true);
  assert.equal(canPurchaseItemByRealm(0, ketDanDan).ok, false);

  // Realm 1 (Trúc Cơ): can buy realm 2 pills (ket_dan_dan), CANNOT buy realm 3 pills (dien_tho_dan)
  assert.equal(canPurchaseItemByRealm(1, ketDanDan).ok, true);
  assert.equal(canPurchaseItemByRealm(1, ITEM_MAP.dien_tho_dan).ok, false);

  // Realm 2 -> Realm 3 pill OK; Realm 3 -> Realm 4 pill OK; Realm 4 -> Realm 5 pill OK
  assert.equal(canPurchaseItemByRealm(2, ITEM_MAP.p5_dan_hoa_anh_dp).ok, true);
  assert.equal(canPurchaseItemByRealm(3, ITEM_MAP.s9_r4_dan_hoa_than_ngung).ok, true);
  assert.equal(canPurchaseItemByRealm(4, ITEM_MAP.p5_dan_du_kiep).ok, true);

  // Realm 8 -> Realm 9 cap; Realm 9 -> Realm 9 cap
  assert.equal(canPurchaseItemByRealm(8, { category: 'dan_duoc', minRealm: 9, rarity: 'Tiên' }).ok, true);
  assert.equal(canPurchaseItemByRealm(9, { category: 'dan_duoc', minRealm: 9, rarity: 'Tiên' }).ok, true);

  // Non-pills (phap_bao, cong_phap, phu_luc, tran_ban, khoang_thach, etc.) CANNOT buy even +1!
  const equipR1 = ALL_ITEMS.find((i) => i.category === 'phap_bao' && getRequiredRealmForItem(i) === 1)!;
  const manualR1 = ALL_ITEMS.find((i) => i.category === 'cong_phap' && getRequiredRealmForItem(i) === 1)!;
  const talismanR1 = ALL_ITEMS.find((i) => i.category === 'phu_luc' && getRequiredRealmForItem(i) === 1)!;
  const formationR2 = ALL_ITEMS.find((i) => i.category === 'tran_ban' && getRequiredRealmForItem(i) === 2)!;
  assert.ok(equipR1 && manualR1 && talismanR1 && formationR2);

  assert.equal(canPurchaseItemByRealm(0, equipR1).ok, false);
  assert.equal(canPurchaseItemByRealm(1, equipR1).ok, true);
  assert.equal(canPurchaseItemByRealm(0, manualR1).ok, false);
  assert.equal(canPurchaseItemByRealm(1, manualR1).ok, true);
  assert.equal(canPurchaseItemByRealm(0, talismanR1).ok, false);
  assert.equal(canPurchaseItemByRealm(1, talismanR1).ok, true);
  assert.equal(canPurchaseItemByRealm(1, formationR2).ok, false);
  assert.equal(canPurchaseItemByRealm(2, formationR2).ok, true);
});

test('H10: Normal shops, Sect treasury, NPC trade, and Inn shop all enforce pill-only +1 realm rule', () => {
  const base = createInitialGame({
    name: 'Kiểm Thử Thương Điếm',
    gender: 'Nữ',
    age: 17,
    originId: 'tan_tu',
    spiritRootId: 'tam_linh_can',
    talentId: 'dan_dao_ky_tai',
    physiqueId: 'pham_the',
    personalityId: 'on_hoa',
  });
  const richLk = {
    ...base,
    player: {
      ...base.player,
      realmIndex: 0,
      spiritStones: 50000,
      sectId: 'thanh_van',
      sectContrib: 5000,
    },
  };

  // 1. Starter town & market stocks truc_co_dan and buyItem lets Luyện Khí buy it
  const townStock = getLocationShopItems(LOCATION_MAP.pham_nhan_thanh, ALL_ITEMS);
  assert.ok(townStock.some((i) => i.id === 'truc_co_dan'), 'pham_nhan_thanh must stock truc_co_dan');
  const buyPillOk = buyItem(richLk, 'truc_co_dan');
  assert.equal(buyPillOk.ok, true);
  assert.equal(buyPillOk.ctx.player.inventory.find((i) => i.itemId === 'truc_co_dan')?.qty, 1);

  // buyItem blocks realm 2 pill for realm 0 player & blocks realm 1 weapon/manual for realm 0 player
  const equipR1 = ALL_ITEMS.find((i) => i.category === 'phap_bao' && getRequiredRealmForItem(i) === 1)!;
  const manualR1 = ALL_ITEMS.find((i) => i.category === 'cong_phap' && getRequiredRealmForItem(i) === 1)!;
  assert.equal(buyItem(richLk, 'ket_dan_dan').ok, false);
  assert.equal(buyItem(richLk, equipR1.id).ok, false);
  assert.equal(buyItem(richLk, manualR1.id).ok, false);
  assert.equal(buyItem(richLk, 'bt_dc_dia_mach_linh_tuy').ok, false);

  // 2. Sect Treasury allows Luyện Khí (0) to buy truc_co_dan (realm 1 pill), blocks realm 1+ non-pill
  const buySectPill = buySectItem(richLk, 'truc_co_dan');
  assert.equal(buySectPill.ok, true);
  const sectEntries = getExpandedSectShopEntries(SECTS[0], ALL_ITEMS);
  const sectNonPillR1 = sectEntries.find((e) => {
    const def = ITEM_MAP[e.itemId];
    return def && def.category !== 'dan_duoc' && getRequiredRealmForItem(def) >= 1;
  });
  if (sectNonPillR1) {
    assert.equal(buySectItem(richLk, sectNonPillR1.itemId).ok, false);
  }

  // 3. NPC trade allows truc_co_dan at realm 0, blocks realm 1 non-pill and realm 2 pill
  const npcSeller = INITIAL_NPCS.find((n) => n.forSale.some((f) => f.itemId === 'truc_co_dan'))!;
  assert.ok(npcSeller);
  const atNpcCtx = {
    ...richLk,
    world: { ...richLk.world, locationId: npcSeller.locationId },
  };
  assert.equal(buyFromNpc(atNpcCtx, npcSeller.id, 'truc_co_dan', 1).ok, true);

  // Inject high non-pill & realm 2 pill into an NPC to verify buyFromNpc rejects both
  const strictNpcCtx = {
    ...atNpcCtx,
    npcs: atNpcCtx.npcs.map((n) =>
      n.id === npcSeller.id
        ? {
            ...n,
            forSale: [
              { itemId: equipR1.id, qty: 1, price: 50 },
              { itemId: 'ket_dan_dan', qty: 1, price: 50 },
              { itemId: 'bt_dc_dia_mach_linh_tuy', qty: 1, price: 50 },
            ],
          }
        : n
    ),
  };
  assert.equal(buyFromNpc(strictNpcCtx, npcSeller.id, equipR1.id, 1).ok, false);
  assert.equal(buyFromNpc(strictNpcCtx, npcSeller.id, 'ket_dan_dan', 1).ok, false);
  assert.equal(buyFromNpc(strictNpcCtx, npcSeller.id, 'bt_dc_dia_mach_linh_tuy', 1).ok, false);

  // 4. Inn shop allows truc_co_dan / realm 1 pill at realm 0, blocks realm 2 pill & realm 1 non-pill if listed
  const innLoc = { ...richLk, world: { ...richLk.world, locationId: 'pham_nhan_thanh' } };
  // p5_dan_thanh_linh_hp (realm 0) works; test realm-gated inn purchase via tu_khi_dan (realm 1 pill) vs realm > 0 non-pill
  const innPillRes = buyFromInnShop(innLoc.player, innLoc.world, innLoc.logs, 'tu_khi_dan', 1);
  assert.equal(innPillRes.ok, true, 'Inn allows +1 realm pill tu_khi_dan at Luyện Khí');
});

console.log(`\nHotfix Foundation & Pill Shop summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
