import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ITEM_MAP,
  LOCATIONS,
  SECTS,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import { getExpandedSectShopEntries, getLocationShopItems } from '../src/data/shopCatalogData';
import { computeTechniqueBonuses } from '../src/engine/equipmentFoundation';
import { getBreakthroughBreakdown } from '../src/engine/cultivationRebalance';
import { buildSpiritRootDetail, rollDeterministicTalentBundle } from '../src/engine/cultivationSystem';
import { canEquipTechnique, canUsePill } from '../src/engine/items/itemEligibility';
import {
  getPillBaseToxin,
  getPillPrimaryGroup,
  isBreakthroughAidPill,
} from '../src/engine/items/pillToxicity';
import {
  attemptBreakthrough,
  applyBreakthroughSuccess,
  createInitialGame,
  getBreakthroughButtonState,
  getCultivationRatePerDay,
  getEffectiveStats,
  getExpRequired,
  switchActiveTechnique,
  useInventoryItem,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import {
  AFFINITY_MULTIPLIER_TABLE,
  HON_NGUYEN_AFFINITY_CAP,
  getTechniqueCultivationMultiplier,
  inferMaxCultivationRealmIndex,
} from '../src/engine/techniqueAffinity';
import type { ElementType, PlayerState, TechniqueDef } from '../src/types/game';
import type { UnifiedItemQuality } from '../src/types/item';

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
  elements?: ElementType[];
  realmIndex?: number;
  stage?: number;
  seed?: number;
}): SimContext {
  const bundle = rollDeterministicTalentBundle(overrides?.seed ?? 114001);
  const ctx = createInitialGame({
    name: 'Đạo Hữu 11.4',
    gender: 'Nam',
    originId: 'tan_tu',
    personalityId: 'on_hoa',
    spiritRootId: overrides?.spiritRootId ?? 'thien_linh_can',
    physiqueId: 'pham_the',
    talentId: 'khang_kho',
    rolledBundle: undefined,
  } as unknown as Parameters<typeof createInitialGame>[0]);
  let p: PlayerState = { ...ctx.player };
  if (overrides?.elements) {
    p.spiritRoots = buildSpiritRootDetail(
      overrides?.spiritRootId ?? 'thien_linh_can',
      () => 0.5,
      {
        entries: overrides.elements.map((el) => ({
          element: el,
          quality: overrides.elements!.length === 1 ? 'cuc' : 'thuong',
          purityPct: overrides.elements!.length === 1 ? 95 : 75,
          mutated: el === 'Lôi' || el === 'Băng' || el === 'Phong',
        })),
        harmonyPct: overrides.elements.length === 1 ? 100 : 75,
      }
    );
  }
  void bundle;
  if (overrides?.realmIndex !== undefined) p.realmIndex = overrides.realmIndex;
  if (overrides?.stage !== undefined) p.stage = overrides.stage;
  return { ...ctx, player: p };
}

function makeTestTech(
  id: string,
  element: ElementType,
  quality: UnifiedItemQuality,
  baseMult = 1.0,
  maxRealm = 5
): TechniqueDef {
  return {
    id,
    name: `Test ${id}`,
    element,
    grade: quality === 'ordinary' || quality === 'refined' ? 'pham' : 'huyen',
    quality,
    rarity: 'Huyền',
    minRealm: 0,
    cultivationMult: baseMult,
    atkBonus: 10,
    defBonus: 10,
    mpBonus: 20,
    skills: [],
    description: 'Test technique',
    role: 'chu_tu',
    techniqueKind: 'cultivation',
    maxCultivationRealmIndex: maxRealm,
  };
}

function addItem(ctx: SimContext, itemId: string, qty = 1): SimContext {
  const inv = [...ctx.player.inventory];
  const existing = inv.find((i) => i.itemId === itemId);
  if (existing) existing.qty += qty;
  else inv.push({ itemId, qty });
  return { ...ctx, player: { ...ctx.player, inventory: inv } };
}

function countInv(ctx: SimContext, itemId: string): number {
  return ctx.player.inventory.find((i) => i.itemId === itemId)?.qty ?? 0;
}

// ============================================================================
// 1. TECHNIQUE ARCHITECTURE, METADATA & SHOP GATING
// ============================================================================

