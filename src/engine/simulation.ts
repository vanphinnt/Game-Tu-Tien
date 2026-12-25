import {
  ALL_ITEMS,
  BEAST_MAP,
  ENEMIES,
  ENEMY_MAP,
  INITIAL_NPCS,
  ITEM_MAP,
  ITEMS,
  LOCATION_MAP,
  LOCATIONS,
  ORIGIN_MAP,
  PERSONALITY_MAP,
  PHYSIQUE_MAP,
  QUEST_MAP,
  QUESTS,
  RANDOM_EVENTS,
  REALMS,
  SECT_MAP,
  SHOP_SELL_MULT,
  SPIRIT_ROOT_MAP,
  TALENT_MAP,
  TECHNIQUE_MAP,
  getFullRealmName,
} from '../data/gameData';
import { getExpandedSectShopEntries } from '../data/shopCatalogData';
import { canPurchaseItemByRealm } from '../data/tierSystem';
import {
  FOUNDATIONAL_PHAM_COMPLEMENT_IDS,
  getRequiredSectRankForTreasuryItem,
  getSectStarterManualIdForElements,
  getSectStarterPieceIds,
  isItemSectExclusive,
} from '../data/wcbr/worldCultivationBalanceData';
import { mergeLootItems, rollEnemyLootDrops } from './monsterLoot';
import {
  createActiveJourneyFromRoute,
  findTravelRoute,
} from './pathfinding';
import { getExpeditionCompanionBonus } from '../data/travelConfig';
import { ACTION_GAME_DAYS } from './worldTime';
import type {
  ActiveActivityKind,
  ActiveActivityState,
  ActiveJourneyState,
  TravelRouteMode,
  ActiveEventModal,
  CombatEnemyUnit,
  CombatState,
  CoreStats,
  Disciple,
  EnemyDef,
  EquipSlot,
  ExtendedStats,
  FoundationPathId,
  GameSaveData,
  Gender,
  ItemAcquisitionSource,
  LogEntry,
  NpcRelationLabel,
  NpcState,
  PlayerState,
  QuestState,
  Rarity,
  RecipeDef,
  RootAptitudeProfile,
  SectDef,
  SkillDef,
  SpiritRootDetail,
  StatusEffect,
  EndingId,
  FateBoonId,
  NarrativeOriginId,
  TravelMethod,
  WorldState,
} from '../types/game';
import { FOUNDATION_PATHS, FOUNDATION_PATH_MAP } from '../data/cultivationOverhaulData';
import {
  DAO_FORTUNE_MILESTONES,
  applyDefianceEmergency,
  applyTalentModificationItem,
  applyTechniqueTalentModification,
  canActivateDefiance,
  checkFoundationPathBreakthroughReadiness,
  ensureCultivationOverhaulDefaults,
  ensureNpcCultivationDefaults,
  generateDaoFortuneOffer,
  getDaoFortuneAggregate,
  getDeterministicBreakthroughRoll,
  getFoundationGrowthMultiplier,
  getRegionalCultivationMultiplier,
  getTribulationWavesForTargetRealm,
  getUnifiedExpRequired,
  incrementBreakthroughAttemptCount,
  lockFoundationPathOnTrucCo,
  selectDaoFortune,
} from './cultivationSystem';
import { appendItemProvenance, consumeItemProvenance } from './itemMetadata';
import {
  checkCultivationPillPolicy,
  computeRawCombatPower,
  createActiveActivity,
  getBreakthroughBreakdown,
  getCultivationBonusPctFromGearAndTech,
  getEnlightenmentEffects,
  getPillEfficiencyMultiplier,
  getTechniqueFailLossReductionPct,
  grantEnlightenment,
} from './cultivationRebalance';
import {
  collectActiveSpecialEffects,
  compareEquipmentCandidates,
  evaluateEquipmentPower,
  findAutoEquipRecommendation,
  getEquipSlotShortName,
} from './equipmentScoring';
import { computeActiveEquipmentSetBonuses } from './equipmentSetEngine';
import { getBreakthroughRequirementBundle } from '../data/breakthroughMaterialsData';
import { ROAMING_BOSS_DEFS } from '../data/roamingBossesAndInnsData';
import {
  CULTIVATION_BALANCE,
  getSeclusionEfficiencyInfo,
} from '../data/cultivationBalanceConfig';
import {
  INTER_CONTINENT_TELEPORT_ROUTES,
  getRouteEffectiveStatus,
} from '../data/stage11_2/interContinentTeleport';
import {
  advanceRoamingBosses,
  ensureRoamingBossDefaults,
  resolveRoamingBossDefeat,
  setRoamingBossInCombat,
} from './roamingBossEngine';
import { buyFromInnShop, inquireInnRumor, restAtInn } from './innEngine';
import {
  acceptQuestCore,
  claimQuestRewardCore,
  dispatchQuestEvent,
  recalculateAllQuestProgress,
  setMainStoryPausedCore,
  setTrackedQuestCore,
  syncAllQuests,
} from './questCore';
import { performSynthesisAction as runSynthesis, salvageInventoryItemAction as runSalvage } from './synthesisEngine';
import {
  awardBeastCombatXp,
  careForBeast,
  createDetailedDisciple,
  createInitialFactions,
  createInitialLocationResources,
  getBeastEffectiveStats,
  getBeastMaxSlots,
  getCombatSpiritSenseEdge,
  getExploreSpiritSenseBonus,
  getKarmaAlignment,
  getKarmaRelationBiasForAlignment,
  interactWithFaction,
  participateInWar,
  recordKarma,
  syncPlayerFactionIntoWorld,
  tickDisciples,
  tickLivingWorld,
} from './livingWorld';
import { ITEM_QUALITY_META } from '../data/phase4Data';
import {
  acquireOrMoveCave,
  cancelSeclusion,
  careHerbPlot,
  computeCaveEffectiveStats,
  createDefaultCaveAbode,
  createDefaultSeclusion,
  ensureCaveAndSeclusion,
  harvestHerbPlot,
  payCaveArrears,
  plantHerbSeed,
  repelCaveAttack,
  startBuildingUpgrade,
  startSeclusion,
  tickCaveAndGarden,
  tickSeclusion,
  upgradeCaveGrade,
} from './caveAbode';
import {
  consumePillQuality,
  craftAdvancedRecipe,
  degradeEquippedForgedDurability,
  deployFormationAction,
  deployFormationFromBoardAction,
  dismantleFormationAction,
  equipForgedInstance,
  getActiveFurnace,
  getForgedEquipAggregate,
  getFormationAggregate,
  getSkillMpCost,
  grantPlayerExp,
  maintainFormationAction,
  prunePillQualityToInventory,
  repairForgedEquipment,
  salvageForgedEquipment,
  selectActiveFurnace,
  syncLegacyActiveFormation,
  tickDeployedFormations,
  unequipForgedSlot,
} from './deepCrafting';
import {
  addExtendedStats,
  applyPhase5PillMeta,
  appraiseEquippedSlot,
  clampExtendedStats,
  computeActivePillBuffBonuses,
  computeEquipmentBonuses,
  computeTechniqueBonuses,
  countEquippedCopies,
  createEmptyExtendedStats,
  enhanceEquippedSlot,
  equipItemToSlot,
  refineEquippedSlot,
  repairEquippedSlot,
  setActiveSecretArt,
  socketStoneIntoSlot,
  tickActivePillBuffs,
  toggleSecondaryTechnique,
  unequipItemFromSlot,
  unsocketStoneFromSlot,
} from './equipmentFoundation';
import {
  addCustomBeastSkill,
  advanceTurnOrder,
  applyEnemyAttackToCompanion,
  executeCompanionCombatAction as runCompanionActionCore,
  executeComboCombatAction as runComboActionCore,
  getLivingCompanionCount,
  initializeCompanionsForCombat,
  pickAiCompanionAction,
  recallCompanionInCombat,
  removeCustomBeastSkill,
  summonCompanionInCombat,
  syncCompanionsAfterCombat,
  tickCompanionDailyRecovery,
} from './companionCombat';
import {
  BASIC_ATTACK_SKILL,
  CLEANSE_SKILL,
  COUNTER_SKILL,
  DEFEND_SKILL,
} from '../data/combatData';
import { findComboForBeast } from '../data/companionData';
import {
  advanceTribulationWave,
  applyStatusEffect,
  buildInitialEnemyUnits,
  cleanseStatusEffects,
  computeCombatDerivedStats,
  computeElementInteraction,
  decrementCooldownMap,
  evaluateEnemyAiSkill,
  getSkillElements,
  getSkillLockReason,
  hasAnyAliveEnemy,
  isSkillPhysical,
  processTurnStartStatuses,
  resolveDefenseAndDamage,
  selectAliveEnemyTarget,
  syncPrimaryEnemyFieldsFromUnits,
  updateBossPhase,
} from './combatCore';
import type { CombatDerivedStats, CompanionAction } from '../types/game';
import {
  canActivateTalisman,
  canCastTechnique,
  canUsePill,
  isQuestLockedItem,
} from './items/itemEligibility';
import {
  getEffectiveItemPrice,
  getEffectivePillPotencyMult,
  getItemGradeQualityBadge,
} from './items/itemStats';
import {
  PILL_BACKLASH_CONFIG,
  applyPillBacklashEffects,
  computePillToxinGain,
  getPillBacklash,
  isBreakthroughAidPill,
  isDetoxPill,
  isFoundationGuardPill,
} from './items/pillToxicity';
import {
  equipPrimaryTechnique,
  findSkillParentTechnique,
  learnTechniqueManual,
} from './items/techniqueManager';
import {
  checkTechniqueRealmCapForBreakthrough,
  getLocationAffinityBreakdown,
  getTechniqueCultivationMultiplier,
  inferTechniqueKind,
  type LocationAffinityBreakdown,
  type TechniqueAffinityBreakdown,
} from './techniqueAffinity';
import {
  COMPREHENSION_LEVEL_META,
  advanceCombatTechniqueComprehension,
  advanceCultivationComprehension,
  getTechniqueComprehensionCombatPct,
  getTechniqueComprehensionCultivationMult,
} from './techniqueComprehension';
import { performTechniqueFusion } from './techniqueFusion';
import {
  applyCombatPillEffects,
  validateCombatItemUsage,
} from './items/itemUsage';
import { CURRENT_SCHEMA_VERSION } from './storage';
import {
  advanceSecretRealmFloor,
  attemptRuinPuzzle,
  canChallengeRuinGuardian,
  claimRuinInheritance,
  closeExpiredSecretRealmRun,
  createInitialRuinProgress,
  createInitialSecretRealmsState,
  ensureExplorationState,
  ensureRuinProgress,
  ensureWorldExplorationState,
  ensureWorldSecretRealms,
  enterSecretRealm,
  exploreRuinSite,
  exploreSecretRealmFloor,
  getLocationSecretNodes,
  getSecretRealmEntry,
  handleRuinGuardianWin,
  handleSecretRealmCombatResult,
  inspectLocationSecrets,
  resolveInheritanceChoice,
  resolveLocationSecretNode,
  resolveSecretRealmEncounter,
  restInsideSecretRealm,
  retreatSecretRealm,
  tickStage12ExplorationWorldDay,
  tickWorldSecretRealms,
  type LocationInspectMode,
} from './realmsRuins';
import {
  applyNonLethalTribulationFailure,
  ensurePlayerMindDefaults,
  getBreakthroughPrerequisites,
  getTribulationMitigation,
  maybeTriggerHeartDemon,
  resolveHeartDemon,
  tickPlayerConditions,
} from './tribulationMind';
import {
  LOCATION_EVENT_COOLDOWN_DAYS,
  TRAVEL_EVENT_COOLDOWN_DAYS,
  canTravelToLocation,
  ensureWorld5DPlayerFields,
  filterEligibleWorldEvents,
  getBossAvailability,
  isQuestUnlockEligible,
  resolveWorldEvent5D,
  validateJourneyLegs,
} from './worldExpansion';
import {
  DEFAULT_WORLD_SIM_SEED,
  ensureSimRngOnWorld,
  recordWorldEvent,
  stepAutonomousNpcsDay,
  tickWorldEventsDay,
} from './worldSimulation';
import { tickDeepLivingWorldDay } from './deepLivingWorld';
import {
  adjustNpcRelationshipDimensions,
  applyDialogueChoice,
  applyOriginAndFateOnCreation,
  attemptRomanceConfession,
  betrayNpcAction,
  breakRomanceBond,
  buildEndingSummary,
  evaluateEndings,
  tickNarrativeWorldDay,
} from './narrativeEngine';

export interface SimContext {
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  quests: QuestState[];
  logs: LogEntry[];
  gameOverReason: string | null;
  endingType: 'death' | 'lifespan' | 'ascension' | null;
  endingId?: EndingId | null;
  endingSummary?: GameSaveData['endingSummary'];
}

export interface CreateCharacterInput {
  name: string;
  gender: Gender;
  age: number;
  originId: string;
  spiritRootId: string;
  talentId: string;
  physiqueId: string;
  personalityId: string;
  bonusStats?: Partial<CoreStats>;
  narrativeOriginId?: NarrativeOriginId;
  fateId?: FateBoonId;
  originRollSeed?: number;
  talentGenerationSeed?: number;
  spiritRoots?: SpiritRootDetail;
  rootAptitude?: RootAptitudeProfile;
  talentRarityTier?: Rarity;
}

let uidCounter = 1;
export function genId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function getGameCalendarParts(day: number): {
  year: number;
  month: number;
  dayOfMonth: number;
} {
  const safeDay = Number.isFinite(day) ? Math.floor(day) : 1;
  const zero = Math.max(0, safeDay - 1);
  const year = Math.floor(zero / 360) + 1;
  const rem = zero % 360;
  const month = Math.floor(rem / 30) + 1;
  const dayOfMonth = (rem % 30) + 1;
  return { year, month, dayOfMonth };
}

export function formatDate(day: number): string {
  const { year, month, dayOfMonth } = getGameCalendarParts(day);
  return `Năm ${year} · Tháng ${month} · Ngày ${dayOfMonth}`;
}

export function formatFullNumericDate(day: number): string {
  const { year, month, dayOfMonth } = getGameCalendarParts(day);
  const dd = String(dayOfMonth).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const yyyy = String(year).padStart(4, '0');
  return `${dd}/${mm}/${yyyy}`;
}

export function addLog(logs: LogEntry[], day: number, category: LogEntry['category'], text: string): LogEntry[] {
  const entry: LogEntry = { id: genId('log'), day, category, text };
  return [entry, ...logs].slice(0, 160);
}

export function getRelationLabel(rel: number): NpcRelationLabel {
  if (rel <= -60) return 'Tử địch';
  if (rel <= -20) return 'Cừu hận';
  if (rel < 5) return 'Xa lạ';
  if (rel < 35) return 'Bình thường';
  if (rel < 65) return 'Hữu hảo';
  if (rel < 90) return 'Tri kỷ';
  return 'Sinh tử';
}

export const SECLUSION_LOCK_MSG =
  'Đạo hữu đang bế quan trường kỳ, hãy xuất quan trước khi thực hiện hành động này.';

export function isPlayerInSeclusion(player: PlayerState): boolean {
  return Boolean(player.seclusion?.active);
}

export function getExpRequired(realmIndex: number, stage: number): number {
  return getUnifiedExpRequired(realmIndex, stage);
}

export function getEffectiveStats(player: PlayerState, world?: WorldState): CoreStats {
  const base: CoreStats = { ...player.stats };
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  if (tech) {
    base.atk += tech.atkBonus;
    base.def += tech.defBonus;
    base.maxMp += tech.mpBonus;
  }
  // Secondary techniques, secret art & passive technique bonuses (single source of truth)
  const techBonus = computeTechniqueBonuses(player);
  base.maxHp += techBonus.stats.maxHp ?? 0;
  base.maxMp += techBonus.stats.maxMp ?? 0;
  base.atk += techBonus.stats.atk ?? 0;
  base.def += techBonus.stats.def ?? 0;
  base.spd += techBonus.stats.spd ?? 0;
  base.spiritSense += techBonus.stats.spiritSense ?? 0;
  base.comprehension += techBonus.stats.comprehension ?? 0;
  base.rootBone += techBonus.stats.rootBone ?? 0;
  base.luck += techBonus.stats.luck ?? 0;

  // ALL 12 base equipment slots (includes enhance/refine/socket/appraised; skips durability <= 0)
  const eqBonus = computeEquipmentBonuses(player);
  base.maxHp += eqBonus.stats.maxHp ?? 0;
  base.maxMp += eqBonus.stats.maxMp ?? 0;
  base.atk += eqBonus.stats.atk ?? 0;
  base.def += eqBonus.stats.def ?? 0;
  base.spd += eqBonus.stats.spd ?? 0;
  base.spiritSense += eqBonus.stats.spiritSense ?? 0;
  base.comprehension += eqBonus.stats.comprehension ?? 0;
  base.rootBone += eqBonus.stats.rootBone ?? 0;
  base.luck += eqBonus.stats.luck ?? 0;

  // Forged equipment bonuses (mutually exclusive per slot with player.equipped)
  const forgedAgg = getForgedEquipAggregate(player);
  base.maxHp += forgedAgg.statBonus.maxHp ?? 0;
  base.maxMp += forgedAgg.statBonus.maxMp ?? 0;
  base.atk += forgedAgg.statBonus.atk ?? 0;
  base.def += forgedAgg.statBonus.def ?? 0;
  base.spd += forgedAgg.statBonus.spd ?? 0;
  base.spiritSense += forgedAgg.statBonus.spiritSense ?? 0;
  base.comprehension += forgedAgg.statBonus.comprehension ?? 0;
  base.rootBone += forgedAgg.statBonus.rootBone ?? 0;
  base.luck += forgedAgg.statBonus.luck ?? 0;

  // Active timed pill buffs (non-stacking per stackGroup)
  const pillBonus = computeActivePillBuffBonuses(player);
  base.maxHp += pillBonus.stats.maxHp ?? 0;
  base.maxMp += pillBonus.stats.maxMp ?? 0;
  base.atk += pillBonus.stats.atk ?? 0;
  base.def += pillBonus.stats.def ?? 0;
  base.spd += pillBonus.stats.spd ?? 0;
  base.spiritSense += pillBonus.stats.spiritSense ?? 0;
  base.comprehension += pillBonus.stats.comprehension ?? 0;
  base.rootBone += pillBonus.stats.rootBone ?? 0;
  base.luck += pillBonus.stats.luck ?? 0;

  // Stage 11: Active Equipment Set milestone core stats (3/6/9/12)
  const setBonus = computeActiveEquipmentSetBonuses(player);
  base.maxHp += setBonus.stats.maxHp ?? 0;
  base.maxMp += setBonus.stats.maxMp ?? 0;
  base.atk += setBonus.stats.atk ?? 0;
  base.def += setBonus.stats.def ?? 0;
  base.spd += setBonus.stats.spd ?? 0;
  base.spiritSense += setBonus.stats.spiritSense ?? 0;
  base.comprehension += setBonus.stats.comprehension ?? 0;
  base.rootBone += setBonus.stats.rootBone ?? 0;
  base.luck += setBonus.stats.luck ?? 0;

  if (player.cave?.status !== 'none') {
    base.comprehension += player.cave?.buildings.tang_kinh_cac?.level ?? 0;
  }

  // Active beast bonus (scaled by level, loyalty, injury & evolution)
  for (const ob of player.beasts) {
    if (!ob.active) continue;
    const effBeast = getBeastEffectiveStats(ob);
    base.atk += effBeast.atkBonus;
    base.def += effBeast.defBonus;
    base.maxHp += effBeast.hpBonus;
  }

  // Formation combat modifiers (respect dong_phu scope when world is known)
  const formAgg = getFormationAggregate(player, world);
  if (formAgg.combatAtkPct > 0) {
    base.atk = Math.round(base.atk * (1 + formAgg.combatAtkPct / 100));
  }
  if (formAgg.combatDefPct > 0) {
    base.def = Math.round(base.def * (1 + formAgg.combatDefPct / 100));
  }

  // Dao Fortune bonuses (from Nguyên Anh / Hợp Thể / Độ Kiếp milestones)
  const daoAgg = getDaoFortuneAggregate(player);
  if (daoAgg.hpPct > 0) base.maxHp = Math.round(base.maxHp * (1 + daoAgg.hpPct / 100));
  if (daoAgg.atkPct > 0) base.atk = Math.round(base.atk * (1 + daoAgg.atkPct / 100));
  if (daoAgg.defPct > 0) base.def = Math.round(base.def * (1 + daoAgg.defPct / 100));
  if (daoAgg.luckBonus > 0) base.luck += daoAgg.luckBonus;

  // Stage 11.3 Trait % Bonuses (Spirit Root, Physique, Talent - dynamic scaling without double-applying hpMult/defMult)
  const traitPctList = [
    SPIRIT_ROOT_MAP[player.spiritRootId]?.pctBonus,
    PHYSIQUE_MAP[player.physiqueId]?.pctBonus,
    TALENT_MAP[player.talentId]?.pctBonus,
  ];
  let traitHpPct = 0;
  let traitMpPct = 0;
  let traitAtkPct = 0;
  let traitDefPct = 0;
  let traitSpdPct = 0;
  for (const tp of traitPctList) {
    if (!tp) continue;
    traitHpPct += tp.maxHpPct ?? 0;
    traitMpPct += tp.maxMpPct ?? 0;
    traitAtkPct += tp.atkPct ?? 0;
    traitDefPct += tp.defPct ?? 0;
    traitSpdPct += tp.spdPct ?? 0;
  }
  if (traitHpPct > 0) base.maxHp = Math.round(base.maxHp * (1 + traitHpPct / 100));
  if (traitMpPct > 0) base.maxMp = Math.round(base.maxMp * (1 + traitMpPct / 100));
  if (traitAtkPct > 0) base.atk = Math.round(base.atk * (1 + traitAtkPct / 100));
  if (traitDefPct > 0) base.def = Math.round(base.def * (1 + traitDefPct / 100));
  if (traitSpdPct > 0) base.spd = Math.round(base.spd * (1 + traitSpdPct / 100));

  // Injury penalty
  if (player.injuryLevel > 0) {
    const mult = Math.max(0.55, 1 - player.injuryLevel * 0.14);
    base.atk = Math.max(5, Math.round(base.atk * mult));
    base.def = Math.max(3, Math.round(base.def * mult));
    base.spd = Math.max(5, Math.round(base.spd * mult));
  }
  // Weakened after tribulation / heart demon failure
  if ((player.weakenedDays ?? 0) > 0) {
    base.atk = Math.max(5, Math.round(base.atk * 0.82));
    base.def = Math.max(3, Math.round(base.def * 0.82));
    base.spd = Math.max(5, Math.round(base.spd * 0.82));
  }
  base.hp = Math.min(base.hp, base.maxHp);
  base.mp = Math.min(base.mp, base.maxMp);
  return base;
}

export function clampPlayerVitals(player: PlayerState): PlayerState {
  const eff = getEffectiveStats(player);
  return {
    ...player,
    stats: {
      ...player.stats,
      hp: Math.max(0, Math.min(eff.maxHp, player.stats.hp)),
      mp: Math.max(0, Math.min(eff.maxMp, player.stats.mp)),
    },
  };
}

export function toggleActiveBeast(player: PlayerState, uid: string): PlayerState {
  const nextBeasts = player.beasts.map((b) => ({
    ...b,
    active: b.uid === uid ? !b.active : false,
  }));
  return clampPlayerVitals({ ...player, beasts: nextBeasts });
}

export function switchActiveTechnique(player: PlayerState, techId: string): PlayerState {
  const res = equipPrimaryTechnique(player, techId);
  if (!res.ok) return player;
  return clampPlayerVitals(res.player);
}

export interface CultivationRateBreakdown {
  dailyRate: number;
  baseDailyRate: number;
  realmResonance: number;
  personalMultiplier: number;
  techniqueMultiplier: number;
  techniqueAffinity: TechniqueAffinityBreakdown;
  comprehensionMultiplier: number;
  comprehensionBonusPct: number;
  locationSpiritMultiplier: number;
  locationAffinityMultiplier: number;
  locationAffinity: LocationAffinityBreakdown;
  envStackMultiplier: number;
  otherBonusMultiplier: number;
}

