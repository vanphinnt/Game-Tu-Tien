// ============================================================================
// STAGE 11.4 EXTENDED REFORGE – TECHNIQUE & LOCATION AFFINITY ENGINE
// Single source of truth for:
// - Technique classification (cultivation vs combat vs secret_art)
// - Inheritance tier & maxCultivationRealmIndex (0..9)
// - Improved Ngũ Hành elemental affinity multiplier table:
//     same: 1.25 / 1.40 / 1.60 / 2.10
//     generating: 1.15 / 1.25 / 1.40 / 1.60
//     neutral: 1.00
//     conflicting: 0.55 / 0.65 / 0.75 / 0.85
// - Multi-element / fused techniques (`supportedElements`) without double stacking
// - Location environmental spiritual & elemental affinity (`locationAffinityMultiplier`)
// - Centralized getTechniqueCultivationMultiplier & getLocationAffinityBreakdown
// ============================================================================

import { REALMS, SPIRIT_ROOT_MAP, TECHNIQUE_MAP } from '../data/gameData';
import {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
  inferTechniqueSources,
} from '../data/items/techniqueMetaConfig';
export {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
  inferTechniqueSources,
};
import type {
  ElementType,
  InheritanceTier,
  LocationDef,
  LocationQiStability,
  LocationSpecialTrait,
  PlayerState,
  TechniqueDef,
  TechniqueKind,
} from '../types/game';
import type { UnifiedItemQuality } from '../types/item';

export type ElementalAffinityRelation = 'none' | 'same' | 'generating' | 'neutral' | 'conflicting';

export interface TechniqueAffinityBreakdown {
  techniqueId: string;
  techniqueName: string;
  techniqueElement: ElementType;
  supportedElements: ElementType[];
  techniqueKind: TechniqueKind;
  inheritanceTier: InheritanceTier;
  quality: UnifiedItemQuality;
  qualityLabel: string;
  baseCultivationMultiplier: number;
  matchedRootElement: ElementType | null;
  matchedTechElement: ElementType | null;
  matchedIsPrimary: boolean;
  relation: ElementalAffinityRelation;
  relationLabel: string;
  elementalAffinityMultiplier: number;
  otherBonusMultiplier: number;
  finalMultiplier: number;
  maxCultivationRealmIndex: number;
  maxCultivationRealmName: string;
  note: string;
}

export type LocationAffinityRelation =
  | 'none'
  | 'same'
  | 'generating'
  | 'neutral'
  | 'conflicting'
  | 'ngu_hanh'
  | 'mixed';

export interface LocationAffinityBreakdown {
  locationId: string;
  locationName: string;
  dominantElement: ElementType;
  secondaryElement?: ElementType;
  qiStability: LocationQiStability;
  qiStabilityLabel: string;
  specialTrait: LocationSpecialTrait;
  specialTraitLabel: string;
  envCultivationNote: string;
  relation: LocationAffinityRelation;
  relationLabel: string;
  multiplier: number;
  note: string;
}

// ============================================================================
// 1. NGŨ HÀNH CYCLES (DIRECTIONAL & DOCUMENTED)
// ============================================================================

export const NGU_HANH_GENERATES: Partial<Record<ElementType, ElementType>> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

export const NGU_HANH_COUNTERS: Partial<Record<ElementType, ElementType>> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

const NGU_HANH_FIVE: readonly ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];

const SPECIAL_ELEMENT_RULES: Partial<
  Record<ElementType, { nourishedBy?: ElementType[]; counteredBy?: ElementType[] }>
> = {
  Băng: { nourishedBy: ['Thủy'], counteredBy: ['Hỏa'] },
};

export const AFFINITY_MULTIPLIER_TABLE: Record<
  'low' | 'mid' | 'high' | 'extreme',
  Record<Exclude<ElementalAffinityRelation, 'none'>, number>
> = {
  low: { same: 1.25, generating: 1.15, neutral: 1.0, conflicting: 0.55 },
  mid: { same: 1.4, generating: 1.25, neutral: 1.0, conflicting: 0.65 },
  high: { same: 1.6, generating: 1.4, neutral: 1.0, conflicting: 0.75 },
  extreme: { same: 2.1, generating: 1.6, neutral: 1.0, conflicting: 0.85 },
};

