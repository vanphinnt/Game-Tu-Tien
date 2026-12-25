import assert from 'node:assert/strict';
import {
  EQUIP_SLOT_ORDER,
  PHASE5_EQUIPMENTS,
  SOCKETABLE_STONES,
  getEnhanceRule,
  getRefineRule,
} from '../src/data/equipmentData';
import { PHASE5_FORMATIONS } from '../src/data/formationExpansionData';
import { ALL_ITEMS, ALL_TECHNIQUES, ITEM_MAP, SHOP_SELL_MULT, TECHNIQUE_MAP } from '../src/data/gameData';
import { PHASE5_PILLS } from '../src/data/pillData';
import { PHASE5_TALISMANS } from '../src/data/talismanData';
import { PHASE5_TECHNIQUES } from '../src/data/techniqueData';
import { p4AddItem, p4GetItemQty, salvageForgedEquipment } from '../src/engine/deepCrafting';
import {
  computeActivePillBuffBonuses,
  computeEquipmentBonuses,
  tickActivePillBuffs,
} from '../src/engine/equipmentFoundation';
import {
  appraiseEquippedSlotAction,
  createInitialGame,
  enhanceEquippedSlotAction,
  equipItemToSlotAction,
  getEffectiveStats,
  getExtendedStats,
  refineEquippedSlotAction,
  repairEquippedSlotAction,
  sellItem,
  setActiveSecretArtAction,
  socketStoneAction,
  toggleSecondaryTechniqueAction,
  unequipItemFromSlotAction,
  unsocketStoneAction,
  useInventoryItem,
  type SimContext,
} from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData, validateSaveData } from '../src/engine/storage';
import type { ForgedEquipmentInstance, GameSaveData } from '../src/types/game';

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

function makeCtx(): SimContext {
  const ctx = createInitialGame({
    name: 'Lâm Phong',
    gender: 'Nam',
    age: 18,
    originId: 'tan_tu',
    spiritRootId: 'kim_linh_can',
    talentId: 'ngo_dao',
    physiqueId: 'pham_the',
    personalityId: 'can_trong',
  });
  ctx.player.realmIndex = 4; // High enough for most req tests
  ctx.player.stats.rootBone = 20;
  ctx.player.spiritStones = 20000;
  return ctx;
}

function makeSave(ctx: SimContext, version: number): GameSaveData {
  return {
    version,
    schemaVersion: version,
    saveId: 'test_5a',
    label: 'Test 5A',
    savedAt: '2026-12-22T00:00:00.000Z',
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
  };
}

// 1. Content counts & uniqueness
test('5A-1: Content counts meet targets and cover all 12 slots with unique IDs', () => {
  assert.ok(PHASE5_EQUIPMENTS.length >= 60, `Expected >=60 equipments, got ${PHASE5_EQUIPMENTS.length}`);
  assert.ok(PHASE5_TECHNIQUES.length >= 20, `Expected >=20 techniques, got ${PHASE5_TECHNIQUES.length}`);
  assert.ok(PHASE5_PILLS.length >= 25, `Expected >=25 pills, got ${PHASE5_PILLS.length}`);
  assert.ok(PHASE5_TALISMANS.length >= 20, `Expected >=20 talismans, got ${PHASE5_TALISMANS.length}`);
  assert.ok(PHASE5_FORMATIONS.length >= 15, `Expected >=15 formations, got ${PHASE5_FORMATIONS.length}`);
  assert.equal(EQUIP_SLOT_ORDER.length, 12);

  for (const slot of EQUIP_SLOT_ORDER) {
    const hasItem = PHASE5_EQUIPMENTS.some(
      (eq) =>
        eq.equipSlot === slot ||
        ((slot === 'ring_left' || slot === 'ring_right') && eq.acceptDualRing)
    );
    assert.ok(hasItem, `Missing equipment for slot ${slot}`);
  }

  const itemIds = new Set<string>();
  for (const it of ALL_ITEMS) {
    assert.ok(!itemIds.has(it.id), `Duplicate item id: ${it.id}`);
    itemIds.add(it.id);
  }
  const techIds = new Set<string>();
  for (const t of ALL_TECHNIQUES) {
    assert.ok(!techIds.has(t.id), `Duplicate technique id: ${t.id}`);
    techIds.add(t.id);
  }
});

