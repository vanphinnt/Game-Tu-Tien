import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ENEMIES,
  ENEMY_MAP,
  ITEM_MAP,
  LOCATION_MAP,
  LOCATIONS,
  REALMS,
  SECTS,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import { TECHNIQUE_FUSION_RECIPES } from '../src/data/items/techniqueFusionData';
import {
  DEFAULT_BOSS_LOOT_RATES,
  DEFAULT_REGULAR_LOOT_RATES,
} from '../src/data/monsterLootData';
import { WILD_LOCATION_TYPES } from '../src/data/stage11_4/locationAndMonsterExpansion';
import {
  getExpandedSectShopEntries,
  getLocationShopItems,
} from '../src/data/shopCatalogData';
import { buildSpiritRootDetail } from '../src/engine/cultivationSystem';
import { rollEnemyLootDrops } from '../src/engine/monsterLoot';
import {
  attemptBreakthrough,
  createInitialGame,
  executePlayerCombatAction,
  fuseTechniqueAction,
  getCultivationRateBreakdown,
  getCultivationRatePerDay,
  getExpRequired,
  initEnemyCombat,
  performCultivation,
  switchActiveTechnique,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import {
  AFFINITY_MULTIPLIER_TABLE,
  HON_NGUYEN_AFFINITY_CAP,
  getLocationAffinityBreakdown,
  getTechniqueCultivationMultiplier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
} from '../src/engine/techniqueAffinity';
import {
  COMPREHENSION_LEVEL_META,
  COMPREHENSION_MAX_XP,
  MAX_DAILY_COMPREHENSION_XP_PER_TECH,
  advanceCultivationComprehension,
  getTechniqueComprehensionCombatPct,
  getTechniqueComprehensionCultivationMult,
  getTechniqueComprehensionStatus,
  grantTechniqueComprehensionXp,
} from '../src/engine/techniqueComprehension';
import {
  evaluateTechniqueFusion,
  listTechniqueFusionStatuses,
} from '../src/engine/techniqueFusion';
import type { ElementType, PlayerState, TechniqueDef } from '../src/types/game';
import type { UnifiedItemQuality } from '../src/types/item';

const ALL_ELEMENTS: readonly ElementType[] = [
  'Kim',
  'Mộc',
  'Thủy',
  'Hỏa',
  'Thổ',
  'Phong',
  'Lôi',
  'Băng',
  'Quang',
  'Ám',
  'Vô',
];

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
  locationId?: string;
  comprehension?: number;
  rootAptitudeScore?: number;
}): SimContext {
  const ctx = createInitialGame({
    name: 'Đạo Hữu Test',
    gender: 'Nam',
    originId: 'tan_tu',
    personalityId: 'on_hoa',
    spiritRootId: overrides?.spiritRootId ?? 'thien_hoa_can',
    physiqueId: 'pham_the',
    talentId: 'khang_kho',
  } as unknown as Parameters<typeof createInitialGame>[0]);

  let p: PlayerState = {
    ...ctx.player,
    stats: { ...ctx.player.stats },
    knownTechniqueIds: [...ctx.player.knownTechniqueIds],
    inventory: [...ctx.player.inventory],
  };

  if (overrides?.elements) {
    p.spiritRoots = buildSpiritRootDetail(
      overrides.spiritRootId ?? 'thien_hoa_can',
      () => 0.5,
      {
        entries: overrides.elements.map((el) => ({
          element: el,
          quality: overrides.elements!.length === 1 ? 'cuc' : 'thuong',
          purityPct: overrides.elements!.length === 1 ? 94 : 74,
          mutated: el === 'Lôi' || el === 'Băng' || el === 'Phong',
        })),
        harmonyPct: overrides.elements.length === 1 ? 98 : 72,
      }
    );
  }
  if (overrides?.realmIndex !== undefined) p.realmIndex = overrides.realmIndex;
  if (overrides?.stage !== undefined) p.stage = overrides.stage;
  if (overrides?.comprehension !== undefined) {
    p.stats.comprehension = overrides.comprehension;
  }
  if (overrides?.rootAptitudeScore !== undefined && p.rootAptitude) {
    p.rootAptitude = { ...p.rootAptitude, score: overrides.rootAptitudeScore };
  }

  return {
    ...ctx,
    player: p,
    world: {
      ...ctx.world,
      locationId: overrides?.locationId ?? ctx.world.locationId,
    },
  };
}