export function getCultivationRateBreakdown(
  player: PlayerState,
  world: WorldState
): CultivationRateBreakdown {
  const loc = LOCATION_MAP[world.locationId] ?? LOCATIONS[0];
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const talent = TALENT_MAP[player.talentId];
  const tech = TECHNIQUE_MAP[player.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const effStats = getEffectiveStats(player, world);
  const compFactor = 1 + Math.min(0.45, effStats.comprehension * 0.012);
  const boneFactor = 1 + Math.min(0.3, effStats.rootBone * 0.008);
  const formAgg = getFormationAggregate(player, world);
  const formationMult = 1 + formAgg.qiBonus;
  const gearTechCultMult = 1 + getCultivationBonusPctFromGearAndTech(player) / 100;
  const caveStats = computeCaveEffectiveStats(player);
  const inCaveOrSeclusion =
    player.cave?.status !== 'none' && (world.locationId === player.cave?.locationId || player.seclusion?.active);
  const caveMult = inCaveOrSeclusion ? 1 + caveStats.qiBonus * 0.4 : 1;
  const playerSect = player.sectId ? SECT_MAP[player.sectId] : undefined;
  const sectHqId = playerSect ? playerSect.headquartersLocationId || playerSect.locationId : '';
  const atSectHq = Boolean(playerSect && world.locationId === sectHqId);
  const atSectControlled = Boolean(
    playerSect && !atSectHq && (playerSect.controlledLocationIds ?? []).includes(world.locationId)
  );
  const sectBonusPct =
    playerSect?.benefitsDetail?.cultivationBonusPct ?? (player.sectId === 'thanh_van' ? 20 : 12);
  const sectMult = atSectHq
    ? 1 + sectBonusPct / 100
    : atSectControlled
      ? 1 + (sectBonusPct * 0.5) / 100
      : 1;
  const injuryMult = player.injuryLevel > 0 ? Math.max(0.5, 1 - player.injuryLevel * 0.18) : 1;
  const toxinMult = (player.pillToxin ?? 0) >= PILL_BACKLASH_CONFIG.toxinThresholds.cultivationPenalty ? 0.85 : 1;
  const pillBacklashMult =
    (player.overRealmPillSlowdownDays ?? 0) > 0 && (player.overRealmPillSlowdownPct ?? 0) > 0
      ? Math.max(PILL_BACKLASH_CONFIG.minCultivationMult, 1 - (player.overRealmPillSlowdownPct ?? 0) / 100)
      : 1;
  const physique = PHYSIQUE_MAP[player.physiqueId];
  const talentMult = 1 + Math.min(0.45, (talent?.cultivationBonus ?? 0) + (physique?.cultivationBonus ?? 0));
  const qiWaveMult = Math.max(0.8, Math.min(1.25, world.qiVolatility ?? 1));
  const regionalMult = getRegionalCultivationMultiplier(loc.qiDensity).mult;
  const rootMult = player.spiritRoots?.cultivationMult ?? root?.cultivationMult ?? 1;
  const fDef = player.foundationPath ? FOUNDATION_PATH_MAP[player.foundationPath] : undefined;
  const foundationBonusMult = fDef
    ? 1 + (fDef.cultivationBonusPct + fDef.qiAbsorptionBonusPct) / 100
    : 1;
  const daoAgg = getDaoFortuneAggregate(player);
  const daoMult = 1 + daoAgg.cultivationPct / 100;
  const aptScore = player.rootAptitude?.score ?? 55;
  const aptMult = 0.88 + (aptScore / 100) * 0.28;

  const techCult = getTechniqueCultivationMultiplier(player, tech);
  const techComp = getTechniqueComprehensionCultivationMult(player, tech);
  const locAff = getLocationAffinityBreakdown(loc, tech, player);

  const rawPersonalMult =
    rootMult *
    compFactor *
    boneFactor *
    aptMult *
    foundationBonusMult *
    talentMult;
  const cappedPersonalMult = Math.min(
    CULTIVATION_BALANCE.maxNormalMult,
    Math.max(CULTIVATION_BALANCE.minNormalMult, rawPersonalMult)
  );
  const envStackMultiplier = Math.min(
    CULTIVATION_BALANCE.maxEnvMult,
    regionalMult * formationMult * caveMult * sectMult
  );
  const realmResonance = Math.pow(CULTIVATION_BALANCE.realmResonanceBase, Math.max(0, player.realmIndex));
  const seclusionEff = getSeclusionEfficiencyInfo(player.continuousSeclusionDays ?? 0).mult;
  const otherBonusMultiplier =
    cappedPersonalMult *
    gearTechCultMult *
    daoMult *
    qiWaveMult *
    injuryMult *
    toxinMult *
    pillBacklashMult *
    seclusionEff *
    realmResonance;

  const dailyRate = Math.max(
    1,
    Math.round(
      CULTIVATION_BALANCE.baseDailyCultivationRate *
        techCult.finalMultiplier *
        techComp.mult *
        envStackMultiplier *
        locAff.multiplier *
        otherBonusMultiplier
    )
  );

  return {
    dailyRate,
    baseDailyRate: CULTIVATION_BALANCE.baseDailyCultivationRate,
    realmResonance: Number(realmResonance.toFixed(3)),
    personalMultiplier: Number(cappedPersonalMult.toFixed(3)),
    techniqueMultiplier: techCult.finalMultiplier,
    techniqueAffinity: techCult,
    comprehensionMultiplier: techComp.mult,
    comprehensionBonusPct: techComp.bonusPct,
    locationSpiritMultiplier: regionalMult,
    locationAffinityMultiplier: locAff.multiplier,
    locationAffinity: locAff,
    envStackMultiplier: Number(envStackMultiplier.toFixed(3)),
    otherBonusMultiplier: Number(otherBonusMultiplier.toFixed(3)),
  };
}

export function getCultivationRatePerDay(player: PlayerState, world: WorldState): number {
  return getCultivationRateBreakdown(player, world).dailyRate;
}

export function fuseTechniqueAction(
  ctx: SimContext,
  recipeId: string,
  autoEquip = false
): { ctx: SimContext; ok: boolean; message: string; resultTechniqueId?: string } {
  const res = performTechniqueFusion(ctx.player, recipeId, {
    day: ctx.world.day,
    logs: ctx.logs,
    autoEquip,
  });
  if (!res.ok) {
    return { ctx, ok: false, message: res.message };
  }
  return {
    ctx: {
      ...ctx,
      player: clampPlayerVitals(res.player),
      logs: res.logs,
    },
    ok: true,
    message: res.message,
    resultTechniqueId: res.resultTechniqueId,
  };
}

export function computePlayerCombatPower(player: PlayerState, world?: WorldState): number {
  const eff = getEffectiveStats(player, world);
  const ext = getExtendedStats(player);
  return computeRawCombatPower(eff, player.realmIndex, player.stage, ext).total;
}

export function getBreakthroughChance(player: PlayerState, world?: WorldState): number {
  const effStats = getEffectiveStats(player, world);
  const expReq = getExpRequired(player.realmIndex, player.stage);
  return getBreakthroughBreakdown(player, expReq, effStats, world).clampedChance;
}

export function createInitialGame(input: CreateCharacterInput): SimContext {
  const origin = ORIGIN_MAP[input.originId] ?? ORIGIN_MAP.han_mon;
  const spiritRoot = SPIRIT_ROOT_MAP[input.spiritRootId];
  const talent = TALENT_MAP[input.talentId] ?? TALENT_MAP.thien_menh;
  const physique = PHYSIQUE_MAP[input.physiqueId] ?? PHYSIQUE_MAP.pham_the;
  const personality = PERSONALITY_MAP[input.personalityId] ?? PERSONALITY_MAP.chinh_truc;

  const stats: CoreStats = {
    maxHp: 140,
    hp: 140,
    maxMp: 80,
    mp: 80,
    spiritSense: 15,
    atk: 18,
    def: 12,
    spd: 14,
    comprehension: 10,
    rootBone: 10,
    luck: 10,
  };

  for (const bonus of [origin.statBonus, spiritRoot?.statBonus, talent.statBonus, physique.statBonus, input.bonusStats]) {
    if (!bonus) continue;
    stats.maxHp += bonus.maxHp ?? 0;
    stats.hp += bonus.hp ?? bonus.maxHp ?? 0;
    stats.maxMp += bonus.maxMp ?? 0;
    stats.mp += bonus.mp ?? bonus.maxMp ?? 0;
    stats.spiritSense += bonus.spiritSense ?? 0;
    stats.atk += bonus.atk ?? 0;
    stats.def += bonus.def ?? 0;
    stats.spd += bonus.spd ?? 0;
    stats.comprehension += bonus.comprehension ?? 0;
    stats.rootBone += bonus.rootBone ?? 0;
    stats.luck += bonus.luck ?? 0;
  }

  stats.maxHp = Math.round(stats.maxHp * physique.hpMult);
  stats.hp = stats.maxHp;
  stats.def = Math.round(stats.def * physique.defMult);

  const initLifespanBonus = Math.max(0, (talent.lifespanBonus ?? 0) + (physique.lifespanBonus ?? 0));
  let player: PlayerState = {
    name: input.name.trim() || 'Vô Danh Đạo Nhân',
    gender: input.gender,
    age: Math.min(Math.max(input.age, 12), 45),
    lifespan: CULTIVATION_BALANCE.startingBaseLifespan + initLifespanBonus,
    baseLifespan: CULTIVATION_BALANCE.startingBaseLifespan,
    lifespanBonus: initLifespanBonus,
    lifespanLost: 0,
    continuousSeclusionDays: 0,
    originId: origin.id,
    spiritRootId: input.spiritRootId,
    talentId: talent.id,
    physiqueId: physique.id,
    personalityId: personality.id,
    realmIndex: 0,
    stage: 1,
    exp: 0,
    bottleneck: false,
    breakthroughBonus: 0,
    injuryLevel: 0,
    spiritStones: origin.spiritStones,
    reputation: 0,
    karma: personality.karmaShift,
    stats,
    activeTechniqueId: 'dan_khi_quyet',
    knownTechniqueIds: ['dan_khi_quyet'],
    equipped: {},
    inventory: origin.startingItems.map((it) => ({ ...it })),
    beasts: [],
    activeFormation: null,
    professionExp: { luyen_dan: 0, luyen_khi: 0, tran_phap: 0, phu_luc: 0 },
    sectId: null,
    sectRank: 0,
    sectContrib: 0,
    factionName: null,
    factionLevel: 0,
    factionReputation: 0,
    disciples: [],
    wins: 0,
    kills: 0,
    breakthroughSuccesses: 0,
    breakthroughFails: 0,
    alchemyCount: 0,
    visitedLocations: ['loc_dl_binh_an_thon'],
    karmaHistory: personality.karmaShift !== 0 ? [{ day: 1, delta: personality.karmaShift, reason: `Tính cách khởi đầu: ${personality.name}` }] : [],
    factionRelations: {},
    discipleLogs: [],
    foundationStability: 85,
    mindset: 75,
    pillToxin: 0,
    weakenedDays: 0,
    lastHeartDemonDay: -30,
    activeHeartDemon: null,
    cave: createDefaultCaveAbode(),
    seclusion: createDefaultSeclusion(),
    ownedFurnaceId: null,
    pillQualityMap: {},
    forgedEquipments: [],
    equippedForged: {},
    deployedFormations: [],
    secretRealmRun: null,
    ruinProgress: createInitialRuinProgress(),
    exploredLocationIds: [],
    defeatedBossIds: [],
    bossLastKillDay: {},
    completedEventIds: [],
    eventCooldowns: {},
    locationEventLastDay: {},
    locationExploreLastDay: {},
    nodeHarvestCounts: {},
    autoEquipStrongest: true,
    techniqueComprehension: {
      dan_khi_quyet: {
        xp: 0,
        level: 'nhap_mon',
        dailyGainAmount: 0,
        totalDaysTrained: 0,
        totalCombatUses: 0,
      },
    },
    completedFusionIds: [],
  };

  // Equip starting sword if origin gave one
  if (player.inventory.some((i) => i.itemId === 'thanh_phong_kiem')) {
    player.equipped.weapon = 'thanh_phong_kiem';
  }
  for (const it of origin.startingItems) {
    player = appendItemProvenance(player, it.itemId, it.qty, {
      sourceType: 'initial',
      sourceLabel: `Xuất thân: ${origin.name}`,
      locationName: 'Thanh Khê Thôn',
      day: 1,
    });
  }

  const npcs: NpcState[] = INITIAL_NPCS.map((n) =>
    ensureNpcCultivationDefaults({
      ...n,
      memories: n.memories.map((m) => ({ ...m })),
      forSale: n.forSale.map((f) => ({ ...f })),
    })
  );

  const world: WorldState = {
    day: 1,
    locationId: 'loc_dl_binh_an_thon',
    secretRealmOpenDays: 0,
    secretRealmCooldown: 45,
    sectWarActive: false,
    auctionDaysLeft: 30,
    worldTension: 15,
    discoveredRuinBonus: false,
    factions: createInitialFactions(),
    wars: [],
    auction: null,
    locationResources: createInitialLocationResources(),
    qiVolatility: 1,
    worldEventsHistory: [
      { day: 1, title: 'Khởi đầu hành trình', summary: 'Đông Vực đang tạm yên ả, nhưng giữa chính đạo và U Minh Giáo vẫn âm ỉ bất hòa.' },
    ],
    lastWarDay: 0,
    auctionRound: 0,
    secretRealms: createInitialSecretRealmsState(npcs),
    worldImmortalRumors: [],
    simRngState: DEFAULT_WORLD_SIM_SEED,
    worldEvents: [],
    processedEventIds: [],
    locationOccupiedUntilDay: {},
    claimedWorldOpportunityIds: [],
    destroyedFactionIds: [],
    lastPlayerSectStipendDay: 1,
    worldTime: {
      running: false,
      speedMultiplier: 1,
      lastProcessedAt: 0,
      fractionalDayProgress: 0,
      pausedReason: null,
      clockAnomalyWarning: null,
    },
  };

  const quests: QuestState[] = QUESTS.filter((q) => !q.id.startsWith('q7_')).map((q) => ({
    questId: q.id,
    progress: 0,
    status: 'locked' as const,
  }));

  const s7Init = applyOriginAndFateOnCreation(
    player,
    quests,
    npcs,
    world.day,
    input.narrativeOriginId,
    input.fateId,
    input.originRollSeed
  );
  player = ensureCultivationOverhaulDefaults({
    ...s7Init.player,
    talentGenerationSeed: input.talentGenerationSeed ?? s7Init.player.talentGenerationSeed,
    spiritRoots: input.spiritRoots ?? s7Init.player.spiritRoots,
    rootAptitude: input.rootAptitude ?? s7Init.player.rootAptitude,
    talentRarityTier: input.talentRarityTier ?? s7Init.player.talentRarityTier,
  });
  const finalNpcs = s7Init.npcs;
  const finalQuests = s7Init.quests;

  const logs = addLog(
    [],
    1,
    'the_gioi',
    `${player.name} (${origin.name}) bước chân vào con đường tu tiên tại Thanh Khê Thôn (Đông Lâm). Mục tiêu: nghịch thiên cải mệnh, cầu trường sinh!`
  );

  const worldWithBosses = ensureWorldExplorationState(ensureRoamingBossDefaults(world));
  const initializedPlayer = ensureExplorationState(player);
  const synced = syncAllQuests(initializedPlayer, worldWithBosses, finalNpcs, finalQuests);

  return {
    player: synced.player,
    world: worldWithBosses,
    npcs: finalNpcs,
    quests: synced.quests,
    logs,
    gameOverReason: null,
    endingType: null,
    endingId: null,
  };
}

export function addItemToInventory(
  player: PlayerState,
  itemId: string,
  qty: number,
  source?: ItemAcquisitionSource
): PlayerState {
  if (qty <= 0) return player;
  const inv = player.inventory.map((it) => ({ ...it }));
  const existing = inv.find((it) => it.itemId === itemId);
  if (existing) {
    existing.qty += qty;
  } else {
    inv.push({ itemId, qty });
  }
  const nextPlayer = { ...player, inventory: inv };
  return source ? appendItemProvenance(nextPlayer, itemId, qty, source) : nextPlayer;
}

export function removeItemFromInventory(player: PlayerState, itemId: string, qty: number): PlayerState {
  const remaining = Math.max(0, (player.inventory.find((it) => it.itemId === itemId)?.qty ?? 0) - qty);
  const inv = player.inventory
    .map((it) => (it.itemId === itemId ? { ...it, qty: it.qty - qty } : { ...it }))
    .filter((it) => it.qty > 0);
  const nextPlayer = consumeItemProvenance({ ...player, inventory: inv }, itemId, qty, remaining);
  return prunePillQualityToInventory(nextPlayer);
}

export function countItem(player: PlayerState, itemId: string): number {
  return player.inventory.find((i) => i.itemId === itemId)?.qty ?? 0;
}

export function updateQuestProgress(ctx: SimContext): SimContext {
  return recalculateAllQuestProgress(ctx);
}

export interface WorldEventSource {
  /** Optional deterministic roll in [0, 1) replacing Math.random() for travel/advanceTime encounter checks. */
  encounterRoll?: () => number;
  /** Optional deterministic encounter resolver invoked when an encounter roll succeeds. */
  resolveEncounter?: (ctx: SimContext) => ActiveEventModal | null;
  /** Optional flag to suppress encounters entirely (e.g., deterministic journey execution tests). */
  suppressEvents?: boolean;
}

export function advanceTime(
  input: SimContext,
  days: number,
  options?: { suppressEvents?: boolean; eventSource?: WorldEventSource }
): { ctx: SimContext; triggeredEvent: ActiveEventModal | null } {
  if (input.gameOverReason) {
    return { ctx: input, triggeredEvent: null };
  }

  const safeDays = Math.max(1, Math.round(days));
  const startedInSeclusion = Boolean(input.player.seclusion?.active);
  let current = input;

  // Chronological day-by-day simulation guarantees exact chunk equivalence (N x 1d === 1 x Nd),
  // exact-day lifespan halt, seclusion halt, and zero arbitrary 360-day simulation caps.
  for (let d = 0; d < safeDays; d += 1) {
    current = advanceTimeSingleDay(current);
    if (current.gameOverReason) {
      break;
    }
    if (startedInSeclusion && !current.player.seclusion?.active) {
      break;
    }
  }

  current = updateQuestProgress(current);

  // Chance for random interactive event (suppressed during offline/background sync & seclusion)
  const eventSource = options?.eventSource;
  const suppressEvents = Boolean(options?.suppressEvents || eventSource?.suppressEvents);
  let triggeredEvent: ActiveEventModal | null = null;
  if (
    !suppressEvents &&
    !startedInSeclusion &&
    !current.player.seclusion?.active &&
    !current.gameOverReason &&
    (eventSource?.encounterRoll ? eventSource.encounterRoll() : Math.random()) <
      Math.min(0.45, 0.14 + safeDays * 0.015)
  ) {
    triggeredEvent = eventSource?.resolveEncounter
      ? eventSource.resolveEncounter(current)
      : rollRandomEvent(current);
  }

  return { ctx: current, triggeredEvent };
}

function advanceTimeSingleDay(input: SimContext): SimContext {
  let player = ensureRuinProgress(
    ensurePlayerMindDefaults(
      ensureCaveAndSeclusion({ ...input.player, stats: { ...input.player.stats } })
    )
  );
  let world = ensureSimRngOnWorld(ensureWorldSecretRealms({ ...input.world }, input.npcs));
  let logs = input.logs;

  const oldYear = Math.floor((world.day - 1) / 360);
  world.day += 1;
  const newYear = Math.floor((world.day - 1) / 360);
  const yearsPassed = newYear - oldYear;

  if (yearsPassed > 0) {
    player.age += yearsPassed;
    logs = addLog(
      logs,
      world.day,
      'the_gioi',
      `Năm tháng thoi đưa, ngươi nay đã ${player.age} tuổi (thọ nguyên ${player.lifespan}).`
    );
  }

  // Living disciple progression & tasks
  const discRes = tickDisciples(player, world, logs, 1);
  player = discRes.player;
  logs = discRes.logs;

  // Formations duration tick (deployedFormations primary; legacy activeFormation fallback only if empty)
  if ((player.deployedFormations ?? []).length > 0) {
    const frmRes = tickDeployedFormations(player, world, logs, 1);
    player = frmRes.player;
    logs = frmRes.logs;
  } else if (player.activeFormation) {
    const daysLeft = player.activeFormation.daysLeft - 1;
    if (daysLeft <= 0) {
      logs = addLog(
        logs,
        world.day,
        'che_tao',
        `Trận pháp "${player.activeFormation.name}" đã hao hết linh lực và tan biến.`
      );
      player.activeFormation = null;
    } else {
      player.activeFormation = { ...player.activeFormation, daysLeft };
    }
  }

  // Cave buildings, Herb garden, Spirit Beast Pavilion & monthly rent/maintenance
  const caveRes = tickCaveAndGarden(player, world, logs, 1);
  player = caveRes.player;
  logs = caveRes.logs;

  // Player conditions & Long-term Seclusion tick
  const condRes = tickPlayerConditions(player, world, logs, 1);
  player = tickCompanionDailyRecovery(tickActivePillBuffs(condRes.player, 1), 1);
  logs = condRes.logs;

  if (player.seclusion?.active) {
    const req = getExpRequired(player.realmIndex, player.stage);
    const dailyRate = getCultivationRatePerDay(player, world);
    const seclStep = tickSeclusion(player, world, logs, 1, dailyRate, req);
    player = seclStep.player;
    logs = seclStep.logs;
    const compSec = advanceCultivationComprehension(player, 1, world.day, {
      seclusionBonusMult: player.seclusion?.mode === 'linh_ngo' ? 1.35 : 1.0,
    });
    player = compSec.player;
    for (const lu of compSec.levelUps) {
      logs = addLog(
        logs,
        world.day,
        'tu_luyen',
        `Bế quan lĩnh ngộ: "${lu.techName}" đột phá lên cảnh giới ${COMPREHENSION_LEVEL_META[lu.to].label}!`
      );
    }
    if (seclStep.triggerHeartDemonSource) {
      const hdRes = maybeTriggerHeartDemon(player, world, logs, seclStep.triggerHeartDemonSource);
      player = hdRes.player;
      logs = hdRes.logs;
    }
  }

  // Secret realms open/close cycles & close expired active run
  const srRes = tickWorldSecretRealms(world, input.npcs, logs, 1);
  world = srRes.world;
  logs = srRes.logs;
  const srClose = closeExpiredSecretRealmRun(player, world, logs);
  player = srClose.player;
  logs = srClose.logs;

  // Autonomous NPC simulation tick (deterministic seeded PRNG)
  const npcRes = stepAutonomousNpcsDay(input.npcs, world, logs, yearsPassed);
  world = npcRes.world;
  logs = npcRes.logs;

  // Independent world events lifecycle (anomalies, discoveries, beast occupations, secret realm spoils)
  const evtRes = tickWorldEventsDay(world, npcRes.npcs, logs);
  world = evtRes.world;
  logs = evtRes.logs;

  // Stage 12 exploration world tick (event-triggered realms, NPC exploration competition/injury, location rumors)
  const s12Res = tickStage12ExplorationWorldDay(player, world, npcRes.npcs, logs);
  if (s12Res.player !== player) {
    player = { ...s12Res.player, stats: { ...s12Res.player.stats } };
  }
  world = s12Res.world;
  logs = s12Res.logs;

  // Living world tick (resources, qi volatility, factions, auction house, sect wars)
  const lwRes = tickLivingWorld(world, player, s12Res.npcs, logs, 1);
  player = { ...lwRes.player, stats: { ...lwRes.player.stats } };
  world = syncPlayerFactionIntoWorld(player, lwRes.world);
  logs = lwRes.logs;

  // Stage 11.5 Deep Living World tick (tiered NPCs, clans, genealogy, inheritance, succession, war impact)
  const deepRes = tickDeepLivingWorldDay(player, world, lwRes.npcs, logs, yearsPassed);
  world = deepRes.world;
  const nextNpcs = deepRes.npcs;
  logs = deepRes.logs;

  // Stage 7 autonomous narrative world events, quest deadlines & dead-NPC/destroyed-faction fallbacks
  const narRes = tickNarrativeWorldDay(player, world, nextNpcs, input.quests, logs);
  player = { ...narRes.player, stats: { ...narRes.player.stats } };
  world = narRes.world;
  let nextQuests = narRes.quests;
  logs = narRes.logs;

  // Stage 11 & Quest Core: Deterministic Roaming Boss relocation/respawn & unified daily/realm Quest sync
  world = advanceRoamingBosses(world);
  const dailyQSync = syncAllQuests(player, world, nextNpcs, nextQuests);
  player = dailyQSync.player;
  nextQuests = dailyQSync.quests;

  // Lifespan death check (halts exact day of death)
  let gameOverReason = input.gameOverReason;
  let endingType = input.endingType;
  if (player.age >= player.lifespan && !gameOverReason) {
    gameOverReason = `Ngươi đã đạt đến đại hạn ${player.lifespan} năm thọ nguyên, linh hồn quy về trời đất.`;
    endingType = 'lifespan';
    logs = addLog(logs, world.day, 'the_gioi', gameOverReason);
  }

  // Gentle passive recovery while alive
  if (!gameOverReason) {
    const eff = getEffectiveStats(player, world);
    const linhTuyenBonus =
      player.cave?.status !== 'none' &&
      (world.locationId === player.cave?.locationId || player.seclusion?.active)
        ? (player.cave?.buildings.linh_tuyen?.level ?? 0) * 0.04
        : 0;
    player.stats.hp = Math.min(eff.maxHp, player.stats.hp + Math.round(eff.maxHp * (0.04 + linhTuyenBonus)));
    player.stats.mp = Math.min(eff.maxMp, player.stats.mp + Math.round(eff.maxMp * (0.06 + linhTuyenBonus)));
  }

  // Deterministic timed activity completion check (never double-rewards)
  if (
    player.activeActivity &&
    player.activeActivity.status === 'in_progress' &&
    !player.activeActivity.rewardClaimed &&
    world.day >= player.activeActivity.endDay
  ) {
    const act = player.activeActivity;
    const loc = LOCATION_MAP[act.locationId] ?? LOCATIONS[0];
    const stonesReward = Math.max(6, Math.round((8 + loc.dangerLevel * 8) * Math.max(1, act.durationDays * 0.35)));
    const expReward = Math.max(8, Math.round(10 * loc.qiDensity * (1 + player.realmIndex * 0.35)));
    player.spiritStones += stonesReward;
    const expRes = grantPlayerExp(player, expReward);
    player = expRes.player;
    const enlRes = grantEnlightenment(player, act.kind === 'explore' ? 2 : 1, `activity_${act.kind}`);
    player = enlRes.player;
    player = {
      ...player,
      activeActivity: {
        ...act,
        status: 'completed',
        rewardClaimed: true,
      },
    };
    logs = addLog(
      logs,
      world.day,
      'the_gioi',
      `Hoàn thành "${act.label}" (${act.durationDays} ngày): nhận ${stonesReward} linh thạch, +${expRes.gained} tu vi${enlRes.gained > 0 ? `, +${enlRes.gained} Ngộ Đạo` : ''}.`
    );
  }

  return {
    player,
    world,
    npcs: nextNpcs,
    quests: nextQuests,
    logs,
    gameOverReason,
    endingType,
    endingId: input.endingId ?? null,
    endingSummary: input.endingSummary,
  };
}

export function performCultivation(
  input: SimContext,
  days: number
): { ctx: SimContext; gained: number; triggeredEvent: ActiveEventModal | null; blocked?: boolean; message?: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, gained: 0, triggeredEvent: null, blocked: true, message: SECLUSION_LOCK_MSG };
  }
  const rate = getCultivationRatePerDay(input.player, input.world);
  let player = { ...input.player, stats: { ...input.player.stats } };

  let rawGain = Math.round(rate * days * (0.92 + Math.random() * 0.18));
  if (player.bottleneck) {
    rawGain = Math.round(rawGain * 0.15);
  }
  const expRes = grantPlayerExp(player, rawGain);
  player = { ...expRes.player, stats: { ...expRes.player.stats } };
  const gained = expRes.gained;
  if (days >= 10) {
    const enlRes = grantEnlightenment(player, Math.min(4, Math.max(1, Math.floor(days / 15))), 'cultivate');
    player = enlRes.player;
  }

  const eff = getEffectiveStats(player, input.world);
  player.stats.hp = Math.min(eff.maxHp, player.stats.hp + Math.round(eff.maxHp * 0.25));
  player.stats.mp = Math.min(eff.maxMp, player.stats.mp + Math.round(eff.maxMp * 0.4));

  // Track continuous seclusion days for soft diminishing returns (resets on rest/break)
  const lastExit = player.lastCultivationExitDay ?? input.world.day;
  const gapDays = input.world.day - lastExit;
  const prevContinuous = gapDays > 30 ? 0 : (player.continuousSeclusionDays ?? 0);
  player.continuousSeclusionDays = prevContinuous + days;
  player.lastCultivationExitDay = input.world.day + days;
  const secInfo = getSeclusionEfficiencyInfo(prevContinuous);
  const dimNote = secInfo.label ? ` (${secInfo.label}: x${secInfo.mult.toFixed(2)})` : '';

  // Advance comprehension for active/secondary cultivation techniques (anti-exploit daily cap)
  const compAdv = advanceCultivationComprehension(player, days, input.world.day);
  player = compAdv.player;

  let logs = addLog(
    input.logs,
    input.world.day,
    'tu_luyen',
    `Bế quan tu luyện ${days} ngày, hấp thụ ${gained} điểm tu vi${player.bottleneck ? ' (đã chạm bình cảnh, cần đột phá!)' : ''}${dimNote}.`
  );
  for (const lu of compAdv.levelUps) {
    logs = addLog(
      logs,
      input.world.day,
      'tu_luyen',
      `Lĩnh ngộ tinh tiến: "${lu.techName}" đạt tầng ${COMPREHENSION_LEVEL_META[lu.to].label}!`
    );
  }

  const res = advanceTime({ ...input, player, logs }, days, { suppressEvents: days <= 10 });
  return { ctx: res.ctx, gained, triggeredEvent: res.triggeredEvent };
}

export function performHealRest(input: SimContext, days = 10): SimContext {
  if (isPlayerInSeclusion(input.player)) {
    return input;
  }
  const player = { ...input.player, stats: { ...input.player.stats }, continuousSeclusionDays: 0 };
  const eff = getEffectiveStats(player, input.world);
  player.stats.hp = eff.maxHp;
  player.stats.mp = eff.maxMp;
  const oldInj = player.injuryLevel;
  player.injuryLevel = Math.max(0, player.injuryLevel - 1);
  const msg =
    oldInj > 0
      ? `Tịnh dưỡng ${days} ngày, sinh mệnh linh lực hồi đầy, thương thế giảm xuống mức ${player.injuryLevel}.`
      : `Điều tức ${days} ngày, khí huyết và linh lực viên mãn.`;
  const logs = addLog(input.logs, input.world.day, 'tu_luyen', msg);
  return advanceTime({ ...input, player, logs }, days, { suppressEvents: true }).ctx;
}

export interface BreakthroughButtonState {
  isMajor: boolean;
  requiresPrepModal: boolean;
  targetRealmIndex: number;
  targetRealmName: string;
  basicReady: boolean;
  materialsReady: boolean;
  canExecuteNow: boolean;
  canOpenOrBreak: boolean;
  isLit: boolean;
  missingSummary: string[];
  reason?: string;
  buttonLabel: string;
}

/**
 * Single source of truth for Breakthrough button state across OverviewPanel & CultivationPanel.
 */
export function getBreakthroughButtonState(
  playerIn: PlayerState,
  world: WorldState
): BreakthroughButtonState {
  const p = ensureCultivationOverhaulDefaults(ensurePlayerMindDefaults(playerIn));
  const inSeclusion = isPlayerInSeclusion(p);
  const req = getExpRequired(p.realmIndex, p.stage);
  const eff = getEffectiveStats(p, world);
  const preCheck = getBreakthroughPrerequisites(p, req, eff);
  const breakdown = getBreakthroughBreakdown(p, req, eff, world);
  const isMaxed = p.realmIndex >= 9 && p.stage >= 9;
  const isMajor = p.stage >= 9 && p.realmIndex < 9;
  const targetRealmIndex = isMajor ? Math.min(9, p.realmIndex + 1) : p.realmIndex;
  const targetRealmName = isMaxed
    ? 'Đăng Tiên (Viên Mãn)'
    : isMajor
      ? REALMS[targetRealmIndex].name
      : `${REALMS[p.realmIndex].name} · Tầng ${p.stage + 1}`;
  const techCapCheck = isMajor
    ? checkTechniqueRealmCapForBreakthrough(p, targetRealmIndex)
    : { ok: true, reason: undefined };

  const basicReady = !inSeclusion && preCheck.ok && breakdown.canAttempt && techCapCheck.ok;

  const basicReason = inSeclusion
    ? SECLUSION_LOCK_MSG
    : !techCapCheck.ok
      ? techCapCheck.reason
      : !preCheck.ok
        ? preCheck.reason
        : !breakdown.canAttempt
          ? breakdown.blockReason ?? 'Chưa đủ điều kiện đột phá.'
          : undefined;

  if (!isMajor) {
    return {
      isMajor: false,
      requiresPrepModal: false,
      targetRealmIndex,
      targetRealmName,
      basicReady,
      materialsReady: true,
      canExecuteNow: basicReady,
      canOpenOrBreak: basicReady,
      isLit: basicReady,
      missingSummary: [],
      reason: basicReason,
      buttonLabel: isMaxed ? 'Đã đạt đỉnh phong' : 'Đột phá',
    };
  }

  // Major realm breakthrough (stage >= 9 && realmIndex < 9): opens fullscreen preparation modal
  if (p.realmIndex === 0 && !p.foundationPath) {
    const readinessList = FOUNDATION_PATHS.map((fp) =>
      checkFoundationPathBreakthroughReadiness(p, fp.id)
    );
    const anyReady = readinessList.some((r) => r.ok);
    const nhanReadiness = readinessList[0];
    const missingSummary = anyReady ? [] : nhanReadiness?.missingSummary ?? [];
    const reason = !basicReady
      ? basicReason
      : !anyReady
        ? `Chưa đủ nguyên liệu Đạo Cơ (${missingSummary.length > 0 ? missingSummary.join(', ') : 'kiểm tra chuẩn bị'})`
        : undefined;
    return {
      isMajor: true,
      requiresPrepModal: true,
      targetRealmIndex,
      targetRealmName,
      basicReady,
      materialsReady: anyReady,
      canExecuteNow: false,
      canOpenOrBreak: basicReady,
      isLit: basicReady && anyReady,
      missingSummary,
      reason,
      buttonLabel: 'Xung kích đại cảnh giới',
    };
  }

  const bundle = getBreakthroughRequirementBundle(targetRealmIndex, p.foundationPath);
  const missingSummary: string[] = [];
  if (bundle) {
    if (p.spiritStones < bundle.spiritStones) {
      const diff = bundle.spiritStones - Math.max(0, Math.round(p.spiritStones));
      missingSummary.push(`${bundle.spiritStones.toLocaleString('vi-VN')} LT (thiếu ${diff.toLocaleString('vi-VN')})`);
    }
    for (const rm of bundle.materials) {
      const owned = p.inventory.find((i) => i.itemId === rm.itemId)?.qty ?? 0;
      if (owned < rm.qty) {
        const matName = ITEM_MAP[rm.itemId]?.name ?? rm.itemId;
        missingSummary.push(`${matName} (${owned}/${rm.qty})`);
      }
    }
  }
  const materialsReady = missingSummary.length === 0;
  const reason = !basicReady
    ? basicReason
    : !materialsReady
      ? `Thiếu nguyên liệu: ${missingSummary.join(', ')}`
      : undefined;

  return {
    isMajor: true,
    requiresPrepModal: true,
    targetRealmIndex,
    targetRealmName,
    basicReady,
    materialsReady,
    canExecuteNow: basicReady && materialsReady,
    canOpenOrBreak: basicReady,
    isLit: basicReady && materialsReady,
    missingSummary,
    reason,
    buttonLabel: 'Xung kích đại cảnh giới',
  };
}

export function attemptBreakthrough(
  input: SimContext
): {
  ctx: SimContext;
  status: 'success' | 'fail' | 'need_tribulation' | 'heart_demon' | 'need_foundation_choice';
  message: string;
  tribulationCombat?: CombatState;
} {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, status: 'fail', message: SECLUSION_LOCK_MSG };
  }
  const p = ensureCultivationOverhaulDefaults(ensurePlayerMindDefaults(input.player));
  const req = getExpRequired(p.realmIndex, p.stage);
  const eff = getEffectiveStats(p, input.world);
  const preCheck = getBreakthroughPrerequisites(p, req, eff);
  if (!preCheck.ok) {
    return { ctx: input, status: 'fail', message: preCheck.reason ?? 'Chưa đủ điều kiện đột phá.' };
  }

  const isMajor = p.stage >= 9;
  if (isMajor && p.realmIndex < 9) {
    const capCheck = checkTechniqueRealmCapForBreakthrough(p, p.realmIndex + 1);
    if (!capCheck.ok) {
      return {
        ctx: input,
        status: 'fail',
        message: capCheck.reason ?? 'Công pháp hiện tại đã đạt giới hạn cảnh giới.',
      };
    }
  }

  // One-time Foundation Path choice when breaking through from Luyện Khí Đỉnh phong (0) to Trúc Cơ (1)
  if (isMajor && p.realmIndex === 0 && !p.foundationPath) {
    return {
      ctx: {
        ...input,
        player: { ...p, pendingFoundationChoice: true },
      },
      status: 'need_foundation_choice',
      message: 'Trước khi ngưng tụ Trúc Cơ, đạo hữu cần chọn duy nhất một con đường Đạo Cơ: Nhân Đạo, Địa Đạo hoặc Thiên Đạo!',
    };
  }

  const targetRealmIndex = Math.min(9, p.realmIndex + (isMajor ? 1 : 0));
  const isTrucCoMajor = isMajor && p.realmIndex === 0;
  const bundle =
    isMajor && targetRealmIndex >= 1 && p.realmIndex < 9
      ? getBreakthroughRequirementBundle(targetRealmIndex, p.foundationPath)
      : undefined;

  // Stage 11 + Hotfix: Validate breakthrough stones & materials BEFORE any consumption or Heart Demon roll
  if (bundle) {
    if (p.spiritStones < bundle.spiritStones) {
      return {
        ctx: input,
        status: 'fail',
        message: `Đột phá ${REALMS[targetRealmIndex].name} cần ${bundle.spiritStones} linh thạch (hiện có ${p.spiritStones}).`,
      };
    }
    const missing: string[] = [];
    for (const reqMat of bundle.materials) {
      const owned = p.inventory.find((i) => i.itemId === reqMat.itemId)?.qty ?? 0;
      if (owned < reqMat.qty) {
        const matName = ITEM_MAP[reqMat.itemId]?.name ?? reqMat.itemId;
        missing.push(`${matName} (${owned}/${reqMat.qty})`);
      }
    }
    if (missing.length > 0) {
      return {
        ctx: input,
        status: 'fail',
        message: `Thiếu nguyên liệu đột phá ${REALMS[targetRealmIndex].name}: ${missing.join(', ')}.`,
      };
    }
  }

  // Deterministic Trúc Cơ Major Breakthrough: once Đạo Cơ, Trúc Cơ Đan, Boss materials & Spirit Stones are ready,
  // succeed 100% deterministically without RNG, stat checks, or Heart Demon interruption.
  if (isTrucCoMajor) {
    let btPlayer = p;
    let btLogs = input.logs;
    if (bundle) {
      btPlayer = { ...btPlayer, spiritStones: btPlayer.spiritStones - bundle.spiritStones };
      for (const reqMat of bundle.materials) {
        btPlayer = removeItemFromInventory(btPlayer, reqMat.itemId, reqMat.qty);
      }
      const pathName = btPlayer.foundationPath ? FOUNDATION_PATH_MAP[btPlayer.foundationPath].name : 'Trúc Cơ';
      btLogs = addLog(
        btLogs,
        input.world.day,
        'tu_luyen',
        `Tiêu hao ${bundle.spiritStones} LT và nguyên liệu ${pathName} để đúc thành Trúc Cơ!`
      );
    }
    const countedPlayer = incrementBreakthroughAttemptCount(btPlayer);
    const pathName = countedPlayer.foundationPath ? FOUNDATION_PATH_MAP[countedPlayer.foundationPath].name : 'Đạo Cơ';
    return {
      ctx: applyBreakthroughSuccess({ ...input, player: countedPlayer, logs: btLogs }, true, 100),
      status: 'success',
      message: `Đúc thành ${pathName}! Đột phá 100% xác định tiến nhập cảnh giới ${REALMS[targetRealmIndex].name}!`,
    };
  }

  // Check if Heart Demon interrupts breakthrough (cooldown >= 25 days so never loops)
  const hdCheck = maybeTriggerHeartDemon(p, input.world, input.logs, p.karma <= -45 ? 'nghiep_luc' : 'dot_pha');
  if (hdCheck.triggered) {
    return {
      ctx: { ...input, player: hdCheck.player, logs: hdCheck.logs },
      status: 'heart_demon',
      message: 'Tâm ma bộc phát ngay lúc xung kích bình cảnh! Hãy trấn áp Tâm Ma trước khi tiếp tục.',
    };
  }

  // Stage 11: Consume verified breakthrough materials & stones for major realm breakthroughs
  let btPlayer = p;
  let btLogs = input.logs;
  if (bundle) {
    btPlayer = { ...btPlayer, spiritStones: btPlayer.spiritStones - bundle.spiritStones };
    for (const reqMat of bundle.materials) {
      btPlayer = removeItemFromInventory(btPlayer, reqMat.itemId, reqMat.qty);
    }
    btLogs = addLog(
      btLogs,
      input.world.day,
      'tu_luyen',
      `Tiêu hao linh thạch (${bundle.spiritStones} LT) và nguyên liệu đột phá để xung kích ${REALMS[targetRealmIndex].name}.`
    );
  }

  const chance = getBreakthroughChance(btPlayer, input.world);
  const waves = isMajor ? getTribulationWavesForTargetRealm(targetRealmIndex) : 0;

  // Major breakthrough with heavenly tribulation waves triggers Thiên Kiếp combat!
  if (isMajor && waves > 0) {
    const trib = initTribulationCombat(btPlayer);
    return {
      ctx: {
        ...input,
        player: {
          ...btPlayer,
          defianceState: btPlayer.defianceState
            ? { ...btPlayer.defianceState, activeInCurrentCombat: false }
            : undefined,
        },
        logs: addLog(
          btLogs,
          input.world.day,
          'thien_kiep',
          `Lôi vân cuộn tụ! Ngươi dẫn động Thiên Kiếp (${waves} đạo) khi xung kích ${btPlayer.realmIndex >= 9 ? 'Phi Thăng Tiên Giới' : REALMS[targetRealmIndex].name}!`
        ),
      },
      status: 'need_tribulation',
      message: 'Thiên kiếp giáng lâm! Hãy chống đỡ lôi phạt để đột phá!',
      tribulationCombat: trib,
    };
  }

  // Deterministic roll prevents save/load fishing
  const roll = getDeterministicBreakthroughRoll(btPlayer);
  const countedPlayer = incrementBreakthroughAttemptCount(btPlayer);
  if (roll <= chance) {
    return {
      ctx: applyBreakthroughSuccess({ ...input, player: countedPlayer, logs: btLogs }, isMajor),
      status: 'success',
      message: isMajor
        ? `Nghịch thiên thành công! Tiến nhập đại cảnh giới ${REALMS[targetRealmIndex].name}!`
        : `Đột phá thuận lợi! Đạt tới ${getFullRealmName(p.realmIndex, p.stage + 1)}.`,
    };
  }

  // Failed breakthrough: partial exp loss (mitigated by technique/dao fortune & foundation path)
  const daoAgg = getDaoFortuneAggregate(countedPlayer);
  const fDef = countedPlayer.foundationPath ? FOUNDATION_PATH_MAP[countedPlayer.foundationPath] : undefined;
  const penaltyScale = fDef?.failPenaltyScale ?? 1;
  const failRedPct = Math.min(55, getTechniqueFailLossReductionPct(countedPlayer) + daoAgg.failLossReductionPct);
  const baseLossRatio = Math.min(0.55, 0.42 * penaltyScale);
  const keepRatio = Math.min(0.86, 1 - baseLossRatio * (1 - failRedPct / 100));
  const player = { ...countedPlayer, stats: { ...countedPlayer.stats } };
  player.exp = Math.round(req * keepRatio);
  player.bottleneck = false;
  player.breakthroughBonus = 0;
  player.pendingBreakthroughPill = null;
  player.breakthroughFails += 1;
  player.injuryLevel = Math.min(3, player.injuryLevel + 1);
  player.foundationStability = Math.max(15, (player.foundationStability ?? 85) - Math.round(6 * penaltyScale));
  player.weakenedDays = Math.min(18, (player.weakenedDays ?? 0) + (isMajor ? 5 : 2));
  const dmg = Math.round(eff.maxHp * (isMajor ? 0.42 : 0.25));
  player.stats.hp = Math.max(1, Math.min(eff.maxHp, player.stats.hp) - dmg);

  let gameOverReason = input.gameOverReason;
  let endingType = input.endingType;
  let msg = `Đột phá thất bại! Khí huyết nghịch lưu, mất ${req - player.exp} tu vi${failRedPct > 0 ? ` (đã giảm ${failRedPct}%)` : ''} và bị thương mức ${player.injuryLevel}.`;

  if (isMajor && player.injuryLevel >= 3 && (player.foundationStability ?? 85) < 35 && getDeterministicBreakthroughRoll(player) < 22) {
    player.stats.hp = 0;
    gameOverReason = 'Tẩu hỏa nhập ma khi xung kích đại cảnh giới, đạo cơ tan vỡ mà vẫn lạc.';
    endingType = 'death';
    msg = gameOverReason;
  }

  player.breakthroughHistory = [
    {
      day: input.world.day,
      realmIndex: p.realmIndex,
      stage: p.stage,
      isMajor,
      chance,
      success: false,
      note: msg,
    },
    ...(player.breakthroughHistory ?? []),
  ].slice(0, 30);

  const logs = addLog(input.logs, input.world.day, 'tu_luyen', msg);
  return {
    ctx: { ...input, player: clampPlayerVitals(player), logs, gameOverReason, endingType },
    status: 'fail',
    message: msg,
  };
}

export function applyBreakthroughSuccess(input: SimContext, isMajor: boolean, overrideChance?: number): SimContext {
  const player = ensureCultivationOverhaulDefaults(
    ensurePlayerMindDefaults({ ...input.player, stats: { ...input.player.stats } })
  );
  if (isMajor && player.realmIndex >= 9) {
    // Ascension victory after Đăng Tiên đỉnh phong!
    const ascRes = recordWorldEvent(
      input.world,
      input.logs,
      {
        id: `evt_player_ascension_d${input.world.day}`,
        kind: 'player_cot_moc',
        title: `${player.name} độ kiếp phi thăng Tiên Giới`,
        summary: 'Cửu trọng thiên kiếp tan biến, tiên môn mở rộng! Kỳ tài ngàn năm đã phá toái hư không, phi thăng thành tiên.',
        startDay: input.world.day,
        locationId: input.world.locationId,
        status: 'resolved',
        importance: 'critical',
      },
      'tu_luyen'
    );
    return {
      ...input,
      world: ascRes.world,
      player: { ...player, breakthroughSuccesses: player.breakthroughSuccesses + 1 },
      logs: ascRes.logs,
      gameOverReason: 'Độ kiếp viên mãn, phá toái hư không, phi thăng Tiên Giới!',
      endingType: 'ascension',
    };
  }

  const powerBefore = computePlayerCombatPower(input.player, input.world);
  if (isMajor) {
    player.realmIndex += 1;
    player.stage = 1;
    const newRealm = REALMS[player.realmIndex];
    player.lifespan += newRealm.lifespanGain;
    player.lifespanBonus = (player.lifespanBonus ?? 0) + newRealm.lifespanGain;
    player.continuousSeclusionDays = 0;
    player.reputation += 40 + player.realmIndex * 35;
  } else {
    player.stage += 1;
  }

  const growth = REALMS[player.realmIndex].statGrowth;
  const gScale = isMajor ? 1.65 : 1.0;
  // Foundation path multiplier applied ONCE to realm growth delta (never compounded!)
  const fMult = getFoundationGrowthMultiplier(player.foundationPath);
  player.stats.maxHp += Math.round(growth.hp * gScale * fMult);
  player.stats.maxMp += Math.round(growth.mp * gScale * fMult);
  player.stats.atk += Math.round(growth.atk * gScale * fMult);
  player.stats.def += Math.round(growth.def * gScale * fMult);
  player.stats.spd += Math.round(growth.spd * gScale * fMult);
  player.stats.spiritSense += Math.round(growth.spiritSense * gScale * fMult);
  const effAfter = getEffectiveStats(player, input.world);
  player.stats.hp = effAfter.maxHp;
  player.stats.mp = effAfter.maxMp;
  player.exp = 0;
  player.bottleneck = false;
  player.breakthroughBonus = 0;
  player.pendingBreakthroughPill = null;
  player.injuryLevel = Math.max(0, player.injuryLevel - 1);
  player.weakenedDays = 0;
  player.mindset = Math.min(100, (player.mindset ?? 75) + (isMajor ? 8 : 3));
  player.foundationStability = Math.min(100, (player.foundationStability ?? 85) + (isMajor ? 6 : 2));
  player.breakthroughSuccesses += 1;

  const enlRes = grantEnlightenment(player, isMajor ? 10 : 3, isMajor ? 'major_breakthrough' : 'minor_breakthrough');
  const finalPlayer = enlRes.player;
  const powerAfter = computePlayerCombatPower(finalPlayer, input.world);
  const powerDelta = Math.max(0, powerAfter - powerBefore);
  finalPlayer.breakthroughHistory = [
    {
      day: input.world.day,
      realmIndex: finalPlayer.realmIndex,
      stage: finalPlayer.stage,
      isMajor,
      chance: overrideChance ?? (isMajor && input.player.realmIndex === 0 ? 100 : getBreakthroughChance(input.player, input.world)),
      success: true,
      powerDelta,
      note: `Đột phá lên ${getFullRealmName(finalPlayer.realmIndex, finalPlayer.stage)} (+${powerDelta} chiến lực${enlRes.gained > 0 ? `, +${enlRes.gained} Ngộ Đạo` : ''}).`,
    },
    ...(finalPlayer.breakthroughHistory ?? []),
  ].slice(0, 30);
  Object.assign(player, finalPlayer);

  const realmTitle = getFullRealmName(player.realmIndex, player.stage);
  let nextWorld = input.world;
  let logs = addLog(
    input.logs,
    input.world.day,
    'tu_luyen',
    `Chúc mừng! Ngươi đã đột phá thành công lên ${realmTitle}!`
  );

  if (isMajor) {
    // Trigger Dao Fortune choice offer at Nguyên Anh (3), Hợp Thể (6), Độ Kiếp (8)
    if ((DAO_FORTUNE_MILESTONES as readonly number[]).includes(player.realmIndex)) {
      const m = player.realmIndex as 3 | 6 | 8;
      const alreadyChosen = (player.daoFortunes ?? []).some((df) => df.milestoneRealmIndex === m);
      if (!alreadyChosen && !player.pendingDaoFortuneOffer) {
        player.pendingDaoFortuneOffer = generateDaoFortuneOffer(player, m, nextWorld.day);
        logs = addLog(
          logs,
          nextWorld.day,
          'tu_luyen',
          `Thiên địa cảm ứng! Cơ duyên Đạo Vận cảnh giới ${REALMS[m].shortName} đã giáng lâm — hãy chọn 1 trong 3 đạo vận tại bảng Tu Luyện.`
        );
      }
    }

    const milestoneRes = recordWorldEvent(
      nextWorld,
      logs,
      {
        id: `evt_player_realm_${player.realmIndex}_d${nextWorld.day}`,
        kind: 'player_cot_moc',
        title: `${player.name} tiến nhập ${REALMS[player.realmIndex]?.shortName ?? realmTitle}`,
        summary: `Sau bao ngày tích lũy đạo hạnh, ${player.name} đã thành công đột phá đại cảnh giới lên ${realmTitle}.`,
        startDay: nextWorld.day,
        locationId: nextWorld.locationId,
        status: 'resolved',
        importance: 'critical',
      },
      'tu_luyen'
    );
    nextWorld = milestoneRes.world;
    logs = milestoneRes.logs;
  }

  return dispatchQuestEvent(
    { ...input, player, world: nextWorld, logs },
    { kind: 'breakthrough', realmIndex: player.realmIndex, stage: player.stage, isMajor }
  );
}

