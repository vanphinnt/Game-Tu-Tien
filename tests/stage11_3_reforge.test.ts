import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  LOCATION_MAP,
  LOCATIONS,
  NON_SECT_FACTIONS,
  PHYSIQUES,
  PHYSIQUE_MAP,
  RECIPES,
  SECTS,
  SECT_MAP,
  SPIRIT_ROOTS,
  SPIRIT_ROOT_MAP,
  TALENTS,
  TALENT_MAP,
} from '../src/data/gameData';
import { STAGE11_2_MAJOR_CITY_IDS } from '../src/data/stage11_2/worldCitiesData';
import { computeCombatDerivedStats } from '../src/engine/combatCore';
import { getBreakthroughBreakdown } from '../src/engine/cultivationRebalance';
import { rollDeterministicTalentBundle } from '../src/engine/cultivationSystem';
import {
  buyItem,
  canJoinSect,
  createInitialGame,
  expelFromSect,
  getCraftSuccessRate,
  getCultivationRatePerDay,
  getEffectiveStats,
  getExpRequired,
  getExtendedStats,
  getLeaveSectPreview,
  joinSect,
  leaveSect,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import { getTribulationMitigation } from '../src/engine/tribulationMind';

let passed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

function makeCtx(overrides?: {
  spiritRootId?: string;
  physiqueId?: string;
  talentId?: string;
  seed?: number;
}): SimContext {
  const bundle = rollDeterministicTalentBundle(overrides?.seed ?? 777113);
  return createInitialGame({
    name: 'Kiểm Thử Giả',
    gender: 'Nam',
    age: 18,
    originId: 'han_mon',
    spiritRootId: overrides?.spiritRootId ?? bundle.spiritRootId,
    talentId: overrides?.talentId ?? bundle.talentId,
    physiqueId: overrides?.physiqueId ?? bundle.physiqueId,
    personalityId: bundle.personalityId,
    bonusStats: {},
    talentGenerationSeed: bundle.seed,
  });
}

// =========================================================================
// 1. 75 True Sects & 19 Non-Sect Factions
// =========================================================================
check('S11.3-01: 75 true sects + 19 non-sect factions strictly separated & 0 duplicate IDs/names', () => {
  const trueSects = SECTS.filter((s) => !s.isNonSectFaction);
  assert.equal(trueSects.length, 75, `Expected 75 true sects, got ${trueSects.length}`);
  assert.equal(NON_SECT_FACTIONS.length, 19, `Expected 19 non-sect factions, got ${NON_SECT_FACTIONS.length}`);

  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  for (const s of trueSects) {
    assert.ok(!seenIds.has(s.id), `Duplicate sect id ${s.id}`);
    assert.ok(!seenNames.has(s.name), `Duplicate sect name ${s.name}`);
    seenIds.add(s.id);
    seenNames.add(s.name);
  }
  for (const f of NON_SECT_FACTIONS) {
    assert.ok(!seenIds.has(f.id), `Overlap between sect and non-sect ID ${f.id}`);
  }
});

check('S11.3-02: All 75 true sects have complete dossiers & valid HQ / recruitment / controlled locations', () => {
  const trueSects = SECTS.filter((s) => !s.isNonSectFaction);
  for (const s of trueSects) {
    const hq = s.headquartersLocationId || s.locationId;
    assert.ok(LOCATION_MAP[hq], `Sect ${s.id} invalid HQ ${hq}`);
    assert.ok((s.recruitmentLocationIds?.length ?? 0) >= 1, `Sect ${s.id} missing recruitmentLocationIds`);
    for (const r of s.recruitmentLocationIds ?? []) {
      assert.ok(LOCATION_MAP[r], `Sect ${s.id} invalid recruitment location ${r}`);
    }
    assert.ok((s.controlledLocationIds?.length ?? 0) >= 1, `Sect ${s.id} missing controlledLocationIds`);
    for (const c of s.controlledLocationIds ?? []) {
      assert.ok(LOCATION_MAP[c], `Sect ${s.id} invalid controlled location ${c}`);
    }
    assert.ok((s.signatureSkills?.length ?? 0) >= 1, `Sect ${s.id} missing signatureSkills`);
    assert.ok(s.benefitsDetail, `Sect ${s.id} missing benefitsDetail`);
    assert.ok((s.pros?.length ?? 0) >= 2, `Sect ${s.id} missing pros`);
    assert.ok((s.cons?.length ?? 0) >= 1, `Sect ${s.id} missing cons`);
    assert.ok((s.rules?.length ?? 0) >= 2, `Sect ${s.id} missing rules`);
    assert.ok((s.punishments?.length ?? 0) >= 1, `Sect ${s.id} missing punishments`);
    assert.ok(s.entryCost && typeof s.entryCost.spiritStones === 'number', `Sect ${s.id} missing entryCost`);
    assert.ok(s.periodicCost, `Sect ${s.id} missing periodicCost`);
    assert.ok(s.bestArchetype && s.difficultyLabel, `Sect ${s.id} missing archetype/difficulty`);
  }
});

// =========================================================================
// 2. Location-Gated Membership & Leaving / Expulsion Rules
// =========================================================================
check('S11.3-03: Location-gated canJoinSect & joinSect blocks remote join and allows HQ/recruitment join', () => {
  let ctx = makeCtx({ spiritRootId: 'tam_linh_can', talentId: 'hoang_co_tam', physiqueId: 'pham_the' });
  const sect = SECT_MAP.thanh_van;
  assert.ok(sect);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: Math.max(ctx.player.realmIndex, sect.joinMinRealm),
      spiritStones: 5000,
    },
  };

  // Remote location (non-HQ, non-recruitment) must block join
  const farLoc = LOCATIONS.find(
    (l) =>
      l.id !== (sect.headquartersLocationId || sect.locationId) &&
      !(sect.recruitmentLocationIds ?? []).includes(l.id)
  );
  assert.ok(farLoc);
  const remoteCtx: SimContext = { ...ctx, world: { ...ctx.world, locationId: farLoc.id } };
  const remoteCheck = canJoinSect(remoteCtx.player, sect, remoteCtx.world);
  assert.equal(remoteCheck.ok, false, 'Should block remote sect join');
  assert.equal(remoteCheck.blockKind, 'location');
  const remoteJoin = joinSect(remoteCtx, sect.id);
  assert.equal(remoteJoin.ok, false);
  assert.equal(remoteJoin.ctx.player.sectId, null);

  // Recruitment location must allow join and deduct entry fee
  const recruitId = sect.recruitmentLocationIds![0];
  const recruitCtx: SimContext = { ...ctx, world: { ...ctx.world, locationId: recruitId } };
  const recruitCheck = canJoinSect(recruitCtx.player, sect, recruitCtx.world);
  assert.equal(recruitCheck.ok, true, recruitCheck.reason);
  const joined = joinSect(recruitCtx, sect.id);
  assert.equal(joined.ok, true, joined.message);
  assert.equal(joined.ctx.player.sectId, sect.id);
  assert.equal(
    joined.ctx.player.spiritStones,
    5000 - (sect.entryCost?.spiritStones ?? 0)
  );
});