function makeSyntheticTech(
  id: string,
  element: ElementType,
  quality: UnifiedItemQuality,
  options?: {
    supportedElements?: ElementType[];
    baseMult?: number;
    kind?: 'cultivation' | 'combat' | 'secret_art';
    maxRealm?: number;
  }
): TechniqueDef {
  return {
    id,
    name: `Công Pháp ${id}`,
    element,
    supportedElements: options?.supportedElements,
    grade: quality === 'ordinary' || quality === 'refined' ? 'pham' : 'dia',
    quality,
    rarity: 'Địa',
    minRealm: 0,
    maxCultivationRealmIndex: options?.maxRealm ?? 6,
    techniqueKind: options?.kind ?? 'cultivation',
    cultivationMult: options?.baseMult ?? 1.0,
    atkBonus: 20,
    defBonus: 15,
    mpBonus: 40,
    skills: [
      {
        id: `sk_${id}`,
        name: `Chiêu ${id}`,
        type: 'elemental',
        element,
        mpCost: 8,
        powerMult: 1.5,
        cooldown: 0,
        description: 'Chiêu thức kiểm thử',
      },
    ],
    description: 'Kiểm thử hệ thống công pháp',
  };
}

function setComprehensionXp(
  player: PlayerState,
  techId: string,
  xp: number
): PlayerState {
  const level =
    xp >= COMPREHENSION_LEVEL_META.vien_man.minXp
      ? 'vien_man'
      : xp >= COMPREHENSION_LEVEL_META.dai_thanh.minXp
        ? 'dai_thanh'
        : xp >= COMPREHENSION_LEVEL_META.tieu_thanh.minXp
          ? 'tieu_thanh'
          : 'nhap_mon';
  return {
    ...player,
    techniqueComprehension: {
      ...(player.techniqueComprehension ?? {}),
      [techId]: {
        xp,
        level,
        dailyGainDay: 1,
        dailyGainAmount: 0,
        totalDaysTrained: Math.floor(xp / 2),
        totalCombatUses: 0,
      },
    },
  };
}

// ============================================================================
// 1. IMPROVED ELEMENTAL AFFINITY TABLE & MULTI-ELEMENT / HỖN NGUYÊN RULES
// ============================================================================

check('01. Exact affinity multiplier table across all 4 qualities & relations', () => {
  const hoaCtx = makeCtx({ spiritRootId: 'thien_hoa_can', elements: ['Hỏa'] });

  const qualities: Array<{ q: UnifiedItemQuality; tier: 'low' | 'mid' | 'high' | 'extreme' }> = [
    { q: 'ordinary', tier: 'low' },
    { q: 'low', tier: 'low' },
    { q: 'mid', tier: 'mid' },
    { q: 'high', tier: 'high' },
    { q: 'extreme', tier: 'extreme' },
  ];

  for (const { q, tier } of qualities) {
    const sameTech = makeSyntheticTech(`same_${q}`, 'Hỏa', q);
    const genTech = makeSyntheticTech(`gen_${q}`, 'Mộc', q); // Mộc sinh Hỏa
    const neutralTech = makeSyntheticTech(`neu_${q}`, 'Kim', q); // Hỏa khắc Kim (tech Kim does not counter Hỏa root)
    const confTech = makeSyntheticTech(`conf_${q}`, 'Thủy', q); // Thủy khắc Hỏa
    const voTech = makeSyntheticTech(`vo_${q}`, 'Vô', q);

    assert.equal(
      getTechniqueCultivationMultiplier(hoaCtx.player, sameTech).elementalAffinityMultiplier,
      AFFINITY_MULTIPLIER_TABLE[tier].same
    );
    assert.equal(
      getTechniqueCultivationMultiplier(hoaCtx.player, genTech).elementalAffinityMultiplier,
      AFFINITY_MULTIPLIER_TABLE[tier].generating
    );
    assert.equal(
      getTechniqueCultivationMultiplier(hoaCtx.player, neutralTech).elementalAffinityMultiplier,
      AFFINITY_MULTIPLIER_TABLE[tier].neutral
    );
    assert.equal(
      getTechniqueCultivationMultiplier(hoaCtx.player, confTech).elementalAffinityMultiplier,
      AFFINITY_MULTIPLIER_TABLE[tier].conflicting
    );
    assert.equal(
      getTechniqueCultivationMultiplier(hoaCtx.player, voTech).elementalAffinityMultiplier,
      1.0
    );
  }

  // Verify directional generating rule: Mộc -> Hỏa (Mộc tech generates Hỏa root, NOT vice versa)
  const mocCtx = makeCtx({ spiritRootId: 'thien_moc_can', elements: ['Mộc'] });
  const hoaTechForMoc = makeSyntheticTech('hoa_on_moc', 'Hỏa', 'high');
  const thuyTechForMoc = makeSyntheticTech('thuy_on_moc', 'Thủy', 'high');
  assert.equal(getTechniqueCultivationMultiplier(mocCtx.player, hoaTechForMoc).relation, 'neutral');
  assert.equal(getTechniqueCultivationMultiplier(mocCtx.player, thuyTechForMoc).relation, 'generating');

  // Verify mutated root: Băng (nourishedBy Thủy, counteredBy Hỏa)
  const bangCtx = makeCtx({ spiritRootId: 'bang_di_can', elements: ['Băng'] });
  assert.equal(
    getTechniqueCultivationMultiplier(bangCtx.player, makeSyntheticTech('b1', 'Thủy', 'extreme')).relation,
    'generating'
  );
  assert.equal(
    getTechniqueCultivationMultiplier(bangCtx.player, makeSyntheticTech('b2', 'Hỏa', 'extreme')).relation,
    'conflicting'
  );
});