// 2. Schema v5 & migrations v1/v2/v3/v4 -> v5
test('5A-2: Schema version is 5 and v1..v4 migrate cleanly preserving all fields', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const ctx = makeCtx();
  ctx.player.equipped.weapon = 'thiet_kiem';
  ctx.player.equipped.armor = 'vai_dao_bao';
  ctx.player.equipped.treasure = 'ho_tam_kinh';
  ctx.player.equipped.ring_left = 'eq_nhan_linh_quang';
  ctx.player.equipmentStates = {
    weapon: {
      enhanceLevel: 3,
      refineLevel: 1,
      durability: 80,
      maxDurability: 100,
      socketedStoneId: 'kham_kim_tinh',
      appraised: true,
      hiddenAffixIds: ['aff_crit'],
    },
  };
  ctx.player.secondaryTechniqueIds = ['p5_kim_cang_the'];
  ctx.player.activeSecretArtId = 'p5_huyet_linh_cam_thuat';
  ctx.player.pillCooldowns = { test_group: 5 };
  ctx.player.activePillBuffs = [
    {
      id: 'pb_test',
      itemId: 'p5_dan_tinh_tam',
      name: 'Test Pill',
      stackGroup: 'test_group',
      daysLeft: 3,
      statBonus: { atk: 5 },
    },
  ];

  // Add forged equipment on a new Phase 5 slot (ring_right)
  const forgedRing: ForgedEquipmentInstance = {
    uid: 'fg_ring_right_1',
    baseItemId: 'eq_nhan_linh_quang',
    slot: 'ring_right',
    name: 'Huyền Kim Giới',
    tier: 'linh_khi',
    quality: 'thuong_pham',
    rarity: 'Huyền',
    statBonus: { atk: 12 },
    affixes: [],
    durability: 60,
    maxDurability: 60,
    createdDay: 1,
  };
  ctx.player.forgedEquipments = [forgedRing];

  for (const oldVer of [1, 2, 3, 4]) {
    const raw = makeSave(ctx, oldVer) as unknown as Record<string, unknown>;
    if (oldVer < 5) {
      const p = structuredClone(ctx.player) as unknown as Record<string, unknown>;
      if (oldVer <= 3) {
        delete p.equipmentStates;
        delete p.secondaryTechniqueIds;
        delete p.activeSecretArtId;
        delete p.activePillBuffs;
        delete p.pillCooldowns;
      }
      raw.player = p;
    }
    const migrated = migrateSaveData(raw);
    assert.ok(validateSaveData(migrated), `Migrated save from v${oldVer} should be valid`);
    assert.equal(migrated.schemaVersion, 5);
    assert.equal(migrated.player.equipped.weapon, 'thiet_kiem');
    assert.equal(migrated.player.equipped.armor, 'vai_dao_bao');
    assert.equal(migrated.player.equipped.treasure, 'ho_tam_kinh');
    assert.ok(migrated.player.equipmentStates);
    assert.ok(Array.isArray(migrated.player.secondaryTechniqueIds));
    assert.ok(Array.isArray(migrated.player.activePillBuffs));
    assert.ok(migrated.player.pillCooldowns);
  }

  // Round-trip v5 JSON preserves Phase 5A fields completely
  const json = JSON.stringify(makeSave(ctx, 5));
  const parsed = migrateSaveData(JSON.parse(json));
  assert.equal(parsed.player.equipmentStates?.weapon?.enhanceLevel, 3);
  assert.equal(parsed.player.equipmentStates?.weapon?.socketedStoneId, 'kham_kim_tinh');
  assert.deepEqual(parsed.player.secondaryTechniqueIds, ['p5_kim_cang_the']);
  assert.equal(parsed.player.activeSecretArtId, 'p5_huyet_linh_cam_thuat');
  assert.equal(parsed.player.pillCooldowns?.test_group, 5);
  assert.equal(parsed.player.activePillBuffs?.[0]?.daysLeft, 3);
  assert.equal(parsed.player.forgedEquipments?.[0]?.slot, 'ring_right');
});