// Bounded cap for Hỗn Nguyên / Hỗn Độn Linh Căn (always < 2.10, never conflicting)
export const HON_NGUYEN_AFFINITY_CAP: Record<'low' | 'mid' | 'high' | 'extreme', number> = {
  low: 1.12,
  mid: 1.2,
  high: 1.32,
  extreme: 1.45,
};

export const AFFINITY_RELATION_LABEL: Record<ElementalAffinityRelation, string> = {
  none: 'Vô thuộc tính',
  same: 'Cùng thuộc tính',
  generating: 'Tương sinh',
  neutral: 'Trung tính',
  conflicting: 'Tương khắc',
};

export const LOCATION_STABILITY_LABEL: Record<LocationQiStability, string> = {
  stable: 'Ổn định',
  fluctuating: 'Dao động',
  chaotic: 'Hỗn loạn',
};

export const LOCATION_AFFINITY_RELATION_LABEL: Record<LocationAffinityRelation, string> = {
  none: 'Vô thuộc tính',
  same: 'Cùng linh mạch',
  generating: 'Địa mạch tương sinh',
  neutral: 'Trung hòa',
  conflicting: 'Địa mạch tương khắc',
  ngu_hanh: 'Ngũ Hành cộng hưởng',
  mixed: 'Bí cảnh giao hội',
};

export function getEffectiveQualityTier(
  quality?: UnifiedItemQuality
): 'low' | 'mid' | 'high' | 'extreme' {
  switch (quality) {
    case 'ordinary':
    case 'low':
      return 'low';
    case 'refined':
    case 'mid':
      return 'mid';
    case 'high':
      return 'high';
    case 'extreme':
      return 'extreme';
    default:
      return 'mid';
  }
}

export function getQualityTierLabel(tier: 'low' | 'mid' | 'high' | 'extreme'): string {
  switch (tier) {
    case 'low':
      return 'Hạ phẩm';
    case 'mid':
      return 'Trung phẩm';
    case 'high':
      return 'Thượng phẩm';
    case 'extreme':
      return 'Cực phẩm';
  }
}

// ============================================================================
// 2. ELEMENTAL AFFINITY CALCULATION
// ============================================================================

export function compareSingleElementAffinity(
  rootElement: ElementType,
  techElement: ElementType
): ElementalAffinityRelation {
  if (techElement === 'Vô') return 'none';
  if (rootElement === techElement) return 'same';
  if (NGU_HANH_GENERATES[techElement] === rootElement) return 'generating';
  if (NGU_HANH_COUNTERS[techElement] === rootElement) return 'conflicting';

  const special = SPECIAL_ELEMENT_RULES[rootElement];
  if (special) {
    if (special.nourishedBy?.includes(techElement)) return 'generating';
    if (special.counteredBy?.includes(techElement)) return 'conflicting';
  }
  return 'neutral';
}

const RELATION_RANK: Record<ElementalAffinityRelation, number> = {
  conflicting: 0,
  none: 1,
  neutral: 2,
  generating: 3,
  same: 4,
};

function getPlayerOrderedRootElements(player: PlayerState): {
  elements: ElementType[];
  spiritRootId: string;
  isHonNguyen: boolean;
} {
  const spiritRootId = player.spiritRoots?.spiritRootId ?? player.spiritRootId ?? 'tam_linh_can';
  const def = SPIRIT_ROOT_MAP[spiritRootId];
  const entries = player.spiritRoots?.entries;
  const elements: ElementType[] =
    entries && entries.length > 0
      ? entries.map((e) => e.element)
      : def?.elements && def.elements.length > 0
        ? [...def.elements]
        : ['Mộc', 'Thủy', 'Hỏa'];
  const isHonNguyen = spiritRootId === 'hon_don_can';
  return { elements, spiritRootId, isHonNguyen };
}

export function getTechniqueEffectiveElements(tech: Pick<TechniqueDef, 'element' | 'supportedElements'>): ElementType[] {
  if (tech.supportedElements && tech.supportedElements.length > 0) {
    const filtered = tech.supportedElements.filter((e) => e !== 'Vô');
    if (filtered.length > 0) return Array.from(new Set(filtered));
  }
  return [tech.element];
}