export function getTravelDays(
  player: PlayerState,
  destination: { travelDaysBase: number },
  world?: WorldState
): number {
  const formAgg = getFormationAggregate(player, world);
  const speedFactor = Math.max(0.4, 1 - player.realmIndex * 0.12);
  const formationMult = Math.max(0.55, 1 - formAgg.travelSpeedPct / 100);
  return Math.max(1, Math.round(destination.travelDaysBase * speedFactor * formationMult));
}

export function travelToLocation(
  input: SimContext,
  targetLocationId: string,
  method: TravelMethod = 'walk',
  options?: { eventSource?: WorldEventSource }
): { ctx: SimContext; message: string; triggeredEvent: ActiveEventModal | null } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG, triggeredEvent: null };
  }
  const dest = LOCATION_MAP[targetLocationId];
  if (!dest) return { ctx: input, message: 'Địa điểm không tồn tại.', triggeredEvent: null };
  if (dest.id === input.world.locationId) {
    return { ctx: input, message: 'Ngươi đang ở tại nơi này.', triggeredEvent: null };
  }

  const check = canTravelToLocation(input.player, input.world, targetLocationId, method);
  if (!check.ok) {
    return {
      ctx: input,
      message: check.reason ?? 'Không thể di chuyển tới địa điểm này.',
      triggeredEvent: null,
    };
  }

  const origin = LOCATION_MAP[input.world.locationId];
  let nextPlayer = ensureWorld5DPlayerFields({
    ...input.player,
    stats: { ...input.player.stats },
  });

  if (method === 'fly' && check.mpCost > 0) {
    nextPlayer.stats.mp = Math.max(0, nextPlayer.stats.mp - check.mpCost);
  }
  if (method === 'teleport') {
    if (check.stoneCost > 0) {
      nextPlayer.spiritStones = Math.max(0, nextPlayer.spiritStones - check.stoneCost);
    }
    if (!origin?.hasTeleportArray && countItem(nextPlayer, 'don_phu') > 0) {
      nextPlayer = removeItemFromInventory(nextPlayer, 'don_phu', 1);
    }
  }
  if (method === 'expedition' && check.stoneCost > 0) {
    nextPlayer.spiritStones = Math.max(0, nextPlayer.spiritStones - check.stoneCost);
  }

  const visited = nextPlayer.visitedLocations.includes(dest.id)
    ? nextPlayer.visitedLocations
    : [...nextPlayer.visitedLocations, dest.id];
  nextPlayer = { ...nextPlayer, visitedLocations: visited };

  const days = check.days;
  const methodLabel =
    method === 'fly'
      ? 'ngự kiếm phi hành'
      : method === 'teleport'
        ? 'truyền tống trận'
        : method === 'expedition'
          ? 'viễn chinh đội hình'
          : 'bộ hành';

  const recentTravelEvent =
    typeof nextPlayer.lastTravelEventDay === 'number' &&
    input.world.day + days - nextPlayer.lastTravelEventDay < TRAVEL_EVENT_COOLDOWN_DAYS;
  const lastLocEventDay = nextPlayer.locationEventLastDay?.[dest.id];
  const recentLocEvent =
    typeof lastLocEventDay === 'number' &&
    input.world.day + days - lastLocEventDay < LOCATION_EVENT_COOLDOWN_DAYS;
  const suppressTravelEvent =
    method === 'teleport' ||
    recentTravelEvent ||
    recentLocEvent ||
    Boolean(options?.eventSource?.suppressEvents);

  let logs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Lên đường tới ${dest.name} bằng ${methodLabel} (${days} ngày${check.mpCost > 0 ? `, -${check.mpCost} MP` : ''}${check.stoneCost > 0 ? `, -${check.stoneCost} LT` : ''}).`
  );

  if (method === 'expedition') {
    const compBonus = getExpeditionCompanionBonus(nextPlayer);
    const expGain = Math.round(
      (16 + dest.dangerLevel * 9 + nextPlayer.realmIndex * 18) *
        (1 + compBonus.activeCount * 0.12)
    );
    const expRes = grantPlayerExp(nextPlayer, expGain);
    nextPlayer = expRes.player;
    logs = addLog(
      logs,
      input.world.day,
      'tu_luyen',
      `Trên đường viễn chinh${compBonus.activeCount > 0 ? ` cùng ${compBonus.activeCount} linh thú hộ vệ (-${compBonus.ambushReductionPct}% phục kích)` : ''}, tĩnh tâm quan sát sơn hà, lĩnh ngộ +${expRes.gained} tu vi.`
    );
    // Deterministic resource discovery along expedition route based on day + location + seed
    const discHash = Math.abs(
      ((input.world.simRngState ?? 1337) ^ (input.world.day * 2654435761) ^ dest.id.length * 97) % 100
    );
    const discChance = Math.min(75, 22 + compBonus.discoveryBonusPct);
    if (discHash < discChance && dest.gatherPool.length > 0) {
      const picked = dest.gatherPool[discHash % dest.gatherPool.length];
      const itemDef = ITEM_MAP[picked.itemId];
      if (itemDef) {
        nextPlayer = addItemToInventory(nextPlayer, picked.itemId, 1);
        nextPlayer = appendItemProvenance(nextPlayer, picked.itemId, 1, {
          sourceType: 'gather',
          sourceLabel: 'Phát hiện khi viễn chinh',
          locationName: dest.name,
          day: input.world.day,
        });
        logs = addLog(
          logs,
          input.world.day,
          'the_gioi',
          `Đội hình viễn chinh phát hiện ven đường ${itemDef.name} x1!`
        );
      }
    }
  }

  const res = advanceTime(
    {
      ...input,
      player: nextPlayer,
      world: { ...input.world, locationId: dest.id },
      logs,
    },
    days,
    { suppressEvents: suppressTravelEvent, eventSource: options?.eventSource }
  );

  let finalCtx = res.ctx;
  if (res.triggeredEvent) {
    finalCtx = {
      ...finalCtx,
      player: {
        ...finalCtx.player,
        lastTravelEventDay: finalCtx.world.day,
        locationEventLastDay: {
          ...(finalCtx.player.locationEventLastDay ?? {}),
          [dest.id]: finalCtx.world.day,
        },
      },
    };
  }

  return {
    ctx: finalCtx,
    message: `Đã đặt chân tới ${dest.name} (linh khí x${dest.qiDensity.toFixed(2)}).`,
    triggeredEvent: res.triggeredEvent,
  };
}

export function startJourneyAction(
  input: SimContext,
  destinationId: string,
  mode: TravelRouteMode = 'balanced',
  autoContinue = false
): { ctx: SimContext; message: string; journey: ActiveJourneyState | null } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG, journey: null };
  }
  const route = findTravelRoute(input.player, input.world, destinationId, { mode });
  if (!route.reachable) {
    return { ctx: input, message: route.reason ?? 'Không thể tìm được lộ trình tới nơi này.', journey: null };
  }
  if (route.legs.length === 0) {
    return { ctx: input, message: 'Ngươi đang ở tại nơi này.', journey: null };
  }
  // Re-validate every leg before committing journey and consuming resources
  const legValidation = validateJourneyLegs(input.player, input.world, route.legs, input.world.locationId);
  if (!legValidation.ok) {
    return {
      ctx: input,
      message: legValidation.reason ?? 'Lộ trình không còn hợp lệ.',
      journey: null,
    };
  }
  const journey = createActiveJourneyFromRoute(route, input.world.day, autoContinue);
  if (!journey) {
    return { ctx: input, message: 'Không thể khởi tạo hành trình.', journey: null };
  }
  const destName = LOCATION_MAP[destinationId]?.name ?? destinationId;
  const modeLabel = mode === 'fastest' ? 'Nhanh nhất' : mode === 'cheapest' ? 'Tiết kiệm' : 'Cân bằng';
  const nextLogs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Xác nhận hành trình (${modeLabel}) tới ${destName}: ${journey.legs.length} chặng, dự kiến ${route.totalDays} ngày${route.totalStoneCost > 0 ? `, ${route.totalStoneCost} LT` : ''}${route.totalMpCost > 0 ? `, ${route.totalMpCost} MP` : ''}.`
  );
  return {
    ctx: {
      ...input,
      player: { ...input.player, activeJourney: journey },
      logs: nextLogs,
    },
    message: `Đã bắt đầu hành trình tới ${destName} (${journey.legs.length} chặng).`,
    journey,
  };
}

export function stepJourneyLegAction(
  input: SimContext,
  options?: { eventSource?: WorldEventSource }
): {
  ctx: SimContext;
  message: string;
  triggeredEvent: ActiveEventModal | null;
  stopped: boolean;
  completed: boolean;
} {
  const journey = input.player.activeJourney;
  if (!journey || journey.status !== 'in_progress') {
    return {
      ctx: input,
      message: 'Hiện không có hành trình nào đang diễn ra.',
      triggeredEvent: null,
      stopped: true,
      completed: false,
    };
  }
  if (isPlayerInSeclusion(input.player)) {
    const pausedJourney: ActiveJourneyState = {
      ...journey,
      status: 'paused',
      stopReason: 'Đang bế quan tu luyện.',
    };
    return {
      ctx: { ...input, player: { ...input.player, activeJourney: pausedJourney } },
      message: SECLUSION_LOCK_MSG,
      triggeredEvent: null,
      stopped: true,
      completed: false,
    };
  }
  if (input.player.activeHeartDemon) {
    const stoppedJourney: ActiveJourneyState = {
      ...journey,
      status: 'stopped',
      stopReason: 'Tâm ma bùng phát, buộc phải dừng chân hóa giải.',
    };
    return {
      ctx: { ...input, player: { ...input.player, activeJourney: stoppedJourney } },
      message: 'Tâm ma quấy nhiễu, hành trình buộc phải tạm dừng!',
      triggeredEvent: null,
      stopped: true,
      completed: false,
    };
  }

  const leg = journey.legs[journey.currentLegIndex];
  if (!leg) {
    const completed = input.world.locationId === journey.destinationId;
    return {
      ctx: {
        ...input,
        player: {
          ...input.player,
          activeJourney: {
            ...journey,
            status: completed ? 'completed' : 'stopped',
          },
        },
      },
      message: completed ? 'Đã hoàn thành hành trình.' : 'Không còn chặng di chuyển tiếp theo.',
      triggeredEvent: null,
      stopped: true,
      completed,
    };
  }

  // Ensure origin matches leg start (handles save/load or unexpected move without double-charging)
  if (input.world.locationId !== leg.fromId) {
    const stoppedJourney: ActiveJourneyState = {
      ...journey,
      status: 'stopped',
      stopReason: 'Vị trí hiện tại đã thay đổi khỏi chặng dự kiến. Hãy tính lại lộ trình.',
    };
    return {
      ctx: { ...input, player: { ...input.player, activeJourney: stoppedJourney } },
      message: stoppedJourney.stopReason!,
      triggeredEvent: null,
      stopped: true,
      completed: false,
    };
  }

  const check = canTravelToLocation(input.player, input.world, leg.toId, leg.method);
  if (!check.ok) {
    const stoppedJourney: ActiveJourneyState = {
      ...journey,
      status: 'stopped',
      stopReason: check.reason ?? 'Chặng tiếp theo bị chặn.',
    };
    return {
      ctx: { ...input, player: { ...input.player, activeJourney: stoppedJourney } },
      message: `Hành trình dừng lại: ${stoppedJourney.stopReason}`,
      triggeredEvent: null,
      stopped: true,
      completed: false,
    };
  }

  const stepRes = travelToLocation(input, leg.toId, leg.method, {
    eventSource: options?.eventSource,
  });
  const nextIndex = journey.currentLegIndex + 1;
  const reachedDest = stepRes.ctx.world.locationId === journey.destinationId;
  const hasMoreLegs = nextIndex < journey.legs.length;

  let nextStatus: ActiveJourneyState['status'] = 'in_progress';
  let stopReason: string | undefined;
  let stopped = false;

  if (reachedDest || !hasMoreLegs) {
    nextStatus = reachedDest ? 'completed' : 'stopped';
    stopped = true;
  } else if (stepRes.triggeredEvent) {
    nextStatus = 'paused';
    stopReason = 'Gặp sự kiện trên đường đi, hành trình tạm dừng chờ xử lý.';
    stopped = true;
  } else if (stepRes.ctx.player.activeHeartDemon) {
    nextStatus = 'stopped';
    stopReason = 'Tâm ma bùng phát giữa đường.';
    stopped = true;
  }

  const updatedJourney: ActiveJourneyState = {
    ...journey,
    currentLegIndex: nextIndex,
    status: nextStatus,
    stopReason,
  };

  return {
    ctx: {
      ...stepRes.ctx,
      player: {
        ...stepRes.ctx.player,
        activeJourney: nextStatus === 'completed' ? null : updatedJourney,
      },
    },
    message: reachedDest
      ? `Đã tới đích ${LOCATION_MAP[journey.destinationId]?.name ?? journey.destinationId}!`
      : stopReason
        ? `${stepRes.message} ${stopReason}`
        : `${stepRes.message} (Tiến độ: ${nextIndex}/${journey.legs.length} chặng).`,
    triggeredEvent: stepRes.triggeredEvent,
    stopped,
    completed: reachedDest,
  };
}

export function pauseJourneyAction(input: SimContext): { ctx: SimContext; message: string } {
  const journey = input.player.activeJourney;
  if (!journey) return { ctx: input, message: 'Không có hành trình đang hoạt động.' };
  const nextStatus: ActiveJourneyState['status'] = journey.status === 'paused' ? 'in_progress' : 'paused';
  return {
    ctx: {
      ...input,
      player: {
        ...input.player,
        activeJourney: {
          ...journey,
          status: nextStatus,
          stopReason: nextStatus === 'paused' ? 'Tạm dừng bởi đạo hữu.' : undefined,
        },
      },
    },
    message: nextStatus === 'paused' ? 'Đã tạm dừng hành trình.' : 'Đã tiếp tục hành trình.',
  };
}

export function cancelJourneyAction(input: SimContext): { ctx: SimContext; message: string } {
  if (!input.player.activeJourney) return { ctx: input, message: 'Không có hành trình để hủy.' };
  return {
    ctx: {
      ...input,
      player: { ...input.player, activeJourney: null },
    },
    message: 'Đã hủy hành trình hiện tại.',
  };
}

export function gatherAtCurrentLocation(
  input: SimContext
): { ctx: SimContext; message: string; ambushEnemyId?: string; foundItem?: { itemId: string; qty: number } } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG };
  }
  const loc = LOCATION_MAP[input.world.locationId] ?? LOCATIONS[0];
  const resMap = { ...(input.world.locationResources ?? createInitialLocationResources()) };
  const abundance = resMap[loc.id] ?? 100;
  const senseBonus = getExploreSpiritSenseBonus(input.player, loc.dangerLevel);
  const luckBonus = input.player.stats.luck * 0.008;
  const totalW = loc.gatherPool.reduce((s, g) => s + g.weight, 0);
  let r = Math.random() * totalW;
  let picked = loc.gatherPool[0];
  for (const g of loc.gatherPool) {
    r -= g.weight;
    if (r <= 0) {
      picked = g;
      break;
    }
  }
  const gatherTalentBonus = (TALENT_MAP[input.player.talentId]?.gatherBonusPct ?? 0) / 100;
  const hiddenBonus = Math.random() * 100 < senseBonus.hiddenResourcePct ? 1 : 0;
  const scarcityPenalty = abundance < 30 ? -1 : 0;
  const qty = Math.max(
    1,
    picked.minQty +
      Math.floor(Math.random() * (picked.maxQty - picked.minQty + 1)) +
      (Math.random() < luckBonus + gatherTalentBonus ? 1 : 0) +
      hiddenBonus +
      scarcityPenalty
  );

  // Deplete local resource pool slightly; it recovers over time in tickLivingWorld
  resMap[loc.id] = Math.max(10, abundance - (6 + qty * 2));
  const nextWorld = { ...input.world, locationResources: resMap };

  const harvestMap = { ...(input.player.nodeHarvestCounts ?? {}) };
  harvestMap[loc.id] = (harvestMap[loc.id] ?? 0) + 1;
  const player = addItemToInventory(
    { ...input.player, nodeHarvestCounts: harvestMap },
    picked.itemId,
    qty,
    {
      sourceType: 'gather',
      sourceLabel: `Thu thập tại ${loc.name}`,
      locationName: loc.name,
      day: input.world.day,
    }
  );
  const item = ITEM_MAP[picked.itemId];
  const stones = Math.round((4 + loc.dangerLevel * 6) * (0.6 + Math.random() * 0.9));
  player.spiritStones += stones;

  const senseNote =
    hiddenBonus > 0
      ? ` (Thần thức${senseBonus.beastAssistName ? ` cùng ${senseBonus.beastAssistName}` : ''} phát hiện thêm dược thảo ẩn!)`
      : abundance < 30
        ? ' (Tài nguyên nơi đây đang cạn, cần chờ thời gian hồi phục.)'
        : '';

  let logs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Thu thập tại ${loc.name}: nhận ${item?.name ?? picked.itemId} x${qty} và ${stones} linh thạch.${senseNote}`
  );

  const ambushReduction = senseBonus.dangerWarning ? 0.06 : 0;
  const ambushChance = Math.max(0.05, Math.min(0.45, 0.08 + loc.dangerLevel * 0.06 - ambushReduction));
  let ambushEnemyId: string | undefined;
  if (loc.enemyIds.length > 0 && Math.random() < ambushChance) {
    ambushEnemyId = loc.enemyIds[Math.floor(Math.random() * loc.enemyIds.length)];
    logs = addLog(logs, input.world.day, 'chien_dau', `Trong lúc hái dược, ngươi chạm trán ${ENEMY_MAP[ambushEnemyId]?.name ?? 'yêu thú'}!`);
  }

  const afterGather = dispatchQuestEvent(
    { ...input, player, world: nextWorld, logs },
    { kind: 'gather', locationId: loc.id, itemId: picked.itemId, qty }
  );
  const adv = advanceTime(afterGather, ACTION_GAME_DAYS.gather, { suppressEvents: true });
  return {
    ctx: adv.ctx,
    message: `Thu hoạch được ${item?.name} x${qty} và ${stones} linh thạch.${senseNote}`,
    ambushEnemyId,
    foundItem: { itemId: picked.itemId, qty },
  };
}

export function exploreCurrentLocation(
  input: SimContext
): { ctx: SimContext; message: string; triggeredEvent?: ActiveEventModal | null; enemyId?: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG };
  }
  const loc = LOCATION_MAP[input.world.locationId] ?? LOCATIONS[0];
  let player = ensureWorld5DPlayerFields({ ...input.player, stats: { ...input.player.stats } });
  let logs = input.logs;

  // First-time discovery reward (strictly granted ONCE per location)
  const alreadyExplored = (player.exploredLocationIds ?? []).includes(loc.id);
  let firstDiscoveryNote = '';
  if (!alreadyExplored) {
    const firstStones = 25 + loc.dangerLevel * 22;
    const firstExp = Math.round(28 * loc.qiDensity * (1 + player.realmIndex * 0.5));
    player = {
      ...player,
      exploredLocationIds: [...(player.exploredLocationIds ?? []), loc.id],
      spiritStones: player.spiritStones + firstStones,
      reputation: player.reputation + 10 + loc.dangerLevel * 2,
    };
    const expRes = grantPlayerExp(player, firstExp);
    player = expRes.player;
    const secretNotice =
      getLocationSecretNodes(loc.id).length > 0
        ? ' (Thần thức cảm ứng quanh đây có dấu vết dị thường — thử Thám Hiểm Chủ Động!)'
        : '';
    firstDiscoveryNote = ` [Khám phá lần đầu ${loc.name}: +${firstStones} LT, +${expRes.gained} tu vi!]${secretNotice}`;
    logs = addLog(logs, input.world.day, 'the_gioi', `Khám phá lần đầu ${loc.name}: +${firstStones} LT, +${expRes.gained} tu vi.`);
  }
  player = {
    ...player,
    locationExploreLastDay: { ...(player.locationExploreLastDay ?? {}), [loc.id]: input.world.day },
  };

  const baseCtx = updateQuestProgress({ ...input, player, logs });

  const roll = Math.random();
  const luckBias = Math.min(0.2, player.stats.luck * 0.004);
  const senseBonus = getExploreSpiritSenseBonus(player, loc.dangerLevel);
  const dangerAdjust = senseBonus.dangerWarning ? 0.05 : 0;

  if (roll < Math.max(0.14, 0.34 - luckBias * 0.3 - dangerAdjust) && loc.enemyIds.length > 0) {
    const enemyId = loc.enemyIds[Math.floor(Math.random() * loc.enemyIds.length)];
    const adv = advanceTime(baseCtx, ACTION_GAME_DAYS.exploreEncounter, { suppressEvents: true });
    return {
      ctx: adv.ctx,
      message: `${senseBonus.dangerWarning ? '[Thần thức cảnh báo sớm] ' : ''}Khi thám hiểm ${loc.name}, ngươi gặp phải ${ENEMY_MAP[enemyId]?.name ?? 'kẻ địch'}!${firstDiscoveryNote}`,
      enemyId,
    };
  }

  const lastEvDay = player.locationEventLastDay?.[loc.id];
  const eventOnLocCooldown =
    typeof lastEvDay === 'number' && input.world.day - lastEvDay < LOCATION_EVENT_COOLDOWN_DAYS;

  if (roll < 0.68 && !eventOnLocCooldown) {
    const adv = advanceTime(baseCtx, ACTION_GAME_DAYS.exploreDefault, { suppressEvents: true });
    const ev = rollRandomEvent(adv.ctx);
    const stampedCtx: SimContext = {
      ...adv.ctx,
      player: {
        ...adv.ctx.player,
        locationEventLastDay: {
          ...(adv.ctx.player.locationEventLastDay ?? {}),
          [loc.id]: adv.ctx.world.day,
        },
      },
    };
    return {
      ctx: stampedCtx,
      message: `Khám phá ${loc.name} phát hiện biến cố: ${ev.title}!${firstDiscoveryNote}`,
      triggeredEvent: ev,
    };
  }

  // Lucky find (enhanced by SpiritSense & explore-role beast)
  const bonusMult = 1 + (Math.random() * 100 < senseBonus.ruinTracePct ? 0.35 : 0);
  const stones = Math.round((18 + loc.dangerLevel * 28) * (0.8 + Math.random() * 0.9) * bonusMult);
  let lootPlayer = { ...baseCtx.player, spiritStones: baseCtx.player.spiritStones + stones };
  const expGain = Math.round(18 * loc.qiDensity * (1 + lootPlayer.realmIndex * 0.6) * bonusMult);
  const expRes = grantPlayerExp(lootPlayer, expGain);
  lootPlayer = expRes.player;
  const extraNote = bonusMult > 1 ? ` (Nhờ thần thức${senseBonus.beastAssistName ? ` & ${senseBonus.beastAssistName}` : ''} lần ra dấu vết ẩn!)` : '';
  const finalLogs = addLog(
    baseCtx.logs,
    input.world.day,
    'the_gioi',
    `Thám hiểm ${loc.name}, ngươi tìm thấy di vật tán tu, thu ${stones} linh thạch và ${expRes.gained} tu vi.${extraNote}`
  );
  const adv = advanceTime({ ...baseCtx, player: lootPlayer, logs: finalLogs }, ACTION_GAME_DAYS.exploreDefault, { suppressEvents: true });
  return {
    ctx: adv.ctx,
    message: `May mắn nhặt được ${stones} linh thạch và lĩnh ngộ ${expRes.gained} tu vi!${extraNote}${firstDiscoveryNote}`,
  };
}

export function getCraftSuccessRate(player: PlayerState, recipe: RecipeDef): number {
  const talent = TALENT_MAP[player.talentId];
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const profExp = player.professionExp[recipe.profession] ?? 0;
  const furnace = getActiveFurnace(player);
  const danPhongLv = player.cave?.status !== 'none' ? (player.cave?.buildings.dan_phong?.level ?? 0) : 0;
  const khiPhongLv = player.cave?.status !== 'none' ? (player.cave?.buildings.khi_phong?.level ?? 0) : 0;
  let bonusSuccess = Math.min(28, Math.floor(profExp / 16)) + Math.floor(player.stats.comprehension * 0.45);
  if (recipe.profession === 'luyen_dan') {
    bonusSuccess += (talent?.alchemyBonus ?? 0) + (root?.alchemyBonus ?? 0) + (furnace?.successBonus ?? 0) + danPhongLv * 5;
  } else if (recipe.profession === 'luyen_khi') {
    bonusSuccess += (talent?.forgingBonus ?? 0) + (root?.forgingBonus ?? 0) + (furnace ? Math.round(furnace.successBonus * 0.7) : 0) + khiPhongLv * 5;
  } else if (recipe.profession === 'phu_luc') {
    bonusSuccess += talent?.talismanBonus ?? 0;
  } else if (recipe.profession === 'tran_phap') {
    bonusSuccess += talent?.formationBonus ?? 0;
  }
  return Math.max(22, Math.min(98, Math.round(88 - recipe.difficulty + bonusSuccess + player.stats.luck * 0.2)));
}

export function craftRecipe(
  input: SimContext,
  recipe: RecipeDef,
  options?: { usePurifiedHerb?: boolean; rng?: () => number }
): { ctx: SimContext; success: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, success: false, message: SECLUSION_LOCK_MSG };
  }
  const res = craftAdvancedRecipe(input.player, input.world, input.logs, recipe, options);
  if (!res.ok) {
    return { ctx: input, success: false, message: res.message };
  }
  const adv = advanceTime({ ...input, player: res.player, logs: res.logs }, 3, { suppressEvents: true });
  const nextCtx = res.success
    ? dispatchQuestEvent(adv.ctx, {
        kind: 'craft',
        recipeId: recipe.id,
        profession: recipe.profession,
        qty: recipe.outputQty,
      })
    : adv.ctx;
  return { ctx: nextCtx, success: res.success, message: res.message };
}

export function useInventoryItem(
  input: SimContext,
  itemId: string,
  chosenQuality?: keyof typeof ITEM_QUALITY_META
): { ctx: SimContext; message: string; ok: boolean } {
  const item = ITEM_MAP[itemId];
  if (!item || countItem(input.player, itemId) <= 0) {
    return { ctx: input, message: 'Không có vật phẩm trong túi.', ok: false };
  }

  if (item.completeness && item.completeness !== 'complete') {
    return {
      ctx: input,
      message: `${item.name} là vật phẩm chưa hoàn chỉnh, cần khôi phục tại Chế tạo trước khi sử dụng.`,
      ok: false,
    };
  }

  let player = ensurePlayerMindDefaults({
    ...input.player,
    stats: { ...input.player.stats },
    equipped: { ...input.player.equipped },
  });

  // Equipment (12-slot validated path, mutually exclusive with forged equipment in the same slot)
  if (item.equipSlot) {
    const eqRes = equipItemToSlot(player, input.world, input.logs, itemId);
    if (!eqRes.ok) {
      return { ctx: input, message: eqRes.message, ok: false };
    }
    return { ctx: { ...input, player: clampPlayerVitals(eqRes.player), logs: eqRes.logs }, message: eqRes.message, ok: true };
  }

  // Furnace selection
  if (item.category === 'dan_lo') {
    const fRes = selectActiveFurnace(player, itemId);
    const logs = fRes.ok ? addLog(input.logs, input.world.day, 'che_tao', fRes.message) : input.logs;
    return { ctx: { ...input, player: fRes.player, logs }, message: fRes.message, ok: fRes.ok };
  }

  // Formation deployment via single Engine path (never silently overwrites existing ho_than!)
  if (item.category === 'tran_ban') {
    if (item.id === 'tran_ky_co_ban') {
      return {
        ctx: input,
        message: 'Ngũ Hành Trận Kỳ dùng trong mục Trận Pháp (Luyện Chế) để bố trí 8 loại đại trận.',
        ok: false,
      };
    }
    const fRes = deployFormationFromBoardAction(player, input.world, input.logs, itemId, 'ho_than');
    if (!fRes.ok) {
      return { ctx: input, message: fRes.message, ok: false };
    }
    return { ctx: { ...input, player: clampPlayerVitals(fRes.player), logs: fRes.logs }, message: fRes.message, ok: true };
  }

  // Rare talent / aptitude / spirit root / physique modification items
  if (item.talentModMeta) {
    const tmRes = applyTalentModificationItem(player, input.world, input.logs, itemId);
    return {
      ctx: { ...input, player: clampPlayerVitals(tmRes.player), logs: tmRes.logs },
      message: tmRes.message,
      ok: tmRes.ok,
    };
  }

  const c = item.consumable;
  if (!c) {
    return { ctx: input, message: 'Vật phẩm này dùng để luyện chế, trồng trọt hoặc bán đổi linh thạch.', ok: false };
  }

  // Block combat-only or invalid talismans outside combat (zero item loss, zero log)
  if (item.category === 'phu_luc') {
    const tCheck = canActivateTalisman(player, null, item);
    if (!tCheck.ok) {
      return {
        ctx: input,
        message: tCheck.reason ?? 'Phù lục này chỉ có thể kích hoạt trong chiến đấu.',
        ok: false,
      };
    }
    const eff = getEffectiveStats(player);
    if (tCheck.mpCost > 0) {
      player.stats.mp = Math.max(0, player.stats.mp - tCheck.mpCost);
    }
    const tParts: string[] = [];
    if (c.hp) {
      const val = Math.round(c.hp);
      player.stats.hp = Math.min(eff.maxHp, player.stats.hp + val);
      tParts.push(`+${val} HP`);
    }
    if (c.mp) {
      const val = Math.round(c.mp);
      player.stats.mp = Math.min(eff.maxMp, player.stats.mp + val);
      tParts.push(`+${val} Linh lực`);
    }
    if (tCheck.isOverRealm && tCheck.mpCost > 0) {
      tParts.push(`-${tCheck.mpCost} MP dẫn phù vượt cảnh`);
    }
    player = clampPlayerVitals(removeItemFromInventory(player, itemId, 1));
    const msg = `Kích hoạt ${item.name}${tParts.length > 0 ? `: ${tParts.join(', ')}` : ' thành công!'}`;
    const logs = addLog(input.logs, input.world.day, 'tu_luyen', msg);
    return { ctx: { ...input, player, logs }, message: msg, ok: true };
  }

  const isCombatOnly =
    (Boolean(c.combatDmg) || Boolean(c.shield) || Boolean(c.stunTurns) || Boolean(c.fleeBonus)) &&
    !c.hp &&
    !c.exp &&
    !c.lifespan &&
    !c.healInjury &&
    !c.breakthroughBonus &&
    !c.teachTechniqueId &&
    !c.tameBeastId;
  if (isCombatOnly) {
    return {
      ctx: input,
      message: 'Phù lục này chỉ có thể kích hoạt trong chiến đấu.',
      ok: false,
    };
  }

  // Technique manual (strict learn gate via techniqueManager)
  if (c.teachTechniqueId) {
    const learnRes = learnTechniqueManual(player, c.teachTechniqueId, item);
    if (!learnRes.ok) {
      return {
        ctx: input,
        message: learnRes.message,
        ok: false,
      };
    }
    player = clampPlayerVitals(removeItemFromInventory(learnRes.player, itemId, 1));
    const logs = addLog(input.logs, input.world.day, 'tu_luyen', learnRes.message);
    return { ctx: { ...input, player, logs }, message: learnRes.message, ok: true };
  }

  // Beast egg
  if (c.tameBeastId) {
    const bdef = BEAST_MAP[c.tameBeastId];
    if (!bdef) return { ctx: input, message: 'Trứng thú không có sinh cơ.', ok: false };
    const maxSlots = getBeastMaxSlots(player.realmIndex);
    if (player.beasts.length >= maxSlots) {
      return {
        ctx: input,
        message: `Đã đạt giới hạn linh thú (${player.beasts.length}/${maxSlots}). Hãy đột phá cảnh giới hoặc phóng sinh bớt trước khi ấp nở.`,
        ok: false,
      };
    }
    const nextBeasts = player.beasts.map((b) => ({ ...b, active: false }));
    nextBeasts.push({
      uid: genId('beast'),
      beastId: bdef.id,
      level: 1,
      exp: 0,
      loyalty: 80,
      active: true,
      realmIndex: bdef.realmIndex,
      injury: 0,
      role: bdef.roleHint ?? 'combat',
      evolved: false,
      lastCareDay: input.world.day,
    });
    player.beasts = nextBeasts;
    player = clampPlayerVitals(removeItemFromInventory(player, itemId, 1));
    const logs = addLog(input.logs, input.world.day, 'linh_thu', `Ấp nở thành công linh thú ${bdef.name} và nhận làm bản mệnh hộ vệ!`);
    return { ctx: { ...input, player, logs }, message: `Thu phục thành công ${bdef.name}!`, ok: true };
  }

  // Consumable pill (Unified Eligibility + Quality Potency + Toxin 0 on Extreme + Over-Realm Backlash)
  const pillCheck = canUsePill(player, item, { inCombat: false });
  if (!pillCheck.ok) {
    return { ctx: input, message: pillCheck.reason ?? 'Chưa thể dùng đan dược này lúc này.', ok: false };
  }

  // Stage 11.4: Strict breakthrough aid pill path (no stacking, flat %, 0 toxin, 0 backlash, 0 cooldown, 0 EXP/stats)
  if (isBreakthroughAidPill(item)) {
    const bonusPct = Math.max(0, Math.round(c.breakthroughBonus ?? 0));
    if (bonusPct <= 0) {
      return { ctx: input, message: `${item.name} không có hiệu ứng trợ đột phá hợp lệ.`, ok: false };
    }
    const qResBreak = consumePillQuality(player, itemId, chosenQuality);
    player = qResBreak.player;
    player.pendingBreakthroughPill = {
      itemId,
      name: item.name,
      bonusPct,
      usedAtDay: input.world.day,
    };
    player.breakthroughBonus = bonusPct;
    player = removeItemFromInventory(player, itemId, 1);
    const qualityNote = ` [${getItemGradeQualityBadge(item, qResBreak.quality)}]`;
    const msg = `Sử dụng ${item.name}${qualityNote}: +${bonusPct}% tỷ lệ đột phá cho lần đột phá kế tiếp (0 độc tố, không cộng dồn, không tác dụng phụ).`;
    const logs = addLog(input.logs, input.world.day, 'tu_luyen', msg);
    return { ctx: { ...input, player, logs }, message: msg, ok: true };
  }

  const pillPolicy = checkCultivationPillPolicy(player, item);
  if (!pillPolicy.ok) {
    return { ctx: input, message: pillPolicy.warning ?? 'Chưa thể dùng đan dược này lúc này.', ok: false };
  }

  const qRes = consumePillQuality(player, itemId, chosenQuality);
  player = qRes.player;
  const potencyMult = getEffectivePillPotencyMult(item, qRes.quality);
  const curToxin = player.pillToxin ?? 0;
  const toxinEfficiency = curToxin >= 55 ? 0.8 : 1;
  const pillEffMult = getPillEfficiencyMultiplier(player);
  const effMult = potencyMult * toxinEfficiency * pillEffMult;

  // Check Phase 5 pill cooldown / stackGroup BEFORE consuming pill or adding toxin
  let p5Notes: string[] = [];
  if (item.pillMeta) {
    const p5Res = applyPhase5PillMeta(player, item, effMult);
    if (!p5Res.ok) {
      return { ctx: input, message: p5Res.error ?? 'Chưa thể dùng đan dược này.', ok: false };
    }
    player = p5Res.player;
    p5Notes = p5Res.notes;
  }

  const eff = getEffectiveStats(player);
  const parts: string[] = [...p5Notes];
  if (item.consumable?.exp && player.bottleneck && pillPolicy.warning) {
    parts.push('Đang chạm bình cảnh: linh lực từ đan tu vi chỉ hấp thụ tối đa 15%.');
  }
  if (c.hp) {
    const val = Math.round(c.hp * effMult);
    player.stats.hp = Math.min(eff.maxHp, player.stats.hp + val);
    parts.push(`+${val} HP`);
  }
  if (c.mp) {
    const val = Math.round(c.mp * effMult);
    player.stats.mp = Math.min(eff.maxMp, player.stats.mp + val);
    parts.push(`+${val} Linh lực`);
  }
  if (c.exp) {
    const val = Math.round(c.exp * effMult * pillPolicy.expCapFactor);
    const expRes = grantPlayerExp(player, val);
    player = expRes.player;
    parts.push(`+${expRes.gained} Tu vi`);
  }
  if (c.lifespan) {
    const val = Math.max(1, Math.round(c.lifespan * potencyMult));
    player.lifespan += val;
    player.lifespanBonus = (player.lifespanBonus ?? 0) + val;
    parts.push(`+${val} năm thọ nguyên`);
  }
  if (c.breakthroughBonus) {
    const val = Math.round(c.breakthroughBonus * potencyMult);
    player.breakthroughBonus = Math.min(45, player.breakthroughBonus + val);
    parts.push(`+${val}% đột phá`);
  }
  if (c.healInjury && player.injuryLevel > 0) {
    player.injuryLevel = Math.max(0, player.injuryLevel - 1);
    parts.push('giảm thương thế');
  }

  let logs = input.logs;
  if (isDetoxPill(item)) {
    if (!item.pillMeta?.detoxAmount) {
      const detox = Math.round(30 * potencyMult);
      player.pillToxin = Math.max(0, curToxin - detox);
      parts.push(`-${detox} đan độc`);
    }
  } else if (isFoundationGuardPill(item)) {
    const stabGain = Math.round(14 * potencyMult);
    player.foundationStability = Math.min(100, (player.foundationStability ?? 85) + stabGain);
    player.mindset = Math.min(100, (player.mindset ?? 75) + 6);
    parts.push(`+${stabGain} ổn định căn cơ`);
  } else if (item.category === 'dan_duoc') {
    const furnace = getActiveFurnace(player);
    const toxinGain = computePillToxinGain(player, item, qRes.quality, furnace?.toxinReducePct ?? 0);
    if (toxinGain > 0) {
      player.pillToxin = Math.min(100, curToxin + toxinGain);
      parts.push(`+${toxinGain} đan độc`);
    } else {
      parts.push('+0 đan độc');
    }
  }

  // Over-realm (+1) backlash triggers even if pill quality is Extreme (cuc_pham)
  let backlashTriggerHd = false;
  if (pillCheck.isOverRealm && item.category === 'dan_duoc') {
    const backlash = getPillBacklash(player, item);
    if (backlash.severity !== 'none') {
      const applied = applyPillBacklashEffects(player, backlash, eff.maxHp, eff.maxMp, null);
      player = applied.player;
      backlashTriggerHd = applied.triggerHeartDemonCheck;
      if (applied.note) {
        parts.push(applied.note);
      }
    }
  }

  player = removeItemFromInventory(player, itemId, 1);

  if (backlashTriggerHd || (player.pillToxin ?? 0) >= PILL_BACKLASH_CONFIG.toxinThresholds.heartDemonRisk) {
    const hd = maybeTriggerHeartDemon(player, input.world, logs, 'dan_doc');
    player = hd.player;
    logs = hd.logs;
  }

  const qualityNote = item.category === 'dan_duoc' ? ` [${getItemGradeQualityBadge(item, qRes.quality)}]` : '';
  const msg = `Sử dụng ${item.name}${qualityNote}: ${parts.join(', ')}.${toxinEfficiency < 1 ? ' (Đan độc cao làm giảm 20% dược hiệu)' : ''}`;
  logs = addLog(logs, input.world.day, 'tu_luyen', msg);
  return { ctx: { ...input, player, logs }, message: msg, ok: true };
}

export function buyItem(
  input: SimContext,
  itemId: string,
  customPrice?: number,
  qty = 1
): { ctx: SimContext; message: string; ok: boolean } {
  if (!Number.isInteger(qty) || qty <= 0) {
    return { ctx: input, message: 'Số lượng mua không hợp lệ.', ok: false };
  }
  const item = ITEM_MAP[itemId];
  if (!item) return { ctx: input, message: 'Vật phẩm không hợp lệ.', ok: false };
  if (isItemSectExclusive(item)) {
    return {
      ctx: input,
      message: `${item.name} là truyền thừa độc quyền của ${item.exclusiveSectName ?? 'tông môn'}, không bày bán tại cửa hàng thành thị.`,
      ok: false,
    };
  }
  const realmCheck = canPurchaseItemByRealm(input.player.realmIndex, item);
  if (!realmCheck.ok) {
    if (item.sellOnly || item.isFoundationTreasure) {
      return {
        ctx: input,
        message: `${item.name} là kỳ vật độc quyền không bày bán tại cửa hàng.`,
        ok: false,
      };
    }
    const reqName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
    return {
      ctx: input,
      message: realmCheck.isPillException
        ? `Tu vi chưa đủ để mua đan dược ${item.name} (cần tối đa vượt +1 đại cảnh giới, đan dược thuộc ${reqName}).`
        : `Tu vi chưa đủ để mua ${item.name} (cần đạt tối thiểu ${reqName}; chỉ đan dược được mua vượt +1 cảnh giới).`,
      ok: false,
    };
  }
  const playerSect = input.player.sectId ? SECT_MAP[input.player.sectId] : undefined;
  const atSectHub = Boolean(
    playerSect &&
      (input.world.locationId === (playerSect.headquartersLocationId || playerSect.locationId) ||
        (playerSect.recruitmentLocationIds ?? []).includes(input.world.locationId))
  );
  const sectShopDisc = atSectHub
    ? Math.min(25, playerSect?.benefitsDetail?.shopDiscountPct ?? 12) / 100
    : 0;
  const talentShopDisc = Math.min(15, TALENT_MAP[input.player.talentId]?.shopDiscountPct ?? 0) / 100;
  const totalShopDisc = Math.min(0.32, sectShopDisc + talentShopDisc);
  const unitPrice = Math.max(1, Math.round((customPrice ?? item.price) * (1 - totalShopDisc)));
  const totalPrice = unitPrice * qty;
  if (input.player.spiritStones < totalPrice) {
    return { ctx: input, message: `Không đủ linh thạch (cần ${totalPrice}).`, ok: false };
  }
  let player = { ...input.player, spiritStones: input.player.spiritStones - totalPrice };
  const shopLocName = LOCATION_MAP[input.world.locationId]?.name;
  player = addItemToInventory(player, itemId, qty, {
    sourceType: 'shop',
    sourceLabel: shopLocName ? `Phường thị ${shopLocName}` : 'Thương điếm',
    detail: `Giá ${unitPrice} LT`,
    locationName: shopLocName,
    day: input.world.day,
  });
  const logs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Mua ${item.name} x${qty} với giá ${totalPrice} linh thạch.`
  );
  return { ctx: { ...input, player, logs }, message: `Đã mua ${item.name} x${qty}.`, ok: true };
}