check('S11.3-04: Peaceful leave, defection, and expulsion preserve 100% personal items & gear', () => {
  const sect = SECT_MAP.thanh_van;
  let ctx = makeCtx({ spiritRootId: 'thien_kim_can', talentId: 'kiem_tam', physiqueId: 'kiem_tam_the' });
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      realmIndex: 2,
      spiritStones: 5000,
      inventory: [...ctx.player.inventory, { itemId: 'truc_co_dan', qty: 3 }],
      equipped: { weapon: 'thiet_kiem' },
    },
    world: { ...ctx.world, locationId: sect.headquartersLocationId || sect.locationId },
  };
  const joined = joinSect(ctx, sect.id);
  assert.equal(joined.ok, true);

  // Check preview before leaving
  const preview = getLeaveSectPreview(joined.ctx.player, joined.ctx.world, joined.ctx.quests, 'peaceful');
  assert.ok(preview.canLeave && preview.summaryLines.length >= 1 && preview.keepsPersonalGear === true);

  // Peaceful leave keeps gear and inventory intact, sets cooldown
  const left = leaveSect(joined.ctx, 'peaceful');
  assert.equal(left.ok, true);
  assert.equal(left.ctx.player.sectId, null);
  assert.equal(left.ctx.player.equipped.weapon, 'thiet_kiem');
  assert.equal(left.ctx.player.inventory.find((i) => i.itemId === 'truc_co_dan')?.qty, 3);
  assert.ok((left.ctx.player.sectBanUntilDay?.[sect.id] ?? 0) > left.ctx.world.day);
  assert.ok((left.ctx.player.sectLeaveHistory?.length ?? 0) === 1);

  // Cannot rejoin immediately while on ban cooldown
  const blockedRejoin = canJoinSect(left.ctx.player, sect, left.ctx.world);
  assert.equal(blockedRejoin.ok, false);
  assert.equal(blockedRejoin.blockKind, 'cooldown');

  // Rejoin after cooldown then test expulsion
  const cooledCtx: SimContext = {
    ...left.ctx,
    world: { ...left.ctx.world, day: (left.ctx.player.sectBanUntilDay?.[sect.id] ?? 0) + 5 },
  };
  const rejoined = joinSect(cooledCtx, sect.id);
  assert.equal(rejoined.ok, true);

  // Expulsion also preserves personal gear, permanently bans, and adds bounty
  const expelled = expelFromSect(rejoined.ctx, 'Vi phạm môn quy nghiêm trọng');
  assert.equal(expelled.ok, true);
  assert.equal(expelled.ctx.player.sectId, null);
  assert.equal(expelled.ctx.player.equipped.weapon, 'thiet_kiem');
  assert.ok((expelled.ctx.player.sectWantedBounty ?? 0) > 0);
  assert.ok((expelled.ctx.player.bannedFromSects ?? []).includes(sect.id));
});

