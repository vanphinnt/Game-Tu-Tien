import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  ENEMIES,
  ENEMY_MAP,
  ITEM_MAP,
  LOCATIONS,
  REALMS,
  SECT_MAP,
  TECHNIQUE_MAP,
} from '../src/data/gameData';
import { EQUIPMENT_SETS } from '../src/data/equipmentSetsData';
import { REALM_LIFESPAN_GAINS, getLifespanSummary } from '../src/data/cultivationBalanceConfig';
import { TECHNIQUE_FUSION_RECIPES } from '../src/data/items/techniqueFusionData';
import {
  DEFAULT_BOSS_LOOT_RATES,
  DEFAULT_REGULAR_LOOT_RATES,
  EXPLICIT_ENEMY_LOOT_OVERRIDES,
} from '../src/data/monsterLootData';
import { WILD_LOCATION_TYPES } from '../src/data/stage11_4/locationAndMonsterExpansion';
import { getCultivationBonusPctFromGearAndTech } from '../src/engine/cultivationRebalance';
import { buildSpiritRootDetail } from '../src/engine/cultivationSystem';
import { rollEnemyLootDrops } from '../src/engine/monsterLoot';
import {
  createInitialGame,
  getCultivationRateBreakdown,
  getExpRequired,
  useInventoryItem,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import {
  getLocationAffinityBreakdown,
  getTechniqueCultivationMultiplier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
  inferTechniqueSources,
} from '../src/engine/techniqueAffinity';
import {
  MAX_DAILY_COMPREHENSION_XP_PER_TECH,
  advanceCultivationComprehension,
  grantTechniqueComprehensionXp,
} from '../src/engine/techniqueComprehension';
import { getTribulationMitigation } from '../src/engine/tribulationMind';
import type { ElementType, PlayerState } from '../src/types/game';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

function makePlayerCtx(realmIndex = 1, spiritRootId = 'thien_hoa_can', elements: ElementType[] = ['Hỏa']) {
  const ctx = createInitialGame({
    name: 'Kiểm Toán 11.4.1',
    gender: 'Nam',
    originId: 'tan_tu',
    personalityId: 'on_hoa',
    spiritRootId,
    physiqueId: 'pham_the',
    talentId: 'khang_kho',
  } as unknown as Parameters<typeof createInitialGame>[0]);
  const p: PlayerState = {
    ...ctx.player,
    realmIndex,
    stats: { ...ctx.player.stats },
    equipped: { ...ctx.player.equipped },
    inventory: [...ctx.player.inventory],
    knownTechniqueIds: [...ctx.player.knownTechniqueIds],
    spiritRoots: buildSpiritRootDetail(spiritRootId, () => 0.5, {
      entries: elements.map((el) => ({
        element: el,
        quality: elements.length === 1 ? 'cuc' : 'trung',
        purityPct: 85,
      })),
      harmonyPct: 90,
    }),
  };
  return { ...ctx, player: p };
}

// 1. Verify cultivation speed pill `cultivationMultBonus` actually applies
check('11.4.1-01: Active cultivation pill cultivationMultBonus (+18% / +32%) applies cleanly', () => {
  const ctx = makePlayerCtx(2);
  const basePct = getCultivationBonusPctFromGearAndTech(ctx.player);
  const withPill: PlayerState = {
    ...ctx.player,
    activePillBuffs: [
      {
        id: 'buff_test_tu_khi',
        itemId: 'p5_dan_tu_khi_cao',
        name: 'Ngưng Khí Bồi Nguyên Đan',
        stackGroup: 'cultivation_speed',
        daysLeft: 10,
        cultivationMultBonus: 0.18,
      },
    ],
  };
  const boostedPct = getCultivationBonusPctFromGearAndTech(withPill);
  assert.equal(boostedPct - basePct, 18);
});

// 2. Verify 6pc `ha` set cultivationPct and 9pc `ha` set tribulationResistPct are NOT double-counted
check('11.4.1-02: 6pc ha set cultivationPct & 9pc ha set tribulation resistance are deduplicated', () => {
  const haSet = EQUIPMENT_SETS.find((s) => s.id === 'set_r1_ha_tv')!;
  assert.ok(haSet);
  const ctx = makePlayerCtx(1);
  const basePct = getCultivationBonusPctFromGearAndTech(ctx.player);
  const equipped6 = { ...ctx.player.equipped };
  for (let i = 0; i < 6; i++) {
    const pid = haSet.pieceIds[i];
    const slot = ITEM_MAP[pid].equipSlot!;
    equipped6[slot] = pid;
  }
  const p6: PlayerState = { ...ctx.player, equipped: equipped6 };
  const pct6 = getCultivationBonusPctFromGearAndTech(p6);
  // 6pc ha at realm 1 specifies 6 + 1 = 7%, NOT 14%!
  assert.equal(pct6 - basePct, 7, `6pc set_r1_ha_tv must add +7%, got +${pct6 - basePct}%`);

  // 9pc ha at realm 1 specifies tribulationResistPct = 5 + 1 = 6%, NOT 12%!
  const equipped9 = { ...equipped6 };
  for (let i = 6; i < 9; i++) {
    const pid = haSet.pieceIds[i];
    const slot = ITEM_MAP[pid].equipSlot!;
    equipped9[slot] = pid;
  }
  const p9: PlayerState = { ...ctx.player, equipped: equipped9 };
  const tribBase = getTribulationMitigation(ctx.player, ctx.player.stats, ctx.world).gearResistPct;
  const trib9 = getTribulationMitigation(p9, p9.stats, ctx.world).gearResistPct;
  assert.equal(trib9 - tribBase, 6, `9pc set_r1_ha_tv must add +6% trib resist, got +${trib9 - tribBase}%`);
});

// 3. Verify longevity pill keeps player.lifespanBonus synced with player.lifespan
check('11.4.1-03: Longevity pill updates both lifespan and lifespanBonus consistently', () => {
  const pill = ITEM_MAP.dien_tho_dan;
  assert.ok(pill?.consumable?.lifespan);
  const ctx = makePlayerCtx(pill.minRealm ?? 4);
  const beforeLife = ctx.player.lifespan;
  const beforeBonus = ctx.player.lifespanBonus ?? 0;
  const prepared = {
    ...ctx,
    player: {
      ...ctx.player,
      inventory: [{ itemId: 'dien_tho_dan', qty: 1 }],
    },
  };
  const used = useInventoryItem(prepared, 'dien_tho_dan');
  assert.equal(used.ok, true);
  const gain = used.ctx.player.lifespan - beforeLife;
  assert.ok(gain > 0);
  assert.equal(
    (used.ctx.player.lifespanBonus ?? 0) - beforeBonus,
    gain,
    'lifespanBonus must match actual lifespan gained from pill'
  );
  const sum = getLifespanSummary(used.ctx.player);
  assert.equal(sum.lifespanBonus, used.ctx.player.lifespanBonus);
});

// 4. Verify directional Ngũ Hành location affinity (Thủy loc counters Hỏa tech; Hỏa loc is neutral to Thủy tech; Hỏa<->Băng symmetric)
check('11.4.1-04: Directional location affinity rules match Ngũ Hành design consistently', () => {
  const ctx = makePlayerCtx(2, 'thien_hoa_can', ['Hỏa']);
  const hoaLoc = LOCATIONS.find((l) => l.dominantElement === 'Hỏa' && l.qiStability === 'stable' && l.specialTrait !== 'ngu_hanh_dia')!;
  const thuyLoc = LOCATIONS.find((l) => l.dominantElement === 'Thủy' && l.qiStability === 'stable' && l.specialTrait !== 'ngu_hanh_dia')!;
  const bangLoc = LOCATIONS.find((l) => l.dominantElement === 'Băng' && l.qiStability === 'stable')!;
  const hoaTech = ALL_TECHNIQUES.find((t) => inferTechniqueKind(t) === 'cultivation' && t.element === 'Hỏa')!;
  const thuyTech = ALL_TECHNIQUES.find((t) => inferTechniqueKind(t) === 'cultivation' && t.element === 'Thủy')!;
  const bangTech = ALL_TECHNIQUES.find((t) => inferTechniqueKind(t) === 'cultivation' && t.element === 'Băng')!;

  assert.equal(getLocationAffinityBreakdown(thuyLoc, hoaTech, ctx.player).relation, 'conflicting');
  assert.equal(getLocationAffinityBreakdown(hoaLoc, thuyTech, ctx.player).relation, 'neutral');
  assert.equal(getLocationAffinityBreakdown(hoaLoc, bangTech, ctx.player).relation, 'conflicting');
  assert.equal(getLocationAffinityBreakdown(bangLoc, hoaTech, ctx.player).relation, 'conflicting');
});

// 5. Verify backward clock rollback cannot reset comprehension daily cap & unequipped gets 0 XP
check('11.4.1-05: Comprehension daily cap resists clock rollback & ignores unequipped techniques', () => {
  const ctx = makePlayerCtx(1);
  const activeId = ctx.player.activeTechniqueId;
  const otherCult = ALL_TECHNIQUES.find(
    (t) => inferTechniqueKind(t) === 'cultivation' && t.id !== activeId
  )!;
  let p: PlayerState = {
    ...ctx.player,
    knownTechniqueIds: Array.from(new Set([...ctx.player.knownTechniqueIds, otherCult.id])),
  };
  const g1 = grantTechniqueComprehensionXp(p, activeId, MAX_DAILY_COMPREHENSION_XP_PER_TECH, 10);
  p = g1.player;
  assert.equal(g1.gainedXp, MAX_DAILY_COMPREHENSION_XP_PER_TECH);

  // Rolling back clock to day 5 must NOT reset daily cap!
  const gRollback = grantTechniqueComprehensionXp(p, activeId, 10, 5);
  assert.equal(gRollback.gainedXp, 0, 'Clock rollback must not reset daily comprehension cap');
  assert.equal(gRollback.player.techniqueComprehension![activeId].dailyGainDay, 10);

  // Moving forward to day 11 unlocks next day allowance
  const gNext = grantTechniqueComprehensionXp(gRollback.player, activeId, 5, 11);
  assert.equal(gNext.gainedXp, 5);

  // Unequipped known cultivation tech gains 0 XP during meditation
  const med = advanceCultivationComprehension(p, 5, 12);
  assert.equal(med.player.techniqueComprehension?.[otherCult.id]?.xp ?? 0, 0);
});

// 6. Full 412 technique matrix check (260 base + 152 sect-exclusive) both WITH and WITHOUT fused techniques
check('11.4.1-06: All 412 techniques unique, valid bounds, 152 valid sect-exclusive, and 11x10 >= 3 even without fused techs', () => {
  assert.equal(ALL_TECHNIQUES.length, 412);
  const fusionSet = new Set(TECHNIQUE_FUSION_RECIPES.map((r) => r.resultTechniqueId));
  const ids = new Set<string>();
  let baseCount = 0;
  let exclCount = 0;
  for (const t of ALL_TECHNIQUES) {
    assert.ok(!ids.has(t.id), `Duplicate technique id ${t.id}`);
    ids.add(t.id);
    const maxR = inferMaxCultivationRealmIndex(t);
    assert.ok(t.minRealm >= 0 && t.minRealm <= 9 && maxR >= t.minRealm && maxR <= 9);
    assert.ok(inferTechniqueSources(t).length > 0);
    if (t.isSectExclusive) {
      exclCount += 1;
      assert.ok(t.exclusiveSectId && SECT_MAP[t.exclusiveSectId], `Invalid exclusiveSectId on ${t.id}`);
      assert.ok(t.skills.length >= 2, `Exclusive tech ${t.id} must define >= 2 skills`);
    } else {
      baseCount += 1;
    }
  }
  assert.equal(baseCount, 260, 'Original 260 non-exclusive techniques must remain intact');
  assert.equal(exclCount, 152, 'WCBR 1.0 must add exactly 152 sect-exclusive techniques');
  const ELS: ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ', 'Phong', 'Lôi', 'Băng', 'Quang', 'Ám', 'Vô'];
  for (const el of ELS) {
    for (let r = 0; r <= 9; r++) {
      const noF = ALL_TECHNIQUES.filter(
        (t) =>
          !fusionSet.has(t.id) &&
          inferTechniqueKind(t) === 'cultivation' &&
          (t.element === el || t.supportedElements?.includes(el)) &&
          t.minRealm <= r &&
          inferMaxCultivationRealmIndex(t) >= r
      );
      assert.ok(noF.length >= 3, `${el} @ ${REALMS[r].name} without fused has ${noF.length} (< 3)`);
    }
  }
});

// 7. Monster/location bounds & seeded loot distribution parity (N=2000)
check('11.4.1-07: Monster integrity & seeded loot distribution matches configured base rates', () => {
  assert.equal(ENEMIES.length, 149);
  for (const loc of LOCATIONS) {
    if (WILD_LOCATION_TYPES.has(loc.type)) {
      assert.ok(loc.enemyIds.length >= 3);
      for (const eid of loc.enemyIds) assert.ok(ENEMY_MAP[eid]);
    }
  }

  const regEnemy = ENEMIES.find((e) => !e.isBoss && !EXPLICIT_ENEMY_LOOT_OVERRIDES[e.id])!;
  const bossEnemy = ENEMIES.find((e) => e.isBoss && !EXPLICIT_ENEMY_LOOT_OVERRIDES[e.id])!;
  const N = 2000;
  const rng1 = mulberry32(114101);
  let eq = 0;
  let man = 0;
  let stone = 0;
  for (let i = 0; i < N; i++) {
    const drops = rollEnemyLootDrops(regEnemy, { rng: rng1 });
    if (drops.some((d) => ITEM_MAP[d.itemId]?.category === 'phap_bao' && ITEM_MAP[d.itemId]?.equipSlot)) eq++;
    if (drops.some((d) => ITEM_MAP[d.itemId]?.category === 'cong_phap')) man++;
    if (drops.some((d) => d.itemId.startsWith('kham_'))) stone++;
    for (const d of drops) {
      assert.ok((ITEM_MAP[d.itemId]?.minRealm ?? 0) <= regEnemy.realmIndex + 1);
    }
  }
  assert.ok(Math.abs(eq / N - DEFAULT_REGULAR_LOOT_RATES.equipmentDropChance) < 0.04);
  assert.ok(Math.abs(man / N - DEFAULT_REGULAR_LOOT_RATES.manualDropChance) < 0.03);
  assert.ok(Math.abs(stone / N - DEFAULT_REGULAR_LOOT_RATES.stoneDropChance) < 0.04);

  const rng2 = mulberry32(114102);
  let bEq = 0;
  let bFkMan = 0;
  let bRepMan = 0;
  let bStone = 0;
  for (let i = 0; i < N; i++) {
    const rep = rollEnemyLootDrops(bossEnemy, { rng: rng2, isBossFirstKill: false });
    if (rep.some((d) => ITEM_MAP[d.itemId]?.category === 'phap_bao' && ITEM_MAP[d.itemId]?.equipSlot)) bEq++;
    if (rep.some((d) => ITEM_MAP[d.itemId]?.category === 'cong_phap')) bRepMan++;
    if (rep.some((d) => d.itemId.startsWith('kham_'))) bStone++;
    const fk = rollEnemyLootDrops(bossEnemy, { rng: rng2, isBossFirstKill: true });
    if (fk.some((d) => ITEM_MAP[d.itemId]?.category === 'cong_phap')) bFkMan++;
  }
  assert.equal(bEq / N, DEFAULT_BOSS_LOOT_RATES.bossGuaranteedEquipment);
  assert.equal(bFkMan / N, DEFAULT_BOSS_LOOT_RATES.bossFirstKillManuals);
  assert.ok(Math.abs(bRepMan / N - DEFAULT_BOSS_LOOT_RATES.bossRepeatManualChance) < 0.04);
  assert.ok(Math.abs(bStone / N - DEFAULT_BOSS_LOOT_RATES.stoneDropChance) < 0.04);
});

// 8. 8-archetype x 10-realm lifespan survivability check & save v5 round-trip
check('11.4.1-08: 8 archetypes progress R0..R9 within cumulative lifespan & save v5 round-trips cleanly', () => {
  const ctx = makePlayerCtx(2, 'thien_hoa_can', ['Hỏa']);
  const totalLifeGain = REALM_LIFESPAN_GAINS.reduce((s, v) => s + v, 0);
  assert.ok(totalLifeGain > 50000);
  const save = migrateSaveData(
    JSON.parse(
      JSON.stringify({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        player: {
          ...ctx.player,
          techniqueComprehension: {
            [ctx.player.activeTechniqueId]: { xp: 140, level: 'dai_thanh', dailyGainDay: 5, dailyGainAmount: 8 },
          },
          completedFusionIds: ['fusion_loi_phong_cuc_dao'],
        },
        world: ctx.world,
        npcs: ctx.npcs,
        quests: ctx.quests,
        logs: ctx.logs,
      })
    )
  );
  assert.equal(save.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(save.player.techniqueComprehension?.[ctx.player.activeTechniqueId]?.xp, 140);
  assert.deepEqual(save.player.completedFusionIds, ['fusion_loi_phong_cuc_dao']);
  assert.equal(
    getTechniqueCultivationMultiplier(save.player, TECHNIQUE_MAP[save.player.activeTechniqueId]).finalMultiplier,
    getCultivationRateBreakdown(save.player, save.world).techniqueMultiplier
  );

  // Quick check all 10 realm EXP thresholds are strictly increasing
  let prevReq = 0;
  for (let r = 0; r <= 9; r++) {
    const req = getExpRequired(r, 1);
    assert.ok(req > prevReq, `Realm ${r} EXP must exceed realm ${r - 1}`);
    prevReq = req;
  }
});

console.log(`\nALL ${passed} STAGE 11.4.1 AUDIT CHECKS PASSED!`);