check('02. Hỗn Nguyên cap <= HON_NGUYEN_AFFINITY_CAP & multi-root/multi-element no stacking', () => {
  const hnCtx = makeCtx({
    spiritRootId: 'hon_don_can',
    elements: ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'],
  });
  const extremeHoa = makeSyntheticTech('hn_hoa', 'Hỏa', 'extreme', { baseMult: 1.0 });
  const hnRes = getTechniqueCultivationMultiplier(hnCtx.player, extremeHoa);
  assert.equal(hnRes.elementalAffinityMultiplier, HON_NGUYEN_AFFINITY_CAP.extreme);
  assert.ok(hnRes.elementalAffinityMultiplier <= 1.45);
  assert.ok(hnRes.elementalAffinityMultiplier < AFFINITY_MULTIPLIER_TABLE.extreme.same);

  // Multi-root secondary match never reaches pure single-root extreme 2.10
  const multiCtx = makeCtx({
    spiritRootId: 'tam_linh_can',
    elements: ['Kim', 'Mộc', 'Hỏa'],
  });
  const secMatch = getTechniqueCultivationMultiplier(
    multiCtx.player,
    makeSyntheticTech('multi_hoa', 'Hỏa', 'extreme')
  );
  assert.ok(secMatch.elementalAffinityMultiplier < AFFINITY_MULTIPLIER_TABLE.extreme.same);
  assert.ok(secMatch.elementalAffinityMultiplier > 1.0);

  // Fused multi-element technique supports all 5 elements without multiplying them together
  const singleCtx = makeCtx({ spiritRootId: 'thien_kim_can', elements: ['Kim'] });
  const nguHanh = TECHNIQUE_MAP.tech_fused_ngu_hanh_quy_nguyen;
  assert.ok(nguHanh, 'tech_fused_ngu_hanh_quy_nguyen must exist');
  const nhRes = getTechniqueCultivationMultiplier(singleCtx.player, nguHanh);
  assert.equal(nhRes.relation, 'same');
  assert.equal(
    nhRes.elementalAffinityMultiplier,
    AFFINITY_MULTIPLIER_TABLE.extreme.same,
    'Multi-element support picks single best affinity, does not stack multiplicatively'
  );
});

// ============================================================================
// 2. 11 ELEMENTS × 10 REALMS TECHNIQUE LIBRARY & ZERO TIEN SHOP MANUALS
// ============================================================================

check('03. Every (11 elements × 10 realms 0..9) has >= 3 cultivation techniques & 0 tien manuals in ordinary shops', () => {
  for (const el of ALL_ELEMENTS) {
    for (let r = 0; r <= 9; r++) {
      const matches = ALL_TECHNIQUES.filter((t) => {
        if (inferTechniqueKind(t) !== 'cultivation') return false;
        const maxR = inferMaxCultivationRealmIndex(t);
        const supportsEl =
          t.element === el || Boolean(t.supportedElements?.includes(el));
        return supportsEl && t.minRealm <= r && maxR >= r;
      });
      assert.ok(
        matches.length >= 3,
        `Element "${el}" realm ${r} (${REALMS[r]?.name}) has only ${matches.length} cultivation techniques (< 3)`
      );
    }
  }

  for (const loc of LOCATIONS) {
    if (!loc.hasShop) continue;
    const stock = getLocationShopItems(loc, ALL_ITEMS, 50);
    const bad = stock.filter(
      (it) => it.category === 'cong_phap' && (it.grade === 'tien' || it.gradeTier === 'tien' || it.rarity === 'Tiên')
    );
    assert.equal(bad.length, 0, `Shop ${loc.id} must never sell Tiên manuals`);
  }

  for (const sect of SECTS) {
    const entries = getExpandedSectShopEntries(sect, ALL_ITEMS);
    for (const e of entries) {
      const it = ITEM_MAP[e.itemId];
      assert.ok(it, `Sect ${sect.id} invalid item ${e.itemId}`);
      if (it.category === 'cong_phap') {
        assert.notEqual(it.grade, 'tien', `Sect ${sect.id} treasury must not sell Tiên manuals`);
        assert.notEqual(it.gradeTier, 'tien', `Sect ${sect.id} treasury must not sell Tiên manuals`);
      }
    }
  }
});