export function buyFromNpc(
  input: SimContext,
  npcId: string,
  itemId: string,
  qty = 1
): { ctx: SimContext; message: string; ok: boolean } {
  if (!Number.isInteger(qty) || qty <= 0) {
    return { ctx: input, message: 'Số lượng mua không hợp lệ.', ok: false };
  }
  const npcIdx = input.npcs.findIndex((n) => n.id === npcId);
  if (npcIdx < 0) return { ctx: input, message: 'Không tìm thấy tu sĩ.', ok: false };

  const targetNpc = input.npcs[npcIdx];
  if (!targetNpc.alive) {
    return { ctx: input, message: `${targetNpc.name} đã qua đời.`, ok: false };
  }
  if (targetNpc.locationId !== input.world.locationId) {
    const locName = LOCATION_MAP[targetNpc.locationId]?.name ?? 'nơi khác';
    return {
      ctx: input,
      message: `${targetNpc.name} đang ở ${locName}. Hãy di chuyển tới đó để giao dịch.`,
      ok: false,
    };
  }

  const item = ITEM_MAP[itemId];
  if (!item) return { ctx: input, message: 'Vật phẩm không hợp lệ.', ok: false };
  if (isItemSectExclusive(item)) {
    return {
      ctx: input,
      message: `${item.name} là truyền thừa độc quyền của ${item.exclusiveSectName ?? 'tông môn'}, không thể giao dịch tự do.`,
      ok: false,
    };
  }

  const realmCheck = canPurchaseItemByRealm(input.player.realmIndex, item);
  if (!realmCheck.ok) {
    if (item.sellOnly || item.isFoundationTreasure) {
      return { ctx: input, message: `${item.name} là kỳ vật độc quyền không thể giao dịch.`, ok: false };
    }
    const reqName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
    return {
      ctx: input,
      message: realmCheck.isPillException
        ? `Tu vi chưa đủ để mua đan dược ${item.name} (chỉ vượt tối đa +1 đại cảnh giới, đan dược thuộc ${reqName}).`
        : `Tu vi chưa đủ để mua ${item.name} (cần đạt tối thiểu ${reqName}; chỉ đan dược được mua vượt +1 cảnh giới).`,
      ok: false,
    };
  }

  const stockIdx = targetNpc.forSale.findIndex((fs) => fs.itemId === itemId);
  if (stockIdx < 0) {
    return { ctx: input, message: `${targetNpc.name} không còn bán ${item.name}.`, ok: false };
  }

  const stockEntry = targetNpc.forSale[stockIdx];
  if (stockEntry.qty <= 0 || stockEntry.qty < qty) {
    return {
      ctx: input,
      message: `${targetNpc.name} chỉ còn ${Math.max(0, stockEntry.qty)} ${item.name}.`,
      ok: false,
    };
  }

  const unitPrice = Math.max(1, Math.round(stockEntry.price));
  const totalPrice = unitPrice * qty;
  if (input.player.spiritStones < totalPrice) {
    return {
      ctx: input,
      message: `Không đủ linh thạch (cần ${totalPrice}, hiện có ${input.player.spiritStones}).`,
      ok: false,
    };
  }

  // Atomic commit: update player stones/inventory, NPC stones/stock/memory, and logs together
  let player = { ...input.player, spiritStones: input.player.spiritStones - totalPrice };
  player = addItemToInventory(player, itemId, qty, {
    sourceType: 'npc_trade',
    sourceLabel: `Mua từ ${targetNpc.name}`,
    detail: `Giá ${unitPrice} LT`,
    locationName: LOCATION_MAP[input.world.locationId]?.name,
    day: input.world.day,
  });

  const nextForSale = targetNpc.forSale
    .map((fs, i) => (i === stockIdx ? { ...fs, qty: fs.qty - qty } : { ...fs }))
    .filter((fs) => fs.qty > 0);

  const updatedNpc: NpcState = {
    ...targetNpc,
    spiritStones: targetNpc.spiritStones + totalPrice,
    forSale: nextForSale,
    memories: [
      { day: input.world.day, text: `Đã bán ${item.name} x${qty} cho ${player.name} (${totalPrice} LT).` },
      ...targetNpc.memories,
    ].slice(0, 8),
  };

  const npcs = [...input.npcs];
  npcs[npcIdx] = updatedNpc;

  const msg = `Giao dịch thành công với ${targetNpc.name}: mua ${item.name} x${qty} (-${totalPrice} linh thạch).`;
  const logs = addLog(input.logs, input.world.day, 'nhan_mach', msg);
  return { ctx: { ...input, player, npcs, logs }, message: msg, ok: true };
}

export function sellItem(
  input: SimContext,
  itemId: string,
  qty = 1
): { ctx: SimContext; message: string; ok: boolean } {
  if (!Number.isInteger(qty) || qty <= 0) {
    return { ctx: input, message: 'Số lượng bán không hợp lệ.', ok: false };
  }
  const item = ITEM_MAP[itemId];
  const owned = countItem(input.player, itemId);
  if (!item || owned < qty) {
    return { ctx: input, message: 'Không đủ số lượng để bán.', ok: false };
  }
  if (isQuestLockedItem(item)) {
    return { ctx: input, message: `${item.name} là vật phẩm nhiệm vụ quan trọng, không thể bán.`, ok: false };
  }
  const equippedCopies = countEquippedCopies(input.player, itemId);
  if (owned - equippedCopies < qty) {
    return {
      ctx: input,
      message: `${item.name} đang được trang bị (${equippedCopies} món). Hãy tháo ra trước khi bán.`,
      ok: false,
    };
  }
  let player = input.player;
  let value = 0;
  if (item.category === 'dan_duoc') {
    for (let i = 0; i < qty; i += 1) {
      const qRes = consumePillQuality(player, itemId);
      player = qRes.player;
      const qMeta = ITEM_QUALITY_META[qRes.quality] ?? ITEM_QUALITY_META.trung_pham;
      const unitMult = Math.min(1.4, qMeta.priceMult);
      value += Math.max(1, Math.floor(getEffectiveItemPrice(item) * SHOP_SELL_MULT * unitMult));
    }
  } else {
    value = Math.max(1, Math.floor(getEffectiveItemPrice(item) * SHOP_SELL_MULT)) * qty;
  }
  player = removeItemFromInventory(player, itemId, qty);
  player.spiritStones += value;

  // Unequip if player sold their last copy of an equipped item or active furnace
  if (countItem(player, itemId) <= 0) {
    if (item.equipSlot && player.equipped[item.equipSlot] === itemId) {
      player = {
        ...player,
        equipped: { ...player.equipped, [item.equipSlot]: undefined },
      };
      player = clampPlayerVitals(player);
    }
    if (player.ownedFurnaceId === itemId) {
      player = { ...player, ownedFurnaceId: null };
    }
  }

  const logs = addLog(input.logs, input.world.day, 'the_gioi', `Bán ${item.name} x${qty}, thu về ${value} linh thạch.`);
  return { ctx: { ...input, player, logs }, message: `Đã bán ${item.name} x${qty} (+${value} linh thạch).`, ok: true };
}

// NPC Interactions
export function interactNpc(
  input: SimContext,
  npcId: string,
  action: 'talk' | 'gift' | 'dao_discussion'
): { ctx: SimContext; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG };
  }
  const idx = input.npcs.findIndex((n) => n.id === npcId);
  if (idx < 0) return { ctx: input, message: 'Không tìm thấy nhân vật.' };
  const npc = { ...input.npcs[idx], memories: [...input.npcs[idx].memories] };
  if (!npc.alive) return { ctx: input, message: `${npc.name} đã qua đời.` };
  if (npc.locationId !== input.world.locationId) {
    const locName = LOCATION_MAP[npc.locationId]?.name ?? 'nơi khác';
    return {
      ctx: input,
      message: `${npc.name} đang ở ${locName}. Hãy di chuyển tới đó để tương tác.`,
    };
  }

  let player = { ...input.player, stats: { ...input.player.stats } };
  let message = '';
  const npcAlign: 'Chính đạo' | 'Trung lập' | 'Ma đạo' =
    npc.faction.includes('Ma') || npc.faction.includes('U Minh')
      ? 'Ma đạo'
      : npc.faction.includes('Thanh Vân') || npc.faction.includes('Lâm')
        ? 'Chính đạo'
        : 'Trung lập';
  const karmaBias = getKarmaRelationBiasForAlignment(player.karma, npcAlign);

  if (action === 'talk') {
    const gain = Math.max(1, 5 + Math.floor(Math.random() * 6) + Math.round(karmaBias * 0.6));
    npc.relation = Math.min(100, npc.relation + gain);
    const kNote = karmaBias > 0 ? ' (Nhân quả hợp đạo)' : karmaBias < 0 ? ' (Đạo tâm bất đồng)' : '';
    message = `Ngươi trò chuyện cùng ${npc.name} về tình hình ${LOCATION_MAP[npc.locationId]?.name ?? 'tu chân giới'}. Quan hệ +${gain}${kNote}.`;
    npc.memories = [{ day: input.world.day, text: `Đã đàm đạo vui vẻ cùng ${player.name}.` }, ...npc.memories].slice(0, 8);
  } else if (action === 'gift') {
    const cost = 35;
    if (player.spiritStones < cost) {
      return { ctx: input, message: `Cần ${cost} linh thạch để chuẩn bị lễ vật.` };
    }
    player.spiritStones -= cost;
    const gain = Math.max(5, 14 + Math.floor(Math.random() * 8) + karmaBias);
    npc.relation = Math.min(100, npc.relation + gain);
    npc.spiritStones += cost;
    message = `Tặng lễ vật trị giá ${cost} linh thạch cho ${npc.name}. Quan hệ +${gain}!`;
    npc.memories = [{ day: input.world.day, text: `Nhận lễ vật từ ${player.name}.` }, ...npc.memories].slice(0, 8);
  } else if (action === 'dao_discussion') {
    if (npc.relation < 10) {
      return { ctx: input, message: `${npc.name} chưa đủ tin tưởng để cùng ngươi luận đạo (cần quan hệ >= 10).` };
    }
    const expGain = Math.round((25 + npc.realmIndex * 55) * (1 + player.stats.comprehension * 0.02));
    const expRes = grantPlayerExp(player, expGain);
    player = expRes.player;
    npc.relation = Math.min(100, npc.relation + 6);
    message = `Luận đạo cùng ${npc.name}, thu hoạch lớn: +${expRes.gained} tu vi và +6 quan hệ!`;
    npc.memories = [{ day: input.world.day, text: `Luận đạo tương đắc cùng ${player.name}.` }, ...npc.memories].slice(0, 8);
  }

  const npcs = [...input.npcs];
  npcs[idx] = npc;
  const relDelta =
    action === 'talk'
      ? { affection: 5, trust: 3 }
      : action === 'gift'
        ? { affection: 12, trust: 8, favor: 8, interest: 5 }
        : { affection: 5, trust: 6, respect: 8 };
  const syncedRel = adjustNpcRelationshipDimensions(player, npcs, npcId, relDelta, { day: input.world.day });
  const logs = addLog(input.logs, input.world.day, 'nhan_mach', message);
  const adv = advanceTime({ ...input, player: syncedRel.player, npcs: syncedRel.npcs, logs }, 2, { suppressEvents: true });
  return { ctx: adv.ctx, message };
}

export function startNpcCombat(
  input: SimContext,
  npcId: string,
  isSpar: boolean
): { ok: boolean; combat?: CombatState; message?: string } {
  const npc = input.npcs.find((n) => n.id === npcId);
  if (!npc) return { ok: false, message: 'Không tìm thấy tu sĩ.' };
  if (!npc.alive) return { ok: false, message: `${npc.name} đã qua đời.` };
  if (npc.locationId !== input.world.locationId) {
    const locName = LOCATION_MAP[npc.locationId]?.name ?? 'nơi khác';
    return {
      ok: false,
      message: `${npc.name} đang ở ${locName}. Hãy di chuyển tới đó để khiêu chiến.`,
    };
  }
  return { ok: true, combat: initNpcCombat(input.player, npc, isSpar) };
}

// Sect & Faction
export interface CanJoinSectResult {
  ok: boolean;
  atValidLocation: boolean;
  requiredLocations: string[];
  blockKind?:
    | 'not_found'
    | 'non_sect'
    | 'same_sect'
    | 'already_in_sect'
    | 'banned'
    | 'cooldown'
    | 'location'
    | 'realm'
    | 'aptitude'
    | 'stones';
  reason?: string;
}

export function canJoinSect(
  player: PlayerState,
  sect: SectDef | undefined,
  world: WorldState
): CanJoinSectResult {
  if (!sect) {
    return {
      ok: false,
      atValidLocation: false,
      requiredLocations: [],
      blockKind: 'not_found',
      reason: 'Tông môn không tồn tại.',
    };
  }
  const reqLocs = Array.from(
    new Set(
      [sect.headquartersLocationId || sect.locationId, ...(sect.recruitmentLocationIds ?? [])].filter(
        Boolean
      )
    )
  );
  const atValidLocation = reqLocs.includes(world.locationId);

  if (sect.isNonSectFaction) {
    return {
      ok: false,
      atValidLocation,
      requiredLocations: reqLocs,
      blockKind: 'non_sect',
      reason: 'Đây là thế lực phi tông môn (thành chủ phủ / gia tộc / thương hội), không thể bái nhập như tông môn.',
    };
  }
  if (player.sectId === sect.id) {
    return {
      ok: false,
      atValidLocation,
      requiredLocations: reqLocs,
      blockKind: 'same_sect',
      reason: 'Ngươi đã là thành viên tông môn này.',
    };
  }
  if (player.sectId) {
    return {
      ok: false,
      atValidLocation,
      requiredLocations: reqLocs,
      blockKind: 'already_in_sect',
      reason: 'Ngươi đang thuộc một tông môn khác. Hãy rời tông môn hiện tại trước khi xin gia nhập.',
    };
  }
  if ((player.bannedFromSects ?? []).includes(sect.id)) {
    return {
      ok: false,
      atValidLocation,
      requiredLocations: reqLocs,
      blockKind: 'banned',
      reason: 'Ngươi đã bị tông môn này vĩnh viễn trục xuất khỏi sơn môn, không thể bái nhập lại.',
    };
  }
  const banUntil = player.sectBanUntilDay?.[sect.id] ?? 0;
  if (banUntil > world.day) {
    return {
      ok: false,
      atValidLocation,
      requiredLocations: reqLocs,
      blockKind: 'cooldown',
      reason: `Đang trong thời gian kiêng kỵ gia nhập lại (còn ${banUntil - world.day} ngày).`,
    };
  }
  if (!atValidLocation) {
    return {
      ok: false,
      atValidLocation: false,
      requiredLocations: reqLocs,
      blockKind: 'location',
      reason: 'Bạn cần đến trụ sở hoặc khu vực tuyển nhận của tông môn để xin gia nhập.',
    };
  }
  if (player.realmIndex < sect.joinMinRealm) {
    const reqName = REALMS[sect.joinMinRealm]?.name ?? `Cảnh giới ${sect.joinMinRealm}`;
    return {
      ok: false,
      atValidLocation: true,
      requiredLocations: reqLocs,
      blockKind: 'realm',
      reason: `Chưa đạt yêu cầu cảnh giới (${reqName}) để gia nhập ${sect.name}.`,
    };
  }
  const reqApt = sect.aptitudeRequirement ?? 0;
  const curApt = player.rootAptitude?.score ?? 50;
  if (reqApt > 0 && curApt < reqApt) {
    return {
      ok: false,
      atValidLocation: true,
      requiredLocations: reqLocs,
      blockKind: 'aptitude',
      reason: `Căn cơ linh căn (${curApt}/100) chưa đạt ngưỡng tối thiểu (${reqApt}/100) của ${sect.name}.`,
    };
  }
  const entryStones = sect.entryCost?.spiritStones ?? 0;
  if (entryStones > 0 && player.spiritStones < entryStones) {
    return {
      ok: false,
      atValidLocation: true,
      requiredLocations: reqLocs,
      blockKind: 'stones',
      reason: `Không đủ ${entryStones} linh thạch nộp lễ nhập môn.`,
    };
  }
  return {
    ok: true,
    atValidLocation: true,
    requiredLocations: reqLocs,
  };
}

export function joinSect(
  input: SimContext,
  sectId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const sect = SECT_MAP[sectId];
  const check = canJoinSect(input.player, sect, input.world);
  if (!check.ok || !sect) {
    return { ctx: input, ok: false, message: check.reason ?? 'Không thể gia nhập tông môn này.' };
  }
  const entryStones = sect.entryCost?.spiritStones ?? 0;
  const prevRel = input.player.factionRelations?.[sectId] ?? 0;
  const prevRewarded = Array.isArray(input.player.sectStarterRewardedIds)
    ? input.player.sectStarterRewardedIds
    : [];
  const shouldGrantStarter = !prevRewarded.includes(sectId);
  let player: PlayerState = {
    ...input.player,
    spiritStones: Math.max(0, input.player.spiritStones - entryStones),
    sectId,
    sectRank: 0,
    sectContrib: Math.max(input.player.sectContrib, 20),
    sectJoinedDay: input.world.day,
    sectStarterRewardedIds: shouldGrantStarter ? [...prevRewarded, sectId] : prevRewarded,
    factionRelations: {
      ...(input.player.factionRelations ?? {}),
      [sectId]: Math.min(100, prevRel + 10),
    },
  };

  const locName = LOCATION_MAP[input.world.locationId]?.name ?? 'sơn môn';
  let starterNote = '';
  if (shouldGrantStarter) {
    const starterPieces = [
      ...getSectStarterPieceIds(sectId),
      ...FOUNDATIONAL_PHAM_COMPLEMENT_IDS,
    ].filter((id) => Boolean(ITEM_MAP[id]));
    const rootElements = SPIRIT_ROOT_MAP[player.spiritRootId]?.elements;
    const starterManualId = getSectStarterManualIdForElements(rootElements);
    const manualItem = ITEM_MAP[starterManualId];

    for (const eqId of starterPieces) {
      player = addItemToInventory(player, eqId, 1, {
        sourceType: 'quest',
        sourceLabel: `Lễ nhập môn · ${sect.name}`,
        detail: 'Trang bị nhập môn Phàm cấp (phát duy nhất 1 lần)',
        locationName: locName,
        day: input.world.day,
      });
    }
    if (manualItem) {
      player = addItemToInventory(player, starterManualId, 1, {
        sourceType: 'quest',
        sourceLabel: `Lễ nhập môn · ${sect.name}`,
        detail: 'Công pháp Ngũ Hành cơ bản (phát duy nhất 1 lần)',
        locationName: locName,
        day: input.world.day,
      });
    }
    starterNote = ` Nhận lễ nhập môn: bộ trang bị Phàm cấp 12 vị trí${manualItem ? ` và ${manualItem.name}` : ''}.`;
  } else {
    starterNote = ' (Đã từng nhận lễ nhập môn tông môn này, không phát lại.)';
  }

  const feeNote = entryStones > 0 ? ` (nộp lễ nhập môn ${entryStones} linh thạch)` : '';
  const logs = addLog(
    input.logs,
    input.world.day,
    'tong_mon',
    `Tại ${locName}, chính thức bái nhập ${sect.name}, trở thành ${sect.ranks[0]}${feeNote}.${starterNote}`
  );
  return {
    ctx: { ...input, player, logs },
    ok: true,
    message: `Đã gia nhập ${sect.name}!${starterNote}`,
  };
}

export interface LeaveSectPreview {
  canLeave: boolean;
  sectId: string | null;
  sectName: string;
  mode: 'peaceful' | 'defection' | 'expel';
  rank: number;
  rankTitle: string;
  tenureDays: number;
  activeSectQuests: number;
  resourceDebt: number;
  contribLost: number;
  relationDelta: number;
  allyRelationPenalty: number;
  reputationDelta: number;
  rejoinCooldownDays: number;
  permanentBan: boolean;
  bountyAdded: number;
  keepsPersonalGear: true;
  summaryLines: string[];
}

export function getLeaveSectPreview(
  player: PlayerState,
  world: WorldState,
  quests: QuestState[] = [],
  mode: 'peaceful' | 'defection' | 'expel' = 'peaceful'
): LeaveSectPreview {
  if (!player.sectId || !SECT_MAP[player.sectId]) {
    return {
      canLeave: false,
      sectId: null,
      sectName: '',
      mode,
      rank: 0,
      rankTitle: '',
      tenureDays: 0,
      activeSectQuests: 0,
      resourceDebt: 0,
      contribLost: 0,
      relationDelta: 0,
      allyRelationPenalty: 0,
      reputationDelta: 0,
      rejoinCooldownDays: 0,
      permanentBan: false,
      bountyAdded: 0,
      keepsPersonalGear: true,
      summaryLines: ['Bạn hiện chưa gia nhập tông môn nào.'],
    };
  }
  const sect = SECT_MAP[player.sectId];
  const rank = Math.max(0, player.sectRank ?? 0);
  const rankTitle = sect.ranks[rank] ?? `Cấp ${rank + 1}`;
  const tenureDays = Math.max(0, world.day - (player.sectJoinedDay ?? 1));
  const activeSectQuests = quests.filter(
    (q) => q.status === 'active' && (q.questId.includes('sect') || q.questId.includes('tong_mon'))
  ).length;
  const resourceDebt = Math.max(0, player.sectResourceDebt ?? 0);
  const priorLeavesFromSame = (player.sectLeaveHistory ?? []).filter((h) => h.sectId === sect.id).length;
  const tierBaseCooldown = sect.tier === 'dai_tong' ? 45 : sect.tier === 'trung_tong' ? 30 : 20;
  const isHighRank = rank >= 2;
  const isDefectionOrExpel = mode === 'defection' || mode === 'expel';

  const contribLost = Math.max(0, player.sectContrib ?? 0);
  const rejoinCooldownDays = isDefectionOrExpel
    ? 9999
    : tierBaseCooldown + rank * 15 + activeSectQuests * 10;
  const permanentBan = isDefectionOrExpel || priorLeavesFromSame >= 1;
  const relationDelta = isDefectionOrExpel
    ? -(45 + rank * 12 + activeSectQuests * 10 + (mode === 'expel' ? 20 : 0))
    : -(15 + rank * 6 + activeSectQuests * 8 + (resourceDebt > 0 ? 10 : 0));
  const allyRelationPenalty = isDefectionOrExpel ? -20 : rank >= 2 ? -10 : -5;
  const reputationDelta = isDefectionOrExpel ? -(55 + rank * 15) : -(8 + rank * 7);
  const bountyAdded = isDefectionOrExpel
    ? (rank + 1) * 180 + (sect.tier === 'dai_tong' ? 300 : 120)
    : 0;

  const summaryLines = [
    `Tịch thu toàn bộ ${contribLost} điểm cống hiến tông môn.`,
    `Hảo cảm với ${sect.name} giảm ${Math.abs(relationDelta)} điểm; các tông đồng minh giảm ${Math.abs(allyRelationPenalty)} điểm.`,
    `Thanh danh giảm ${Math.abs(reputationDelta)} điểm${activeSectQuests > 0 ? ` (có ${activeSectQuests} nhiệm vụ tông môn đang dở)` : ''}.`,
    permanentBan
      ? `Bị cấm bái nhập lại ${sect.name} vĩnh viễn${bountyAdded > 0 ? ` & chịu lệnh truy nã trị giá ${bountyAdded} LT` : ''}.`
      : `Không thể xin gia nhập lại ${sect.name} trong ${rejoinCooldownDays} ngày.`,
    'Bảo toàn 100% trang bị, pháp bảo, đan dược và tài sản cá nhân bạn đang sở hữu hợp pháp.',
  ];

  return {
    canLeave: true,
    sectId: sect.id,
    sectName: sect.name,
    mode,
    rank,
    rankTitle,
    tenureDays,
    activeSectQuests,
    resourceDebt,
    contribLost,
    relationDelta,
    allyRelationPenalty,
    reputationDelta,
    rejoinCooldownDays,
    permanentBan,
    bountyAdded,
    keepsPersonalGear: true,
    summaryLines,
  };
}

export function leaveSect(
  input: SimContext,
  mode: 'peaceful' | 'defection' = 'peaceful'
): { ctx: SimContext; ok: boolean; preview: LeaveSectPreview; message: string } {
  const preview = getLeaveSectPreview(input.player, input.world, input.quests, mode);
  if (!preview.canLeave || !preview.sectId) {
    return { ctx: input, ok: false, preview, message: 'Ngươi chưa gia nhập tông môn nào.' };
  }
  const sect = SECT_MAP[preview.sectId];
  const nextRelations = { ...(input.player.factionRelations ?? {}) };
  nextRelations[preview.sectId] = Math.max(-100, (nextRelations[preview.sectId] ?? 0) + preview.relationDelta);
  for (const allyId of sect?.allies ?? []) {
    nextRelations[allyId] = Math.max(-100, (nextRelations[allyId] ?? 0) + preview.allyRelationPenalty);
  }

  const nextBanned = preview.permanentBan
    ? Array.from(new Set([...(input.player.bannedFromSects ?? []), preview.sectId]))
    : [...(input.player.bannedFromSects ?? [])];
  const nextBetrayed =
    mode === 'defection'
      ? Array.from(new Set([...(input.player.betrayedSects ?? []), preview.sectId]))
      : [...(input.player.betrayedSects ?? [])];
  const nextBanUntil = {
    ...(input.player.sectBanUntilDay ?? {}),
    [preview.sectId]: input.world.day + preview.rejoinCooldownDays,
  };
  const penaltySummary = `-${preview.contribLost} cống hiến, ${preview.relationDelta} hảo cảm${preview.permanentBan ? ', cấm tái nhập vĩnh viễn' : `, khóa ${preview.rejoinCooldownDays} ngày`}`;

  const player: PlayerState = {
    ...input.player,
    sectId: null,
    sectRank: 0,
    sectContrib: 0,
    sectJoinedDay: null,
    sectResourceDebt: 0,
    reputation: Math.max(-500, input.player.reputation + preview.reputationDelta),
    factionRelations: nextRelations,
    bannedFromSects: nextBanned,
    betrayedSects: nextBetrayed,
    sectBanUntilDay: nextBanUntil,
    sectWantedBounty: (input.player.sectWantedBounty ?? 0) + preview.bountyAdded,
    sectLeaveHistory: [
      {
        sectId: preview.sectId,
        sectName: preview.sectName,
        day: input.world.day,
        reason: 'leave' as const,
        rank: preview.rank,
        penaltySummary,
      },
      ...(input.player.sectLeaveHistory ?? []),
    ].slice(0, 30),
  };

  const actionLabel = mode === 'defection' ? 'Phản xuất sơn môn' : 'Xin rời tông môn';
  const msg = `${actionLabel} ${preview.sectName} (${preview.rankTitle}): ${penaltySummary}. Trang bị cá nhân được giữ nguyên vẹn.`;
  const logs = addLog(input.logs, input.world.day, 'tong_mon', msg);
  return { ctx: { ...input, player, logs }, ok: true, preview, message: msg };
}

export function expelFromSect(
  input: SimContext,
  reason = 'Vi phạm môn quy nghiêm trọng'
): { ctx: SimContext; ok: boolean; preview: LeaveSectPreview; message: string } {
  const preview = getLeaveSectPreview(input.player, input.world, input.quests, 'expel');
  if (!preview.canLeave || !preview.sectId) {
    return { ctx: input, ok: false, preview, message: 'Ngươi hiện không thuộc tông môn nào.' };
  }
  const sect = SECT_MAP[preview.sectId];
  const nextRelations = { ...(input.player.factionRelations ?? {}) };
  nextRelations[preview.sectId] = Math.max(-100, (nextRelations[preview.sectId] ?? 0) + preview.relationDelta);
  for (const allyId of sect?.allies ?? []) {
    nextRelations[allyId] = Math.max(-100, (nextRelations[allyId] ?? 0) + preview.allyRelationPenalty);
  }
  const penaltySummary = `Trục xuất (${reason}): -${preview.contribLost} cống hiến, ${preview.relationDelta} hảo cảm, cấm tái nhập vĩnh viễn`;

  const player: PlayerState = {
    ...input.player,
    sectId: null,
    sectRank: 0,
    sectContrib: 0,
    sectJoinedDay: null,
    sectResourceDebt: 0,
    reputation: Math.max(-500, input.player.reputation + preview.reputationDelta),
    factionRelations: nextRelations,
    bannedFromSects: Array.from(new Set([...(input.player.bannedFromSects ?? []), preview.sectId])),
    betrayedSects: Array.from(new Set([...(input.player.betrayedSects ?? []), preview.sectId])),
    sectBanUntilDay: {
      ...(input.player.sectBanUntilDay ?? {}),
      [preview.sectId]: input.world.day + preview.rejoinCooldownDays,
    },
    sectWantedBounty: (input.player.sectWantedBounty ?? 0) + preview.bountyAdded,
    sectLeaveHistory: [
      {
        sectId: preview.sectId,
        sectName: preview.sectName,
        day: input.world.day,
        reason: 'expel' as const,
        rank: preview.rank,
        penaltySummary,
      },
      ...(input.player.sectLeaveHistory ?? []),
    ].slice(0, 30),
  };

  const msg = `Bị ${preview.sectName} trục xuất khỏi sơn môn (${reason}). ${penaltySummary}.`;
  const logs = addLog(input.logs, input.world.day, 'tong_mon', msg);
  return { ctx: { ...input, player, logs }, ok: true, preview, message: msg };
}

export function doSectMission(input: SimContext): { ctx: SimContext; message: string } {
  if (isPlayerInSeclusion(input.player)) return { ctx: input, message: SECLUSION_LOCK_MSG };
  if (!input.player.sectId) return { ctx: input, message: 'Ngươi chưa gia nhập tông môn nào.' };
  const sect = SECT_MAP[input.player.sectId];
  const contrib = 30 + input.player.sectRank * 15 + Math.floor(Math.random() * 20);
  const stones = 28 + input.player.realmIndex * 35;
  const player = {
    ...input.player,
    sectContrib: input.player.sectContrib + contrib,
    spiritStones: input.player.spiritStones + stones,
    reputation: input.player.reputation + 8,
  };
  const msg = `Hoàn thành nhiệm vụ ${sect.name}: +${contrib} cống hiến, +${stones} linh thạch.`;
  const logs = addLog(input.logs, input.world.day, 'tong_mon', msg);
  const adv = advanceTime({ ...input, player, logs }, 8, { suppressEvents: true });
  const nextCtx = dispatchQuestEvent(adv.ctx, { kind: 'sect_mission', sectId: input.player.sectId ?? undefined });
  return { ctx: nextCtx, message: msg };
}

export function promoteSectRank(input: SimContext): { ctx: SimContext; message: string } {
  if (!input.player.sectId) return { ctx: input, message: 'Chưa gia nhập tông môn.' };
  const sect = SECT_MAP[input.player.sectId];
  const nextRank = input.player.sectRank + 1;
  if (nextRank >= sect.ranks.length) return { ctx: input, message: 'Ngươi đã ở địa vị tối cao trong tông môn.' };
  const reqContrib = sect.rankReqContrib[nextRank] ?? 0;
  const reqRealm = sect.rankReqRealms?.[nextRank] ?? 0;
  const missing: string[] = [];
  if (input.player.realmIndex < reqRealm) {
    const realmName = REALMS[reqRealm]?.name ?? `Cảnh giới ${reqRealm}`;
    missing.push(`cảnh giới tối thiểu ${realmName}`);
  }
  if (input.player.sectContrib < reqContrib) {
    missing.push(`${reqContrib} điểm cống hiến (hiện có ${input.player.sectContrib})`);
  }
  if (missing.length > 0) {
    return {
      ctx: input,
      message: `Chưa đủ điều kiện thăng lên ${sect.ranks[nextRank]}: cần ${missing.join(' và ')}.`,
    };
  }
  const player = { ...input.player, sectRank: nextRank, reputation: input.player.reputation + 50 };
  const msg = `Thăng chức thành công lên ${sect.ranks[nextRank]} của ${sect.name}!`;
  const logs = addLog(input.logs, input.world.day, 'tong_mon', msg);
  return { ctx: { ...input, player, logs }, message: msg };
}

export function foundFaction(input: SimContext, name: string): { ctx: SimContext; message: string } {
  if (input.player.factionName) return { ctx: input, message: 'Ngươi đã có thế lực riêng.' };
  if (input.player.realmIndex < 1) {
    return { ctx: input, message: 'Cần đạt Trúc Cơ trở lên mới đủ uy vọng khai tông lập phái.' };
  }
  if (input.player.spiritStones < 300) {
    return { ctx: input, message: 'Cần 300 linh thạch để lập động phủ và chiêu mộ nhân lực.' };
  }
  const cleanName = name.trim() || `${input.player.name} Các`;
  const player = {
    ...input.player,
    spiritStones: input.player.spiritStones - 300,
    factionName: cleanName,
    factionLevel: 1,
    factionReputation: 50,
  };
  const msg = `Khai tông lập phái! Thế lực "${cleanName}" chính thức thành lập tại tu chân giới!`;
  const logs = addLog(input.logs, input.world.day, 'tong_mon', msg);
  const world = syncPlayerFactionIntoWorld(player, input.world, { initialResources: 100 });
  return { ctx: { ...input, player, world, logs }, message: msg };
}

