import { EQUIP_SLOT_META } from '../../data/equipmentData';
import { REALMS, SPIRIT_ROOT_MAP, TECHNIQUE_MAP } from '../../data/gameData';
import { getRequiredRealmForItem } from '../../data/tierSystem';
import type {
  CombatState,
  EquipSlot,
  ItemDef,
  PlayerState,
  SkillDef,
  TechniqueDef,
} from '../../types/game';
import type {
  ItemEligibilityResult,
  SkillCastCheckResult,
  TalismanActivationCheckResult,
} from '../../types/item';
import { getItemGradeQualityBadge } from './itemStats';
import { getPillBacklash, isBreakthroughAidPill, isDetoxPill, isFoundationGuardPill } from './pillToxicity';
import { getUnifiedExpRequired } from '../cultivationSystem';
import { checkTechniqueRealmCapForBreakthrough, inferMaxCultivationRealmIndex } from '../techniqueAffinity';

export function getItemRealmRequirement(
  itemOrTech: Pick<ItemDef, 'minRealm' | 'grade' | 'gradeTier' | 'rarity'>
): number {
  return getRequiredRealmForItem(itemOrTech);
}

export function isQuestLockedItem(item: Pick<ItemDef, 'isQuestItem' | 'id'>): boolean {
  return Boolean(item.isQuestItem);
}

export function isUntradableItem(
  item: Pick<ItemDef, 'tradable' | 'sellOnly' | 'isFoundationTreasure'>
): boolean {
  return Boolean(item.sellOnly || item.tradable === false || item.isFoundationTreasure);
}

function makeBaseFlags(item: ItemDef) {
  return {
    isQuestItem: isQuestLockedItem(item),
    isTradable: !isUntradableItem(item),
    isCraftable: Boolean(item.craftable),
    isUpgradable: Boolean(item.upgradable),
  };
}

export function canEquipItem(
  player: PlayerState,
  item: ItemDef,
  opts?: { slot?: EquipSlot; durability?: number }
): ItemEligibilityResult {
  const reqRealm = getItemRealmRequirement(item);
  const playerRealm = player.realmIndex;
  const realmDelta = reqRealm - playerRealm;
  const flags = makeBaseFlags(item);
  const reasons: string[] = [];

  if (!item.equipSlot) {
    return {
      ok: false,
      code: 'wrong_slot',
      reason: 'Vật phẩm này không phải trang bị.',
      reasons: ['Vật phẩm này không phải trang bị.'],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: false,
      ...flags,
    };
  }

  if (item.completeness && item.completeness !== 'complete') {
    const r = `${item.name} là phôi/mảnh vỡ chưa hoàn chỉnh, không thể trang bị.`;
    return {
      ok: false,
      code: 'incomplete_item',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: false,
      ...flags,
    };
  }

  if (opts?.durability !== undefined && opts.durability <= 0) {
    const r = `${item.name} đã hỏng (độ bền 0), cần tu bổ trước.`;
    return {
      ok: false,
      code: 'broken_durability',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: false,
      ...flags,
    };
  }

  if (opts?.slot) {
    const isDualRing =
      Boolean(item.acceptDualRing || item.equipSlot === 'ring_left' || item.equipSlot === 'ring_right');
    const slotMatch =
      item.equipSlot === opts.slot ||
      (isDualRing && (opts.slot === 'ring_left' || opts.slot === 'ring_right'));
    if (!slotMatch) {
      const r = `${item.name} không thể trang bị vào ô ${EQUIP_SLOT_META[opts.slot]?.label ?? opts.slot}.`;
      return {
        ok: false,
        code: 'wrong_slot',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: false,
        ...flags,
      };
    }
  }

  let primaryCode: ItemEligibilityResult['code'] = 'ok';
  if (playerRealm < reqRealm) {
    primaryCode = 'realm_too_low';
    reasons.push(`Yêu cầu cảnh giới ${REALMS[reqRealm]?.name ?? `Cấp ${reqRealm}`}`);
  }
  if (item.reqRootBone !== undefined && player.stats.rootBone < item.reqRootBone) {
    if (primaryCode === 'ok') primaryCode = 'root_bone_low';
    reasons.push(`Yêu cầu Căn cốt ≥ ${item.reqRootBone}`);
  }
  if (item.reqElement && item.reqElement !== 'Vô') {
    const root = SPIRIT_ROOT_MAP[player.spiritRootId];
    if (root && !root.elements.includes(item.reqElement) && !root.elements.includes('Vô')) {
      if (primaryCode === 'ok') primaryCode = 'element_mismatch';
      reasons.push(`Cần linh căn hệ ${item.reqElement}`);
    }
  }

  return {
    ok: reasons.length === 0,
    code: primaryCode,
    reason: reasons.length > 0 ? reasons.join(' · ') : null,
    reasons,
    warning: null,
    requiredRealm: reqRealm,
    playerRealm,
    realmDelta,
    isOverRealm: realmDelta > 0,
    ...flags,
  };
}