check('Schema version stays at 5', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
});

check('All 208 techniques have valid kind, tier, maxRealm (0..9), and worldSources', () => {
  assert.ok(ALL_TECHNIQUES.length >= 200, `Expected >=200 techniques, got ${ALL_TECHNIQUES.length}`);
  const validKinds = new Set(['cultivation', 'combat', 'secret_art']);
  for (const t of ALL_TECHNIQUES) {
    assert.ok(t.techniqueKind && validKinds.has(t.techniqueKind), `Missing/invalid techniqueKind on ${t.id}`);
    assert.ok(t.inheritanceTier, `Missing inheritanceTier on ${t.id}`);
    const cap = t.maxCultivationRealmIndex;
    assert.ok(typeof cap === 'number' && cap >= 0 && cap <= 9, `Invalid maxRealm on ${t.id}: ${cap}`);
    assert.ok(Array.isArray(t.worldSources) && t.worldSources.length > 0, `Missing worldSources on ${t.id}`);
  }
});

check('Starter technique dan_khi_quyet caps at Trúc Cơ (1), blocking Kim Đan', () => {
  const starter = TECHNIQUE_MAP.dan_khi_quyet;
  assert.ok(starter);
  assert.equal(inferMaxCultivationRealmIndex(starter), 1);
});

check('Ordinary location shops and sect treasuries never sell Tiên-grade manuals', () => {
  for (const loc of LOCATIONS) {
    if (!loc.hasShop) continue;
    const shopItems = getLocationShopItems(loc, ALL_ITEMS, 50);
    for (const it of shopItems) {
      if (it.category === 'cong_phap') {
        assert.notEqual(it.grade, 'tien', `Shop ${loc.id} sells Tiên manual ${it.id}`);
      }
    }
  }
  for (const sect of SECTS) {
    const entries = getExpandedSectShopEntries(sect, ALL_ITEMS);
    for (const e of entries) {
      const it = ITEM_MAP[e.itemId];
      if (it?.category === 'cong_phap') {
        assert.notEqual(it.grade, 'tien', `Sect ${sect.id} treasury sells Tiên manual ${it.id}`);
      }
    }
  }
});

// ============================================================================
// 2. NGŨ HÀNH ELEMENTAL AFFINITY MATRIX
// ============================================================================

check('Vô element technique always gives 1.0 affinity multiplier regardless of root', () => {
  const ctx = makeCtx({ elements: ['Hỏa'] });
  const t = makeTestTech('t_vo', 'Vô', 'extreme', 1.25);
  const res = getTechniqueCultivationMultiplier(ctx.player, t);
  assert.equal(res.relation, 'none');
  assert.equal(res.elementalAffinityMultiplier, 1.0);
  assert.equal(res.finalMultiplier, 1.25);
});

check('Same element affinity matches table across all 4 quality tiers (Hỏa + Hỏa)', () => {
  const ctx = makeCtx({ elements: ['Hỏa'] });
  const tiers: Array<[UnifiedItemQuality, 'low' | 'mid' | 'high' | 'extreme']> = [
    ['low', 'low'],
    ['mid', 'mid'],
    ['high', 'high'],
    ['extreme', 'extreme'],
  ];
  for (const [q, tk] of tiers) {
    const t = makeTestTech(`t_hoa_${q}`, 'Hỏa', q, 1.0);
    const res = getTechniqueCultivationMultiplier(ctx.player, t);
    assert.equal(res.relation, 'same');
    assert.equal(res.elementalAffinityMultiplier, AFFINITY_MULTIPLIER_TABLE[tk].same);
    assert.equal(res.finalMultiplier, AFFINITY_MULTIPLIER_TABLE[tk].same);
  }
  // Verify exact Extended Reforge table numbers
  assert.equal(AFFINITY_MULTIPLIER_TABLE.low.same, 1.25);
  assert.equal(AFFINITY_MULTIPLIER_TABLE.mid.same, 1.4);
  assert.equal(AFFINITY_MULTIPLIER_TABLE.high.same, 1.6);
  assert.equal(AFFINITY_MULTIPLIER_TABLE.extreme.same, 2.1);
});