export function recruitDisciple(input: SimContext): { ctx: SimContext; message: string } {
  if (!input.player.factionName) return { ctx: input, message: 'Cần thành lập thế lực trước.' };
  const cost = 100 + input.player.disciples.length * 40;
  if (input.player.spiritStones < cost) {
    return { ctx: input, message: `Cần ${cost} linh thạch để chiêu mộ đệ tử.` };
  }
  const surnames = ['Lý', 'Trương', 'Lưu', 'Hoàng', 'Dương', 'Chu', 'Tô', 'Vân', 'Mộ'];
  const given = ['Minh', 'An', 'Phong', 'Tuyết', 'Nhi', 'Thần', 'Vũ', 'Thanh', 'Lâm', 'Hà'];
  const roots = ['Tam Linh Căn', 'Song Linh Căn', 'Hỏa Thiên Linh Căn', 'Mộc Linh Căn'];
  const disciple: Disciple = createDetailedDisciple(
    `${surnames[Math.floor(Math.random() * surnames.length)]} ${given[Math.floor(Math.random() * given.length)]}`,
    Math.random() < 0.5 ? 'Nam' : 'Nữ',
    roots[Math.floor(Math.random() * roots.length)],
    0,
    1 + Math.floor(Math.random() * 3)
  );
  const player = {
    ...input.player,
    spiritStones: input.player.spiritStones - cost,
    disciples: [...input.player.disciples, disciple],
    discipleLogs: [
      { day: input.world.day, text: `Thu nhận đệ tử ${disciple.name} (${disciple.spiritRoot} · ${disciple.talent}).` },
      ...(input.player.discipleLogs ?? []),
    ].slice(0, 40),
  };
  const world = syncPlayerFactionIntoWorld(player, input.world, { manpowerDelta: 3 });
  const msg = `Chiêu mộ thành công đệ tử ${disciple.name} (${disciple.spiritRoot} · ${disciple.talent}).`;
  const logs = addLog(input.logs, input.world.day, 'tong_mon', msg);
  return { ctx: { ...input, player, world, logs }, message: msg };
}

export function acceptQuestAction(
  input: SimContext,
  questId: string
): { ctx: SimContext; ok: boolean; message: string } {
  return acceptQuestCore(input, questId, addLog);
}

export function claimQuestReward(
  input: SimContext,
  questId: string
): { ctx: SimContext; ok?: boolean; message: string } {
  const res = claimQuestRewardCore(input, questId, {
    grantExp: grantPlayerExp,
    addItem: addItemToInventory,
    addLog,
  });
  return { ctx: res.ctx, ok: res.ok, message: res.message };
}

export function setTrackedQuestAction(input: SimContext, questId: string | null): SimContext {
  return {
    ...input,
    player: setTrackedQuestCore(input.player, input.world.day, questId),
  };
}

export function toggleMainStoryPausedAction(input: SimContext, paused: boolean): SimContext {
  const nextPlayer = setMainStoryPausedCore(input.player, input.world.day, paused);
  const synced = syncAllQuests(nextPlayer, input.world, input.npcs, input.quests);
  const msg = paused
    ? 'Đã tạm hoãn tự động kích hoạt cốt truyện chính để tự do tu luyện sandbox.'
    : 'Đã tiếp tục tuyến cốt truyện chính.';
  return {
    ...input,
    player: synced.player,
    quests: synced.quests,
    logs: addLog(input.logs, input.world.day, 'the_gioi', msg),
  };
}

// Random Events Engine
export function rollRandomEvent(ctx: SimContext): ActiveEventModal {
  const pool = filterEligibleWorldEvents(ctx.player, ctx.world, ctx.world.locationId);
  const ev = pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_EVENTS[0];
  const result: ActiveEventModal = {
    eventId: ev.id,
    title: ev.title,
    category: ev.category,
    description: ev.description,
    choices: ev.choices.map((c) => ({ ...c })),
  };
  if (ev.category === 'dau_gia') {
    const candidates = ITEMS.filter(
      (i) => !isItemSectExclusive(i) && i.price <= Math.max(250, ctx.player.spiritStones * 1.4) && i.price >= 90
    );
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? ITEM_MAP.truc_co_dan;
    result.auctionItem = { itemId: chosen.id, price: Math.round(chosen.price * 0.85) };
    result.description = `Bảo vật áp trục hôm nay là "${chosen.name}" (giá khởi điểm ${result.auctionItem.price} linh thạch, thấp hơn thị giá).`;
  }
  return result;
}

export function resolveEventChoice(
  input: SimContext,
  event: ActiveEventModal,
  choiceId: string
): { ctx: SimContext; message: string; startEnemyId?: string } {
  let player = ensureWorld5DPlayerFields({ ...input.player, stats: { ...input.player.stats } });
  let world = { ...input.world };
  let logs = input.logs;
  let message = 'Sự kiện đã kết thúc.';

  const evDef = RANDOM_EVENTS.find((e) => e.id === event.eventId);
  const stampEventHistory = (p: PlayerState): PlayerState => {
    const completed = evDef?.oneTime
      ? (p.completedEventIds ?? []).includes(event.eventId)
        ? p.completedEventIds ?? []
        : [...(p.completedEventIds ?? []), event.eventId]
      : p.completedEventIds ?? [];
    return {
      ...p,
      completedEventIds: completed,
      eventCooldowns: { ...(p.eventCooldowns ?? {}), [event.eventId]: world.day },
      locationEventLastDay: { ...(p.locationEventLastDay ?? {}), [world.locationId]: world.day },
    };
  };

  if (event.eventId.startsWith('w5_ev_')) {
    const extRes = resolveWorldEvent5D(player, world, logs, event, choiceId, addItemToInventory);
    if (extRes.handled) {
      const finalPlayer = stampEventHistory(extRes.player);
      const finalLogs = addLog(extRes.logs, extRes.world.day, 'su_kien', `[${event.title}] ${extRes.message}`);
      return {
        ctx: dispatchQuestEvent(
          { ...input, player: finalPlayer, world: extRes.world, logs: finalLogs },
          { kind: 'world_event', eventId: event.eventId }
        ),
        message: extRes.message,
        startEnemyId: extRes.startEnemyId,
      };
    }
  }

  const legacyEventSource: ItemAcquisitionSource = {
    sourceType: 'event',
    sourceLabel: event.title,
    locationName: LOCATION_MAP[world.locationId]?.name,
    day: world.day,
  };

  if (event.eventId === 'ev_dong_phu') {
    if (choiceId === 'break_in') {
      if (Math.random() < 0.65 + player.stats.luck * 0.008) {
        const stones = 65 + player.realmIndex * 90;
        player.spiritStones += stones;
        player = addItemToInventory(player, player.realmIndex === 0 ? 'tu_khi_dan' : 'bo_huyet_dan', 2, legacyEventSource);
        message = `Phá cấm chế thành công! Thu được ${stones} linh thạch và 2 viên đan dược quý.`;
      } else {
        const eff = getEffectiveStats(player);
        const dmg = Math.round(eff.maxHp * 0.22);
        player.stats.hp = Math.max(1, Math.min(eff.maxHp, player.stats.hp) - dmg);
        player.injuryLevel = Math.min(3, player.injuryLevel + 1);
        message = `Cấm chế phản phệ! Mất ${dmg} HP và bị thương nhẹ.`;
      }
    } else if (choiceId === 'study') {
      player.stats.comprehension += 1;
      const expRes = grantPlayerExp(player, 45 + player.realmIndex * 70);
      player = expRes.player;
      message = `Tham ngộ cổ trận: Ngộ tính +1, Tu vi +${expRes.gained}.`;
    } else {
      message = 'Ngươi thận trọng rời khỏi động phủ cổ xưa.';
    }
  } else if (event.eventId === 'ev_tu_si_bi_an') {
    if (choiceId === 'buy') {
      if (player.spiritStones < 80) {
        message = 'Ngươi không đủ 80 linh thạch nên đành bỏ lỡ.';
      } else {
        player.spiritStones -= 80;
        if (Math.random() < 0.62) {
          player = addItemToInventory(player, 'sach_thanh_van_kiem', 1, legacyEventSource);
          message = 'May mắn! Miếng ngọc giản chứa truyền thừa Thanh Vân Kiếm Quyết!';
        } else {
          player = addItemToInventory(player, 'tu_khi_dan', 1, legacyEventSource);
          message = 'Ngọc giản đã mờ chữ, nhưng lão giả để lại một viên Tụ Khí Đan coi như bồi thường.';
        }
      }
    } else if (choiceId === 'talk') {
      const expRes = grantPlayerExp(player, 35 + player.realmIndex * 50);
      player = expRes.player;
      message = `Vài câu điểm hóa khiến tâm cảnh rộng mở, nhận ${expRes.gained} tu vi.`;
    } else {
      message = 'Ngươi cảnh giác cáo từ lão giả.';
    }
  } else if (event.eventId === 'ev_dau_gia') {
    if (choiceId === 'bid' && event.auctionItem) {
      if (player.spiritStones < event.auctionItem.price) {
        message = `Không đủ ${event.auctionItem.price} linh thạch để đấu giá.`;
      } else {
        player.spiritStones -= event.auctionItem.price;
        player = addItemToInventory(player, event.auctionItem.itemId, 1, {
          sourceType: 'auction',
          sourceLabel: event.title,
          detail: `Giá ${event.auctionItem.price} LT`,
          locationName: LOCATION_MAP[world.locationId]?.name,
          day: world.day,
        });
        message = `Chúc mừng! Ngươi đã đấu giá thành công ${ITEM_MAP[event.auctionItem.itemId]?.name}!`;
      }
    } else {
      player.stats.luck += 1;
      message = 'Quan sát thế cục đấu giá, kiến văn tăng tiến (Khí vận +1).';
    }
  } else if (event.eventId === 'ev_yeu_thu_tap_kich') {
    if (choiceId === 'fight') {
      const loc = LOCATION_MAP[world.locationId] ?? LOCATIONS[0];
      const enemyId = loc.enemyIds[Math.floor(Math.random() * loc.enemyIds.length)] ?? 'hoa_xa';
      return {
        ctx: { ...input, logs: addLog(input.logs, world.day, 'su_kien', 'Quyết định nghênh chiến yêu thú tập kích!') },
        message: 'Bắt đầu giao chiến!',
        startEnemyId: enemyId,
      };
    } else {
      player.stats.mp = Math.max(0, player.stats.mp - 20);
      message = 'Vận dụng thân pháp thoát khỏi móng vuốt yêu thú (tiêu hao 20 linh lực).';
    }
  } else if (event.eventId === 'ev_tranh_doat_linh_duoc') {
    if (choiceId === 'seize') {
      player = addItemToInventory(player, 'xich_linh_chi', 1, legacyEventSource);
      player.spiritStones += 40;
      const kr = recordKarma(player, world, logs, -8, 'Cưỡng đoạt linh dược của tán tu');
      player = kr.player;
      world = kr.world;
      logs = kr.logs;
      message = 'Khí thế áp đảo khiến đối thủ rút lui, đoạt được Xích Linh Chi và 40 linh thạch (Nhân quả -8)!';
    } else if (choiceId === 'share') {
      player = addItemToInventory(player, 'thanh_tam_thao', 2, legacyEventSource);
      const kr = recordKarma(player, world, logs, 8, 'Hòa khí chia đôi linh dược');
      player = kr.player;
      world = kr.world;
      logs = kr.logs;
      message = 'Hòa khí chia đôi linh dược, nhận Thanh Tâm Thảo x2 (Nhân quả +8).';
    } else {
      message = 'Tránh một trận tranh đấu vô ích.';
    }
  } else if (event.eventId === 'ev_bi_canh_mo') {
    world = ensureWorldSecretRealms(world, input.npcs);
    world.secretRealmOpenDays = Math.max(world.secretRealmOpenDays, 90);
    world.secretRealmCooldown = 0;
    if (world.secretRealms?.sr_huyen_am) {
      world.secretRealms = {
        ...world.secretRealms,
        sr_huyen_am: {
          ...world.secretRealms.sr_huyen_am,
          openDaysLeft: Math.max(world.secretRealms.sr_huyen_am.openDaysLeft, 90),
          cooldownDaysLeft: 0,
          sessionCount: Math.max(1, world.secretRealms.sr_huyen_am.sessionCount),
        },
      };
    }
    if (choiceId === 'prepare') {
      const expRes = grantPlayerExp(player, 30 + player.realmIndex * 50);
      player = expRes.player;
      message = `Huyền Âm Bí Cảnh đã mở! Ngươi lĩnh ngộ trước khi lên đường (+${expRes.gained} tu vi).`;
    } else {
      message = 'Huyền Âm Bí Cảnh đã mở trong 90 ngày.';
    }
  } else if (event.eventId === 'ev_dai_chien') {
    world.sectWarActive = true;
    if (choiceId === 'support') {
      if (player.spiritStones >= 60) {
        player.spiritStones -= 60;
        player.reputation += 35;
        player.sectContrib += 55;
        const kr = recordKarma(player, world, logs, 8, 'Ủng hộ tiền tuyến trấn thủ linh mạch');
        player = kr.player;
        world = kr.world;
        logs = kr.logs;
        message = 'Đóng góp 60 linh thạch: Danh vọng +35, Cống hiến tông môn +55 (Nhân quả +8).';
      } else {
        message = 'Không đủ linh thạch để đóng góp.';
      }
    } else {
      player = addItemToInventory(player, 'tinh_thiet', 2, legacyEventSource);
      player = addItemToInventory(player, 'yeu_dan_1', 1, legacyEventSource);
      message = 'Thu nhặt được Huyền Tinh Thiết x2 và Yêu Đan Hạ Phẩm x1 ngoài rìa chiến trường.';
    }
  } else if (event.eventId === 'ev_thien_tai') {
    if (choiceId === 'meditate') {
      const expRes = grantPlayerExp(player, 60 + player.realmIndex * 110);
      player = expRes.player;
      player.stats.comprehension += 1;
      message = `Dị tượng nhập tâm! Tu vi +${expRes.gained}, Ngộ tính +1.`;
    } else {
      player.stats.spiritSense += 3;
      const eff = getEffectiveStats(player);
      player.stats.mp = eff.maxMp;
      message = 'Thần thức +3 và hồi đầy linh lực.';
    }
  } else if (event.eventId === 'ev_di_tich') {
    if (choiceId === 'touch') {
      if (Math.random() < 0.7) {
        player.stats.comprehension += 2;
        player.stats.spiritSense += 5;
        message = 'Đạo văn thượng cổ rót vào thức hải! Ngộ tính +2, Thần thức +5!';
      } else {
        const eff = getEffectiveStats(player);
        const dmg = Math.round(eff.maxHp * 0.25);
        player.stats.hp = Math.max(1, Math.min(eff.maxHp, player.stats.hp) - dmg);
        message = `Tàn niệm thái cổ chấn thương thức hải (-${dmg} HP).`;
      }
    } else {
      player = addItemToInventory(player, player.realmIndex >= 2 ? 'loi_kim' : 'han_ngoc', 1, legacyEventSource);
      message = `Thu được khoáng thạch quý ${player.realmIndex >= 2 ? 'Tử Lôi Tinh Kim' : 'Băng Phách Hàn Ngọc'}.`;
    }
  }

  player = stampEventHistory(player);
  logs = addLog(logs, world.day, 'su_kien', `[${event.title}] ${message}`);
  return {
    ctx: dispatchQuestEvent(
      { ...input, player, world, logs },
      { kind: 'world_event', eventId: event.eventId }
    ),
    message,
  };
}

// =========================================================================
// TURN-BASED COMBAT ENGINE (with realm suppression, AI, status effects)
// =========================================================================

function getRealmSuppressionMult(attackerRealm: number, defenderRealm: number): number {
  const diff = attackerRealm - defenderRealm;
  if (diff === 0) return 1;
  if (diff > 0) return Math.min(3.5, 1 + diff * 0.42);
  return Math.max(0.28, 1 + diff * 0.24);
}

function getEnemyIntent(ai: EnemyDef['aiStyle'], skills: SkillDef[], mp: number): string {
  const usable = skills.filter((s) => s.mpCost <= mp);
  const pick =
    ai === 'guardian' && usable.some((s) => s.type === 'defense') && Math.random() < 0.35
      ? usable.find((s) => s.type === 'defense')!
      : usable[usable.length > 1 && Math.random() < 0.48 ? 1 : 0] ?? skills[0];
  return pick.name;
}

export function getFleeChance(combat: CombatState, player: PlayerState): number {
  const eff = getEffectiveStats(player);
  const raw =
    52 +
    (eff.spd - combat.enemySpd) * 1.4 -
    (combat.enemyRealmIndex - player.realmIndex) * 16 +
    Math.min(40, combat.fleeBonus);
  return Math.max(12, Math.min(95, Math.round(raw)));
}

export function initEnemyCombat(player: PlayerState, enemyId: string): CombatState {
  const def = ENEMY_MAP[enemyId] ?? ENEMIES[0];
  const eff = getEffectiveStats(player);
  const playerFirst = eff.spd >= def.baseSpd - 2;
  const senseEdge = getCombatSpiritSenseEdge(eff.spiritSense, def.realmIndex);
  const baseState: CombatState = {
    enemyId: def.id,
    enemyName: def.name,
    enemyTitle: def.title,
    enemyRealmIndex: def.realmIndex,
    enemyStage: def.stage,
    enemyElement: def.element,
    enemyHp: def.baseHp,
    enemyMaxHp: def.baseHp,
    enemyMp: def.baseMp,
    enemyMaxMp: def.baseMp,
    enemyAtk: def.baseAtk,
    enemyDef: def.baseDef,
    enemySpd: def.baseSpd,
    enemyAi: def.aiStyle,
    enemySkills: def.skills,
    enemyIntent: getEnemyIntent(def.aiStyle, def.skills, def.baseMp),
    enemyStatuses: [],
    playerStatuses: [],
    turn: 1,
    isPlayerTurn: playerFirst,
    finished: false,
    fleeBonus: 0,
    hitSeq: 0,
    enemyWeaknessRevealed: senseEdge.weaknessRevealed,
    spiritSenseAdvantage: senseEdge.advantage,
    logs: [
      {
        turn: 1,
        actor: 'system',
        text: `Chạm trán ${def.name} (${getFullRealmName(def.realmIndex, def.stage)})!${
          playerFirst ? '' : ' Đối phương thân pháp nhanh hơn, giành quyền xuất thủ trước!'
        } ${senseEdge.weaknessRevealed ? '[Thần thức đã nhìn thấu sơ hở địch thủ]' : ''}`,
        kind: 'system',
      },
    ],
    enemyElements: def.elements && def.elements.length > 0 ? [...def.elements] : [def.element],
    enemyPhysDef: def.baseDef,
    enemyMagDef: Math.round(def.baseDef * 0.9),
    enemyMagAtk: Math.round(def.baseAtk * 1.05),
    enemyResMap: def.elementResMap ? { ...def.elementResMap } : {},
    enemyImmunities: def.immunities ? [...def.immunities] : [],
    playerCooldowns: {},
    enemyCooldowns: {},
    isBossFight: Boolean(def.isBoss),
    bossPhase: 1,
    bossMaxSummons: def.isBoss ? 1 : 0,
    bossSummonedCount: 0,
  };
  baseState.enemyUnits = buildInitialEnemyUnits(baseState);
  baseState.selectedEnemyTargetId = 'enemy';
  return initializeCompanionsForCombat(baseState, player, eff.spd);
}

