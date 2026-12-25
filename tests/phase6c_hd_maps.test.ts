import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EQUIP_SLOTS_12 } from '../src/data/equipmentData';
import {
  BEASTS,
  ENEMIES,
  INITIAL_NPCS,
  LOCATIONS,
  WORLD_CONTINENTS,
  WORLD_REGIONS_CLEAN,
} from '../src/data/gameData';
import { EXACT_ENTITY_SPRITE_MAP } from '../src/data/sheetSprites';
import {
  ARENA_BACKDROP_IDS,
  ARENA_BACKDROP_REGISTRY,
  CONTINENT_IDS,
  CONTINENT_MAP_REGISTRY,
  CREATURE_ARCHETYPE_IDS,
  ELEMENT_VFX_REGISTRY,
  EQUIP_ICON_IDS,
  RELATION_CALLOUT_META,
  SHEET_SPRITE_IDS,
  SHEET_SPRITE_REGISTRY,
  WORLD_OVERVIEW_MAP_URL,
  getContinentMapMeta,
  getLocationPinPosition,
  resolveArenaBackdropId,
  resolveCreatureArchetypeId,
  resolveEquipIconId,
  resolveSheetSpriteId,
} from '../src/data/visualRegistry';
import {
  HD_CREATURE_MATRICES,
  HD_CREATURE_SIZE,
} from '../src/components/pixel/hdCreatureData';
import {
  HD_CULTIVATOR_FEMALE_A,
  HD_CULTIVATOR_FEMALE_B,
  HD_CULTIVATOR_HEIGHT,
  HD_CULTIVATOR_MALE_A,
  HD_CULTIVATOR_MALE_B,
  HD_CULTIVATOR_WIDTH,
} from '../src/components/pixel/hdCultivatorData';
import {
  HD_ELEMENT_ICON_MATRICES,
  HD_ELEMENT_ICON_SIZE,
  HD_EQUIP_ICON_MATRICES,
  HD_EQUIP_ICON_SIZE,
} from '../src/components/pixel/hdIconsData';
import { CURRENT_SCHEMA_VERSION } from '../src/engine/storage';
import type { ElementType } from '../src/types/game';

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

function assetExists(urlPath: string): boolean {
  const rel = urlPath.startsWith('/') ? urlPath.slice(1) : urlPath;
  return fs.existsSync(path.resolve(process.cwd(), rel));
}

function assertMatrixRect(label: string, rows: string[], expectedW: number, expectedH: number) {
  assert.equal(rows.length, expectedH, `${label}: expected ${expectedH} rows, got ${rows.length}`);
  for (let i = 0; i < rows.length; i++) {
    assert.equal(
      rows[i].length,
      expectedW,
      `${label}: row ${i} expected width ${expectedW}, got ${rows[i].length} ("${rows[i]}")`
    );
  }
}

// 1. All 5 continents have dedicated map assets that exist on disk
test('All 5 continents have valid, distinct map assets on disk and overview map exists', () => {
  assert.ok(assetExists(WORLD_OVERVIEW_MAP_URL), `Missing world overview map: ${WORLD_OVERVIEW_MAP_URL}`);
  assert.equal(CONTINENT_IDS.length, 5);
  assert.equal(WORLD_CONTINENTS.length, 5);

  const nonOverviewUrls = new Set<string>();
  for (const cont of WORLD_CONTINENTS) {
    assert.ok(cont.id in CONTINENT_MAP_REGISTRY, `Continent ${cont.id} missing from CONTINENT_MAP_REGISTRY`);
    const meta = getContinentMapMeta(cont.id);
    assert.equal(meta.id, cont.id);
    assert.ok(meta.label.length > 0 && meta.subtitle.length > 0);
    assert.ok(assetExists(meta.mapAssetUrl), `Missing continent map asset: ${meta.mapAssetUrl}`);
    assert.ok(
      meta.overviewAnchor.x >= 5 && meta.overviewAnchor.x <= 95,
      `overviewAnchor.x out of range for ${cont.id}`
    );
    assert.ok(
      meta.overviewAnchor.y >= 5 && meta.overviewAnchor.y <= 95,
      `overviewAnchor.y out of range for ${cont.id}`
    );
    nonOverviewUrls.add(meta.mapAssetUrl);
  }
  // All 5 continents must each have their own distinct map URL
  assert.equal(nonOverviewUrls.size, 5, 'Expected 5 distinct continent map image URLs');
});