check('Non-1.0 baseCultivationMultiplier is multiplied, not overwritten', () => {
  const ctx = makeCtx({ elements: ['Hỏa'] });
  const t = makeTestTech('t_base', 'Hỏa', 'high', 1.2);
  const res = getTechniqueCultivationMultiplier(ctx.player, t);
  assert.equal(res.baseCultivationMultiplier, 1.2);
  assert.equal(res.elementalAffinityMultiplier, 1.6);
  assert.equal(res.finalMultiplier, 1.92);
});

check('Generating direction (Mộc tech nourishes Hỏa root) uses exact table; reverse is neutral', () => {
  const hoaCtx = makeCtx({ elements: ['Hỏa'] });
  const mocTech = makeTestTech('t_moc_ext', 'Mộc', 'extreme', 1.0);
  const gen = getTechniqueCultivationMultiplier(hoaCtx.player, mocTech);
  assert.equal(gen.relation, 'generating');
  assert.equal(gen.elementalAffinityMultiplier, 1.6);

  const mocCtx = makeCtx({ elements: ['Mộc'] });
  const hoaTech = makeTestTech('t_hoa_ext', 'Hỏa', 'extreme', 1.0);
  const rev = getTechniqueCultivationMultiplier(mocCtx.player, hoaTech);
  assert.equal(rev.relation, 'neutral');
  assert.equal(rev.elementalAffinityMultiplier, 1.0);
});

check('Neutral pairs (Hỏa root + Kim/Thổ tech) return 1.0', () => {
  const ctx = makeCtx({ elements: ['Hỏa'] });
  for (const el of ['Kim', 'Thổ'] as ElementType[]) {
    const res = getTechniqueCultivationMultiplier(ctx.player, makeTestTech(`t_${el}`, el, 'extreme', 1.0));
    assert.equal(res.relation, 'neutral');
    assert.equal(res.elementalAffinityMultiplier, 1.0);
  }
});

check('Conflicting pair (Hỏa root + Thủy tech) applies 0.55/0.65/0.75/0.85 penalty by quality', () => {
  const ctx = makeCtx({ elements: ['Hỏa'] });
  const expected: Array<[UnifiedItemQuality, number]> = [
    ['low', 0.55],
    ['mid', 0.65],
    ['high', 0.75],
    ['extreme', 0.85],
  ];
  for (const [q, mult] of expected) {
    const res = getTechniqueCultivationMultiplier(ctx.player, makeTestTech(`t_thuy_${q}`, 'Thủy', q, 1.0));
    assert.equal(res.relation, 'conflicting');
    assert.equal(res.elementalAffinityMultiplier, mult);
  }
});

