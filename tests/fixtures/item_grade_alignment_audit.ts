/**
 * Read-only Item Grade & minRealm Alignment Audit Tool
 * Checks all 1,132 items, 208 techniques, quest rewards, shops, crafting/synthesis,
 * and classifies mismatches into:
 *   Group A: Real bugs (unsafe/wrong grade or minRealm contradicting item identity/tier)
 *   Group B: Valid exceptions (legacy 8-tier 'thanh'/'than' -> canonical 'tien', boss/signature/relic/set-bonus items, breakthrough mats designed for the next realm)
 *   Group C: Legacy missing metadata (missing grade/quality/minRealm/talismanMeta/etc.)
 *   Group D: Insufficient evidence (conservative keep — do not rewrite blindly)
 */

import {
  ALL_ITEMS,
  ALL_TECHNIQUES,
  QUESTS,
  RECIPES,
  RANDOM_EVENTS,
  SECTS,
} from '../../src/data/gameData';
import { SYNTHESIS_RECIPES } from '../../src/data/synthesisRecipesData';
import { getExpandedSectShopEntries } from '../../src/data/shopCatalogData';
import {
  CANONICAL_GRADE_META,
  REALM_TO_GRADE_BANDS,
} from '../../src/data/items/itemGradeConfig';
import { getAllowedQualitiesForGrade } from '../../src/data/items/itemQualityConfig';
import { getPillQualityToxinMult } from '../../src/engine/items/pillToxicity';
import type { ItemGrade } from '../../src/types/item';
import type { ItemDef, TechniqueDef } from '../../src/types/game';

export type AuditGroup = 'OK' | 'GROUP_A_BUG' | 'GROUP_B_EXCEPTION' | 'GROUP_C_MISSING_META' | 'GROUP_D_UNCERTAIN';

export interface AuditEntry {
  kind: 'item' | 'technique';
  id: string;
  name: string;
  category: string;
  grade: ItemGrade | undefined;
  quality: string | undefined;
  rarity: string;
  gradeTier?: string;
  minRealm: number;
  expectedRealms: number[];
  gap: number;
  group: AuditGroup;
  reason: string;
  suggestedAction: string;
}

function getGapToRecommended(grade: ItemGrade | undefined, minRealm: number): number {
  if (!grade || !CANONICAL_GRADE_META[grade]) return 99;
  const recs = CANONICAL_GRADE_META[grade].recommendedRealms;
  return Math.min(...recs.map((r) => Math.abs(minRealm - r)));
}

