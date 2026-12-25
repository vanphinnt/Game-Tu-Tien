import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BEASTS, ENEMIES, INITIAL_NPCS } from '../src/data/gameData';
import { CURRENT_SCHEMA_VERSION } from '../src/engine/storage';
import {
  ENTITY_TAXONOMY,
  GENDER_ORDER,
  RACE_LABELS,
  RACE_ORDER,
  SPECIES_LABELS,
  SPECIES_ORDER,
  compareTaxonomyKeys,
} from '../src/data/entityTaxonomy';
import {
  EXACT_ENTITY_SPRITE_MAP,
  SHEET_SPRITE_IDS,
  SHEET_SPRITE_REGISTRY,
  auditEntityAssetAlignment,
  resolveSheetSpriteId,
} from '../src/data/sheetSprites';
import {
  ALL_WORLD_ENEMIES_5D,
  WORLD_BOSSES_5D,
  WORLD_MONSTERS_5D,
} from '../src/data/worldMonstersData';
import { WORLD_NPCS_5D } from '../src/data/worldContentData';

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

function assertSortedByTaxonomy<T>(
  label: string,
  items: T[],
  getTax: (item: T) => { race: any; species: any; gender: any } | undefined
) {
  for (let i = 1; i < items.length; i++) {
    const prev = getTax(items[i - 1]);
    const curr = getTax(items[i]);
    assert.ok(prev && curr, `${label}: missing taxonomy at index ${i}`);
    assert.ok(
      compareTaxonomyKeys(prev, curr) <= 0,
      `${label}: not sorted by race->species->gender at index ${i} (${JSON.stringify(prev)} vs ${JSON.stringify(curr)})`
    );
  }
}

test('All 197 entities and 106 sprites have valid race, species, and gender taxonomy', () => {
  assert.equal(BEASTS.length, 6);
  assert.equal(ENEMIES.length, 149);
  assert.equal(INITIAL_NPCS.length, 42);
  assert.equal(SHEET_SPRITE_IDS.length, 106);

  const allIds = new Set<string>();
  for (const b of BEASTS) {
    allIds.add(b.id);
    assert.ok(b.race && RACE_ORDER.includes(b.race), `Beast ${b.id} missing valid race`);
    assert.ok(b.species && SPECIES_ORDER.includes(b.species), `Beast ${b.id} missing valid species`);
    assert.ok(b.entityGender && GENDER_ORDER.includes(b.entityGender), `Beast ${b.id} missing valid gender`);
  }
  for (const e of ENEMIES) {
    allIds.add(e.id);
    assert.ok(e.race && RACE_ORDER.includes(e.race), `Enemy ${e.id} missing valid race`);
    assert.ok(e.species && SPECIES_ORDER.includes(e.species), `Enemy ${e.id} missing valid species`);
    assert.ok(e.entityGender && GENDER_ORDER.includes(e.entityGender), `Enemy ${e.id} missing valid gender`);
  }
  for (const n of INITIAL_NPCS) {
    allIds.add(n.id);
    assert.ok(n.race && RACE_ORDER.includes(n.race), `NPC ${n.id} missing valid race`);
    assert.ok(n.species && SPECIES_ORDER.includes(n.species), `NPC ${n.id} missing valid species`);
    assert.ok(GENDER_ORDER.includes(n.gender), `NPC ${n.id} missing valid gender`);
  }
  assert.equal(allIds.size, 197);
  assert.equal(Object.keys(ENTITY_TAXONOMY).length, 197);
  assert.equal(Object.keys(EXACT_ENTITY_SPRITE_MAP).length, 197);

  for (const sid of SHEET_SPRITE_IDS) {
    const meta = SHEET_SPRITE_REGISTRY[sid];
    assert.ok(RACE_ORDER.includes(meta.race), `Sprite ${sid} invalid race`);
    assert.ok(SPECIES_ORDER.includes(meta.species), `Sprite ${sid} invalid species`);
    assert.ok(GENDER_ORDER.includes(meta.gender), `Sprite ${sid} invalid gender`);
    const idleRel = path.join('public', meta.idle.slice(1));
    const hitRel = path.join('public', (meta.hit ?? '').slice(1));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), idleRel)), `Missing ${idleRel}`);
    assert.ok(fs.existsSync(path.resolve(process.cwd(), hitRel)), `Missing ${hitRel}`);
  }
});

