import assert from 'node:assert/strict';
import {
  ENEMY_MAP,
  LOCATIONS,
  LOCATION_MAP,
  QUESTS,
  QUEST_MAP,
  RECIPES,
  WORLD_CONTINENTS,
  WORLD_REGIONS_CLEAN,
} from '../src/data/gameData';
import {
  FOUNDATION_TREASURE_ITEMS,
  TRUC_CO_FOUNDATION_BUNDLES,
  getBreakthroughRequirementBundle,
} from '../src/data/breakthroughMaterialsData';
import { ROAMING_BOSS_DEFS, ROAMING_BOSS_ENEMIES } from '../src/data/roamingBossesAndInnsData';
import { SYNTHESIS_RECIPES } from '../src/data/synthesisRecipesData';
import { SECRET_REALMS } from '../src/data/phase4Data';
import { findTravelRoute } from '../src/engine/pathfinding';
import {
  createInitialGame,
  exploreCurrentLocation,
  gatherAtCurrentLocation,
} from '../src/engine/simulation';
import {
  canTravelToLocation,
  getLocationAccessProfile,
  getLocationRequiredRealm,
  getLocationUnlockReason,
} from '../src/engine/worldExpansion';
import {
  ACTION_GAME_DAYS,
  formatGameActionDuration,
  formatGameActionDurationRange,
} from '../src/engine/worldTime';
import { getQuestCategory, syncAllQuests } from '../src/engine/questCore';
import { resolveQuestAction } from '../src/engine/questActionResolver';

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(err);
  }
}