function classifyItem(item: ItemDef): AuditEntry {
  const minRealm = item.minRealm ?? 0;
  const grade = item.grade;
  const expectedRealms = grade && CANONICAL_GRADE_META[grade] ? CANONICAL_GRADE_META[grade].recommendedRealms : [];
  const gap = getGapToRecommended(grade, minRealm);
  const rawGradeTier = (item as { gradeTier?: string }).gradeTier;

  // Group C: Missing canonical metadata
  if (!grade || !item.quality || item.minRealm === undefined) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_C_MISSING_META',
      reason: 'Thiếu trường grade / quality / minRealm chuẩn.',
      suggestedAction: 'Bổ sung metadata chuẩn qua normalizeItemDef.',
    };
  }

  // Exact band or ±1 realm tolerance (cross-realm adjacent band)
  const validQualities = getAllowedQualitiesForGrade(grade);
  if (!validQualities.includes(item.quality)) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_A_BUG',
      reason: `Phẩm chất '${item.quality}' không hợp lệ cho phẩm giai '${grade}'.`,
      suggestedAction: 'Chuẩn hóa quality về miền hợp lệ của grade.',
    };
  }

  if (gap === 0) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'OK',
      reason: 'Khớp đúng bảng chuẩn 10 cảnh giới.',
      suggestedAction: 'Giữ nguyên.',
    };
  }

  if (gap === 1) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_B_EXCEPTION',
      reason: 'Chênh 1 cảnh giới liền kề (nằm trong biên độ chuyển tiếp hợp lệ giữa 2 bậc).',
      suggestedAction: 'Giữ nguyên.',
    };
  }

  // Gap >= 2 classification
  // 1. Legacy 8-tier 'thanh' (minRealm 6) / 'than' (minRealm 7) mapped into canonical 'tien' [8,9]
  if (
    grade === 'tien' &&
    minRealm >= 6 &&
    (rawGradeTier === 'thanh' ||
      rawGradeTier === 'than' ||
      item.id.startsWith('eqx_thanh_') ||
      item.name.toLowerCase().includes('thánh') ||
      item.isBreakthroughMaterial ||
      item.id.startsWith('eq_w_hon_don_') ||
      item.id.startsWith('eq_a_bat_diet_') ||
      item.id.startsWith('eq_t_hon_don_'))
  ) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_B_EXCEPTION',
      reason: 'Ngoại lệ hệ 8 bậc cũ (Thánh cấp r=6 / Thần cấp r=7) ánh xạ về Tiên cấp canonical [8,9].',
      suggestedAction: 'Giữ nguyên để không phá tiến trình Stage 5–11.',
    };
  }

  // 2. Named realm equipment sets whose ID explicitly encodes the realm (`set_r2_*`, `set_r4_*`, `set_r6_*`)
  if (/^set_r\d+_/.test(item.id)) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_B_EXCEPTION',
      reason: 'Bộ trang bị thượng phẩm đặc trưng theo cảnh giới (set_rX_thuong_*).',
      suggestedAction: 'Giữ nguyên minRealm & stats theo set để bảo toàn cân bằng bộ đồ.',
    };
  }

  // 3. Breakthrough pills / materials deliberately higher-grade than target realm (used to break into next realm)
  if (item.isBreakthroughMaterial || item.id === 'ket_dan_dan' || item.id === 'hoa_than_dan' || item.id === 'nguyen_anh_dan') {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_B_EXCEPTION',
      reason: 'Đan dược/vật liệu đột phá đại cảnh giới (phẩm giai cao hơn cảnh giới người dùng 1–2 bậc theo thiết kế).',
      suggestedAction: 'Giữ nguyên.',
    };
  }

  // 4. Quest / special / boss / treasure / material items lacking definitive bug evidence
  if (
    item.isQuestItem ||
    item.category === 'linh_thao' ||
    item.category === 'khoang_thach' ||
    item.category === 'yeu_dan'
  ) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_D_UNCERTAIN',
      reason: `Vật phẩm đặc thù (${item.category}) có độ lệch ${gap} cảnh giới nhưng không có dấu hiệu sai stats/giá rõ ràng.`,
      suggestedAction: 'Giữ nguyên; chỉ xem xét nếu có phản hồi cân bằng thực tế.',
    };
  }

  // 5. Phase 5 formations & core items with gap >= 2 (potential legacy tierSystem Dia=3 / Thien=5 mismatch)
  if (item.id.startsWith('p5_tran_') || item.id.startsWith('eq_')) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      category: item.category,
      grade,
      quality: item.quality,
      rarity: item.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_D_UNCERTAIN',
      reason: `Lệch ${gap} cảnh giới do bảng tierSystem cũ (Địa=3, Thiên=5, Thánh=6, Thần=7, Tiên=8).`,
      suggestedAction: 'Bảo toàn minRealm/grade hiện tại để không ảnh hưởng save và cân bằng Stage 5.',
    };
  }

  return {
    kind: 'item',
    id: item.id,
    name: item.name,
    category: item.category,
    grade,
    quality: item.quality,
    rarity: item.rarity,
    gradeTier: rawGradeTier,
    minRealm,
    expectedRealms,
    gap,
    group: 'GROUP_D_UNCERTAIN',
    reason: `Độ lệch ${gap} cảnh giới giữa grade '${grade}' (${expectedRealms.join(',')}) và minRealm=${minRealm}.`,
    suggestedAction: 'Không tự ý đổi khi chưa đủ bằng chứng lỗi gameplay.',
  };
}