/**
 * Centralized single source of truth for technique cultivation multiplier.
 * Formula:
 *   finalTechniqueCultivationMultiplier = baseCultivationMultiplier × elementalAffinityMultiplier
 * Supports multi-element fused techniques via `supportedElements` using single best match
 * without multiplicative element stacking.
 */
export function getTechniqueCultivationMultiplier(
  player: PlayerState,
  technique?: TechniqueDef | null
): TechniqueAffinityBreakdown {
  const tech = technique ?? TECHNIQUE_MAP.dan_khi_quyet;
  const qualityTier = getEffectiveQualityTier(tech.quality);
  const qualityLabel =
    tech.grade === 'pham'
      ? tech.quality === 'refined'
        ? 'Tinh luyện (nhóm Trung)'
        : 'Thường (nhóm Hạ)'
      : getQualityTierLabel(qualityTier);
  const baseMult = Math.max(0.5, tech.cultivationMult ?? 1.0);
  const maxRealm = inferMaxCultivationRealmIndex(tech);
  const maxRealmName = REALMS[maxRealm]?.name ?? `Cảnh giới ${maxRealm}`;
  const kind = inferTechniqueKind(tech);
  const inheritanceTier = inferInheritanceTier(tech);
  const techElements = getTechniqueEffectiveElements(tech);

  // Pure non-elemental technique: strictly 1.0 affinity multiplier regardless of spirit root
  if (techElements.length === 1 && techElements[0] === 'Vô') {
    return {
      techniqueId: tech.id,
      techniqueName: tech.name,
      techniqueElement: tech.element,
      supportedElements: ['Vô'],
      techniqueKind: kind,
      inheritanceTier,
      quality: tech.quality ?? 'mid',
      qualityLabel,
      baseCultivationMultiplier: baseMult,
      matchedRootElement: null,
      matchedTechElement: 'Vô',
      matchedIsPrimary: false,
      relation: 'none',
      relationLabel: AFFINITY_RELATION_LABEL.none,
      elementalAffinityMultiplier: 1.0,
      otherBonusMultiplier: 1.0,
      finalMultiplier: Number(baseMult.toFixed(3)),
      maxCultivationRealmIndex: maxRealm,
      maxCultivationRealmName: maxRealmName,
      note: 'Công pháp vô thuộc tính: tương hợp trung tính ×1.00 với mọi linh căn.',
    };
  }

  const { elements, isHonNguyen } = getPlayerOrderedRootElements(player);
  const table = AFFINITY_MULTIPLIER_TABLE[qualityTier];

  // Bounded rule for Hỗn Nguyên / Hỗn Độn Linh Căn:
  // Never grants automatic 2.10x on every element; capped strictly to HON_NGUYEN_AFFINITY_CAP.
  if (isHonNguyen) {
    const matched = techElements.find((te) => elements.includes(te)) ?? null;
    const hasElement = matched !== null;
    const cap = HON_NGUYEN_AFFINITY_CAP[qualityTier];
    const affMult = hasElement ? cap : 1.0;
    const relation: ElementalAffinityRelation = hasElement ? 'generating' : 'neutral';
    return {
      techniqueId: tech.id,
      techniqueName: tech.name,
      techniqueElement: tech.element,
      supportedElements: techElements,
      techniqueKind: kind,
      inheritanceTier,
      quality: tech.quality ?? 'mid',
      qualityLabel,
      baseCultivationMultiplier: baseMult,
      matchedRootElement: matched,
      matchedTechElement: matched ?? techElements[0],
      matchedIsPrimary: hasElement,
      relation,
      relationLabel: hasElement ? 'Hỗn Nguyên dung hợp' : 'Trung tính',
      elementalAffinityMultiplier: affMult,
      otherBonusMultiplier: 1.0,
      finalMultiplier: Number(Math.max(0.35, Math.min(4.8, baseMult * affMult)).toFixed(3)),
      maxCultivationRealmIndex: maxRealm,
      maxCultivationRealmName: maxRealmName,
      note: hasElement
        ? `Hỗn Nguyên dung hợp hệ ${matched} (giới hạn riêng ×${affMult.toFixed(2)}, không mặc định cực đại).`
        : `Hỗn Nguyên không xung khắc hệ ${techElements.join('/')} (trung tính ×1.00).`,
    };
  }

  // Evaluate all (playerRootElement, techniqueSupportedElement) pairs; pick single best without stacking
  let bestRelation: ElementalAffinityRelation = 'conflicting';
  let bestScore = -1;
  let matchedEl: ElementType = elements[0];
  let matchedTechEl: ElementType = techElements[0];
  let matchedIsPrimary = true;

  for (let rIdx = 0; rIdx < elements.length; rIdx += 1) {
    const rootEl = elements[rIdx];
    const isPri = rIdx === 0;
    for (const tEl of techElements) {
      const rel = compareSingleElementAffinity(rootEl, tEl);
      const score = RELATION_RANK[rel] * 10 + (isPri ? 1 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestRelation = rel;
        matchedEl = rootEl;
        matchedTechEl = tEl;
        matchedIsPrimary = isPri;
      }
    }
  }

  let affMult = bestRelation === 'none' ? 1.0 : table[bestRelation];

  // For multi-root cultivators, secondary root 'same' matches are scaled smoothly
  // so multi-root never equals or stacks past pure single-root Thiên Linh Căn
  if (!matchedIsPrimary && bestRelation === 'same' && elements.length > 1) {
    const secondaryScale =
      elements.length === 2
        ? 0.75
        : elements.length === 3
          ? 0.65
          : elements.length === 4
            ? 0.55
            : 0.45;
    affMult = Number((1 + (affMult - 1) * secondaryScale).toFixed(2));
  }

  const finalMult = Number(Math.max(0.35, Math.min(4.8, baseMult * affMult)).toFixed(3));
  const relationLabel =
    !matchedIsPrimary && bestRelation === 'same'
      ? `Hợp linh căn phụ (${matchedEl})`
      : AFFINITY_RELATION_LABEL[bestRelation];

  const multiElTag = techElements.length > 1 ? ` [${techElements.join(' · ')}]` : '';
  let note: string;
  if (bestRelation === 'same') {
    note = matchedIsPrimary
      ? `Cùng hệ ${matchedEl}${multiElTag} (${qualityLabel}): ×${affMult.toFixed(2)}.`
      : `Hợp linh căn phụ ${matchedEl}${multiElTag} (${elements.length} hệ, giới hạn đa căn): ×${affMult.toFixed(2)}.`;
  } else if (bestRelation === 'generating') {
    note = `Tương sinh: công pháp ${matchedTechEl} nuôi dưỡng ${matchedEl} (${qualityLabel}): ×${affMult.toFixed(2)}.`;
  } else if (bestRelation === 'conflicting') {
    note = `Tương khắc: công pháp ${matchedTechEl} xung khắc ${matchedEl} (${qualityLabel}): ×${affMult.toFixed(2)}.`;
  } else {
    note = `Không tương sinh/tương khắc với linh căn hiện tại: trung tính ×1.00.`;
  }

  return {
    techniqueId: tech.id,
    techniqueName: tech.name,
    techniqueElement: tech.element,
    supportedElements: techElements,
    techniqueKind: kind,
    inheritanceTier,
    quality: tech.quality ?? 'mid',
    qualityLabel,
    baseCultivationMultiplier: baseMult,
    matchedRootElement: matchedEl,
    matchedTechElement: matchedTechEl,
    matchedIsPrimary,
    relation: bestRelation,
    relationLabel,
    elementalAffinityMultiplier: affMult,
    otherBonusMultiplier: 1.0,
    finalMultiplier: finalMult,
    maxCultivationRealmIndex: maxRealm,
    maxCultivationRealmName: maxRealmName,
    note,
  };
}

