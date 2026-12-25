import type { ItemDef, PillDurationType, PillPrimaryGroup, TechniqueDef } from '../../types/game';
import type { ItemGrade, UnifiedItemQuality } from '../../types/item';
import {
  getDefaultMinRealmForGrade,
  resolveCanonicalGrade,
} from './itemGradeConfig';
import {
  mapQuality9ToUnifiedQuality,
  mapSubGradeToUnifiedQuality,
  normalizeQualityForGrade,
} from './itemQualityConfig';
import {
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
  inferTechniqueSources,
} from './techniqueMetaConfig';
import {
  normalizeWcbrEquipmentItem,
  normalizeWcbrTechnique,
} from '../wcbr/worldCultivationBalanceData';

const EXPLICIT_PILL_PRIMARY_GROUP: Record<string, { group: PillPrimaryGroup; duration: PillDurationType; noToxin?: boolean }> = {
  // A. Recovery (15)
  hoi_xuan_dan: { group: 'recovery', duration: 'instant' },
  hoan_linh_dan: { group: 'recovery', duration: 'instant' },
  bo_huyet_dan: { group: 'recovery', duration: 'instant' },
  thanh_doc_dan: { group: 'recovery', duration: 'instant', noToxin: true },
  p5_dan_thanh_linh_hp: { group: 'recovery', duration: 'instant' },
  p5_dan_ngoc_lo_hp: { group: 'recovery', duration: 'instant' },
  p5_dan_phuong_huyet_hp: { group: 'recovery', duration: 'instant' },
  p5_dan_bo_linh_mp: { group: 'recovery', duration: 'instant' },
  p5_dan_tinh_hai_mp: { group: 'recovery', duration: 'instant' },
  p5_dan_thien_nguyen_mp: { group: 'recovery', duration: 'instant' },
  p5_dan_lien_cot: { group: 'recovery', duration: 'instant' },
  p5_dan_cuu_chuyen_ht: { group: 'recovery', duration: 'instant' },
  p5_dan_thanh_doc: { group: 'recovery', duration: 'instant', noToxin: true },
  p5_dan_bang_tam_gd: { group: 'recovery', duration: 'instant', noToxin: true },
  s9_r4_dan_huyet_nguyen_hoi: { group: 'recovery', duration: 'instant' },

  // B. Cultivation (5)
  tu_khi_dan: { group: 'cultivation', duration: 'instant' },
  cuu_chuyen_dan: { group: 'cultivation', duration: 'instant' },
  p5_dan_tu_khi_cao: { group: 'cultivation', duration: 'timed' },
  p5_dan_tu_linh_tl: { group: 'cultivation', duration: 'timed' },
  p5_dan_tinh_than_db: { group: 'cultivation', duration: 'timed', noToxin: true },

  // C. Breakthrough aid (5) - STRICT: only +breakthrough%, 0 toxin, 0 side effects, non-stacking
  truc_co_dan: { group: 'breakthrough', duration: 'next_breakthrough', noToxin: true },
  ket_dan_dan: { group: 'breakthrough', duration: 'next_breakthrough', noToxin: true },
  p5_dan_pha_binh: { group: 'breakthrough', duration: 'next_breakthrough', noToxin: true },
  p5_dan_hoa_anh_dp: { group: 'breakthrough', duration: 'next_breakthrough', noToxin: true },
  s9_r4_dan_hoa_than_ngung: { group: 'breakthrough', duration: 'next_breakthrough', noToxin: true },

  // D. Support / stat-enhancing (16)
  dien_tho_dan: { group: 'support', duration: 'permanent' },
  co_ban_dan: { group: 'support', duration: 'instant', noToxin: true },
  p5_dan_khai_ngo: { group: 'support', duration: 'permanent' },
  p5_dan_minh_tam_nt: { group: 'support', duration: 'timed' },
  p5_dan_thiet_cot: { group: 'support', duration: 'timed' },
  p5_dan_long_tuy_cc: { group: 'support', duration: 'timed' },
  p5_dan_cuong_bao: { group: 'support', duration: 'timed' },
  p5_dan_kim_cang_cd: { group: 'support', duration: 'timed' },
  p5_dan_duong_thu: { group: 'support', duration: 'instant', noToxin: true },
  p5_dan_hoi_linh_thu: { group: 'support', duration: 'instant', noToxin: true },
  p5_dan_ti_loi: { group: 'support', duration: 'timed' },
  p5_dan_du_kiep: { group: 'support', duration: 'timed' },
  tm_tay_tuy_linh_lo: { group: 'support', duration: 'permanent' },
  tm_hoa_linh_dan: { group: 'support', duration: 'permanent' },
  tm_quy_nhat_tien_phu: { group: 'support', duration: 'permanent' },
  tm_co_nguyen_linh_dan: { group: 'support', duration: 'instant' },
};

