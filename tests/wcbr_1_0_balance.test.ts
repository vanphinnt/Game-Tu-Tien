// ============================================================================
// WCBR 1.0 – WORLD & CULTIVATION BALANCE REFORGE ACCEPTANCE TEST SUITE
// Covers Phases 1–7: Qi hierarchy, 8-tier power budgets, elemental balance,
// sect exclusives, 5-rank gating, 12-slot idempotent starter kit, city
// markets, loot/auction/NPC anti-leak guards, and legacy v5 compatibility.
// ============================================================================

import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ITEM_MAP,
  LOCATION_MAP,
  LOCATIONS,
  SECT_MAP,
  SECTS,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import { EQUIPMENT_SET_MAP } from '../src/data/equipmentSetsData';
import { getExpandedSectShopEntries, getLocationShopItems } from '../src/data/shopCatalogData';
import { getContinentProgression } from '../src/data/worldProgressionConfig';
import {
  FOUNDATIONAL_PHAM_COMPLEMENT_IDS,
  WCBR_GRADE_ORDER_8,
  WCBR_STANDARD_SECT_RANKS,
  getSectStarterManualIdForElements,
  getSectStarterPieceIds,
  isItemSectExclusive,
  isTechniqueSectExclusive,
} from '../src/data/wcbr/worldCultivationBalanceData';
import { generateAuction } from '../src/engine/livingWorld';
import { rollEnemyLootDrops } from '../src/engine/monsterLoot';
import { ENEMIES } from '../src/data/gameData';
import {
  buyFromNpc,
  buyItem,
  buySectItem,
  createInitialGame,
  joinSect,
  leaveSect,
  promoteSectRank,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';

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

// ---------------------------------------------------------------------------
// 1. PHASE 1 – SPIRITUAL QI LOCATION BALANCE
// ---------------------------------------------------------------------------
test('WCBR-1: Urban Qi strictly obeys dai_thanh > trung_thanh > tieu_thanh on all 5 continents', () => {
  const continents = [
    'chau_dong_lam',
    'chau_bac_huyen',
    'chau_nam_viem',
    'chau_tay_kim',
    'chau_thuong_hai',
  ];
  for (const cid of continents) {
    const cities = LOCATIONS.filter((l) => l.continentId === cid && l.urbanTier);
    const tieu = cities.filter((l) => l.urbanTier === 'tieu_thanh').map((l) => l.qiDensity);
    const trung = cities.filter((l) => l.urbanTier === 'trung_thanh').map((l) => l.qiDensity);
    const dai = cities.filter((l) => l.urbanTier === 'dai_thanh').map((l) => l.qiDensity);
    assert.ok(tieu.length > 0 && trung.length > 0 && dai.length > 0, `Missing urban tiers in ${cid}`);
    assert.ok(
      Math.max(...tieu) < Math.min(...trung),
      `${cid}: max tieu_thanh (${Math.max(...tieu)}) >= min trung_thanh (${Math.min(...trung)})`
    );
    assert.ok(
      Math.max(...trung) < Math.min(...dai),
      `${cid}: max trung_thanh (${Math.max(...trung)}) >= min dai_thanh (${Math.min(...dai)})`
    );
  }

  // Every location must have separated qiBreakdown matching qiDensity
  for (const loc of LOCATIONS) {
    assert.ok(loc.qiBreakdown, `Location ${loc.id} missing qiBreakdown`);
    assert.ok(
      Math.abs(loc.qiBreakdown!.totalQi - loc.qiDensity) <= 0.015,
      `Location ${loc.id} qiBreakdown mismatch (${loc.qiBreakdown!.totalQi} vs ${loc.qiDensity})`
    );
  }
});

// ---------------------------------------------------------------------------
// 2. PHASE 2 – ITEM & TECHNIQUE 8-TIER POWER BUDGETS
// ---------------------------------------------------------------------------
test('WCBR-2: Zero duplicate IDs & zero adjacent equipment grade inversions across all 12 slots × 8 tiers', () => {
  assert.equal(ALL_ITEMS.length, new Set(ALL_ITEMS.map((i) => i.id)).size, 'Duplicate item IDs');
  assert.equal(ALL_TECHNIQUES.length, new Set(ALL_TECHNIQUES.map((t) => t.id)).size, 'Duplicate tech IDs');
  assert.equal(LOCATIONS.length, new Set(LOCATIONS.map((l) => l.id)).size, 'Duplicate location IDs');
  assert.equal(SECTS.length, new Set(SECTS.map((s) => s.id)).size, 'Duplicate sect IDs');

  const completeEquip = ALL_ITEMS.filter(
    (i) => i.category === 'phap_bao' && i.equipSlot && (!i.completeness || i.completeness === 'complete')
  );
  const slots = Array.from(new Set(completeEquip.map((i) => i.equipSlot!)));
  assert.equal(slots.length, 12, `Expected 12 equip slots, got ${slots.length}`);

  for (const eq of completeEquip) {
    assert.equal(typeof eq.itemPowerBudget, 'number', `Missing itemPowerBudget on ${eq.id}`);
  }

  for (const slot of slots) {
    for (let gi = 0; gi < WCBR_GRADE_ORDER_8.length - 1; gi++) {
      const gA = WCBR_GRADE_ORDER_8[gi];
      const gB = WCBR_GRADE_ORDER_8[gi + 1];
      const aItems = completeEquip.filter((i) => i.equipSlot === slot && i.gradeTier === gA);
      const bItems = completeEquip.filter((i) => i.equipSlot === slot && i.gradeTier === gB);
      if (aItems.length === 0 || bItems.length === 0) continue;
      const maxA = Math.max(...aItems.map((i) => i.itemPowerBudget!));
      const minB = Math.min(...bItems.map((i) => i.itemPowerBudget!));
      assert.ok(
        maxA < minB,
        `Slot ${slot} inversion: max(${gA})=${maxA} >= min(${gB})=${minB}`
      );
    }
  }
});

// ---------------------------------------------------------------------------
// 3. PHASE 3 & 6 – ELEMENTAL BALANCE & CITY MARKET DIFFERENTIATION
// ---------------------------------------------------------------------------
test('WCBR-3: Đông Lâm Đại thành thị stocks full essential categories + Thủy & Băng manuals + respects continent cap', () => {
  const dlCap = getContinentProgression('chau_dong_lam').maxShopItemRealm;
  for (const locId of ['pham_nhan_thanh', 'loc_dl_thanh_moc_de_thanh']) {
    const loc = LOCATION_MAP[locId]!;
    const stock = getLocationShopItems(loc, ALL_ITEMS, 48);
    assert.ok(stock.length >= 30, `${locId} should stock generous essentials (got ${stock.length})`);
    assert.ok(stock.some((i) => i.id === 'truc_co_dan'), `${locId} must stock trúc cơ đan`);

    const cats = new Set(stock.map((i) => i.category));
    for (const reqCat of ['dan_duoc', 'linh_thao', 'khoang_thach', 'phu_luc', 'tran_ban', 'phap_bao', 'cong_phap', 'dan_lo']) {
      assert.ok(cats.has(reqCat as never), `${locId} missing essential category ${reqCat}`);
    }

    const manualEls = new Set(stock.filter((i) => i.category === 'cong_phap').map((i) => i.element));
    assert.ok(manualEls.has('Thủy'), `${locId} must offer Thủy manuals`);
    assert.ok(manualEls.has('Băng'), `${locId} must offer Băng manuals`);

    for (const it of stock) {
      assert.ok(!isItemSectExclusive(it), `${locId} leaked sect-exclusive item ${it.id}`);
      assert.ok((it.minRealm ?? 0) <= dlCap, `${locId} stocked over-tier item ${it.id} (minRealm ${it.minRealm} > ${dlCap})`);
    }
  }
});

// ---------------------------------------------------------------------------
// 4. PHASE 4 – SECT EXCLUSIVES & ZERO LEAKS ACROSS ALL CHANNELS
// ---------------------------------------------------------------------------
test('WCBR-4: Every sect has >= 2 distinct exclusive signature techniques with zero leaks in shops/auctions/loot/cross-sect', () => {
  const exTechs = ALL_TECHNIQUES.filter((t) => isTechniqueSectExclusive(t));
  assert.ok(exTechs.length >= SECTS.length * 2, `Expected >= ${SECTS.length * 2} exclusive techs, got ${exTechs.length}`);

  const seenSig = new Set<string>();
  for (const s of SECTS) {
    if (s.isNonSectFaction) {
      assert.deepEqual(
        s.ranks,
        ['Tán khách', 'Ám vệ', 'Hộ pháp', 'Đường chủ', 'Minh chủ phó'],
        `Non-sect faction ${s.id} must preserve its native ranks`
      );
    } else {
      assert.deepEqual(s.ranks, WCBR_STANDARD_SECT_RANKS, `Sect ${s.id} ranks not standardized`);
    }
    assert.equal(s.rankReqRealms?.length, 5, `Sect ${s.id} missing rankReqRealms`);
    assert.equal(s.rankReqAchievements?.length, 5, `Sect ${s.id} missing rankReqAchievements`);
    assert.ok(s.sectSetId && EQUIPMENT_SET_MAP[s.sectSetId], `Sect ${s.id} missing starter equipment set`);

    const sigs = (s.signatureTechniques ?? []).filter((tid) => Boolean(TECHNIQUE_MAP[tid]));
    assert.ok(sigs.length >= 2, `Sect ${s.id} has < 2 signatureTechniques`);
    for (const tid of sigs) {
      const t = TECHNIQUE_MAP[tid];
      assert.equal(t.exclusiveSectId, s.id, `Signature tech ${tid} not bound exclusively to ${s.id}`);
      assert.ok(!seenSig.has(tid), `Duplicate signature technique ${tid} shared across sects`);
      seenSig.add(tid);
    }

    const sectEntries = getExpandedSectShopEntries(s, ALL_ITEMS);
    for (const e of sectEntries) {
      const it = ITEM_MAP[e.itemId];
      if (it && it.exclusiveSectId) {
        assert.equal(it.exclusiveSectId, s.id, `Cross-sect leak: ${it.id} found in ${s.id}`);
      }
    }
  }

  // Zero leaks in ANY city shop
  for (const loc of LOCATIONS.filter((l) => l.hasShop)) {
    const stock = getLocationShopItems(loc, ALL_ITEMS, 60);
    for (const it of stock) {
      assert.ok(!isItemSectExclusive(it), `City shop ${loc.id} leaked sect-exclusive ${it.id}`);
    }
  }

  // Zero leaks in auctions
  const g = createInitialGame({
    name: 'Kiểm Đấu Giá',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  for (let round = 0; round < 20; round++) {
    const auc = generateAuction({ ...g.world, auctionRound: round });
    for (const lot of auc.lots) {
      const it = ITEM_MAP[lot.itemId];
      assert.ok(!isItemSectExclusive(it), `Auction leaked sect-exclusive ${lot.itemId}`);
    }
  }

  // Zero leaks in monster loot
  for (const e of ENEMIES.slice(0, 40)) {
    const drops = rollEnemyLootDrops(e, { isBossFirstKill: true, rng: () => 0.15 });
    for (const d of drops) {
      assert.ok(!isItemSectExclusive(ITEM_MAP[d.itemId]), `Loot leaked sect-exclusive ${d.itemId} from ${e.id}`);
    }
  }

  // Direct buyItem & buyFromNpc refuse sect exclusives
  const anyExItem = ALL_ITEMS.find((i) => isItemSectExclusive(i))!;
  assert.equal(buyItem(g, anyExItem.id).ok, false);
  const npcId = g.npcs[0]?.id;
  if (npcId) {
    assert.equal(buyFromNpc(g, npcId, anyExItem.id).ok, false);
  }
});

// ---------------------------------------------------------------------------
// 5. PHASE 5 – IDEMPOTENT 12-SLOT STARTER KIT, PROMOTION & TREASURY RANK GATE
// ---------------------------------------------------------------------------
test('WCBR-5: joinSect grants complete 12-slot kit + matching Ngũ Hành manual once; promotion & treasury enforce ranks', () => {
  const sect = SECT_MAP['thanh_van'];
  const hqId = sect.headquartersLocationId || sect.locationId;
  let ctx = createInitialGame({
    name: 'Đệ Tử Kiểm Thử',
    gender: 'Nữ',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'thien_thuy_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  ctx = {
    ...ctx,
    player: { ...ctx.player, spiritStones: 5000, realmIndex: 0 },
    world: { ...ctx.world, locationId: hqId },
  };

  const joined = joinSect(ctx, sect.id);
  assert.equal(joined.ok, true, joined.message);
  assert.ok(joined.ctx.player.sectStarterRewardedIds?.includes(sect.id));

  const starterSlots = new Set(
    [...getSectStarterPieceIds(sect.id), ...FOUNDATIONAL_PHAM_COMPLEMENT_IDS].map(
      (id) => ITEM_MAP[id]?.equipSlot
    )
  );
  assert.equal(starterSlots.size, 12, 'Starter gear must cover all 12 equipment slots');
  for (const id of [...getSectStarterPieceIds(sect.id), ...FOUNDATIONAL_PHAM_COMPLEMENT_IDS]) {
    const qty = joined.ctx.player.inventory.find((i) => i.itemId === id)?.qty ?? 0;
    assert.equal(qty, 1, `Expected starter item ${id} qty=1, got ${qty}`);
  }

  const expectedManual = getSectStarterManualIdForElements(['Thủy']);
  assert.equal(
    joined.ctx.player.inventory.find((i) => i.itemId === expectedManual)?.qty ?? 0,
    1,
    `Expected matching Thủy starter manual ${expectedManual}`
  );

  // Leave peacefully & rejoin -> MUST NOT duplicate starter rewards!
  const left = leaveSect(joined.ctx, 'peaceful');
  assert.equal(left.ok, true);
  const rejoined = joinSect(
    { ...left.ctx, world: { ...left.ctx.world, day: left.ctx.world.day + 400, locationId: hqId } },
    sect.id
  );
  if (rejoined.ok) {
    for (const id of getSectStarterPieceIds(sect.id)) {
      const qty = rejoined.ctx.player.inventory.find((i) => i.itemId === id)?.qty ?? 0;
      assert.equal(qty, 1, `Starter item ${id} duplicated on rejoin`);
    }
  }

  // Promotion MUST block high-contrib / low-realm bypass
  const highContribLowRealm = {
    ...joined.ctx,
    player: { ...joined.ctx.player, sectRank: 1, realmIndex: 0, sectContrib: 99999 },
  };
  const nextReqRealm = sect.rankReqRealms?.[2] ?? 1;
  if (nextReqRealm > 0) {
    const prom = promoteSectRank(highContribLowRealm);
    assert.equal(prom.ctx.player.sectRank, 1, 'Contrib alone must NOT bypass realm requirement for promotion');
    assert.ok(prom.message.includes('cảnh giới'), 'Promotion lock message should mention realm requirement');
  }

  // Treasury: exclusive manual blocked at rank 0 even with huge contrib & realm
  const exManualItem = ALL_ITEMS.find((i) => i.exclusiveSectId === sect.id && i.category === 'cong_phap')!;
  const blockedBuy = buySectItem(
    { ...joined.ctx, player: { ...joined.ctx.player, sectRank: 0, realmIndex: 5, sectContrib: 99999 } },
    exManualItem.id
  );
  assert.equal(blockedBuy.ok, false, 'Rank 0 disciple must NOT buy exclusive sect inheritance manual');
  assert.ok(blockedBuy.message.includes('Cấp bậc'), 'Treasury lock message should mention disciple rank');

  // Preserve hotfix contract: rank 0 at thanh_van CAN buy truc_co_dan pill
  const pillOk = buySectItem(
    { ...joined.ctx, player: { ...joined.ctx.player, sectRank: 0, realmIndex: 0, sectContrib: 99999 } },
    'truc_co_dan'
  );
  assert.equal(pillOk.ok, true, `truc_co_dan pill exception failed: ${pillOk.message}`);
});

// ---------------------------------------------------------------------------
// 6. PHASE 7 – LEGACY SAVE V5 COMPATIBILITY ROUND-TRIP
// ---------------------------------------------------------------------------
test('WCBR-6: CURRENT_SCHEMA_VERSION stays 5 and Save -> Load -> Save -> Load preserves state idempotently', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const g = createInitialGame({
    name: 'Lão Tổ Cũ',
    gender: 'Nam',
    age: 24,
    originId: 'tan_tu',
    spiritRootId: 'bang_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
  const saveV5 = {
    version: 5,
    schemaVersion: 5,
    saveId: 'wcbr_legacy_test',
    savedAt: Date.now(),
    player: {
      ...g.player,
      sectId: 'thanh_van',
      sectRank: 2,
      sectContrib: 500,
      sectStarterRewardedIds: ['thanh_van', 'thanh_van'], // test dedupe
    },
    world: { ...g.world, locationId: 'pham_nhan_thanh' },
    npcs: g.npcs,
    quests: g.quests,
    logs: g.logs,
    gameOverReason: null,
    endingType: null,
  };

  const load1 = migrateSaveData(JSON.parse(JSON.stringify(saveV5)));
  assert.equal(load1.schemaVersion, 5);
  assert.equal(load1.world.locationId, 'pham_nhan_thanh');
  assert.equal(load1.player.sectRank, 2);
  assert.equal(load1.player.sectContrib, 500);
  assert.deepEqual(load1.player.sectStarterRewardedIds, ['thanh_van']);

  const load2 = migrateSaveData(JSON.parse(JSON.stringify(load1)));
  assert.deepEqual(load2.player.sectStarterRewardedIds, ['thanh_van']);
  assert.deepEqual(load2.player.knownTechniqueIds, load1.player.knownTechniqueIds);
  assert.deepEqual(load2.player.inventory, load1.player.inventory);
});

console.log(`WCBR 1.0 Test Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