// ============================================================================
// 3. LOCATION ENVIRONMENTAL SPIRITUAL & ELEMENTAL AFFINITY
// ============================================================================

const TRAIT_DEFAULT_LABEL: Record<LocationSpecialTrait, string> = {
  dong_phu_linh_mach: 'Động phủ linh mạch',
  linh_tuyen: 'Linh tuyền thanh khiết',
  hoa_mach: 'Địa hỏa linh mạch',
  moc_linh_dia: 'Cổ mộc linh địa',
  kim_linh_dia: 'Canh kim linh địa',
  thuy_linh_dia: 'Hải uyên linh địa',
  tho_linh_dia: 'Hậu thổ linh địa',
  bang_vuc: 'Huyền băng hàn vực',
  loi_vuc: 'Cửu thiên lôi vực',
  phong_vuc: 'Cuồng phong linh cốc',
  quang_dia: 'Thái dương quang địa',
  am_vuc: 'U minh âm vực',
  ngu_hanh_dia: 'Ngũ hành điều hòa địa',
  bi_canh_hon_hop: 'Bí cảnh hỗn hợp linh khí',
  cam_dia_hon_loan: 'Cấm địa linh khí hỗn loạn',
};

export function inferLocationEnvironment(loc: LocationDef): {
  dominantElement: ElementType;
  secondaryElement?: ElementType;
  qiStability: LocationQiStability;
  qiStabilityLabel: string;
  specialTrait: LocationSpecialTrait;
  specialTraitLabel: string;
  envCultivationNote: string;
} {
  if (loc.dominantElement && loc.qiStability && loc.specialTrait) {
    return {
      dominantElement: loc.dominantElement,
      secondaryElement: loc.secondaryElement,
      qiStability: loc.qiStability,
      qiStabilityLabel: LOCATION_STABILITY_LABEL[loc.qiStability],
      specialTrait: loc.specialTrait,
      specialTraitLabel: loc.specialTraitLabel ?? TRAIT_DEFAULT_LABEL[loc.specialTrait],
      envCultivationNote:
        loc.envCultivationNote ??
        `Linh khí chủ đạo hệ ${loc.dominantElement}, trạng thái ${LOCATION_STABILITY_LABEL[loc.qiStability].toLowerCase()}.`,
    };
  }

  const hay = `${loc.id} ${loc.name} ${loc.description}`.toLowerCase();
  let dominantElement: ElementType = loc.dominantElement ?? 'Thổ';
  let secondaryElement: ElementType | undefined = loc.secondaryElement;
  let specialTrait: LocationSpecialTrait = loc.specialTrait ?? 'tho_linh_dia';

  if (!loc.dominantElement) {
    if (hay.includes('hỏa') || hay.includes('viêm') || hay.includes('dung') || hay.includes('xích') || hay.includes('chu tước')) {
      dominantElement = 'Hỏa';
      specialTrait = 'hoa_mach';
    } else if (hay.includes('băng') || hay.includes('tuyết') || hay.includes('hàn') || hay.includes('sương')) {
      dominantElement = 'Băng';
      secondaryElement = 'Thủy';
      specialTrait = 'bang_vuc';
    } else if (hay.includes('lôi') || hay.includes('sấm') || hay.includes('điện')) {
      dominantElement = 'Lôi';
      specialTrait = 'loi_vuc';
    } else if (hay.includes('phong') || hay.includes('gió') || hay.includes('bão')) {
      dominantElement = 'Phong';
      specialTrait = 'phong_vuc';
    } else if (hay.includes('hải') || hay.includes('thủy') || hay.includes('hồ') || hay.includes('suối') || hay.includes('đầm') || hay.includes('giang') || hay.includes('tuyền')) {
      dominantElement = 'Thủy';
      specialTrait = loc.type === 'bi_canh' ? 'thuy_linh_dia' : 'linh_tuyen';
    } else if (hay.includes('mộc') || hay.includes('rừng') || hay.includes('lâm') || hay.includes('thảo') || hay.includes('dược') || hay.includes('trúc') || hay.includes('thanh vân')) {
      dominantElement = 'Mộc';
      specialTrait = 'moc_linh_dia';
    } else if (hay.includes('kim') || hay.includes('kiếm') || hay.includes('quặng') || hay.includes('thiết') || hay.includes('đồng')) {
      dominantElement = 'Kim';
      specialTrait = 'kim_linh_dia';
    } else if (hay.includes('quang') || hay.includes('nhật') || hay.includes('dương') || hay.includes('thái dương')) {
      dominantElement = 'Quang';
      specialTrait = 'quang_dia';
    } else if (hay.includes('ám') || hay.includes('ma') || hay.includes('quỷ') || hay.includes('u minh') || hay.includes('vực sâu') || hay.includes('cốt')) {
      dominantElement = 'Ám';
      specialTrait = 'am_vuc';
    } else if (loc.type === 'bi_canh') {
      dominantElement = 'Vô';
      specialTrait = 'bi_canh_hon_hop';
    } else if (loc.isForbiddenZone) {
      dominantElement = 'Ám';
      specialTrait = 'cam_dia_hon_loan';
    } else if (loc.type === 'tong_mon') {
      dominantElement = 'Mộc';
      specialTrait = 'dong_phu_linh_mach';
    }
  }

  const qiStability: LocationQiStability =
    loc.qiStability ??
    (loc.isForbiddenZone || specialTrait === 'cam_dia_hon_loan'
      ? 'chaotic'
      : loc.type === 'bi_canh' || loc.type === 'di_tich' || loc.dangerLevel >= 6
        ? 'fluctuating'
        : 'stable');

  if (loc.isForbiddenZone && !loc.specialTrait) {
    specialTrait = 'cam_dia_hon_loan';
  }

  const specialTraitLabel = loc.specialTraitLabel ?? TRAIT_DEFAULT_LABEL[specialTrait];
  const envCultivationNote =
    loc.envCultivationNote ??
    `${specialTraitLabel}: linh khí chủ đạo hệ ${dominantElement}${secondaryElement ? ` (phụ ${secondaryElement})` : ''}, độ ổn định ${LOCATION_STABILITY_LABEL[qiStability].toLowerCase()}.`;

  return {
    dominantElement,
    secondaryElement,
    qiStability,
    qiStabilityLabel: LOCATION_STABILITY_LABEL[qiStability],
    specialTrait,
    specialTraitLabel,
    envCultivationNote,
  };
}