// =========================================================================
// 3. Expanded 14 Spirit Roots, 12 Physiques, 14 Talents + Engine Wiring
// =========================================================================
check('S11.3-05: Normalized 14 Spirit Roots, 12 Physiques, 14 Talents with legacy IDs & full metadata', () => {
  assert.equal(SPIRIT_ROOTS.length, 14);
  assert.equal(PHYSIQUES.length, 12);
  assert.equal(TALENTS.length, 14);

  for (const legacyId of ['ngu_linh_can', 'tam_linh_can', 'song_linh_can', 'thien_hoa_can', 'loi_di_can', 'hon_don_can']) {
    assert.ok(SPIRIT_ROOT_MAP[legacyId], `Missing legacy root ${legacyId}`);
  }
  for (const legacyId of ['pham_the', 'huyen_thuy_the', 'chu_tuoc_the', 'tien_co_the']) {
    assert.ok(PHYSIQUE_MAP[legacyId], `Missing legacy physique ${legacyId}`);
  }
  for (const legacyId of ['thien_menh', 'ngo_tinh_nghich_thien', 'dan_dao_ky_tai', 'kiem_tam', 'truong_sinh', 'hoang_co_tam']) {
    assert.ok(TALENT_MAP[legacyId], `Missing legacy talent ${legacyId}`);
  }

  for (const r of SPIRIT_ROOTS) {
    assert.ok(r.lore && r.specialEffectDesc && r.activationCondition, `Root ${r.id} missing normalized fields`);
    assert.ok((r.strengths?.length ?? 0) >= 1 && (r.drawbacks?.length ?? 0) >= 1, `Root ${r.id} missing pros/cons`);
  }
  for (const p of PHYSIQUES) {
    assert.ok(p.lore && p.specialEffectDesc && p.activationCondition, `Physique ${p.id} missing normalized fields`);
    assert.ok((p.strengths?.length ?? 0) >= 1 && (p.drawbacks?.length ?? 0) >= 1, `Physique ${p.id} missing pros/cons`);
  }
  for (const t of TALENTS) {
    assert.ok(t.lore && t.specialEffectDesc && t.activationCondition, `Talent ${t.id} missing normalized fields`);
    assert.ok((t.strengths?.length ?? 0) >= 1 && (t.drawbacks?.length ?? 0) >= 1, `Talent ${t.id} missing pros/cons`);
  }
});