// 2. Every region and every location pin resolves cleanly inside 0..100% bounds
test('All 25 regions map to coordinates and every location pin stays inside map bounds', () => {
  assert.equal(WORLD_REGIONS_CLEAN.length, 25);
  for (const reg of WORLD_REGIONS_CLEAN) {
    const meta = getContinentMapMeta(reg.continentId);
    assert.ok(
      reg.id in meta.regionCoords,
      `Region ${reg.id} missing regionCoords in ${reg.continentId}`
    );
    const pt = meta.regionCoords[reg.id];
    assert.ok(pt.x >= 5 && pt.x <= 95 && pt.y >= 5 && pt.y <= 95, `Region ${reg.id} coords out of bounds`);
  }

  for (const contId of CONTINENT_IDS) {
    const locs = LOCATIONS.filter((l) => l.continentId === contId);
    assert.ok(locs.length >= 10, `Expected at least 10 locations in ${contId}, got ${locs.length}`);
    locs.forEach((loc, idx) => {
      const pos = getLocationPinPosition(loc, contId, idx % 5, 5);
      assert.ok(pos.x >= 5 && pos.x <= 95, `Pin x out of range for ${loc.id}: ${pos.x}`);
      assert.ok(pos.y >= 5 && pos.y <= 95, `Pin y out of range for ${loc.id}: ${pos.y}`);
    });
  }
});

// 3. All 4 combat arena backdrops exist on disk and resolver routes accurately
test('Arena backdrop registry has 4 valid assets and resolves combat biomes accurately', () => {
  assert.equal(ARENA_BACKDROP_IDS.length, 4);
  for (const id of ARENA_BACKDROP_IDS) {
    const meta = ARENA_BACKDROP_REGISTRY[id];
    assert.ok(meta.label.length > 0);
    assert.ok(assetExists(meta.assetUrl), `Missing arena backdrop asset: ${meta.assetUrl}`);
  }
  assert.equal(resolveArenaBackdropId({ isTribulation: true }), 'arena_tribulation');
  assert.equal(resolveArenaBackdropId({ isBossFight: true, enemyName: 'Huyết Ma Vương' }), 'arena_abyss');
  assert.equal(resolveArenaBackdropId({ enemyName: 'U Minh Yêu Lang', enemyElement: 'Mộc' }), 'arena_forest');
  assert.equal(resolveArenaBackdropId({ enemyName: 'Sơn Tặc Phàm Nhân', enemyElement: 'Kim' }), 'arena_mountain');
});

// 4. All 11 elements have unique canonical vfx_* IDs, complete palettes, and matchup callouts
test('Element VFX registry covers all 11 elements with unique vfx_* IDs and palettes', () => {
  const expected: ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ', 'Lôi', 'Phong', 'Băng', 'Quang', 'Ám', 'Vô'];
  const seenIds = new Set<string>();
  for (const el of expected) {
    const meta = ELEMENT_VFX_REGISTRY[el];
    assert.ok(meta, `Missing VFX meta for ${el}`);
    assert.ok(meta.vfxId.startsWith('vfx_'));
    assert.ok(!seenIds.has(meta.vfxId), `Duplicate vfxId: ${meta.vfxId}`);
    seenIds.add(meta.vfxId);
    assert.ok(meta.palette.primary && meta.palette.bright && meta.palette.deep && meta.palette.glow && meta.palette.shadow);
    assertMatrixRect(`element_icon_${el}`, HD_ELEMENT_ICON_MATRICES[el], HD_ELEMENT_ICON_SIZE, HD_ELEMENT_ICON_SIZE);
  }
  assert.ok(RELATION_CALLOUT_META.khac && RELATION_CALLOUT_META.sinh && RELATION_CALLOUT_META.mien_nhiem);
  assert.equal(RELATION_CALLOUT_META.trung_lap, null);
});