function compareLocationToTechElement(
  locEl: ElementType,
  techEl: ElementType
): 'same' | 'generating' | 'neutral' | 'conflicting' {
  if (locEl === 'Vô' || techEl === 'Vô') return 'neutral';
  if (locEl === techEl) return 'same';
  if (NGU_HANH_GENERATES[locEl] === techEl) return 'generating';
  if (locEl === 'Thủy' && techEl === 'Băng') return 'generating';
  if (locEl === 'Băng' && techEl === 'Thủy') return 'generating';
  if (NGU_HANH_COUNTERS[locEl] === techEl) return 'conflicting';
  if (locEl === 'Hỏa' && techEl === 'Băng') return 'conflicting';
  if (locEl === 'Băng' && techEl === 'Hỏa') return 'conflicting';
  return 'neutral';
}

/**
 * Location elemental & spiritual affinity multiplier (`0.80 .. 1.35`):
 * - Same element: `1.15 .. 1.35` (e.g. `1.28` stable, `1.22` fluctuating, `1.18` chaotic; +0.04 if root also aligns)
 * - Generating element: `1.05 .. 1.15` (`1.12` stable, `1.08` fluctuating, `1.05` chaotic)
 * - Ngũ Hành balanced site: `1.14` for Ngũ Hành techniques
 * - Neutral: `1.00` (fluctuating `0.98`, chaotic forbidden `0.92`; Vô keeps `1.00` at standard sites)
 * - Conflicting: `0.80 .. 0.95` (`0.88` stable, `0.85` fluctuating, `0.80` chaotic)
 */