// ============================================================================
// 3. LOCATIONS ENVIRONMENTAL AFFINITY & WILD MONSTER POOLS
// ============================================================================

check('04. All 223 locations have valid environment traits & Location Affinity shifts real cultivation rate', () => {
  assert.equal(LOCATIONS.length, 223);
  for (const loc of LOCATIONS) {
    assert.ok(loc.dominantElement, `${loc.id} missing dominantElement`);
    assert.ok(loc.qiStability, `${loc.id} missing qiStability`);
    assert.ok(loc.specialTrait, `${loc.id} missing specialTrait`);
    assert.ok(loc.specialTraitLabel, `${loc.id} missing specialTraitLabel`);
    assert.ok(loc.envCultivationNote, `${loc.id} missing envCultivationNote`);
  }

  // Wild locations >= 3 valid enemies; cities = 0 enemies
  for (const loc of LOCATIONS) {
    if (WILD_LOCATION_TYPES.has(loc.type)) {
      assert.ok(
        loc.enemyIds.length >= 3,
        `Wild location ${loc.id} (${loc.type}) has ${loc.enemyIds.length} enemies (< 3)`
      );
      for (const eid of loc.enemyIds) {
        assert.ok(ENEMY_MAP[eid], `Location ${loc.id} references unknown enemy ${eid}`);
      }
    }
  }

  // Verify location affinity impacts getCultivationRateBreakdown cleanly
  const hoaLoc = LOCATIONS.find(
    (l) =>
      l.dominantElement === 'Hỏa' &&
      l.qiStability === 'stable' &&
      l.specialTrait !== 'ngu_hanh_dia'
  );
  const thuyLoc = LOCATIONS.find(
    (l) =>
      l.dominantElement === 'Thủy' &&
      l.qiStability === 'stable' &&
      l.specialTrait !== 'ngu_hanh_dia'
  );
  assert.ok(hoaLoc && thuyLoc, 'Must have stable Hỏa & Thủy locations');

  const hoaTech = ALL_TECHNIQUES.find(
    (t) => inferTechniqueKind(t) === 'cultivation' && t.element === 'Hỏa' && t.minRealm === 0
  )!;
  const ctxSame = makeCtx({
    spiritRootId: 'thien_hoa_can',
    elements: ['Hỏa'],
    locationId: hoaLoc.id,
  });
  ctxSame.player.knownTechniqueIds = Array.from(new Set([...ctxSame.player.knownTechniqueIds, hoaTech.id]));
  ctxSame.player.activeTechniqueId = hoaTech.id;

  const ctxConf = {
    ...ctxSame,
    world: { ...ctxSame.world, locationId: thuyLoc.id },
  };

  const brSame = getCultivationRateBreakdown(ctxSame.player, ctxSame.world);
  const brConf = getCultivationRateBreakdown(ctxConf.player, ctxConf.world);
  assert.ok(brSame.locationAffinityMultiplier > 1.0, 'Hỏa tech at Hỏa site boosts locationAffinityMultiplier');
  assert.ok(brConf.locationAffinityMultiplier < 1.0, 'Hỏa tech at Thủy site reduces locationAffinityMultiplier');
  assert.equal(
    brSame.techniqueMultiplier,
    brConf.techniqueMultiplier,
    'Location must NOT leak into techniqueMultiplier'
  );

  // Vô technique stays 1.00 on standard stable locations
  const voTech = makeSyntheticTech('vo_loc_test', 'Vô', 'mid');
  const voLocRes = getLocationAffinityBreakdown(hoaLoc, voTech, ctxSame.player);
  assert.equal(voLocRes.multiplier, 1.0);
});

// ============================================================================
// 4. TECHNIQUE COMPREHENSION SYSTEM & ANTI-EXPLOIT GUARDS
// ============================================================================