// 5. HD Pixel Art cultivator & creature matrices are strictly rectangular with canonical sprite_* IDs
test('HD cultivator and creature matrices are strictly rectangular and canonical IDs resolve', () => {
  assertMatrixRect('cultivator_male_a', HD_CULTIVATOR_MALE_A, HD_CULTIVATOR_WIDTH, HD_CULTIVATOR_HEIGHT);
  assertMatrixRect('cultivator_male_b', HD_CULTIVATOR_MALE_B, HD_CULTIVATOR_WIDTH, HD_CULTIVATOR_HEIGHT);
  assertMatrixRect('cultivator_female_a', HD_CULTIVATOR_FEMALE_A, HD_CULTIVATOR_WIDTH, HD_CULTIVATOR_HEIGHT);
  assertMatrixRect('cultivator_female_b', HD_CULTIVATOR_FEMALE_B, HD_CULTIVATOR_WIDTH, HD_CULTIVATOR_HEIGHT);

  assert.equal(CREATURE_ARCHETYPE_IDS.length, 11);
  for (const id of CREATURE_ARCHETYPE_IDS) {
    assert.ok(id.startsWith('sprite_'), `Invalid archetype ID prefix: ${id}`);
    const [a, b] = HD_CREATURE_MATRICES[id];
    assertMatrixRect(`${id}_a`, a, HD_CREATURE_SIZE, HD_CREATURE_SIZE);
    assertMatrixRect(`${id}_b`, b, HD_CREATURE_SIZE, HD_CREATURE_SIZE);
  }

  assert.equal(resolveCreatureArchetypeId('Thiên Kiếp', true), 'sprite_tribulation');
  assert.equal(resolveCreatureArchetypeId('Cửu Vĩ Hồ Ly'), 'sprite_fox');
  assert.equal(resolveCreatureArchetypeId('Xích Viêm Giao Long'), 'sprite_dragon');
  assert.equal(resolveCreatureArchetypeId('Chu Tước Hỏa Điểu'), 'sprite_phoenix');
  assert.equal(resolveCreatureArchetypeId('Huyền Vũ Linh Quy'), 'sprite_turtle');
  assert.equal(resolveCreatureArchetypeId('Huyết Ma Lão Tổ'), 'sprite_demon');
  assert.equal(resolveCreatureArchetypeId('Sơn Tặc'), 'sprite_rival');
});

// 6. All 12 equipment slot iconKeys map to valid HD 16x16 equip_* icons & schema stays v5
test('All 12 equipment slots map to valid 16x16 HD equip_* icons and schema version stays 5', () => {
  assert.equal(EQUIP_SLOTS_12.length, 12);
  for (const slotMeta of EQUIP_SLOTS_12) {
    const iconId = resolveEquipIconId(slotMeta.iconKey);
    assert.ok(EQUIP_ICON_IDS.includes(iconId), `Slot ${slotMeta.slot} mapped to invalid iconId: ${iconId}`);
    assertMatrixRect(iconId, HD_EQUIP_ICON_MATRICES[iconId], HD_EQUIP_ICON_SIZE, HD_EQUIP_ICON_SIZE);
  }
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
});