export function getLocationAffinityBreakdown(
  location: LocationDef,
  technique?: TechniqueDef | null,
  player?: PlayerState | null
): LocationAffinityBreakdown {
  const tech = technique ?? TECHNIQUE_MAP.dan_khi_quyet;
  const env = inferLocationEnvironment(location);
  const techElements = getTechniqueEffectiveElements(tech);

  // Vô attribute techniques preserve 1.00 across normal & elemental locations
  if (techElements.length === 1 && techElements[0] === 'Vô') {
    const mult = env.qiStability === 'chaotic' ? 0.94 : 1.0;
    return {
      locationId: location.id,
      locationName: location.name,
      ...env,
      relation: 'none',
      relationLabel: LOCATION_AFFINITY_RELATION_LABEL.none,
      multiplier: mult,
      note:
        env.qiStability === 'chaotic'
          ? `Công pháp vô thuộc tính giữ ổn định cơ bản, nhưng địa mạch hỗn loạn làm giảm nhẹ (×${mult.toFixed(2)}).`
          : 'Công pháp vô thuộc tính giữ tương hợp địa điểm chuẩn ×1.00.',
    };
  }

  // Ngũ Hành harmonized site gently boosts all 5 Ngũ Hành elements
  if (env.specialTrait === 'ngu_hanh_dia') {
    const hasNguHanh = techElements.some((el) => NGU_HANH_FIVE.includes(el));
    if (hasNguHanh) {
      const mult = env.qiStability === 'chaotic' ? 1.1 : 1.16;
      return {
        locationId: location.id,
        locationName: location.name,
        ...env,
        relation: 'ngu_hanh',
        relationLabel: LOCATION_AFFINITY_RELATION_LABEL.ngu_hanh,
        multiplier: mult,
        note: `Địa mạch Ngũ Hành điều hòa cộng hưởng nhẹ với hệ ${techElements.join('/')}: ×${mult.toFixed(2)}.`,
      };
    }
  }

  // Mixed secret realm gives modest universal boost except when purely chaotic
  if (env.specialTrait === 'bi_canh_hon_hop' && env.dominantElement === 'Vô') {
    const mult = 1.08;
    return {
      locationId: location.id,
      locationName: location.name,
      ...env,
      relation: 'mixed',
      relationLabel: LOCATION_AFFINITY_RELATION_LABEL.mixed,
      multiplier: mult,
      note: `Bí cảnh linh khí giao hội gia tăng nhẹ tốc độ tụ linh: ×${mult.toFixed(2)}.`,
    };
  }

  // Compare dominantElement against techElements; secondaryElement only upgrades neutral dominant
  // relations (a dominant conflicting Qi still impedes opposing elements, softened only slightly)
  let bestRel: 'same' | 'generating' | 'neutral' | 'conflicting' = 'conflicting';
  let bestScore = -1;
  let matchedBySecondary = false;
  let secondaryBufferedConflict = false;
  let matchedEl: ElementType = techElements[0];

  const rankMap = { conflicting: 0, neutral: 1, generating: 2, same: 3 };
  for (const tEl of techElements) {
    const domRel = compareLocationToTechElement(env.dominantElement, tEl);
    const domScore = rankMap[domRel] * 10 + 3;
    if (domScore > bestScore) {
      bestScore = domScore;
      bestRel = domRel;
      matchedBySecondary = false;
      secondaryBufferedConflict = false;
      matchedEl = tEl;
    }
    if (env.secondaryElement && env.secondaryElement !== 'Vô') {
      const secRel = compareLocationToTechElement(env.secondaryElement, tEl);
      if (domRel === 'neutral' && (secRel === 'same' || secRel === 'generating')) {
        const secScore = rankMap[secRel] * 10 + 1;
        if (secScore > bestScore) {
          bestScore = secScore;
          bestRel = secRel;
          matchedBySecondary = true;
          secondaryBufferedConflict = false;
          matchedEl = tEl;
        }
      } else if (domRel === 'conflicting' && (secRel === 'same' || secRel === 'generating')) {
        const bufScore = 2; // beats raw conflicting (score 0..1) while staying strictly conflicting (< neutral)
        if (bufScore > bestScore) {
          bestScore = bufScore;
          bestRel = 'conflicting';
          matchedBySecondary = false;
          secondaryBufferedConflict = true;
          matchedEl = tEl;
        }
      }
    }
  }

  let mult = 1.0;
  let relation: LocationAffinityRelation = bestRel;
  if (bestRel === 'same') {
    if (matchedBySecondary) {
      mult = env.qiStability === 'chaotic' ? 1.15 : env.qiStability === 'fluctuating' ? 1.18 : 1.2;
    } else {
      mult = env.qiStability === 'chaotic' ? 1.18 : env.qiStability === 'fluctuating' ? 1.24 : 1.28;
      // Extra resonance up to 1.32 when player's primary root also matches location element
      if (player) {
        const { elements } = getPlayerOrderedRootElements(player);
        if (elements[0] === matchedEl && env.qiStability === 'stable') {
          mult = 1.32;
        }
      }
    }
  } else if (bestRel === 'generating') {
    if (matchedBySecondary) {
      mult = 1.06;
    } else {
      mult = env.qiStability === 'chaotic' ? 1.05 : env.qiStability === 'fluctuating' ? 1.08 : 1.12;
    }
  } else if (bestRel === 'conflicting') {
    if (secondaryBufferedConflict) {
      mult = env.qiStability === 'chaotic' ? 0.86 : env.qiStability === 'fluctuating' ? 0.9 : 0.93;
    } else {
      mult = env.qiStability === 'chaotic' ? 0.8 : env.qiStability === 'fluctuating' ? 0.85 : 0.88;
    }
  } else {
    mult = env.qiStability === 'chaotic' ? 0.92 : env.qiStability === 'fluctuating' ? 0.98 : 1.0;
  }

  let note: string;
  if (bestRel === 'same') {
    note = `${env.specialTraitLabel} cùng hệ ${matchedEl}: hấp thu linh khí tăng mạnh ×${mult.toFixed(2)}.`;
  } else if (bestRel === 'generating') {
    note = `Địa mạch ${matchedBySecondary ? env.secondaryElement : env.dominantElement} tương sinh công pháp ${matchedEl}: ×${mult.toFixed(2)}.`;
  } else if (bestRel === 'conflicting') {
    note = secondaryBufferedConflict
      ? `Địa mạch chủ đạo ${env.dominantElement} khắc ${matchedEl} (phụ mạch ${env.secondaryElement} giảm nhẹ xung đột): ×${mult.toFixed(2)}.`
      : `Địa mạch ${env.dominantElement} tương khắc công pháp ${matchedEl}: cản trở vận khí ×${mult.toFixed(2)}.`;
  } else {
    note =
      env.qiStability === 'chaotic'
        ? `Cấm địa linh khí hỗn loạn (${env.dominantElement}), khó tụ linh ổn định: ×${mult.toFixed(2)}.`
        : `Địa mạch ${env.dominantElement} trung hòa với công pháp ${matchedEl}: ×${mult.toFixed(2)}.`;
  }

  return {
    locationId: location.id,
    locationName: location.name,
    ...env,
    relation,
    relationLabel: LOCATION_AFFINITY_RELATION_LABEL[relation],
    multiplier: Number(mult.toFixed(2)),
    note,
  };
}