export function canUsePill(
  player: PlayerState,
  item: ItemDef,
  _opts?: { inCombat?: boolean }
): ItemEligibilityResult {
  const reqRealm = getItemRealmRequirement(item);
  const playerRealm = player.realmIndex;
  const realmDelta = reqRealm - playerRealm;
  const flags = makeBaseFlags(item);

  if (item.completeness && item.completeness !== 'complete') {
    const r = `${item.name} là vật phẩm chưa hoàn chỉnh, cần khôi phục trước khi sử dụng.`;
    return {
      ok: false,
      code: 'incomplete_item',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...flags,
    };
  }

  if (realmDelta >= 2) {
    const r = `Dược lực ${item.name} (${REALMS[reqRealm]?.name ?? `CG ${reqRealm}`}) vượt quá 1 đại cảnh giới, kinh mạch không thể chịu tải (tối đa dùng vượt 1 cảnh giới).`;
    return {
      ok: false,
      code: 'over_realm_blocked',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: true,
      ...flags,
    };
  }

  const isBreakthroughAid = isBreakthroughAidPill(item);
  const isDetox = isDetoxPill(item);
  const isGuard = isFoundationGuardPill(item);

  // Stage 11.4: Dedicated strict rules for breakthrough aid pills (dot_pha)
  if (isBreakthroughAid) {
    if (player.pendingBreakthroughPill || (player.breakthroughBonus ?? 0) > 0) {
      const activeName = player.pendingBreakthroughPill?.name ?? 'đan trợ đột phá';
      const activeBonus = player.pendingBreakthroughPill?.bonusPct ?? player.breakthroughBonus ?? 0;
      const r = `Đã có ${activeName} (+${activeBonus}%) đang chờ cho lần đột phá kế tiếp. Đan trợ đột phá không thể cộng dồn!`;
      return {
        ok: false,
        code: 'buff_cap_reached',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: realmDelta > 0,
        ...flags,
      };
    }
    const isMajorBottleneck = player.stage >= 9 && player.realmIndex < 9;
    if (player.realmIndex >= 9 && player.stage >= 9) {
      const r = 'Đã đạt đỉnh phong Đăng Tiên kỳ.';
      return {
        ok: false,
        code: 'realm_too_low',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: realmDelta > 0,
        ...flags,
      };
    }
    if (isMajorBottleneck) {
      const capCheck = checkTechniqueRealmCapForBreakthrough(player, player.realmIndex + 1);
      if (!capCheck.ok) {
        return {
          ok: false,
          code: 'realm_too_low',
          reason: capCheck.reason ?? 'Công pháp hiện tại không hỗ trợ đột phá cảnh giới tiếp theo.',
          reasons: [capCheck.reason ?? 'Công pháp hiện tại không hỗ trợ đột phá cảnh giới tiếp theo.'],
          warning: null,
          requiredRealm: reqRealm,
          playerRealm,
          realmDelta,
          isOverRealm: realmDelta > 0,
          ...flags,
        };
      }
    }
    const expReq = getUnifiedExpRequired(player.realmIndex, player.stage);
    if ((player.exp ?? 0) < expReq) {
      const r = `Chỉ dùng đan trợ đột phá khi đã đủ tu vi chuẩn bị đột phá (${player.exp ?? 0}/${expReq}).`;
      return {
        ok: false,
        code: 'realm_too_low',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: realmDelta > 0,
        ...flags,
      };
    }
    return {
      ok: true,
      code: 'ok',
      reason: null,
      reasons: [],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      backlash: getPillBacklash(player, item),
      ...flags,
    };
  }

  const cdKey = item.pillMeta?.stackGroup ?? item.id;
  const remainCd = item.pillMeta ? player.pillCooldowns?.[cdKey] ?? 0 : 0;
  if (remainCd > 0) {
    const r = `Dược lực nhóm "${cdKey}" chưa tan hết (cần chờ thêm ${remainCd} ngày).`;
    return {
      ok: false,
      code: 'cooldown_active',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...flags,
    };
  }

  const toxin = player.pillToxin ?? 0;
  if (toxin >= 95 && !isDetox && !isGuard) {
    const r = 'Đan độc quá nặng (≥95), cần dùng Thanh Độc Đan hoặc điều tức trước khi phục đan.';
    return {
      ok: false,
      code: 'toxin_too_high',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...flags,
    };
  }

  if (item.pillMeta?.beastExpGain && item.pillMeta.beastExpGain > 0) {
    const hasActiveBeast = player.beasts.some((b) => b.active);
    if (!hasActiveBeast) {
      const r = 'Cần có linh thú đang xuất chiến để dùng đan dược này.';
      return {
        ok: false,
        code: 'no_active_beast',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: realmDelta > 0,
        ...flags,
      };
    }
  }

  const backlash = getPillBacklash(player, item);
  const warningParts: string[] = [];
  if (item.consumable?.exp && player.bottleneck) {
    warningParts.push('Đang chạm bình cảnh: linh lực từ đan tu vi chỉ hấp thụ tối đa 15%.');
  }
  if (realmDelta === 1 && backlash.severity !== 'none') {
    warningParts.push(backlash.summary);
  }

  return {
    ok: true,
    code: 'ok',
    reason: null,
    reasons: [],
    warning: warningParts.length > 0 ? warningParts.join(' ') : null,
    requiredRealm: reqRealm,
    playerRealm,
    realmDelta,
    isOverRealm: realmDelta > 0,
    backlash,
    ...flags,
  };
}