export function initNpcCombat(player: PlayerState, npc: NpcState, isSpar: boolean): CombatState {
  const tech = TECHNIQUE_MAP[npc.techniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const rMult = REALMS[npc.realmIndex].powerMultiplier;
  const hp = Math.round(rMult * (160 + npc.stage * 28));
  const atk = Math.round(rMult * (20 + npc.stage * 4.5));
  const def = Math.round(rMult * (13 + npc.stage * 2.8));
  const spd = Math.round(12 + npc.realmIndex * 18 + npc.stage * 2);
  const eff = getEffectiveStats(player);
  const playerFirst = eff.spd >= spd;
  const senseEdge = getCombatSpiritSenseEdge(eff.spiritSense, npc.realmIndex);
  const baseState: CombatState = {
    npcId: npc.id,
    enemyName: npc.name,
    enemyTitle: isSpar ? `Tỷ thí · ${npc.title}` : npc.title,
    enemyRealmIndex: npc.realmIndex,
    enemyStage: npc.stage,
    enemyElement: tech.element,
    enemyHp: hp,
    enemyMaxHp: hp,
    enemyMp: Math.round(rMult * 95),
    enemyMaxMp: Math.round(rMult * 95),
    enemyAtk: atk,
    enemyDef: def,
    enemySpd: spd,
    enemyAi: 'balanced',
    enemySkills: tech.skills,
    enemyIntent: tech.skills[0].name,
    enemyStatuses: [],
    playerStatuses: [],
    turn: 1,
    isPlayerTurn: playerFirst,
    isSpar,
    finished: false,
    fleeBonus: 0,
    hitSeq: 0,
    enemyWeaknessRevealed: senseEdge.weaknessRevealed,
    spiritSenseAdvantage: senseEdge.advantage,
    logs: [
      {
        turn: 1,
        actor: 'system',
        text: `${
          isSpar
            ? `Tỷ thí cùng ${npc.name} (${getFullRealmName(npc.realmIndex, npc.stage)})!`
            : `Khai chiến sinh tử cùng ${npc.name}!`
        }${playerFirst ? '' : ' Đối phương thân pháp nhanh hơn, giành quyền xuất thủ trước!'}${
          senseEdge.weaknessRevealed ? ' [Thần thức bắt bài khí tức đối thủ]' : ''
        }`,
        kind: 'system',
      },
    ],
    enemyElements: [tech.element],
    enemyPhysDef: def,
    enemyMagDef: Math.round(def * 0.92),
    enemyMagAtk: Math.round(atk * 1.06),
    playerCooldowns: {},
    enemyCooldowns: {},
  };
  baseState.enemyUnits = buildInitialEnemyUnits(baseState);
  baseState.selectedEnemyTargetId = 'enemy';
  return initializeCompanionsForCombat(baseState, player, eff.spd);
}

export function initTribulationCombat(player: PlayerState): CombatState {
  const targetRealmIndex = Math.min(9, player.realmIndex + 1);
  const targetRealm = REALMS[targetRealmIndex] ?? REALMS[player.realmIndex];
  const waves = Math.max(1, getTribulationWavesForTargetRealm(targetRealmIndex));
  const rMult = Math.max(REALMS[player.realmIndex].powerMultiplier, targetRealm.powerMultiplier * 0.65);
  const eff = getEffectiveStats(player);
  const mit = getTribulationMitigation(player, eff);
  const hp = Math.round(rMult * 220 + eff.maxHp * 0.65);
  const baseState: CombatState = {
    enemyName: `Thiên Kiếp · ${targetRealm.name}`,
    enemyTitle: `Lôi kiếp đạo thứ 1/${waves}`,
    enemyRealmIndex: targetRealmIndex,
    enemyStage: 9,
    enemyElement: 'Lôi',
    enemyHp: hp,
    enemyMaxHp: hp,
    enemyMp: 9999,
    enemyMaxMp: 9999,
    enemyAtk: Math.round(eff.atk * 0.92 + rMult * 18),
    enemyDef: Math.round(eff.def * 0.72),
    enemySpd: eff.spd,
    enemyAi: 'aggressive',
    enemySkills: [
      { id: 'tk_1', name: 'Thiên Lôi Giáng Phạt', type: 'spell', mpCost: 0, powerMult: 1.15, description: 'Lôi phạt từ cửu thiên.' },
      { id: 'tk_2', name: 'Tử Tiêu Diệt Đạo Lôi', type: 'spell', mpCost: 0, powerMult: 1.48, description: 'Đạo lôi kinh khủng.' },
    ],
    enemyIntent: 'Thiên Lôi Giáng Phạt',
    enemyStatuses: [],
    playerStatuses: [],
    turn: 1,
    isPlayerTurn: true,
    isTribulation: true,
    tribulationWave: 1,
    tribulationTotalWaves: waves,
    finished: false,
    fleeBonus: 0,
    hitSeq: 0,
    logs: [
      {
        turn: 1,
        actor: 'system',
        text: `Đạo thiên kiếp thứ 1/${waves} giáng lâm! Kháng thiên kiếp hiện tại: ${mit.totalResistPct}% (đã áp dụng giảm dần — Pháp bảo ${mit.gearResistPct}%, Trận pháp ${mit.formationResistPct}%, Thần thức ${mit.senseResistPct}%).`,
        kind: 'system',
      },
    ],
    enemyElements: ['Lôi'],
    enemyPhysDef: Math.round(eff.def * 0.72),
    enemyMagDef: Math.round(eff.def * 0.72),
    enemyMagAtk: Math.round(eff.atk * 0.92 + rMult * 18),
    playerCooldowns: {},
    enemyCooldowns: {},
  };
  baseState.enemyUnits = buildInitialEnemyUnits(baseState);
  baseState.selectedEnemyTargetId = 'enemy';
  return initializeCompanionsForCombat(baseState, player, eff.spd);
}

function upsertStatus(
  list: StatusEffect[],
  s: StatusEffect,
  opts?: { statusResPct?: number; skipResist?: boolean }
): StatusEffect[] {
  return applyStatusEffect(list, s, opts).next;
}

export function executePlayerCombatAction(
  combatIn: CombatState,
  playerIn: PlayerState,
  action:
    | { kind: 'skill'; skill: SkillDef; targetId?: string }
    | { kind: 'basic_attack'; targetId?: string }
    | { kind: 'defend' }
    | { kind: 'counter' }
    | { kind: 'cleanse' }
    | { kind: 'item'; itemId: string }
    | { kind: 'flee' }
    | { kind: 'surrender' },
  currentDay = 1
): { combat: CombatState; player: PlayerState } {
  // Strict turn & finished guard to prevent duplicate clicks or acting during enemy turn
  if (combatIn.finished || !combatIn.isPlayerTurn) {
    return { combat: combatIn, player: playerIn };
  }
  let combat: CombatState = {
    ...combatIn,
    enemyStatuses: [...combatIn.enemyStatuses],
    playerStatuses: [...combatIn.playerStatuses],
    playerCooldowns: { ...(combatIn.playerCooldowns ?? {}) },
    enemyUnits: combatIn.enemyUnits
      ? combatIn.enemyUnits.map((u) =>
          u.uid === 'enemy' && u.hp !== combatIn.enemyHp
            ? { ...u, hp: combatIn.enemyHp, defeated: combatIn.enemyHp <= 0, statuses: [...combatIn.enemyStatuses] }
            : { ...u, statuses: [...u.statuses] }
        )
      : undefined,
    logs: [...combatIn.logs],
    lastHit: undefined,
    lastHitCrit: false,
    lastElementRelation: undefined,
    lastElementMult: undefined,
  };
  let player = clampPlayerVitals(playerIn);
  const eff = getEffectiveStats(player);
  const ext = getExtendedStats(player);
  const derived = computeCombatDerivedStats(player, eff, ext, combat.playerStatuses);
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const talent = TALENT_MAP[player.talentId];

  // Clear single-turn stances at start of player's new turn
  combat.playerDefending = false;
  combat.playerCounterStance = false;

  // Map universal tactical shortcuts onto SkillDef cleanly
  const resolvedSkill: SkillDef | null =
    action.kind === 'skill'
      ? action.skill
      : action.kind === 'basic_attack'
        ? BASIC_ATTACK_SKILL
        : action.kind === 'defend'
          ? DEFEND_SKILL
          : action.kind === 'counter'
            ? COUNTER_SKILL
            : action.kind === 'cleanse'
              ? CLEANSE_SKILL
              : null;
  const requestedTargetId =
    action.kind === 'skill' || action.kind === 'basic_attack' ? action.targetId : undefined;

  // Flee / Surrender
  if (action.kind === 'flee') {
    if (combat.isTribulation) {
      combat.logs.push({ turn: combat.turn, actor: 'system', text: 'Không thể bỏ chạy trước Thiên Kiếp!', kind: 'system' });
      return { combat, player };
    }
    if (combat.playerStatuses.some((s) => s.id === 'root' && s.turns > 0)) {
      combat.logs.push({ turn: combat.turn, actor: 'system', text: 'Ngươi đang bị [Trói buộc], không thể rút lui!', kind: 'debuff' });
      return { combat, player };
    }
    const chance = getFleeChance(combat, player);
    if (Math.random() * 100 <= chance) {
      combat.finished = true;
      combat.result = 'flee';
      combat.fleeBonus = 0;
      combat.summaryText = `Ngươi thi triển độn pháp thoát khỏi trận chiến an toàn (tỷ lệ ${chance}%).`;
      combat.logs.push({ turn: combat.turn, actor: 'player', text: combat.summaryText, kind: 'system' });
      return { combat, player };
    }
    combat.logs.push({
      turn: combat.turn,
      actor: 'player',
      text: `Bỏ chạy thất bại (tỷ lệ ${chance}%)! Kẻ địch lập tức đuổi đánh!`,
      kind: 'system',
    });
    if ((combat.companions?.length ?? 0) > 0 || (combat.enemyUnits?.length ?? 0) > 1) {
      combat = advanceTurnOrder(combat, player);
    } else {
      combat.isPlayerTurn = false;
      combat.activeTurnActor = 'enemy';
    }
    return { combat, player };
  }

  if (action.kind === 'surrender') {
    combat.finished = true;
    combat.result = 'surrender';
    combat.fleeBonus = 0;
    if (combat.isTribulation) {
      // Single atomic penalty is applied inside finalizeCombatOutcome -> applyNonLethalTribulationFailure
      combat.summaryText = 'Ngươi thu liễm khí tức chủ động bỏ kiếp, đang kết toán phản phệ...';
    } else if (combat.isSpar) {
      combat.summaryText = 'Ngươi chắp tay nhận thua trong trận tỷ thí.';
    } else {
      const loss = Math.round(player.spiritStones * 0.25);
      player.spiritStones = Math.max(0, player.spiritStones - loss);
      player.stats.hp = Math.max(1, Math.round(eff.maxHp * 0.3));
      combat.summaryText = `Ngươi giao nộp ${loss} linh thạch để bảo toàn tính mạng.`;
    }
    combat.logs.push({ turn: combat.turn, actor: 'player', text: combat.summaryText, kind: 'system' });
    return { combat, player };
  }

  // Validate action BEFORE consuming items/MP, ticking statuses or decrementing cooldowns
  if (action.kind === 'item') {
    const item = ITEM_MAP[action.itemId];
    if (!item || countItem(player, action.itemId) <= 0) {
      return { combat: combatIn, player: playerIn };
    }
    const itemVal = validateCombatItemUsage(player, combat, item);
    if (!itemVal.ok) {
      if (item.consumable?.fleeBonus && combat.isTribulation && !item.consumable?.mp && !item.consumable?.shield) {
        combat.logs.push({ turn: combat.turn, actor: 'system', text: 'Không thể dùng độn phù trước Thiên Kiếp!', kind: 'system' });
        return { combat, player };
      }
      return { combat: combatIn, player: playerIn };
    }
  } else if (resolvedSkill) {
    const baseMpCost = resolvedSkill.mpCost > 0 ? getSkillMpCost(player, resolvedSkill) : 0;
    const parentTech = findSkillParentTechnique(player, resolvedSkill);
    const castCheck = canCastTechnique(player, combat, resolvedSkill, baseMpCost, parentTech);
    if (!castCheck.ok) {
      // Reject cleanly without consuming turn, MP, cooldown, or clearing player stances
      return { combat: combatIn, player: playerIn };
    }
  }

  // Decrement player cooldowns cleanly at start of a valid turn
  combat.playerCooldowns = decrementCooldownMap(combat.playerCooldowns);

  // Player status ticks (handles 13 debuffs + 9 buffs + flat HP/MP regen)
  const pTick = processTurnStartStatuses(
    combat.playerStatuses,
    eff.maxHp,
    eff.maxMp,
    player.name,
    combat.turn,
    combat.logs,
    { hpRegenFlat: derived.hpRegen, mpRegenFlat: derived.mpRegen }
  );
  combat.playerStatuses = pTick.next;
  combat.logs = pTick.logs;
  player.stats.hp = Math.max(0, Math.min(eff.maxHp, player.stats.hp + pTick.hpDelta));
  if (pTick.mpDelta > 0) {
    player.stats.mp = Math.min(eff.maxMp, player.stats.mp + pTick.mpDelta);
  }
  if (player.stats.hp <= 0) {
    const defCheck = canActivateDefiance(player, combat, eff.maxHp, { isFatalTick: true });
    if (defCheck.allowed) {
      const saved = applyDefianceEmergency(player, combat, { day: 1, locationId: 'pham_nhan_thanh' } as WorldState, [], eff.maxHp, { isFatalTick: true });
      if (saved.ok) {
        player = clampPlayerVitals(saved.player);
        combat = saved.combat;
      } else {
        combat.fleeBonus = 0;
        return finishCombatLoss(combat, player);
      }
    } else {
      if (combat.isBossFight || combat.isTribulation || combat.enemyRealmIndex >= player.realmIndex + 1) {
        combat.logs.push({
          turn: combat.turn,
          actor: 'system',
          text: `Không thể kích hoạt Nghịch Thiên: ${defCheck.reason ?? 'không đủ điều kiện.'}`,
          kind: 'system',
        });
      }
      combat.fleeBonus = 0;
      return finishCombatLoss(combat, player);
    }
  }

  if (pTick.stunned || pTick.frozen || pTick.paralyzedSkip) {
    const ccName = pTick.frozen ? 'Đóng băng' : pTick.stunned ? 'Choáng' : 'Tê liệt';
    combat.logs.push({ turn: combat.turn, actor: 'player', text: `Ngươi đang bị [${ccName}], mất lượt này!`, kind: 'debuff' });
    if ((combat.companions?.length ?? 0) > 0 || (combat.enemyUnits?.length ?? 0) > 1) {
      combat = advanceTurnOrder(combat, player);
    } else {
      combat.isPlayerTurn = false;
      combat.activeTurnActor = 'enemy';
    }
    return { combat, player };
  }

  // Action execution
  if (action.kind === 'item') {
    const item = ITEM_MAP[action.itemId]!;
    const c = item.consumable ?? {};

    if (item.category === 'dan_duoc') {
      const qRes = consumePillQuality(player, action.itemId);
      player = removeItemFromInventory(qRes.player, action.itemId, 1);
      const furnace = getActiveFurnace(player);
      const pillRes = applyCombatPillEffects(player, combat, item, {
        maxHp: eff.maxHp,
        maxMp: eff.maxMp,
        usedQuality: qRes.quality,
        potencyMult: getEffectivePillPotencyMult(item, qRes.quality),
        pillEffMult: getPillEfficiencyMultiplier(player),
        furnaceToxinReducePct: furnace?.toxinReducePct ?? 0,
        healBanned: pTick.healBanned,
        heavyWounded: pTick.heavyWounded,
      });
      player = pillRes.player;
      combat = pillRes.combat;
    } else {
      const tCheck = item.category === 'phu_luc' ? canActivateTalisman(player, combat, item) : null;
      if (tCheck && tCheck.mpCost > 0) {
        player.stats.mp = Math.max(0, player.stats.mp - tCheck.mpCost);
        combat.logs.push({
          turn: combat.turn,
          actor: 'player',
          text: `Dẫn động phù lục vượt +1 cảnh giới ${item.name} (-${tCheck.mpCost} MP).`,
          kind: 'system',
        });
      }
      player = removeItemFromInventory(player, action.itemId, 1);

      if (c.hp) {
        const healed = pTick.healBanned ? 0 : pTick.heavyWounded ? Math.round(c.hp * 0.5) : c.hp;
        if (healed > 0) {
          player.stats.hp = Math.min(eff.maxHp, player.stats.hp + healed);
          combat.hitSeq += 1;
          combat.lastHit = { target: 'player', amount: healed, text: `+${healed}`, key: combat.hitSeq, element: 'Mộc', attacker: 'player' };
          combat.logs.push({ turn: combat.turn, actor: 'player', text: `Dùng ${item.name}, hồi ${healed} Sinh mệnh.`, kind: 'heal' });
        } else {
          combat.logs.push({ turn: combat.turn, actor: 'player', text: `Bị [Cấm hồi phục], ${item.name} không thể hồi HP!`, kind: 'debuff' });
        }
      }
      if (c.mp) {
        player.stats.mp = Math.min(eff.maxMp, player.stats.mp + c.mp);
        combat.logs.push({ turn: combat.turn, actor: 'player', text: `Dùng ${item.name}, hồi ${c.mp} Linh lực.`, kind: 'heal' });
      }
    }

    if (c.shield) {
      const normalizedShield =
        c.shield > 1 ? Math.min(0.65, Math.max(0.15, c.shield / 600)) : Math.max(0, Math.min(0.7, c.shield));
      combat.playerStatuses = upsertStatus(combat.playerStatuses, {
        id: 'shield',
        name: 'Hộ thuẫn',
        turns: 2,
        value: normalizedShield,
        isBuff: true,
        source: item.id,
      });
      combat.hitSeq += 1;
      combat.lastHit = {
        target: 'player',
        amount: Math.round(normalizedShield * 100),
        text: `Thuẫn ${Math.round(normalizedShield * 100)}%`,
        key: combat.hitSeq,
        element: item.talismanMeta?.element ?? item.element ?? 'Kim',
        attacker: 'player',
      };
      combat.logs.push({ turn: combat.turn, actor: 'player', text: `Kích hoạt ${item.name}, nhận Hộ thuẫn bảo vệ (${Math.round(normalizedShield * 100)}%)!`, kind: 'buff' });
    }
    if (c.fleeBonus && !combat.isTribulation) {
      const prev = combat.fleeBonus;
      const next = Math.min(40, prev + c.fleeBonus);
      combat.fleeBonus = next;
      const delta = next - prev;
      combat.logs.push({
        turn: combat.turn,
        actor: 'player',
        text:
          delta > 0
            ? `Thân pháp bộc phát! Tỷ lệ bỏ chạy +${delta}% (tổng +${next}% trong trận này).`
            : 'Hiệu ứng độn phù đã đạt giới hạn tối đa (+40% bỏ chạy).',
        kind: 'buff',
      });
    }
    if (c.combatDmg) {
      const dmg = Math.round(c.combatDmg * (1 + player.realmIndex * 0.25));
      const tUnit = selectAliveEnemyTarget(combat, requestedTargetId);
      if (tUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
        combat.enemyUnits = combat.enemyUnits.map((eu) => {
          if (eu.uid !== tUnit.uid) return eu;
          const nextHp = Math.max(0, eu.hp - dmg);
          return { ...eu, hp: nextHp, defeated: nextHp <= 0 };
        });
        combat = syncPrimaryEnemyFieldsFromUnits(combat);
      } else {
        combat.enemyHp = Math.max(0, combat.enemyHp - dmg);
      }
      combat.hitSeq += 1;
      const talismanEl = item.talismanMeta?.element ?? (item.element && item.element !== 'Vô' ? item.element : tech.element);
      combat.lastHit = { target: 'enemy', amount: dmg, text: `-${dmg}`, key: combat.hitSeq, element: talismanEl, attacker: 'player' };
      combat.logs.push({
        turn: combat.turn,
        actor: 'player',
        text: `Ném ${item.name}, gây ${dmg} sát thương${tUnit ? ` lên ${tUnit.name}` : ''}!`,
        kind: 'damage',
      });
    }
    if (c.stunTurns) {
      const tUnit = selectAliveEnemyTarget(combat, requestedTargetId);
      const stunSt: StatusEffect = { id: 'stun', name: 'Choáng', turns: c.stunTurns, value: 1, isBuff: false, source: item.id };
      if (tUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
        combat.enemyUnits = combat.enemyUnits.map((eu) =>
          eu.uid === tUnit.uid
            ? { ...eu, statuses: applyStatusEffect(eu.statuses, stunSt, { statusResPct: eu.statusResPct }).next }
            : eu
        );
        combat = syncPrimaryEnemyFieldsFromUnits(combat);
      } else {
        combat.enemyStatuses = upsertStatus(combat.enemyStatuses, stunSt, { statusResPct: combat.enemyStatusResPct ?? 0 });
      }
    }
    // Phase 5B: beast-targeted talismans buff/shield active companions directly
    if (item.talismanMeta?.target === 'beast' && (combat.companions?.length ?? 0) > 0) {
      combat.companions = combat.companions!.map((u) => {
        if (u.defeated || u.recalled) return u;
        const nextStatuses = c.shield
          ? upsertStatus(u.statuses, { id: 'shield', name: 'Hộ thuẫn', turns: 2, value: Math.min(0.45, c.shield), isBuff: true })
          : u.statuses;
        return {
          ...u,
          statuses: nextStatuses,
          tempAtkPct: (u.tempAtkPct ?? 0) + (c.combatDmg ? 20 : 0),
          tempBuffTurns: c.combatDmg ? Math.max(u.tempBuffTurns ?? 0, 2) : u.tempBuffTurns,
        };
      });
      combat.logs.push({
        turn: combat.turn,
        actor: 'system',
        text: `Phù lực ${item.name} truyền sang toàn bộ linh thú đang tham chiến!`,
        kind: 'buff',
      });
    }
  } else if (resolvedSkill) {
    const sk = resolvedSkill;
    const baseMpCost = sk.mpCost > 0 ? getSkillMpCost(player, sk) : 0;
    const parentTech = findSkillParentTechnique(player, sk);
    const castCheck = canCastTechnique(player, combat, sk, baseMpCost, parentTech);
    if (!castCheck.ok) {
      combat.logs.push({
        turn: combat.turn,
        actor: 'system',
        text: `Chiêu thức ${sk.name} bị gián đoạn: ${castCheck.lockReason ?? 'linh lực không đủ'}.`,
        kind: 'debuff',
      });
      if ((combat.companions?.length ?? 0) > 0 || (combat.enemyUnits?.length ?? 0) > 1) {
        combat = advanceTurnOrder(combat, player);
      } else {
        combat.isPlayerTurn = false;
        combat.activeTurnActor = 'enemy';
      }
      return { combat, player };
    }
    player.stats.mp = Math.max(0, player.stats.mp - castCheck.effectiveMpCost);
    if (castCheck.isOverdrive) {
      combat.logs.push({
        turn: combat.turn,
        actor: 'player',
        text: `Cưỡng ép quá tải ${sk.name} (+1 cảnh giới): tiêu hao ${castCheck.effectiveMpCost} MP (×3.0)!`,
        kind: 'system',
      });
    }
    if (sk.cooldown && sk.cooldown > 0) {
      combat.playerCooldowns = { ...(combat.playerCooldowns ?? {}), [sk.id]: sk.cooldown };
    }

    if (sk.id === BASIC_ATTACK_SKILL.id) {
      player.stats.mp = Math.min(eff.maxMp, player.stats.mp + 6);
    }

    if (sk.cleanseDebuffs && sk.cleanseDebuffs > 0) {
      const cleaned = cleanseStatusEffects(combat.playerStatuses, sk.cleanseDebuffs, true);
      combat.playerStatuses = cleaned.next;
      if (cleaned.removed.length > 0) {
        combat.logs.push({
          turn: combat.turn,
          actor: 'player',
          text: `${sk.name} thanh tẩy: ${cleaned.removed.map((r) => r.name).join(', ')}!`,
          kind: 'buff',
        });
      } else {
        combat.logs.push({
          turn: combat.turn,
          actor: 'player',
          text: `${sk.name} ổn định tâm thần, sẵn sàng kháng khống chế.`,
          kind: 'buff',
        });
      }
    }

    const skCompPct = parentTech ? getTechniqueComprehensionCombatPct(player, parentTech, sk) : 0;
    const skCompMult = 1 + skCompPct / 100;
    if (action.kind === 'skill' && parentTech && inferTechniqueKind(parentTech) !== 'cultivation') {
      const compCast = advanceCombatTechniqueComprehension(player, parentTech.id, currentDay, 6, true);
      player = compCast.player;
      if (compCast.leveledUp && compCast.techName) {
        combat.logs.push({
          turn: combat.turn,
          actor: 'player',
          text: `Lĩnh ngộ thực chiến: "${compCast.techName}" đạt ${COMPREHENSION_LEVEL_META[compCast.nextLevel].label}!`,
          kind: 'buff',
        });
      }
    }

    if (sk.type === 'heal') {
      if (pTick.healBanned) {
        combat.logs.push({ turn: combat.turn, actor: 'player', text: `Bị [Cấm hồi phục], ${sk.name} không thể hồi HP!`, kind: 'debuff' });
      } else {
        const baseHeal = Math.round(eff.maxHp * (sk.powerMult > 0 ? Math.min(0.45, sk.powerMult * 0.3) : 0.3) * skCompMult);
        const healAmt = pTick.heavyWounded ? Math.round(baseHeal * 0.5) : baseHeal;
        player.stats.hp = Math.min(eff.maxHp, player.stats.hp + healAmt);
        combat.hitSeq += 1;
        combat.lastHit = { target: 'player', amount: healAmt, text: `+${healAmt}`, key: combat.hitSeq, element: sk.element === 'Vô' ? 'Mộc' : sk.element, attacker: 'player' };
        combat.logs.push({ turn: combat.turn, actor: 'player', text: `Thi triển ${sk.name}, hồi phục ${healAmt} HP.`, kind: 'heal' });
      }
    } else if (sk.type === 'defense') {
      combat.playerDefending = true;
      player.stats.mp = Math.min(eff.maxMp, player.stats.mp + 10);
      combat.logs.push({ turn: combat.turn, actor: 'player', text: `Thi triển ${sk.name}, giảm sát thương nhận vào và hồi 10 MP!`, kind: 'buff' });
    } else if (sk.type === 'counter') {
      combat.playerCounterStance = true;
      combat.logs.push({ turn: combat.turn, actor: 'player', text: `Thi triển ${sk.name}, vào thế phản kích!`, kind: 'buff' });
    } else if (sk.type === 'support') {
      // Handled via cleanse / effect
    } else {
      const phys = isSkillPhysical(sk);
      const atkElements = getSkillElements(sk, tech?.element);
      const senseEdge = getCombatSpiritSenseEdge(eff.spiritSense, combat.enemyRealmIndex);
      const atkStat = phys ? derived.physAtk : derived.magAtk;
      const penPct = phys ? derived.armorPenPct : derived.magPenPct;
      const isAoe = sk.targetScope === 'all_enemies' || sk.type === 'aoe';
      const units = combat.enemyUnits && combat.enemyUnits.length > 0 ? combat.enemyUnits : null;

      const targets = units
        ? isAoe
          ? units.filter((u) => !u.defeated && u.hp > 0)
          : (() => {
              const t = selectAliveEnemyTarget(combat, requestedTargetId);
              return t ? [t] : [];
            })()
        : [];

      const applyHitToEnemy = (targetUnit?: CombatEnemyUnit) => {
        const tName = targetUnit ? targetUnit.name : combat.enemyName;
        const tRealm = targetUnit ? targetUnit.realmIndex : combat.enemyRealmIndex;
        const tElements = targetUnit ? targetUnit.elements : combat.enemyElements ?? [combat.enemyElement];
        const tPhysDef = targetUnit ? targetUnit.physDef : combat.enemyPhysDef ?? combat.enemyDef;
        const tMagDef = targetUnit ? targetUnit.magDef : combat.enemyMagDef ?? Math.round(combat.enemyDef * 0.9);
        const tEva = targetUnit ? targetUnit.evaPct : combat.enemyEvaPct ?? 4;
        const tCritRes = targetUnit ? targetUnit.critResPct : combat.enemyCritResPct ?? 0;
        const tResMap = targetUnit ? targetUnit.resMap : combat.enemyResMap ?? {};
        const tImm = targetUnit ? targetUnit.immunities : combat.enemyImmunities ?? [];
        const tStatuses = targetUnit ? targetUnit.statuses : combat.enemyStatuses;
        const tHp = targetUnit ? targetUnit.hp : combat.enemyHp;
        const tMaxHp = targetUnit ? targetUnit.maxHp : combat.enemyMaxHp;

        const suppress = getRealmSuppressionMult(player.realmIndex, tRealm);
        const gearTechFx = collectActiveSpecialEffects(player);
        const setFx = computeActiveEquipmentSetBonuses(player);
        const firstTurnMult = combat.turn <= 1 && setFx.firstTurnSurgePct > 0 ? 1 + setFx.firstTurnSurgePct / 100 : 1;
        const bossBonusMult = combat.isBossFight && gearTechFx.bossDmgPct > 0 ? 1 + gearTechFx.bossDmgPct / 100 : 1;
        const lowHpBonusMult = player.stats.hp / Math.max(1, eff.maxHp) < 0.4 && gearTechFx.lowHpDmgPct > 0 ? 1 + gearTechFx.lowHpDmgPct / 100 : 1;
        const enlDmgMult = 1 + getEnlightenmentEffects(player).skillDmgBonusPct / 100;
        const enemyRace = combat.enemyId ? ENEMY_MAP[combat.enemyId]?.race : undefined;
        const isBeastEnemy = Boolean(
          enemyRace && ['yeu_thu', 'long_toc', 'thuy_toc', 'doc_trung', 'thuc_vat'].includes(enemyRace)
        );
        const beastBonusMult = isBeastEnemy && derived.beastDmgPct > 0 ? 1 + derived.beastDmgPct / 100 : 1;
        const bonusMult = (1 + (talent?.combatDmgBonus ?? 0)) * (senseEdge.weaknessRevealed ? 1.08 : 1) * bossBonusMult * lowHpBonusMult * enlDmgMult * firstTurnMult * beastBonusMult * skCompMult;
        const res = resolveDefenseAndDamage({
          atkPower: atkStat,
          powerMult: sk.powerMult,
          realmSuppression: suppress,
          isPhysical: phys,
          atkElements,
          defElements: tElements,
          defPhysDef: tPhysDef,
          defMagDef: tMagDef,
          defResMap: tResMap,
          defImmunities: tImm,
          accPct: derived.accPct,
          evaPct: tEva,
          critPct: derived.critPct + senseEdge.critBonusPct,
          critDmgPct: derived.critDmgPct,
          critResPct: tCritRes,
          penPct,
          ignoreElemResPct: sk.ignoreResPct ?? 0,
          elemDmgBonusPct: derived.elementDmgPct,
          skillDmgBonusPct: derived.skillDmgPct,
          lifestealPct: derived.lifestealPct + (sk.lifestealBonusPct ?? 0),
          attackerStatuses: combat.playerStatuses,
          defenderStatuses: tStatuses,
          defenderCounterStance: targetUnit ? targetUnit.counterStance : combat.enemyCounterStance,
          defenderCounterAtk: targetUnit ? targetUnit.physAtk : combat.enemyAtk,
          shieldBreak: sk.shieldBreak,
          isExecute: sk.isExecute || sk.type === 'execute',
          defenderHpPct: tHp / Math.max(1, tMaxHp),
          bonusDmgMult: bonusMult,
        });

        let nextStatuses = tStatuses;
        if (res.shieldBroken) {
          nextStatuses = nextStatuses.filter((s) => s.id !== 'shield');
        }
        const nextHp = Math.max(0, tHp - res.finalDamage);
        if (targetUnit) {
          targetUnit.hp = nextHp;
          targetUnit.statuses = nextStatuses;
          targetUnit.defeated = nextHp <= 0;
          if (targetUnit.uid === 'enemy') {
            combat.enemyHp = nextHp;
            combat.enemyStatuses = nextStatuses;
          }
        } else {
          combat.enemyHp = nextHp;
          combat.enemyStatuses = nextStatuses;
        }

        if (res.lifestealHeal > 0) {
          player.stats.hp = Math.min(eff.maxHp, player.stats.hp + res.lifestealHeal);
        }
        const canSetLifestealPulse =
          setFx.lifestealPulsePct > 0 &&
          res.finalDamage > 0 &&
          (combat.lastSetLifestealTurn === undefined ||
            combat.turn - combat.lastSetLifestealTurn >= Math.max(1, setFx.lifestealPulseCooldown));
        if (canSetLifestealPulse) {
          const pulseHeal = Math.max(1, Math.round((res.finalDamage * setFx.lifestealPulsePct) / 100));
          player.stats.hp = Math.min(eff.maxHp, player.stats.hp + pulseHeal);
          combat.lastSetLifestealTurn = combat.turn;
          combat.logs.push({
            turn: combat.turn,
            actor: 'player',
            text: `Huyết mạch bộ trang bị hấp thu ${pulseHeal} sinh lực (${setFx.lifestealPulsePct}% ST)!`,
            kind: 'heal',
          });
        }
        if (res.counterDamage > 0) {
          player.stats.hp = Math.max(0, player.stats.hp - res.counterDamage);
          combat.logs.push({
            turn: combat.turn,
            actor: 'enemy',
            text: `${tName} phản kích gây ${res.counterDamage} sát thương!`,
            kind: 'damage',
          });
        }

        combat.hitSeq += 1;
        combat.lastHitCrit = res.crit;
        combat.lastElementRelation = res.elementResult.relation;
        combat.lastElementMult = res.elementResult.mult;
        combat.lastHit = {
          target: 'enemy',
          amount: res.finalDamage,
          text: res.dodged
            ? 'Né!'
            : res.elementResult.relation === 'mien_nhiem'
              ? 'Miễn nhiễm!'
              : res.crit
                ? `Bạo kích -${res.finalDamage}`
                : `-${res.finalDamage}`,
          key: combat.hitSeq,
          element: sk.element === 'Vô' ? tech.element : sk.element,
          isCrit: res.crit,
          attacker: 'player',
          relation: res.elementResult.relation,
        };
        const tag = res.notes.length > 0 ? ` [${res.notes.slice(0, 2).join(', ')}]` : '';
        combat.logs.push({
          turn: combat.turn,
          actor: 'player',
          text: res.dodged
            ? `${sk.name} bị ${tName} né tránh!`
            : `Thi triển ${sk.name}${tag}, gây ${res.finalDamage} sát thương lên ${tName}.`,
          kind: res.crit ? 'crit' : res.dodged ? 'system' : 'damage',
        });

        if (sk.effect && !res.statusBlocked && sk.effect.target === 'enemy' && Math.random() <= sk.effect.chance) {
          const applied = applyStatusEffect(
            targetUnit ? targetUnit.statuses : combat.enemyStatuses,
            {
              id: sk.effect.id,
              name: sk.effect.name,
              turns: sk.effect.turns,
              value: sk.effect.value,
              isBuff: sk.effect.isBuff,
              stacks: sk.effect.stacks,
              element: sk.effect.element,
              source: sk.id,
            },
            { statusResPct: targetUnit ? targetUnit.statusResPct : combat.enemyStatusResPct ?? 0 }
          );
          if (targetUnit) {
            targetUnit.statuses = applied.next;
            if (targetUnit.uid === 'enemy') combat.enemyStatuses = applied.next;
          } else {
            combat.enemyStatuses = applied.next;
          }
          if (applied.applied) {
            combat.logs.push({ turn: combat.turn, actor: 'system', text: `${tName} bị [${sk.effect.name}] (${sk.effect.turns} lượt).`, kind: 'debuff' });
          } else if (applied.blockedReason) {
            combat.logs.push({ turn: combat.turn, actor: 'system', text: `${tName} đã chặn [${sk.effect.name}] (${applied.blockedReason}).`, kind: 'system' });
          }
        }
      };

      if (targets.length > 0) {
        for (const t of targets) {
          applyHitToEnemy(t);
        }
        combat = syncPrimaryEnemyFieldsFromUnits(combat);
      } else {
        applyHitToEnemy(undefined);
      }
    }

    if (sk.effect && sk.effect.target === 'self' && Math.random() <= sk.effect.chance) {
      combat.playerStatuses = upsertStatus(combat.playerStatuses, {
        id: sk.effect.id,
        name: sk.effect.name,
        turns: sk.effect.turns,
        value: sk.effect.value,
        isBuff: sk.effect.isBuff,
        source: sk.id,
      });
    }

    // Check player killed by enemy counter-attack
    if (player.stats.hp <= 0) {
      combat.fleeBonus = 0;
      return finishCombatLoss(combat, player);
    }

    // Legacy passive beast assist ONLY when no companion unit is actively deployed AND active beast wasn't already summoned/defeated in this battle
    const hasDeployedCompanion = getLivingCompanionCount(combat) > 0;
    const activeBeast = player.beasts.find((b) => b.active);
    const wasActiveBeastDeployed = Boolean(
      activeBeast &&
        ((combat.summonedIdsThisBattle ?? []).includes(activeBeast.uid) ||
          (combat.companions ?? []).some((c) => c.uid === activeBeast.uid))
    );
    if (!hasDeployedCompanion && !wasActiveBeastDeployed && activeBeast && sk.powerMult > 0 && hasAnyAliveEnemy(combat) && (activeBeast.injury ?? 0) < 3) {
      const bdef = BEAST_MAP[activeBeast.beastId];
      const effBeast = getBeastEffectiveStats(activeBeast);
      const roleMult = (activeBeast.role ?? bdef?.roleHint ?? 'combat') === 'combat' ? 1 : 0.6;
      if (bdef && Math.random() < 0.65) {
        const bDmg = Math.max(6, Math.round(effBeast.atkBonus * bdef.skillPower * roleMult * (0.85 + Math.random() * 0.3)));
        const tUnit = selectAliveEnemyTarget(combat, requestedTargetId);
        if (tUnit && combat.enemyUnits && combat.enemyUnits.length > 0) {
          combat.enemyUnits = combat.enemyUnits.map((eu) => {
            if (eu.uid !== tUnit.uid) return eu;
            const nextHp = Math.max(0, eu.hp - bDmg);
            return { ...eu, hp: nextHp, defeated: nextHp <= 0 };
          });
          combat = syncPrimaryEnemyFieldsFromUnits(combat);
        } else {
          combat.enemyHp = Math.max(0, combat.enemyHp - bDmg);
        }
        combat.logs.push({
          turn: combat.turn,
          actor: 'player',
          text: `Linh thú ${activeBeast.nickname || bdef.name} trợ chiến (${bdef.skillName}), gây thêm ${bDmg} sát thương!`,
          kind: 'damage',
        });
      }
    }
  }

  // Trigger Boss phase transitions (idempotent)
  combat = updateBossPhase(combat);

  // Check enemy defeat (all units defeated unless tribulation primary wave cleared)
  const allEnemiesDefeated = combat.isTribulation ? combat.enemyHp <= 0 : !hasAnyAliveEnemy(combat);
  if (allEnemiesDefeated) {
    if (combat.isTribulation && (combat.tribulationWave ?? 1) < (combat.tribulationTotalWaves ?? 1)) {
      return { combat: advanceTribulationWave(combat), player };
    }
    combat.fleeBonus = 0;
    return finishCombatWin(combat, player);
  }

  // Hand control to next actor in turn order (supports companions & multi-enemy adds seamlessly)
  if ((combat.companions?.length ?? 0) > 0 || (combat.enemyUnits?.length ?? 0) > 1) {
    combat = advanceTurnOrder(combat, player);
  } else {
    combat.isPlayerTurn = false;
    combat.activeTurnActor = 'enemy';
  }
  return { combat, player };
}

export function executeEnemyTurn(
  combatIn: CombatState,
  playerIn: PlayerState
): { combat: CombatState; player: PlayerState } {
  // Guard against duplicate execution or calling enemy turn out of turn
  if (combatIn.finished || combatIn.isPlayerTurn) {
    return { combat: combatIn, player: playerIn };
  }
  const activeActor = combatIn.activeTurnActor;
  const isSummonedAddTurn = Boolean(
    activeActor && (combatIn.enemyUnits ?? []).some((u) => u.uid === activeActor && u.isSummonedAdd)
  );
  if (activeActor && activeActor !== 'enemy' && activeActor !== 'player' && !isSummonedAddTurn) {
    return { combat: combatIn, player: playerIn };
  }

  let combat: CombatState = {
    ...combatIn,
    enemyStatuses: [...combatIn.enemyStatuses],
    playerStatuses: [...combatIn.playerStatuses],
    enemyCooldowns: { ...(combatIn.enemyCooldowns ?? {}) },
    enemyUnits: combatIn.enemyUnits ? combatIn.enemyUnits.map((u) => ({ ...u, statuses: [...u.statuses], cooldowns: { ...u.cooldowns } })) : undefined,
    logs: [...combatIn.logs],
    lastHit: undefined,
    lastHitCrit: false,
  };
  let player = clampPlayerVitals(playerIn);
  const eff = getEffectiveStats(player);
  const ext = getExtendedStats(player);
  const derived = computeCombatDerivedStats(player, eff, ext, combat.playerStatuses);
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];

  const actorUnit = isSummonedAddTurn
    ? combat.enemyUnits!.find((u) => u.uid === activeActor && !u.defeated && u.hp > 0)
    : undefined;

  if (isSummonedAddTurn && !actorUnit) {
    return { combat: advanceTurnOrder(combat, player), player };
  }

  const eName = actorUnit ? actorUnit.name : combat.enemyName;
  const eMaxHp = actorUnit ? actorUnit.maxHp : combat.enemyMaxHp;
  const eMaxMp = actorUnit ? actorUnit.maxMp : combat.enemyMaxMp;
  const eStatuses = actorUnit ? actorUnit.statuses : combat.enemyStatuses;

  // Tick enemy statuses via Phase 5C lifecycle (handles burn/poison/freeze/stun/paralyze/heal_ban)
  const eTick = processTurnStartStatuses(eStatuses, eMaxHp, eMaxMp, eName, combat.turn, combat.logs);
  combat.logs = eTick.logs;
  if (actorUnit) {
    actorUnit.statuses = eTick.next;
    actorUnit.cooldowns = decrementCooldownMap(actorUnit.cooldowns);
    actorUnit.counterStance = false;
    actorUnit.hp = Math.max(0, Math.min(actorUnit.maxHp, actorUnit.hp + eTick.hpDelta));
    if (actorUnit.hp <= 0) {
      actorUnit.defeated = true;
      combat.logs.push({ turn: combat.turn, actor: 'system', text: `${actorUnit.name} đã bị hạ gục!`, kind: 'system' });
      return { combat: advanceTurnOrder(combat, player), player };
    }
  } else {
    combat.enemyStatuses = eTick.next;
    combat.enemyCooldowns = decrementCooldownMap(combat.enemyCooldowns);
    combat.enemyCounterStance = false;
    combat.enemyHp = Math.max(0, Math.min(combat.enemyMaxHp, combat.enemyHp + eTick.hpDelta));
    if (combat.enemyUnits && combat.enemyUnits.length > 0) {
      combat.enemyUnits = combat.enemyUnits.map((u) =>
        u.uid === 'enemy' ? { ...u, hp: combat.enemyHp, statuses: combat.enemyStatuses, cooldowns: combat.enemyCooldowns ?? {} } : u
      );
    }
    if (combat.enemyHp <= 0) {
      if (combat.isTribulation && (combat.tribulationWave ?? 1) < (combat.tribulationTotalWaves ?? 1)) {
        return { combat: advanceTribulationWave(combat), player };
      }
      combat.fleeBonus = 0;
      return finishCombatWin(combat, player);
    }
  }

  if (eTick.stunned || eTick.frozen || eTick.paralyzedSkip) {
    const ccLabel = eTick.frozen ? 'Đóng băng' : eTick.stunned ? 'Choáng' : 'Tê liệt';
    combat.logs.push({ turn: combat.turn, actor: 'enemy', text: `${eName} bị [${ccLabel}], không thể hành động!`, kind: 'buff' });
  } else {
    const sk = actorUnit
      ? evaluateEnemyAiSkill(combat, player, actorUnit)
      : evaluateEnemyAiSkill(combat, player);
    if (actorUnit) {
      actorUnit.mp = Math.max(0, actorUnit.mp - sk.mpCost);
      if (sk.cooldown && sk.cooldown > 0) actorUnit.cooldowns[sk.id] = sk.cooldown;
    } else {
      combat.enemyMp = Math.max(0, combat.enemyMp - sk.mpCost);
      if (sk.cooldown && sk.cooldown > 0) {
        combat.enemyCooldowns = { ...(combat.enemyCooldowns ?? {}), [sk.id]: sk.cooldown };
      }
    }

    if (sk.type === 'heal') {
      if (eTick.healBanned) {
        combat.logs.push({ turn: combat.turn, actor: 'enemy', text: `${eName} bị [Cấm hồi phục], ${sk.name} vô hiệu!`, kind: 'buff' });
      } else {
        const healAmt = Math.round(eMaxHp * 0.18 * (eTick.heavyWounded ? 0.5 : 1));
        if (actorUnit) actorUnit.hp = Math.min(actorUnit.maxHp, actorUnit.hp + healAmt);
        else combat.enemyHp = Math.min(combat.enemyMaxHp, combat.enemyHp + healAmt);
        combat.logs.push({ turn: combat.turn, actor: 'enemy', text: `${eName} thi triển ${sk.name}, hồi ${healAmt} HP!`, kind: 'heal' });
      }
    } else if (sk.type === 'defense' || sk.type === 'counter') {
      if (sk.type === 'counter') {
        if (actorUnit) actorUnit.counterStance = true;
        else combat.enemyCounterStance = true;
      }
      combat.logs.push({ turn: combat.turn, actor: 'enemy', text: `${eName} thi triển ${sk.name}, gia cố phòng ngự!`, kind: 'buff' });
      if (sk.effect) {
        const nextSt = upsertStatus(
          actorUnit ? actorUnit.statuses : combat.enemyStatuses,
          { id: sk.effect.id, name: sk.effect.name, turns: sk.effect.turns, value: sk.effect.value, isBuff: true, source: sk.id },
          { skipResist: true }
        );
        if (actorUnit) actorUnit.statuses = nextSt;
        else combat.enemyStatuses = nextSt;
      }
    } else {
      // Companion guard interception or targeted strike
      const guardIdx = (combat.companions ?? []).findIndex(
        (c) => !c.defeated && !c.recalled && c.hp > 0 && c.guardingTarget === 'player'
      );
      const lockedIdx = combat.pendingEnemyTarget && combat.pendingEnemyTarget !== 'player'
        ? (combat.companions ?? []).findIndex(
            (c) => c.uid === combat.pendingEnemyTarget && !c.defeated && !c.recalled && c.hp > 0
          )
        : -1;
      const liveCompanions = (combat.companions ?? [])
        .map((c, idx) => ({ c, idx }))
        .filter((x) => !x.c.defeated && !x.c.recalled && x.c.hp > 0);
      const randomBeastIdx =
        lockedIdx < 0 && guardIdx < 0 && !combat.isTribulation && liveCompanions.length > 0 && Math.random() < 0.28
          ? liveCompanions[Math.floor(Math.random() * liveCompanions.length)].idx
          : -1;
      const targetBeastIdx = guardIdx >= 0 ? guardIdx : lockedIdx >= 0 ? lockedIdx : randomBeastIdx;

      if (targetBeastIdx >= 0) {
        const eRealm = actorUnit ? actorUnit.realmIndex : combat.enemyRealmIndex;
        const eAtk = actorUnit ? actorUnit.physAtk : combat.enemyAtk;
        const suppressB = getRealmSuppressionMult(eRealm, combat.companions![targetBeastIdx].realmIndex);
        const rawB = eAtk * sk.powerMult * suppressB * (0.9 + Math.random() * 0.2);
        const updated = applyEnemyAttackToCompanion(
          {
            ...combat,
            pendingEnemyTarget: combat.companions![targetBeastIdx].uid,
          },
          targetBeastIdx,
          rawB,
          sk.effect
        );
        Object.assign(combat, updated);
        if (guardIdx >= 0) {
          combat.logs.push({
            turn: combat.turn,
            actor: 'companion',
            text: `${combat.companions![targetBeastIdx].name} đã đỡ đòn thay chủ nhân!`,
            kind: 'buff',
          });
        }
      } else {
        const eRealm = actorUnit ? actorUnit.realmIndex : combat.enemyRealmIndex;
        const ePhys = isSkillPhysical(sk);
        const eAtkStat = actorUnit
          ? ePhys ? actorUnit.physAtk : actorUnit.magAtk
          : ePhys ? combat.enemyAtk : combat.enemyMagAtk ?? combat.enemyAtk;
        const eElements = getSkillElements(sk, actorUnit ? actorUnit.element : combat.enemyElement);
        const pRoot = SPIRIT_ROOT_MAP[player.spiritRootId];
        const pElements = pRoot && pRoot.elements.length > 0 ? pRoot.elements : tech?.element ? [tech.element] : [];
        const suppress = getRealmSuppressionMult(eRealm, player.realmIndex);
        const tribMit = combat.isTribulation ? getTribulationMitigation(player, eff) : null;
        const senseEdge = getCombatSpiritSenseEdge(eff.spiritSense, eRealm);

        const res = resolveDefenseAndDamage({
          atkPower: eAtkStat,
          powerMult: sk.powerMult,
          realmSuppression: suppress,
          isPhysical: ePhys,
          atkElements: eElements,
          defElements: pElements,
          defFlatElemResPct: derived.elementResPct,
          defPhysDef: derived.physDef,
          defMagDef: derived.magDef,
          accPct: actorUnit ? actorUnit.accPct : combat.enemyAccPct ?? 96,
          evaPct: derived.evaPct + senseEdge.dodgeBonusPct * 0.5,
          critPct: actorUnit ? actorUnit.critPct : combat.enemyCritPct ?? 8,
          critDmgPct: 150,
          critResPct: derived.critResPct,
          penPct: 0,
          attackerStatuses: eStatuses,
          defenderStatuses: combat.playerStatuses,
          defenderDefending: combat.playerDefending,
          defenderCounterStance: combat.playerCounterStance,
          defenderCounterAtk: derived.physAtk,
          shieldBreak: sk.shieldBreak,
          isTribulationTarget: Boolean(combat.isTribulation),
          tribulationResistPct: tribMit?.totalResistPct ?? 0,
        });

        if (res.dodged) {
          combat.hitSeq += 1;
          combat.lastHit = { target: 'player', amount: 0, text: 'Né tránh!', key: combat.hitSeq };
          combat.logs.push({
            turn: combat.turn,
            actor: 'player',
            text: `Thân pháp linh hoạt giúp ngươi né khỏi ${sk.name} của ${eName}!`,
            kind: 'buff',
          });
        } else {
          if (res.shieldBroken) {
            combat.playerStatuses = combat.playerStatuses.filter((s) => s.id !== 'shield');
          }
          const playerSpecialFx = collectActiveSpecialEffects(player);
          const dmgAfterGearDr =
            playerSpecialFx.dmgReductionPct > 0
              ? Math.max(1, Math.round(res.finalDamage * (1 - playerSpecialFx.dmgReductionPct / 100)))
              : res.finalDamage;
          const prevPlayerHp = player.stats.hp;
          const wouldBeLethal = dmgAfterGearDr >= prevPlayerHp;
          let lethalSavedByDefiance = false;
          if (wouldBeLethal) {
            const defCheck = canActivateDefiance(player, combat, eff.maxHp, {
              isLethalHit: true,
              predictedIncomingDamage: dmgAfterGearDr,
            });
            if (defCheck.allowed) {
              const saved = applyDefianceEmergency(
                player,
                combat,
                { day: 1, locationId: 'pham_nhan_thanh' } as WorldState,
                [],
                eff.maxHp,
                { isLethalHit: true, predictedIncomingDamage: dmgAfterGearDr }
              );
              if (saved.ok) {
                player = clampPlayerVitals(saved.player);
                combat = saved.combat;
                lethalSavedByDefiance = true;
                const mitigatedFatal = Math.max(1, Math.round(dmgAfterGearDr * 0.55));
                player.stats.hp = Math.max(1, player.stats.hp - Math.min(player.stats.hp - 1, mitigatedFatal));
                combat.logs.push({
                  turn: combat.turn,
                  actor: 'player',
                  text: `Nghịch Thiên hộ thể đã chặn đứng đòn chí mạng (${dmgAfterGearDr} ST) từ ${eName}!`,
                  kind: 'crit',
                });
              }
            } else if (combat.isBossFight || combat.isTribulation || combat.enemyRealmIndex >= player.realmIndex + 1) {
              combat.logs.push({
                turn: combat.turn,
                actor: 'system',
                text: `Không thể kích hoạt Nghịch Thiên trước đòn chí mạng: ${defCheck.reason ?? 'không đủ điều kiện.'}`,
                kind: 'system',
              });
            }
          }
          if (!lethalSavedByDefiance) {
            player.stats.hp = Math.max(0, player.stats.hp - dmgAfterGearDr);
          }
          // Stage 11: Low-HP emergency shield from Equipment Set (fraction unit 0..0.65, cooldown-gated)
          const setCombatFx = computeActiveEquipmentSetBonuses(player);
          const shieldReady =
            combat.lastSetShieldTurn === undefined ||
            combat.turn - combat.lastSetShieldTurn >= Math.max(1, setCombatFx.lowHpShieldCooldown);
          if (
            setCombatFx.lowHpShieldPct > 0 &&
            player.stats.hp > 0 &&
            player.stats.hp / Math.max(1, eff.maxHp) < 0.35 &&
            !combat.playerStatuses.some((s) => s.id === 'shield') &&
            shieldReady
          ) {
            combat.lastSetShieldTurn = combat.turn;
            combat.playerStatuses.push({
              id: 'shield',
              name: 'Hộ Thuẫn Bộ Trang Bị',
              turns: 2,
              value: Math.min(0.65, Math.max(0.05, setCombatFx.lowHpShieldPct / 100)),
              isBuff: true,
            });
            combat.logs.push({
              turn: combat.turn,
              actor: 'player',
              text: `Linh quang bộ trang bị kích hoạt hộ thuẫn (giảm ${setCombatFx.lowHpShieldPct}% ST)!`,
              kind: 'buff',
            });
          }
          combat.hitSeq += 1;
          combat.lastHitCrit = res.crit;
          combat.lastElementRelation = res.elementResult.relation;
          combat.lastHit = {
            target: 'player',
            amount: dmgAfterGearDr,
            text: `-${dmgAfterGearDr}`,
            key: combat.hitSeq,
            element: sk.element && sk.element !== 'Vô' ? sk.element : actorUnit?.element ?? combat.enemyElement,
            isCrit: res.crit,
            attacker: 'enemy',
            relation: res.elementResult.relation,
          };
          combat.logs.push({
            turn: combat.turn,
            actor: 'enemy',
            text: `${eName} dùng ${sk.name}${res.notes.length > 0 ? ` [${res.notes.slice(0, 2).join(', ')}]` : ''}, gây ${dmgAfterGearDr} sát thương!`,
            kind: res.crit ? 'crit' : 'damage',
          });

          const reflectDmg =
            playerSpecialFx.reflectPct > 0 && dmgAfterGearDr > 0
              ? Math.max(1, Math.round((dmgAfterGearDr * playerSpecialFx.reflectPct) / 100))
              : 0;
          const totalCounterBack = res.counterDamage + reflectDmg;
          if (totalCounterBack > 0) {
            if (actorUnit) {
              actorUnit.hp = Math.max(0, actorUnit.hp - totalCounterBack);
              if (actorUnit.hp <= 0) actorUnit.defeated = true;
            } else {
              combat.enemyHp = Math.max(0, combat.enemyHp - totalCounterBack);
            }
            combat.logs.push({
              turn: combat.turn,
              actor: 'player',
              text: reflectDmg > 0 && res.counterDamage === 0
                ? `Phản chấn pháp bảo! Gây trả ${reflectDmg} sát thương lên ${eName}!`
                : `Phản kích! Gây trả ${totalCounterBack} sát thương lên ${eName}!`,
              kind: 'crit',
            });
          }
        }
        if (sk.effect && !res.statusBlocked && Math.random() <= sk.effect.chance) {
          const applied = applyStatusEffect(
            combat.playerStatuses,
            {
              id: sk.effect.id,
              name: sk.effect.name,
              turns: sk.effect.turns,
              value: sk.effect.value,
              isBuff: false,
              source: sk.id,
            },
            { statusResPct: derived.statusResPct }
          );
          combat.playerStatuses = applied.next;
          if (!applied.applied && applied.blockedReason) {
            combat.logs.push({ turn: combat.turn, actor: 'player', text: `Đã chặn [${sk.effect.name}] (${applied.blockedReason})!`, kind: 'buff' });
          }
        }
      }
    }
  }

  // Sync enemyUnits back if modified
  if (combat.enemyUnits && combat.enemyUnits.length > 0 && !isSummonedAddTurn) {
    combat.enemyUnits = combat.enemyUnits.map((u) =>
      u.uid === 'enemy' ? { ...u, hp: combat.enemyHp, defeated: combat.enemyHp <= 0, statuses: combat.enemyStatuses, cooldowns: combat.enemyCooldowns ?? {} } : u
    );
  }

  // Enemy defeated via player counter-attack
  if (combat.enemyHp <= 0) {
    if (combat.isTribulation && (combat.tribulationWave ?? 1) < (combat.tribulationTotalWaves ?? 1)) {
      return { combat: advanceTribulationWave(combat), player };
    }
    combat.fleeBonus = 0;
    return finishCombatWin(combat, player);
  }

  if (player.stats.hp <= 0) {
    combat.fleeBonus = 0;
    return finishCombatLoss(combat, player);
  }

  combat.pendingEnemyTarget = undefined;
  if (!isSummonedAddTurn) {
    combat.enemyIntent = evaluateEnemyAiSkill(combat, player).name;
  }
  if ((combat.companions?.length ?? 0) > 0 || (combat.enemyUnits?.length ?? 0) > 1) {
    const advanced = advanceTurnOrder(combat, player);
    return { combat: advanced, player };
  }
  combat.turn += 1;
  combat.isPlayerTurn = true;
  combat.activeTurnActor = 'player';
  return { combat, player };
}