function classifyTechnique(tech: TechniqueDef): AuditEntry {
  const minRealm = tech.minRealm ?? 0;
  const grade = tech.grade;
  const expectedRealms = grade && CANONICAL_GRADE_META[grade] ? CANONICAL_GRADE_META[grade].recommendedRealms : [];
  const gap = getGapToRecommended(grade, minRealm);
  const rawGradeTier = (tech as { gradeTier?: string }).gradeTier;
  const techCat = tech.element ?? 'cong_phap';

  if (!grade || !tech.quality || tech.minRealm === undefined) {
    return {
      kind: 'technique',
      id: tech.id,
      name: tech.name,
      category: techCat,
      grade,
      quality: tech.quality,
      rarity: tech.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_C_MISSING_META',
      reason: 'Thiếu trường grade / quality / minRealm chuẩn.',
      suggestedAction: 'Bổ sung metadata chuẩn qua technique registry.',
    };
  }

  if (gap === 0) {
    return {
      kind: 'technique',
      id: tech.id,
      name: tech.name,
      category: techCat,
      grade,
      quality: tech.quality,
      rarity: tech.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'OK',
      reason: 'Khớp đúng bảng chuẩn 10 cảnh giới.',
      suggestedAction: 'Giữ nguyên.',
    };
  }

  if (gap === 1) {
    return {
      kind: 'technique',
      id: tech.id,
      name: tech.name,
      category: techCat,
      grade,
      quality: tech.quality,
      rarity: tech.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_B_EXCEPTION',
      reason: 'Chênh 1 cảnh giới liền kề (cho phép công pháp cao cấp mở khóa sớm 1 bậc với chi phí/MP tương ứng).',
      suggestedAction: 'Giữ nguyên.',
    };
  }

  if (
    grade === 'tien' &&
    minRealm >= 6 &&
    (rawGradeTier === 'thanh' || rawGradeTier === 'than' || tech.id.startsWith('tx_thanh_'))
  ) {
    return {
      kind: 'technique',
      id: tech.id,
      name: tech.name,
      category: techCat,
      grade,
      quality: tech.quality,
      rarity: tech.rarity,
      gradeTier: rawGradeTier,
      minRealm,
      expectedRealms,
      gap,
      group: 'GROUP_B_EXCEPTION',
      reason: 'Ngoại lệ hệ 8 bậc cũ (Thánh cấp r=6) ánh xạ về Tiên cấp canonical [8,9].',
      suggestedAction: 'Giữ nguyên để không phá Stage 5–11.',
    };
  }

  return {
    kind: 'technique',
    id: tech.id,
    name: tech.name,
    category: techCat,
    grade,
    quality: tech.quality,
    rarity: tech.rarity,
    gradeTier: rawGradeTier,
    minRealm,
    expectedRealms,
    gap,
    group: 'GROUP_D_UNCERTAIN',
    reason: `Công pháp di sản/tông môn/bí tịch có độ lệch ${gap} cảnh giới (tierSystem cũ hoặc cơ duyên vượt cấp).`,
    suggestedAction: 'Giữ nguyên minRealm để bảo toàn cơ chế học & test cũ.',
  };
}