export function canLearnTechnique(
  player: PlayerState,
  tech: TechniqueDef,
  manualItem?: ItemDef
): ItemEligibilityResult {
  const reqRealm = getItemRealmRequirement(tech);
  const playerRealm = player.realmIndex;
  const realmDelta = reqRealm - playerRealm;
  const reasons: string[] = [];
  const baseFlags = manualItem
    ? makeBaseFlags(manualItem)
    : { isQuestItem: false, isTradable: true, isCraftable: false, isUpgradable: false };

  if (manualItem?.completeness && manualItem.completeness !== 'complete') {
    const r = `${manualItem.name} chưa hoàn chỉnh, cần khôi phục trước khi lĩnh ngộ.`;
    return {
      ok: false,
      code: 'incomplete_item',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...baseFlags,
    };
  }

  if (player.knownTechniqueIds.includes(tech.id)) {
    const r = `Ngươi đã lĩnh ngộ ${tech.name}.`;
    return {
      ok: false,
      code: 'already_known',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...baseFlags,
    };
  }

  let code: ItemEligibilityResult['code'] = 'ok';
  if (playerRealm < reqRealm) {
    code = 'realm_too_low';
    reasons.push(`Cần cảnh giới ${REALMS[reqRealm]?.name ?? `CG ${reqRealm}`} mới có thể lĩnh ngộ ${tech.name}.`);
  }
  if (tech.reqRootBone !== undefined && player.stats.rootBone < tech.reqRootBone) {
    if (code === 'ok') code = 'root_bone_low';
    reasons.push(`Yêu cầu Căn cốt ≥ ${tech.reqRootBone}.`);
  }

  return {
    ok: reasons.length === 0,
    code,
    reason: reasons.length > 0 ? reasons.join(' ') : null,
    reasons,
    warning: null,
    requiredRealm: reqRealm,
    playerRealm,
    realmDelta,
    isOverRealm: realmDelta > 0,
    ...baseFlags,
  };
}