test('All entity and sprite modules are strictly sorted by race -> species -> gender', () => {
  assertSortedByTaxonomy('BEASTS', BEASTS, (b) => ENTITY_TAXONOMY[b.id]);
  assertSortedByTaxonomy('ENEMIES', ENEMIES, (e) => ENTITY_TAXONOMY[e.id]);
  assertSortedByTaxonomy('WORLD_MONSTERS_5D', WORLD_MONSTERS_5D, (e) => ENTITY_TAXONOMY[e.id]);
  assertSortedByTaxonomy('WORLD_BOSSES_5D', WORLD_BOSSES_5D, (e) => ENTITY_TAXONOMY[e.id]);
  assertSortedByTaxonomy('ALL_WORLD_ENEMIES_5D', ALL_WORLD_ENEMIES_5D, (e) => ENTITY_TAXONOMY[e.id]);
  assertSortedByTaxonomy('WORLD_NPCS_5D', WORLD_NPCS_5D, (n) => ENTITY_TAXONOMY[n.id]);
  assertSortedByTaxonomy('INITIAL_NPCS', INITIAL_NPCS, (n) => ENTITY_TAXONOMY[n.id]);
  assertSortedByTaxonomy('SHEET_SPRITE_IDS', SHEET_SPRITE_IDS, (sid) => {
    const m = SHEET_SPRITE_REGISTRY[sid];
    return { race: m.race, species: m.species, gender: m.gender };
  });
});

test('Human entities match human race + exact biological gender with zero cross-gender mistakes', () => {
  for (const ent of ENEMIES.filter((e) => e.race === 'nhan_toc')) {
    const sid = resolveSheetSpriteId(`${ent.id} ${ent.name}`, false, false);
    const meta = SHEET_SPRITE_REGISTRY[sid];
    assert.equal(meta.race, 'nhan_toc', `Human enemy ${ent.id} (${ent.name}) used non-human sprite ${sid}`);
    assert.equal(
      meta.gender,
      ent.entityGender,
      `Human enemy ${ent.id} (${ent.name}, ${ent.entityGender}) used wrong gender sprite ${sid} (${meta.gender})`
    );
  }
  for (const npc of INITIAL_NPCS.filter((n) => n.race === 'nhan_toc')) {
    const sid = resolveSheetSpriteId(`${npc.id} ${npc.name}`, false, true);
    const meta = SHEET_SPRITE_REGISTRY[sid];
    assert.equal(meta.race, 'nhan_toc', `Human NPC ${npc.id} (${npc.name}) used non-human sprite ${sid}`);
    assert.equal(
      meta.gender,
      npc.gender,
      `Human NPC ${npc.id} (${npc.name}, ${npc.gender}) used wrong gender sprite ${sid} (${meta.gender})`
    );
  }
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
});

test('Audit report lists exact matches vs monsters/bosses/NPCs still missing exact sprite assets', () => {
  const combined = [
    ...BEASTS.map((b) => ({ id: b.id, name: b.name, entityType: 'beast' as const })),
    ...ENEMIES.map((e) => ({
      id: e.id,
      name: e.name,
      entityType: (e.isBoss ? 'boss' : 'enemy') as 'boss' | 'enemy',
    })),
    ...INITIAL_NPCS.map((n) => ({ id: n.id, name: n.name, entityType: 'npc' as const })),
  ];

  const rows = auditEntityAssetAlignment(combined);
  assert.equal(rows.length, 197);

  const exactRows = rows.filter((r) => r.status === 'exact');
  const gapRows = rows.filter((r) => r.status !== 'exact');
  const raceMismatchRows = rows.filter((r) => r.status === 'race_mismatch');

  assert.equal(raceMismatchRows.length, 0, 'Expected zero cross-race sprite mismatches after sprite integration');
  assert.ok(exactRows.length >= 133, `Expected at least 133 exact matches, got ${exactRows.length}`);
  console.log(`\n=== BÁO CÁO ĐỐI CHIẾU ASSET THEO CHỦNG TỘC / LOÀI / GIỚI TÍNH ===`);
  console.log(
    `Tổng thực thể: ${rows.length} | Khớp tuyệt đối (Chủng tộc+Loài+Giới tính): ${exactRows.length} | Đang dùng asset thay thế / thiếu asset riêng: ${gapRows.length}`
  );

  const byRace = new Map<string, typeof gapRows>();
  for (const row of gapRows) {
    const key = `${row.raceLabel} (${row.status})`;
    if (!byRace.has(key)) byRace.set(key, []);
    byRace.get(key)!.push(row);
  }
  for (const [group, list] of byRace.entries()) {
    console.log(`\n[${group}] (${list.length} thực thể):`);
    for (const r of list) {
      console.log(
        `  - [${r.entityType.toUpperCase()}] ${r.entityId} | ${r.entityName} | ${r.speciesLabel} (${r.gender}) -> đang dùng ${r.spriteId} (${r.spriteLabel}) | ${r.reason}`
      );
    }
  }
});

console.log(`Phase 6E Taxonomy & Asset Audit summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