check('05. Comprehension levels, cultivation vs combat separation, switch 0 XP & daily cap', () => {
  const ctx0 = makeCtx({ spiritRootId: 'thien_hoa_can', elements: ['Hỏa'], comprehension: 20 });
  const hoaCult = ALL_TECHNIQUES.find(
    (t) => inferTechniqueKind(t) === 'cultivation' && t.element === 'Hỏa' && t.minRealm === 0
  )!;
  const combatOnlyTech = ALL_TECHNIQUES.find((t) => inferTechniqueKind(t) === 'combat')!;
  assert.ok(hoaCult && combatOnlyTech);

  // Learning & equipping grants 0 XP
  let p = {
    ...ctx0.player,
    knownTechniqueIds: Array.from(
      new Set([...ctx0.player.knownTechniqueIds, hoaCult.id, combatOnlyTech.id])
    ),
  };
  p = switchActiveTechnique(p, hoaCult.id);
  assert.equal(getTechniqueComprehensionStatus(p, hoaCult).entry.xp, 0);
  assert.equal(getTechniqueComprehensionStatus(p, hoaCult).level, 'nhap_mon');

  // Verify exact level thresholds & bonuses
  const pTieu = setComprehensionXp(p, hoaCult.id, 45);
  const pDai = setComprehensionXp(p, hoaCult.id, 140);
  const pVien = setComprehensionXp(p, hoaCult.id, 300);

  assert.equal(getTechniqueComprehensionCultivationMult(pTieu, hoaCult).bonusPct, 3);
  assert.equal(getTechniqueComprehensionCultivationMult(pDai, hoaCult).bonusPct, 7);
  assert.equal(getTechniqueComprehensionCultivationMult(pVien, hoaCult).bonusPct, 12);

  // Combat technique NEVER gets cultivation bonus even at Viên Mãn
  const pCombatVien = setComprehensionXp(p, combatOnlyTech.id, 300);
  assert.equal(getTechniqueComprehensionCultivationMult(pCombatVien, combatOnlyTech).bonusPct, 0);
  assert.equal(getTechniqueComprehensionCultivationMult(pCombatVien, combatOnlyTech).mult, 1);
  assert.equal(getTechniqueComprehensionCombatPct(pCombatVien, combatOnlyTech), 8);

  // Check real daily rate scales smoothly from Nhập Môn -> Viên Mãn (use realmIndex 3 so base rate ~30+ avoids Math.round masking +12%)
  const highQiWorld = {
    ...ctx0.world,
    locationId: (LOCATIONS.find((l) => l.qiDensity >= 2.5) ?? LOCATIONS[0]).id,
  };
  const r0 = getCultivationRatePerDay({ ...p, realmIndex: 3, activeTechniqueId: hoaCult.id }, highQiWorld);
  const rVien = getCultivationRatePerDay({ ...pVien, realmIndex: 3, activeTechniqueId: hoaCult.id }, highQiWorld);
  assert.ok(rVien > r0, `Viên Mãn rate (${rVien}) must exceed Nhập Môn (${r0})`);

  // Anti-exploit same-day cap enforcement
  let spamP = { ...p, activeTechniqueId: hoaCult.id };
  let totalDayGain = 0;
  for (let i = 0; i < 10; i++) {
    const g = grantTechniqueComprehensionXp(spamP, hoaCult.id, 8, 5);
    spamP = g.player;
    totalDayGain += g.gainedXp;
  }
  assert.equal(totalDayGain, MAX_DAILY_COMPREHENSION_XP_PER_TECH);
  assert.ok(spamP.techniqueComprehension![hoaCult.id].xp <= MAX_DAILY_COMPREHENSION_XP_PER_TECH);

  // Switching repeatedly does NOT grant XP
  const beforeSwitch = spamP.techniqueComprehension![hoaCult.id].xp;
  spamP = switchActiveTechnique(spamP, 'dan_khi_quyet');
  spamP = switchActiveTechnique(spamP, hoaCult.id);
  assert.equal(spamP.techniqueComprehension![hoaCult.id].xp, beforeSwitch);

  // Real performCultivation advances active cultivation comprehension XP & respects max cap
  const cultRun = performCultivation({ ...ctx0, player: spamP }, 5);
  assert.ok(
    cultRun.ctx.player.techniqueComprehension![hoaCult.id].xp > beforeSwitch,
    'performCultivation must grant comprehension XP'
  );

  // Real combat skill cast advances comprehension & increases damage potency at Viên Mãn
  const enemy = ENEMIES.find((e) => !e.isBoss && e.realmIndex === 0) ?? ENEMIES[0];
  const combatTechWithSkill =
    ALL_TECHNIQUES.find((t) => inferTechniqueKind(t) === 'combat' && t.skills.length > 0 && t.minRealm === 0) ??
    hoaCult;
  const basePlayer: PlayerState = {
    ...p,
    knownTechniqueIds: Array.from(new Set([...p.knownTechniqueIds, combatTechWithSkill.id])),
    activeTechniqueId: combatTechWithSkill.id,
    stats: { ...p.stats, mp: 500, maxMp: 500, hp: 500, maxHp: 500, atk: 50 },
  };
  const cbInit = initEnemyCombat(basePlayer, enemy.id);
  const castRes = executePlayerCombatAction(
    cbInit,
    basePlayer,
    { kind: 'skill', skill: combatTechWithSkill.skills[0] },
    10
  );
  assert.ok(
    (castRes.player.techniqueComprehension?.[combatTechWithSkill.id]?.xp ?? 0) > 0,
    'Casting a combat skill grants real comprehension XP'
  );
});