function finishCombatWin(combat: CombatState, player: PlayerState): { combat: CombatState; player: PlayerState } {
  const c = { ...combat, finished: true, result: 'win' as const };
  let p = { ...player, wins: player.wins + 1 };

  if (c.isTribulation) {
    c.summaryText = 'Ngươi đã vượt qua Thiên Kiếp, ánh sáng kim quang bao phủ toàn thân!';
    c.logs.push({ turn: c.turn, actor: 'system', text: c.summaryText, kind: 'heal' });
    return { combat: c, player: p };
  }

  if (c.isSpar) {
    const expRes = grantPlayerExp(p, 28 + c.enemyRealmIndex * 55);
    p = expRes.player;
    c.rewardExp = expRes.gained;
    c.summaryText = `Thắng tỷ thí ${c.enemyName}! Lĩnh ngộ +${expRes.gained} tu vi.`;
    return { combat: c, player: p };
  }

  if (c.enemyId) {
    const def = ENEMY_MAP[c.enemyId];
    if (def) {
      if (def.isBoss) {
        const isFirstKill = !(p.defeatedBossIds ?? []).includes(def.id);
        const bundle = isFirstKill
          ? (def.firstKillRewards ?? def.repeatRewards)
          : (def.repeatRewards ?? def.firstKillRewards);
        const bonusDrops = rollEnemyLootDrops(def, { isBossFirstKill: isFirstKill });
        const combinedItems = mergeLootItems([
          ...(bundle?.items ?? []).map((it) => ({ ...it })),
          ...bonusDrops,
        ]);
        const sectBonus = p.sectId === 'huyet_nguyet' ? 1.15 : 1;
        const baseStones = bundle?.spiritStones ?? Math.round(
          (def.spiritStoneMin + Math.random() * (def.spiritStoneMax - def.spiritStoneMin)) * sectBonus
        );
        const baseExp = bundle?.exp ?? def.expReward;
        p.kills += 1;
        c.rewardSpiritStones = baseStones;
        c.rewardExp = baseExp;
        c.rewardItems = combinedItems;
        const dropText = combinedItems.length > 0
          ? ` Rơi: ${combinedItems.slice(0, 4).map((d) => `${ITEM_MAP[d.itemId]?.name ?? d.itemId} x${d.qty}`).join(', ')}${combinedItems.length > 4 ? ` (+${combinedItems.length - 4} món)` : ''}.`
          : '';
        c.summaryText = `Đánh bại Boss ${c.enemyName}! Nhận ${baseStones} linh thạch, ${baseExp} tu vi.${dropText}`;
        return { combat: c, player: p };
      }
      const sectBonus = p.sectId === 'huyet_nguyet' ? 1.15 : 1;
      const stones = Math.round(
        (def.spiritStoneMin + Math.random() * (def.spiritStoneMax - def.spiritStoneMin)) * sectBonus
      );
      p.spiritStones += stones;
      p.kills += 1;
      const expRes = grantPlayerExp(p, def.expReward);
      p = expRes.player;
      const rewards = rollEnemyLootDrops(def);
      for (const r of rewards) {
        p = addItemToInventory(p, r.itemId, r.qty, {
          sourceType: 'loot_enemy',
          sourceLabel: `Đánh bại ${def.name}`,
        });
      }
      c.rewardSpiritStones = stones;
      c.rewardExp = expRes.gained;
      c.rewardItems = rewards;
      const dropText = rewards.length > 0
        ? ` Rơi: ${rewards.slice(0, 4).map((d) => `${ITEM_MAP[d.itemId]?.name ?? d.itemId} x${d.qty}`).join(', ')}${rewards.length > 4 ? ` (+${rewards.length - 4} món)` : ''}.`
        : '';
      c.summaryText = `Đánh bại ${c.enemyName}! Nhận ${stones} linh thạch và ${expRes.gained} tu vi.${dropText}`;
      return { combat: c, player: p };
    }
  }

  // Defeated NPC in lethal fight (karma penalty is applied once via recordKarma in finalizeCombatOutcome)
  const stones = 80 + c.enemyRealmIndex * 110;
  p.spiritStones += stones;
  p.kills += 1;
  c.rewardSpiritStones = stones;
  c.summaryText = `Đánh bại ${c.enemyName}, đoạt được ${stones} linh thạch.`;
  return { combat: c, player: p };
}

function finishCombatLoss(combat: CombatState, player: PlayerState): { combat: CombatState; player: PlayerState } {
  const c = { ...combat, finished: true, result: 'lose' as const };
  const p = { ...player, stats: { ...player.stats } };
  if (c.isSpar) {
    p.stats.hp = Math.max(1, Math.round(getEffectiveStats(p).maxHp * 0.2));
    c.summaryText = `Ngươi thất bại trong trận tỷ thí với ${c.enemyName}, nhưng không nguy hiểm tính mạng.`;
  } else if (c.isTribulation) {
    // Do NOT emit fatal death text before applyNonLethalTribulationFailure settles actual outcome
    c.summaryText = 'Lôi kiếp giáng xuống làm hộ thể vỡ tan, đang kết toán đạo cơ...';
    p.stats.hp = 0;
  } else {
    c.summaryText = `Bị ${c.enemyName} đánh trọng thương tử vong, chấm dứt một kiếp tu hành.`;
    p.stats.hp = 0;
  }
  c.logs.push({ turn: c.turn, actor: 'system', text: c.summaryText, kind: 'damage' });
  return { combat: c, player: p };
}

// =========================================================================
// AUTHORITATIVE ENGINE WRAPPERS (Combat settlement, Sect shop, Time-gated Phase 3 actions)
// =========================================================================

function toSaveSnapshot(ctx: SimContext): GameSaveData {
  return {
    version: CURRENT_SCHEMA_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saveId: 'runtime',
    label: 'runtime',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: ctx.gameOverReason,
    endingType: ctx.endingType,
  };
}

function fromSaveSnapshot(data: GameSaveData): SimContext {
  return {
    player: data.player,
    world: data.world,
    npcs: data.npcs,
    quests: data.quests,
    logs: data.logs,
    gameOverReason: data.gameOverReason ?? null,
    endingType: data.endingType ?? null,
  };
}

export function buySectItem(
  input: SimContext,
  itemId: string
): { ctx: SimContext; message: string; ok: boolean } {
  if (!input.player.sectId) {
    return { ctx: input, message: 'Ngươi chưa gia nhập tông môn nào.', ok: false };
  }
  const sect = SECT_MAP[input.player.sectId];
  if (!sect) {
    return { ctx: input, message: 'Tông môn không hợp lệ.', ok: false };
  }
  const sectEntries = getExpandedSectShopEntries(sect, ALL_ITEMS);
  const entry = sectEntries.find((si) => si.itemId === itemId);
  if (!entry) {
    return { ctx: input, message: 'Vật phẩm không có trong Tàng Bảo Các tông môn.', ok: false };
  }
  const item = ITEM_MAP[entry.itemId];
  if (!item) {
    return { ctx: input, message: 'Vật phẩm không hợp lệ.', ok: false };
  }
  if (item.exclusiveSectId && item.exclusiveSectId !== sect.id) {
    return {
      ctx: input,
      message: `${item.name} là truyền thừa độc quyền của ${item.exclusiveSectName ?? 'tông môn khác'}, không có tại ${sect.name}.`,
      ok: false,
    };
  }
  const reqRank = getRequiredSectRankForTreasuryItem(sect, item);
  if (input.player.sectRank < reqRank) {
    const reqRankName = sect.ranks[reqRank] ?? `Bậc ${reqRank}`;
    return {
      ctx: input,
      message: `Cấp bậc chưa đủ để đổi ${item.name} tại Tàng Kinh / Tàng Bảo Các (cần tối thiểu ${reqRankName}).`,
      ok: false,
    };
  }
  const realmCheck = canPurchaseItemByRealm(input.player.realmIndex, item);
  if (!realmCheck.ok) {
    if (item.sellOnly || item.isFoundationTreasure) {
      return {
        ctx: input,
        message: `${item.name} là kỳ vật độc quyền không thể đổi tại Tàng Bảo Các.`,
        ok: false,
      };
    }
    const reqName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
    return {
      ctx: input,
      message: realmCheck.isPillException
        ? `Tu vi chưa đủ để đổi đan dược ${item.name} (cần tối đa vượt +1 đại cảnh giới, đan dược thuộc ${reqName}).`
        : `Tu vi chưa đủ để đổi ${item.name} (cần đạt tối thiểu ${reqName}; chỉ đan dược được mua vượt +1 cảnh giới).`,
      ok: false,
    };
  }
  const discountPct = Math.min(25, (sect.benefitsDetail?.shopDiscountPct ?? 0) + input.player.sectRank * 2);
  const effectiveCost = Math.max(5, Math.round(entry.contribCost * (1 - discountPct / 100)));
  if (input.player.sectContrib < effectiveCost) {
    return { ctx: input, message: `Không đủ cống hiến (cần ${effectiveCost}).`, ok: false };
  }
  let player = { ...input.player, sectContrib: input.player.sectContrib - effectiveCost };
  player = addItemToInventory(player, entry.itemId, 1, {
    sourceType: 'sect_shop',
    sourceLabel: `Tàng Bảo Các ${sect.name}`,
    detail: `${effectiveCost} cống hiến${discountPct > 0 ? ` (giảm ${discountPct}%)` : ''}`,
    locationName: LOCATION_MAP[sect.headquartersLocationId || sect.locationId]?.name,
    day: input.world.day,
  });
  const logs = addLog(
    input.logs,
    input.world.day,
    'tong_mon',
    `Dùng ${effectiveCost} điểm cống hiến đổi ${item.name} tại Tàng Bảo Các ${sect.name}.`
  );
  return { ctx: { ...input, player, logs }, message: `Đổi ${item.name} thành công!`, ok: true };
}

export function settleFinishedCombat(
  input: SimContext,
  combat: CombatState
): { ctx: SimContext; combat: CombatState } {
  if (!combat.finished || combat.finalized) {
    return { ctx: input, combat };
  }
  let nextCtx: SimContext = { ...input };
  // Phase 5C: clear transient combat statuses/stances so nothing leaks to world state
  let settledCombat: CombatState = {
    ...combat,
    playerStatuses: [],
    enemyStatuses: [],
    playerDefending: false,
    playerCounterStance: false,
    enemyCounterStance: false,
    logs: [...combat.logs],
    finalized: true,
  };
  const result = settledCombat.result;

  // Phase 5B: persist surviving HP/MP & defeated injuries/recovery days back to player.beasts (NEVER deletes beasts)
  nextCtx = { ...nextCtx, player: syncCompanionsAfterCombat(nextCtx.player, settledCombat) };

  // Apply forged equipment durability wear ONCE per non-spar combat
  if (!settledCombat.isSpar) {
    const wearAmt = settledCombat.isTribulation ? 3 : 1;
    const wearRes = degradeEquippedForgedDurability(nextCtx.player, wearAmt);
    nextCtx = { ...nextCtx, player: wearRes.player };
    if (wearRes.brokenNames.length > 0) {
      nextCtx = {
        ...nextCtx,
        logs: addLog(
          nextCtx.logs,
          nextCtx.world.day,
          'che_tao',
          `Pháp bảo hư hỏng sau trận chiến: ${wearRes.brokenNames.join(', ')}. Cần tu bổ để khôi phục hiệu ứng!`
        ),
      };
    }
  }

  // Clear per-combat Nghịch Thiên active flag on any settled combat
  if (nextCtx.player.defianceState?.activeInCurrentCombat) {
    nextCtx = {
      ...nextCtx,
      player: {
        ...nextCtx.player,
        defianceState: { ...nextCtx.player.defianceState, activeInCurrentCombat: false },
      },
    };
  }

  if (settledCombat.isTribulation) {
    const usedDefiance = Boolean(combat.playerStatuses.some((s) => s.name === 'Nghịch Thiên Bộc Phát'));
    const mitNow = getTribulationMitigation(nextCtx.player, getEffectiveStats(nextCtx.player, nextCtx.world), nextCtx.world);
    const tribEntry = {
      day: nextCtx.world.day,
      targetRealmIndex: Math.min(9, nextCtx.player.realmIndex + 1),
      wavesCleared: settledCombat.tribulationWave ?? 1,
      wavesTotal: settledCombat.tribulationTotalWaves ?? 1,
      resistPct: mitNow.totalResistPct,
      success: result === 'win',
      usedDefiance,
      note:
        result === 'win'
          ? `Vượt qua ${settledCombat.tribulationTotalWaves ?? 1} đạo thiên kiếp.`
          : `Thất bại tại đạo kiếp thứ ${settledCombat.tribulationWave ?? 1}/${settledCombat.tribulationTotalWaves ?? 1}.`,
    };
    const nextHistory = [tribEntry, ...(nextCtx.player.tribulationHistory ?? [])].slice(0, 20);
    nextCtx = {
      ...nextCtx,
      player: { ...nextCtx.player, tribulationHistory: nextHistory },
    };

    if (result === 'win') {
      nextCtx = applyBreakthroughSuccess(nextCtx, true);
    } else if (result === 'lose' || result === 'surrender') {
      const eff = getEffectiveStats(nextCtx.player, nextCtx.world);
      const failRes = applyNonLethalTribulationFailure(
        nextCtx.player,
        nextCtx.world,
        nextCtx.logs,
        settledCombat,
        eff,
        { isSurrender: result === 'surrender' }
      );
      settledCombat = {
        ...settledCombat,
        summaryText: failRes.summary,
        logs: [
          ...settledCombat.logs,
          {
            turn: settledCombat.turn,
            actor: 'system',
            text: failRes.summary,
            kind: failRes.isFatal ? 'damage' : 'system',
          },
        ],
      };
      if (failRes.isFatal) {
        nextCtx = {
          ...nextCtx,
          player: failRes.player,
          logs: failRes.logs,
          gameOverReason: failRes.summary,
          endingType: 'death',
        };
      } else {
        nextCtx = {
          ...nextCtx,
          player: clampPlayerVitals(failRes.player),
          logs: failRes.logs,
        };
      }
    }
    return { ctx: nextCtx, combat: settledCombat };
  }

  if (result === 'win') {
    const winTechIds = new Set<string>();
    const activeT = TECHNIQUE_MAP[nextCtx.player.activeTechniqueId];
    if (activeT && inferTechniqueKind(activeT) !== 'cultivation') winTechIds.add(activeT.id);
    if (nextCtx.player.activeSecretArtId) {
      const art = TECHNIQUE_MAP[nextCtx.player.activeSecretArtId];
      if (art && inferTechniqueKind(art) !== 'cultivation') winTechIds.add(art.id);
    }
    for (const secId of nextCtx.player.secondaryTechniqueIds ?? []) {
      const st = TECHNIQUE_MAP[secId];
      if (st && inferTechniqueKind(st) !== 'cultivation') winTechIds.add(secId);
    }
    let compWinPlayer = nextCtx.player;
    let compWinLogs = nextCtx.logs;
    for (const tid of winTechIds) {
      const isPrimaryOrSecret = tid === compWinPlayer.activeTechniqueId || tid === compWinPlayer.activeSecretArtId;
      const compRes = advanceCombatTechniqueComprehension(
        compWinPlayer,
        tid,
        nextCtx.world.day,
        isPrimaryOrSecret ? 10 : 5,
        true
      );
      compWinPlayer = compRes.player;
      if (compRes.leveledUp && compRes.techName) {
        compWinLogs = addLog(
          compWinLogs,
          nextCtx.world.day,
          'tu_luyen',
          `Thắng trận cảm ngộ: "${compRes.techName}" tiến tới ${COMPREHENSION_LEVEL_META[compRes.nextLevel].label}!`
        );
      }
    }
    nextCtx = { ...nextCtx, player: compWinPlayer, logs: compWinLogs };

    const beastRes = awardBeastCombatXp(
      nextCtx.player,
      settledCombat.enemyRealmIndex,
      35 + settledCombat.enemyRealmIndex * 25,
      nextCtx.world.day,
      nextCtx.logs,
      { isSpar: Boolean(settledCombat.isSpar) }
    );
    nextCtx = { ...nextCtx, player: beastRes.player, logs: beastRes.logs };

    if (settledCombat.enemyId) {
      const ruinWin = handleRuinGuardianWin(nextCtx.player, nextCtx.world, nextCtx.logs, settledCombat.enemyId);
      nextCtx = { ...nextCtx, player: ruinWin.player, logs: ruinWin.logs };

      const enemyDef = ENEMY_MAP[settledCombat.enemyId];
      if (enemyDef?.isBoss) {
        let bPlayer = ensureWorld5DPlayerFields(nextCtx.player);
        const alreadyDefeated = (bPlayer.defeatedBossIds ?? []).includes(enemyDef.id);
        const bundle = alreadyDefeated
          ? (enemyDef.repeatRewards ?? enemyDef.firstKillRewards)
          : (enemyDef.firstKillRewards ?? enemyDef.repeatRewards);

        const bossRewardStones = settledCombat.rewardSpiritStones ?? bundle?.spiritStones ?? 0;
        const bossRewardExp = settledCombat.rewardExp ?? bundle?.exp ?? 0;
        const bossRewardItems = settledCombat.rewardItems ?? bundle?.items ?? [];

        if (bossRewardStones) {
          bPlayer = { ...bPlayer, spiritStones: bPlayer.spiritStones + bossRewardStones };
        }
        if (bundle?.reputation) {
          bPlayer = { ...bPlayer, reputation: bPlayer.reputation + bundle.reputation };
        }
        if (bossRewardExp) {
          bPlayer = grantPlayerExp(bPlayer, bossRewardExp).player;
        }
        const bossLocName = LOCATION_MAP[nextCtx.world.locationId]?.name;
        for (const drop of bossRewardItems) {
          bPlayer = addItemToInventory(bPlayer, drop.itemId, drop.qty, {
            sourceType: 'loot_boss',
            sourceLabel: `Hạ Boss ${enemyDef.name}`,
            detail: alreadyDefeated ? 'Tái chiến' : 'Thủ sát lần đầu',
            locationName: bossLocName,
            day: nextCtx.world.day,
          });
        }

        const nextDefeated = alreadyDefeated
          ? (bPlayer.defeatedBossIds ?? [])
          : [...(bPlayer.defeatedBossIds ?? []), enemyDef.id];

        bPlayer = {
          ...bPlayer,
          defeatedBossIds: nextDefeated,
          bossLastKillDay: {
            ...(bPlayer.bossLastKillDay ?? {}),
            [enemyDef.id]: nextCtx.world.day,
          },
        };

        const killLabel = alreadyDefeated ? 'Tái chiến thắng lợi' : 'Thủ sát';
        nextCtx = {
          ...nextCtx,
          player: bPlayer,
          logs: addLog(
            nextCtx.logs,
            nextCtx.world.day,
            'chien_dau',
            `${killLabel} Boss ${enemyDef.name}${bundle?.spiritStones ? ` (+${bundle.spiritStones} LT)` : ''}!`
          ),
        };
      }
    }
  }

  // Stage 11: Roaming Boss defeat resolution / combat lock release
  if (settledCombat.enemyId) {
    const rbDef = ROAMING_BOSS_DEFS.find((d) => d.enemyId === settledCombat.enemyId);
    if (rbDef) {
      if (result === 'win') {
        const rbRes = resolveRoamingBossDefeat(nextCtx.world, rbDef.id);
        let rbPlayer = nextCtx.player;
        const dropLabels: string[] = [];
        const rbLocName = LOCATION_MAP[nextCtx.world.locationId]?.name;
        for (const rw of rbRes.rewards) {
          rbPlayer = addItemToInventory(rbPlayer, rw.itemId, rw.qty, {
            sourceType: 'loot_boss',
            sourceLabel: `Boss lưu động ${rbDef.name}`,
            locationName: rbLocName,
            day: nextCtx.world.day,
          });
          dropLabels.push(`${rw.qty}× ${ITEM_MAP[rw.itemId]?.name ?? rw.itemId}`);
        }
        rbPlayer = {
          ...rbPlayer,
          roamingBossFirstKills: Array.from(new Set([...(rbPlayer.roamingBossFirstKills ?? []), rbDef.id])),
        };
        nextCtx = {
          ...nextCtx,
          player: rbPlayer,
          world: rbRes.world,
          logs: addLog(
            nextCtx.logs,
            nextCtx.world.day,
            'chien_dau',
            `Đánh bại Boss lưu động ${rbDef.name}! Thu được: ${dropLabels.join(', ')}. (Tái xuất dự kiến ngày ${rbRes.respawnDay})`
          ),
        };
      } else {
        nextCtx = {
          ...nextCtx,
          world: setRoamingBossInCombat(nextCtx.world, rbDef.id, false),
        };
      }
    }
  }

  if (nextCtx.player.secretRealmRun && !nextCtx.player.secretRealmRun.finished) {
    const srCombat = handleSecretRealmCombatResult(
      nextCtx.player,
      nextCtx.world,
      nextCtx.logs,
      result === 'win',
      settledCombat.enemyId,
      settledCombat.npcId
    );
    nextCtx = { ...nextCtx, player: srCombat.player, logs: srCombat.logs };
  }

  if (settledCombat.npcId && !settledCombat.isSpar && result === 'win') {
    const slainNpc = nextCtx.npcs.find((n) => n.id === settledCombat.npcId);
    const npcs = nextCtx.npcs.map((n) =>
      n.id === settledCombat.npcId
        ? { ...n, alive: false, deathReason: `Bị ${nextCtx.player.name} đánh bại trong trận sinh tử.` }
        : n
    );
    const factionId = slainNpc?.faction.includes('Thanh Vân')
      ? 'thanh_van'
      : slainNpc?.faction.includes('Lâm')
        ? 'lam_gia'
        : slainNpc?.faction.includes('U Minh')
          ? 'u_minh_giao'
          : undefined;
    const kr = recordKarma(
      nextCtx.player,
      nextCtx.world,
      nextCtx.logs,
      -20,
      `Đánh bại và lấy mạng ${slainNpc?.name ?? settledCombat.enemyName} trong trận sinh tử`,
      factionId
    );
    nextCtx = { ...nextCtx, npcs, player: kr.player, world: kr.world, logs: kr.logs };
  }

  if (settledCombat.summaryText) {
    nextCtx = {
      ...nextCtx,
      logs: addLog(nextCtx.logs, nextCtx.world.day, 'chien_dau', settledCombat.summaryText),
    };
  }

  if (result === 'lose' && !settledCombat.isSpar) {
    nextCtx = {
      ...nextCtx,
      gameOverReason: settledCombat.summaryText ?? 'Trọng thương vẫn lạc trong chiến đấu.',
      endingType: 'death',
    };
  } else if (result === 'win') {
    nextCtx = dispatchQuestEvent(nextCtx, {
      kind: 'combat_win',
      enemyId: settledCombat.enemyId,
      isBoss: Boolean(settledCombat.enemyId && ENEMY_MAP[settledCombat.enemyId]?.isBoss),
    });
  } else {
    nextCtx = updateQuestProgress(nextCtx);
  }

  return { ctx: nextCtx, combat: settledCombat };
}

export function finalizeCombatOutcome(input: SimContext, combat: CombatState): SimContext {
  return settleFinishedCombat(input, combat).ctx;
}

export function careForBeastAction(
  input: SimContext,
  uid: string,
  action: 'feed_herb' | 'feed_core' | 'train' | 'heal' | 'toggle_role'
): { ctx: SimContext; message: string; ok: boolean } {
  if (action !== 'toggle_role' && isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG, ok: false };
  }
  const res = careForBeast(toSaveSnapshot(input), uid, action);
  let nextCtx = fromSaveSnapshot(res.save);
  if (res.ok && res.daysSpent && res.daysSpent > 0) {
    nextCtx = advanceTime(nextCtx, res.daysSpent, { suppressEvents: true }).ctx;
  }
  if (res.ok && action !== 'toggle_role') {
    nextCtx = dispatchQuestEvent(nextCtx, { kind: 'companion_care', beastId: uid, action });
  }
  return { ctx: nextCtx, message: res.message, ok: res.ok };
}

export function interactWithFactionAction(
  input: SimContext,
  factionId: string,
  action: 'donate' | 'befriend' | 'provoke' | 'ally' | 'break_ally'
): { ctx: SimContext; message: string; ok: boolean } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG, ok: false };
  }
  const res = interactWithFaction(toSaveSnapshot(input), factionId, action);
  let nextCtx = fromSaveSnapshot(res.save);
  if (res.ok && res.daysSpent && res.daysSpent > 0) {
    nextCtx = advanceTime(nextCtx, res.daysSpent, { suppressEvents: true }).ctx;
  }
  return { ctx: nextCtx, message: res.message, ok: res.ok };
}

export function participateInWarAction(
  input: SimContext,
  warId: string,
  sideFactionId: string,
  mode: 'skirmish' | 'supply' | 'mediate'
): { ctx: SimContext; message: string; ok: boolean } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, message: SECLUSION_LOCK_MSG, ok: false };
  }
  const effStats = getEffectiveStats(input.player, input.world);
  const res = participateInWar(toSaveSnapshot(input), warId, sideFactionId, mode, effStats);
  let nextCtx = fromSaveSnapshot(res.save);
  if (res.ok && res.daysSpent && res.daysSpent > 0) {
    nextCtx = advanceTime(nextCtx, res.daysSpent, { suppressEvents: true }).ctx;
  }
  return { ctx: nextCtx, message: res.message, ok: res.ok };
}

// =========================================================================
// PHASE 4 ENGINE ACTION WRAPPERS (Cave, Garden, Seclusion, Realms, Ruins, Forged, Formations, Heart Demon)
// =========================================================================

