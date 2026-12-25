import { EQUIP_SLOT_ORDER } from '../data/equipmentData';
import type { EquipSlot, FactionState, GameSaveData, NpcState, PlayerState, WorldState } from '../types/game';
import { ensureCompanionDefaultsOnPlayer } from './companionCombat';
import { ensureCaveAndSeclusion } from './caveAbode';
import { prunePillQualityToInventory } from './deepCrafting';
import { ensurePhase5Defaults } from './equipmentFoundation';
import { pruneProvenanceToInventory } from './itemMetadata';
import {
  ensureExplorationState,
  ensureRuinProgress,
  ensureWorldExplorationState,
  ensureWorldSecretRealms,
} from './realmsRuins';
import { ensurePlayerMindDefaults } from './tribulationMind';
import { ensureWorld5DPlayerFields, validateJourneyLegs } from './worldExpansion';
import { DEFAULT_WORLD_SIM_SEED, normalizeSimSeed } from './worldSimulation';
import { isValidWorldTimeSpeed, normalizeWorldTimeState } from './worldTime';
import { ensureNarrativeDefaults } from './narrativeEngine';
import { ensureCultivationOverhaulDefaults, ensureNpcCultivationDefaults } from './cultivationSystem';
import { ensureRoamingBossDefaults } from './roamingBossEngine';
import { normalizeDeepLivingWorldState } from './deepLivingWorld';
import { syncAllQuests } from './questCore';
import { validateAndMigrateEquippedGear } from './items/equipmentManager';
import { TECHNIQUE_MAP } from '../data/gameData';
import { inferMaxCultivationRealmIndex } from '../data/items/techniqueMetaConfig';
import { PILL_BACKLASH_CONFIG } from './items/pillToxicity';

const DB_NAME = 'NghichThienTuTienDB';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const LS_PREFIX = 'nttt_save_';
const LS_BACKUP_PREFIX = 'nttt_backup_';

export const CURRENT_SCHEMA_VERSION = 5;
export const AUTO_SAVE_ID = 'autosave';
export const MANUAL_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3'];

export interface SaveSlotMeta {
  saveId: string;
  label: string;
  savedAt: string;
  playerName: string;
  realmIndex: number;
  stage: number;
  day: number;
  schemaVersion: number;
  hasBackup: boolean;
}

export interface SaveBackupMeta {
  saveId: string;
  savedAt: string;
  reason: string;
  schemaVersion: number;
  playerName?: string;
}

interface StoredBackupRecord extends SaveBackupMeta {
  raw: unknown;
}

export interface SaveLoadOutcome {
  ok: boolean;
  data?: GameSaveData;
  migrated?: boolean;
  recoveredFromBackup?: boolean;
  hasBackup?: boolean;
  errorCode?: 'NOT_FOUND' | 'INVALID' | 'TOO_NEW' | 'MIGRATION_FAILED';
  message?: string;
}

export class SaveSchemaTooNewError extends Error {
  readonly saveVersion: number;
  readonly currentVersion: number;

  constructor(saveVersion: number, currentVersion = CURRENT_SCHEMA_VERSION) {
    super(
      `Bản lưu thuộc phiên bản dữ liệu mới hơn (v${saveVersion} > v${currentVersion}). Vui lòng cập nhật game trước khi tải để tránh mất dữ liệu.`
    );
    this.name = 'SaveSchemaTooNewError';
    this.saveVersion = saveVersion;
    this.currentVersion = currentVersion;
  }
}

export class SaveValidationError extends Error {
  constructor(message = 'Dữ liệu bản lưu không hợp lệ hoặc bị hỏng.') {
    super(message);
    this.name = 'SaveValidationError';
  }
}