// ============================================================================
// 5. TECHNIQUE FUSION SYSTEM (ALL 5 FAMILIES, NEGATIVE + POSITIVE + PRESERVATION)
// ============================================================================

check('06. Technique Fusion enforces realm/components/Viên Mãn/items, preserves old skills, blocks duplicates', () => {
  assert.equal(TECHNIQUE_FUSION_RECIPES.length, 5);
  const statusesEmpty = listTechniqueFusionStatuses(makeCtx().player);
  assert.equal(statusesEmpty.length, 5);

  for (const recipe of TECHNIQUE_FUSION_RECIPES) {
    const resultTech = TECHNIQUE_MAP[recipe.resultTechniqueId];
    assert.ok(resultTech, `Result technique ${recipe.resultTechniqueId} missing`);
    assert.ok(recipe.componentTechniqueIds.length >= 2);
    for (const cid of recipe.componentTechniqueIds) {
      assert.ok(TECHNIQUE_MAP[cid], `Component technique ${cid} missing`);
    }

    // Build near-ready player first with missing Viên Mãn on last component
    let ctx = makeCtx({
      spiritRootId: 'hon_don_can',
      realmIndex: Math.max(2, recipe.minRealm ?? 0),
    });
    let p: PlayerState = {
      ...ctx.player,
      spiritStones: recipe.stoneCost + 500,
      knownTechniqueIds: Array.from(
        new Set([...ctx.player.knownTechniqueIds, ...recipe.componentTechniqueIds])
      ),
      inventory: [
        ...ctx.player.inventory,
        ...(recipe.requiredItems ?? []).map((ri) => ({ itemId: ri.itemId, qty: ri.qty })),
      ],
    };
    for (let i = 0; i < recipe.componentTechniqueIds.length; i++) {
      const xp = i === recipe.componentTechniqueIds.length - 1 ? 299 : COMPREHENSION_MAX_XP;
      p = setComprehensionXp(p, recipe.componentTechniqueIds[i], xp);
    }

    // Guard 1: component at 299 XP (Đại Thành, not Viên Mãn) MUST FAIL cleanly without consuming anything
    const failEval = evaluateTechniqueFusion(p, recipe.id)!;
    assert.equal(failEval.canFuse, false);
    const stonesBefore = p.spiritStones;
    const failExec = fuseTechniqueAction({ ...ctx, player: p }, recipe.id, false);
    assert.equal(failExec.ok, false);
    assert.equal(failExec.ctx.player.spiritStones, stonesBefore);

    // Guard 2: missing catalyst item MUST FAIL cleanly
    const pVienAll = setComprehensionXp(
      p,
      recipe.componentTechniqueIds[recipe.componentTechniqueIds.length - 1],
      COMPREHENSION_MAX_XP
    );
    const pNoItems = { ...pVienAll, inventory: [] };
    if ((recipe.requiredItems?.length ?? 0) > 0) {
      const failNoItem = fuseTechniqueAction({ ...ctx, player: pNoItems }, recipe.id, false);
      assert.equal(failNoItem.ok, false);
    }

    // Positive execution: succeeds, consumes exact stones & items, preserves branch techniques, blocks repeat
    const okExec = fuseTechniqueAction({ ...ctx, player: pVienAll }, recipe.id, true);
    assert.equal(okExec.ok, true, `Fusion ${recipe.id} should succeed: ${okExec.message}`);
    const fusedPlayer = okExec.ctx.player;
    assert.equal(fusedPlayer.spiritStones, stonesBefore - recipe.stoneCost);
    assert.ok(fusedPlayer.knownTechniqueIds.includes(recipe.resultTechniqueId));
    assert.ok(fusedPlayer.completedFusionIds?.includes(recipe.id));
    assert.equal(fusedPlayer.activeTechniqueId, recipe.resultTechniqueId);

    for (const cid of recipe.componentTechniqueIds) {
      assert.ok(
        fusedPlayer.knownTechniqueIds.includes(cid),
        `Component ${cid} must be preserved after fusion`
      );
    }
    for (const ri of recipe.requiredItems ?? []) {
      const left = fusedPlayer.inventory.find((slot) => slot.itemId === ri.itemId)?.qty ?? 0;
      assert.equal(left, 0, `Required catalyst ${ri.itemId} must be consumed cleanly`);
    }

    // Guard 3: Duplicate fusion MUST FAIL
    const dupExec = fuseTechniqueAction(okExec.ctx, recipe.id, false);
    assert.equal(dupExec.ok, false);
  }
});

// ============================================================================
// 6. LOOT RATES PRESERVED & REALM-BOUNDED DIVERSITY DROPS
// ============================================================================