export function acquireOrMoveCaveAction(
  input: SimContext,
  templateId: string,
  mode: 'rent' | 'buy'
): { ctx: SimContext; ok: boolean; message: string } {
  const res = acquireOrMoveCave(input.player, input.world, input.logs, templateId, mode);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function upgradeCaveGradeAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  const res = upgradeCaveGrade(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function payCaveArrearsAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  const res = payCaveArrears(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function startCaveBuildingAction(
  input: SimContext,
  buildingId: Parameters<typeof startBuildingUpgrade>[3]
): { ctx: SimContext; ok: boolean; message: string } {
  const res = startBuildingUpgrade(input.player, input.world, input.logs, buildingId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function plantHerbSeedAction(
  input: SimContext,
  plotIndex: number,
  seedItemId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = plantHerbSeed(input.player, input.world, input.logs, plotIndex, seedItemId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function careHerbPlotAction(
  input: SimContext,
  plotIndex: number,
  action: 'water' | 'fertilize' | 'treat_pest'
): { ctx: SimContext; ok: boolean; message: string } {
  const res = careHerbPlot(input.player, input.world, input.logs, plotIndex, action);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function harvestHerbPlotAction(
  input: SimContext,
  plotIndex: number
): { ctx: SimContext; ok: boolean; message: string } {
  const res = harvestHerbPlot(input.player, input.world, input.logs, plotIndex);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function repelCaveAttackAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  const res = repelCaveAttack(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function startSeclusionAction(
  input: SimContext,
  mode: Parameters<typeof startSeclusion>[3],
  plannedDays: number,
  spendStonesPerDay: number
): { ctx: SimContext; ok: boolean; message: string } {
  const res = startSeclusion(input.player, input.world, input.logs, mode, plannedDays, spendStonesPerDay);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function stepSeclusionAction(
  input: SimContext,
  days: number
): { ctx: SimContext; ok: boolean; message: string } {
  if (!input.player.seclusion?.active) {
    return { ctx: input, ok: false, message: 'Chưa bắt đầu bế quan.' };
  }
  const safeStep = Math.max(1, Math.min(90, Math.floor(days)));
  const remaining = Math.max(1, input.player.seclusion.plannedDays - input.player.seclusion.elapsedDays);
  const actual = Math.min(safeStep, remaining);
  const adv = advanceTime(input, actual, { suppressEvents: true });
  const actualDays = Math.max(0, adv.ctx.world.day - input.world.day);
  return {
    ctx: adv.ctx,
    ok: true,
    message: adv.ctx.player.seclusion?.summary || `Đã bế quan thêm ${actualDays} ngày.`,
  };
}

export function cancelSeclusionAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  const res = cancelSeclusion(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function equipForgedAction(
  input: SimContext,
  uid: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = equipForgedInstance(input.player, uid);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const logs = addLog(input.logs, input.world.day, 'che_tao', res.message);
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs }, ok: true, message: res.message };
}

export function unequipForgedAction(
  input: SimContext,
  slot: Parameters<typeof unequipForgedSlot>[1]
): SimContext {
  return { ...input, player: clampPlayerVitals(unequipForgedSlot(input.player, slot)) };
}

export function repairForgedAction(
  input: SimContext,
  uid: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = repairForgedEquipment(input.player, input.world.day, input.logs, uid);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function salvageForgedAction(
  input: SimContext,
  uid: string
): { ctx: SimContext; ok: boolean; value: number; message: string } {
  const res = salvageForgedEquipment(input.player, input.world.day, input.logs, uid);
  if (!res.ok) return { ctx: input, ok: false, value: 0, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, value: res.value, message: res.message };
}

export function selectFurnaceAction(
  input: SimContext,
  itemId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = selectActiveFurnace(input.player, itemId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player }, ok: true, message: res.message };
}

export function deployFormationWrapperAction(
  input: SimContext,
  typeId: Parameters<typeof deployFormationAction>[3],
  scope: Parameters<typeof deployFormationAction>[4]
): { ctx: SimContext; ok: boolean; message: string } {
  const res = deployFormationAction(input.player, input.world, input.logs, typeId, scope);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function maintainFormationWrapperAction(
  input: SimContext,
  uid: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = maintainFormationAction(input.player, input.world, input.logs, uid);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function dismantleFormationWrapperAction(
  input: SimContext,
  uid: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = dismantleFormationAction(input.player, input.world, input.logs, uid);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function enterSecretRealmAction(
  input: SimContext,
  realmId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = enterSecretRealm(input.player, input.world, input.npcs, input.logs, realmId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return {
    ctx: { ...input, player: res.player, world: res.world, logs: res.logs },
    ok: true,
    message: res.message,
  };
}

export function exploreSecretRealmFloorAction(input: SimContext): {
  ctx: SimContext;
  ok: boolean;
  message: string;
  startEnemyId?: string;
} {
  const eff = getEffectiveStats(input.player, input.world);
  const res = exploreSecretRealmFloor(input.player, input.world, input.npcs, input.logs, eff);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  let nextCtx: SimContext = { ...input, player: res.player, logs: res.logs };
  if (!res.startEnemyId) {
    nextCtx = advanceTime(nextCtx, 1, { suppressEvents: true }).ctx;
  }
  return {
    ctx: updateQuestProgress(nextCtx),
    ok: true,
    message: res.message,
    startEnemyId: res.startEnemyId,
  };
}

export function resolveSecretRealmEncounterAction(
  input: SimContext,
  choiceId: string
): {
  ctx: SimContext;
  ok: boolean;
  message: string;
  startEnemyId?: string;
  startNpcId?: string;
} {
  const eff = getEffectiveStats(input.player, input.world);
  const res = resolveSecretRealmEncounter(input.player, input.world, input.npcs, input.logs, choiceId, eff);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return {
    ctx: updateQuestProgress({ ...input, player: res.player, npcs: res.npcs, logs: res.logs }),
    ok: true,
    message: res.message,
    startEnemyId: res.startEnemyId,
    startNpcId: res.startNpcId,
  };
}

export function advanceSecretRealmFloorAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  const res = advanceSecretRealmFloor(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const adv = advanceTime({ ...input, player: res.player, logs: res.logs }, 1, { suppressEvents: true });
  return { ctx: adv.ctx, ok: true, message: res.message };
}

export function restInsideSecretRealmAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const res = restInsideSecretRealm(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const adv = advanceTime({ ...input, player: res.player, logs: res.logs }, 1, { suppressEvents: true });
  return { ctx: adv.ctx, ok: true, message: res.message };
}

export function retreatSecretRealmAction(input: SimContext): { ctx: SimContext; ok: boolean; message: string } {
  const wasFinished = Boolean(input.player.secretRealmRun?.finished);
  if (!wasFinished && isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const res = retreatSecretRealm(input.player, input.world, input.logs);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  let nextCtx: SimContext = { ...input, player: res.player, logs: res.logs };
  if (!wasFinished) {
    nextCtx = advanceTime(nextCtx, 2, { suppressEvents: true }).ctx;
  }
  return { ctx: nextCtx, ok: true, message: res.message };
}

export function inspectLocationSecretsAction(
  input: SimContext,
  mode: LocationInspectMode = 'observe'
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const eff = getEffectiveStats(input.player, input.world);
  const res = inspectLocationSecrets(input.player, input.world, input.logs, eff, mode);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const nextCtx = advanceTime(
    { ...input, player: res.player, world: res.world, logs: res.logs },
    res.daysSpent,
    { suppressEvents: true }
  ).ctx;
  return { ctx: updateQuestProgress(nextCtx), ok: true, message: res.message };
}

export function resolveLocationSecretNodeAction(
  input: SimContext,
  nodeId: string,
  approach: 'deduce' | 'element' | 'item' | 'force'
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const eff = getEffectiveStats(input.player, input.world);
  const res = resolveLocationSecretNode(input.player, input.world, input.logs, nodeId, approach, eff);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const nextCtx = advanceTime(
    { ...input, player: res.player, world: res.world, logs: res.logs },
    1,
    { suppressEvents: true }
  ).ctx;
  return { ctx: updateQuestProgress(nextCtx), ok: true, message: res.message };
}

export function resolveStage12InheritanceAction(
  input: SimContext,
  inheritanceId: string,
  decision: 'accept' | 'decline'
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const eff = getEffectiveStats(input.player, input.world);
  const res = resolveInheritanceChoice(input.player, input.world, input.logs, inheritanceId, decision, eff);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const nextCtx = advanceTime(
    { ...input, player: res.player, world: res.world, logs: res.logs },
    1,
    { suppressEvents: true }
  ).ctx;
  return { ctx: updateQuestProgress(nextCtx), ok: true, message: res.message };
}

export function exploreRuinAction(
  input: SimContext,
  ruinId: string
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const res = exploreRuinSite(input.player, input.world, input.logs, ruinId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const adv = advanceTime({ ...input, player: res.player, logs: res.logs }, 1, { suppressEvents: true });
  return { ctx: adv.ctx, ok: true, message: res.message };
}

export function attemptRuinPuzzleAction(
  input: SimContext,
  ruinId: string,
  useAltItem = false
): { ctx: SimContext; ok: boolean; solved: boolean; message: string } {
  const eff = getEffectiveStats(input.player, input.world);
  const res = attemptRuinPuzzle(input.player, input.world, input.logs, ruinId, eff, useAltItem);
  if (!res.ok) return { ctx: input, ok: false, solved: res.solved, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, solved: res.solved, message: res.message };
}

export function challengeRuinGuardianAction(
  input: SimContext,
  ruinId: string
): { ok: boolean; enemyId?: string; message: string } {
  return canChallengeRuinGuardian(input.player, input.world, ruinId);
}

export function claimRuinInheritanceAction(
  input: SimContext,
  ruinId: string
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const eff = getEffectiveStats(input.player, input.world);
  const res = claimRuinInheritance(input.player, input.world, input.logs, ruinId, eff);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const adv = advanceTime({ ...input, player: res.player, world: res.world, logs: res.logs }, 2, { suppressEvents: true });
  return { ctx: adv.ctx, ok: true, message: res.message };
}

export function resolveHeartDemonAction(
  input: SimContext,
  choiceId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const eff = getEffectiveStats(input.player);
  const res = resolveHeartDemon(input.player, input.world, input.logs, choiceId, eff);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

// =========================================================================
// PHASE 5A ENGINE ACTION WRAPPERS (12-slot equipment, sockets, enhance, refine, techniques)
// =========================================================================

export function getExtendedStats(player: PlayerState, world?: WorldState): ExtendedStats {
  const total = createEmptyExtendedStats();
  addExtendedStats(total, computeEquipmentBonuses(player).extended);
  addExtendedStats(total, computeTechniqueBonuses(player).extended);
  addExtendedStats(total, computeActivePillBuffBonuses(player).extended);
  const forgedAgg = getForgedEquipAggregate(player);
  addExtendedStats(total, {
    tribulationResistPct: forgedAgg.tribulationResistPct,
    critPct: forgedAgg.critPct,
    armorPenPct: forgedAgg.armorPenPct,
  });
  const formAgg = getFormationAggregate(player, world);
  addExtendedStats(total, {
    tribulationResistPct: formAgg.tribulationResistPct,
  });
  const daoAgg = getDaoFortuneAggregate(player);
  addExtendedStats(total, {
    critPct: daoAgg.critPct,
    lifestealPct: daoAgg.lifestealPct,
    tribulationResistPct: daoAgg.tribulationResistPct,
    pillEffPct: daoAgg.pillEffPct,
  });
  const setAgg = computeActiveEquipmentSetBonuses(player);
  addExtendedStats(total, setAgg.extended);
  if (setAgg.tribulationWardPct > 0) {
    addExtendedStats(total, { tribulationResistPct: setAgg.tribulationWardPct });
  }
  const traitRoot = SPIRIT_ROOT_MAP[player.spiritRootId];
  const traitPhys = PHYSIQUE_MAP[player.physiqueId];
  const traitTal = TALENT_MAP[player.talentId];
  for (const tp of [traitRoot?.pctBonus, traitPhys?.pctBonus, traitTal?.pctBonus]) {
    if (!tp) continue;
    addExtendedStats(total, {
      critPct: tp.critPct ?? 0,
      evaPct: tp.evaPct ?? 0,
      elementResPct: tp.elemResPct ?? 0,
      lifestealPct: tp.lifestealPct ?? 0,
    });
  }
  addExtendedStats(total, {
    elementDmgPct: (traitRoot?.elementDmgPct ?? 0) + (traitPhys?.elementDmgPct ?? 0),
    beastDmgPct: traitTal?.beastDmgBonusPct ?? 0,
    tribulationResistPct: (traitPhys?.tribulationResistPct ?? 0) + (traitTal?.tribulationResistPct ?? 0),
  });
  return clampExtendedStats(total);
}

export function equipItemToSlotAction(
  input: SimContext,
  itemId: string,
  slot?: EquipSlot
): { ctx: SimContext; ok: boolean; message: string } {
  const res = equipItemToSlot(input.player, input.world, input.logs, itemId, slot);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function unequipItemFromSlotAction(
  input: SimContext,
  slot: EquipSlot
): { ctx: SimContext; ok: boolean; message: string } {
  const res = unequipItemFromSlot(input.player, input.world, input.logs, slot);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function enhanceEquippedSlotAction(
  input: SimContext,
  slot: EquipSlot
): { ctx: SimContext; ok: boolean; success: boolean; message: string } {
  const res = enhanceEquippedSlot(input.player, input.world, input.logs, slot);
  if (!res.ok) return { ctx: input, ok: false, success: false, message: res.message };
  return {
    ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs },
    ok: true,
    success: res.success,
    message: res.message,
  };
}

export function refineEquippedSlotAction(
  input: SimContext,
  slot: EquipSlot
): { ctx: SimContext; ok: boolean; message: string } {
  const res = refineEquippedSlot(input.player, input.world, input.logs, slot);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function socketStoneAction(
  input: SimContext,
  slot: EquipSlot,
  stoneItemId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = socketStoneIntoSlot(input.player, input.world, input.logs, slot, stoneItemId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function unsocketStoneAction(
  input: SimContext,
  slot: EquipSlot
): { ctx: SimContext; ok: boolean; message: string } {
  const res = unsocketStoneFromSlot(input.player, input.world, input.logs, slot);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function appraiseEquippedSlotAction(
  input: SimContext,
  slot: EquipSlot
): { ctx: SimContext; ok: boolean; message: string } {
  const res = appraiseEquippedSlot(input.player, input.world, input.logs, slot);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function repairEquippedSlotAction(
  input: SimContext,
  slot: EquipSlot
): { ctx: SimContext; ok: boolean; message: string } {
  const res = repairEquippedSlot(input.player, input.world, input.logs, slot);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function toggleSecondaryTechniqueAction(
  input: SimContext,
  techId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = toggleSecondaryTechnique(input.player, input.world, input.logs, techId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

export function setActiveSecretArtAction(
  input: SimContext,
  techId: string | null
): { ctx: SimContext; ok: boolean; message: string } {
  const res = setActiveSecretArt(input.player, input.world, input.logs, techId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs }, ok: true, message: res.message };
}

// =========================================================================
// PHASE 5B COMPANION COMBAT ACTION WRAPPERS
// =========================================================================

export function summonCompanionAction(
  combat: CombatState,
  player: PlayerState,
  beastUid: string,
  world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message: string } {
  return summonCompanionInCombat(combat, player, beastUid, world);
}

export function recallCompanionAction(
  combat: CombatState,
  player: PlayerState,
  beastUid: string
): { combat: CombatState; player: PlayerState; ok: boolean; message: string } {
  return recallCompanionInCombat(combat, player, beastUid);
}

export function executeCompanionAction(
  combat: CombatState,
  player: PlayerState,
  action: CompanionAction,
  world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message?: string } {
  const res = runCompanionActionCore(combat, player, action, world);
  if (!res.ok || res.combat.finished) return res;
  let nextCombat = updateBossPhase(res.combat);
  const allEnemiesDefeated = nextCombat.isTribulation ? nextCombat.enemyHp <= 0 : !hasAnyAliveEnemy(nextCombat);
  if (allEnemiesDefeated) {
    if (nextCombat.isTribulation && (nextCombat.tribulationWave ?? 1) < (nextCombat.tribulationTotalWaves ?? 1)) {
      return { combat: advanceTribulationWave(nextCombat), player: res.player, ok: true };
    }
    const winRes = finishCombatWin({ ...nextCombat, fleeBonus: 0 }, res.player);
    return { combat: winRes.combat, player: winRes.player, ok: true };
  }
  return { ...res, combat: nextCombat };
}

export function autoPlayCompanionTurnAction(
  combat: CombatState,
  player: PlayerState,
  world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message?: string } {
  const actor = combat.activeTurnActor;
  if (!actor || actor === 'player' || actor === 'enemy') {
    return { combat, player, ok: false, message: 'Không phải lượt linh thú.' };
  }
  const unit = (combat.companions ?? []).find((c) => c.uid === actor && !c.defeated && !c.recalled);
  if (!unit) return { combat, player, ok: false, message: 'Linh thú không hợp lệ.' };
  const aiAct = pickAiCompanionAction(combat, unit, player);
  return executeCompanionAction(combat, player, aiAct, world);
}

export function executeComboAction(
  combat: CombatState,
  player: PlayerState,
  beastUid: string,
  world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message?: string } {
  const eff = getEffectiveStats(player, world);
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const res = runComboActionCore(combat, player, beastUid, eff.atk, tech?.element);
  if (!res.ok || res.combat.finished) return res;
  let nextCombat = updateBossPhase(res.combat);
  const allEnemiesDefeated = nextCombat.isTribulation ? nextCombat.enemyHp <= 0 : !hasAnyAliveEnemy(nextCombat);
  if (allEnemiesDefeated) {
    if (nextCombat.isTribulation && (nextCombat.tribulationWave ?? 1) < (nextCombat.tribulationTotalWaves ?? 1)) {
      return { combat: advanceTribulationWave(nextCombat), player: res.player, ok: true, message: res.message };
    }
    const winRes = finishCombatWin({ ...nextCombat, fleeBonus: 0 }, res.player);
    return { combat: winRes.combat, player: winRes.player, ok: true, message: res.message };
  }
  return { ...res, combat: nextCombat };
}

export function setCompanionControlModeAction(
  combat: CombatState,
  mode: 'manual' | 'auto'
): CombatState {
  return { ...combat, companionControlMode: mode };
}

export function setAutoBattleModeAction(
  combat: CombatState,
  enabled: boolean
): CombatState {
  return {
    ...combat,
    autoBattle: enabled,
    companionControlMode: enabled ? 'auto' : 'manual',
  };
}

export type AutoPlayerChoice =
  | { kind: 'skill'; skill: SkillDef; targetId?: string }
  | { kind: 'basic_attack'; targetId?: string }
  | { kind: 'defend' }
  | { kind: 'cleanse' }
  | { kind: 'item'; itemId: string }
  | { kind: 'combo'; beastUid: string };

export function pickAiPlayerCombatAction(
  combat: CombatState,
  player: PlayerState
): AutoPlayerChoice {
  const eff = getEffectiveStats(player);
  const tech = TECHNIQUE_MAP[player.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const target = selectAliveEnemyTarget(combat, combat.selectedEnemyTargetId);
  const targetId = target?.uid;
  const hpPct = player.stats.hp / Math.max(1, eff.maxHp);
  const healBanned = combat.playerStatuses.some((s) => s.id === 'heal_ban' && s.turns > 0);
  const hasShield = combat.playerStatuses.some((s) => s.id === 'shield' && s.turns > 0);
  const isStunned = combat.playerStatuses.some((s) => (s.id === 'stun' || s.id === 'freeze') && s.turns > 0);

  // 1. Survival priority when HP < 38%
  if (hpPct < 0.38 && !isStunned) {
    if (!healBanned) {
      const healItem = player.inventory
        .filter((it) => {
          if (it.qty <= 0) return false;
          const def = ITEM_MAP[it.itemId];
          if (!def || (def.consumable?.hp ?? 0) <= 0) return false;
          const val = validateCombatItemUsage(player, combat, def);
          if (!val.ok) return false;
          // Auto Combat NEVER auto-consumes over-realm pills unless explicitly opted in
          if (def.category === 'dan_duoc' && val.isOverRealm && !player.combatAutoOverRealmPill) {
            return false;
          }
          return true;
        })
        .sort(
          (a, b) =>
            (ITEM_MAP[a.itemId]?.consumable?.hp ?? 0) - (ITEM_MAP[b.itemId]?.consumable?.hp ?? 0)
        )[0];
      if (healItem) return { kind: 'item', itemId: healItem.itemId };

      const healSkill = tech.skills.find(
        (sk) =>
          sk.type === 'heal' &&
          canCastTechnique(player, combat, sk, getSkillMpCost(player, sk), tech).ok
      );
      if (healSkill) return { kind: 'skill', skill: healSkill };
    }
    if (!hasShield) {
      const shieldItem = player.inventory.find((it) => {
        if (it.qty <= 0) return false;
        const def = ITEM_MAP[it.itemId];
        if (!def || (def.consumable?.shield ?? 0) <= 0) return false;
        const val = validateCombatItemUsage(player, combat, def);
        if (!val.ok) return false;
        if (def.category === 'dan_duoc' && val.isOverRealm && !player.combatAutoOverRealmPill) {
          return false;
        }
        return true;
      });
      if (shieldItem) return { kind: 'item', itemId: shieldItem.itemId };
    }
    if (!combat.playerDefending) {
      return { kind: 'defend' };
    }
  }

  // 2. Cleanse severe debuffs
  const debuffs = combat.playerStatuses.filter((s) => !s.isBuff && s.turns > 0);
  const hasSevereDebuff = debuffs.some(
    (s) => s.id === 'poison' || s.id === 'burn' || s.id === 'weak' || s.id === 'armor_break'
  );
  if (
    !isStunned &&
    (debuffs.length >= 2 || hasSevereDebuff) &&
    canCastTechnique(player, combat, CLEANSE_SKILL, CLEANSE_SKILL.mpCost).ok
  ) {
    return { kind: 'cleanse' };
  }

  // 3. Coordinate combo attack with a living companion when ready
  const playerMpSealed = combat.playerStatuses.some((s) => s.id === 'mp_seal' && s.turns > 0);
  if (
    !isStunned &&
    !playerMpSealed &&
    target &&
    (combat.comboCooldown ?? 0) <= 0
  ) {
    const liveCompanions = (combat.companions ?? []).filter(
      (c) =>
        !c.defeated &&
        !c.recalled &&
        c.hp > 0 &&
        !c.statuses.some((s) => (s.id === 'stun' || s.id === 'freeze' || s.id === 'mp_seal') && s.turns > 0)
    );
    for (const c of liveCompanions) {
      const combo = findComboForBeast(c.element, tech.element);
      if (combo && player.stats.mp >= combo.playerMpCost && c.mp >= combo.beastMpCost) {
        return { kind: 'combo', beastUid: c.uid };
      }
    }
  }

  // 4. Cast best elemental-matched offensive skill (skips full immunity, exploits Boss weakness!)
  const enemyDefObj = combat.enemyId ? ENEMY_MAP[combat.enemyId] : undefined;
  const enemyEls = target?.elements ?? combat.enemyElements ?? [combat.enemyElement];
  const enemyRes = target?.resMap ?? combat.enemyResMap ?? enemyDefObj?.elementResMap ?? {};
  const enemyImm = target?.immunities ?? combat.enemyImmunities ?? enemyDefObj?.immunities ?? [];
  const offensive = tech.skills
    .filter(
      (sk) =>
        sk.powerMult > 0 &&
        sk.type !== 'heal' &&
        sk.type !== 'support' &&
        canCastTechnique(player, combat, sk, getSkillMpCost(player, sk), tech).ok
    )
    .map((sk) => {
      const skEls = getSkillElements(sk, tech.element);
      const elemRel = computeElementInteraction(skEls, enemyEls, enemyRes, 0, enemyImm);
      const effectivePower = elemRel.relation === 'mien_nhiem' ? 0 : sk.powerMult * elemRel.mult;
      return { sk, effectivePower, relation: elemRel.relation };
    })
    .filter((entry) => entry.effectivePower > 0)
    .sort((a, b) => b.effectivePower - a.effectivePower);
  if (offensive.length > 0) {
    return { kind: 'skill', skill: offensive[0].sk, targetId };
  }

  // 5. Cast support skill if healthy and not already buffed
  if (hpPct > 0.6 && !combat.playerStatuses.some((s) => s.id === 'atk_up' && s.turns > 0)) {
    const buffSk = tech.skills.find(
      (sk) =>
        sk.type === 'support' &&
        canCastTechnique(player, combat, sk, getSkillMpCost(player, sk), tech).ok
    );
    if (buffSk) return { kind: 'skill', skill: buffSk };
  }

  // 6. Fallback 0-MP basic attack
  return { kind: 'basic_attack', targetId };
}

function estimateEnemyIncomingHit(combat: CombatState, player: PlayerState): number {
  const eff = getEffectiveStats(player);
  const ext = getExtendedStats(player);
  const derived = computeCombatDerivedStats(player, eff, ext, combat.playerStatuses);
  const nextSk = evaluateEnemyAiSkill(combat, player);
  if (nextSk.powerMult <= 0) return 0;
  const ePhys = isSkillPhysical(nextSk);
  const eAtk = ePhys ? combat.enemyAtk : combat.enemyMagAtk ?? combat.enemyAtk;
  const suppress = getRealmSuppressionMult(combat.enemyRealmIndex, player.realmIndex);
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const pRoot = SPIRIT_ROOT_MAP[player.spiritRootId];
  const pElements = pRoot && pRoot.elements.length > 0 ? pRoot.elements : tech?.element ? [tech.element] : [];
  const eElements = getSkillElements(nextSk, combat.enemyElement);
  const preview = resolveDefenseAndDamage({
    atkPower: eAtk,
    powerMult: nextSk.powerMult,
    realmSuppression: suppress,
    isPhysical: ePhys,
    atkElements: eElements,
    defElements: pElements,
    defFlatElemResPct: derived.elementResPct,
    defPhysDef: derived.physDef,
    defMagDef: derived.magDef,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: combat.enemyStatuses,
    defenderStatuses: combat.playerStatuses,
    defenderDefending: combat.playerDefending,
    rolls: { hit: 0, crit: 100, variance: 1.0 },
  });
  const fx = collectActiveSpecialEffects(player);
  return fx.dmgReductionPct > 0
    ? Math.max(1, Math.round(preview.finalDamage * (1 - fx.dmgReductionPct / 100)))
    : preview.finalDamage;
}

export function autoPlayPlayerTurnAction(
  combat: CombatState,
  player: PlayerState,
  world?: WorldState
): { combat: CombatState; player: PlayerState; ok: boolean; message?: string } {
  const activeActor = combat.activeTurnActor ?? (combat.isPlayerTurn ? 'player' : 'enemy');
  if (combat.finished || activeActor !== 'player') {
    return { combat, player, ok: false, message: 'Chưa đến lượt chủ nhân.' };
  }

  // Auto-combat checks Nghịch Thiên through the exact same canonical engine function
  // whenever HP is critical OR the enemy's next strike is predicted to be lethal.
  const eff = getEffectiveStats(player, world);
  const predictedDmg = estimateEnemyIncomingHit(combat, player);
  const defCheck = canActivateDefiance(player, combat, eff.maxHp, {
    predictedIncomingDamage: predictedDmg,
  });
  if (defCheck.allowed) {
    const defRes = applyDefianceEmergency(
      player,
      combat,
      world ?? ({ day: 1, locationId: 'loc_dl_binh_an_thon' } as WorldState),
      [],
      eff.maxHp,
      { predictedIncomingDamage: predictedDmg }
    );
    if (defRes.ok) {
      return {
        combat: defRes.combat,
        player: clampPlayerVitals(defRes.player),
        ok: true,
        message: defRes.message,
      };
    }
  } else if (
    player.stats.hp / Math.max(1, eff.maxHp) <= 0.30 &&
    !player.defianceState?.activeInCurrentCombat &&
    (combat.isBossFight || combat.isTribulation || combat.enemyRealmIndex >= player.realmIndex + 1) &&
    !combat.logs.some((l) => l.turn === combat.turn && l.text.includes('Nghịch Thiên chưa kích hoạt'))
  ) {
    combat = {
      ...combat,
      logs: [
        ...combat.logs,
        {
          turn: combat.turn,
          actor: 'system',
          text: `Nghịch Thiên chưa kích hoạt: ${defCheck.reason ?? 'chưa đủ điều kiện.'}`,
          kind: 'system',
        },
      ],
    };
  }

  const choice = pickAiPlayerCombatAction(combat, player);
  if (choice.kind === 'combo') {
    const comboRes = executeComboAction(combat, player, choice.beastUid, world);
    if (comboRes.ok) return comboRes;
    const fallback = executePlayerCombatAction(combat, player, {
      kind: 'basic_attack',
      targetId: selectAliveEnemyTarget(combat, combat.selectedEnemyTargetId)?.uid,
    });
    return { ...fallback, ok: fallback.combat !== combat };
  }
  const res = executePlayerCombatAction(combat, player, choice);
  return { ...res, ok: res.combat !== combat };
}

export function addCustomBeastSkillAction(
  player: PlayerState,
  beastUid: string,
  input: import('../types/game').CustomBeastSkillInput
) {
  return addCustomBeastSkill(player, beastUid, input);
}

export function removeCustomBeastSkillAction(
  player: PlayerState,
  beastUid: string,
  skillId: string
) {
  return removeCustomBeastSkill(player, beastUid, skillId);
}

// =========================================================================
// PHASE 5C ADVANCED COMBAT WRAPPERS (Derived stats, target selection, lock checks)
// =========================================================================

export function getCombatDerivedStatsAction(
  player: PlayerState,
  world?: WorldState,
  playerStatuses: StatusEffect[] = []
): CombatDerivedStats {
  const eff = getEffectiveStats(player, world);
  const ext = getExtendedStats(player, world);
  return computeCombatDerivedStats(player, eff, ext, playerStatuses, world);
}

export function selectEnemyTargetAction(combat: CombatState, targetId: string): CombatState {
  if (combat.finished) return combat;
  const target = selectAliveEnemyTarget(combat, targetId);
  if (!target) return combat;
  return { ...combat, selectedEnemyTargetId: target.uid };
}

export { getSkillLockReason, hasAnyAliveEnemy };

// =========================================================================
// PHASE 5D WORLD EXPANSION WRAPPERS (World Boss Combat)
// =========================================================================

export function startWorldBossCombat(
  input: SimContext,
  bossId: string
): { ok: boolean; combat: CombatState | null; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ok: false, combat: null, message: SECLUSION_LOCK_MSG };
  }
  const boss = ENEMY_MAP[bossId];
  if (!boss || !boss.isBoss) {
    return { ok: false, combat: null, message: 'Không tìm thấy Boss thế giới này.' };
  }
  const loc = LOCATION_MAP[input.world.locationId];
  const atLocation = Boolean(loc?.bossIds?.includes(bossId) || loc?.enemyIds?.includes(bossId));
  if (!atLocation) {
    return { ok: false, combat: null, message: `${boss.name} không hiện diện tại ${loc?.name ?? input.world.locationId}.` };
  }
  const avail = getBossAvailability(input.player, input.world, bossId);
  if (!avail.ok) {
    return { ok: false, combat: null, message: avail.reason ?? 'Boss đang trong thời gian tái xuất.' };
  }
  const combat = initEnemyCombat(input.player, bossId);
  return { ok: true, combat, message: `Khiêu chiến ${boss.name}!` };
}

// =========================================================================
// STAGE 7 – STORY & NARRATIVE ACTION WRAPPERS
// =========================================================================

export function executeDialogueChoiceAction(
  input: SimContext,
  dialogueId: string,
  nodeId: string,
  choiceId: string,
  activeNpcId?: string
): { ctx: SimContext; ok: boolean; message: string; nextNodeId?: string } {
  const res = applyDialogueChoice(
    {
      player: input.player,
      world: input.world,
      npcs: input.npcs,
      quests: input.quests,
      logs: input.logs,
    },
    dialogueId,
    nodeId,
    choiceId,
    activeNpcId
  );
  const nextCtx = updateQuestProgress({
    ...input,
    player: res.player,
    world: res.world,
    npcs: res.npcs,
    quests: res.quests,
    logs: res.logs,
  });
  return {
    ctx: nextCtx,
    ok: res.ok,
    message: res.message,
    nextNodeId: res.nextNodeId,
  };
}

export function confessRomanceAction(
  input: SimContext,
  npcId: string
): { ctx: SimContext; ok: boolean; accepted: boolean; message: string } {
  const res = attemptRomanceConfession(input.player, input.npcs, input.logs, npcId, input.world.day);
  return {
    ctx: { ...input, player: res.player, npcs: res.npcs, logs: res.logs },
    ok: res.ok,
    accepted: res.accepted,
    message: res.message,
  };
}

export function breakRomanceAction(
  input: SimContext,
  npcId: string,
  reason?: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = breakRomanceBond(input.player, input.npcs, input.logs, npcId, input.world.day, reason);
  return {
    ctx: { ...input, player: res.player, npcs: res.npcs, logs: res.logs },
    ok: res.ok,
    message: res.message,
  };
}

export function betrayNpcNarrativeAction(
  input: SimContext,
  npcId: string,
  reason: string
): { ctx: SimContext; message: string } {
  const res = betrayNpcAction(input.player, input.npcs, input.logs, npcId, input.world.day, reason);
  return {
    ctx: { ...input, player: res.player, npcs: res.npcs, logs: res.logs },
    message: res.message,
  };
}

export function triggerEndingAction(
  input: SimContext,
  endingId: EndingId
): { ctx: SimContext; ok: boolean; message: string } {
  if (input.endingId || input.gameOverReason) {
    return { ctx: input, ok: false, message: 'Hành trình đã khép lại với một kết cục trước đó.' };
  }
  const evals = evaluateEndings(input.player, input.world, input.npcs, input.quests);
  const row = evals.find((e) => e.endingId === endingId);
  if (!row || !row.eligible) {
    return { ctx: input, ok: false, message: 'Chưa đủ điều kiện để khép lại con đường theo kết cục này.' };
  }
  const summary = buildEndingSummary(endingId, input.player, input.world, input.npcs);
  const existingUnlocked = input.player.narrative?.unlockedEndings ?? [];
  const unlockedEndings = existingUnlocked.some((u) => u.endingId === endingId)
    ? existingUnlocked
    : [
        ...existingUnlocked,
        {
          endingId,
          unlockedDay: input.world.day,
          reason: summary.subtitle,
        },
      ];
  const player: PlayerState = {
    ...input.player,
    narrative: input.player.narrative
      ? {
          ...input.player.narrative,
          unlockedEndings,
          chosenEndingId: endingId,
          chosenEndingSummary: summary.epilogue,
        }
      : input.player.narrative,
  };
  const logs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Kết cục: ${summary.title} — ${summary.subtitle}.`
  );
  return {
    ctx: {
      ...input,
      player,
      logs,
      gameOverReason: summary.epilogue,
      endingType: endingId === 'truong_sinh_van_dao' ? 'ascension' : 'lifespan',
      endingId,
      endingSummary: summary,
    },
    ok: true,
    message: `Đã đạt kết cục: ${summary.title}!`,
  };
}

// =========================================================================
// GAMEPLAY EXPANSION: AUTO-EQUIP & DETERMINISTIC TIMED ACTIVITIES
// =========================================================================

export function autoEquipAllStrongestFromInventory(
  input: SimContext
): { ctx: SimContext; equippedCount: number; equippedSlots: Partial<Record<EquipSlot, string>>; message: string } {
  let working = input;
  const equippedSlots: Partial<Record<EquipSlot, string>> = {};
  let equippedCount = 0;

  // Score all equippable items currently in inventory and try strongest first (supports dual rings)
  const candidates = working.player.inventory
    .filter((entry) => {
      if (entry.qty <= 0) return false;
      const def = ITEM_MAP[entry.itemId];
      return Boolean(def?.equipSlot && (!def.completeness || def.completeness === 'complete'));
    })
    .map((entry) => ({
      itemId: entry.itemId,
      qty: entry.qty,
      score: evaluateEquipmentPower(ITEM_MAP[entry.itemId], null, working.player).totalScore,
    }))
    .sort((a, b) => b.score - a.score);

  for (const cand of candidates) {
    // Allow dual-ring copies (up to owned qty, max 2 attempts for rings)
    const def = ITEM_MAP[cand.itemId];
    const isRing = Boolean(
      def?.acceptDualRing || def?.equipSlot === 'ring_left' || def?.equipSlot === 'ring_right'
    );
    const maxAttempts = isRing ? Math.min(2, cand.qty) : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const cmp = compareEquipmentCandidates(working.player, cand.itemId);
      if (!cmp || !cmp.recommended || cmp.currentIsForged) break;
      const eqRes = equipItemToSlot(working.player, working.world, working.logs, cand.itemId, cmp.targetSlot);
      if (!eqRes.ok) break;
      working = { ...working, player: clampPlayerVitals(eqRes.player), logs: eqRes.logs };
      equippedSlots[cmp.targetSlot] = cand.itemId;
      equippedCount += 1;
    }
  }

  return {
    ctx: working,
    equippedCount,
    equippedSlots,
    message:
      equippedCount > 0
        ? `Đã tự động trang bị ${equippedCount} món mạnh hơn từ túi đồ.`
        : 'Hiện chưa có trang bị nào mạnh hơn đồ đang mặc.',
  };
}

export function toggleAutoEquipStrongestAction(
  input: SimContext,
  enabled: boolean
): { ctx: SimContext; message: string; equippedSlots?: Partial<Record<EquipSlot, string>>; equippedCount?: number } {
  const baseCtx: SimContext = {
    ...input,
    player: {
      ...input.player,
      autoEquipStrongest: enabled,
    },
  };
  if (!enabled) {
    return {
      ctx: baseCtx,
      message: 'Đã tắt tự động trang bị.',
      equippedCount: 0,
    };
  }
  const sweep = autoEquipAllStrongestFromInventory(baseCtx);
  return {
    ctx: sweep.ctx,
    equippedSlots: sweep.equippedSlots,
    equippedCount: sweep.equippedCount,
    message:
      sweep.equippedCount > 0
        ? `Đã bật tự động trang bị và mặc ngay ${sweep.equippedCount} món mạnh hơn.`
        : 'Đã bật tự động trang bị vật phẩm mạnh nhất.',
  };
}

export function tryAutoEquipItem(
  input: SimContext,
  itemId: string
): { ctx: SimContext; equippedSlot?: EquipSlot; replacedItemId?: string | null; scoreDelta?: number; message?: string } {
  const def = ITEM_MAP[itemId];
  if (
    !def ||
    !def.equipSlot ||
    def.category === 'dan_duoc' ||
    def.category === 'linh_thao' ||
    def.category === 'hat_giong' ||
    def.category === 'phu_luc'
  ) {
    return { ctx: input };
  }
  const rec = findAutoEquipRecommendation(input.player, itemId);
  if (!rec) return { ctx: input };
  const prevItemId = input.player.equipped[rec.targetSlot] ?? null;
  const eqRes = equipItemToSlot(input.player, input.world, input.logs, itemId, rec.targetSlot);
  if (!eqRes.ok) return { ctx: input };
  const prevName = prevItemId ? ITEM_MAP[prevItemId]?.name ?? prevItemId : null;
  const detailMsg = prevName
    ? `Tự động trang bị ${def.name} vào ô ${getEquipSlotShortName(rec.targetSlot)} (thay ${prevName}, +${rec.scoreDelta} điểm).`
    : `Tự động trang bị ${def.name} vào ô ${getEquipSlotShortName(rec.targetSlot)} (+${rec.scoreDelta} điểm).`;
  return {
    ctx: { ...input, player: clampPlayerVitals(eqRes.player), logs: addLog(eqRes.logs, input.world.day, 'tu_luyen', detailMsg) },
    equippedSlot: rec.targetSlot,
    replacedItemId: prevItemId,
    scoreDelta: rec.scoreDelta,
    message: detailMsg,
  };
}

export function startTimedActivityAction(
  input: SimContext,
  kind: ActiveActivityKind,
  label: string,
  opts?: { targetId?: string; scale?: number; spentStones?: number }
): { ctx: SimContext; ok: boolean; message: string; activity?: ActiveActivityState } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  if (input.player.activeActivity?.status === 'in_progress') {
    return {
      ctx: input,
      ok: false,
      message: `Đang thực hiện "${input.player.activeActivity.label}", hãy hoàn thành hoặc hủy trước.`,
    };
  }
  const spent = opts?.spentStones ?? 0;
  if (spent > 0 && input.player.spiritStones < spent) {
    return { ctx: input, ok: false, message: `Không đủ ${spent} linh thạch.` };
  }
  const { activity } = createActiveActivity(input.player, input.world, kind, label, opts);
  const nextPlayer: PlayerState = {
    ...input.player,
    spiritStones: input.player.spiritStones - spent,
    activeActivity: activity,
  };
  const logs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Bắt đầu "${label}" (dự kiến ${activity.durationDays} ngày, hoàn thành Ngày ${activity.endDay}).`
  );
  return {
    ctx: { ...input, player: nextPlayer, logs },
    ok: true,
    message: `Đã bắt đầu "${label}" (${activity.durationDays} ngày).`,
    activity,
  };
}

export function cancelTimedActivityAction(
  input: SimContext
): { ctx: SimContext; ok: boolean; message: string } {
  const act = input.player.activeActivity;
  if (!act || act.status !== 'in_progress') {
    return { ctx: input, ok: false, message: 'Hiện không có hoạt động nào đang diễn ra.' };
  }
  const logs = addLog(
    input.logs,
    input.world.day,
    'the_gioi',
    `Đã hủy hoạt động "${act.label}".`
  );
  return {
    ctx: {
      ...input,
      player: {
        ...input.player,
        activeActivity: { ...act, status: 'cancelled' },
      },
      logs,
    },
    ok: true,
    message: `Đã hủy "${act.label}" (tài nguyên đã tiêu hao không hoàn lại, diễn biến thế giới vẫn giữ nguyên).`,
  };
}
// =========================================================================
// CULTIVATION OVERHAUL ACTION WRAPPERS
// =========================================================================

export function chooseFoundationPathAction(
  input: SimContext,
  pathId: FoundationPathId,
  options?: { requireMaterials?: boolean }
): { ctx: SimContext; ok: boolean; message: string } {
  const res = lockFoundationPathOnTrucCo(input.player, pathId, input.world.day, options);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const logs = addLog(input.logs, input.world.day, 'tu_luyen', res.message);
  return {
    ctx: { ...input, player: clampPlayerVitals(res.player), logs },
    ok: true,
    message: res.message,
  };
}

export function selectDaoFortuneAction(
  input: SimContext,
  fortuneId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const res = selectDaoFortune(input.player, fortuneId, input.world.day);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const logs = addLog(input.logs, input.world.day, 'tu_luyen', res.message);
  return {
    ctx: { ...input, player: clampPlayerVitals(res.player), logs },
    ok: true,
    message: res.message,
  };
}

export function applyTechniqueTalentModAction(
  input: SimContext,
  techId: string
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const res = applyTechniqueTalentModification(input.player, input.world, input.logs, techId);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const adv = res.daysCost > 0
    ? advanceTime({ ...input, player: clampPlayerVitals(res.player), logs: res.logs }, res.daysCost, { suppressEvents: true }).ctx
    : { ...input, player: clampPlayerVitals(res.player), logs: res.logs };
  return { ctx: adv, ok: true, message: res.message };
}

export function activateDefianceAction(
  input: SimContext,
  combat: CombatState
): { ctx: SimContext; combat: CombatState; ok: boolean; message: string } {
  const eff = getEffectiveStats(input.player, input.world);
  const res = applyDefianceEmergency(input.player, combat, input.world, input.logs, eff.maxHp);
  if (!res.ok) {
    return { ctx: input, combat, ok: false, message: res.message };
  }
  return {
    ctx: { ...input, player: clampPlayerVitals(res.player), logs: res.logs },
    combat: res.combat,
    ok: true,
    message: res.message,
  };
}

// =========================================================================
// STAGE 11 ACTION WRAPPERS: INN, ROAMING BOSS, SYNTHESIS, SALVAGE
// =========================================================================

export function restAtInnAction(
  input: SimContext,
  days = 1
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const eff = getEffectiveStats(input.player, input.world);
  const res = restAtInn(input.player, input.world, input.logs, days, eff.maxHp, eff.maxMp);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  const adv = res.daysAdvanced > 0
    ? advanceTime({ ...input, player: res.player, world: res.world, logs: res.logs }, res.daysAdvanced, { suppressEvents: true }).ctx
    : { ...input, player: res.player, world: res.world, logs: res.logs };
  return { ctx: adv, ok: true, message: res.message };
}

export function buyFromInnShopAction(
  input: SimContext,
  itemId: string,
  qty = 1
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const res = buyFromInnShop(input.player, input.world, input.logs, itemId, qty);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function inquireInnRumorAction(
  input: SimContext,
  tier: import('../types/game').InnRumorTier
): { ctx: SimContext; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const res = inquireInnRumor(input.player, input.world, input.logs, tier);
  if (!res.ok) return { ctx: input, ok: false, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, message: res.message };
}

export function synthesizeRecipeAction(
  input: SimContext,
  recipeId: string
): { ctx: SimContext; ok: boolean; success: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, success: false, message: SECLUSION_LOCK_MSG };
  }
  const res = runSynthesis(input.player, input.world, input.logs, recipeId);
  if (!res.ok) return { ctx: input, ok: false, success: false, message: res.message };
  const adv = res.daysCost > 0
    ? advanceTime({ ...input, player: res.player, logs: res.logs }, res.daysCost, { suppressEvents: true }).ctx
    : { ...input, player: res.player, logs: res.logs };
  const nextCtx = res.success
    ? dispatchQuestEvent(adv, { kind: 'craft', recipeId, qty: 1 })
    : updateQuestProgress(adv);
  return { ctx: nextCtx, ok: true, success: res.success, message: res.message };
}

export function salvageInventoryItemSimAction(
  input: SimContext,
  itemId: string,
  qty = 1
): { ctx: SimContext; ok: boolean; stonesGained: number; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, ok: false, stonesGained: 0, message: SECLUSION_LOCK_MSG };
  }
  const res = runSalvage(input.player, input.world, input.logs, itemId, qty);
  if (!res.ok) return { ctx: input, ok: false, stonesGained: 0, message: res.message };
  return { ctx: { ...input, player: res.player, logs: res.logs }, ok: true, stonesGained: res.stonesGained, message: res.message };
}

export function startRoamingBossCombatAction(
  input: SimContext,
  bossId: string
): { ctx: SimContext; combat: CombatState | null; ok: boolean; message: string } {
  if (isPlayerInSeclusion(input.player)) {
    return { ctx: input, combat: null, ok: false, message: SECLUSION_LOCK_MSG };
  }
  const safeWorld = ensureRoamingBossDefaults(input.world);
  const rbDef = ROAMING_BOSS_DEFS.find((d) => d.id === bossId);
  const rbState = safeWorld.roamingBosses?.[bossId];
  if (!rbDef || !rbState) {
    return { ctx: input, combat: null, ok: false, message: 'Không tìm thấy Boss lưu động.' };
  }
  if (!rbState.alive) {
    return { ctx: input, combat: null, ok: false, message: `${rbDef.name} đang ẩn tích, dự kiến tái xuất ngày ${rbState.respawnDay}.` };
  }
  if (rbState.currentLocationId !== safeWorld.locationId) {
    return { ctx: input, combat: null, ok: false, message: `${rbDef.name} đã rời khỏi địa điểm này.` };
  }
  const lockedWorld = setRoamingBossInCombat(safeWorld, rbDef.id, true);
  const combat = initEnemyCombat(input.player, rbDef.enemyId);
  return {
    ctx: {
      ...input,
      world: lockedWorld,
      logs: addLog(input.logs, safeWorld.day, 'chien_dau', `Ngươi chủ động khiêu chiến Boss lưu động ${rbDef.name}!`),
    },
    combat,
    ok: true,
    message: `Chạm trán ${rbDef.name}!`,
  };
}

export function repairTeleportRouteAction(
  input: SimContext,
  routeId: string
): { ctx: SimContext; ok: boolean; message: string } {
  const route = INTER_CONTINENT_TELEPORT_ROUTES.find((r) => r.id === routeId);
  if (!route) {
    return { ctx: input, ok: false, message: 'Không tìm thấy tuyến truyền tống liên châu.' };
  }
  const eff = getRouteEffectiveStatus(route, input.player, input.world);
  if (eff.status === 'open') {
    return { ctx: input, ok: false, message: `Tuyến ${route.name} đang hoạt động bình thường.` };
  }
  if (eff.status !== 'damaged') {
    return {
      ctx: input,
      ok: false,
      message: eff.reason ?? `Tuyến ${route.name} không thể sửa chữa trực tiếp bằng linh thạch.`,
    };
  }
  const cost = Math.max(0, route.repairStoneCost ?? 1000);
  if (input.player.spiritStones < cost) {
    return {
      ctx: input,
      ok: false,
      message: `Cần ${cost} linh thạch để tu bổ đại trận ${route.name}.`,
    };
  }
  const player: PlayerState = {
    ...input.player,
    spiritStones: input.player.spiritStones - cost,
  };
  const world: WorldState = {
    ...input.world,
    teleportRouteOverrides: {
      ...(input.world.teleportRouteOverrides ?? {}),
      [route.id]: {
        status: 'open',
        updatedDay: input.world.day,
        reason: 'Đã tu bổ hoàn tất',
      },
    },
  };
  const msg = `Đã chi ${cost} linh thạch tu bổ hoàn tất đại trận truyền tống ${route.name}!`;
  return {
    ctx: {
      ...input,
      player,
      world,
      logs: addLog(input.logs, input.world.day, 'the_gioi', msg),
    },
    ok: true,
    message: msg,
  };
}