// 3. Equip rules: valid slot, wrong slot, dual ring copies, requirements, swap/unequip
test('5A-3: Equip/unequip enforces slot compatibility, dual-ring ownership, and requirements', () => {
  const ctx = makeCtx();
  const weaponDef = PHASE5_EQUIPMENTS.find((e) => e.equipSlot === 'weapon' && (e.minRealm ?? 0) <= 4)!;
  const dualRing = PHASE5_EQUIPMENTS.find((e) => e.acceptDualRing && (e.minRealm ?? 0) <= 4)!;
  const highRealmItem = PHASE5_EQUIPMENTS.find((e) => (e.minRealm ?? 0) >= 6)!;
  assert.ok(weaponDef && dualRing && highRealmItem);

  ctx.player = p4AddItem(ctx.player, weaponDef.id, 1);
  ctx.player = p4AddItem(ctx.player, dualRing.id, 1);
  ctx.player = p4AddItem(ctx.player, highRealmItem.id, 1);

  // Wrong slot rejected
  const wrongSlot = equipItemToSlotAction(ctx, weaponDef.id, 'boots');
  assert.equal(wrongSlot.ok, false);

  // High realm requirement rejected
  const reqFail = equipItemToSlotAction(ctx, highRealmItem.id, highRealmItem.equipSlot);
  assert.equal(reqFail.ok, false);

  // Equip 1 ring on ring_left -> ok; equip same single copy on ring_right -> rejected
  const r1 = equipItemToSlotAction(ctx, dualRing.id, 'ring_left');
  assert.equal(r1.ok, true);
  assert.equal(r1.ctx.player.equipped.ring_left, dualRing.id);

  const r2Fail = equipItemToSlotAction(r1.ctx, dualRing.id, 'ring_right');
  assert.equal(r2Fail.ok, false);

  // Add 2nd copy -> both rings can be equipped
  r1.ctx.player = p4AddItem(r1.ctx.player, dualRing.id, 1);
  const r2Ok = equipItemToSlotAction(r1.ctx, dualRing.id, 'ring_right');
  assert.equal(r2Ok.ok, true);
  assert.equal(r2Ok.ctx.player.equipped.ring_right, dualRing.id);

  // Swap weapon & unequip never lose item from inventory
  const wOk = equipItemToSlotAction(r2Ok.ctx, weaponDef.id, 'weapon');
  assert.equal(wOk.ok, true);
  const wUnequip = unequipItemFromSlotAction(wOk.ctx, 'weapon');
  assert.equal(wUnequip.ok, true);
  assert.equal(wUnequip.ctx.player.equipped.weapon, undefined);
  assert.equal(p4GetItemQty(wUnequip.ctx.player, weaponDef.id), 1);
});