check('07. Monster loot preserves base drop rates while enriching diversity within realm bounds', () => {
  assert.deepEqual(DEFAULT_REGULAR_LOOT_RATES, {
    equipmentDropChance: 0.3,
    manualDropChance: 0.12,
    pillDropChance: 0.65,
    stoneDropChance: 0.28,
  });
  assert.deepEqual(DEFAULT_BOSS_LOOT_RATES, {
    bossGuaranteedEquipment: 1,
    bossFirstKillManuals: 1,
    bossRepeatManualChance: 0.45,
    pillDropChance: 1.0,
    stoneDropChance: 0.85,
  });

  const lowEnemy = ENEMIES.find((e) => !e.isBoss && e.realmIndex === 0)!;
  const distinctDropIds = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const drops = rollEnemyLootDrops(lowEnemy, { rng: () => ((i * 37) % 100) / 100 });
    assert.ok(drops.length >= 1);
    for (const d of drops) {
      const it = ITEM_MAP[d.itemId];
      assert.ok(it, `Unknown drop ${d.itemId}`);
      assert.ok(
        (it.minRealm ?? 0) <= lowEnemy.realmIndex + 1,
        `Low enemy dropped over-realm item ${it.id} (minRealm=${it.minRealm})`
      );
      distinctDropIds.add(d.itemId);
    }
  }
  assert.ok(distinctDropIds.size >= 4, 'Regular enemy drop pool should yield diverse items');
});

// ============================================================================
// 7. SAVE SCHEMA V5 MIGRATION BACKWARD COMPATIBILITY
// ============================================================================

check('08. Schema v5 migration safely populates comprehension & fusion defaults on older saves', () => {
  const ctx = makeCtx();
  const legacyLike = JSON.parse(
    JSON.stringify({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      player: ctx.player,
      world: ctx.world,
      npcs: ctx.npcs,
      quests: ctx.quests,
      logs: ctx.logs,
    })
  );
  delete legacyLike.player.techniqueComprehension;
  delete legacyLike.player.completedFusionIds;

  const migrated = migrateSaveData(legacyLike);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.ok(Array.isArray(migrated.player.completedFusionIds));
  assert.ok(Array.isArray(migrated.player.knownTechniqueIds));
  assert.ok(migrated.player.knownTechniqueIds.includes(ctx.player.activeTechniqueId));

  // Comprehension defaults lazily & safely via engine
  const status = getTechniqueComprehensionStatus(
    migrated.player,
    TECHNIQUE_MAP[migrated.player.activeTechniqueId]
  );
  assert.equal(status.level, 'nhap_mon');
  assert.equal(status.entry.xp, 0);
});

// ============================================================================
// 8. MULTI-ARCHETYPE GAMEPLAY PROGRESSION & BALANCE SIMULATION
// ============================================================================

