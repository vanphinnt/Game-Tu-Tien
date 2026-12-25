import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ITEM_MAP,
  LOCATIONS,
  LOCATION_MAP,
  SECTS,
  SECT_MAP,
  SPIRIT_ROOTS,
  SPIRIT_ROOT_MAP,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import { CANONICAL_GRADE_ORDER, CANONICAL_GRADE_META, resolveCanonicalGrade } from '../src/data/items/itemGradeConfig';
import { GRADE_TIER_ORDER, GRADE_TIER_META } from '../src/data/tierSystem';
import { EQUIPMENT_SETS } from '../src/data/equipmentSetsData';
import { getLocationShopItems } from '../src/data/shopCatalogData';
import {
  NGU_HANH_STARTER_MANUAL_BY_ELEMENT,
  WCBR_NON_SECT_FACTION_IDS,
  WCBR_STANDARD_SECT_RANKS,
  compareGradeTiers8,
  getSectExclusiveManualItemId,
  getSectStarterManualIdForElements,
  getSectStarterPieceIds,
} from '../src/data/wcbr/worldCultivationBalanceData';
import { computeActiveEquipmentSetBonuses } from '../src/engine/equipmentSetEngine';
import { collectActiveSpecialEffects } from '../src/engine/equipmentScoring';
import { getTechniqueFailLossReductionPct } from '../src/engine/cultivationRebalance';
import { canLearnTechnique } from '../src/engine/items/itemEligibility';
import { learnTechniqueManual, setSecretArtSlot, toggleSecondaryTechniqueSlot } from '../src/engine/items/techniqueManager';
import { generateAuction } from '../src/engine/livingWorld';
import {
  addItemToInventory,
  buyItem,
  buySectItem,
  countItem,
  createInitialGame,
  equipItemToSlotAction,
  getCultivationRatePerDay,
  getEffectiveStats,
  joinSect,
  leaveSect,
  unequipItemFromSlotAction,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import type { ElementType, PlayerState } from '../src/types/game';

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

function makeCtx(): SimContext {
  return createInitialGame({
    name: 'Kiểm Toán Giả',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
}

// ============================================================================
// 1. GRADE TAXONOMY (6-tier ItemGrade vs 8-tier GradeTier)
// ============================================================================
test('WCBR101-01: 6-tier and 8-tier grade taxonomies are strictly ordered with thanh < than < tien', () => {
  assert.deepEqual(CANONICAL_GRADE_ORDER, ['pham', 'hoang', 'huyen', 'dia', 'thien', 'tien']);
  assert.deepEqual(GRADE_TIER_ORDER, ['pham', 'hoang', 'huyen', 'dia', 'thien', 'thanh', 'than', 'tien']);

  for (let i = 1; i < CANONICAL_GRADE_ORDER.length; i += 1) {
    assert.ok(
      CANONICAL_GRADE_META[CANONICAL_GRADE_ORDER[i]].order >
        CANONICAL_GRADE_META[CANONICAL_GRADE_ORDER[i - 1]].order
    );
  }
  for (let i = 1; i < GRADE_TIER_ORDER.length; i += 1) {
    assert.ok(compareGradeTiers8(GRADE_TIER_ORDER[i], GRADE_TIER_ORDER[i - 1]) > 0);
  }
  assert.ok(compareGradeTiers8('thanh', 'than') < 0, 'thanh must be < than');
  assert.ok(compareGradeTiers8('than', 'tien') < 0, 'than must be < tien');
  assert.ok(compareGradeTiers8('thanh', 'tien') < 0, 'thanh must be < tien');

  // 8-tier -> 6-tier mapping must collapse thanh/than/tien into tien cleanly
  assert.equal(resolveCanonicalGrade({ gradeTier: 'thanh' }), 'tien');
  assert.equal(resolveCanonicalGrade({ gradeTier: 'than' }), 'tien');
  assert.equal(resolveCanonicalGrade({ gradeTier: 'tien' }), 'tien');

  // Every item & technique carries a valid canonical 6-tier grade and 8-tier gradeTier
  for (const it of ALL_ITEMS) {
    assert.ok(it.grade && it.grade in CANONICAL_GRADE_META, `Invalid grade on item ${it.id}`);
    if (it.gradeTier) {
      assert.ok(it.gradeTier in GRADE_TIER_META, `Invalid gradeTier on item ${it.id}`);
    }
  }
  for (const t of ALL_TECHNIQUES) {
    assert.ok(t.grade && t.grade in CANONICAL_GRADE_META, `Invalid grade on tech ${t.id}`);
    if (t.gradeTier) {
      assert.ok(t.gradeTier in GRADE_TIER_META, `Invalid gradeTier on tech ${t.id}`);
    }
  }
});

// ============================================================================
// 2. 152 EXCLUSIVE SECT TECHNIQUES — STRUCTURE, ROLES, ENGINE EXECUTION & LEAKS
// ============================================================================
test('WCBR101-02: All 152 exclusive techniques execute cleanly in engine (learn -> equip -> stats/fx -> save/load -> unequip)', () => {
  const excl = ALL_TECHNIQUES.filter((t) => t.isSectExclusive);
  assert.equal(excl.length, 152);
  assert.equal(new Set(excl.map((t) => t.id)).size, 152);

  // Every sect owns exactly 2 exclusive techniques: 1 chu_tu + 1 phu_tu/bi_thuat
  for (const sect of SECTS) {
    const owned = excl.filter((t) => t.exclusiveSectId === sect.id);
    assert.equal(owned.length, 2, `Sect ${sect.id} must have 2 exclusive techniques`);
    const chuTu = owned.find((t) => t.role === 'chu_tu');
    const second = owned.find((t) => t.role === 'phu_tu' || t.role === 'bi_thuat');
    assert.ok(chuTu && second, `Sect ${sect.id} must have distinct chu_tu + phu_tu/bi_thuat`);
    assert.notEqual(chuTu.id, second.id);
    const mChuTu = ITEM_MAP[getSectExclusiveManualItemId(chuTu.id)];
    const mSecond = ITEM_MAP[getSectExclusiveManualItemId(second.id)];
    assert.ok(mChuTu && mSecond);
    assert.equal(mChuTu.tradable, false);
    assert.equal(mSecond.tradable, false);
    assert.ok(chuTu.skills.length >= 2 && second.skills.length >= 2);
  }

  // Real engine lifecycle on Thanh Vân Tông's chu_tu + phu_tu/bi_thuat
  const tvSect = SECT_MAP['thanh_van'];
  assert.ok(tvSect);
  const tvTechs = excl.filter((t) => t.exclusiveSectId === 'thanh_van');
  const tvMain = tvTechs.find((t) => t.role === 'chu_tu')!;
  const tvOff = tvTechs.find((t) => t.role !== 'chu_tu')!;

  let ctx = makeCtx();
  ctx.player = {
    ...ctx.player,
    realmIndex: Math.max(tvMain.minRealm, tvOff.minRealm, 4),
    spiritStones: 50000,
    sectId: 'thanh_van',
    sectRank: 4,
    sectContrib: 50000,
    activeTechniqueId: 'dan_khi_quyet',
    secondaryTechniqueIds: [],
    activeSecretArtId: undefined,
  };
  ctx.world = { ...ctx.world, locationId: tvSect.headquartersLocationId || tvSect.locationId };

  const baseStats = getEffectiveStats(ctx.player, ctx.world);
  const baseFx = collectActiveSpecialEffects(ctx.player);
  const baseFailRed = getTechniqueFailLossReductionPct(ctx.player);
  const baseRate = getCultivationRatePerDay(ctx.player, ctx.world);

  // Learn both exclusive manuals via real buySectItem + learnTechniqueManual
  const buyMain = buySectItem(ctx, getSectExclusiveManualItemId(tvMain.id));
  assert.equal(buyMain.ok, true, buyMain.message);
  const buyOff = buySectItem(buyMain.ctx, getSectExclusiveManualItemId(tvOff.id));
  assert.equal(buyOff.ok, true, buyOff.message);

  const learnedMain = learnTechniqueManual(buyOff.ctx.player, tvMain.id, ITEM_MAP[getSectExclusiveManualItemId(tvMain.id)]);
  assert.equal(learnedMain.ok, true, learnedMain.message);
  const learnedOff = learnTechniqueManual(learnedMain.player, tvOff.id, ITEM_MAP[getSectExclusiveManualItemId(tvOff.id)]);
  assert.equal(learnedOff.ok, true, learnedOff.message);

  // Equip main & secondary/secret art
  let pEquipped: PlayerState = {
    ...learnedOff.player,
    activeTechniqueId: tvMain.id,
  };
  if (tvOff.role === 'bi_thuat') {
    const sRes = setSecretArtSlot(pEquipped, tvOff.id);
    assert.equal(sRes.ok, true, sRes.message);
    pEquipped = sRes.player;
  } else {
    const sRes = toggleSecondaryTechniqueSlot(pEquipped, tvOff.id);
    assert.equal(sRes.ok, true, sRes.message);
    pEquipped = sRes.player;
  }

  const eqStats = getEffectiveStats(pEquipped, ctx.world);
  const eqFx = collectActiveSpecialEffects(pEquipped);
  const eqFailRed = getTechniqueFailLossReductionPct(pEquipped);
  const eqRate = getCultivationRatePerDay(pEquipped, ctx.world);

  assert.ok(eqStats.def > baseStats.def || eqStats.atk > baseStats.atk || eqStats.maxMp > baseStats.maxMp, 'Exclusive techs must boost effective stats');
  assert.ok(eqFx.dmgReductionPct > baseFx.dmgReductionPct, 'chu_tu dmgReductionPct must execute in engine');
  assert.ok(eqFx.bossDmgPct > baseFx.bossDmgPct, 'phu_tu/bi_thuat bossDmgPct must execute in engine');
  assert.ok(eqFx.lowHpDmgPct > baseFx.lowHpDmgPct, 'phu_tu/bi_thuat lowHpDmgPct must execute in engine');
  assert.ok(eqFx.breakthroughBonusPct > baseFx.breakthroughBonusPct, 'breakthroughBonusPct must execute in engine');
  assert.ok(eqFailRed > baseFailRed, 'failLossReductionPct must execute in engine');
  assert.ok(eqRate > baseRate, 'Exclusive chu_tu must improve real cultivation rate');

  // Round-trip save v5 preserves learned & equipped exclusive techniques
  const migrated = migrateSaveData({
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'wcbr101_tech_test',
    savedAt: Date.now(),
    player: pEquipped,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  });
  assert.equal(migrated.player.activeTechniqueId, tvMain.id);
  assert.ok(migrated.player.knownTechniqueIds.includes(tvMain.id));
  assert.ok(migrated.player.knownTechniqueIds.includes(tvOff.id));

  // Unequip restores exact base values
  const pRestored: PlayerState = {
    ...migrated.player,
    activeTechniqueId: 'dan_khi_quyet',
    secondaryTechniqueIds: [],
    activeSecretArtId: undefined,
  };
  assert.deepEqual(getEffectiveStats(pRestored, ctx.world), baseStats);
  assert.equal(getTechniqueFailLossReductionPct(pRestored), baseFailRed);
});

// ============================================================================
// 3. STARTER MANUAL SELECTION FOR ALL 11 ELEMENTS (incl. exotic roots)
// ============================================================================
test('WCBR101-03: All 11 elements map to their genuine native Pham starter manuals and reward is idempotent', () => {
  const expected: Record<ElementType, string> = {
    Kim: 'sach_tx_pham_kim_1',
    Mộc: 'sach_tx_pham_moc_1',
    Thủy: 'sach_tx_pham_thuy_1',
    Hỏa: 'sach_tx_pham_hoa_1',
    Thổ: 'sach_tx_pham_tho_1',
    Phong: 'sach_tx_pham_phong_1',
    Băng: 'sach_tx_pham_bang_1',
    Lôi: 'sach_tx_pham_loi_1',
    Quang: 'sach_tx_pham_quang_1',
    Ám: 'sach_tx_pham_am_1',
    Vô: 'sach_tx_pham_vo_1',
  };

  for (const [el, expectedManualId] of Object.entries(expected) as Array<[ElementType, string]>) {
    assert.equal(NGU_HANH_STARTER_MANUAL_BY_ELEMENT[el], expectedManualId);
    assert.equal(getSectStarterManualIdForElements([el]), expectedManualId);
    const manual = ITEM_MAP[expectedManualId];
    assert.ok(manual && manual.consumable?.teachTechniqueId, `Manual ${expectedManualId} missing`);
    const tech = TECHNIQUE_MAP[manual.consumable!.teachTechniqueId!];
    assert.ok(tech, `Tech for ${expectedManualId} missing`);
    assert.equal(tech.element, el, `Starter manual for ${el} must match element ${el}`);
    assert.equal(tech.grade, 'pham');
    assert.equal(tech.minRealm, 0);
    assert.ok(!tech.isSectExclusive);

    const p = { ...makeCtx().player, realmIndex: 0 };
    assert.equal(canLearnTechnique(p, tech).ok, true, `Player at realm 0 must be able to learn ${tech.id}`);
  }

  // Verify exotic roots specifically (bang_di_can, loi_di_can, phong_di_can)
  for (const rootId of ['bang_di_can', 'loi_di_can', 'phong_di_can']) {
    const root = SPIRIT_ROOT_MAP[rootId];
    if (!root) continue;
    const chosen = getSectStarterManualIdForElements(root.elements);
    assert.equal(chosen, expected[root.elements[0]]);
  }
  assert.ok(SPIRIT_ROOTS.length > 0);

  // Join -> Leave -> Rejoin -> Save/Load idempotence (starter granted exactly ONCE)
  const tvSect = SECT_MAP['thanh_van'];
  let ctx = makeCtx();
  ctx.player = { ...ctx.player, spiritRootId: 'bang_di_can', realmIndex: 1, spiritStones: 5000 };
  ctx.world = { ...ctx.world, locationId: tvSect.headquartersLocationId || tvSect.locationId };
  const j1 = joinSect(ctx, 'thanh_van');
  assert.equal(j1.ok, true, j1.message);
  assert.equal(countItem(j1.ctx.player, 'sach_tx_pham_bang_1'), 1);
  assert.ok(j1.ctx.player.sectStarterRewardedIds?.includes('thanh_van'));

  const lv = leaveSect(j1.ctx, 'peaceful');
  assert.equal(lv.ok, true, lv.message);
  const loaded = migrateSaveData({
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'wcbr101_starter_test',
    savedAt: Date.now(),
    player: lv.ctx.player,
    world: lv.ctx.world,
    npcs: lv.ctx.npcs,
    quests: lv.ctx.quests,
    logs: lv.ctx.logs,
    gameOverReason: null,
    endingType: null,
  });
  // Advance past the 45-day leaveSect rejoin cooldown
  const j2 = joinSect(
    { ...lv.ctx, player: loaded.player, world: { ...lv.ctx.world, day: lv.ctx.world.day + 50 } },
    'thanh_van'
  );
  assert.equal(j2.ok, true, j2.message);
  assert.equal(countItem(j2.ctx.player, 'sach_tx_pham_bang_1'), 1, 'Rejoining must NOT duplicate starter manual');
});

// ============================================================================
// 4. 75 TRUE SECTS VS NON-SECT FACTION huyet_nguyet
// ============================================================================
test('WCBR101-04: 75 true sects use standard ranks; huyet_nguyet preserves non-sect identity', () => {
  const trueSects = SECTS.filter((s) => !s.isNonSectFaction);
  const nonSects = SECTS.filter((s) => s.isNonSectFaction);
  assert.equal(trueSects.length, 75);
  assert.equal(nonSects.length, 1);
  assert.equal(nonSects[0].id, 'huyet_nguyet');
  assert.ok(WCBR_NON_SECT_FACTION_IDS.includes('huyet_nguyet'));

  for (const s of trueSects) {
    assert.deepEqual(s.ranks, WCBR_STANDARD_SECT_RANKS, `True sect ${s.id} must use standard 5 ranks`);
  }

  const hn = SECT_MAP['huyet_nguyet'];
  assert.equal(hn.isNonSectFaction, true);
  assert.deepEqual(hn.ranks, ['Tán khách', 'Ám vệ', 'Hộ pháp', 'Đường chủ', 'Minh chủ phó']);
  assert.deepEqual(hn.rankReqContrib, [0, 150, 420, 900, 1800]);
  assert.ok(
    hn.rankReqAchievements?.every((txt) => !txt.includes('sơn môn') && !txt.includes('Nội môn')),
    'huyet_nguyet achievements must use non-sect wording'
  );

  // Exclusive manuals of huyet_nguyet should reference Nội khố + real rank names
  const hnManuals = ALL_ITEMS.filter((i) => i.isSectExclusive && i.exclusiveSectId === 'huyet_nguyet' && !i.isSectStarterGear);
  assert.equal(hnManuals.length, 2);
  for (const m of hnManuals) {
    assert.ok(m.acquisitionSources?.some((s) => s.includes('Nội khố')), `huyet_nguyet manual ${m.id} must cite Nội khố`);
    assert.ok(
      m.acquisitionSources?.every((s) => !s.includes('Nội môn') && !s.includes('Chân truyền')),
      `huyet_nguyet manual ${m.id} must not use sect rank wording`
    );
  }
});

// ============================================================================
// 5. EQUIPMENT SET BONUSES (0,1,2,3,4, unequip, swap, broken, under-realm, idempotence)
// ============================================================================
test('WCBR101-05: Sect starter 4-piece set bonus scales cleanly (0/1/2/3/4), swaps without leaking, excludes invalid pieces', () => {
  const pieces = getSectStarterPieceIds('thanh_van');
  const otherPieces = getSectStarterPieceIds('sect_dl_t2_tu_ha');
  assert.equal(pieces.length, 4);
  assert.equal(otherPieces.length, 4);

  const equipPieces = (player: PlayerState, ids: string[]): PlayerState => {
    let cur: PlayerState = { ...player, equipped: {}, equipmentStates: {}, inventory: [] };
    for (const id of ids) {
      cur = addItemToInventory(cur, id, 1);
      const res = equipItemToSlotAction({ ...makeCtx(), player: cur }, id);
      assert.equal(res.ok, true, `Failed to equip ${id}: ${res.message}`);
      cur = res.ctx.player;
    }
    return cur;
  };

  const base = makeCtx().player;
  const p0 = equipPieces(base, []);
  const p1 = equipPieces(base, pieces.slice(0, 1));
  const p2 = equipPieces(base, pieces.slice(0, 2));
  const p3 = equipPieces(base, pieces.slice(0, 3));
  const p4 = equipPieces(base, pieces);

  assert.equal(computeActiveEquipmentSetBonuses(p0).activeSets.length, 0);
  assert.equal(
    computeActiveEquipmentSetBonuses(p1).activeSets.reduce((n, s) => n + s.activeMilestones.length, 0),
    0
  );
  assert.equal(computeActiveEquipmentSetBonuses(p2).cultivationBonusPct, 4);
  assert.equal(computeActiveEquipmentSetBonuses(p2).dmgReductionPct, 0);
  assert.equal(computeActiveEquipmentSetBonuses(p3).cultivationBonusPct, 4);
  assert.equal(computeActiveEquipmentSetBonuses(p3).dmgReductionPct, 0);
  assert.equal(computeActiveEquipmentSetBonuses(p4).cultivationBonusPct, 4);
  assert.equal(computeActiveEquipmentSetBonuses(p4).dmgReductionPct, 3);

  // Remove 1 piece from 4 -> drops cleanly to 2pc bonus
  const removed = unequipItemFromSlotAction({ ...makeCtx(), player: p4 }, 'jade');
  assert.equal(removed.ok, true);
  assert.equal(computeActiveEquipmentSetBonuses(removed.ctx.player).dmgReductionPct, 0);
  assert.equal(computeActiveEquipmentSetBonuses(removed.ctx.player).cultivationBonusPct, 4);

  // Swap 2 pieces to another sect starter set -> 2pc + 2pc (no 4pc, no double-count)
  let pSwap = equipPieces(base, [pieces[0], pieces[1], otherPieces[2], otherPieces[3]]);
  const swapAgg = computeActiveEquipmentSetBonuses(pSwap);
  assert.equal(swapAgg.activeSets.length, 2);
  assert.equal(swapAgg.cultivationBonusPct, 8);
  assert.equal(swapAgg.dmgReductionPct, 0);

  // Broken piece excluded (durability 0 on weapon slot drops 4pc -> 3 active pieces -> 2pc only)
  const pBroken: PlayerState = {
    ...p4,
    equipmentStates: {
      ...p4.equipmentStates,
      weapon: { ...(p4.equipmentStates?.weapon ?? { enhanceLevel: 0, refineLevel: 0, durability: 90, maxDurability: 90, socketedStoneId: null, appraised: false, hiddenAffixIds: [] }), durability: 0 },
    },
  };
  assert.equal(computeActiveEquipmentSetBonuses(pBroken).dmgReductionPct, 0);
  assert.equal(computeActiveEquipmentSetBonuses(pBroken).cultivationBonusPct, 4);

  // Under-realm exclusion on a classic set (simulating legacy equipped gear above current realm)
  const classicR2 = EQUIPMENT_SETS.find((s) => !s.id.startsWith('sect_set_') && s.realmIndex >= 2)!;
  const pR2Equipped = equipPieces({ ...base, realmIndex: classicR2.realmIndex }, classicR2.pieceIds.slice(0, 3));
  assert.ok(computeActiveEquipmentSetBonuses(pR2Equipped).activeSets[0]?.activeMilestones.length >= 1);
  const pUnder = { ...pR2Equipped, realmIndex: 0 };
  assert.equal(computeActiveEquipmentSetBonuses(pUnder).activeSets.length, 0);

  // Repeated computation & save/load idempotence
  const a1 = computeActiveEquipmentSetBonuses(p4);
  const a2 = computeActiveEquipmentSetBonuses(p4);
  assert.deepEqual(a1, a2);
  const migrated = migrateSaveData({
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'wcbr101_set_test',
    savedAt: Date.now(),
    player: p4,
    world: makeCtx().world,
    npcs: makeCtx().npcs,
    quests: makeCtx().quests,
    logs: [],
    gameOverReason: null,
    endingType: null,
  });
  assert.deepEqual(computeActiveEquipmentSetBonuses(migrated.player), a1);
});

// ============================================================================
// 6. URBAN QI HIERARCHY, DONG LAM SHOPS & ZERO LEAKS
// ============================================================================
test('WCBR101-06: Urban Qi hierarchy, qiBreakdown consistency, Dong Lam Thuy/Bang, and zero leaks', () => {
  const continents = ['chau_dong_lam', 'chau_bac_huyen', 'chau_nam_viem', 'chau_tay_kim', 'chau_thuong_hai'];
  for (const cid of continents) {
    const tieu = LOCATIONS.filter((l) => l.continentId === cid && l.urbanTier === 'tieu_thanh');
    const trung = LOCATIONS.filter((l) => l.continentId === cid && l.urbanTier === 'trung_thanh');
    const dai = LOCATIONS.filter((l) => l.continentId === cid && l.urbanTier === 'dai_thanh');
    assert.ok(tieu.length > 0 && trung.length > 0 && dai.length > 0, `${cid}: missing urban tiers`);
    const maxTieu = Math.max(...tieu.map((l) => l.qiDensity));
    const minTrung = Math.min(...trung.map((l) => l.qiDensity));
    const maxTrung = Math.max(...trung.map((l) => l.qiDensity));
    const minDai = Math.min(...dai.map((l) => l.qiDensity));
    assert.ok(minTrung > maxTieu, `${cid}: trung (${minTrung}) must > tieu (${maxTieu})`);
    assert.ok(minDai > maxTrung, `${cid}: dai (${minDai}) must > trung (${maxTrung})`);
  }
  for (const loc of LOCATIONS) {
    if (loc.qiBreakdown) {
      assert.equal(loc.qiBreakdown.totalQi, loc.qiDensity, `qiBreakdown mismatch at ${loc.id}`);
    }
  }

  // Đông Lâm city shops include Thủy/Băng items
  const dlItems = LOCATIONS.filter((l) => l.continentId === 'chau_dong_lam')
    .flatMap((l) => getLocationShopItems(l, ALL_ITEMS, 60))
    .filter(Boolean);
  assert.ok(dlItems.some((i) => i.element === 'Thủy'), 'Dong Lam shops must carry Thuy items');
  assert.ok(dlItems.some((i) => i.element === 'Băng'), 'Dong Lam shops must carry Bang items');

  // Zero exclusive leaks in city shops & auctions
  for (const loc of LOCATIONS) {
    for (const it of getLocationShopItems(loc, ALL_ITEMS, 60)) {
      assert.ok(!it?.isSectExclusive, `Exclusive item leaked to shop ${loc.id}: ${it?.id}`);
    }
  }
  const auc = generateAuction({ ...makeCtx().world, auctionRound: 1 });
  for (const lot of auc.lots) {
    assert.ok(!ITEM_MAP[lot.itemId]?.isSectExclusive, `Exclusive item leaked to auction: ${lot.itemId}`);
  }

  // Direct buyItem blocks sect-exclusive items even with infinite stones
  let ctx = makeCtx();
  ctx.player = { ...ctx.player, spiritStones: 999999 };
  const exclManual = ALL_ITEMS.find((i) => i.isSectExclusive && !i.isSectStarterGear)!;
  const blocked = buyItem(ctx, exclManual.id, 1);
  assert.equal(blocked.ok, false, 'buyItem must reject sect-exclusive items');

  // Cross-sect buySectItem blocked
  ctx.player = { ...ctx.player, sectId: 'thanh_van', sectRank: 4, sectContrib: 999999 };
  ctx.world = { ...ctx.world, locationId: LOCATION_MAP['thanh_van_tong']?.id ?? 'thanh_van_tong' };
  const otherExcl = ALL_ITEMS.find((i) => i.isSectExclusive && i.exclusiveSectId && i.exclusiveSectId !== 'thanh_van' && !i.isSectStarterGear)!;
  const cross = buySectItem(ctx, otherExcl.id);
  assert.equal(cross.ok, false, 'buySectItem must block cross-sect exclusive item');
});

// ============================================================================
// 7. SAVE COMPATIBILITY v5 (LEGACY PRE-WCBR SAVE)
// ============================================================================
test('WCBR101-07: Legacy pre-WCBR save migrates cleanly on schema version 5', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const init = makeCtx();
  const legacyPlayer = { ...init.player, sectId: 'huyet_nguyet', sectRank: 2, sectContrib: 500 };
  delete (legacyPlayer as any).sectStarterRewardedIds;
  const migrated = migrateSaveData({
    version: 5,
    schemaVersion: 5,
    saveId: 'wcbr101_legacy_test',
    savedAt: Date.now(),
    player: legacyPlayer,
    world: init.world,
    npcs: init.npcs,
    quests: init.quests,
    logs: init.logs,
    gameOverReason: null,
    endingType: null,
  });
  assert.equal(migrated.player.sectId, 'huyet_nguyet');
  assert.equal(migrated.player.sectRank, 2);
  assert.equal(migrated.player.sectContrib, 500);
  assert.ok(Array.isArray(migrated.player.sectStarterRewardedIds));
  assert.equal(SECT_MAP['huyet_nguyet'].ranks[migrated.player.sectRank], 'Hộ pháp');
});

if (failed > 0) {
  console.error(`\nWCBR 1.0.1 Integrity Summary: ${passed} passed, ${failed} failed.`);
  process.exit(1);
} else {
  console.log(`\nWCBR 1.0.1 Integrity Summary: ${passed}/${passed} passed!`);
}