// ============================================================================
// 4. REALM CAP CHECKS (Used by Breakthrough Engine, Pills & Technique Switch)
// ============================================================================

export function getActiveTechniqueMaxRealm(player: PlayerState): {
  tech: TechniqueDef;
  maxRealmIndex: number;
  maxRealmName: string;
} {
  const tech = TECHNIQUE_MAP[player.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const maxRealmIndex = inferMaxCultivationRealmIndex(tech);
  return {
    tech,
    maxRealmIndex,
    maxRealmName: REALMS[maxRealmIndex]?.name ?? `Cảnh giới ${maxRealmIndex}`,
  };
}

export function checkTechniqueRealmCapForBreakthrough(
  player: PlayerState,
  targetRealmIndex: number
): { ok: boolean; reason?: string; maxRealmIndex: number; maxRealmName: string; techName: string } {
  const { tech, maxRealmIndex, maxRealmName } = getActiveTechniqueMaxRealm(player);
  if (targetRealmIndex > maxRealmIndex) {
    const targetName = REALMS[targetRealmIndex]?.name ?? `Cảnh giới ${targetRealmIndex}`;
    return {
      ok: false,
      techName: tech.name,
      maxRealmIndex,
      maxRealmName,
      reason: `Công pháp "${tech.name}" chỉ hỗ trợ tu luyện đến ${maxRealmName} viên mãn, không đủ cấp độ truyền thừa để đột phá lên ${targetName}. Hãy tìm và chuyển sang công pháp có truyền thừa cao hơn!`,
    };
  }
  return { ok: true, techName: tech.name, maxRealmIndex, maxRealmName };
}