// 7. All 106 extracted Xianxia sprite sheets & poses exist cleanly on disk
test('All 106 high-detail Xianxia sprite assets exist on disk and map creatures accurately', () => {
  assert.equal(SHEET_SPRITE_IDS.length, 106);
  for (const id of SHEET_SPRITE_IDS) {
    const meta = SHEET_SPRITE_REGISTRY[id];
    const checkPublic = (url: string) => {
      const rel = path.join('public', url.startsWith('/') ? url.slice(1) : url);
      assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `Missing sprite file: ${rel}`);
    };
    checkPublic(meta.idle);
    assert.ok(meta.hit, `Sprite ${id} must register a hit.png asset`);
    checkPublic(meta.hit);
    if (meta.skill) checkPublic(meta.skill);
    if (meta.dead) checkPublic(meta.dead);
  }
  assert.equal(resolveSheetSpriteId('Thiên Kiếp', true), 'sprite_tribulation');
  assert.equal(resolveSheetSpriteId('Cửu Vĩ Linh Hồ'), 'sprite_fox');
  assert.equal(resolveSheetSpriteId('U Minh Huyết Lang'), 'sprite_wolf');
  assert.equal(resolveSheetSpriteId('Lôi Văn Yêu Hổ'), 'sprite_tiger');
  assert.equal(resolveSheetSpriteId('Huyết Nhãn Ma Viên'), 'sprite_ape');
  assert.equal(resolveSheetSpriteId('Huyền Vũ Thạch Quy'), 'beast_turtle_stone');
  assert.equal(resolveSheetSpriteId('Thái Cổ Huyền Vũ'), 'beast_turtle_ancient');
  assert.equal(resolveSheetSpriteId('Thiết Giáp Quy'), 'beast_turtle_iron');
  assert.equal(resolveSheetSpriteId('Thâm Hải Huyền Quy'), 'sea_turtle');
  assert.equal(resolveSheetSpriteId('Hoàng Kim Độc Phong'), 'insect_wasp');
  assert.equal(resolveSheetSpriteId('Hàn Phong Băng Nga'), 'insect_moth');
  assert.equal(resolveSheetSpriteId('Bích Hải Tảo Yêu'), 'plant_seaweed');
  assert.equal(resolveSheetSpriteId('Cơ Quan Cổ Xà'), 'ruin_clock_snake');
  assert.equal(resolveSheetSpriteId('Lôi Mãn Hải Ngư'), 'sea_eel');
  assert.equal(resolveSheetSpriteId('Thiết Giáp Cự Hùng'), 'beast_iron_bear');
  assert.equal(resolveSheetSpriteId('Bắc Minh Hùng Vương'), 'boss_polar_bear');
  assert.equal(resolveSheetSpriteId('Lôi Huyết Ma Báo'), 'beast_thunder_leopard');
  assert.equal(resolveSheetSpriteId('Lợn Rừng Dung Nham'), 'beast_lava_boar');
  assert.equal(resolveSheetSpriteId('Hỏa Yến'), 'bird_fire_swallow');
  assert.equal(resolveSheetSpriteId('Giao Nhi Tộc Trưởng', false, true), 'npc_mermaid_chief');
  assert.equal(resolveSheetSpriteId('Hàn Cốc Ma Cô'), 'boss_demon_witch');
  assert.equal(resolveSheetSpriteId('Vạn Kiếm Kiếm Hồn'), 'soul_sword_sovereign');
  assert.equal(resolveSheetSpriteId('Bích Lân Độc Mãng'), 'snake_jade');
  assert.equal(resolveSheetSpriteId('Xích Hỏa Viêm Xà'), 'snake_fire');
  assert.equal(resolveSheetSpriteId('Huyền Băng Hàn Mãng'), 'snake_ice');
  assert.equal(resolveSheetSpriteId('Tử Lôi Phi Xà'), 'snake_thunder');
  assert.equal(resolveSheetSpriteId('Cửu Đầu Ác Giao'), 'snake_hydra');
  assert.equal(resolveSheetSpriteId('Kim Giáp Đằng Xà'), 'snake_gold');
  assert.equal(resolveSheetSpriteId('U Minh Hải Long'), 'sea_dragon');
  assert.equal(resolveSheetSpriteId('Huyết Giáp Cự Giải'), 'sea_crab');
  assert.equal(resolveSheetSpriteId('Thâm Hải Ma Sứa'), 'sea_jelly');
  assert.equal(resolveSheetSpriteId('Tây Hải Sa Ma'), 'sea_shark');
  assert.equal(resolveSheetSpriteId('U Minh Thi Vương'), 'demon_lich');
  assert.equal(resolveSheetSpriteId('Phệ Hồn Ma Hoa'), 'demon_flower');
  assert.equal(resolveSheetSpriteId('Thôn Thiên Cự Ngạc'), 'beast_croc');
  assert.equal(resolveSheetSpriteId('Cửu Thiên Kim Bằng'), 'beast_roc');
  assert.equal(resolveSheetSpriteId('Kim Giáp Thần Hổ'), 'beast_gold_tiger');
  assert.equal(resolveSheetSpriteId('Xích Diễm Ma Giao'), 'boss_fire_drake');
  assert.equal(resolveSheetSpriteId('Lôi Đình Cuồng Tượng'), 'boss_mammoth');
  assert.equal(resolveSheetSpriteId('Băng Tinh Kỳ Lân'), 'boss_ice_qilin');
  assert.equal(resolveSheetSpriteId('Băng Tuyết Kiếm Cơ'), 'npc_ice_sword');
  assert.equal(resolveSheetSpriteId('Thanh Long Kiếm Tiên'), 'immortal_sword');
  assert.equal(resolveSheetSpriteId('Cổ Điện Thần Tướng'), 'ruin_guardian');
  assert.equal(resolveSheetSpriteId('Bát Quái Cổ Trận Linh'), 'ruin_bagua_spirit');
  assert.equal(resolveSheetSpriteId('Hắc Hổ Đầu Lĩnh'), 'bandit_chief');
  assert.equal(resolveSheetSpriteId('Sơn Tặc'), 'bandit_dual_blade');
  assert.equal(resolveSheetSpriteId('Băng Sương Thạch Nhân'), 'sprite_golem');
  assert.equal(resolveSheetSpriteId('Huyết Sát Ma Tôn'), 'sprite_demon');
});