export function canEquipTechnique(
  player: PlayerState,
  tech: TechniqueDef,
  targetSlot: 'primary' | 'secondary' | 'secret_art'
): ItemEligibilityResult {
  const reqRealm = getItemRealmRequirement(tech);
  const playerRealm = player.realmIndex;
  const realmDelta = reqRealm - playerRealm;
  const baseFlags = {
    isQuestItem: false,
    isTradable: true,
    isCraftable: false,
    isUpgradable: false,
  };

  if (!player.knownTechniqueIds.includes(tech.id)) {
    const r = 'Ngươi chưa lĩnh ngộ công pháp này.';
    return {
      ok: false,
      code: 'missing_learned',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...baseFlags,
    };
  }

  if (playerRealm < reqRealm) {
    const r = `Cảnh giới hiện tại chưa đủ để vận chuyển ${tech.name} (cần ${REALMS[reqRealm]?.name ?? `CG ${reqRealm}`}).`;
    return {
      ok: false,
      code: 'realm_too_low',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...baseFlags,
    };
  }

  if (targetSlot === 'primary') {
    const techMaxRealm = inferMaxCultivationRealmIndex(tech);
    if (techMaxRealm < playerRealm) {
      const r = `Không thể chuyển sang ${tech.name} vì giới hạn truyền thừa chỉ đến ${REALMS[techMaxRealm]?.name ?? `CG ${techMaxRealm}`}, thấp hơn cảnh giới hiện tại (${REALMS[playerRealm]?.name ?? `CG ${playerRealm}`}).`;
      return {
        ok: false,
        code: 'realm_too_low',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: false,
        ...baseFlags,
      };
    }
  }

  if (targetSlot === 'secret_art') {
    if (tech.role !== 'bi_thuat') {
      const r = `${tech.name} không phải bí thuật kích hoạt.`;
      return {
        ok: false,
        code: 'role_mismatch',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: false,
        ...baseFlags,
      };
    }
    if (tech.conflictGroup) {
      const main = TECHNIQUE_MAP[player.activeTechniqueId];
      const secondaries = (player.secondaryTechniqueIds ?? []).map((id) => TECHNIQUE_MAP[id]);
      const conflict = [main, ...secondaries].find((t) => t && t.id !== tech.id && t.conflictGroup === tech.conflictGroup);
      if (conflict) {
        const r = `${tech.name} xung đột đạo lý với ${conflict.name}, không thể đồng tu.`;
        return {
          ok: false,
          code: 'conflict_group',
          reason: r,
          reasons: [r],
          warning: null,
          requiredRealm: reqRealm,
          playerRealm,
          realmDelta,
          isOverRealm: false,
          ...baseFlags,
        };
      }
    }
    return {
      ok: true,
      code: 'ok',
      reason: null,
      reasons: [],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: false,
      ...baseFlags,
    };
  }

  if (tech.role === 'bi_thuat') {
    const r = `${tech.name} là bí thuật, chỉ có thể đặt vào ô Bí thuật.`;
    return {
      ok: false,
      code: 'role_mismatch',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm,
      realmDelta,
      isOverRealm: false,
      ...baseFlags,
    };
  }

  if (targetSlot === 'secondary') {
    if (player.activeTechniqueId === tech.id) {
      const r = 'Công pháp này đang làm chủ tu.';
      return {
        ok: false,
        code: 'role_mismatch',
        reason: r,
        reasons: [r],
        warning: null,
        requiredRealm: reqRealm,
        playerRealm,
        realmDelta,
        isOverRealm: false,
        ...baseFlags,
      };
    }
    const current = player.secondaryTechniqueIds ?? [];
    if (!current.includes(tech.id)) {
      if (current.length >= 2) {
        const r = 'Tối đa 2 công pháp phụ tu.';
        return {
          ok: false,
          code: 'slot_full',
          reason: r,
          reasons: [r],
          warning: null,
          requiredRealm: reqRealm,
          playerRealm,
          realmDelta,
          isOverRealm: false,
          ...baseFlags,
        };
      }
      if (tech.conflictGroup) {
        const main = TECHNIQUE_MAP[player.activeTechniqueId];
        const conflict =
          (main?.conflictGroup === tech.conflictGroup ? main : null) ??
          current.map((id) => TECHNIQUE_MAP[id]).find((t) => t?.conflictGroup === tech.conflictGroup);
        if (conflict) {
          const r = `${tech.name} xung đột đạo lý với ${conflict.name}, không thể đồng tu.`;
          return {
            ok: false,
            code: 'conflict_group',
            reason: r,
            reasons: [r],
            warning: null,
            requiredRealm: reqRealm,
            playerRealm,
            realmDelta,
            isOverRealm: false,
            ...baseFlags,
          };
        }
      }
    }
  } else if (targetSlot === 'primary') {
    if (tech.conflictGroup) {
      const secondaries = (player.secondaryTechniqueIds ?? []).map((id) => TECHNIQUE_MAP[id]);
      const conflict = secondaries.find((t) => t && t.id !== tech.id && t.conflictGroup === tech.conflictGroup);
      if (conflict) {
        const r = `${tech.name} xung đột đạo lý với phụ tu ${conflict.name}. Hãy gỡ phụ tu xung đột trước.`;
        return {
          ok: false,
          code: 'conflict_group',
          reason: r,
          reasons: [r],
          warning: null,
          requiredRealm: reqRealm,
          playerRealm,
          realmDelta,
          isOverRealm: false,
          ...baseFlags,
        };
      }
    }
  }

  return {
    ok: true,
    code: 'ok',
    reason: null,
    reasons: [],
    warning: null,
    requiredRealm: reqRealm,
    playerRealm,
    realmDelta,
    isOverRealm: false,
    ...baseFlags,
  };
}