export class SaveMigrationError extends Error {
  constructor(message = 'Không thể nâng cấp định dạng bản lưu cũ.') {
    super(message);
    this.name = 'SaveMigrationError';
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getRawSchemaVersion(raw: unknown): number {
  if (!isPlainObject(raw)) return 0;
  if (isFiniteNumber(raw.schemaVersion) && raw.schemaVersion > 0) return Math.floor(raw.schemaVersion);
  if (isFiniteNumber(raw.version) && raw.version > 0) return Math.floor(raw.version);
  return 1;
}

/**
 * Validates required structural invariants of a save object without mutating it.
 */
export function validateSaveData(raw: unknown): raw is GameSaveData {
  if (!isPlainObject(raw)) return false;

  const player = raw.player;
  const world = raw.world;
  if (!isPlainObject(player) || !isPlainObject(world)) return false;

  if (typeof player.name !== 'string' || player.name.trim().length === 0) return false;
  if (!isFiniteNumber(player.realmIndex) || player.realmIndex < 0 || player.realmIndex > 9) return false;
  if (!isFiniteNumber(player.stage) || player.stage < 1 || player.stage > 9) return false;
  if (!isFiniteNumber(player.spiritStones) || player.spiritStones < 0) return false;
  if (!Array.isArray(player.inventory)) return false;
  for (const item of player.inventory) {
    if (!isPlainObject(item)) return false;
    if (typeof item.itemId !== 'string' || item.itemId.trim().length === 0) return false;
    if (!isFiniteNumber(item.qty) || !Number.isInteger(item.qty) || item.qty < 0) return false;
  }

  if (player.karma !== undefined && !isFiniteNumber(player.karma)) return false;

  if (player.factionRelations !== undefined) {
    if (!isPlainObject(player.factionRelations)) return false;
    for (const val of Object.values(player.factionRelations)) {
      if (!isFiniteNumber(val)) return false;
    }
  }

  if (player.beasts !== undefined) {
    if (!Array.isArray(player.beasts)) return false;
    for (const b of player.beasts) {
      if (!isPlainObject(b)) return false;
      if (typeof b.uid !== 'string' || b.uid.trim().length === 0) return false;
      if (typeof b.beastId !== 'string' || b.beastId.trim().length === 0) return false;
      if (!isFiniteNumber(b.level) || b.level < 1 || b.level > 20) return false;
      if (!isFiniteNumber(b.exp) || b.exp < 0) return false;
      if (!isFiniteNumber(b.loyalty) || b.loyalty < 0 || b.loyalty > 100) return false;
    }
  }

  if (player.disciples !== undefined) {
    if (!Array.isArray(player.disciples)) return false;
    for (const d of player.disciples) {
      if (!isPlainObject(d)) return false;
      if (typeof d.uid !== 'string' || d.uid.trim().length === 0) return false;
      if (typeof d.name !== 'string' || d.name.trim().length === 0) return false;
      if (!isFiniteNumber(d.realmIndex) || d.realmIndex < 0 || d.realmIndex > 9) return false;
      if (!isFiniteNumber(d.stage) || d.stage < 1 || d.stage > 9) return false;
      if (!isFiniteNumber(d.age) || d.age < 0) return false;
      if (!isFiniteNumber(d.lifespan) || d.lifespan <= 0) return false;
    }
  }

  const stats = player.stats;
  if (!isPlainObject(stats)) return false;
  for (const key of ['hp', 'maxHp', 'mp', 'maxMp', 'atk', 'def', 'spd'] as const) {
    if (!isFiniteNumber(stats[key])) return false;
  }

  if (!isFiniteNumber(world.day) || world.day < 1) return false;
  if (typeof world.locationId !== 'string' || world.locationId.trim().length === 0) return false;

  if (world.wars !== undefined) {
    if (!Array.isArray(world.wars)) return false;
    for (const w of world.wars) {
      if (!isPlainObject(w)) return false;
      if (typeof w.id !== 'string' || typeof w.attackerId !== 'string' || typeof w.defenderId !== 'string') return false;
      if (w.status !== 'preparing' && w.status !== 'active' && w.status !== 'truce' && w.status !== 'ended') {
        return false;
      }
      if (!isFiniteNumber(w.warScore)) return false;
    }
  }

  if (world.auction !== undefined && world.auction !== null) {
    if (!isPlainObject(world.auction)) return false;
    const status = world.auction.status;
    if (status !== 'open' && status !== 'ended' && status !== 'settled') return false;
    if (!Array.isArray(world.auction.lots)) return false;
    for (const lot of world.auction.lots) {
      if (!isPlainObject(lot)) return false;
      if (!isFiniteNumber(lot.startPrice) || lot.startPrice < 0) return false;
      if (!isFiniteNumber(lot.currentBid) || lot.currentBid < 0) return false;
      if (!isFiniteNumber(lot.qty) || !Number.isInteger(lot.qty) || lot.qty < 1) return false;
      if (lot.escrowedStones !== undefined && (!isFiniteNumber(lot.escrowedStones) || lot.escrowedStones < 0)) {
        return false;
      }
    }
  }

  if (!Array.isArray(raw.npcs)) return false;
  for (const npc of raw.npcs) {
    if (!isPlainObject(npc)) return false;
    if (typeof npc.id !== 'string' || typeof npc.name !== 'string' || typeof npc.alive !== 'boolean') {
      return false;
    }
  }

  if (raw.quests !== undefined && !Array.isArray(raw.quests)) return false;
  if (raw.logs !== undefined && !Array.isArray(raw.logs)) return false;

  // Phase 4 invariants
  if (
    player.foundationStability !== undefined &&
    (!isFiniteNumber(player.foundationStability) || player.foundationStability < 0 || player.foundationStability > 100)
  ) {
    return false;
  }
  if (
    player.mindset !== undefined &&
    (!isFiniteNumber(player.mindset) || player.mindset < 0 || player.mindset > 100)
  ) {
    return false;
  }
  if (
    player.pillToxin !== undefined &&
    (!isFiniteNumber(player.pillToxin) || player.pillToxin < 0 || player.pillToxin > 100)
  ) {
    return false;
  }
  if (
    player.weakenedDays !== undefined &&
    (!isFiniteNumber(player.weakenedDays) || player.weakenedDays < 0)
  ) {
    return false;
  }

  if (player.pillQualityMap !== undefined) {
    if (!isPlainObject(player.pillQualityMap)) return false;
    for (const qObj of Object.values(player.pillQualityMap)) {
      if (!isPlainObject(qObj)) return false;
      for (const cnt of Object.values(qObj)) {
        if (cnt !== undefined && (!isFiniteNumber(cnt) || !Number.isInteger(cnt) || cnt < 0)) {
          return false;
        }
      }
    }
  }

  if (player.forgedEquipments !== undefined) {
    if (!Array.isArray(player.forgedEquipments)) return false;
    const seenUids = new Set<string>();
    for (const eq of player.forgedEquipments) {
      if (!isPlainObject(eq)) return false;
      if (typeof eq.uid !== 'string' || eq.uid.trim().length === 0) return false;
      if (seenUids.has(eq.uid)) return false;
      seenUids.add(eq.uid);
      if (!EQUIP_SLOT_ORDER.includes(eq.slot as EquipSlot)) return false;
      if (
        !isFiniteNumber(eq.durability) ||
        !isFiniteNumber(eq.maxDurability) ||
        eq.maxDurability <= 0 ||
        eq.durability < 0 ||
        eq.durability > eq.maxDurability
      ) {
        return false;
      }
    }
  }

  if (player.deployedFormations !== undefined) {
    if (!Array.isArray(player.deployedFormations)) return false;
    const seenFormUids = new Set<string>();
    const seenFormTypes = new Set<string>();
    for (const fm of player.deployedFormations) {
      if (!isPlainObject(fm)) return false;
      if (typeof fm.uid !== 'string' || fm.uid.trim().length === 0 || seenFormUids.has(fm.uid)) return false;
      if (typeof fm.typeId !== 'string' || fm.typeId.trim().length === 0 || seenFormTypes.has(fm.typeId)) return false;
      seenFormUids.add(fm.uid);
      seenFormTypes.add(fm.typeId);
      if (!isFiniteNumber(fm.daysLeft) || fm.daysLeft < 0) return false;
      if (!isFiniteNumber(fm.maxDays) || fm.maxDays <= 0) return false;
    }
  }

  if (player.cave !== undefined) {
    if (!isPlainObject(player.cave)) return false;
    if (player.cave.status !== 'none' && player.cave.status !== 'rented' && player.cave.status !== 'owned') {
      return false;
    }
    if (!isFiniteNumber(player.cave.grade) || player.cave.grade < 0 || player.cave.grade > 5) return false;
    if (!isFiniteNumber(player.cave.arrearsDays) || player.cave.arrearsDays < 0) return false;
    if (player.cave.buildings !== undefined) {
      if (!isPlainObject(player.cave.buildings)) return false;
      for (const b of Object.values(player.cave.buildings)) {
        if (!isPlainObject(b)) return false;
        if (!isFiniteNumber(b.level) || b.level < 0 || b.level > 5) return false;
        if (b.upgradingDaysLeft !== undefined && (!isFiniteNumber(b.upgradingDaysLeft) || b.upgradingDaysLeft < 0)) {
          return false;
        }
      }
    }
    if (player.cave.gardenPlots !== undefined) {
      if (!Array.isArray(player.cave.gardenPlots)) return false;
      for (const plot of player.cave.gardenPlots) {
        if (!isPlainObject(plot)) return false;
        if (!isFiniteNumber(plot.growthDays) || plot.growthDays < 0) return false;
        if (!isFiniteNumber(plot.requiredDays) || plot.requiredDays < 0) return false;
        if (!isFiniteNumber(plot.qualityScore) || plot.qualityScore < 0 || plot.qualityScore > 100) return false;
      }
    }
  }

  if (player.seclusion !== undefined) {
    if (!isPlainObject(player.seclusion)) return false;
    if (typeof player.seclusion.active !== 'boolean') return false;
    if (!isFiniteNumber(player.seclusion.plannedDays) || player.seclusion.plannedDays < 1) return false;
    if (!isFiniteNumber(player.seclusion.elapsedDays) || player.seclusion.elapsedDays < 0) return false;
    if (!isFiniteNumber(player.seclusion.spendStonesPerDay) || player.seclusion.spendStonesPerDay < 0) return false;
    if (!isFiniteNumber(player.seclusion.carryExp) || player.seclusion.carryExp < 0) return false;
  }

  if (player.secretRealmRun !== undefined && player.secretRealmRun !== null) {
    if (!isPlainObject(player.secretRealmRun)) return false;
    if (typeof player.secretRealmRun.realmId !== 'string' || player.secretRealmRun.realmId.trim().length === 0) {
      return false;
    }
    if (
      !isFiniteNumber(player.secretRealmRun.floor) ||
      !isFiniteNumber(player.secretRealmRun.maxFloors) ||
      player.secretRealmRun.floor < 1 ||
      player.secretRealmRun.floor > player.secretRealmRun.maxFloors
    ) {
      return false;
    }
    if (!isFiniteNumber(player.secretRealmRun.stamina) || player.secretRealmRun.stamina < 0) return false;
    if (!isFiniteNumber(player.secretRealmRun.dangerLevel) || player.secretRealmRun.dangerLevel < 0) return false;
    if (!isFiniteNumber(player.secretRealmRun.lootStones) || player.secretRealmRun.lootStones < 0) return false;
    if (!isFiniteNumber(player.secretRealmRun.lootExp) || player.secretRealmRun.lootExp < 0) return false;
  }

  if (player.ruinProgress !== undefined) {
    if (!isPlainObject(player.ruinProgress)) return false;
    if (!Array.isArray(player.ruinProgress.solvedRuinIds)) return false;
    if (!Array.isArray(player.ruinProgress.defeatedGuardianRuinIds)) return false;
    if (!Array.isArray(player.ruinProgress.claimedInheritanceIds)) return false;
    if (!Array.isArray(player.ruinProgress.discoveredClues)) return false;
  }

  if (world.secretRealms !== undefined) {
    if (!isPlainObject(world.secretRealms)) return false;
    for (const sr of Object.values(world.secretRealms)) {
      if (!isPlainObject(sr)) return false;
      if (!isFiniteNumber(sr.openDaysLeft) || sr.openDaysLeft < 0) return false;
      if (!isFiniteNumber(sr.cooldownDaysLeft) || sr.cooldownDaysLeft < 0) return false;
      if (!isFiniteNumber(sr.sessionCount) || sr.sessionCount < 0) return false;
      if (typeof sr.enteredInCurrentSession !== 'boolean') return false;
    }
  }

  if (world.worldTime !== undefined) {
    if (!isPlainObject(world.worldTime)) return false;
    if (typeof world.worldTime.running !== 'boolean') return false;
    if (!isValidWorldTimeSpeed(world.worldTime.speedMultiplier)) return false;
    if (!isFiniteNumber(world.worldTime.lastProcessedAt) || world.worldTime.lastProcessedAt < 0) {
      return false;
    }
    if (
      !isFiniteNumber(world.worldTime.fractionalDayProgress) ||
      world.worldTime.fractionalDayProgress < 0 ||
      world.worldTime.fractionalDayProgress >= 1
    ) {
      return false;
    }
  }

  // Stage 8B optional autonomous world simulation invariants
  if (world.simRngState !== undefined && (!isFiniteNumber(world.simRngState) || world.simRngState < 0)) {
    return false;
  }
  if (world.worldEvents !== undefined) {
    if (!Array.isArray(world.worldEvents)) return false;
    for (const ev of world.worldEvents) {
      if (!isPlainObject(ev)) return false;
      if (typeof ev.id !== 'string' || typeof ev.kind !== 'string' || typeof ev.title !== 'string') {
        return false;
      }
      if (!isFiniteNumber(ev.startDay)) return false;
    }
  }
  if (world.processedEventIds !== undefined) {
    if (!Array.isArray(world.processedEventIds) || world.processedEventIds.some((id) => typeof id !== 'string')) {
      return false;
    }
  }
  if (world.destroyedFactionIds !== undefined) {
    if (!Array.isArray(world.destroyedFactionIds) || world.destroyedFactionIds.some((id) => typeof id !== 'string')) {
      return false;
    }
  }
  if (world.claimedWorldOpportunityIds !== undefined) {
    if (
      !Array.isArray(world.claimedWorldOpportunityIds) ||
      world.claimedWorldOpportunityIds.some((id) => typeof id !== 'string')
    ) {
      return false;
    }
  }
  if (world.locationOccupiedUntilDay !== undefined) {
    if (!isPlainObject(world.locationOccupiedUntilDay)) return false;
    for (const v of Object.values(world.locationOccupiedUntilDay)) {
      if (!isFiniteNumber(v)) return false;
    }
  }
  if (world.lastPlayerSectStipendDay !== undefined && !isFiniteNumber(world.lastPlayerSectStipendDay)) {
    return false;
  }
  if (world.factions !== undefined) {
    if (!isPlainObject(world.factions)) return false;
    for (const fac of Object.values(world.factions)) {
      if (!isPlainObject(fac)) return false;
      if (fac.destroyed !== undefined && typeof fac.destroyed !== 'boolean') return false;
    }
  }

  return true;
}

function defaultNumber(v: unknown, fallback: number): number {
  return isFiniteNumber(v) ? v : fallback;
}

function defaultBoolean(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

/**
 * Idempotent backward-compatible migration pipeline.
 * Preserves all items, spirit stones, NPCs, quests, logs, and world position without granting free resources.
 * Throws SaveSchemaTooNewError for future versions and SaveValidationError/SaveMigrationError on invalid data.
 */
export function migrateSaveData(rawInput: unknown): GameSaveData {
  if (!isPlainObject(rawInput)) {
    throw new SaveValidationError('Tệp lưu không đúng định dạng đối tượng JSON.');
  }

  const startVersion = getRawSchemaVersion(rawInput);
  if (startVersion > CURRENT_SCHEMA_VERSION) {
    throw new SaveSchemaTooNewError(startVersion, CURRENT_SCHEMA_VERSION);
  }

  // Deep-clone before applying migration steps so original snapshot is never mutated
  let data: Record<string, unknown>;
  try {
    data = deepClone(rawInput);
  } catch {
    throw new SaveValidationError('Không thể đọc cấu trúc dữ liệu bản lưu.');
  }

  if (!validateSaveData(data)) {
    throw new SaveValidationError('Tệp lưu thiếu trường bắt buộc hoặc dữ liệu bị hỏng.');
  }

  const mutable = data as unknown as Record<string, unknown>;
  let version = startVersion;

  // Step 1 -> 2: attach schemaVersion & backfill safe defaults for optional fields added over time
  if (version < 2) {
    try {
      const player = mutable.player as Record<string, unknown>;
      const world = mutable.world as Record<string, unknown>;
      const rawBeasts = Array.isArray(player.beasts) ? player.beasts : [];
      const migratedBeasts = rawBeasts
        .filter((b): b is Record<string, unknown> => isPlainObject(b))
        .map((b) => ({
          ...b,
          level: defaultNumber(b.level, 1),
          exp: defaultNumber(b.exp, 0),
          loyalty: defaultNumber(b.loyalty, 50),
          active: defaultBoolean(b.active, false),
        }));

      const rawProfExp = isPlainObject(player.professionExp) ? player.professionExp : {};
      const professionExp = {
        luyen_dan: defaultNumber(rawProfExp.luyen_dan, 0),
        luyen_khi: defaultNumber(rawProfExp.luyen_khi, 0),
        tran_phap: defaultNumber(rawProfExp.tran_phap, 0),
        phu_luc: defaultNumber(rawProfExp.phu_luc, 0),
      };

      const rawStats = player.stats as Record<string, unknown>;
      const stats = {
        ...rawStats,
        spiritSense: defaultNumber(rawStats.spiritSense, 10),
        comprehension: defaultNumber(rawStats.comprehension, 10),
        bone: defaultNumber(rawStats.bone, 10),
        luck: defaultNumber(rawStats.luck, 10),
      };

      const activeTechId =
        typeof player.activeTechniqueId === 'string' && player.activeTechniqueId.length > 0
          ? player.activeTechniqueId
          : 'dan_khi_quyet';

      const knownTechniqueIds = Array.isArray(player.knownTechniqueIds)
        ? (player.knownTechniqueIds as unknown[]).filter((x): x is string => typeof x === 'string')
        : [activeTechId];
      if (!knownTechniqueIds.includes(activeTechId)) {
        knownTechniqueIds.push(activeTechId);
      }

      const locationId = String(world.locationId);
      const visitedLocations = Array.isArray(player.visitedLocations)
        ? (player.visitedLocations as unknown[]).filter((x): x is string => typeof x === 'string')
        : [locationId];
      if (!visitedLocations.includes(locationId)) {
        visitedLocations.push(locationId);
      }

      mutable.player = {
        ...player,
        stats,
        equipped: isPlainObject(player.equipped) ? player.equipped : {},
        inventory: Array.isArray(player.inventory) ? player.inventory : [],
        activeTechniqueId: activeTechId,
        knownTechniqueIds,
        visitedLocations,
        beasts: migratedBeasts,
        disciples: Array.isArray(player.disciples) ? player.disciples : [],
        professionExp,
        karma: defaultNumber(player.karma, 0),
        injuryLevel: Math.max(0, Math.min(3, defaultNumber(player.injuryLevel, 0))),
        bottleneck: defaultBoolean(player.bottleneck, false),
        breakthroughBonus: defaultNumber(player.breakthroughBonus, 0),
        breakthroughFails: defaultNumber(player.breakthroughFails, 0),
        breakthroughSuccesses: defaultNumber(player.breakthroughSuccesses, 0),
        wins: defaultNumber(player.wins, 0),
        kills: defaultNumber(player.kills, 0),
        alchemyCount: defaultNumber(player.alchemyCount, 0),
        sectId: typeof player.sectId === 'string' ? player.sectId : null,
        sectRank: defaultNumber(player.sectRank, 0),
        sectContrib: defaultNumber(player.sectContrib, 0),
        factionName: typeof player.factionName === 'string' ? player.factionName : null,
        factionLevel: defaultNumber(player.factionLevel, 0),
        factionMembers: defaultNumber(player.factionMembers, 0),
        factionTreasury: defaultNumber(player.factionTreasury, 0),
      };

      mutable.world = {
        ...world,
        secretRealmOpenDays: defaultNumber(world.secretRealmOpenDays, 0),
        secretRealmCooldown: defaultNumber(world.secretRealmCooldown, 0),
        sectWarActive: defaultBoolean(world.sectWarActive, false),
        auctionDaysLeft: defaultNumber(world.auctionDaysLeft, 0),
        worldTension: defaultNumber(world.worldTension, 0),
        discoveredRuinBonus: defaultBoolean(world.discoveredRuinBonus, false),
      };

      mutable.npcs = (mutable.npcs as unknown[]).map((n) => {
        const npc = n as Record<string, unknown>;
        return {
          ...npc,
          forSale: Array.isArray(npc.forSale) ? npc.forSale : [],
          memories: Array.isArray(npc.memories) ? npc.memories : [],
          spiritStones: defaultNumber(npc.spiritStones, 0),
          relation: defaultNumber(npc.relation, 0),
        };
      });

      mutable.quests = Array.isArray(mutable.quests) ? mutable.quests : [];
      mutable.logs = Array.isArray(mutable.logs) ? mutable.logs : [];
      mutable.saveId = typeof mutable.saveId === 'string' && mutable.saveId.length > 0 ? mutable.saveId : 'imported';
      mutable.label = typeof mutable.label === 'string' && mutable.label.length > 0 ? mutable.label : 'Bản lưu nhập';
      mutable.savedAt =
        typeof mutable.savedAt === 'string' && mutable.savedAt.length > 0
          ? mutable.savedAt
          : new Date().toISOString();
      mutable.gameOverReason = typeof mutable.gameOverReason === 'string' ? mutable.gameOverReason : null;
      mutable.endingType =
        mutable.endingType === 'death' || mutable.endingType === 'lifespan' || mutable.endingType === 'ascension'
          ? mutable.endingType
          : null;

      version = 2;
    } catch (err) {
      throw new SaveMigrationError(
        err instanceof Error ? `Lỗi khi nâng cấp bản lưu từ v${version}: ${err.message}` : undefined
      );
    }
  }

  // Step 2 -> 3: initialize Phase 3 living-world optional structures without granting free resources
  if (version < 3) {
    try {
      const player = mutable.player as Record<string, unknown>;
      const world = mutable.world as Record<string, unknown>;
      const rawStats = (player.stats ?? {}) as Record<string, unknown>;
      const stats: Record<string, unknown> = {
        ...rawStats,
        rootBone: defaultNumber(rawStats.rootBone, defaultNumber(rawStats.bone, 10)),
        spiritSense: defaultNumber(rawStats.spiritSense, 10),
        comprehension: defaultNumber(rawStats.comprehension, 10),
        luck: defaultNumber(rawStats.luck, 10),
      };
      delete stats.bone;

      const rawBeasts = Array.isArray(player.beasts) ? player.beasts : [];
      const migratedBeasts = rawBeasts
        .filter((b): b is Record<string, unknown> => isPlainObject(b))
        .map((b) => ({
          ...b,
          level: defaultNumber(b.level, 1),
          exp: defaultNumber(b.exp, 0),
          loyalty: Math.max(0, Math.min(100, defaultNumber(b.loyalty, 60))),
          active: defaultBoolean(b.active, false),
          injury: Math.max(0, Math.min(3, defaultNumber(b.injury, 0))),
          role: b.role === 'explore' ? 'explore' : 'combat',
          evolved: defaultBoolean(b.evolved, false),
        }));

      const rawDisciples = Array.isArray(player.disciples) ? player.disciples : [];
      const migratedDisciples = rawDisciples
        .filter((d): d is Record<string, unknown> => isPlainObject(d))
        .map((d) => ({
          ...d,
          loyalty: Math.max(0, Math.min(100, defaultNumber(d.loyalty, 65))),
          relation: Math.max(-100, Math.min(100, defaultNumber(d.relation, 20))),
          activeTaskProgress: defaultNumber(d.activeTaskProgress, 0),
          activeTaskDuration: Math.max(1, defaultNumber(d.activeTaskDuration, 10)),
          status:
            d.status === 'bi_thuong' || d.status === 'be_quan' || d.status === 'bat_man'
              ? d.status
              : 'binh_thuong',
          injuryDays: Math.max(0, defaultNumber(d.injuryDays, 0)),
        }));

      mutable.player = {
        ...player,
        stats,
        beasts: migratedBeasts,
        disciples: migratedDisciples,
        karmaHistory: Array.isArray(player.karmaHistory) ? player.karmaHistory : [],
        factionRelations: isPlainObject(player.factionRelations) ? player.factionRelations : {},
        discipleLogs: Array.isArray(player.discipleLogs) ? player.discipleLogs : [],
      };

      mutable.world = {
        ...world,
        factions: isPlainObject(world.factions) ? world.factions : undefined,
        wars: Array.isArray(world.wars) ? world.wars : [],
        auction: isPlainObject(world.auction) ? world.auction : null,
        locationResources: isPlainObject(world.locationResources) ? world.locationResources : undefined,
        qiVolatility:
          typeof world.qiVolatility === 'number' && Number.isFinite(world.qiVolatility)
            ? Math.max(0.8, Math.min(1.35, world.qiVolatility))
            : 1,
        worldEventsHistory: Array.isArray(world.worldEventsHistory) ? world.worldEventsHistory : [],
        lastWarDay: defaultNumber(world.lastWarDay, 0),
        auctionRound: defaultNumber(world.auctionRound, 0),
      };

      version = 3;
    } catch (err) {
      throw new SaveMigrationError(
        err instanceof Error ? `Lỗi khi nâng cấp bản lưu lên v3: ${err.message}` : undefined
      );
    }
  }

  // Step 3 -> 4: initialize Phase 4 structures idempotently without granting any free items/stones/buildings
  if (version < 4) {
    try {
      const basePlayer = mutable.player as unknown as PlayerState;
      const baseWorld = mutable.world as unknown as WorldState;
      const baseNpcs = mutable.npcs as unknown as NpcState[];

      let nextPlayer = ensureCaveAndSeclusion(basePlayer);
      nextPlayer = ensurePlayerMindDefaults(nextPlayer);
      nextPlayer = ensureRuinProgress(nextPlayer);
      nextPlayer = prunePillQualityToInventory({
        ...nextPlayer,
        forgedEquipments: Array.isArray(nextPlayer.forgedEquipments) ? nextPlayer.forgedEquipments : [],
        equippedForged: isPlainObject(nextPlayer.equippedForged) ? nextPlayer.equippedForged : {},
        deployedFormations: Array.isArray(nextPlayer.deployedFormations) ? nextPlayer.deployedFormations : [],
        secretRealmRun: nextPlayer.secretRealmRun ?? null,
      });

      const nextWorld = ensureWorldSecretRealms(
        {
          ...baseWorld,
          worldImmortalRumors: Array.isArray(baseWorld.worldImmortalRumors) ? baseWorld.worldImmortalRumors : [],
        },
        baseNpcs
      );

      mutable.player = nextPlayer as unknown as Record<string, unknown>;
      mutable.world = nextWorld as unknown as Record<string, unknown>;
      version = 4;
    } catch (err) {
      throw new SaveMigrationError(
        err instanceof Error ? `Lỗi khi nâng cấp bản lưu lên v4: ${err.message}` : undefined
      );
    }
  }

  // Step 4 -> 5: initialize Phase 5A 12-slot equipment states, technique roles, and pill buff defaults
  if (version < 5) {
    try {
      const basePlayer = mutable.player as unknown as PlayerState;
      mutable.player = ensurePhase5Defaults(basePlayer) as unknown as Record<string, unknown>;
      version = 5;
    } catch (err) {
      throw new SaveMigrationError(
        err instanceof Error ? `Lỗi khi nâng cấp bản lưu lên v5: ${err.message}` : undefined
      );
    }
  }

  // Normalize stale legacy `bone` field & ensure Phase 4 defaults idempotently without altering valid assets
  const finalPlayer = mutable.player as Record<string, unknown>;
  if (isPlainObject(finalPlayer.stats) && 'bone' in finalPlayer.stats) {
    const cleanedStats = { ...finalPlayer.stats };
    if (!isFiniteNumber(cleanedStats.rootBone)) {
      cleanedStats.rootBone = defaultNumber(cleanedStats.bone, 10);
    }
    delete cleanedStats.bone;
    finalPlayer.stats = cleanedStats;
  }

  let normalizedPlayer = ensureCaveAndSeclusion(mutable.player as unknown as PlayerState);
  normalizedPlayer = ensurePlayerMindDefaults(normalizedPlayer);
  normalizedPlayer = ensureRuinProgress(normalizedPlayer);
  normalizedPlayer = {
    ...normalizedPlayer,
    equipped: isPlainObject(normalizedPlayer.equipped) ? normalizedPlayer.equipped : {},
    equippedForged: isPlainObject(normalizedPlayer.equippedForged) ? normalizedPlayer.equippedForged : {},
    inventory: Array.isArray(normalizedPlayer.inventory) ? normalizedPlayer.inventory : [],
    beasts: Array.isArray(normalizedPlayer.beasts) ? normalizedPlayer.beasts : [],
    disciples: Array.isArray(normalizedPlayer.disciples) ? normalizedPlayer.disciples : [],
    knownTechniqueIds: Array.isArray(normalizedPlayer.knownTechniqueIds) ? normalizedPlayer.knownTechniqueIds : [],
    visitedLocations: Array.isArray(normalizedPlayer.visitedLocations) ? normalizedPlayer.visitedLocations : [],
    professionExp: isPlainObject(normalizedPlayer.professionExp)
      ? {
          luyen_dan: defaultNumber(normalizedPlayer.professionExp.luyen_dan, 0),
          luyen_khi: defaultNumber(normalizedPlayer.professionExp.luyen_khi, 0),
          tran_phap: defaultNumber(normalizedPlayer.professionExp.tran_phap, 0),
          phu_luc: defaultNumber(normalizedPlayer.professionExp.phu_luc, 0),
        }
      : { luyen_dan: 0, luyen_khi: 0, tran_phap: 0, phu_luc: 0 },
    forgedEquipments: Array.isArray(normalizedPlayer.forgedEquipments) ? normalizedPlayer.forgedEquipments : [],
    deployedFormations: Array.isArray(normalizedPlayer.deployedFormations) ? normalizedPlayer.deployedFormations : [],
    secretRealmRun: normalizedPlayer.secretRealmRun ?? null,
  };
  normalizedPlayer = ensureCultivationOverhaulDefaults(
    ensureNarrativeDefaults(
      ensureWorld5DPlayerFields(
        ensureCompanionDefaultsOnPlayer(
          ensurePhase5Defaults(pruneProvenanceToInventory(prunePillQualityToInventory(normalizedPlayer)))
        )
      ),
      Array.isArray(mutable.npcs) ? (mutable.npcs as unknown as NpcState[]) : undefined
    )
  );
  normalizedPlayer = {
    ...normalizedPlayer,
    overRealmPillSlowdownDays: isFiniteNumber(normalizedPlayer.overRealmPillSlowdownDays)
      ? Math.max(0, Math.floor(normalizedPlayer.overRealmPillSlowdownDays))
      : 0,
    overRealmPillSlowdownPct: isFiniteNumber(normalizedPlayer.overRealmPillSlowdownPct)
      ? Math.max(0, Math.min(PILL_BACKLASH_CONFIG.maxSlowdownPct, Math.round(normalizedPlayer.overRealmPillSlowdownPct)))
      : 0,
    combatAutoOverRealmPill: typeof normalizedPlayer.combatAutoOverRealmPill === 'boolean'
      ? normalizedPlayer.combatAutoOverRealmPill
      : false,
    sectJoinedDay:
      isFiniteNumber(normalizedPlayer.sectJoinedDay)
        ? normalizedPlayer.sectJoinedDay
        : normalizedPlayer.sectId
          ? 1
          : null,
    betrayedSects: Array.isArray(normalizedPlayer.betrayedSects)
      ? normalizedPlayer.betrayedSects.filter((id): id is string => typeof id === 'string')
      : [],
    bannedFromSects: Array.isArray(normalizedPlayer.bannedFromSects)
      ? normalizedPlayer.bannedFromSects.filter((id): id is string => typeof id === 'string')
      : [],
    sectBanUntilDay: isPlainObject(normalizedPlayer.sectBanUntilDay)
      ? (normalizedPlayer.sectBanUntilDay as Record<string, number>)
      : {},
    sectResourceDebt: isFiniteNumber(normalizedPlayer.sectResourceDebt)
      ? Math.max(0, normalizedPlayer.sectResourceDebt)
      : 0,
    sectWantedBounty: isFiniteNumber(normalizedPlayer.sectWantedBounty)
      ? Math.max(0, normalizedPlayer.sectWantedBounty)
      : 0,
    sectLeaveHistory: Array.isArray(normalizedPlayer.sectLeaveHistory)
      ? normalizedPlayer.sectLeaveHistory
      : [],
    pendingBreakthroughPill: (() => {
      const rawPending = normalizedPlayer.pendingBreakthroughPill;
      if (
        isPlainObject(rawPending) &&
        typeof rawPending.itemId === 'string' &&
        rawPending.itemId.length > 0 &&
        typeof rawPending.name === 'string' &&
        rawPending.name.length > 0 &&
        isFiniteNumber(rawPending.bonusPct) &&
        rawPending.bonusPct > 0
      ) {
        return {
          itemId: rawPending.itemId,
          name: rawPending.name,
          bonusPct: Math.min(100, Math.round(rawPending.bonusPct)),
          usedAtDay: isFiniteNumber(rawPending.usedAtDay) ? Math.max(1, Math.floor(rawPending.usedAtDay)) : 1,
        };
      }
      return null;
    })(),
  };
  normalizedPlayer = validateAndMigrateEquippedGear(normalizedPlayer).player;
  mutable.player = normalizedPlayer as unknown as Record<string, unknown>;

  // Preserve dead NPCs strictly dead without ever reviving them on migration/load
  if (Array.isArray(mutable.npcs)) {
    mutable.npcs = (mutable.npcs as unknown as NpcState[]).map((npc) =>
      ensureNpcCultivationDefaults(npc.alive ? npc : { ...npc, alive: false, seclusionDaysLeft: 0 })
    ) as unknown as unknown[];
  }

  const rawWorld = mutable.world as unknown as WorldState;
  const destroyedSet = new Set<string>(
    Array.isArray(rawWorld.destroyedFactionIds)
      ? rawWorld.destroyedFactionIds.filter((id): id is string => typeof id === 'string')
      : []
  );
  let normalizedFactions = rawWorld.factions;
  if (isPlainObject(rawWorld.factions)) {
    const nextFactions: Record<string, FactionState> = {};
    for (const [fid, fac] of Object.entries(rawWorld.factions)) {
      if (!fac) continue;
      if (fac.destroyed || destroyedSet.has(fid)) {
        destroyedSet.add(fid);
        nextFactions[fid] = {
          ...fac,
          destroyed: true,
          territories: [],
          manpower: 0,
          power: 0,
        };
      } else {
        nextFactions[fid] = fac;
      }
    }
    normalizedFactions = nextFactions;
  }

  const ensuredWorld = ensureWorldExplorationState(
    ensureWorldSecretRealms(
      {
        ...rawWorld,
        factions: normalizedFactions,
        worldImmortalRumors: Array.isArray(rawWorld.worldImmortalRumors) ? rawWorld.worldImmortalRumors : [],
      },
      mutable.npcs as unknown as NpcState[]
    )
  );
  const huyenAm = ensuredWorld.secretRealms?.sr_huyen_am;
  const safeOpen = isFiniteNumber(ensuredWorld.secretRealmOpenDays)
    ? Math.max(0, ensuredWorld.secretRealmOpenDays)
    : Math.max(0, huyenAm?.openDaysLeft ?? 0);
  const safeCooldown = isFiniteNumber(ensuredWorld.secretRealmCooldown)
    ? Math.max(0, ensuredWorld.secretRealmCooldown)
    : Math.max(0, huyenAm?.cooldownDaysLeft ?? 45);
  mutable.world = {
    ...ensuredWorld,
    secretRealmOpenDays: safeOpen,
    secretRealmCooldown: safeCooldown,
    simRngState:
      rawWorld.simRngState !== undefined
        ? normalizeSimSeed(rawWorld.simRngState)
        : DEFAULT_WORLD_SIM_SEED,
    worldEvents: Array.isArray(ensuredWorld.worldEvents) ? ensuredWorld.worldEvents : [],
    processedEventIds: Array.isArray(ensuredWorld.processedEventIds) ? ensuredWorld.processedEventIds : [],
    locationOccupiedUntilDay: isPlainObject(ensuredWorld.locationOccupiedUntilDay)
      ? ensuredWorld.locationOccupiedUntilDay
      : {},
    claimedWorldOpportunityIds: Array.isArray(ensuredWorld.claimedWorldOpportunityIds)
      ? ensuredWorld.claimedWorldOpportunityIds
      : [],
    destroyedFactionIds: Array.from(destroyedSet),
    lastPlayerSectStipendDay: isFiniteNumber(ensuredWorld.lastPlayerSectStipendDay)
      ? ensuredWorld.lastPlayerSectStipendDay
      : Math.max(1, defaultNumber(ensuredWorld.day, 1)),
    worldTime: normalizeWorldTimeState(ensuredWorld.worldTime),
  } as unknown as Record<string, unknown>;

  const curPlayerObj = mutable.player as Record<string, unknown>;
  const rawKnown = Array.isArray(curPlayerObj.knownTechniqueIds)
    ? (curPlayerObj.knownTechniqueIds as unknown[]).filter((x): x is string => typeof x === 'string')
    : [];
  let safeActiveTechId =
    typeof curPlayerObj.activeTechniqueId === 'string' && curPlayerObj.activeTechniqueId.length > 0
      ? curPlayerObj.activeTechniqueId
      : 'dan_khi_quyet';
  if (!TECHNIQUE_MAP[safeActiveTechId]) {
    const pRealm = isFiniteNumber(curPlayerObj.realmIndex) ? Math.max(0, Math.floor(curPlayerObj.realmIndex)) : 0;
    const candidate = rawKnown
      .map((id) => TECHNIQUE_MAP[id])
      .filter((t): t is NonNullable<typeof t> => Boolean(t) && t.role !== 'bi_thuat' && t.minRealm <= pRealm)
      .sort((a, b) => inferMaxCultivationRealmIndex(b) - inferMaxCultivationRealmIndex(a))[0];
    safeActiveTechId = candidate?.id ?? 'dan_khi_quyet';
  }
  const safeKnownTechIds = rawKnown.includes(safeActiveTechId) ? rawKnown : [safeActiveTechId, ...rawKnown];

  const rawComp = isPlainObject(curPlayerObj.techniqueComprehension) ? curPlayerObj.techniqueComprehension : {};
  const safeComp: NonNullable<PlayerState['techniqueComprehension']> = {};
  for (const tid of safeKnownTechIds) {
    const entry = isPlainObject(rawComp[tid]) ? (rawComp[tid] as Record<string, unknown>) : null;
    const xp = entry && isFiniteNumber(entry.xp) ? Math.max(0, Math.min(1000, Math.round(entry.xp))) : 0;
    const level =
      xp >= 300
        ? 'vien_man'
        : xp >= 140
          ? 'dai_thanh'
          : xp >= 45
            ? 'tieu_thanh'
            : entry &&
                (entry.level === 'tieu_thanh' ||
                  entry.level === 'dai_thanh' ||
                  entry.level === 'vien_man')
              ? entry.level
              : 'nhap_mon';
    safeComp[tid] = {
      xp,
      level,
      dailyGainDay: entry && isFiniteNumber(entry.dailyGainDay) ? Math.max(1, Math.floor(entry.dailyGainDay)) : 0,
      dailyGainAmount: entry && isFiniteNumber(entry.dailyGainAmount) ? Math.max(0, Math.round(entry.dailyGainAmount)) : 0,
      totalDaysTrained: entry && isFiniteNumber(entry.totalDaysTrained) ? Math.max(0, Math.round(entry.totalDaysTrained)) : 0,
      totalCombatUses: entry && isFiniteNumber(entry.totalCombatUses) ? Math.max(0, Math.round(entry.totalCombatUses)) : 0,
    };
  }
  for (const [tid, rawEntry] of Object.entries(rawComp)) {
    if (safeComp[tid] || !isPlainObject(rawEntry)) continue;
    const xp = isFiniteNumber(rawEntry.xp) ? Math.max(0, Math.min(1000, Math.round(rawEntry.xp))) : 0;
    safeComp[tid] = {
      xp,
      level: xp >= 300 ? 'vien_man' : xp >= 140 ? 'dai_thanh' : xp >= 45 ? 'tieu_thanh' : 'nhap_mon',
      dailyGainDay: isFiniteNumber(rawEntry.dailyGainDay) ? Math.max(1, Math.floor(rawEntry.dailyGainDay)) : 0,
      dailyGainAmount: isFiniteNumber(rawEntry.dailyGainAmount) ? Math.max(0, Math.round(rawEntry.dailyGainAmount)) : 0,
      totalDaysTrained: isFiniteNumber(rawEntry.totalDaysTrained) ? Math.max(0, Math.round(rawEntry.totalDaysTrained)) : 0,
      totalCombatUses: isFiniteNumber(rawEntry.totalCombatUses) ? Math.max(0, Math.round(rawEntry.totalCombatUses)) : 0,
    };
  }

  mutable.player = {
    ...curPlayerObj,
    activeTechniqueId: safeActiveTechId,
    knownTechniqueIds: safeKnownTechIds,
    techniqueComprehension: safeComp,
    completedFusionIds: Array.isArray(curPlayerObj.completedFusionIds)
      ? curPlayerObj.completedFusionIds.filter((id): id is string => typeof id === 'string')
      : [],
    autoEquipStrongest: typeof curPlayerObj.autoEquipStrongest === 'boolean' ? curPlayerObj.autoEquipStrongest : true,
    enlightenment: isFiniteNumber(curPlayerObj.enlightenment)
      ? Math.max(0, Math.min(100, Math.round(curPlayerObj.enlightenment)))
      : 0,
    enlightenmentSources: isPlainObject(curPlayerObj.enlightenmentSources)
      ? curPlayerObj.enlightenmentSources
      : {},
    breakthroughHistory: Array.isArray(curPlayerObj.breakthroughHistory)
      ? curPlayerObj.breakthroughHistory.slice(0, 30)
      : [],
    sectStarterRewardedIds: Array.isArray(curPlayerObj.sectStarterRewardedIds)
      ? Array.from(
          new Set(
            (curPlayerObj.sectStarterRewardedIds as unknown[]).filter(
              (id): id is string => typeof id === 'string' && id.length > 0
            )
          )
        )
      : [],
    activeActivity: isPlainObject(curPlayerObj.activeActivity)
      ? (curPlayerObj.activeActivity as unknown as PlayerState['activeActivity'])
      : null,
  };
  mutable.player = ensureExplorationState(mutable.player as unknown as PlayerState) as unknown as Record<
    string,
    unknown
  >;

  mutable.world = ensureRoamingBossDefaults(mutable.world as unknown as WorldState) as unknown as Record<string, unknown>;
  if (Array.isArray(mutable.npcs)) {
    const deepNorm = normalizeDeepLivingWorldState(
      mutable.world as unknown as WorldState,
      mutable.npcs as unknown as NpcState[]
    );
    mutable.world = deepNorm.world as unknown as Record<string, unknown>;
    mutable.npcs = deepNorm.npcs as unknown as unknown[];
  }
  // Validate saved activeJourney route edges on load so stale/tampered saves never jump invalid edges
  {
    const pLoaded = mutable.player as unknown as PlayerState;
    const wLoaded = mutable.world as unknown as WorldState;
    const savedJourney = pLoaded.activeJourney;
    if (savedJourney && (savedJourney.status === 'in_progress' || savedJourney.status === 'paused')) {
      const remainingLegs = Array.isArray(savedJourney.legs)
        ? savedJourney.legs.slice(Math.max(0, savedJourney.currentLegIndex ?? 0))
        : [];
      if (remainingLegs.length === 0) {
        if (Array.isArray(savedJourney.legs) && savedJourney.legs.length > 0) {
          mutable.player = {
            ...(mutable.player as Record<string, unknown>),
            activeJourney: null,
          };
        } else {
          mutable.player = {
            ...(mutable.player as Record<string, unknown>),
            activeJourney: {
              ...savedJourney,
              status: 'stopped',
              stopReason: 'Hành trình đã lưu thiếu dữ liệu chặng, vui lòng lập lộ trình mới.',
            },
          };
        }
      } else {
        const validation = validateJourneyLegs(pLoaded, wLoaded, remainingLegs, wLoaded.locationId);
        if (!validation.ok) {
          mutable.player = {
            ...(mutable.player as Record<string, unknown>),
            activeJourney: {
              ...savedJourney,
              status: 'stopped',
              stopReason: `Lộ trình đã lưu không còn hợp lệ: ${validation.reason ?? 'đường đi bị thay đổi.'}`,
            },
          };
        }
      }
    }
  }
  if (Array.isArray(mutable.quests)) {
    const qSync = syncAllQuests(
      mutable.player as unknown as PlayerState,
      mutable.world as unknown as WorldState,
      (Array.isArray(mutable.npcs) ? mutable.npcs : []) as unknown as NpcState[],
      mutable.quests as unknown as GameSaveData['quests'],
      { quarantineInvalidActive: true, preserveCustomQuests: true }
    );
    mutable.player = qSync.player as unknown as Record<string, unknown>;
    mutable.quests = qSync.quests as unknown as unknown[];
  }

  mutable.version = CURRENT_SCHEMA_VERSION;
  mutable.schemaVersion = CURRENT_SCHEMA_VERSION;

  if (!validateSaveData(mutable)) {
    throw new SaveMigrationError('Bản lưu sau khi nâng cấp không đạt kiểm tra toàn vẹn.');
  }

  return mutable as unknown as GameSaveData;
}

// LocalStorage helpers (read globalThis dynamically for safe non-browser testing)
function getLocalStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

interface LocalStorageWriteResult {
  ok: boolean;
  quotaExceeded?: boolean;
  error?: unknown;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014;
}

function saveToLocalStorageDetailed(data: GameSaveData): LocalStorageWriteResult {
  const ls = getLocalStorage();
  if (!ls) return { ok: false, error: new Error('localStorage không khả dụng') };
  try {
    ls.setItem(LS_PREFIX + data.saveId, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      quotaExceeded: isQuotaExceededError(err),
      error: err,
    };
  }
}

function loadRawFromLocalStorage(saveId: string): unknown | null {
  const ls = getLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(LS_PREFIX + saveId);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function deleteFromLocalStorage(saveId: string): void {
  const ls = getLocalStorage();
  if (!ls) return;
  try {
    ls.removeItem(LS_PREFIX + saveId);
  } catch {
    // Ignore
  }
}

export function saveBackup(saveId: string, rawData: unknown, reason: string): boolean {
  const ls = getLocalStorage();
  if (!ls) return false;
  try {
    const record: StoredBackupRecord = {
      saveId,
      savedAt: new Date().toISOString(),
      reason,
      schemaVersion: getRawSchemaVersion(rawData),
      playerName:
        isPlainObject(rawData) && isPlainObject(rawData.player) && typeof rawData.player.name === 'string'
          ? rawData.player.name
          : undefined,
      raw: rawData,
    };
    ls.setItem(LS_BACKUP_PREFIX + saveId, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

function loadBackupRecord(saveId: string): StoredBackupRecord | null {
  const ls = getLocalStorage();
  if (!ls) return null;
  try {
    const text = ls.getItem(LS_BACKUP_PREFIX + saveId);
    if (!text) return null;
    const parsed = JSON.parse(text) as unknown;
    if (!isPlainObject(parsed) || !('raw' in parsed) || typeof parsed.saveId !== 'string') return null;
    return parsed as unknown as StoredBackupRecord;
  } catch {
    return null;
  }
}

export function getBackupMeta(saveId: string): SaveBackupMeta | null {
  const rec = loadBackupRecord(saveId);
  if (!rec) return null;
  return {
    saveId: rec.saveId,
    savedAt: rec.savedAt,
    reason: rec.reason,
    schemaVersion: rec.schemaVersion,
    playerName: rec.playerName,
  };
}

// IndexedDB helpers
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'saveId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở IndexedDB'));
  });
}

async function writeToIndexedDB(data: GameSaveData): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Ghi IndexedDB thất bại'));
      tx.onabort = () => reject(tx.error ?? new Error('Giao dịch IndexedDB bị hủy'));
    });
  } finally {
    db.close();
  }
}

