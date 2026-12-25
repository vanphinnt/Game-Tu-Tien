import assert from 'node:assert/strict';
import {
  NAV_SECTIONS,
  NAV_SECTION_MAP,
  getDefaultSubTab,
  getRouteLabel,
  isSameRoute,
  mapLegacyTabToRoute,
  normalizeRoute,
} from '../src/config/navigation';
import { CURRENT_SCHEMA_VERSION } from '../src/engine/storage';
import type { ActiveTab } from '../src/types/game';

const ALL_LEGACY_TABS: ActiveTab[] = [
  'overview',
  'map',
  'cultivation',
  'dong_phu',
  'bi_canh',
  'karma',
  'inventory',
  'crafting',
  'npcs',
  'auction',
  'sect',
  'quests',
  'log',
];

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`# PASS: ${name}`);
}

test('1. Có tối đa 5 mục điều hướng chính và đúng thứ tự yêu cầu', () => {
  assert.equal(NAV_SECTIONS.length, 5);
  assert.deepEqual(
    NAV_SECTIONS.map((s) => s.id),
    ['overview', 'character', 'world', 'combat', 'explore']
  );
});

test('2. Không có mục nào có subTab trùng ID hoặc nhãn trống', () => {
  for (const sec of NAV_SECTIONS) {
    assert.ok(sec.label.trim().length > 0);
    assert.ok(sec.shortLabel.trim().length > 0);
    const seen = new Set<string>();
    for (const sub of sec.subTabs) {
      assert.ok(sub.label.trim().length > 0);
      assert.ok(!seen.has(sub.id), `Duplicate subTab ${sub.id} in ${sec.id}`);
      seen.add(sub.id);
    }
    if (sec.subTabs.length > 0) {
      assert.ok(
        sec.defaultSubTab && seen.has(sec.defaultSubTab),
        `Invalid defaultSubTab in ${sec.id}`
      );
    }
  }
});

test('3. Toàn bộ 13 ActiveTab cũ đều ánh xạ hợp lệ sang kiến trúc 5 mục mới', () => {
  for (const legacy of ALL_LEGACY_TABS) {
    const mapped = mapLegacyTabToRoute(legacy);
    const cfg = NAV_SECTION_MAP[mapped.section];
    assert.ok(cfg, `Missing section for legacy tab ${legacy}`);
    if (cfg.subTabs.length > 0) {
      assert.ok(
        mapped.subTab && cfg.subTabs.some((t) => t.id === mapped.subTab),
        `Invalid subTab ${mapped.subTab} for legacy tab ${legacy}`
      );
    } else {
      assert.equal(mapped.subTab, undefined);
    }
  }
});

test('4. normalizeRoute tự sửa subTab không hợp lệ và giữ nguyên route hợp lệ', () => {
  assert.deepEqual(normalizeRoute({ section: 'overview', subTab: 'tu_luyen' }), {
    section: 'overview',
  });
  assert.deepEqual(
    normalizeRoute({ section: 'character', subTab: 'ban_do' as never }),
    { section: 'character', subTab: getDefaultSubTab('character') }
  );
  const valid = { section: 'explore' as const, subTab: 'dau_gia' as const };
  assert.equal(isSameRoute(normalizeRoute(valid), valid), true);
  assert.equal(getRouteLabel(valid), 'Khám phá · Đấu giá');
});

test('5. Schema version giữ nguyên v5', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
});

console.log(`# Phase 6A summary: ${passed} passed, 0 failed`);