// 8. Exact ID mapping covers every enemy, boss, beast, and human NPC with zero mis-mapped humans
test('Every enemy, boss, beast, and human NPC maps explicitly and humans never use ruin guardians', () => {
  const forbiddenForHumans = new Set([
    'ruin_guardian',
    'ruin_thunder_spirit',
    'ruin_wood_golem',
    'ruin_judge',
    'ruin_bagua_spirit',
    'ruin_altar_beast',
    'sprite_golem',
    'sprite_demon',
  ]);

  for (const enemy of ENEMIES) {
    assert.ok(
      enemy.id in EXACT_ENTITY_SPRITE_MAP,
      `Enemy ${enemy.id} (${enemy.name}) missing from EXACT_ENTITY_SPRITE_MAP`
    );
    const sid = resolveSheetSpriteId(`${enemy.id} ${enemy.name}`);
    assert.ok(sid in SHEET_SPRITE_REGISTRY, `Enemy ${enemy.id} mapped to invalid sprite ${sid}`);
  }

  for (const beast of BEASTS) {
    assert.ok(
      beast.id in EXACT_ENTITY_SPRITE_MAP,
      `Beast ${beast.id} (${beast.name}) missing from EXACT_ENTITY_SPRITE_MAP`
    );
    const sid = resolveSheetSpriteId(`${beast.id} ${beast.name}`);
    assert.ok(sid in SHEET_SPRITE_REGISTRY, `Beast ${beast.id} mapped to invalid sprite ${sid}`);
  }

  for (const npc of INITIAL_NPCS) {
    assert.ok(
      npc.id in EXACT_ENTITY_SPRITE_MAP,
      `NPC ${npc.id} (${npc.name}) missing from EXACT_ENTITY_SPRITE_MAP`
    );
    const sid = resolveSheetSpriteId(`${npc.id} ${npc.name}`, false, true);
    assert.ok(
      !forbiddenForHumans.has(sid),
      `Human NPC ${npc.id} (${npc.name}) must not use guardian/monster sprite ${sid}`
    );
  }

  for (const humanEnemyId of ['son_tac_pham', 'tan_tu_cuop', 'ngoai_mon_khieu_chien']) {
    const sid = resolveSheetSpriteId(humanEnemyId);
    assert.ok(
      !forbiddenForHumans.has(sid),
      `Human enemy ${humanEnemyId} must not use guardian/monster sprite ${sid}`
    );
  }

  // Fallback for unknown human NPCs must stay human even if name contains guardian words
  assert.ok(
    !forbiddenForHumans.has(resolveSheetSpriteId('npc_unknown Thủ Mộ Lão Nhân', false, true))
  );
  assert.ok(
    !forbiddenForHumans.has(resolveSheetSpriteId('npc_unknown Huyền Quy Đạo Nhân', false, true))
  );
});

console.log(`Phase 6C HD & Maps summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