check('S11.3-06: Deterministic roll covers expanded Spirit Roots, Physiques, Talents across seeds', () => {
  const seenRoots = new Set<string>();
  const seenPhysiques = new Set<string>();
  const seenTalents = new Set<string>();
  for (let i = 1; i <= 900; i++) {
    const b = rollDeterministicTalentBundle(10000 + i * 7919);
    seenRoots.add(b.spiritRootId);
    seenPhysiques.add(b.physiqueId);
    seenTalents.add(b.talentId);
  }
  assert.ok(seenRoots.size >= 12, `Expected broad root diversity, got ${seenRoots.size}`);
  assert.ok(seenPhysiques.size >= 10, `Expected broad physique diversity, got ${seenPhysiques.size}`);
  assert.ok(seenTalents.size === 14, `Expected all 14 talents reachable, got ${seenTalents.size}`);
});

check('S11.3-07: Real engine impacts for pctBonus, craft bonuses, shop discounts, cultivation & tribulation resist', () => {
  const baseCtx = makeCtx({ spiritRootId: 'ngu_linh_can', physiqueId: 'pham_the', talentId: 'hoang_co_tam', seed: 101 });
  const dpsCtx = makeCtx({ spiritRootId: 'thien_kim_can', physiqueId: 'bach_ho_chien_the', talentId: 'kiem_tam', seed: 101 });
  const scholarCtx = makeCtx({ spiritRootId: 'hon_don_can', physiqueId: 'cuu_khieu_linh_the', talentId: 'ngo_tinh_nghich_thien', seed: 101 });
  const merchantCtx = makeCtx({ spiritRootId: 'tam_linh_can', physiqueId: 'pham_the', talentId: 'thuong_co_khi_van', seed: 101 });
  const smithCtx = makeCtx({ spiritRootId: 'thien_kim_can', physiqueId: 'ban_thach_the', talentId: 'khi_dao_dai_su', seed: 101 });
  const hunterCtx = makeCtx({ spiritRootId: 'phong_di_can', physiqueId: 'u_minh_the', talentId: 'tho_san_yeu_thu', seed: 101 });
  const tribCtx = makeCtx({ spiritRootId: 'loi_di_can', physiqueId: 'loi_phat_the', talentId: 'nghich_canh_cuong_hoa', seed: 101 });

  // 1. ATK & Crit pctBonus boost effective & combat stats
  const baseEff = getEffectiveStats(baseCtx.player, baseCtx.world);
  const dpsEff = getEffectiveStats(dpsCtx.player, dpsCtx.world);
  assert.ok(dpsEff.atk > baseEff.atk, 'DPS trait combo must exceed baseline ATK');
  const dpsExt = getExtendedStats(dpsCtx.player, dpsCtx.world);
  assert.ok((dpsExt.critPct ?? 0) > (getExtendedStats(baseCtx.player, baseCtx.world).critPct ?? 0));

  // 2. Hunter beastDmgPct + U Minh evaPct/lifestealPct wired
  const hunterExt = getExtendedStats(hunterCtx.player, hunterCtx.world);
  assert.equal(hunterExt.beastDmgPct, 15);
  assert.ok((hunterExt.evaPct ?? 0) >= 7);
  assert.ok((hunterExt.lifestealPct ?? 0) >= 4);
  const hunterDerived = computeCombatDerivedStats(
    hunterCtx.player,
    getEffectiveStats(hunterCtx.player, hunterCtx.world),
    hunterExt
  );
  assert.equal(hunterDerived.beastDmgPct, 15);

  // 3. Cultivation & breakthrough bonuses wired
  assert.ok(
    getCultivationRatePerDay(scholarCtx.player, scholarCtx.world) >
      getCultivationRatePerDay(baseCtx.player, baseCtx.world)
  );
  const baseBt = getBreakthroughBreakdown(baseCtx.player, getExpRequired(2, 5), baseEff, baseCtx.world);
  const scholarBt = getBreakthroughBreakdown(
    { ...scholarCtx.player, realmIndex: 2, stage: 5 },
    getExpRequired(2, 5),
    getEffectiveStats(scholarCtx.player, scholarCtx.world),
    scholarCtx.world
  );
  assert.ok(scholarBt.totalChance > baseBt.totalChance);

  // 4. Tribulation resist wired
  const baseMit = getTribulationMitigation(baseCtx.player, baseEff, baseCtx.world);
  const tribMit = getTribulationMitigation(tribCtx.player, getEffectiveStats(tribCtx.player, tribCtx.world), tribCtx.world);
  assert.ok(tribMit.totalResistPct > baseMit.totalResistPct);

  // 5. Crafting bonuses across professions wired
  const forgingRecipe = RECIPES.find((r) => r.profession === 'luyen_khi');
  assert.ok(forgingRecipe);
  assert.ok(
    getCraftSuccessRate(smithCtx.player, forgingRecipe) >
      getCraftSuccessRate(baseCtx.player, forgingRecipe)
  );

  // 6. Shop discount wired
  const richBase = { ...baseCtx, player: { ...baseCtx.player, spiritStones: 5000 } };
  const richMerc = { ...merchantCtx, player: { ...merchantCtx.player, spiritStones: 5000 } };
  const itemToBuy = ALL_ITEMS.find((i) => i.category === 'dan_duoc' && i.price >= 50 && (i.minRealm ?? 0) === 0);
  assert.ok(itemToBuy);
  const resBase = buyItem(richBase, itemToBuy.id, undefined, 1);
  const resMerc = buyItem(richMerc, itemToBuy.id, undefined, 1);
  assert.ok(resBase.ok && resMerc.ok);
  assert.ok(resMerc.ctx.player.spiritStones > resBase.ctx.player.spiritStones, 'Merchant talent must save spirit stones');
});