/**
 * Combat Skill Overdrive & Lock Validator (Single Source of Truth):
 * - Same realm or below: 1.0x MP cost
 * - +1 major realm above player: Overdrive allowed at 3.0x (300%) MP cost
 * - >= +2 major realms above player: Hard blocked
 */
export function canCastTechnique(
  player: PlayerState,
  combat: CombatState,
  skill: SkillDef,
  baseMpCost: number,
  parentTech?: TechniqueDef
): SkillCastCheckResult {
  const requiredRealm = Math.max(
    0,
    Math.min(9, skill.minRealm !== undefined ? skill.minRealm : parentTech?.minRealm ?? 0)
  );
  const realmDelta = requiredRealm - player.realmIndex;
  const isOverdrive = realmDelta === 1;
  const mpMultiplier = isOverdrive ? 3.0 : 1.0;
  const effectiveMpCost = baseMpCost > 0 ? Math.ceil(baseMpCost * mpMultiplier) : 0;

  if (combat.finished) {
    return {
      ok: false,
      lockReason: 'Trận đã kết thúc',
      isOverdrive,
      overdriveRealmDelta: Math.max(0, realmDelta),
      mpMultiplier,
      baseMpCost,
      effectiveMpCost,
      requiredRealm,
      warning: null,
    };
  }

  if (realmDelta >= 2) {
    return {
      ok: false,
      lockReason: `Cần ${REALMS[requiredRealm]?.name ?? `CG ${requiredRealm}`} (quá cảnh ≥+2)`,
      isOverdrive: false,
      overdriveRealmDelta: realmDelta,
      mpMultiplier: 1.0,
      baseMpCost,
      effectiveMpCost: baseMpCost,
      requiredRealm,
      warning: null,
    };
  }

  const cd = combat.playerCooldowns?.[skill.id] ?? 0;
  if (cd > 0) {
    return {
      ok: false,
      lockReason: `Hồi ${cd} lượt`,
      isOverdrive,
      overdriveRealmDelta: Math.max(0, realmDelta),
      mpMultiplier,
      baseMpCost,
      effectiveMpCost,
      requiredRealm,
      warning: null,
    };
  }

  if (effectiveMpCost > 0 && combat.playerStatuses.some((s) => s.id === 'mp_seal' && s.turns > 0)) {
    return {
      ok: false,
      lockReason: 'Phong ấn MP',
      isOverdrive,
      overdriveRealmDelta: Math.max(0, realmDelta),
      mpMultiplier,
      baseMpCost,
      effectiveMpCost,
      requiredRealm,
      warning: null,
    };
  }

  if (player.stats.mp < effectiveMpCost) {
    return {
      ok: false,
      lockReason: isOverdrive ? `Thiếu MP quá tải (${effectiveMpCost})` : `Thiếu MP (${effectiveMpCost})`,
      isOverdrive,
      overdriveRealmDelta: Math.max(0, realmDelta),
      mpMultiplier,
      baseMpCost,
      effectiveMpCost,
      requiredRealm,
      warning: isOverdrive ? `Chiêu vượt +1 cảnh giới tiêu hao ${effectiveMpCost} MP (×3.0).` : null,
    };
  }

  const targetIsOffensive =
    skill.type !== 'heal' && skill.type !== 'defense' && skill.type !== 'support' && skill.type !== 'counter';
  const hasAliveEnemy =
    combat.enemyUnits && combat.enemyUnits.length > 0
      ? combat.enemyUnits.some((u) => !u.defeated && u.hp > 0)
      : combat.enemyHp > 0;
  if (targetIsOffensive && !hasAliveEnemy) {
    return {
      ok: false,
      lockReason: 'Không có mục tiêu',
      isOverdrive,
      overdriveRealmDelta: Math.max(0, realmDelta),
      mpMultiplier,
      baseMpCost,
      effectiveMpCost,
      requiredRealm,
      warning: null,
    };
  }

  return {
    ok: true,
    lockReason: null,
    isOverdrive,
    overdriveRealmDelta: Math.max(0, realmDelta),
    mpMultiplier,
    baseMpCost,
    effectiveMpCost,
    requiredRealm,
    warning: isOverdrive
      ? `Quá tải (+1 cảnh giới): tiêu hao ×3.0 linh lực (${effectiveMpCost} MP).`
      : null,
  };
}