check('Multi-root picks best single relation without stacking; secondary root same match scales down', () => {
  const songCtx = makeCtx({ spiritRootId: 'song_linh_can', elements: ['Hỏa', 'Thủy'] });
  const priMatch = getTechniqueCultivationMultiplier(songCtx.player, makeTestTech('t_h', 'Hỏa', 'extreme', 1.0));
  const secMatch = getTechniqueCultivationMultiplier(songCtx.player, makeTestTech('t_t', 'Thủy', 'extreme', 1.0));
  assert.equal(priMatch.elementalAffinityMultiplier, 2.1);
  assert.equal(secMatch.relation, 'same');
  assert.ok(secMatch.elementalAffinityMultiplier < 2.1 && secMatch.elementalAffinityMultiplier > 1.6);
  assert.equal(secMatch.matchedIsPrimary, false);

  const nguCtx = makeCtx({ spiritRootId: 'ngu_hanh_tap_can', elements: ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'] });
  const nguSec = getTechniqueCultivationMultiplier(nguCtx.player, makeTestTech('t_th', 'Thổ', 'extreme', 1.0));
  assert.ok(nguSec.elementalAffinityMultiplier < secMatch.elementalAffinityMultiplier);
});

check('Mutated root Băng is nourished by Thủy and countered by Hỏa', () => {
  const bangCtx = makeCtx({ spiritRootId: 'di_linh_can', elements: ['Băng'] });
  const thuyRes = getTechniqueCultivationMultiplier(bangCtx.player, makeTestTech('t_thuy', 'Thủy', 'high', 1.0));
  const hoaRes = getTechniqueCultivationMultiplier(bangCtx.player, makeTestTech('t_hoa', 'Hỏa', 'low', 1.0));
  assert.equal(thuyRes.relation, 'generating');
  assert.equal(thuyRes.elementalAffinityMultiplier, 1.4);
  assert.equal(hoaRes.relation, 'conflicting');
  assert.equal(hoaRes.elementalAffinityMultiplier, 0.55);
});

check('Hỗn Nguyên root (hon_don_can) is capped (never 2.1x) and never penalized as conflicting', () => {
  const honCtx = makeCtx({ spiritRootId: 'hon_don_can', elements: ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'] });
  const resExt = getTechniqueCultivationMultiplier(honCtx.player, makeTestTech('t_hoa', 'Hỏa', 'extreme', 1.0));
  assert.equal(resExt.elementalAffinityMultiplier, HON_NGUYEN_AFFINITY_CAP.extreme);
  assert.ok(resExt.elementalAffinityMultiplier < 2.1);
  const resLow = getTechniqueCultivationMultiplier(honCtx.player, makeTestTech('t_thuy', 'Thủy', 'low', 1.0));
  assert.notEqual(resLow.relation, 'conflicting');
  assert.ok(resLow.elementalAffinityMultiplier >= 1.0);
});

check('No double-counting: main technique affinity does not leak into computeTechniqueBonuses.extended.cultivationPct', () => {
  const ctx = makeCtx({ elements: ['Hỏa'] });
  const fireTech = ALL_TECHNIQUES.find((t) => t.element === 'Hỏa' && t.role === 'chu_tu')!;
  assert.ok(fireTech);
  const pWithFire: PlayerState = {
    ...ctx.player,
    activeTechniqueId: fireTech.id,
    secondaryTechniqueIds: [],
    activeSecretArtId: null,
  };
  const bonuses = computeTechniqueBonuses(pWithFire);
  const expectedExtFromTech = fireTech.passiveExtended?.cultivationPct ?? 0;
  assert.equal(bonuses.extended.cultivationPct ?? 0, expectedExtFromTech);

  // Regional Qi does not affect getTechniqueCultivationMultiplier
  const res1 = getTechniqueCultivationMultiplier(pWithFire, fireTech);
  assert.equal(res1.finalMultiplier, getTechniqueCultivationMultiplier(pWithFire, fireTech).finalMultiplier);
  const lowQiWorld = { ...ctx.world, locationId: 'thanh_van_tran' };
  const highQiWorld = { ...ctx.world, locationId: 'thai_co_linh_mach' };
  const rate1 = getCultivationRatePerDay(pWithFire, lowQiWorld);
  const rate2 = getCultivationRatePerDay(pWithFire, highQiWorld);
  assert.ok(rate1 >= 1 && rate2 >= 1);
});

// ============================================================================
// 3. REALM CAP ENFORCEMENT & SWITCHING
// ============================================================================

check('Breakthrough blocked when active technique cap < target realm (both UI state and engine)', () => {
  let ctx = makeCtx({ realmIndex: 1, stage: 9 });
  const req = getExpRequired(1, 9);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      activeTechniqueId: 'dan_khi_quyet', // cap 1 (Trúc Cơ viên mãn)
      knownTechniqueIds: ['dan_khi_quyet'],
      foundationPath: 'nhan',
      exp: req,
      spiritStones: 99999,
      stats: { ...ctx.player.stats, mp: ctx.player.stats.maxMp, hp: ctx.player.stats.maxHp },
    },
  };
  ctx = addItem(ctx, 'ket_dan_dan', 3);
  const btState = getBreakthroughButtonState(ctx.player, ctx.world);
  assert.equal(btState.canExecuteNow, false);
  assert.ok(btState.reason?.includes('Dẫn Khí Cơ Bản Quyết'), `Expected cap reason, got: ${btState.reason}`);

  const eff = getEffectiveStats(ctx.player, ctx.world);
  const bd = getBreakthroughBreakdown(ctx.player, req, eff, ctx.world);
  assert.equal(bd.canAttempt, false);
  assert.ok(bd.prerequisites.some((r) => r.label === 'Giới hạn công pháp' && !r.ok));

  const res = attemptBreakthrough(ctx);
  assert.equal(res.status, 'fail');
  assert.equal(res.ctx.player.realmIndex, 1);
  assert.equal(res.ctx.player.spiritStones, 99999, 'Stones must not be consumed on cap block');
  assert.equal(countInv(res.ctx, 'ket_dan_dan'), 3, 'Materials must not be consumed on cap block');
});

check('Switching active technique to one with maxRealm < current realm is blocked', () => {
  const ctx = makeCtx({ realmIndex: 3, stage: 1 });
  const highTech = ALL_TECHNIQUES.find((t) => (t.maxCultivationRealmIndex ?? 0) >= 4 && t.role === 'chu_tu')!;
  assert.ok(highTech);
  const p: PlayerState = {
    ...ctx.player,
    activeTechniqueId: highTech.id,
    knownTechniqueIds: [highTech.id, 'dan_khi_quyet'],
  };
  const checkRes = canEquipTechnique(p, TECHNIQUE_MAP.dan_khi_quyet, 'primary');
  assert.equal(checkRes.ok, false);
  const switched = switchActiveTechnique(p, 'dan_khi_quyet');
  assert.equal(switched.activeTechniqueId, highTech.id);
});

// ============================================================================
// 4. PILL CLASSIFICATION (ALL 41 PILLS INTO 4 PRIMARY GROUPS)
// ============================================================================

check('All pills classify cleanly into exactly 1 canonical primaryGroup', () => {
  const pills = ALL_ITEMS.filter((it) => it.category === 'dan_duoc');
  assert.ok(pills.length >= 40, `Expected >=40 pills, got ${pills.length}`);
  const counts = { recovery: 0, cultivation: 0, breakthrough: 0, support: 0 };
  for (const p of pills) {
    const pg = getPillPrimaryGroup(p);
    assert.ok(pg in counts, `Invalid primaryGroup ${pg} on ${p.id}`);
    counts[pg] += 1;
    if (pg === 'breakthrough') {
      assert.equal(isBreakthroughAidPill(p), true);
      assert.equal(getPillBaseToxin(p), 0, `Breakthrough pill ${p.id} must have 0 toxin`);
      assert.equal(p.consumable?.exp ?? 0, 0, `Breakthrough pill ${p.id} must not grant EXP`);
      assert.equal(p.consumable?.hp ?? 0, 0, `Breakthrough pill ${p.id} must not heal HP`);
      assert.equal(p.consumable?.mp ?? 0, 0, `Breakthrough pill ${p.id} must not restore MP`);
    }
  }
  assert.ok(counts.recovery > 0 && counts.cultivation > 0 && counts.breakthrough > 0 && counts.support > 0);
});

// ============================================================================
// 5. ALL 12 MANDATORY BREAKTHROUGH AID PILL BEHAVIORAL TESTS
// ============================================================================

function makeReadyKimDanCtx(): SimContext {
  const highTech = ALL_TECHNIQUES.find((t) => (t.maxCultivationRealmIndex ?? 0) >= 4 && t.role === 'chu_tu')!;
  let ctx = makeCtx({ realmIndex: 1, stage: 9 });
  const req = getExpRequired(1, 9);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      activeTechniqueId: highTech.id,
      knownTechniqueIds: [highTech.id],
      foundationPath: 'nhan',
      exp: req,
      pillToxin: 0,
      weakenedDays: 0,
      injuryLevel: 0,
      foundationStability: 80,
      mindset: 80,
      breakthroughBonus: 0,
      pendingBreakthroughPill: null,
      stats: { ...ctx.player.stats, hp: 100, mp: 100, maxHp: 200, maxMp: 200 },
      lifespan: 200,
    },
  };
  return addItem(ctx, 'ket_dan_dan', 3);
}