async function readRawFromIndexedDB(saveId: string): Promise<unknown | null> {
  const db = await openDB();
  try {
    return await new Promise<unknown | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(saveId);
      req.onsuccess = () => resolve((req.result as unknown) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

// Serialized save queue with monotonic per-slot revision guards
let nextRevision = 0;
const latestEnqueuedRev = new Map<string, number>();
const lastCommittedRev = new Map<string, number>();
const staleIdbSlots = new Set<string>();
const queuedWaiters = new Map<string, Array<{ resolve: () => void; reject: (err: unknown) => void }>>();
const pendingBySlot = new Map<string, { data: GameSaveData; rev: number }>();
let queueTail: Promise<void> = Promise.resolve();
let workerScheduled = false;

function normalizeForWrite(data: GameSaveData): GameSaveData {
  const cloned = deepClone(data);
  cloned.version = CURRENT_SCHEMA_VERSION;
  cloned.schemaVersion = CURRENT_SCHEMA_VERSION;
  return cloned;
}

let lastStorageWarning: string | null = null;

export function getLastStorageWarning(): string | null {
  return lastStorageWarning;
}

export function clearLastStorageWarning(): void {
  lastStorageWarning = null;
}

async function commitSingleSave(data: GameSaveData, rev: number): Promise<void> {
  const prev = lastCommittedRev.get(data.saveId) ?? 0;
  // Never let an older snapshot overwrite a newer committed snapshot
  if (rev < prev) return;

  const lsRes = saveToLocalStorageDetailed(data);
  let idbOk = false;
  let idbError: unknown = null;

  if (typeof indexedDB !== 'undefined') {
    try {
      await writeToIndexedDB(data);
      idbOk = true;
      staleIdbSlots.delete(data.saveId);
    } catch (err) {
      idbError = err;
      staleIdbSlots.add(data.saveId);
    }
  }

  if (!idbOk && !lsRes.ok) {
    const quotaNote = lsRes.quotaExceeded ? ' Bộ nhớ localStorage đã đầy (QuotaExceededError).' : '';
    throw idbError ?? new Error(`Không thể lưu dữ liệu vào IndexedDB lẫn localStorage.${quotaNote}`);
  }

  if (!lsRes.ok && idbOk) {
    lastStorageWarning = lsRes.quotaExceeded
      ? 'Đã lưu vào IndexedDB nhưng bản sao lưu localStorage thất bại vì đầy dung lượng.'
      : 'Đã lưu vào IndexedDB nhưng không thể ghi bản sao lưu localStorage.';
  } else {
    lastStorageWarning = null;
  }

  // Only advance committed revision if still newer
  if (rev >= (lastCommittedRev.get(data.saveId) ?? 0)) {
    lastCommittedRev.set(data.saveId, rev);
  }
}

function drainQueue(): Promise<void> {
  if (workerScheduled) return queueTail;
  workerScheduled = true;

  queueTail = queueTail.then(async () => {
    try {
      while (pendingBySlot.size > 0) {
        const entries = Array.from(pendingBySlot.entries());
        pendingBySlot.clear();

        for (const [saveId, entry] of entries) {
          const waiters = queuedWaiters.get(saveId) ?? [];
          queuedWaiters.delete(saveId);
          try {
            await commitSingleSave(entry.data, entry.rev);
            for (const w of waiters) w.resolve();
          } catch (err) {
            for (const w of waiters) w.reject(err);
          }
        }
      }
    } finally {
      workerScheduled = false;
    }
  });

  return queueTail;
}

function enqueuePreparedSave(snapshot: GameSaveData): Promise<void> {
  const rev = ++nextRevision;
  const saveId = snapshot.saveId;

  latestEnqueuedRev.set(saveId, rev);
  pendingBySlot.set(saveId, { data: snapshot, rev });

  const done = new Promise<void>((resolve, reject) => {
    const list = queuedWaiters.get(saveId) ?? [];
    list.push({ resolve, reject });
    queuedWaiters.set(saveId, list);
  });

  drainQueue();
  return done;
}

/**
 * Queues a serialized save write. Older pending snapshots for the same slot are
 * coalesced so only the newest snapshot is written and older writes can never overwrite newer ones.
 */
export function saveGame(data: GameSaveData): Promise<void> {
  return enqueuePreparedSave(normalizeForWrite(data));
}

function mirrorPreparedSnapshot(snapshot: GameSaveData): boolean {
  const rev = ++nextRevision;
  const prevCommitted = lastCommittedRev.get(snapshot.saveId) ?? 0;
  const prevEnqueued = latestEnqueuedRev.get(snapshot.saveId) ?? 0;
  if (rev < prevCommitted || rev < prevEnqueued) return false;

  const lsRes = saveToLocalStorageDetailed(snapshot);
  if (lsRes.ok) {
    lastCommittedRev.set(snapshot.saveId, rev);
    latestEnqueuedRev.set(snapshot.saveId, rev);
    staleIdbSlots.add(snapshot.saveId);
    lastStorageWarning = null;
  } else {
    lastStorageWarning = lsRes.quotaExceeded
      ? 'Không thể ghi bản sao khẩn cấp vì localStorage đã đầy (QuotaExceededError).'
      : 'Không thể ghi bản sao khẩn cấp vào localStorage.';
  }
  return lsRes.ok;
}

/**
 * Synchronously mirrors the latest snapshot to localStorage (safe for pagehide/visibilitychange).
 * Will not overwrite a newer snapshot already committed in this session.
 */
export function writeEmergencyMirror(data: GameSaveData): boolean {
  return mirrorPreparedSnapshot(normalizeForWrite(data));
}

export async function flushSaveQueue(): Promise<void> {
  if (pendingBySlot.size > 0) {
    await drainQueue();
  } else {
    await queueTail;
  }
}

export interface AutosaveController {
  schedule: (data: GameSaveData) => void;
  flushNow: (overrideData?: GameSaveData) => Promise<void>;
  flushSync: (overrideData?: GameSaveData) => boolean;
  cancel: () => void;
  hasPending: () => boolean;
  dispose: () => void;
}

export function createAutosaveController(options?: {
  delayMs?: number;
  saveFn?: (data: GameSaveData) => Promise<void>;
  mirrorFn?: (data: GameSaveData) => boolean;
  onError?: (err: unknown) => void;
  onWarning?: (message: string) => void;
}): AutosaveController {
  const delayMs = options?.delayMs ?? 700;
  const useCustomSave = Boolean(options?.saveFn);
  const useCustomMirror = Boolean(options?.mirrorFn);
  const saveFn = options?.saveFn ?? enqueuePreparedSave;
  const mirrorFn = options?.mirrorFn ?? mirrorPreparedSnapshot;
  const onError = options?.onError;
  const onWarning = options?.onWarning;

  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingSnapshot: GameSaveData | null = null;
  let disposed = false;

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const commit = async (snapshot: GameSaveData) => {
    try {
      await saveFn(useCustomSave ? deepClone(snapshot) : snapshot);
      if (pendingSnapshot === snapshot) {
        pendingSnapshot = null;
      }
      if (!useCustomSave && lastStorageWarning) {
        onWarning?.(lastStorageWarning);
      }
    } catch (err) {
      // Keep pendingSnapshot so subsequent flush/retry can persist it safely
      onError?.(err);
    }
  };

  return {
    schedule(data: GameSaveData) {
      if (disposed) return;
      pendingSnapshot = normalizeForWrite(data);
      clearTimer();
      timer = setTimeout(() => {
        timer = null;
        if (!pendingSnapshot) return;
        const snap = pendingSnapshot;
        void commit(snap);
      }, delayMs);
    },

    async flushNow(overrideData?: GameSaveData) {
      clearTimer();
      const target = overrideData ? normalizeForWrite(overrideData) : pendingSnapshot;
      if (!target) {
        await flushSaveQueue();
        return;
      }
      pendingSnapshot = target;
      await commit(target);
    },

    flushSync(overrideData?: GameSaveData): boolean {
      const target = overrideData ? normalizeForWrite(overrideData) : pendingSnapshot;
      if (!target) return false;
      const ok = mirrorFn(useCustomMirror ? deepClone(target) : target);
      if (!ok && !useCustomMirror && lastStorageWarning) {
        onWarning?.(lastStorageWarning);
      }
      return ok;
    },

    cancel() {
      clearTimer();
    },

    hasPending() {
      return pendingSnapshot !== null || timer !== null;
    },

    dispose() {
      disposed = true;
      clearTimer();
    },
  };
}

function getSavedAtMs(raw: unknown): number {
  if (!isPlainObject(raw) || typeof raw.savedAt !== 'string') return 0;
  const ms = Date.parse(raw.savedAt);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Loads a save safely with schema checking, backup-before-migration, and non-destructive error reporting.
 */
export async function loadGameWithStatus(saveId: string): Promise<SaveLoadOutcome> {
  const hasBackup = getBackupMeta(saveId) !== null;
  let idbRaw: unknown | null = null;

  try {
    idbRaw = await readRawFromIndexedDB(saveId);
  } catch {
    // Fall back to localStorage below
  }

  const lsRaw = loadRawFromLocalStorage(saveId);

  let raw: unknown | null = null;
  if (idbRaw !== null && lsRaw !== null) {
    const idbVer = getRawSchemaVersion(idbRaw);
    const lsVer = getRawSchemaVersion(lsRaw);
    // Never let an older/local mirror mask a future-version save
    if (idbVer > CURRENT_SCHEMA_VERSION) {
      raw = idbRaw;
    } else if (lsVer > CURRENT_SCHEMA_VERSION) {
      raw = lsRaw;
    } else if (staleIdbSlots.has(saveId)) {
      raw = lsRaw;
    } else if (getSavedAtMs(lsRaw) > getSavedAtMs(idbRaw)) {
      raw = lsRaw;
    } else {
      raw = idbRaw;
    }
  } else {
    raw = idbRaw ?? lsRaw;
  }

  if (raw === null) {
    return {
      ok: false,
      errorCode: 'NOT_FOUND',
      hasBackup,
      message: 'Không tìm thấy dữ liệu bản lưu này.',
    };
  }

  const rawVersion = getRawSchemaVersion(raw);
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      errorCode: 'TOO_NEW',
      hasBackup,
      message: `Bản lưu có schemaVersion v${rawVersion}, mới hơn phiên bản game hiện tại (v${CURRENT_SCHEMA_VERSION}). Không thể hạ cấp hoặc ghi đè.`,
    };
  }

  if (!validateSaveData(raw)) {
    return {
      ok: false,
      errorCode: 'INVALID',
      hasBackup,
      message: hasBackup
        ? 'Dữ liệu bản lưu bị hỏng. Bản gốc không bị ghi đè; có thể khôi phục từ bản sao lưu.'
        : 'Dữ liệu bản lưu không hợp lệ hoặc bị hỏng. Bản gốc được giữ nguyên.',
    };
  }

  if (rawVersion < CURRENT_SCHEMA_VERSION) {
    // Always back up the unmigrated snapshot BEFORE running migration
    const backedUp = saveBackup(saveId, raw, `Sao lưu tự động trước migration v${rawVersion} → v${CURRENT_SCHEMA_VERSION}`);
    try {
      const migrated = migrateSaveData(raw);
      migrated.saveId = saveId;
      // Persist migrated save through serialized queue (original stays safe in backup)
      await saveGame(migrated);
      return {
        ok: true,
        data: migrated,
        migrated: true,
        hasBackup: backedUp || hasBackup,
        message: `Đã nâng cấp bản lưu từ v${rawVersion} lên v${CURRENT_SCHEMA_VERSION}.`,
      };
    } catch (err) {
      return {
        ok: false,
        errorCode: 'MIGRATION_FAILED',
        hasBackup: backedUp || hasBackup,
        message:
          err instanceof Error
            ? `Nâng cấp bản lưu thất bại (đã giữ nguyên bản gốc): ${err.message}`
            : 'Nâng cấp bản lưu thất bại. Đã giữ nguyên dữ liệu gốc.',
      };
    }
  }

  try {
    const clean = migrateSaveData(raw);
    return { ok: true, data: clean, migrated: false, hasBackup };
  } catch (err) {
    return {
      ok: false,
      errorCode: 'INVALID',
      hasBackup,
      message: err instanceof Error ? err.message : 'Không thể đọc dữ liệu bản lưu.',
    };
  }
}

export async function loadGame(saveId: string): Promise<GameSaveData | null> {
  const outcome = await loadGameWithStatus(saveId);
  return outcome.ok && outcome.data ? outcome.data : null;
}

/**
 * Restores a save slot from its pre-migration/safety backup in localStorage.
 */
export async function restoreFromBackup(saveId: string): Promise<SaveLoadOutcome> {
  const record = loadBackupRecord(saveId);
  if (!record) {
    return {
      ok: false,
      errorCode: 'NOT_FOUND',
      hasBackup: false,
      message: 'Không tìm thấy bản sao lưu cho vị trí này.',
    };
  }

  try {
    const migrated = migrateSaveData(record.raw);
    migrated.saveId = saveId;
    await saveGame(migrated);
    return {
      ok: true,
      data: migrated,
      recoveredFromBackup: true,
      hasBackup: true,
      message: `Đã khôi phục bản sao lưu của ${migrated.player.name}.`,
    };
  } catch (err) {
    if (err instanceof SaveSchemaTooNewError) {
      return { ok: false, errorCode: 'TOO_NEW', hasBackup: true, message: err.message };
    }
    return {
      ok: false,
      errorCode: 'INVALID',
      hasBackup: true,
      message: err instanceof Error ? err.message : 'Bản sao lưu không hợp lệ.',
    };
  }
}

export async function deleteGame(saveId: string): Promise<void> {
  // Wait for any pending write on this slot first so a delayed write cannot resurrect a deleted save
  await flushSaveQueue();
  pendingBySlot.delete(saveId);
  staleIdbSlots.delete(saveId);
  deleteFromLocalStorage(saveId);
  if (typeof indexedDB !== 'undefined') {
    try {
      const db = await openDB();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(saveId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    } catch {
      // Ignore
    }
  }
}

export async function listSaveMetas(): Promise<SaveSlotMeta[]> {
  const allMap = new Map<string, unknown>();
  if (typeof indexedDB !== 'undefined') {
    try {
      const db = await openDB();
      try {
        const items = await new Promise<unknown[]>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = () => resolve((req.result as unknown[]) ?? []);
          req.onerror = () => reject(req.error);
        });
        for (const item of items) {
          if (isPlainObject(item) && typeof item.saveId === 'string') {
            allMap.set(item.saveId, item);
          }
        }
      } finally {
        db.close();
      }
    } catch {
      // Ignore
    }
  }

  for (const id of [AUTO_SAVE_ID, ...MANUAL_SLOT_IDS]) {
    const idbItem = allMap.get(id) ?? null;
    const lsItem = loadRawFromLocalStorage(id);
    if (lsItem === null) continue;
    if (idbItem === null) {
      allMap.set(id, lsItem);
      continue;
    }
    const idbVer = getRawSchemaVersion(idbItem);
    const lsVer = getRawSchemaVersion(lsItem);
    if (idbVer > CURRENT_SCHEMA_VERSION) continue;
    if (lsVer > CURRENT_SCHEMA_VERSION || staleIdbSlots.has(id) || getSavedAtMs(lsItem) > getSavedAtMs(idbItem)) {
      allMap.set(id, lsItem);
    }
  }

  const order = [AUTO_SAVE_ID, ...MANUAL_SLOT_IDS];
  const metas: SaveSlotMeta[] = [];
  for (const id of order) {
    const item = allMap.get(id);
    if (isPlainObject(item) && isPlainObject(item.player) && isPlainObject(item.world)) {
      const playerName = typeof item.player.name === 'string' ? item.player.name : 'Không rõ';
      const realmIndex = defaultNumber(item.player.realmIndex, 0);
      const stage = defaultNumber(item.player.stage, 1);
      const day = defaultNumber(item.world.day, 1);
      metas.push({
        saveId: id,
        label: typeof item.label === 'string' ? item.label : id,
        savedAt: typeof item.savedAt === 'string' ? item.savedAt : new Date().toISOString(),
        playerName,
        realmIndex,
        stage,
        day,
        schemaVersion: getRawSchemaVersion(item),
        hasBackup: getBackupMeta(id) !== null,
      });
    }
  }
  return metas;
}

export function exportSaveJson(data: GameSaveData): string {
  return JSON.stringify(normalizeForWrite(data), null, 2);
}

export function parseImportedSave(jsonText: string): GameSaveData {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    throw new SaveValidationError('Tệp JSON rỗng.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText) as unknown;
  } catch {
    throw new SaveValidationError('Tệp JSON sai định dạng cú pháp.');
  }
  return migrateSaveData(parsed);
}