function makeCtx() {
  return createInitialGame({
    name: 'MapAudit',
    gender: 'Nam',
    age: 18,
    originId: 'pham_nhan',
    spiritRootId: 'tam_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
}

// 1. World topology preserved (5 continents, 25 regions, 109 locations, 100% graph connected)
test('1. World topology intact (5 continents, 25 regions, 109 connected locations)', () => {
  assert.equal(WORLD_CONTINENTS.length, 5);
  assert.equal(WORLD_REGIONS_CLEAN.length, 25);
  assert.ok(LOCATIONS.length >= 200 && LOCATIONS.length <= 250, `Stage 11.2 expected 200..250 locations, got ${LOCATIONS.length}`);

  // Full graph connectivity ignoring realm locks
  const visited = new Set<string>(['pham_nhan_thanh']);
  const queue = ['pham_nhan_thanh'];
  while (queue.length > 0) {
    const cur = LOCATION_MAP[queue.shift()!];
    for (const nextId of cur.connectedLocationIds ?? []) {
      if (!visited.has(nextId) && LOCATION_MAP[nextId]) {
        visited.add(nextId);
        queue.push(nextId);
      }
    }
  }
  assert.equal(visited.size, LOCATIONS.length, `Expected all ${LOCATIONS.length} connected locations, got ${visited.size}`);

  // Per-realm BFS reachability for all realms 0..8
  for (let realm = 0; realm <= 8; realm++) {
    const eligible = LOCATIONS.filter((l) => getLocationRequiredRealm(l) <= realm);
    const rv = new Set<string>(['pham_nhan_thanh']);
    const rq = ['pham_nhan_thanh'];
    while (rq.length > 0) {
      const cur = LOCATION_MAP[rq.shift()!];
      for (const nextId of cur.connectedLocationIds ?? []) {
        const nextLoc = LOCATION_MAP[nextId];
        if (!nextLoc || rv.has(nextId) || getLocationRequiredRealm(nextLoc) > realm) continue;
        rv.add(nextId);
        rq.push(nextId);
      }
    }
    const unreachable = eligible.filter((l) => !rv.has(l.id)).map((l) => l.id);
    assert.equal(unreachable.length, 0, `Realm ${realm} unreachable: ${unreachable.join(', ')}`);
  }
});

// 2. Access separation: dangerous-but-open Đông Lâm zones vs genuine seals/gates
test('2. Access profile separates minAccessRealm from recommendedMinRealm & dangerWarning', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 0;

  // Huyết Lang Cốc is open to Luyện Khí with danger warning (no artificial hard lock!)
  const hlc = getLocationAccessProfile(ctx.player, ctx.world, 'loc_dl_huyet_lang_coc');
  assert.equal(hlc.minAccessRealm, 0);
  assert.equal(hlc.canEnter, true);
  assert.equal(hlc.canTravel, true);
  assert.equal(hlc.lockReason, null);
  assert.ok(hlc.dangerWarning && hlc.dangerWarning.length > 0);
  assert.ok(hlc.recommendedMinRealm >= 1);

  // Dijkstra agrees with access profile
  const route = findTravelRoute(ctx.player, ctx.world, 'loc_dl_huyet_lang_coc', { mode: 'cheapest' });
  assert.equal(route.reachable, true);

  // Genuine locked sites stay locked with explicit reason
  const camDia = getLocationAccessProfile(ctx.player, ctx.world, 'cam_dia');
  assert.equal(camDia.minAccessRealm, 4);
  assert.equal(camDia.canEnter, false);
  assert.equal(camDia.accessConditionType, 'realm');
  assert.ok(camDia.lockReason);
  assert.equal(findTravelRoute(ctx.player, ctx.world, 'cam_dia').reachable, false);

  // Huyền Âm Bí Cảnh stays locked by realm + secret realm cycle
  const bc0 = getLocationAccessProfile(ctx.player, ctx.world, 'bi_canh');
  assert.equal(bc0.canEnter, false);
  assert.equal(bc0.accessConditionType, 'realm');
  const p1 = { ...ctx.player, realmIndex: 1 };
  const wClosed = {
    ...ctx.world,
    secretRealmOpenDays: 0,
    secretRealmCooldown: 30,
    secretRealms: {
      ...(ctx.world.secretRealms ?? {}),
      sr_huyen_am: {
        ...(ctx.world.secretRealms?.sr_huyen_am ?? {
          realmId: 'sr_huyen_am',
          sessionCount: 0,
          enteredInCurrentSession: false,
          npcCompetitorIds: [],
        }),
        openDaysLeft: 0,
        cooldownDaysLeft: 30,
      },
    },
  };
  const bcClosed = getLocationAccessProfile(p1, wClosed, 'bi_canh');
  assert.equal(bcClosed.canEnter, false);
  assert.equal(bcClosed.accessConditionType, 'secret_realm_cycle');
  assert.equal(getLocationUnlockReason(p1, wClosed, 'bi_canh'), bcClosed.lockReason);
});

// 3. Thiên Đạo & Địa Đạo Trúc Cơ foundation treasures fully reachable at Luyện Khí (realm 0)
test('3. Thiên Đạo & Địa Đạo Trúc Cơ treasures are 100% reachable at Luyện Khí (realm 0)', () => {
  const ctx = makeCtx();
  ctx.player.realmIndex = 0;

  for (const item of FOUNDATION_TREASURE_ITEMS) {
    assert.equal(item.minRealm, 0, `${item.id} should allow realm 0`);
    assert.equal(item.recommendedRealm, 0, `${item.id} recommendedRealm should be 0`);
  }

  // Địa Đạo: Tùng Phong Cổ Viên at loc_dl_diep_tieu_dong
  const diaLoc = LOCATIONS.find((l) => (l.bossIds ?? []).includes('w5_b_van_linh_thu_linh'));
  assert.ok(diaLoc);
  assert.equal(getLocationAccessProfile(ctx.player, ctx.world, diaLoc.id).canEnter, true);
  assert.equal(findTravelRoute(ctx.player, ctx.world, diaLoc.id, { mode: 'cheapest' }).reachable, true);

  // Thiên Đạo: Thanh Hồ Vương, U Minh Lang Đế, Huyết Văn Thanh Hổ
  for (const bossId of ['w5_b_thanh_ho_vuong', 'w5_b_u_minh_lang_de']) {
    const loc = LOCATIONS.find((l) => (l.bossIds ?? []).includes(bossId));
    assert.ok(loc, `Missing location for ${bossId}`);
    assert.equal(
      getLocationAccessProfile(ctx.player, ctx.world, loc.id).canEnter,
      true,
      `${bossId} at ${loc.id} must be reachable at Luyện Khí`
    );
    assert.equal(findTravelRoute(ctx.player, ctx.world, loc.id, { mode: 'cheapest' }).reachable, true);
  }
  const rbThanhHo = ROAMING_BOSS_DEFS.find((r) => r.id === 'rb_thanh_ho');
  assert.ok(rbThanhHo);
  assert.equal(rbThanhHo.exclusiveFoundationTreasureId, 'bt_dc_huyet_van_ho_dan');
  for (const lid of rbThanhHo.validLocationIds) {
    assert.equal(
      getLocationAccessProfile(ctx.player, ctx.world, lid).canEnter,
      true,
      `Roaming boss patrol site ${lid} must be reachable at Luyện Khí`
    );
    assert.equal(findTravelRoute(ctx.player, ctx.world, lid, { mode: 'cheapest' }).reachable, true);
  }
  assert.equal(TRUC_CO_FOUNDATION_BUNDLES.thien.requiredBossIds.length, 3);
  assert.equal(TRUC_CO_FOUNDATION_BUNDLES.dia.requiredBossIds.length, 1);
});

// 4. All 9 major breakthroughs have valid reachable sources at player realm (target - 1)
test('4. All 9 major breakthroughs (Trúc Cơ → Đăng Tiên) have zero material deadlocks', () => {
  const allEnemies = {
    ...ENEMY_MAP,
    ...Object.fromEntries(ROAMING_BOSS_ENEMIES.map((e) => [e.id, e])),
  };

  for (let target = 1; target <= 9; target++) {
    const playerRealm = target - 1;
    const bundle = getBreakthroughRequirementBundle(target, target === 1 ? 'thien' : undefined);
    assert.ok(bundle, `Missing bundle for realm ${target}`);

    for (const req of bundle.materials) {
      if (req.itemId.startsWith('bt_dc_')) continue; // Verified in test 3

      const gatherReachable = LOCATIONS.some(
        (l) =>
          (l.gatherPool ?? []).some((g) => g.itemId === req.itemId) &&
          getLocationRequiredRealm(l) <= playerRealm
      );
      const enemyReachable = Object.values(allEnemies).some(
        (e) =>
          (e.loot ?? []).some((d) => d.itemId === req.itemId) &&
          LOCATIONS.some(
            (l) =>
              ((l.bossIds ?? []).includes(e.id) || (l.enemyIds ?? []).includes(e.id)) &&
              getLocationRequiredRealm(l) <= playerRealm
          )
      );
      const roamingReachable = ROAMING_BOSS_DEFS.some(
        (rb) =>
          (rb.guaranteedBreakthroughMatId === req.itemId ||
            (rb.bonusBreakthroughMatIds ?? []).includes(req.itemId)) &&
          rb.validLocationIds.some((lid) => getLocationRequiredRealm(lid) <= playerRealm)
      );
      const secretRealmReachable = SECRET_REALMS.some(
        (sr) => (sr.minRealm ?? 0) <= playerRealm && JSON.stringify(sr).includes(req.itemId)
      );
      const synthReachable = SYNTHESIS_RECIPES.some(
        (r) => r.outputItemId === req.itemId && (r.minRealm ?? 0) <= playerRealm
      );
      const recipeReachable = RECIPES.some(
        (r) => r.outputItemId === req.itemId && (r.minRealm ?? 0) <= playerRealm
      );

      assert.ok(
        gatherReachable ||
          enemyReachable ||
          roamingReachable ||
          secretRealmReachable ||
          synthReachable ||
          recipeReachable,
        `Deadlock for ${req.itemId} (needed at realm ${playerRealm} -> ${target})`
      );
    }
  }
});

// 5. Action durations match actual simulation deductions (pure in-game time, never 72x scaled)
test('5. Action duration labels match exact deducted in-game days', () => {
  assert.equal(formatGameActionDuration(ACTION_GAME_DAYS.gather), '3 ngày game');
  assert.equal(
    formatGameActionDurationRange(ACTION_GAME_DAYS.exploreEncounter, ACTION_GAME_DAYS.exploreDefault),
    '4–5 ngày game'
  );
  assert.equal(formatGameActionDuration(ACTION_GAME_DAYS.combat), '0 phút game');
  assert.equal(formatGameActionDuration(0.5), '12 giờ game');
  assert.equal(formatGameActionDuration(0.025), '36 phút game');

  const ctx = makeCtx();
  const gStart = ctx.world.day;
  const gRes = gatherAtCurrentLocation(ctx);
  assert.equal(gRes.ctx.world.day - gStart, ACTION_GAME_DAYS.gather);

  const eStart = ctx.world.day;
  const eRes = exploreCurrentLocation(ctx);
  const eDelta = eRes.ctx.world.day - eStart;
  assert.ok(
    eDelta === ACTION_GAME_DAYS.exploreEncounter || eDelta === ACTION_GAME_DAYS.exploreDefault,
    `Explore delta ${eDelta} must be 4 or 5 game days`
  );

  // Confirm canTravelToLocation matches getLocationAccessProfile
  assert.equal(canTravelToLocation(ctx.player, ctx.world, 'cam_dia', 'teleport').ok, false);
  assert.equal(canTravelToLocation(ctx.player, ctx.world, 'loc_dl_huyet_lang_coc', 'walk').ok, false); // not adjacent from pham_nhan_thanh
  const hlcProfile = getLocationAccessProfile(ctx.player, ctx.world, 'loc_dl_huyet_lang_coc');
  assert.equal(hlcProfile.canTravel, true);
});

// 6. Quest Gameplay Final Audit: 11 categories, zero realm leaks, fallback resolution, quarantine
test('6. Quest audit: 11 categories, zero leaks, fallback navigation, and quarantine', () => {
  assert.ok(QUESTS.length >= 184, `Expected >= 184 quests after expansion, got ${QUESTS.length}`);
  const cats = new Set(QUESTS.map((q) => getQuestCategory(q)));
  assert.equal(cats.size, 11);

  const ctx = makeCtx();
  // q7_main_tan_tich resolves cleanly at realm 0 via fallbackNpc w5_npc_08 (loc_dl_tieu_huyen_thanh)
  const tanTich = ctx.quests.find((q) => q.questId === 'q7_main_tan_tich');
  assert.ok(tanTich);
  const ttRes = resolveQuestAction(tanTich, ctx.player, ctx.world, ctx.npcs);
  assert.equal(ttRes.ok, true);
  assert.equal(ttRes.targetLocationId, 'loc_dl_tieu_huyen_thanh');
  assert.equal(ttRes.targetNpcId, 'w5_npc_08');

  // q7_main_dai_kiep requires realm 4 (matches cam_dia)
  assert.equal(QUEST_MAP['q7_main_dai_kiep']?.minRealm, 4);

  // Zero realm leaks across all 10 realms
  for (let r = 0; r <= 9; r++) {
    const synced = syncAllQuests({ ...ctx.player, realmIndex: r, stage: r === 0 ? 1 : 9 }, ctx.world, ctx.npcs, ctx.quests);
    for (const qs of synced.quests) {
      if (qs.status !== 'active') continue;
      const def = QUEST_MAP[qs.questId];
      if (def && typeof def.minRealm === 'number') {
        assert.ok(def.minRealm <= r, `Leak: ${qs.questId} minRealm ${def.minRealm} active at realm ${r}`);
      }
    }
  }

  // Quarantine high-realm quest in corrupt legacy save, idempotently
  const corrupt = ctx.quests.map((q) => (q.questId === 'q_ms_c09_01' ? { ...q, status: 'active' as const, progress: 1 } : q));
  const q1 = syncAllQuests(ctx.player, ctx.world, ctx.npcs, corrupt, {
    quarantineInvalidActive: true,
    preserveCustomQuests: true,
  });
  const q2 = syncAllQuests(q1.player, ctx.world, ctx.npcs, q1.quests, {
    quarantineInvalidActive: true,
    preserveCustomQuests: true,
  });
  assert.equal(q1.quests.find((q) => q.questId === 'q_ms_c09_01')?.status, 'locked');
  assert.ok(q1.quests.find((q) => q.questId === 'q_ms_c09_01')?.quarantinedReason);
  assert.deepEqual(q1.quests, q2.quests);
});

console.log(`\nHotfix Map & Materials Audit summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