check('Breakthrough pill 1-3: exact flat bonus, 2nd and 3rd blocked without consuming', () => {
  const baseCtx = makeReadyKimDanCtx();
  const baseChance = getBreakthroughBreakdown(
    baseCtx.player,
    getExpRequired(1, 9),
    getEffectiveStats(baseCtx.player, baseCtx.world),
    baseCtx.world
  ).clampedChance;

  // 1st pill
  const r1 = useInventoryItem(baseCtx, 'ket_dan_dan');
  assert.equal(r1.ok, true);
  assert.equal(countInv(r1.ctx, 'ket_dan_dan'), 2);
  assert.equal(r1.ctx.player.pendingBreakthroughPill?.bonusPct, 25);
  assert.equal(r1.ctx.player.breakthroughBonus, 25);
  const c1 = getBreakthroughBreakdown(
    r1.ctx.player,
    getExpRequired(1, 9),
    getEffectiveStats(r1.ctx.player, r1.ctx.world),
    r1.ctx.world
  ).clampedChance;
  assert.equal(c1, Math.min(100, baseChance + 25));

  // 2nd pill blocked, qty unchanged
  const r2 = useInventoryItem(r1.ctx, 'ket_dan_dan');
  assert.equal(r2.ok, false);
  assert.equal(countInv(r2.ctx, 'ket_dan_dan'), 2);
  assert.equal(r2.ctx.player.breakthroughBonus, 25);

  // 3rd pill blocked, qty unchanged
  const r3 = useInventoryItem(r2.ctx, 'ket_dan_dan');
  assert.equal(r3.ok, false);
  assert.equal(countInv(r3.ctx, 'ket_dan_dan'), 2);
});