// 4. Single source of truth stats + broken item = 0 stats + no double counting
test('5A-4: Stats computed once without double counting and broken item contributes zero', () => {
  const ctx = makeCtx();
  const baseStats = getEffectiveStats(ctx.player, ctx.world);
  const helm = PHASE5_EQUIPMENTS.find((e) => e.equipSlot === 'helmet' && (e.minRealm ?? 0) <= 4 && e.statBonus && Object.keys(e.statBonus).length > 0)!;
  ctx.player = p4AddItem(ctx.player, helm.id, 1);

  const equippedRes = equipItemToSlotAction(ctx, helm.id, 'helmet');
  assert.equal(equippedRes.ok, true);
  const withHelm = getEffectiveStats(equippedRes.ctx.player, equippedRes.ctx.world);
  const bonus = computeEquipmentBonuses(equippedRes.ctx.player);

  // Verify exact single addition of atk/def/maxHp
  if (helm.statBonus?.atk) {
    assert.equal(withHelm.atk - baseStats.atk, helm.statBonus.atk);
    assert.equal(bonus.stats.atk, helm.statBonus.atk);
  }
  if (helm.statBonus?.def) {
    assert.equal(withHelm.def - baseStats.def, helm.statBonus.def);
    assert.equal(bonus.stats.def, helm.statBonus.def);
  }

  // Break item durability -> ZERO stats
  const broken = structuredClone(equippedRes.ctx);
  broken.player.equipmentStates!.helmet!.durability = 0;
  const brokenStats = getEffectiveStats(broken.player, broken.world);
  assert.equal(brokenStats.atk, baseStats.atk);
  assert.equal(brokenStats.def, baseStats.def);
  assert.equal(brokenStats.maxHp, baseStats.maxHp);

  // Repair restores stats and charges stones
  const stonesBefore = broken.player.spiritStones;
  const repaired = repairEquippedSlotAction(broken, 'helmet');
  assert.equal(repaired.ok, true);
  assert.ok(repaired.ctx.player.spiritStones < stonesBefore);
  const restoredStats = getEffectiveStats(repaired.ctx.player, repaired.ctx.world);
  assert.equal(restoredStats.def, withHelm.def);
});

// 5. Enhance, Refine, Socket/Unsocket (stone return on unequip), Appraise
test('5A-5: Enhance, refine, socket/unsocket, and appraise obey costs, determinism, and zero duplication', () => {
  const ctx = makeCtx();
  const weapon = PHASE5_EQUIPMENTS.find((e) => e.equipSlot === 'weapon' && (e.minRealm ?? 0) <= 4 && (e.statBonus?.atk ?? 0) > 0)!;
  const stone = SOCKETABLE_STONES[0];
  ctx.player = p4AddItem(ctx.player, weapon.id, 1);
  ctx.player = p4AddItem(ctx.player, stone.id, 1);
  ctx.player = p4AddItem(ctx.player, 'tinh_thiet', 10);

  let cur = equipItemToSlotAction(ctx, weapon.id, 'weapon').ctx;
  const baseAtk = getEffectiveStats(cur.player, cur.world).atk;

  // Deterministic enhance success
  const origRandom = Math.random;
  try {
    Math.random = () => 0.01;
    const rule1 = getEnhanceRule(1);
    const ltBefore = cur.player.spiritStones;
    const enh = enhanceEquippedSlotAction(cur, 'weapon');
    assert.equal(enh.ok, true);
    assert.equal(enh.success, true);
    assert.equal(enh.ctx.player.spiritStones, ltBefore - rule1.stoneCost);
    assert.equal(enh.ctx.player.equipmentStates?.weapon?.enhanceLevel, 1);
    cur = enh.ctx;
  } finally {
    Math.random = origRandom;
  }
  assert.ok(getEffectiveStats(cur.player, cur.world).atk > baseAtk);

  // Refine consumes ore & spirit stones
  const refRule = getRefineRule(1);
  const oreBefore = p4GetItemQty(cur.player, 'tinh_thiet');
  const ltBeforeRef = cur.player.spiritStones;
  const ref = refineEquippedSlotAction(cur, 'weapon');
  assert.equal(ref.ok, true);
  assert.equal(ref.ctx.player.spiritStones, ltBeforeRef - refRule.stoneCost);
  assert.equal(p4GetItemQty(ref.ctx.player, 'tinh_thiet'), oreBefore - refRule.oreCost);
  cur = ref.ctx;

  // Socket stone removes 1 stone from bag
  const sock = socketStoneAction(cur, 'weapon', stone.id);
  assert.equal(sock.ok, true);
  assert.equal(p4GetItemQty(sock.ctx.player, stone.id), 0);
  cur = sock.ctx;

  // Appraise once only and deterministic
  const app1 = appraiseEquippedSlotAction(cur, 'weapon');
  assert.equal(app1.ok, true);
  assert.equal(app1.ctx.player.equipmentStates?.weapon?.appraised, true);
  const appAgain = appraiseEquippedSlotAction(app1.ctx, 'weapon');
  assert.equal(appAgain.ok, false);
  const appCopy = appraiseEquippedSlotAction(cur, 'weapon');
  assert.deepEqual(
    app1.ctx.player.equipmentStates?.weapon?.hiddenAffixIds,
    appCopy.ctx.player.equipmentStates?.weapon?.hiddenAffixIds
  );
  cur = app1.ctx;

  // Unsocket returns stone cleanly
  const unsock = unsocketStoneAction(cur, 'weapon');
  assert.equal(unsock.ok, true);
  assert.equal(p4GetItemQty(unsock.ctx.player, stone.id), 1);

  // Re-socket and unequip returns stone cleanly (zero loss & zero duplication)
  const resock = socketStoneAction(unsock.ctx, 'weapon', stone.id);
  assert.equal(resock.ok, true);
  assert.equal(p4GetItemQty(resock.ctx.player, stone.id), 0);
  const uneq = unequipItemFromSlotAction(resock.ctx, 'weapon');
  assert.equal(uneq.ok, true);
  assert.equal(p4GetItemQty(uneq.ctx.player, stone.id), 1);
  assert.ok((getExtendedStats(uneq.ctx.player, uneq.ctx.world).armorPenPct ?? 0) >= 0);
});