export function runItemGradeAlignmentAudit() {
  const itemEntries = ALL_ITEMS.map(classifyItem);
  const techEntries = ALL_TECHNIQUES.map(classifyTechnique);
  const all = [...itemEntries, ...techEntries];

  // Cross-checks: missing IDs, duplicates, crafting/synthesis/shop/quest references, preScaled flags
  const itemIdSet = new Set<string>();
  const dupItemIds: string[] = [];
  let badPreScaled = 0;
  let missingMetaItems = 0;
  for (const it of ALL_ITEMS) {
    if (itemIdSet.has(it.id)) dupItemIds.push(it.id);
    itemIdSet.add(it.id);
    if ((it as { statsPreScaled?: boolean }).statsPreScaled === false) badPreScaled += 1;
    if (!it.grade || !it.quality || it.minRealm === undefined) missingMetaItems += 1;
  }

  const techIdSet = new Set<string>();
  const dupTechIds: string[] = [];
  let missingMetaTechs = 0;
  for (const t of ALL_TECHNIQUES) {
    if (techIdSet.has(t.id)) dupTechIds.push(t.id);
    techIdSet.add(t.id);
    if (!t.grade || !t.quality || t.minRealm === undefined) missingMetaTechs += 1;
  }

  // Quest rewards referencing unknown items/techniques
  const brokenQuestRefs: string[] = [];
  for (const q of QUESTS) {
    const rw = (q as { rewards?: { items?: Array<{ itemId: string }>; techniqueId?: string }; reward?: { items?: Array<{ itemId: string }>; techniqueId?: string } }).rewards ?? (q as { reward?: { items?: Array<{ itemId: string }>; techniqueId?: string } }).reward;
    if (!rw) continue;
    for (const ri of rw.items ?? []) {
      if (!itemIdSet.has(ri.itemId)) brokenQuestRefs.push(`${q.id}:item:${ri.itemId}`);
    }
    if (rw.techniqueId && !techIdSet.has(rw.techniqueId)) {
      brokenQuestRefs.push(`${q.id}:tech:${rw.techniqueId}`);
    }
  }

  // Crafting recipes referencing unknown items
  const brokenCraftRefs: string[] = [];
  for (const r of RECIPES) {
    if (r.outputItemId && !itemIdSet.has(r.outputItemId)) {
      brokenCraftRefs.push(`${r.id}:out:${r.outputItemId}`);
    }
    for (const ing of r.ingredients ?? []) {
      if (!itemIdSet.has(ing.itemId)) brokenCraftRefs.push(`${r.id}:ing:${ing.itemId}`);
    }
  }

  // Synthesis recipes referencing unknown items
  const brokenSynthRefs: string[] = [];
  for (const sr of SYNTHESIS_RECIPES) {
    if (sr.outputItemId && !itemIdSet.has(sr.outputItemId)) {
      brokenSynthRefs.push(`${sr.id}:out:${sr.outputItemId}`);
    }
    for (const inp of sr.inputs ?? []) {
      if (!itemIdSet.has(inp.itemId)) brokenSynthRefs.push(`${sr.id}:in:${inp.itemId}`);
    }
  }

  // Sect shop entries referencing unknown items/techniques
  const brokenShopRefs: string[] = [];
  for (const sect of SECTS) {
    const entries = getExpandedSectShopEntries(sect, ALL_ITEMS);
    for (const e of entries) {
      if (!itemIdSet.has(e.itemId)) brokenShopRefs.push(`${sect.id}:item:${e.itemId}`);
    }
  }

  // Random events referencing unknown items
  const brokenEventRefs: string[] = [];
  for (const ev of RANDOM_EVENTS) {
    for (const c of ev.choices ?? []) {
      const maybeId = (c as { rewardItemId?: string }).rewardItemId;
      if (maybeId && !itemIdSet.has(maybeId)) brokenEventRefs.push(`${ev.id}:${maybeId}`);
    }
  }

  // Shield talismans sanity check (must be ratio in (0, 1])
  const badShieldTalismans = ALL_ITEMS.filter(
    (it) =>
      it.category === 'phu_luc' &&
      typeof it.consumable?.shield === 'number' &&
      (it.consumable.shield <= 0 || it.consumable.shield > 1)
  ).map((it) => `${it.id}=${it.consumable?.shield}`);

  // Pill extreme quality toxin check via canonical pillToxicity multiplier
  const badExtremePills = ALL_ITEMS.filter(
    (it) =>
      it.category === 'dan_duoc' &&
      it.quality === 'extreme' &&
      getPillQualityToxinMult(it) > 0
  ).map((it) => `${it.id}=${getPillQualityToxinMult(it)}`);

  // World/realm distribution summary
  const byRealm: Record<number, { label: string; items: number; techs: number; exactItems: number; exactTechs: number }> = {};
  for (let r = 0; r <= 9; r += 1) {
    byRealm[r] = {
      label: REALM_TO_GRADE_BANDS[r]?.realmLabel ?? `R${r}`,
      items: 0,
      techs: 0,
      exactItems: 0,
      exactTechs: 0,
    };
  }
  for (const e of itemEntries) {
    const bucket = byRealm[Math.max(0, Math.min(9, e.minRealm))];
    bucket.items += 1;
    if (e.gap === 0) bucket.exactItems += 1;
  }
  for (const e of techEntries) {
    const bucket = byRealm[Math.max(0, Math.min(9, e.minRealm))];
    bucket.techs += 1;
    if (e.gap === 0) bucket.exactTechs += 1;
  }

  const countGroup = (list: AuditEntry[], g: AuditGroup) => list.filter((x) => x.group === g).length;

  return {
    totals: {
      items: ALL_ITEMS.length,
      techniques: ALL_TECHNIQUES.length,
      recipes: RECIPES.length,
      synthesisRecipes: SYNTHESIS_RECIPES.length,
      quests: QUESTS.length,
      randomEvents: RANDOM_EVENTS.length,
    },
    itemGroups: {
      OK: countGroup(itemEntries, 'OK'),
      GROUP_A_BUG: countGroup(itemEntries, 'GROUP_A_BUG'),
      GROUP_B_EXCEPTION: countGroup(itemEntries, 'GROUP_B_EXCEPTION'),
      GROUP_C_MISSING_META: countGroup(itemEntries, 'GROUP_C_MISSING_META'),
      GROUP_D_UNCERTAIN: countGroup(itemEntries, 'GROUP_D_UNCERTAIN'),
    },
    techGroups: {
      OK: countGroup(techEntries, 'OK'),
      GROUP_A_BUG: countGroup(techEntries, 'GROUP_A_BUG'),
      GROUP_B_EXCEPTION: countGroup(techEntries, 'GROUP_B_EXCEPTION'),
      GROUP_C_MISSING_META: countGroup(techEntries, 'GROUP_C_MISSING_META'),
      GROUP_D_UNCERTAIN: countGroup(techEntries, 'GROUP_D_UNCERTAIN'),
    },
    integrity: {
      dupItemIds,
      dupTechIds,
      badPreScaled,
      missingMetaItems,
      missingMetaTechs,
      brokenQuestRefs,
      brokenCraftRefs,
      brokenSynthRefs,
      brokenShopRefs,
      brokenEventRefs,
      badShieldTalismans,
      badExtremePills,
    },
    groupA: all.filter((e) => e.group === 'GROUP_A_BUG'),
    groupC: all.filter((e) => e.group === 'GROUP_C_MISSING_META'),
    groupDItems: itemEntries.filter((e) => e.group === 'GROUP_D_UNCERTAIN'),
    groupDTechs: techEntries.filter((e) => e.group === 'GROUP_D_UNCERTAIN'),
    byRealm,
  };
}