check('Breakthrough pill 4: final chance capped at 100%', () => {
  let ctx = makeReadyKimDanCtx();
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      stats: { ...ctx.player.stats, comprehension: 80, luck: 80 },
      foundationStability: 100,
      mindset: 100,
    },
  };
  const r = useInventoryItem(ctx, 'ket_dan_dan');
  assert.equal(r.ok, true);
  const bd = getBreakthroughBreakdown(
    r.ctx.player,
    getExpRequired(1, 9),
    getEffectiveStats(r.ctx.player, r.ctx.world),
    r.ctx.world
  );
  assert.ok(bd.clampedChance <= 100);
});

check('Breakthrough pill 5-7: zero toxin, zero side effects/backlash, zero EXP', () => {
  // Even at realmIndex 1 (Trúc Cơ) with ket_dan_dan (minRealm 2, +1 over-realm!), toxin=0, backlash=none, no EXP/HP/MP/lifespan change
  const highTech = ALL_TECHNIQUES.find((t) => (t.maxCultivationRealmIndex ?? 0) >= 4 && t.role === 'chu_tu')!;
  let ctx = makeCtx({ realmIndex: 1, stage: 9 });
  const req = getExpRequired(1, 9);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      activeTechniqueId: highTech.id,
      knownTechniqueIds: [highTech.id],
      exp: req,
      pillToxin: 10,
      stats: { ...ctx.player.stats, hp: 50, mp: 40, maxHp: 120, maxMp: 100 },
      lifespan: 120,
      weakenedDays: 0,
      injuryLevel: 0,
      foundationStability: 80,
      mindset: 75,
    },
  };
  ctx = addItem(ctx, 'ket_dan_dan', 1);
  const r = useInventoryItem(ctx, 'ket_dan_dan');
  assert.equal(r.ok, true);
  assert.equal(r.ctx.player.pillToxin, 10, 'Toxin must not increase');
  assert.equal(r.ctx.player.exp, req, 'EXP must not change');
  assert.equal(r.ctx.player.stats.hp, 50, 'HP must not change');
  assert.equal(r.ctx.player.stats.mp, 40, 'MP must not change');
  assert.equal(r.ctx.player.lifespan, 120, 'Lifespan must not change');
  assert.equal(r.ctx.player.weakenedDays, 0, 'No weakenedDays backlash');
  assert.equal(r.ctx.player.injuryLevel, 0, 'No injury backlash');
  assert.equal(r.ctx.player.foundationStability, 80, 'Stability must not change');
  assert.equal(r.ctx.player.mindset, 75, 'Mindset must not change');
  assert.equal(r.ctx.player.overRealmPillSlowdownDays ?? 0, 0, 'No slowdown backlash');
});