check('09. Multi-archetype simulation confirms balanced progression, affinity spread & no runaway', () => {
  const hoaLoc = LOCATIONS.find(
    (l) =>
      l.dominantElement === 'Hỏa' &&
      l.qiStability === 'stable' &&
      l.specialTrait !== 'ngu_hanh_dia'
  )!;
  const thuyLoc = LOCATIONS.find(
    (l) =>
      l.dominantElement === 'Thủy' &&
      l.qiStability === 'stable' &&
      l.specialTrait !== 'ngu_hanh_dia'
  )!;
  const pickFairTech = (el: ElementType) =>
    ALL_TECHNIQUES.find(
      (t) =>
        t.id.startsWith('tx_') &&
        inferTechniqueKind(t) === 'cultivation' &&
        t.element === el &&
        t.minRealm === 2
    ) ??
    ALL_TECHNIQUES.find(
      (t) =>
        t.id.startsWith('tx_') &&
        inferTechniqueKind(t) === 'cultivation' &&
        t.element === el
    )!;
  const hoaTech = pickFairTech('Hỏa');
  const thuyTech = pickFairTech('Thủy');
  const voTech = pickFairTech('Vô');

  function setupArchetype(opts: {
    label: string;
    spiritRootId: string;
    elements: ElementType[];
    techId: string;
    locationId: string;
    comprehensionXp?: number;
  }) {
    const ctx = makeCtx({
      spiritRootId: opts.spiritRootId,
      elements: opts.elements,
      realmIndex: 3,
      locationId: opts.locationId,
      comprehension: 18,
      rootAptitudeScore: 65,
    });
    let p: PlayerState = {
      ...ctx.player,
      knownTechniqueIds: Array.from(new Set([...ctx.player.knownTechniqueIds, opts.techId])),
    };
    p = switchActiveTechnique(p, opts.techId);
    if (opts.comprehensionXp) {
      p = setComprehensionXp(p, opts.techId, opts.comprehensionXp);
    }
    const br = getCultivationRateBreakdown(p, ctx.world);
    const req = getExpRequired(p.realmIndex, p.stage);
    const compAdv = advanceCultivationComprehension(p, 15, 1);
    return {
      label: opts.label,
      rate: br.dailyRate,
      techMult: br.techniqueMultiplier,
      locAffMult: br.locationAffinityMultiplier,
      daysPerSubStage: Number((req / Math.max(1, br.dailyRate)).toFixed(2)),
      xpAfter15Days: compAdv.player.techniqueComprehension?.[opts.techId]?.xp ?? 0,
    };
  }

  const singleMatched = setupArchetype({
    label: 'Thiên Hỏa Căn + Hỏa Công Pháp + Địa Hỏa Linh Mạch',
    spiritRootId: 'thien_hoa_can',
    elements: ['Hỏa'],
    techId: hoaTech.id,
    locationId: hoaLoc.id,
  });

  const singleMismatched = setupArchetype({
    label: 'Thiên Hỏa Căn + Thủy Công Pháp tại cùng Địa Hỏa Linh Mạch (Tương khắc)',
    spiritRootId: 'thien_hoa_can',
    elements: ['Hỏa'],
    techId: thuyTech.id,
    locationId: hoaLoc.id,
  });

  const hoaTechAtThuySite = setupArchetype({
    label: 'Thiên Hỏa Căn + Hỏa Công Pháp tại Thủy Linh Mạch (Khắc địa mạch)',
    spiritRootId: 'thien_hoa_can',
    elements: ['Hỏa'],
    techId: hoaTech.id,
    locationId: thuyLoc.id,
  });

  const multiRootMixed = setupArchetype({
    label: 'Tam Linh Căn (Kim/Mộc/Hỏa) + Hỏa Công Pháp + Địa Hỏa',
    spiritRootId: 'tam_linh_can',
    elements: ['Kim', 'Mộc', 'Hỏa'],
    techId: hoaTech.id,
    locationId: hoaLoc.id,
  });

  const honNguyenFused = setupArchetype({
    label: 'Hỗn Nguyên + Ngũ Hành Quy Nguyên Kinh + Viên Mãn',
    spiritRootId: 'hon_don_can',
    elements: ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'],
    techId: 'tech_fused_ngu_hanh_quy_nguyen',
    locationId: hoaLoc.id,
    comprehensionXp: COMPREHENSION_MAX_XP,
  });

  const voAttribute = setupArchetype({
    label: 'Thiên Hỏa Căn + Vô Thuộc Tính Công Pháp tại Địa Hỏa',
    spiritRootId: 'thien_hoa_can',
    elements: ['Hỏa'],
    techId: voTech.id,
    locationId: hoaLoc.id,
  });

  console.log('BALANCE_SIM:', JSON.stringify([
    singleMatched,
    singleMismatched,
    hoaTechAtThuySite,
    multiRootMixed,
    honNguyenFused,
    voAttribute,
  ], null, 2));

  assert.ok(singleMatched.rate > voAttribute.rate, 'Matched element should outperform Vô');
  assert.ok(voAttribute.rate > singleMismatched.rate, 'Vô should outperform conflicting tech at same location');
  assert.ok(singleMatched.rate > multiRootMixed.rate, 'Pure Thiên Linh Căn outpaces 3-root on same tech');
  assert.ok(
    honNguyenFused.rate / singleMismatched.rate <= 12,
    'Power spread stays within balanced non-runaway bounds'
  );
  assert.ok(
    singleMatched.daysPerSubStage >= 10 &&
      singleMismatched.daysPerSubStage <= 2000 &&
      singleMismatched.daysPerSubStage > singleMatched.daysPerSubStage * 2,
    'Days per sub-stage scale realistically without softlock or instant runaway'
  );
});

check('10. Breakthrough blocks cleanly when active technique maxRealm < targetRealm', () => {
  const lowTech = ALL_TECHNIQUES.find(
    (t) => inferTechniqueKind(t) === 'cultivation' && inferMaxCultivationRealmIndex(t) === 1
  );
  assert.ok(lowTech, 'Must have Trúc Cơ capped technique');
  const ctx = makeCtx({ realmIndex: 1, stage: 9 });
  let p = {
    ...ctx.player,
    knownTechniqueIds: Array.from(new Set([...ctx.player.knownTechniqueIds, lowTech.id])),
    activeTechniqueId: lowTech.id,
    exp: getExpRequired(1, 9) + 50,
    bottleneck: true,
    foundationPath: 'nhan' as const,
  };
  const bt = attemptBreakthrough({ ...ctx, player: p });
  assert.equal(bt.ctx.player.realmIndex, 1, 'Breakthrough above active technique maxRealm must fail');
});

console.log(`\nALL ${passed} STAGE 11.4 EXTENDED REFORGE CHECKS PASSED!`);