/**
 * Talisman activation eligibility (combat & world):
 * - Allows max +1 major realm above player; >= +2 blocked.
 * - Pre-charged mobility/stone talismans (`toc_hanh`, `truyen_tong`, `truy_tung`, `linh_thu`) draw inscribed stone power (`mpCost = 0`),
 *   while elemental/combat/barrier talismans cast over-realm (+1) require channeling spiritual Qi (MP cost).
 * - Cannot bypass equipment slot/realm rules.
 */
export function canActivateTalisman(
  player: PlayerState,
  combat: CombatState | null,
  item: ItemDef
): TalismanActivationCheckResult {
  const reqRealm = getItemRealmRequirement(item);
  const realmDelta = reqRealm - player.realmIndex;
  const isOverRealm = realmDelta === 1;

  if (item.category !== 'phu_luc') {
    return {
      ok: false,
      reason: 'Vật phẩm này không phải phù lục.',
      isOverRealm: false,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }

  if (item.completeness && item.completeness !== 'complete') {
    return {
      ok: false,
      reason: `${item.name} chưa hoàn chỉnh, không thể kích hoạt.`,
      isOverRealm: false,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }

  const c = item.consumable;
  const hasCombatOrUtilityEffect = Boolean(
    c && (c.combatDmg || c.shield || c.stunTurns || c.fleeBonus || c.hp || c.mp)
  );
  if (!hasCombatOrUtilityEffect && !item.talismanMeta) {
    return {
      ok: false,
      reason: `${item.name} là vật liệu phù đạo/cốt phù, không thể kích hoạt trực tiếp.`,
      isOverRealm: false,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }

  const scope = item.talismanMeta?.scope ?? 'combat';
  if (!combat && scope === 'combat') {
    return {
      ok: false,
      reason: 'Phù lục này chỉ có thể kích hoạt trong chiến đấu.',
      isOverRealm,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }
  if (combat && scope === 'world') {
    return {
      ok: false,
      reason: 'Phù lục này chỉ dùng ngoài bản đồ thế giới.',
      isOverRealm,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }
  if (combat && combat.isTribulation && c?.fleeBonus && !c?.mp && !c?.shield) {
    return {
      ok: false,
      reason: 'Không thể dùng độn phù trước Thiên Kiếp!',
      isOverRealm,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }

  if (realmDelta >= 2) {
    return {
      ok: false,
      reason: `Phù lục ${item.name} (${REALMS[reqRealm]?.name ?? `CG ${reqRealm}`}) vượt quá 1 đại cảnh giới, không thể dẫn động.`,
      isOverRealm: true,
      realmDelta,
      requiredRealm: reqRealm,
      mpCost: 0,
      mpMultiplier: 1,
      usesSpiritStonePower: false,
      warning: null,
    };
  }

  const group = item.talismanMeta?.group;
  const usesSpiritStonePower =
    group === 'toc_hanh' ||
    group === 'truyen_tong' ||
    group === 'truy_tung' ||
    group === 'linh_thu';

  const mpMultiplier = isOverRealm && !usesSpiritStonePower ? 2.5 : 1.0;
  const baseChannelMp = usesSpiritStonePower ? 0 : 12 + reqRealm * 16;
  const mpCost = isOverRealm && !usesSpiritStonePower ? Math.ceil(baseChannelMp * mpMultiplier) : 0;

  if (mpCost > 0) {
    if (combat && combat.playerStatuses.some((s) => s.id === 'mp_seal' && s.turns > 0)) {
      return {
        ok: false,
        reason: 'Đang bị Phong ấn MP, không thể cưỡng ép thúc động phù lục vượt cảnh.',
        isOverRealm,
        realmDelta,
        requiredRealm: reqRealm,
        mpCost,
        mpMultiplier,
        usesSpiritStonePower,
        warning: null,
      };
    }
    if (player.stats.mp < mpCost) {
      return {
        ok: false,
        reason: `Thúc động phù lục vượt +1 cảnh giới cần ${mpCost} MP để dẫn linh văn.`,
        isOverRealm,
        realmDelta,
        requiredRealm: reqRealm,
        mpCost,
        mpMultiplier,
        usesSpiritStonePower,
        warning: null,
      };
    }
  }

  return {
    ok: true,
    reason: null,
    isOverRealm,
    realmDelta,
    requiredRealm: reqRealm,
    mpCost,
    mpMultiplier,
    usesSpiritStonePower,
    warning: isOverRealm
      ? mpCost > 0
        ? `Phù vượt +1 cảnh giới: tiêu hao thêm ${mpCost} MP để dẫn động.`
        : 'Phù vượt +1 cảnh giới: tiêu hao linh lực tích sẵn trong phù trận.'
      : null,
  };
}

export function getItemEligibilityReason(
  player: PlayerState,
  item: ItemDef,
  context: 'equip' | 'pill' | 'talisman' | 'learn' | 'inspect' = 'inspect',
  combat?: CombatState | null
): ItemEligibilityResult {
  const reqRealm = getItemRealmRequirement(item);
  const realmDelta = reqRealm - player.realmIndex;
  const flags = makeBaseFlags(item);

  if (context === 'equip' || (context === 'inspect' && item.equipSlot)) {
    return canEquipItem(player, item);
  }
  if (context === 'pill' || (context === 'inspect' && item.category === 'dan_duoc')) {
    return canUsePill(player, item, { inCombat: Boolean(combat) });
  }
  if (context === 'talisman' || (context === 'inspect' && item.category === 'phu_luc')) {
    const inspectAsWorld = !combat && item.talismanMeta?.scope === 'world';
    const t = canActivateTalisman(player, combat ?? (inspectAsWorld ? null : {
      enemyId: undefined,
      enemyName: '',
      enemyTitle: '',
      enemyElement: 'Vô',
      enemyRealmIndex: 0,
      enemyStage: 1,
      enemyHp: 1,
      enemyMaxHp: 1,
      enemyMp: 0,
      enemyMaxMp: 0,
      enemyAtk: 1,
      enemyDef: 1,
      enemySpd: 1,
      enemyAi: 'balanced',
      enemySkills: [],
      enemyIntent: 'Công kích',
      enemyStatuses: [],
      playerStatuses: [],
      turn: 1,
      logs: [],
      isPlayerTurn: true,
      finished: false,
      hitSeq: 0,
      fleeBonus: 0,
      isTribulation: false,
    }), item);
    return {
      ok: t.ok,
      code: t.ok ? 'ok' : t.realmDelta >= 2 ? 'over_realm_blocked' : 'combat_only',
      reason: t.reason,
      reasons: t.reason ? [t.reason] : [],
      warning: t.warning,
      requiredRealm: reqRealm,
      playerRealm: player.realmIndex,
      realmDelta,
      isOverRealm: t.isOverRealm,
      ...flags,
    };
  }
  if (
    context === 'learn' ||
    (context === 'inspect' && item.category === 'cong_phap' && item.consumable?.teachTechniqueId)
  ) {
    const tech = item.consumable?.teachTechniqueId
      ? TECHNIQUE_MAP[item.consumable.teachTechniqueId]
      : undefined;
    if (tech) return canLearnTechnique(player, tech, item);
  }

  // Generic item inspect check (formations / relics / materials)
  if (item.completeness && item.completeness !== 'complete') {
    const r = `${item.name} chưa hoàn chỉnh, cần khôi phục trước khi sử dụng.`;
    return {
      ok: false,
      code: 'incomplete_item',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm: player.realmIndex,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...flags,
    };
  }

  const needsRealmCap = item.category === 'tran_ban' || item.category === 'cong_phap';
  if (needsRealmCap && player.realmIndex < reqRealm) {
    const r = `Yêu cầu cảnh giới ${REALMS[reqRealm]?.name ?? `CG ${reqRealm}`} (hiện tại ${REALMS[player.realmIndex]?.name ?? ''}).`;
    return {
      ok: false,
      code: 'realm_too_low',
      reason: r,
      reasons: [r],
      warning: null,
      requiredRealm: reqRealm,
      playerRealm: player.realmIndex,
      realmDelta,
      isOverRealm: realmDelta > 0,
      ...flags,
    };
  }

  return {
    ok: true,
    code: 'ok',
    reason: null,
    reasons: [],
    warning: null,
    requiredRealm: reqRealm,
    playerRealm: player.realmIndex,
    realmDelta,
    isOverRealm: realmDelta > 0,
    ...flags,
  };
}

export function getUnifiedItemBadgeLabel(item: ItemDef): string {
  return getItemGradeQualityBadge(item);
}