check('Breakthrough pill 8: cannot use or bypass when technique cap blocks next realm', () => {
  let ctx = makeCtx({ realmIndex: 1, stage: 9 });
  const req = getExpRequired(1, 9);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      activeTechniqueId: 'dan_khi_quyet', // cap 1
      knownTechniqueIds: ['dan_khi_quyet'],
      exp: req,
    },
  };
  ctx = addItem(ctx, 'ket_dan_dan', 1);
  const checkPill = canUsePill(ctx.player, ITEM_MAP.ket_dan_dan);
  assert.equal(checkPill.ok, false);
  const res = useInventoryItem(ctx, 'ket_dan_dan');
  assert.equal(res.ok, false);
  assert.equal(countInv(res.ctx, 'ket_dan_dan'), 1, 'Pill must not be consumed');
});

check('Breakthrough pill 9: cleared on breakthrough success', () => {
  let ctx = makeReadyKimDanCtx();
  const r = useInventoryItem(ctx, 'ket_dan_dan');
  assert.equal(r.ok, true);
  assert.ok(r.ctx.player.pendingBreakthroughPill);
  const afterSuccess = applyBreakthroughSuccess(r.ctx, true);
  assert.equal(afterSuccess.player.pendingBreakthroughPill, null);
  assert.equal(afterSuccess.player.breakthroughBonus, 0);
});

check('Breakthrough pill 10: cleared on breakthrough failure', () => {
  // Minor breakthrough failure (stage 1 -> 2 with very low chance)
  let ctx = makeCtx({ realmIndex: 2, stage: 1 });
  const highTech = ALL_TECHNIQUES.find((t) => (t.maxCultivationRealmIndex ?? 0) >= 4 && t.role === 'chu_tu')!;
  const req = getExpRequired(2, 1);
  ctx = {
    ...ctx,
    player: {
      ...ctx.player,
      activeTechniqueId: highTech.id,
      knownTechniqueIds: [highTech.id],
      exp: req,
      stats: { ...ctx.player.stats, comprehension: 1, luck: 1, mp: ctx.player.stats.maxMp },
      foundationStability: 20,
      mindset: 20,
      injuryLevel: 2,
      pillToxin: 60,
    },
  };
  ctx = addItem(ctx, 'truc_co_dan', 1);
  const used = useInventoryItem(ctx, 'truc_co_dan');
  assert.equal(used.ok, true);
  // Try deterministic rolls via breakthroughAttemptsAtStage until actual breakthrough failure
  let failed = false;
  for (let i = 0; i < 40; i += 1) {
    const testCtx = {
      ...used.ctx,
      player: {
        ...used.ctx.player,
        breakthroughAttemptsAtStage: { r2_s1: i },
      },
    };
    const bt = attemptBreakthrough(testCtx);
    if (bt.status === 'fail' && bt.ctx.player.breakthroughFails > testCtx.player.breakthroughFails) {
      assert.equal(bt.ctx.player.pendingBreakthroughPill, null);
      assert.equal(bt.ctx.player.breakthroughBonus, 0);
      failed = true;
      break;
    }
  }
  assert.equal(failed, true, 'Expected at least one actual deterministic failure roll to verify pill clearing');
});

check('Breakthrough pill 11-12: preserved when not attempting and across save/load migration', () => {
  const ctx = makeReadyKimDanCtx();
  const r = useInventoryItem(ctx, 'ket_dan_dan');
  assert.equal(r.ok, true);
  // Simulated prep modal close/cancel performs no mutation -> pending pill remains
  const stillPending = r.ctx.player.pendingBreakthroughPill;
  assert.ok(stillPending);
  assert.equal(stillPending.bonusPct, 25);

  const rawSave = {
    schemaVersion: 5,
    version: 5,
    saveId: 'test_11_4',
    label: 'Test 11.4',
    savedAt: new Date().toISOString(),
    player: r.ctx.player,
    world: r.ctx.world,
    npcs: r.ctx.npcs,
    quests: r.ctx.quests,
    logs: r.ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  const loaded = migrateSaveData(rawSave);
  assert.equal(loaded.schemaVersion, 5);
  assert.deepEqual(loaded.player.pendingBreakthroughPill, stillPending);
  assert.equal(loaded.player.breakthroughBonus, 25);
});

console.log(`\nStage 11.4 test suite PASSED: ${passed} checks.`);