// 6. Cannot sell equipped items or salvage equipped forged items in new slots
test('5A-6: Selling equipped base gear and salvaging equipped forged gear on new slots are blocked', () => {
  const ctx = makeCtx();
  const ring = PHASE5_EQUIPMENTS.find((e) => e.acceptDualRing && (e.minRealm ?? 0) <= 4)!;
  ctx.player = p4AddItem(ctx.player, ring.id, 1);
  const eq = equipItemToSlotAction(ctx, ring.id, 'ring_left').ctx;

  const sellBlocked = sellItem(eq, ring.id, 1);
  assert.equal(sellBlocked.ok, false);

  // With 2 copies, can sell 1 spare copy, then selling the last equipped copy fails
  eq.player = p4AddItem(eq.player, ring.id, 1);
  const sellSpare = sellItem(eq, ring.id, 1);
  assert.equal(sellSpare.ok, true);
  const sellLast = sellItem(sellSpare.ctx, ring.id, 1);
  assert.equal(sellLast.ok, false);

  // Forged equipment equipped on ring_right cannot be salvaged
  const forged: ForgedEquipmentInstance = {
    uid: 'fg_locked_ring',
    baseItemId: 'eq_nhan_linh_quang',
    slot: 'ring_right',
    name: 'Hắc Thiết Giới',
    tier: 'pham_khi',
    quality: 'trung_pham',
    rarity: 'Hoàng',
    statBonus: { def: 5 },
    affixes: [],
    durability: 40,
    maxDurability: 40,
    createdDay: 1,
  };
  eq.player.forgedEquipments = [forged];
  eq.player.equippedForged = { ...(eq.player.equippedForged ?? {}), ring_right: forged.uid };
  const salvRes = salvageForgedEquipment(eq.player, eq.world.day, eq.logs, forged.uid);
  assert.equal(salvRes.ok, false);
});

// 7. Technique roles: max 2 phụ tu, 1 bí thuật, conflictGroup check
test('5A-7: Technique roles enforce 2 secondary cap, secret art role check, and conflictGroup', () => {
  const ctx = makeCtx();
  ctx.player.knownTechniqueIds = [
    'p5_huyen_kiem_quyet',
    'p5_tu_la_dao',
    'p5_kim_cang_the',
    'p5_luu_van_bo',
    'p5_dai_dien_than_hon',
    'p5_huyet_linh_cam_thuat',
  ];
  ctx.player.activeTechniqueId = 'p5_huyen_kiem_quyet';

  // Conflict group with main technique rejected
  const conflict = toggleSecondaryTechniqueAction(ctx, 'p5_tu_la_dao');
  assert.equal(conflict.ok, false);

  // Add 2 secondary techniques -> ok; 3rd -> rejected
  const s1 = toggleSecondaryTechniqueAction(ctx, 'p5_kim_cang_the');
  assert.equal(s1.ok, true);
  const s2 = toggleSecondaryTechniqueAction(s1.ctx, 'p5_luu_van_bo');
  assert.equal(s2.ok, true);
  const s3 = toggleSecondaryTechniqueAction(s2.ctx, 'p5_dai_dien_than_hon');
  assert.equal(s3.ok, false);

  // Non-secret-art cannot go in secret art slot; valid bi_thuat can
  const wrongArt = setActiveSecretArtAction(s2.ctx, 'p5_kim_cang_the');
  assert.equal(wrongArt.ok, false);
  const okArt = setActiveSecretArtAction(s2.ctx, 'p5_huyet_linh_cam_thuat');
  assert.equal(okArt.ok, true);
  assert.equal(okArt.ctx.player.activeSecretArtId, 'p5_huyet_linh_cam_thuat');
  assert.ok(TECHNIQUE_MAP['p5_huyet_linh_cam_thuat']);
});