// =========================================================================
// 4. World Map Consolidation, Starter Town & Legacy Save Preservation
// =========================================================================
check('S11.3-08: World locations consolidated (223 total, 50 safe cities, 10 teleport hubs, starter loc_dl_binh_an_thon)', () => {
  assert.equal(LOCATIONS.length, 223);
  const urban = LOCATIONS.filter((l) => l.urbanTier === 'dai_thanh' || l.urbanTier === 'trung_thanh' || l.urbanTier === 'tieu_thanh');
  assert.equal(urban.length, 50);
  for (const c of urban) {
    assert.equal(c.enemyIds.length, 0, `Urban location ${c.id} must have 0 enemies`);
    assert.equal(c.bossIds?.length ?? 0, 0, `Urban location ${c.id} must have 0 bosses`);
  }
  assert.equal(LOCATION_MAP.pham_nhan_thanh.type, 'thanh_tri');

  const teleportLocs = LOCATIONS.filter((l) => l.hasInterContinentTeleport);
  assert.equal(teleportLocs.length, 10);
  for (const tl of teleportLocs) {
    assert.ok(STAGE11_2_MAJOR_CITY_IDS.includes(tl.id), `Unexpected teleport flag on ${tl.id}`);
  }
  for (const l of LOCATIONS) {
    assert.ok(typeof l.dangerRealm === 'number' && typeof l.recommendedMinRealm === 'number' && typeof l.recommendedMaxRealm === 'number');
  }

  const fresh = makeCtx();
  assert.equal(fresh.world.locationId, 'loc_dl_binh_an_thon');
  assert.equal(fresh.player.visitedLocations[0], 'loc_dl_binh_an_thon');
});

check('S11.3-09: Schema stays v5 and legacy saves at pham_nhan_thanh are NOT forcibly relocated', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const base = makeCtx();
  const legacySnapshot = {
    schemaVersion: 5,
    player: { ...base.player, sectId: 'thanh_van', visitedLocations: ['pham_nhan_thanh'] },
    world: { ...base.world, locationId: 'pham_nhan_thanh' },
    npcs: base.npcs,
    logs: base.logs,
    quests: base.quests,
  };
  const migrated = migrateSaveData(legacySnapshot);
  assert.ok(migrated);
  assert.equal(migrated.world.locationId, 'pham_nhan_thanh', 'Legacy save location must stay preserved');
  assert.equal(migrated.player.sectId, 'thanh_van');
  assert.equal(migrated.player.sectJoinedDay, 1);
  assert.ok(typeof migrated.player.sectBanUntilDay === 'object' && migrated.player.sectBanUntilDay !== null);
  assert.ok(Array.isArray(migrated.player.betrayedSects));
  assert.ok(Array.isArray(migrated.player.sectLeaveHistory));
});

console.log(`\nALL STAGE 11.3 REFORGE CHECKS PASSED: ${passed}/${passed}`);