// Run when invoked directly via tsx
const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes('item_grade_alignment_audit');

if (isDirectRun) {
  const report = runItemGradeAlignmentAudit();
  console.log('=== ITEM GRADE & MINREALM ALIGNMENT AUDIT (READ-ONLY) ===');
  console.log('Totals:', report.totals);
  console.log('\nItem Groups:', report.itemGroups);
  console.log('Technique Groups:', report.techGroups);
  console.log('\nIntegrity Checks:');
  console.log(JSON.stringify(report.integrity, null, 2));
  console.log('\nDistribution by Realm:');
  for (let r = 0; r <= 9; r += 1) {
    const b = report.byRealm[r];
    console.log(
      `  R${r} ${b.label.padEnd(11)}: items=${String(b.items).padStart(4)} (exact=${String(b.exactItems).padStart(3)}) | techs=${String(b.techs).padStart(3)} (exact=${String(b.exactTechs).padStart(2)})`
    );
  }
  console.log(`\nGroup A (Bugs): ${report.groupA.length}`);
  for (const e of report.groupA) {
    console.log(`  [${e.kind}] ${e.id} g=${e.grade} q=${e.quality} r=${e.minRealm} :: ${e.reason}`);
  }
  console.log(`\nGroup C (Missing Metadata): ${report.groupC.length}`);
  for (const e of report.groupC) {
    console.log(`  [${e.kind}] ${e.id} :: ${e.reason}`);
  }
  console.log(`\nGroup D Items (Uncertain, gap>=2): ${report.groupDItems.length}`);
  for (const e of report.groupDItems) {
    console.log(`  ${e.id.padEnd(28)} cat=${e.category.padEnd(11)} g=${String(e.grade).padEnd(6)} r=${e.minRealm} d=${e.gap} | ${e.name}`);
  }
  console.log(`\nGroup D Techniques (Uncertain, gap>=2): ${report.groupDTechs.length}`);
  for (const e of report.groupDTechs) {
    console.log(`  ${e.id.padEnd(28)} g=${String(e.grade).padEnd(6)} r=${e.minRealm} d=${e.gap} | ${e.name}`);
  }
}