function inferPillClassification(item: ItemDef): {
  primaryGroup: PillPrimaryGroup;
  durationType: PillDurationType;
  noToxin: boolean;
} {
  const explicit = EXPLICIT_PILL_PRIMARY_GROUP[item.id];
  if (explicit) {
    return {
      primaryGroup: explicit.group,
      durationType: explicit.duration,
      noToxin: Boolean(explicit.noToxin || item.pillMeta?.noToxin || item.pillMeta?.toxinGain === 0),
    };
  }
  const pm = item.pillMeta;
  const c = item.consumable;
  if (pm?.group === 'dot_pha' || Boolean(c?.breakthroughBonus)) {
    return { primaryGroup: 'breakthrough', durationType: 'next_breakthrough', noToxin: true };
  }
  if (pm?.group === 'tu_luyen' || Boolean(c?.exp)) {
    return {
      primaryGroup: 'cultivation',
      durationType: pm?.durationDays ? 'timed' : 'instant',
      noToxin: Boolean(pm?.noToxin || pm?.toxinGain === 0),
    };
  }
  if (
    pm?.group === 'hoi_hp' ||
    pm?.group === 'hoi_mp' ||
    pm?.group === 'hoi_thuong' ||
    pm?.group === 'giai_doc'
  ) {
    return {
      primaryGroup: 'recovery',
      durationType: 'instant',
      noToxin: Boolean(pm.group === 'giai_doc' || pm.noToxin || pm.toxinGain === 0),
    };
  }
  if (pm || item.talentModMeta || c?.lifespan) {
    return {
      primaryGroup: 'support',
      durationType: pm?.durationDays ? 'timed' : c?.lifespan || item.talentModMeta || pm?.comprehensionPerm ? 'permanent' : 'instant',
      noToxin: Boolean(pm?.noToxin || pm?.toxinGain === 0),
    };
  }
  return { primaryGroup: 'recovery', durationType: 'instant', noToxin: false };
}

export function resolveItemGradeAndQuality(item: {
  grade?: ItemGrade;
  quality?: UnifiedItemQuality;
  gradeTier?: string;
  subGrade?: 'ha' | 'trung' | 'thuong' | 'cuc';
  equipmentQuality9?: ItemDef['equipmentQuality9'];
  rarity?: ItemDef['rarity'];
  minRealm?: number;
}): { grade: ItemGrade; quality: UnifiedItemQuality } {
  const grade = resolveCanonicalGrade(item);
  let quality: UnifiedItemQuality;
  if (item.quality) {
    quality = normalizeQualityForGrade(grade, item.quality);
  } else if (item.subGrade) {
    quality = mapSubGradeToUnifiedQuality(item.subGrade, grade);
  } else if (item.equipmentQuality9) {
    quality = mapQuality9ToUnifiedQuality(item.equipmentQuality9, grade);
  } else {
    quality = grade === 'pham' ? 'ordinary' : 'mid';
  }
  return { grade, quality };
}