// 8. Pills cooldown, stackGroup replace, tick expiration, combat talisman guard
test('5A-8: Pills obey cooldown & non-stacking stackGroup, expire cleanly, and talismans reject outside combat', () => {
  const ctx = makeCtx();
  const timedPill = PHASE5_PILLS.find(
    (p) => (p.pillMeta?.durationDays ?? 0) > 0 && (p.pillMeta?.cooldownDays ?? 0) > 0
  )!;
  assert.ok(timedPill, 'Need a timed pill with cooldown');
  ctx.player = p4AddItem(ctx.player, timedPill.id, 3);

  const u1 = useInventoryItem(ctx, timedPill.id);
  assert.equal(u1.ok, true);
  assert.equal(p4GetItemQty(u1.ctx.player, timedPill.id), 2);
  const toxinAfter1 = u1.ctx.player.pillToxin ?? 0;

  // Immediate reuse blocked by cooldown WITHOUT consuming pill or adding toxin
  const u2 = useInventoryItem(u1.ctx, timedPill.id);
  assert.equal(u2.ok, false);
  assert.equal(p4GetItemQty(u2.ctx.player, timedPill.id), 2);
  assert.equal(u2.ctx.player.pillToxin ?? 0, toxinAfter1);

  // Tick clears buff and cooldown
  const tickDays = Math.max(timedPill.pillMeta!.durationDays!, timedPill.pillMeta!.cooldownDays!) + 1;
  const ticked = tickActivePillBuffs(u1.ctx.player, tickDays);
  assert.equal((ticked.activePillBuffs ?? []).length, 0);
  const cdKey = timedPill.pillMeta!.stackGroup ?? timedPill.id;
  assert.equal(ticked.pillCooldowns?.[cdKey] ?? 0, 0);

  // stackGroup replaces rather than stacking infinitely when re-applied
  const u3 = useInventoryItem({ ...u1.ctx, player: ticked }, timedPill.id);
  assert.equal(u3.ok, true);
  assert.equal((u3.ctx.player.activePillBuffs ?? []).length, 1);
  assert.ok(computeActivePillBuffBonuses(u3.ctx.player));

  // Combat-only talisman rejected outside combat
  const talisman = PHASE5_TALISMANS[0];
  ctx.player = p4AddItem(ctx.player, talisman.id, 1);
  const talUse = useInventoryItem(ctx, talisman.id);
  assert.equal(talUse.ok, false);
  assert.equal(p4GetItemQty(talUse.ctx.player, talisman.id), 1);
});

// 9. Anti-exploit economy check
test('5A-9: No Phase 5 item allows buy-then-sell profit exploit', () => {
  for (const item of ALL_ITEMS) {
    if (item.price <= 0) continue;
    const sellPrice = Math.max(1, Math.round(item.price * SHOP_SELL_MULT));
    if (item.price >= 2) {
      assert.ok(
        sellPrice <= item.price,
        `Economy exploit on ${item.id}: buy=${item.price}, sell=${sellPrice}`
      );
    }
    assert.ok(ITEM_MAP[item.id]);
  }
});

// Summary
console.log(`\nPhase 5A Test Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