export function normalizeItemDef(
  item: ItemDef,
  craftableOutputIds?: ReadonlySet<string>
): ItemDef {
  const { grade, quality } = resolveItemGradeAndQuality(item);
  const derivedMin =
    item.minRealm !== undefined
      ? item.minRealm
      : item.resourceMeta?.minRealm !== undefined
        ? item.resourceMeta.minRealm
        : item.formationMeta?.minRealm !== undefined
          ? Math.max(0, Math.min(9, item.formationMeta.minRealm))
          : item.talismanMeta?.minRealm !== undefined
            ? item.talismanMeta.minRealm
            : getDefaultMinRealmForGrade(grade);

  const clampedMin = Math.max(0, Math.min(9, Math.round(derivedMin)));
  const recommendedRealm =
    item.recommendedRealm !== undefined
      ? Math.max(clampedMin, Math.min(9, item.recommendedRealm))
      : clampedMin;
  const effectiveMaxRealm =
    item.effectiveMaxRealm !== undefined
      ? Math.max(recommendedRealm, Math.min(9, item.effectiveMaxRealm))
      : Math.min(9, recommendedRealm + 2);
  const completeness = item.completeness ?? 'complete';

  const isAgnosticMaterial =
    item.category === 'linh_thao' ||
    item.category === 'khoang_thach' ||
    item.category === 'yeu_dan' ||
    item.category === 'hat_giong';

  const isQuestItem =
    item.isQuestItem ??
    (item.id.startsWith('quest_') ||
      item.id.startsWith('q_') ||
      (!item.isBreakthroughMaterial &&
        Boolean(item.unlocksHint?.toLowerCase().includes('nhiệm vụ'))));

  const sellOnly = Boolean(item.sellOnly || item.isFoundationTreasure);
  const tradable = item.tradable ?? !sellOnly;
  const craftable = item.craftable ?? Boolean(craftableOutputIds?.has(item.id));
  const upgradable =
    item.upgradable ?? Boolean(item.equipSlot || item.upgradeMaterialId);

  const normalizedPillMeta =
    item.category === 'dan_duoc'
      ? (() => {
          const cls = inferPillClassification(item);
          const defaultLegacyGroup =
            cls.primaryGroup === 'breakthrough'
              ? 'dot_pha'
              : cls.primaryGroup === 'cultivation'
                ? 'tu_luyen'
                : cls.primaryGroup === 'recovery'
                  ? item.consumable?.mp && !item.consumable?.hp
                    ? 'hoi_mp'
                    : item.id.includes('doc')
                      ? 'giai_doc'
                      : 'hoi_hp'
                  : 'dac_biet';
          const baseMeta = item.pillMeta ?? { group: defaultLegacyGroup };
          return {
            ...baseMeta,
            group: cls.primaryGroup === 'breakthrough' ? 'dot_pha' : baseMeta.group,
            primaryGroup: cls.primaryGroup,
            durationType: cls.durationType,
            noToxin: cls.noToxin,
            ...(cls.primaryGroup === 'breakthrough'
              ? { toxinGain: 0, cooldownDays: 0, stackGroup: 'breakthrough_pill' }
              : {}),
          };
        })()
      : item.pillMeta;

  return normalizeWcbrEquipmentItem({
    ...item,
    grade,
    quality,
    gradeTier: item.gradeTier ?? grade,
    minRealm: clampedMin,
    recommendedRealm,
    effectiveMaxRealm,
    completeness,
    isQuestItem,
    tradable,
    craftable,
    upgradable,
    basePrice: item.basePrice ?? item.price,
    statsPreScaled: item.statsPreScaled ?? true,
    pillMeta: normalizedPillMeta,
    realmRequirementNote:
      item.realmRequirementNote ??
      (isAgnosticMaterial
        ? 'Nguyên liệu có thể mang theo tự do; cảnh giới gợi ý phản ánh độ khó thu thập và luyện chế.'
        : undefined),
  });
}

export function normalizeTechniqueDef(tech: TechniqueDef): TechniqueDef {
  const { grade, quality } = resolveItemGradeAndQuality(tech);
  const clampedMin = Math.max(
    0,
    Math.min(9, Math.round(tech.minRealm ?? getDefaultMinRealmForGrade(grade)))
  );
  const techniqueKind = inferTechniqueKind(tech);
  const maxCultivationRealmIndex = Math.max(
    clampedMin,
    inferMaxCultivationRealmIndex(tech)
  );
  const inheritanceTier = inferInheritanceTier({
    ...tech,
    grade,
    maxCultivationRealmIndex,
  });
  const worldSources = inferTechniqueSources({
    ...tech,
    inheritanceTier,
    maxCultivationRealmIndex,
  });
  return normalizeWcbrTechnique({
    ...tech,
    role: tech.role ?? 'chu_tu',
    grade,
    quality,
    gradeTier: tech.gradeTier ?? grade,
    minRealm: clampedMin,
    techniqueKind,
    inheritanceTier,
    maxCultivationRealmIndex,
    maxCultivationSublevel: tech.maxCultivationSublevel ?? 9,
    worldSources,
  });
}

export function enrichItemRegistry(
  items: ItemDef[],
  craftableOutputIds?: ReadonlySet<string>
): ItemDef[] {
  const seen = new Set<string>();
  const out: ItemDef[] = [];
  for (const raw of items) {
    if (seen.has(raw.id)) continue;
    seen.add(raw.id);
    out.push(normalizeItemDef(raw, craftableOutputIds));
  }
  return out;
}

export function enrichTechniqueRegistry(techniques: TechniqueDef[]): TechniqueDef[] {
  const seen = new Set<string>();
  const out: TechniqueDef[] = [];
  for (const raw of techniques) {
    if (seen.has(raw.id)) continue;
    seen.add(raw.id);
    out.push(normalizeTechniqueDef(raw));
  }
  return out;
}
