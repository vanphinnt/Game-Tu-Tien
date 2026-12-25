import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BreakthroughPrepModal } from './components/BreakthroughPrepModal';
import { CharacterCreator } from './components/CharacterCreator';
import { CavePanel } from './components/CavePanel';
import { CombatHubPanel } from './components/CombatHubPanel';
import { CombatModal } from './components/CombatModal';
import { CraftingPanel } from './components/CraftingPanel';
import { CultivationPanel } from './components/CultivationPanel';
import { EventModal } from './components/EventModal';
import { GameOverModal } from './components/GameOverModal';
import { HeartDemonModal } from './components/HeartDemonModal';
import { InventoryPanel } from './components/InventoryPanel';
import { NpcPanel } from './components/NpcPanel';
import { OverviewPanel } from './components/OverviewPanel';
import { EventLogPanel, QuestsPanel } from './components/QuestLogPanel';
import { AuctionPanel } from './components/AuctionPanel';
import { KarmaSensePanel } from './components/KarmaSensePanel';
import { SaveLoadModal } from './components/SaveLoadModal';
import { SecretRealmPanel } from './components/SecretRealmPanel';
import { SectPanel } from './components/SectPanel';
import { StoryPanel } from './components/StoryPanel';
import { TitleScreen } from './components/TitleScreen';
import { WorldActivitySummary } from './components/WorldActivitySummary';
import { WorldHistoryPanel } from './components/WorldHistoryPanel';
import { ActiveActivityBanner } from './components/ActiveActivityBanner';
import { ItemAcquiredPopup } from './components/ItemAcquiredPopup';
import { WorldMapPanel } from './components/WorldMapPanel';
import { CharacterStatusBar } from './components/ui/CharacterStatusBar';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { MainLayout } from './components/ui/MainLayout';
import { Notification } from './components/ui/Notification';
import { SectionHeader } from './components/ui/SectionHeader';
import { SubNavigation } from './components/ui/SubNavigation';
import {
  NAV_SECTION_MAP,
  isSameRoute,
  mapLegacyTabToRoute,
  normalizeRoute,
  type CombatSubTab,
  type NavRoute,
  type NavSectionId,
  type SubTabId,
} from './config/navigation';
import { LOCATION_MAP } from './data/gameData';
import {
  isMuted,
  setMuted,
  sfxAlert,
  sfxAttack,
  sfxBreakthroughFail,
  sfxBreakthroughSuccess,
  sfxClick,
  sfxCraft,
  sfxHeal,
  sfxMeditate,
} from './engine/audio';
import {
  acquireOrMoveCaveAction,
  advanceSecretRealmFloorAction,
  attemptBreakthrough,
  attemptRuinPuzzleAction,
  autoPlayCompanionTurnAction,
  buyFromNpc,
  buyItem,
  buySectItem,
  cancelSeclusionAction,
  careForBeastAction,
  careHerbPlotAction,
  challengeRuinGuardianAction,
  claimQuestReward,
  claimRuinInheritanceAction,
  setTrackedQuestAction,
  toggleMainStoryPausedAction,
  craftRecipe,
  createInitialGame,
  deployFormationWrapperAction,
  dismantleFormationWrapperAction,
  doSectMission,
  enterSecretRealmAction,
  equipForgedAction,
  executeComboAction,
  executeCompanionAction,
  executeEnemyTurn,
  executePlayerCombatAction,
  exploreCurrentLocation,
  exploreRuinAction,
  exploreSecretRealmFloorAction,
  finalizeCombatOutcome,
  formatDate,
  formatFullNumericDate,
  foundFaction,
  gatherAtCurrentLocation,
  harvestHerbPlotAction,
  initEnemyCombat,
  initNpcCombat,
  interactNpc,
  interactWithFactionAction,
  joinSect,
  leaveSect,
  maintainFormationWrapperAction,
  participateInWarAction,
  payCaveArrearsAction,
  performCultivation,
  performHealRest,
  plantHerbSeedAction,
  promoteSectRank,
  recallCompanionAction,
  recruitDisciple,
  repairForgedAction,
  repelCaveAttackAction,
  resolveEventChoice,
  resolveHeartDemonAction,
  resolveLocationSecretNodeAction,
  resolveSecretRealmEncounterAction,
  resolveStage12InheritanceAction,
  restInsideSecretRealmAction,
  retreatSecretRealmAction,
  inspectLocationSecretsAction,
  salvageForgedAction,
  SECLUSION_LOCK_MSG,
  isPlayerInSeclusion,
  selectEnemyTargetAction,
  selectFurnaceAction,
  sellItem,
  setCompanionControlModeAction,
  settleFinishedCombat,
  startCaveBuildingAction,
  startNpcCombat,
  startSeclusionAction,
  stepSeclusionAction,
  summonCompanionAction,
  switchActiveTechnique,
  toggleActiveBeast,
  cancelJourneyAction,
  pauseJourneyAction,
  startJourneyAction,
  stepJourneyLegAction,
  travelToLocation,
  chooseFoundationPathAction,
  selectDaoFortuneAction,
  applyTechniqueTalentModAction,
  activateDefianceAction,
  unequipForgedAction,
  upgradeCaveGradeAction,
  useInventoryItem,
  equipItemToSlotAction,
  unequipItemFromSlotAction,
  enhanceEquippedSlotAction,
  refineEquippedSlotAction,
  socketStoneAction,
  unsocketStoneAction,
  appraiseEquippedSlotAction,
  repairEquippedSlotAction,
  toggleSecondaryTechniqueAction,
  setActiveSecretArtAction,
  acceptQuestAction,
  addCustomBeastSkillAction,
  autoPlayPlayerTurnAction,
  removeCustomBeastSkillAction,
  setAutoBattleModeAction,
  startWorldBossCombat,
  executeDialogueChoiceAction,
  confessRomanceAction,
  breakRomanceAction,
  betrayNpcNarrativeAction,
  triggerEndingAction,
  autoEquipAllStrongestFromInventory,
  toggleAutoEquipStrongestAction,
  tryAutoEquipItem,
  cancelTimedActivityAction,
  restAtInnAction,
  buyFromInnShopAction,
  inquireInnRumorAction,
  synthesizeRecipeAction,
  salvageInventoryItemSimAction,
  startRoamingBossCombatAction,
  repairTeleportRouteAction,
  fuseTechniqueAction,
  getBreakthroughButtonState,
  type CreateCharacterInput,
  type SimContext,
} from './engine/simulation';
import type { LocationInspectMode } from './engine/realmsRuins';
import { getCultivationProgressSummary } from './engine/cultivationSystem';
import { resolveQuestAction } from './engine/questActionResolver';
import {
  AUTO_SAVE_ID,
  CURRENT_SCHEMA_VERSION,
  createAutosaveController,
  listSaveMetas,
  loadGameWithStatus,
  saveGame,
  type AutosaveController,
  type SaveSlotMeta,
} from './engine/storage';
import {
  assignDiscipleTask,
  careDisciple,
  declareFactionWar,
  dismissDisciple,
  ensureLivingWorldState,
  evolveBeast,
  placeAuctionBid,
  releaseBeast,
  settleAuctionNow,
  startAuctionNow,
  upgradePlayerFaction,
} from './engine/livingWorld';
import {
  BASE_DAY_DURATION_MS,
  changeWorldTimeSpeed,
  ensureWorldTimeOnContext,
  getBlockerMessage,
  normalizeWorldTimeState,
  pauseWorldTime,
  pauseWorldTimeIfNeeded,
  projectWorldTimeDisplay,
  resolveWorldTimeBlocker,
  startWorldTime,
  stepOneGameDay,
  syncWorldTime,
  syncWorldTimeAsync,
} from './engine/worldTime';
import type {
  ActiveEventModal,
  ActiveTab,
  CaveBuildingId,
  CombatState,
  CompanionAction,
  CustomBeastSkillInput,
  DiscipleTask,
  EndingId,
  EquipSlot,
  FormationScope,
  FormationTypeId,
  FoundationPathId,
  GameSaveData,
  GameScreen,
  InnRumorTier,
  ItemAcquiredPopupEntry,
  ItemQuality,
  RecipeDef,
  SeclusionMode,
  SkillDef,
  TravelMethod,
  TravelRouteMode,
  WorldTimeSpeed,
} from './types/game';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [navRoute, setNavRoute] = useState<NavRoute>({ section: 'overview' });
  const [previousRoute, setPreviousRoute] = useState<NavRoute | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nttt_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [combatMinimized, setCombatMinimized] = useState(false);
  const combatMinimizedRef = useRef(false);
  combatMinimizedRef.current = combatMinimized;
  const [autoBattlePref, setAutoBattlePref] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [sim, setSim] = useState<SimContext | null>(null);
  const [combat, setCombat] = useState<CombatState | null>(null);
  const [battleId, setBattleId] = useState(0);
  const [activeEvent, setActiveEvent] = useState<ActiveEventModal | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [breakthroughModalOpen, setBreakthroughModalOpen] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [toast, setToast] = useState<string | null>(null);
  const [latestMeta, setLatestMeta] = useState<SaveSlotMeta | null>(null);
  const [hasAutoSave, setHasAutoSave] = useState(false);
  const [clockNowMs, setClockNowMs] = useState<number>(() => Date.now());
  const [offlineSummaryData, setOfflineSummaryData] = useState<{
    fromDay: number;
    toDay: number;
    daysAdvanced: number;
  } | null>(null);
  const [focusNpcId, setFocusNpcId] = useState<string | null>(null);
  const [focusSectTab, setFocusSectTab] = useState<'sect' | 'non_sect' | 'disciples' | 'factions' | 'wars' | null>(null);
  const [focusMapLocationId, setFocusMapLocationId] = useState<string | null>(null);
  const [scrollToNavTrigger, setScrollToNavTrigger] = useState(0);
  const [pendingQuestTravel, setPendingQuestTravel] = useState<{
    destinationId: string;
    label: string;
  } | null>(null);
  const [lootPopupQueue, setLootPopupQueue] = useState<ItemAcquiredPopupEntry[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const enemyTurnTimerRef = useRef<number | null>(null);
  const simRef = useRef<SimContext | null>(sim);
  const combatRef = useRef<CombatState | null>(combat);
  const activeEventRef = useRef<ActiveEventModal | null>(activeEvent);
  const autoBattlePrefRef = useRef(autoBattlePref);
  const actionLockRef = useRef(false);
  const loadSessionEpochRef = useRef(0);
  const worldTimeSyncingRef = useRef(false);
  const lastCheckpointCommitAtRef = useRef(0);

  simRef.current = sim;
  combatRef.current = combat;
  activeEventRef.current = activeEvent;
  autoBattlePrefRef.current = autoBattlePref;

  const clearEnemyTurnTimer = useCallback(() => {
    if (enemyTurnTimerRef.current !== null) {
      window.clearTimeout(enemyTurnTimerRef.current);
      enemyTurnTimerRef.current = null;
    }
  }, []);

  const navigateToRoute = useCallback((nextRaw: NavRoute, options?: { silent?: boolean }) => {
    const next = normalizeRoute(nextRaw);
    setNavRoute((prev) => {
      if (isSameRoute(prev, next)) return prev;
      setPreviousRoute(prev);
      if (!options?.silent) sfxClick();
      return next;
    });
  }, []);

  const navigateByLegacyTab = useCallback(
    (legacyTab: ActiveTab) => {
      navigateToRoute(mapLegacyTabToRoute(legacyTab));
    },
    [navigateToRoute]
  );

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('nttt_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      clearEnemyTurnTimer();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearEnemyTurnTimer]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshSaveMetas = useCallback(async () => {
    const metas = await listSaveMetas();
    const auto = metas.find((m) => m.saveId === AUTO_SAVE_ID) ?? null;
    setHasAutoSave(Boolean(auto));
    setLatestMeta(metas[0] ?? null);
  }, []);

  useEffect(() => {
    refreshSaveMetas();
  }, [refreshSaveMetas]);

  const buildSaveData = useCallback(
    (ctx: SimContext, saveId: string, label: string, pendingCombat?: CombatState | null): GameSaveData => ({
      version: CURRENT_SCHEMA_VERSION,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      saveId,
      label,
      savedAt: new Date().toISOString(),
      player: ctx.player,
      world: ctx.world,
      npcs: ctx.npcs,
      quests: ctx.quests,
      logs: ctx.logs,
      gameOverReason: ctx.gameOverReason,
      endingType: ctx.endingType,
      endingId: ctx.endingId ?? null,
      endingSummary: ctx.endingSummary,
      pendingCombatOutcome: pendingCombat && pendingCombat.finished && !pendingCombat.finalized ? pendingCombat : null,
    }),
    []
  );

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const lastAutosaveErrorRef = useRef(false);
  const autosaveRef = useRef<AutosaveController | null>(null);
  if (!autosaveRef.current) {
    autosaveRef.current = createAutosaveController({
      delayMs: 700,
      onError: () => {
        lastAutosaveErrorRef.current = true;
        notify('Cảnh báo: Không thể tự động lưu lúc này. Dữ liệu sẽ được thử lưu lại.');
      },
      onWarning: (msg) => {
        notify(msg);
      },
    });
  }

  const flushAutoSaveHonest = useCallback((snap: GameSaveData) => {
    lastAutosaveErrorRef.current = false;
    void autosaveRef.current?.flushNow(snap).then(() => {
      if (!lastAutosaveErrorRef.current) {
        setHasAutoSave(true);
      }
    });
  }, []);

  // Cleanup autosave timer on unmount
  useEffect(() => {
    const controller = autosaveRef.current;
    return () => {
      controller?.dispose();
    };
  }, []);

  // Debounced auto-save whenever simulation state changes while PLAYING
  useEffect(() => {
    if (!sim || screen !== 'PLAYING') return;
    const data = buildSaveData(sim, AUTO_SAVE_ID, 'Tự động lưu');
    autosaveRef.current?.schedule(data);
  }, [sim, screen, buildSaveData]);

  // Immediately persist critical lifecycle/state transitions (death, lifespan, ascension / GAME_OVER)
  useEffect(() => {
    if (sim?.gameOverReason && screen === 'PLAYING' && !combat) {
      const data = buildSaveData(sim, AUTO_SAVE_ID, 'Tự động lưu');
      flushAutoSaveHonest(data);
      setScreen('GAME_OVER');
      sfxBreakthroughFail();
    }
  }, [sim, sim?.gameOverReason, screen, combat, buildSaveData, flushAutoSaveHonest]);

  // Also ensure GAME_OVER snapshot is persisted if user is on GAME_OVER screen
  useEffect(() => {
    if (!sim || screen !== 'GAME_OVER') return;
    const data = buildSaveData(sim, AUTO_SAVE_ID, 'Tự động lưu');
    flushAutoSaveHonest(data);
  }, [sim, screen, buildSaveData, flushAutoSaveHonest]);

  const commitSim = useCallback((next: SimContext, opts?: { detectLoot?: boolean }) => {
    const prev = simRef.current;
    let working = next;
    const detectLoot = opts?.detectLoot !== false;
    // Detect newly gained items for batched acquisition popup + optional auto-equip
    if (detectLoot && prev && screenRef.current === 'PLAYING' && prev.player.name === next.player.name) {
      const prevMap = new Map(prev.player.inventory.map((i) => [i.itemId, i.qty]));
      const gained: ItemAcquiredPopupEntry[] = [];
      for (const it of next.player.inventory) {
        const diff = it.qty - (prevMap.get(it.itemId) ?? 0);
        if (diff > 0) {
          let autoEquippedSlot: EquipSlot | undefined;
          let autoEquippedReplacedItemId: string | null | undefined;
          let autoEquippedScoreDelta: number | undefined;
          if (working.player.autoEquipStrongest) {
            const ae = tryAutoEquipItem(working, it.itemId);
            if (ae.equippedSlot) {
              working = ae.ctx;
              autoEquippedSlot = ae.equippedSlot;
              autoEquippedReplacedItemId = ae.replacedItemId;
              autoEquippedScoreDelta = ae.scoreDelta;
            }
          }
          const prov = working.player.itemProvenance?.[it.itemId];
          const latestSource = prov && prov.length > 0 ? prov[prov.length - 1] : undefined;
          gained.push({
            uid: `loot_${Date.now()}_${it.itemId}_${Math.random().toString(36).slice(2, 6)}`,
            itemId: it.itemId,
            qty: diff,
            day: working.world.day,
            source: latestSource
              ? {
                  sourceType: latestSource.sourceType,
                  sourceLabel: latestSource.sourceLabel,
                  locationName: latestSource.locationName,
                  day: latestSource.day,
                }
              : undefined,
            autoEquippedSlot,
            autoEquippedReplacedItemId,
            autoEquippedScoreDelta,
          });
        }
      }
      if (gained.length > 0) {
        setLootPopupQueue((q) => [...gained, ...q].slice(0, 8));
      }
    }
    simRef.current = working;
    setSim(working);
  }, []);

  const openCombat = useCallback(
    (next: CombatState | null) => {
      clearEnemyTurnTimer();
      if (next && !next.finished && simRef.current?.world.worldTime?.running) {
        const now = Date.now();
        const paused = pauseWorldTimeIfNeeded(simRef.current, now, { combat: next });
        if (paused.ctx !== simRef.current) {
          simRef.current = paused.ctx;
          setSim(paused.ctx);
          const snap = buildSaveData(paused.ctx, AUTO_SAVE_ID, 'Tự động lưu');
          autosaveRef.current?.flushSync(snap);
        }
      }
      const initialized =
        next && !next.finished && next.autoBattle === undefined && autoBattlePrefRef.current
          ? setAutoBattleModeAction(next, true)
          : next;
      combatRef.current = initialized;
      setCombat(initialized);
      setCombatMinimized(false);
      if (initialized) {
        setBattleId((id) => id + 1);
      }
    },
    [clearEnemyTurnTimer, buildSaveData]
  );

  const runAction = useCallback(
    (fn: (curSim: SimContext) => void) => {
      if (actionLockRef.current) return;
      let curSim = simRef.current;
      if (!curSim) return;
      actionLockRef.current = true;
      try {
        if (
          curSim.world.worldTime?.running &&
          !resolveWorldTimeBlocker(curSim, {
            combat: combatRef.current,
            activeEvent: activeEventRef.current,
          })
        ) {
          const now = Date.now();
          const synced = syncWorldTime(curSim, now, {
            combat: combatRef.current,
            activeEvent: activeEventRef.current,
          });
          if (synced.ctx !== curSim) {
            curSim = synced.ctx;
            simRef.current = curSim;
            setSim(curSim);
            lastCheckpointCommitAtRef.current = now;
          }
          if (synced.warning) {
            notify(synced.warning);
          }
          if (curSim.gameOverReason) {
            return;
          }
        }
        fn(curSim);
      } finally {
        actionLockRef.current = false;
      }
    },
    [notify]
  );

  // Flush latest snapshot on backgrounding / page teardown (sync worldTime + sync mirror first)
  useEffect(() => {
    const getLatestSnapshot = (): GameSaveData | null => {
      let curSim = simRef.current;
      const curScreen = screenRef.current;
      if (!curSim || (curScreen !== 'PLAYING' && curScreen !== 'GAME_OVER')) return null;
      const curCombat = combatRef.current;
      if (curCombat && curCombat.finished && !curCombat.finalized) {
        const settled = settleFinishedCombat(curSim, curCombat);
        curSim = settled.ctx;
        combatRef.current = settled.combat;
        simRef.current = curSim;
      }
      if (curScreen === 'PLAYING' && curSim.world.worldTime?.running && !worldTimeSyncingRef.current) {
        const now = Date.now();
        const synced = syncWorldTime(curSim, now, {
          combat: combatRef.current,
          activeEvent: activeEventRef.current,
        });
        curSim = synced.ctx;
        simRef.current = curSim;
        lastCheckpointCommitAtRef.current = now;
      }
      return buildSaveData(curSim, AUTO_SAVE_ID, 'Tự động lưu', combatRef.current);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const snap = getLatestSnapshot();
        if (snap) {
          autosaveRef.current?.flushSync(snap);
          void autosaveRef.current?.flushNow(snap);
        }
        return;
      }

      if (document.visibilityState === 'visible' && screenRef.current === 'PLAYING') {
        const curSim = simRef.current;
        if (!curSim || !curSim.world.worldTime?.running || worldTimeSyncingRef.current) {
          setClockNowMs(Date.now());
          return;
        }
        const wt = normalizeWorldTimeState(curSim.world.worldTime);
        const now = Date.now();
        setClockNowMs(now);
        const estDays =
          wt.lastProcessedAt > 0 && now > wt.lastProcessedAt
            ? Math.floor(wt.fractionalDayProgress + ((now - wt.lastProcessedAt) * wt.speedMultiplier) / BASE_DAY_DURATION_MS)
            : 0;

        if (estDays > 360) {
          const dayBeforeSync = curSim.world.day;
          const epoch = ++loadSessionEpochRef.current;
          worldTimeSyncingRef.current = true;
          void syncWorldTimeAsync(curSim, now, {
            combat: combatRef.current,
            activeEvent: activeEventRef.current,
          }).then((res) => {
            worldTimeSyncingRef.current = false;
            if (epoch !== loadSessionEpochRef.current || screenRef.current !== 'PLAYING') return;
            simRef.current = res.ctx;
            setSim(res.ctx);
            lastCheckpointCommitAtRef.current = now;
            if (
              res.daysAdvanced >= 1 &&
              !res.ctx.gameOverReason &&
              !res.ctx.player.activeHeartDemon &&
              !combatRef.current &&
              !activeEventRef.current
            ) {
              setOfflineSummaryData({
                fromDay: dayBeforeSync + 1,
                toDay: res.ctx.world.day,
                daysAdvanced: res.daysAdvanced,
              });
            }
            if (res.warning) notify(res.warning);
            else if (res.daysAdvanced > 0) {
              notify(`Thời gian thế giới tiếp tục: +${res.daysAdvanced.toLocaleString('vi-VN')} ngày.`);
            }
          });
        } else {
          const dayBeforeSync = curSim.world.day;
          const res = syncWorldTime(curSim, now, {
            combat: combatRef.current,
            activeEvent: activeEventRef.current,
          });
          if (res.ctx !== curSim) {
            simRef.current = res.ctx;
            setSim(res.ctx);
            lastCheckpointCommitAtRef.current = now;
          }
          if (
            res.daysAdvanced >= 1 &&
            !res.ctx.gameOverReason &&
            !res.ctx.player.activeHeartDemon &&
            !combatRef.current &&
            !activeEventRef.current
          ) {
            setOfflineSummaryData({
              fromDay: dayBeforeSync + 1,
              toDay: res.ctx.world.day,
              daysAdvanced: res.daysAdvanced,
            });
          }
          if (res.warning) notify(res.warning);
          else if (res.daysAdvanced > 0) {
            notify(`Thời gian thế giới tiếp tục: +${res.daysAdvanced.toLocaleString('vi-VN')} ngày.`);
          }
        }
      }
    };

    const handlePageHide = () => {
      const snap = getLatestSnapshot();
      if (snap) {
        autosaveRef.current?.flushSync(snap);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key !== `nttt_save_${AUTO_SAVE_ID}` || !e.newValue) return;
      if (screenRef.current !== 'PLAYING') return;
      const curSim = simRef.current;
      if (!curSim || !curSim.world.worldTime?.running) return;
      try {
        const incoming = JSON.parse(e.newValue) as Partial<GameSaveData>;
        const inWorld = incoming?.world;
        if (!inWorld || typeof inWorld.day !== 'number') return;
        const localLast = curSim.world.worldTime.lastProcessedAt ?? 0;
        const remoteLast = inWorld.worldTime?.lastProcessedAt ?? 0;
        if (inWorld.day > curSim.world.day || remoteLast > localLast + 1000) {
          const paused = pauseWorldTime(curSim, Date.now(), 'manual');
          simRef.current = paused.ctx;
          setSim(paused.ctx);
          notify('Phát hiện tiến trình mới hơn từ tab khác — đã tạm dừng thời gian ở tab này để tránh trùng lặp.');
        }
      } catch {
        // ignore malformed cross-tab payload
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('storage', handleStorageEvent);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [buildSaveData, notify]);

  // Auto-pause world time whenever a blocking modal or end-state becomes active
  const hasActiveCombatBlocker = Boolean(combat && !combat.finished);
  const hasPendingEventBlocker = Boolean(activeEvent);
  const hasHeartDemonBlocker = Boolean(sim?.player.activeHeartDemon);
  const hasGameOverBlocker = Boolean(sim?.gameOverReason);
  const worldTimeIsRunning = Boolean(sim?.world.worldTime?.running);

  // Auto-close BreakthroughPrepModal if a blocking battle/event/heart-demon/death occurs
  useEffect(() => {
    if (!breakthroughModalOpen) return;
    if (
      screen !== 'PLAYING' ||
      hasActiveCombatBlocker ||
      hasPendingEventBlocker ||
      hasHeartDemonBlocker ||
      hasGameOverBlocker
    ) {
      setBreakthroughModalOpen(false);
    }
  }, [
    breakthroughModalOpen,
    screen,
    hasActiveCombatBlocker,
    hasPendingEventBlocker,
    hasHeartDemonBlocker,
    hasGameOverBlocker,
  ]);

  useEffect(() => {
    if (screen !== 'PLAYING' || !worldTimeIsRunning) return;
    if (!hasActiveCombatBlocker && !hasPendingEventBlocker && !hasHeartDemonBlocker && !hasGameOverBlocker) {
      return;
    }
    const curSim = simRef.current;
    if (!curSim) return;
    const now = Date.now();
    const paused = pauseWorldTimeIfNeeded(curSim, now, {
      combat: combatRef.current,
      activeEvent: activeEventRef.current,
    });
    if (paused.ctx !== curSim) {
      commitSim(paused.ctx, { detectLoot: false });
      lastCheckpointCommitAtRef.current = now;
      const snap = buildSaveData(paused.ctx, AUTO_SAVE_ID, 'Tự động lưu', combatRef.current);
      autosaveRef.current?.flushSync(snap);
      flushAutoSaveHonest(snap);
    }
  }, [
    screen,
    worldTimeIsRunning,
    hasActiveCombatBlocker,
    hasPendingEventBlocker,
    hasHeartDemonBlocker,
    hasGameOverBlocker,
    commitSim,
    buildSaveData,
    flushAutoSaveHonest,
  ]);

  // Live UI clock & real-timestamp sync tick while running and unblocked
  useEffect(() => {
    if (screen !== 'PLAYING' || !worldTimeIsRunning) return;
    if (hasActiveCombatBlocker || hasPendingEventBlocker || hasHeartDemonBlocker || hasGameOverBlocker) {
      return;
    }

    const tick = () => {
      const curSim = simRef.current;
      if (!curSim || screenRef.current !== 'PLAYING' || worldTimeSyncingRef.current) return;
      const wt = normalizeWorldTimeState(curSim.world.worldTime);
      if (!wt.running) return;
      const now = Date.now();
      setClockNowMs(now);

      const elapsedMs = wt.lastProcessedAt > 0 ? now - wt.lastProcessedAt : 0;
      const estTotal = wt.lastProcessedAt > 0 ? wt.fractionalDayProgress + (elapsedMs * wt.speedMultiplier) / BASE_DAY_DURATION_MS : 0;
      const needsSync =
        wt.lastProcessedAt <= 0 ||
        now < wt.lastProcessedAt ||
        estTotal >= 1 ||
        now - lastCheckpointCommitAtRef.current >= 5000;

      if (!needsSync) return;
      const res = syncWorldTime(curSim, now, {
        combat: combatRef.current,
        activeEvent: activeEventRef.current,
      });
      if (res.ctx !== curSim) {
        lastCheckpointCommitAtRef.current = now;
        commitSim(res.ctx);
      }
      if (res.warning) {
        notify(res.warning);
      } else if (res.stoppedReason === 'heart_demon') {
        sfxAlert();
        notify('Tâm ma bộc phát trong lúc thời gian trôi, dòng thời gian đã tạm dừng!');
      }
    };

    setClockNowMs(Date.now());
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [
    screen,
    worldTimeIsRunning,
    hasActiveCombatBlocker,
    hasPendingEventBlocker,
    hasHeartDemonBlocker,
    hasGameOverBlocker,
    commitSim,
    notify,
  ]);

  const applyCombatTransition = useCallback(
    (curSim: SimContext, nextPlayer: SimContext['player'], nextCombat: CombatState) => {
      let nextCtx: SimContext = { ...curSim, player: nextPlayer };
      let finalCombat = nextCombat;
      if (nextCombat.finished && !nextCombat.finalized) {
        const settled = settleFinishedCombat(nextCtx, nextCombat);
        nextCtx = settled.ctx;
        finalCombat = settled.combat;
      }
      combatRef.current = finalCombat;
      setCombat(finalCombat);
      commitSim(nextCtx);
      if (finalCombat.finished) {
        const snap = buildSaveData(nextCtx, AUTO_SAVE_ID, 'Tự động lưu', finalCombat);
        autosaveRef.current?.flushSync(snap);
        flushAutoSaveHonest(snap);
      }
    },
    [buildSaveData, commitSim, flushAutoSaveHonest]
  );

  // Combat turn scheduler: execute enemy turn (~450ms), auto player turn (~460ms), or AI companion turn (~420ms)
  useEffect(() => {
    clearEnemyTurnTimer();
    if (!combat || combat.finished) return;
    const activeActor = combat.activeTurnActor ?? (combat.isPlayerTurn ? 'player' : 'enemy');
    const isPlayerAuto = activeActor === 'player' && Boolean(combat.autoBattle);
    const isEnemyActor =
      activeActor === 'enemy' ||
      (combat.enemyUnits ?? []).some((u) => u.uid === activeActor && u.isSummonedAdd);
    const isAutoCompanion =
      activeActor !== 'player' &&
      !isEnemyActor &&
      (Boolean(combat.autoBattle) || combat.companionControlMode === 'auto');
    if (!isEnemyActor && !isAutoCompanion && !isPlayerAuto) return;

    const scheduledCombat = combat;
    const delayMs = isEnemyActor ? 450 : isPlayerAuto ? 460 : 420;
    enemyTurnTimerRef.current = window.setTimeout(() => {
      enemyTurnTimerRef.current = null;
      const curCombat = combatRef.current;
      const curSim = simRef.current;
      if (!curSim || !curCombat || curCombat !== scheduledCombat || curCombat.finished) {
        return;
      }
      const curActor = curCombat.activeTurnActor ?? (curCombat.isPlayerTurn ? 'player' : 'enemy');
      const curIsEnemy =
        curActor === 'enemy' ||
        (curCombat.enemyUnits ?? []).some((u) => u.uid === curActor && u.isSummonedAdd);
      if (curIsEnemy) {
        const res = executeEnemyTurn(curCombat, curSim.player);
        if (res.combat === curCombat) return;
        if (res.combat.finished) {
          if (res.combat.result === 'win') sfxBreakthroughSuccess();
          else sfxBreakthroughFail();
        } else if (combatMinimizedRef.current) {
          if (res.combat.lastHit) sfxAttack(false);
          else sfxClick();
        }
        applyCombatTransition(curSim, res.player, res.combat);
      } else if (curActor === 'player' && curCombat.autoBattle) {
        const res = autoPlayPlayerTurnAction(curCombat, curSim.player, curSim.world);
        if (!res.ok || res.combat === curCombat) return;
        if (res.combat.finished) {
          if (res.combat.result === 'win') sfxBreakthroughSuccess();
          else sfxBreakthroughFail();
        } else if (combatMinimizedRef.current) {
          if (res.combat.lastHit?.target === 'player' && res.combat.lastHit.text.startsWith('+')) {
            sfxHeal();
          } else if (res.combat.lastHit?.target === 'enemy') {
            sfxAttack(Boolean(res.combat.lastHitCrit) || res.combat.lastHit.text.includes('Hợp kích'));
          } else {
            sfxClick();
          }
        }
        applyCombatTransition(curSim, res.player, res.combat);
      } else if (curActor !== 'player' && (curCombat.autoBattle || curCombat.companionControlMode === 'auto')) {
        const res = autoPlayCompanionTurnAction(curCombat, curSim.player, curSim.world);
        if (!res.ok || res.combat === curCombat) return;
        if (res.combat.finished) {
          if (res.combat.result === 'win') sfxBreakthroughSuccess();
          else sfxBreakthroughFail();
        } else if (combatMinimizedRef.current) {
          if (res.combat.lastHit?.target === 'enemy') {
            sfxAttack(false);
          } else if (res.combat.lastHit?.text.startsWith('+')) {
            sfxHeal();
          } else {
            sfxClick();
          }
        }
        applyCombatTransition(curSim, res.player, res.combat);
      }
    }, delayMs);

    return clearEnemyTurnTimer;
  }, [combat, clearEnemyTurnTimer, applyCombatTransition]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const handleStartNew = (input: CreateCharacterInput) => {
    loadSessionEpochRef.current += 1;
    worldTimeSyncingRef.current = false;
    sfxBreakthroughSuccess();
    const initial = ensureWorldTimeOnContext(createInitialGame(input));
    simRef.current = initial;
    setSim(initial);
    setClockNowMs(Date.now());
    lastCheckpointCommitAtRef.current = Date.now();
    openCombat(null);
    setActiveEvent(null);
    setBreakthroughModalOpen(false);
    setLootPopupQueue([]);
    setPreviousRoute(null);
    setNavRoute({ section: 'overview' });
    setScreen('PLAYING');
    const snap = buildSaveData(initial, AUTO_SAVE_ID, 'Tự động lưu');
    flushAutoSaveHonest(snap);
    notify(`Chào mừng ${initial.player.name} bước vào con đường tu tiên!`);
  };

  const handleContinueAutoSave = async () => {
    const outcome = await loadGameWithStatus(AUTO_SAVE_ID);
    if (!outcome.ok || !outcome.data) {
      notify(outcome.message ?? 'Chưa có bản tự động lưu.');
      return;
    }
    if (outcome.migrated && outcome.message) {
      notify(outcome.message);
    }
    handleLoadSaveData(outcome.data);
  };

  const handleLoadSaveData = (rawData: GameSaveData) => {
    sfxClick();
    const epoch = ++loadSessionEpochRef.current;
    worldTimeSyncingRef.current = false;

    const data = ensureLivingWorldState(rawData);
    let loaded: SimContext = ensureWorldTimeOnContext({
      player: data.player,
      world: data.world,
      npcs: data.npcs,
      quests: data.quests,
      logs: data.logs,
      gameOverReason: data.gameOverReason ?? null,
      endingType: data.endingType ?? null,
      endingId: data.endingId ?? null,
      endingSummary: data.endingSummary,
    });
    let restoredCombat: CombatState | null = null;
    if (data.pendingCombatOutcome && data.pendingCombatOutcome.finished && !data.pendingCombatOutcome.finalized) {
      const settled = settleFinishedCombat(loaded, data.pendingCombatOutcome);
      loaded = settled.ctx;
      restoredCombat = settled.combat;
    } else if (loaded.player.stats.hp <= 0 && !loaded.gameOverReason) {
      loaded = {
        ...loaded,
        gameOverReason: 'Trọng thương vẫn lạc (phục hồi trạng thái tử vong từ bản lưu chưa tất toán).',
        endingType: 'death',
      };
    }

    const now = Date.now();
    setClockNowMs(now);
    lastCheckpointCommitAtRef.current = now;

    // Never simulate offline days past a blocking modal/death or unfinished combat settlement.
    const wt = normalizeWorldTimeState(loaded.world.worldTime);
    const hasLoadBlocker = Boolean(
      restoredCombat || loaded.gameOverReason || loaded.player.activeHeartDemon
    );

    if (hasLoadBlocker) {
      loaded = pauseWorldTimeIfNeeded(loaded, now, {
        blockers: {
          isGameOver: Boolean(loaded.gameOverReason),
          hasHeartDemon: Boolean(loaded.player.activeHeartDemon),
        },
      }).ctx;
    }

    const estOfflineDays =
      wt.running && !hasLoadBlocker && wt.lastProcessedAt > 0 && now > wt.lastProcessedAt
        ? Math.floor(
            wt.fractionalDayProgress +
              ((now - wt.lastProcessedAt) * wt.speedMultiplier) / BASE_DAY_DURATION_MS
          )
        : 0;

    let syncNotice: string | null = null;
    let pendingOfflineSummary: { fromDay: number; toDay: number; daysAdvanced: number } | null = null;
    setOfflineSummaryData(null);
    if (wt.running && !hasLoadBlocker && estOfflineDays <= 360) {
      const dayBeforeSync = loaded.world.day;
      const syncRes = syncWorldTime(loaded, now);
      loaded = syncRes.ctx;
      if (syncRes.warning) {
        syncNotice = syncRes.warning;
      } else if (syncRes.stoppedReason === 'game_over') {
        syncNotice = `Trong lúc rời game (+${syncRes.daysAdvanced} ngày), ${loaded.player.name} đã hết thọ nguyên.`;
      } else if (syncRes.stoppedReason === 'heart_demon') {
        syncNotice = `Thế giới trôi qua ${syncRes.daysAdvanced} ngày và Tâm Ma bộc phát!`;
      } else if (syncRes.daysAdvanced > 0) {
        syncNotice = `Trong lúc rời game, thế giới đã trôi qua +${syncRes.daysAdvanced.toLocaleString('vi-VN')} ngày.`;
      }
      if (
        syncRes.daysAdvanced >= 1 &&
        !loaded.gameOverReason &&
        !loaded.player.activeHeartDemon &&
        !restoredCombat
      ) {
        pendingOfflineSummary = {
          fromDay: dayBeforeSync + 1,
          toDay: loaded.world.day,
          daysAdvanced: syncRes.daysAdvanced,
        };
      }
    }

    simRef.current = loaded;
    setSim(loaded);
    openCombat(restoredCombat);
    setActiveEvent(null);
    setBreakthroughModalOpen(false);
    setLootPopupQueue([]);
    setPreviousRoute(null);
    setNavRoute({ section: 'overview' });
    setScreen(loaded.gameOverReason && !restoredCombat ? 'GAME_OVER' : 'PLAYING');
    if (pendingOfflineSummary) {
      setOfflineSummaryData(pendingOfflineSummary);
    }
    const snap = buildSaveData(loaded, AUTO_SAVE_ID, 'Tự động lưu', null);
    flushAutoSaveHonest(snap);

    if (wt.running && !hasLoadBlocker && estOfflineDays > 360) {
      const dayBeforeSync = loaded.world.day;
      worldTimeSyncingRef.current = true;
      notify(`Đang đồng bộ ${estOfflineDays.toLocaleString('vi-VN')} ngày thế giới đã trôi qua...`);
      void syncWorldTimeAsync(loaded, now).then((asyncRes) => {
        worldTimeSyncingRef.current = false;
        if (epoch !== loadSessionEpochRef.current) return;
        simRef.current = asyncRes.ctx;
        setSim(asyncRes.ctx);
        lastCheckpointCommitAtRef.current = Date.now();
        const syncedSnap = buildSaveData(asyncRes.ctx, AUTO_SAVE_ID, 'Tự động lưu', null);
        autosaveRef.current?.flushSync(syncedSnap);
        flushAutoSaveHonest(syncedSnap);
        if (
          asyncRes.daysAdvanced >= 1 &&
          !asyncRes.ctx.gameOverReason &&
          !asyncRes.ctx.player.activeHeartDemon &&
          !combatRef.current &&
          !activeEventRef.current
        ) {
          setOfflineSummaryData({
            fromDay: dayBeforeSync + 1,
            toDay: asyncRes.ctx.world.day,
            daysAdvanced: asyncRes.daysAdvanced,
          });
        }
        if (asyncRes.warning) {
          notify(asyncRes.warning);
        } else if (asyncRes.stoppedReason === 'game_over') {
          notify(`Sau ${asyncRes.daysAdvanced.toLocaleString('vi-VN')} ngày ngoại tuyến, thọ nguyên đã tận.`);
        } else if (asyncRes.stoppedReason === 'heart_demon') {
          notify(`Thế giới trôi qua ${asyncRes.daysAdvanced.toLocaleString('vi-VN')} ngày và Tâm Ma bộc phát!`);
        } else if (asyncRes.daysAdvanced > 0) {
          notify(`Đã đồng bộ xong +${asyncRes.daysAdvanced.toLocaleString('vi-VN')} ngày thế giới trôi qua.`);
        }
      });
    } else if (restoredCombat) {
      notify('Đã tự động kết toán kết quả trận chiến còn dang dở.');
    } else if (syncNotice) {
      notify(syncNotice);
    } else {
      notify(`Đã tải bản lưu của ${loaded.player.name}.`);
    }
  };

  const handleToggleWorldTime = useCallback(() => {
    const curSim = simRef.current;
    if (!curSim || worldTimeSyncingRef.current) return;
    const now = Date.now();
    const wt = normalizeWorldTimeState(curSim.world.worldTime);
    if (wt.running) {
      const res = pauseWorldTime(curSim, now, 'manual');
      sfxClick();
      commitSim(res.ctx);
      setClockNowMs(now);
      lastCheckpointCommitAtRef.current = now;
      const snap = buildSaveData(res.ctx, AUTO_SAVE_ID, 'Tự động lưu');
      autosaveRef.current?.flushSync(snap);
      flushAutoSaveHonest(snap);
      notify(
        res.daysAdvanced > 0
          ? `Đã tạm dừng thời gian thế giới (+${res.daysAdvanced} ngày).`
          : 'Đã tạm dừng thời gian thế giới.'
      );
      return;
    }

    const res = startWorldTime(curSim, now, {
      combat: combatRef.current,
      activeEvent: activeEventRef.current,
    });
    if (!res.ok) {
      sfxBreakthroughFail();
      if (res.message) notify(res.message);
      return;
    }
    sfxClick();
    commitSim(res.ctx);
    setClockNowMs(now);
    lastCheckpointCommitAtRef.current = now;
    const snap = buildSaveData(res.ctx, AUTO_SAVE_ID, 'Tự động lưu');
    autosaveRef.current?.flushSync(snap);
    flushAutoSaveHonest(snap);
    notify('Thời gian thế giới đã bắt đầu trôi.');
  }, [buildSaveData, commitSim, flushAutoSaveHonest, notify]);

  const handleChangeWorldTimeSpeed = useCallback(
    (nextSpeed: WorldTimeSpeed) => {
      const curSim = simRef.current;
      if (!curSim || worldTimeSyncingRef.current) return;
      const now = Date.now();
      const res = changeWorldTimeSpeed(curSim, nextSpeed, now, {
        combat: combatRef.current,
        activeEvent: activeEventRef.current,
      });
      sfxClick();
      commitSim(res.ctx);
      setClockNowMs(now);
      lastCheckpointCommitAtRef.current = now;
      const snap = buildSaveData(res.ctx, AUTO_SAVE_ID, 'Tự động lưu');
      autosaveRef.current?.flushSync(snap);
      flushAutoSaveHonest(snap);
      notify(res.warning ?? `Tốc độ thời gian thế giới: ${nextSpeed}×.`);
    },
    [buildSaveData, commitSim, flushAutoSaveHonest, notify]
  );

  const handleAdvanceOneDay = useCallback(() => {
    const curSim = simRef.current;
    if (!curSim || worldTimeSyncingRef.current) return;
    const now = Date.now();
    const res = stepOneGameDay(curSim, now, {
      combat: combatRef.current,
      activeEvent: activeEventRef.current,
    });
    if (!res.ok) {
      sfxBreakthroughFail();
      if (res.message) notify(res.message);
      return;
    }
    sfxClick();
    commitSim(res.ctx);
    setClockNowMs(now);
    lastCheckpointCommitAtRef.current = now;
    const snap = buildSaveData(res.ctx, AUTO_SAVE_ID, 'Tự động lưu');
    autosaveRef.current?.flushSync(snap);
    flushAutoSaveHonest(snap);
    if (res.message) notify(res.message);
  }, [buildSaveData, commitSim, flushAutoSaveHonest, notify]);

  const handleToggleAutoEquip = useCallback(
    (enabled: boolean) => {
      runAction((curSim) => {
        const res = toggleAutoEquipStrongestAction(curSim, enabled);
        commitSim(res.ctx, { detectLoot: false });
        if (enabled && res.equippedSlots && Object.keys(res.equippedSlots).length > 0) {
          const itemToSlot = new Map<string, EquipSlot>();
          for (const [slotKey, itemId] of Object.entries(res.equippedSlots) as Array<[EquipSlot, string]>) {
            itemToSlot.set(itemId, slotKey);
          }
          setLootPopupQueue((prev) =>
            prev.map((entry) => {
              const slot = itemToSlot.get(entry.itemId);
              return slot ? { ...entry, autoEquippedSlot: slot } : entry;
            })
          );
          sfxClick();
        }
        notify(res.message);
      });
    },
    [commitSim, notify, runAction]
  );

  const handleAutoEquipAll = useCallback(() => {
    runAction((curSim) => {
      const res = autoEquipAllStrongestFromInventory(curSim);
      commitSim(res.ctx, { detectLoot: false });
      if (res.equippedCount > 0) {
        sfxClick();
      }
      notify(res.message);
    });
  }, [commitSim, notify, runAction]);

  const handleCancelActivity = useCallback(() => {
    runAction((curSim) => {
      const res = cancelTimedActivityAction(curSim);
      commitSim(res.ctx);
      notify(res.message);
    });
  }, [commitSim, notify, runAction]);

  const beginQuestAutoJourney = useCallback(
    (destinationId: string, label: string, forceReplace = false) => {
      runAction((curSim) => {
        if (isPlayerInSeclusion(curSim.player)) {
          sfxBreakthroughFail();
          notify(SECLUSION_LOCK_MSG);
          return;
        }
        const baseSim = forceReplace ? cancelJourneyAction(curSim).ctx : curSim;
        const res = startJourneyAction(baseSim, destinationId, 'balanced', false);
        if (res.journey) {
          sfxClick();
          commitSim(res.ctx);
          setFocusMapLocationId(destinationId);
          setScrollToNavTrigger((n) => n + 1);
          navigateToRoute({ section: 'world', subTab: 'ban_do' });
          notify(`Đã tự động lên lộ trình: ${res.message}`);
        } else {
          sfxBreakthroughFail();
          setFocusMapLocationId(destinationId);
          setScrollToNavTrigger((n) => n + 1);
          navigateToRoute({ section: 'world', subTab: 'ban_do' });
          notify(res.message || `Chưa thể tự di chuyển tới ${label}.`);
        }
      });
    },
    [commitSim, navigateToRoute, notify, runAction]
  );

  const handleNavigateQuest = useCallback(
    (questId: string) => {
      const curSim = simRef.current;
      if (!curSim) return;
      const qs = curSim.quests.find((q) => q.questId === questId);
      if (!qs) return;
      const resolved = resolveQuestAction(qs, curSim.player, curSim.world, curSim.npcs);
      if (!resolved.feasible) {
        sfxBreakthroughFail();
        notify(resolved.reason ?? 'Chưa thể điều hướng tới mục tiêu nhiệm vụ này.');
        return;
      }
      if (resolved.targetNpcId) setFocusNpcId(resolved.targetNpcId);
      if (resolved.targetRoute.section === 'explore' && resolved.targetRoute.subTab === 'tong_mon') {
        setFocusSectTab('sect');
      }
      if (resolved.requiresTravel && resolved.targetLocationId) {
        if (resolved.routePreview && !resolved.routePreview.reachable) {
          sfxBreakthroughFail();
          setFocusMapLocationId(resolved.targetLocationId);
          setScrollToNavTrigger((n) => n + 1);
          navigateToRoute({ section: 'world', subTab: 'ban_do' });
          notify(resolved.routePreview.reason ?? 'Chưa thể mở đường tới địa điểm nhiệm vụ.');
          return;
        }
        const activeJ = curSim.player.activeJourney;
        if (
          activeJ &&
          (activeJ.status === 'in_progress' || activeJ.status === 'paused') &&
          activeJ.destinationId !== resolved.targetLocationId
        ) {
          setPendingQuestTravel({
            destinationId: resolved.targetLocationId,
            label: LOCATION_MAP[resolved.targetLocationId]?.name ?? resolved.label,
          });
          return;
        }
        if (activeJ?.destinationId === resolved.targetLocationId && activeJ.status === 'in_progress') {
          setFocusMapLocationId(resolved.targetLocationId);
          setScrollToNavTrigger((n) => n + 1);
          navigateToRoute({ section: 'world', subTab: 'ban_do' });
          notify(`Đang trên hành trình tới ${LOCATION_MAP[resolved.targetLocationId]?.name ?? resolved.label}.`);
          return;
        }
        beginQuestAutoJourney(resolved.targetLocationId, resolved.label, false);
        return;
      }
      navigateToRoute(resolved.targetRoute);
      if (resolved.hint) {
        notify(resolved.hint);
      }
    },
    [beginQuestAutoJourney, navigateToRoute, notify]
  );

  const handleSaveToSlot = async (slotId: string, label: string) => {
    const curSim = simRef.current;
    if (!curSim) return;
    await saveGame(buildSaveData(curSim, slotId, label));
    await refreshSaveMetas();
    sfxCraft();
    notify(`Đã lưu vào ${label}.`);
  };

  // Gameplay actions (always read simRef.current inside runAction to prevent stale-closure double spends)
  const handleCultivate = (days: number) => {
    runAction((curSim) => {
      const res = performCultivation(curSim, days);
      if (res.blocked) {
        sfxBreakthroughFail();
        notify(res.message ?? SECLUSION_LOCK_MSG);
        return;
      }
      sfxMeditate();
      commitSim(res.ctx);
      notify(`Tu luyện ${days} ngày: +${res.gained} tu vi.`);
      if (res.triggeredEvent) setActiveEvent(res.triggeredEvent);
    });
  };

  const executeBreakthrough = useCallback(() => {
    runAction((curSim) => {
      const res = attemptBreakthrough(curSim);
      commitSim(res.ctx);
      if (res.status === 'need_tribulation' && res.tribulationCombat) {
        setBreakthroughModalOpen(false);
        sfxAlert();
        openCombat(res.tribulationCombat);
        notify(res.message);
      } else if (res.status === 'need_foundation_choice') {
        sfxAlert();
        setBreakthroughModalOpen(true);
        notify(res.message);
      } else if (res.status === 'success') {
        setBreakthroughModalOpen(false);
        sfxBreakthroughSuccess();
        notify(res.message);
      } else {
        setBreakthroughModalOpen(false);
        sfxBreakthroughFail();
        notify(res.message);
      }
    });
  }, [commitSim, notify, openCombat, runAction]);

  const requestBreakthrough = useCallback(() => {
    runAction((curSim) => {
      const btState = getBreakthroughButtonState(curSim.player, curSim.world);
      if (!btState.basicReady) {
        sfxBreakthroughFail();
        notify(btState.reason ?? 'Chưa đủ điều kiện đột phá.');
        return;
      }
      if (btState.requiresPrepModal) {
        sfxClick();
        setBreakthroughModalOpen(true);
        return;
      }
      const res = attemptBreakthrough(curSim);
      commitSim(res.ctx);
      if (res.status === 'need_tribulation' && res.tribulationCombat) {
        sfxAlert();
        openCombat(res.tribulationCombat);
        notify(res.message);
      } else if (res.status === 'need_foundation_choice') {
        sfxAlert();
        setBreakthroughModalOpen(true);
        notify(res.message);
      } else if (res.status === 'success') {
        sfxBreakthroughSuccess();
        notify(res.message);
      } else {
        sfxBreakthroughFail();
        notify(res.message);
      }
    });
  }, [commitSim, notify, openCombat, runAction]);

  const handleChooseFoundationPath = (pathId: FoundationPathId) => {
    runAction((curSim) => {
      const res = chooseFoundationPathAction(curSim, pathId, { requireMaterials: true });
      if (res.ok) {
        sfxBreakthroughSuccess();
        commitSim(res.ctx);
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
  };

  const handleSelectDaoFortune = (fortuneId: string) => {
    runAction((curSim) => {
      const res = selectDaoFortuneAction(curSim, fortuneId);
      if (res.ok) {
        sfxBreakthroughSuccess();
        commitSim(res.ctx);
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
  };

  const handleApplyTechniqueTalentMod = (techId: string) => {
    runAction((curSim) => {
      const res = applyTechniqueTalentModAction(curSim, techId);
      if (res.ok) {
        sfxCraft();
        commitSim(res.ctx);
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
  };

  const handleActivateDefiance = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat) return;
    const res = activateDefianceAction(curSim, curCombat);
    if (res.ok) {
      sfxAlert();
      commitSim(res.ctx);
      setCombat(res.combat);
    } else {
      sfxBreakthroughFail();
    }
    notify(res.message);
  };

  const handleRest = () => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxHeal();
      commitSim(performHealRest(curSim, 10));
      notify('Tịnh dưỡng 10 ngày, khí huyết và linh lực đã hồi phục.');
    });
  };

  const handleTravel = (locationId: string, method: TravelMethod = 'walk') => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxClick();
      const res = travelToLocation(curSim, locationId, method);
      commitSim(res.ctx);
      notify(res.message);
      if (res.triggeredEvent) setActiveEvent(res.triggeredEvent);
    });
  };

  const handleStartJourney = (destinationId: string, mode: TravelRouteMode = 'balanced') => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxClick();
      const res = startJourneyAction(curSim, destinationId, mode, false);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleStepJourney = () => {
    runAction((curSim) => {
      sfxClick();
      const res = stepJourneyLegAction(curSim);
      commitSim(res.ctx);
      notify(res.message);
      if (res.triggeredEvent) setActiveEvent(res.triggeredEvent);
    });
  };

  const handleAutoRunJourney = () => {
    runAction((curSim) => {
      sfxClick();
      let working = curSim;
      let lastMessage = '';
      let lastEvent: ActiveEventModal | null = null;
      for (let i = 0; i < 20; i++) {
        if (!working.player.activeJourney || working.player.activeJourney.status !== 'in_progress') break;
        const step = stepJourneyLegAction(working);
        working = step.ctx;
        lastMessage = step.message;
        if (step.triggeredEvent) {
          lastEvent = step.triggeredEvent;
          break;
        }
        if (step.stopped || step.completed) break;
      }
      commitSim(working);
      if (lastMessage) notify(lastMessage);
      if (lastEvent) setActiveEvent(lastEvent);
    });
  };

  const handlePauseJourney = () => {
    runAction((curSim) => {
      sfxClick();
      const res = pauseJourneyAction(curSim);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleCancelJourney = () => {
    runAction((curSim) => {
      sfxClick();
      const res = cancelJourneyAction(curSim);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleGather = () => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxCraft();
      const res = gatherAtCurrentLocation(curSim);
      commitSim(res.ctx);
      notify(res.message);
      if (res.ambushEnemyId) {
        sfxAlert();
        openCombat(initEnemyCombat(res.ctx.player, res.ambushEnemyId));
      }
    });
  };

  const handleExplore = () => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxClick();
      const res = exploreCurrentLocation(curSim);
      commitSim(res.ctx);
      notify(res.message);
      if (res.enemyId) {
        sfxAlert();
        openCombat(initEnemyCombat(res.ctx.player, res.enemyId));
      } else if (res.triggeredEvent) {
        setActiveEvent(res.triggeredEvent);
      }
    });
  };

  const handleFightLocal = () => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      const loc = LOCATION_MAP[curSim.world.locationId];
      const enemyId = loc.enemyIds[Math.floor(Math.random() * loc.enemyIds.length)] ?? 'hoa_xa';
      sfxAlert();
      openCombat(initEnemyCombat(curSim.player, enemyId));
    });
  };

  const handleFightBoss = (bossId: string) => {
    runAction((curSim) => {
      const res = startWorldBossCombat(curSim, bossId);
      if (!res.ok || !res.combat) {
        sfxBreakthroughFail();
        notify(res.message);
        return;
      }
      sfxAlert();
      notify(res.message);
      openCombat(res.combat);
    });
  };

  const handleCraft = (recipe: RecipeDef, options?: { usePurifiedHerb?: boolean }) => {
    runAction((curSim) => {
      const res = craftRecipe(curSim, recipe, options);
      if (res.success) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSynthesize = (recipeId: string) => {
    runAction((curSim) => {
      const res = synthesizeRecipeAction(curSim, recipeId);
      if (res.ok && res.success) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSalvageInventoryItem = (itemId: string, qty = 1) => {
    runAction((curSim) => {
      const res = salvageInventoryItemSimAction(curSim, itemId, qty);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleChallengeRoamingBoss = (bossId: string) => {
    runAction((curSim) => {
      const res = startRoamingBossCombatAction(curSim, bossId);
      if (!res.ok || !res.combat) {
        sfxBreakthroughFail();
        notify(res.message);
        return;
      }
      sfxAlert();
      commitSim(res.ctx);
      notify(res.message);
      openCombat(res.combat);
    });
  };

  const handleRestInn = (days: number) => {
    runAction((curSim) => {
      const res = restAtInnAction(curSim, days);
      if (res.ok) sfxHeal();
      else sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleBuyInnItem = (itemId: string) => {
    runAction((curSim) => {
      const res = buyFromInnShopAction(curSim, itemId, 1);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleInquireInnRumor = (tier: InnRumorTier) => {
    runAction((curSim) => {
      const res = inquireInnRumorAction(curSim, tier);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleRepairTeleportRoute = (routeId: string) => {
    runAction((curSim) => {
      const res = repairTeleportRouteAction(curSim, routeId);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleUseItem = (itemId: string, chosenQuality?: ItemQuality) => {
    runAction((curSim) => {
      const res = useInventoryItem(curSim, itemId, chosenQuality);
      if (res.ok) sfxHeal();
      else sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleBuyItem = (itemId: string, customPrice?: number) => {
    runAction((curSim) => {
      const res = buyItem(curSim, itemId, customPrice);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSellItem = (itemId: string, qty: number) => {
    runAction((curSim) => {
      const res = sellItem(curSim, itemId, qty);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleToggleBeast = (uid: string) => {
    runAction((curSim) => {
      sfxClick();
      commitSim({ ...curSim, player: toggleActiveBeast(curSim.player, uid) });
      notify('Đã cập nhật linh thú xuất chiến.');
    });
  };

  const toSave = (ctx: SimContext): GameSaveData => buildSaveData(ctx, AUTO_SAVE_ID, 'Tự động lưu');
  const fromSave = (data: GameSaveData): SimContext => ({
    player: data.player,
    world: data.world,
    npcs: data.npcs,
    quests: data.quests,
    logs: data.logs,
    gameOverReason: data.gameOverReason ?? null,
    endingType: data.endingType ?? null,
    endingId: data.endingId ?? null,
    endingSummary: data.endingSummary,
  });

  const handleCareBeast = (uid: string, action: 'feed_herb' | 'feed_core' | 'train' | 'heal' | 'toggle_role') => {
    runAction((curSim) => {
      const res = careForBeastAction(curSim, uid, action);
      if (res.ok) sfxHeal();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleEvolveBeast = (uid: string) => {
    runAction((curSim) => {
      const res = evolveBeast(toSave(curSim), uid);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleReleaseBeast = (uid: string) => {
    runAction((curSim) => {
      const res = releaseBeast(toSave(curSim), uid);
      if (res.ok) sfxClick();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleAddCustomBeastSkill = (uid: string, input: CustomBeastSkillInput) => {
    runAction((curSim) => {
      const res = addCustomBeastSkillAction(curSim.player, uid, input);
      if (res.ok) {
        sfxBreakthroughSuccess();
        commitSim({ ...curSim, player: res.player });
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
  };

  const handleRemoveCustomBeastSkill = (uid: string, skillId: string) => {
    runAction((curSim) => {
      const res = removeCustomBeastSkillAction(curSim.player, uid, skillId);
      if (res.ok) {
        sfxClick();
        commitSim({ ...curSim, player: res.player });
      }
      notify(res.message);
    });
  };

  const handleSwitchTechnique = (techId: string) => {
    runAction((curSim) => {
      sfxMeditate();
      commitSim({ ...curSim, player: switchActiveTechnique(curSim.player, techId) });
      notify('Đã chuyển đổi công pháp chủ tu.');
    });
  };

  const handleFuseTechnique = (recipeId: string, autoEquip = false) => {
    runAction((curSim) => {
      const res = fuseTechniqueAction(curSim, recipeId, autoEquip);
      if (res.ok) {
        sfxBreakthroughSuccess();
        commitSim(res.ctx);
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
  };

  const handleNpcInteract = (npcId: string, action: 'talk' | 'gift' | 'dao_discussion') => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxClick();
      const res = interactNpc(curSim, npcId, action);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleDialogueChoice = (dialogueId: string, nodeId: string, choiceId: string, activeNpcId?: string) => {
    let outcome: { ok: boolean; nextNodeId?: string } = { ok: false };
    runAction((curSim) => {
      const res = executeDialogueChoiceAction(curSim, dialogueId, nodeId, choiceId, activeNpcId);
      outcome = { ok: res.ok, nextNodeId: res.nextNodeId };
      if (res.ok) {
        sfxClick();
        commitSim(res.ctx);
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
    return outcome;
  };

  const handleConfessRomance = (npcId: string) => {
    runAction((curSim) => {
      const res = confessRomanceAction(curSim, npcId);
      if (res.accepted) sfxBreakthroughSuccess();
      else sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleBreakRomance = (npcId: string) => {
    runAction((curSim) => {
      const res = breakRomanceAction(curSim, npcId);
      sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleBetrayNpc = (npcId: string, reason: string) => {
    runAction((curSim) => {
      const res = betrayNpcNarrativeAction(curSim, npcId, reason);
      sfxAlert();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleTriggerEnding = (endingId: EndingId) => {
    runAction((curSim) => {
      const res = triggerEndingAction(curSim, endingId);
      if (res.ok) {
        sfxBreakthroughSuccess();
        commitSim(res.ctx);
        setScreen('GAME_OVER');
      } else {
        sfxBreakthroughFail();
      }
      notify(res.message);
    });
  };

  const handleBuyFromNpc = (npcId: string, itemId: string, qty = 1) => {
    runAction((curSim) => {
      const res = buyFromNpc(curSim, npcId, itemId, qty);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleFightNpc = (npcId: string, isSpar: boolean) => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      const res = startNpcCombat(curSim, npcId, isSpar);
      if (!res.ok || !res.combat) {
        notify(res.message ?? 'Không thể khiêu chiến tu sĩ này.');
        return;
      }
      sfxAlert();
      openCombat(res.combat);
    });
  };

  // Combat action handlers (strict turn & finished guards)
  const handleCombatSkill = (skill: SkillDef, targetId?: string) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(
      curCombat,
      curSim.player,
      {
        kind: 'skill',
        skill,
        targetId,
      },
      curSim.world.day
    );
    if (res.combat === curCombat) return;
    if (res.combat.finished && res.combat.result === 'win') sfxBreakthroughSuccess();
    else if (combatMinimizedRef.current) {
      if (skill.type === 'heal') sfxHeal();
      else sfxAttack(skill.powerMult >= 1.5);
    }
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCombatBasicAttack = (targetId?: string) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, {
      kind: 'basic_attack',
      targetId,
    });
    if (res.combat === curCombat) return;
    if (res.combat.finished && res.combat.result === 'win') sfxBreakthroughSuccess();
    else if (combatMinimizedRef.current) sfxAttack(false);
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCombatDefend = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, { kind: 'defend' });
    if (res.combat === curCombat) return;
    if (combatMinimizedRef.current) sfxClick();
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCombatCounter = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, { kind: 'counter' });
    if (res.combat === curCombat) return;
    if (combatMinimizedRef.current) sfxClick();
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCombatCleanse = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, { kind: 'cleanse' });
    if (res.combat === curCombat) return;
    if (combatMinimizedRef.current) sfxHeal();
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleSelectEnemyTarget = (targetId: string) => {
    const curCombat = combatRef.current;
    if (!curCombat || curCombat.finished) return;
    const next = selectEnemyTargetAction(curCombat, targetId);
    if (next !== curCombat) {
      combatRef.current = next;
      setCombat(next);
    }
  };

  const handleCombatItem = (itemId: string) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, { kind: 'item', itemId });
    if (res.combat === curCombat) return;
    if (res.combat.finished && res.combat.result === 'win') sfxBreakthroughSuccess();
    else if (combatMinimizedRef.current) sfxHeal();
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCombatFlee = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, { kind: 'flee' });
    if (res.combat === curCombat) return;
    sfxClick();
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCombatSurrender = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished || !curCombat.isPlayerTurn) return;
    clearEnemyTurnTimer();
    const res = executePlayerCombatAction(curCombat, curSim.player, { kind: 'surrender' });
    if (res.combat === curCombat) return;
    sfxBreakthroughFail();
    applyCombatTransition(curSim, res.player, res.combat);
  };

  // Phase 5B companion combat handlers
  const handleSummonCompanion = (beastUid: string) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished) return;
    clearEnemyTurnTimer();
    const res = summonCompanionAction(curCombat, curSim.player, beastUid, curSim.world);
    if (!res.ok) {
      sfxBreakthroughFail();
      notify(res.message);
      return;
    }
    sfxHeal();
    notify(res.message);
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleRecallCompanion = (beastUid: string) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished) return;
    clearEnemyTurnTimer();
    const res = recallCompanionAction(curCombat, curSim.player, beastUid);
    if (!res.ok) {
      sfxBreakthroughFail();
      notify(res.message);
      return;
    }
    sfxClick();
    notify(res.message);
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleCompanionAction = (action: CompanionAction) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished) return;
    clearEnemyTurnTimer();
    const res = executeCompanionAction(curCombat, curSim.player, action, curSim.world);
    if (!res.ok) {
      if (res.message) notify(res.message);
      return;
    }
    if (res.combat.finished && res.combat.result === 'win') sfxBreakthroughSuccess();
    else if (combatMinimizedRef.current) {
      if (action.kind === 'attack' || action.kind === 'skill') sfxAttack(false);
      else sfxClick();
    }
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleComboAttack = (beastUid: string) => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished) return;
    clearEnemyTurnTimer();
    const res = executeComboAction(curCombat, curSim.player, beastUid, curSim.world);
    if (!res.ok) {
      sfxBreakthroughFail();
      if (res.message) notify(res.message);
      return;
    }
    if (res.combat.finished && res.combat.result === 'win') sfxBreakthroughSuccess();
    else if (combatMinimizedRef.current) sfxAttack(true);
    if (res.message) notify(res.message);
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleAutoCompanionTurn = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat || curCombat.finished) return;
    clearEnemyTurnTimer();
    const res = autoPlayCompanionTurnAction(curCombat, curSim.player, curSim.world);
    if (!res.ok) {
      if (res.message) notify(res.message);
      return;
    }
    if (res.combat.finished && res.combat.result === 'win') sfxBreakthroughSuccess();
    else if (combatMinimizedRef.current) {
      if (res.combat.lastHit?.target === 'enemy') sfxAttack(false);
      else sfxClick();
    }
    applyCombatTransition(curSim, res.player, res.combat);
  };

  const handleToggleCompanionMode = (mode: 'manual' | 'auto') => {
    const curCombat = combatRef.current;
    if (!curCombat || curCombat.finished) return;
    sfxClick();
    const next = setCompanionControlModeAction(curCombat, mode);
    combatRef.current = next;
    setCombat(next);
  };

  const handleToggleAutoBattle = (enabled: boolean) => {
    const curCombat = combatRef.current;
    if (!curCombat || curCombat.finished) return;
    if (!enabled) clearEnemyTurnTimer();
    sfxClick();
    setAutoBattlePref(enabled);
    autoBattlePrefRef.current = enabled;
    const next = setAutoBattleModeAction(curCombat, enabled);
    combatRef.current = next;
    setCombat(next);
    notify(enabled ? 'Đã bật tự đánh (Chủ nhân & Linh thú).' : 'Đã tắt tự đánh — chuyển về thủ công.');
  };

  const handleCloseCombat = () => {
    const curSim = simRef.current;
    const curCombat = combatRef.current;
    if (!curSim || !curCombat) return;
    clearEnemyTurnTimer();
    let nextCtx = curSim;
    if (!curCombat.finalized) {
      nextCtx = finalizeCombatOutcome(curSim, curCombat);
      commitSim(nextCtx);
    }
    if (curCombat.isTribulation && curCombat.result === 'win') {
      sfxBreakthroughSuccess();
      notify('Độ kiếp thành công! Cảnh giới đại tiến!');
    }
    openCombat(null);
  };

  const handleResolveEvent = (choiceId: string) => {
    runAction((curSim) => {
      if (!activeEvent) return;
      sfxClick();
      const res = resolveEventChoice(curSim, activeEvent, choiceId);
      setActiveEvent(null);
      commitSim(res.ctx);
      notify(res.message);
      if (res.startEnemyId) {
        sfxAlert();
        openCombat(initEnemyCombat(res.ctx.player, res.startEnemyId));
      }
    });
  };

  // Sect / Faction handlers
  const handleJoinSect = (sectId: string) => {
    runAction((curSim) => {
      const res = joinSect(curSim, sectId);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleLeaveSect = (mode: 'peaceful' | 'defection') => {
    runAction((curSim) => {
      const res = leaveSect(curSim, mode);
      if (res.ok) sfxAlert();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSectMission = () => {
    runAction((curSim) => {
      if (isPlayerInSeclusion(curSim.player)) {
        sfxBreakthroughFail();
        notify(SECLUSION_LOCK_MSG);
        return;
      }
      sfxCraft();
      const res = doSectMission(curSim);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handlePromoteSect = () => {
    runAction((curSim) => {
      const res = promoteSectRank(curSim);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleBuySectItem = (itemId: string) => {
    runAction((curSim) => {
      const res = buySectItem(curSim, itemId);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleFoundFaction = (name: string) => {
    runAction((curSim) => {
      sfxBreakthroughSuccess();
      const res = foundFaction(curSim, name);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleRecruitDisciple = () => {
    runAction((curSim) => {
      sfxClick();
      const res = recruitDisciple(curSim);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleChangeDiscipleTask = (uid: string, task: DiscipleTask) => {
    runAction((curSim) => {
      const res = assignDiscipleTask(toSave(curSim), uid, task);
      if (res.ok) sfxClick();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleCareDisciple = (uid: string, action: 'gift' | 'guide' | 'heal') => {
    runAction((curSim) => {
      const res = careDisciple(toSave(curSim), uid, action);
      if (res.ok) sfxHeal();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleDismissDisciple = (uid: string) => {
    runAction((curSim) => {
      const res = dismissDisciple(toSave(curSim), uid);
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleUpgradeFaction = () => {
    runAction((curSim) => {
      const res = upgradePlayerFaction(toSave(curSim));
      if (res.ok) sfxBreakthroughSuccess();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleInteractFaction = (
    factionId: string,
    action: 'donate' | 'befriend' | 'provoke' | 'ally' | 'break_ally'
  ) => {
    runAction((curSim) => {
      const res = interactWithFactionAction(curSim, factionId, action);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handlePlaceBid = (lotId: string, amount: number) => {
    runAction((curSim) => {
      const res = placeAuctionBid(toSave(curSim), lotId, amount);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleSettleAuction = () => {
    runAction((curSim) => {
      const res = settleAuctionNow(toSave(curSim));
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleStartAuctionNow = () => {
    runAction((curSim) => {
      const res = startAuctionNow(toSave(curSim));
      if (res.ok) sfxAlert();
      else sfxBreakthroughFail();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleDeclareWar = (attackerId: string, defenderId: string, cause: string) => {
    runAction((curSim) => {
      const res = declareFactionWar(toSave(curSim), attackerId, defenderId, cause);
      if (res.ok) sfxAlert();
      else sfxBreakthroughFail();
      commitSim(fromSave(res.save));
      notify(res.message);
    });
  };

  const handleParticipateWar = (warId: string, sideFactionId: string, mode: 'skirmish' | 'supply' | 'mediate') => {
    runAction((curSim) => {
      const res = participateInWarAction(curSim, warId, sideFactionId, mode);
      if (res.ok) sfxAttack(mode === 'skirmish');
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleClaimQuest = (questId: string) => {
    runAction((curSim) => {
      sfxBreakthroughSuccess();
      const res = claimQuestReward(curSim, questId);
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleAcceptQuest = (questId: string) => {
    runAction((curSim) => {
      const res = acceptQuestAction(curSim, questId);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleTrackQuest = (questId: string | null) => {
    runAction((curSim) => {
      sfxClick();
      const next = setTrackedQuestAction(curSim, questId);
      commitSim(next);
      notify(questId ? 'Đã ghim nhiệm vụ theo dõi trên trang Tổng quan.' : 'Đã bỏ ghim nhiệm vụ theo dõi.');
    });
  };

  const handleTogglePauseMainStory = (paused: boolean) => {
    runAction((curSim) => {
      sfxClick();
      const next = toggleMainStoryPausedAction(curSim, paused);
      commitSim(next);
      notify(paused ? 'Đã tạm hoãn tự động kích hoạt cốt truyện chính.' : 'Đã tiếp tục tuyến cốt truyện chính.');
    });
  };

  // Phase 4 handlers
  const handleAcquireCave = (templateId: string, mode: 'rent' | 'buy') => {
    runAction((curSim) => {
      const res = acquireOrMoveCaveAction(curSim, templateId, mode);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleUpgradeCaveGrade = () => {
    runAction((curSim) => {
      const res = upgradeCaveGradeAction(curSim);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handlePayArrears = () => {
    runAction((curSim) => {
      const res = payCaveArrearsAction(curSim);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleRepelCaveAttack = () => {
    runAction((curSim) => {
      const res = repelCaveAttackAction(curSim);
      if (res.ok) sfxAttack(true);
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleStartCaveBuilding = (buildingId: CaveBuildingId) => {
    runAction((curSim) => {
      const res = startCaveBuildingAction(curSim, buildingId);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handlePlantSeed = (plotIndex: number, seedItemId: string) => {
    runAction((curSim) => {
      const res = plantHerbSeedAction(curSim, plotIndex, seedItemId);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleCarePlot = (plotIndex: number, action: 'water' | 'fertilize' | 'treat_pest') => {
    runAction((curSim) => {
      const res = careHerbPlotAction(curSim, plotIndex, action);
      if (res.ok) sfxHeal();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleHarvestPlot = (plotIndex: number) => {
    runAction((curSim) => {
      const res = harvestHerbPlotAction(curSim, plotIndex);
      if (res.ok) sfxBreakthroughSuccess();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleStartSeclusion = (mode: SeclusionMode, plannedDays: number, spendStonesPerDay: number) => {
    runAction((curSim) => {
      const res = startSeclusionAction(curSim, mode, plannedDays, spendStonesPerDay);
      if (res.ok) sfxMeditate();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleStepSeclusion = (days: number) => {
    runAction((curSim) => {
      const res = stepSeclusionAction(curSim, days);
      if (res.ok) sfxMeditate();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleCancelSeclusion = () => {
    runAction((curSim) => {
      const res = cancelSeclusionAction(curSim);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleEquipForged = (uid: string) => {
    runAction((curSim) => {
      const res = equipForgedAction(curSim, uid);
      if (res.ok) sfxClick();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleUnequipForged = (slot: EquipSlot) => {
    runAction((curSim) => {
      sfxClick();
      commitSim(unequipForgedAction(curSim, slot), { detectLoot: false });
      notify('Đã tháo pháp bảo rèn đúc.');
    });
  };

  const handleRepairForged = (uid: string) => {
    runAction((curSim) => {
      const res = repairForgedAction(curSim, uid);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleSalvageForged = (uid: string) => {
    runAction((curSim) => {
      const res = salvageForgedAction(curSim, uid);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  // Phase 5A 12-slot equipment & technique role handlers
  const handleEquipSlot = (itemId: string, slot: EquipSlot) => {
    runAction((curSim) => {
      const res = equipItemToSlotAction(curSim, itemId, slot);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleUnequipSlot = (slot: EquipSlot) => {
    runAction((curSim) => {
      const res = unequipItemFromSlotAction(curSim, slot);
      if (res.ok) sfxClick();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleEnhanceSlot = (slot: EquipSlot) => {
    runAction((curSim) => {
      const res = enhanceEquippedSlotAction(curSim, slot);
      if (res.success) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleRefineSlot = (slot: EquipSlot) => {
    runAction((curSim) => {
      const res = refineEquippedSlotAction(curSim, slot);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSocketStone = (slot: EquipSlot, stoneItemId: string) => {
    runAction((curSim) => {
      const res = socketStoneAction(curSim, slot, stoneItemId);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleUnsocketStone = (slot: EquipSlot) => {
    runAction((curSim) => {
      const res = unsocketStoneAction(curSim, slot);
      if (res.ok) sfxClick();
      else sfxBreakthroughFail();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleAppraiseSlot = (slot: EquipSlot) => {
    runAction((curSim) => {
      const res = appraiseEquippedSlotAction(curSim, slot);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleRepairSlot = (slot: EquipSlot) => {
    runAction((curSim) => {
      const res = repairEquippedSlotAction(curSim, slot);
      if (res.ok) sfxCraft();
      else sfxBreakthroughFail();
      commitSim(res.ctx, { detectLoot: false });
      notify(res.message);
    });
  };

  const handleToggleSecondaryTechnique = (techId: string) => {
    runAction((curSim) => {
      const res = toggleSecondaryTechniqueAction(curSim, techId);
      if (res.ok) sfxMeditate();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSetSecretArt = (techId: string | null) => {
    runAction((curSim) => {
      const res = setActiveSecretArtAction(curSim, techId);
      if (res.ok) sfxMeditate();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleSelectFurnace = (itemId: string) => {
    runAction((curSim) => {
      const res = selectFurnaceAction(curSim, itemId);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleDeployFormation = (typeId: FormationTypeId, scope: FormationScope) => {
    runAction((curSim) => {
      const res = deployFormationWrapperAction(curSim, typeId, scope);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleMaintainFormation = (uid: string) => {
    runAction((curSim) => {
      const res = maintainFormationWrapperAction(curSim, uid);
      if (res.ok) sfxHeal();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleDismantleFormation = (uid: string) => {
    runAction((curSim) => {
      const res = dismantleFormationWrapperAction(curSim, uid);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleEnterSecretRealm = (realmId: string) => {
    runAction((curSim) => {
      const res = enterSecretRealmAction(curSim, realmId);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleExploreSecretRealmFloor = () => {
    runAction((curSim) => {
      const res = exploreSecretRealmFloorAction(curSim);
      commitSim(res.ctx);
      notify(res.message);
      if (res.startEnemyId) {
        sfxAlert();
        openCombat(initEnemyCombat(res.ctx.player, res.startEnemyId));
      } else if (res.ok) {
        sfxClick();
      }
    });
  };

  const handleResolveSecretRealmEncounter = (choiceId: string) => {
    runAction((curSim) => {
      const res = resolveSecretRealmEncounterAction(curSim, choiceId);
      commitSim(res.ctx);
      notify(res.message);
      if (res.startEnemyId) {
        sfxAlert();
        openCombat(initEnemyCombat(res.ctx.player, res.startEnemyId));
      } else if (res.startNpcId) {
        const targetNpc = res.ctx.npcs.find((n) => n.id === res.startNpcId);
        if (targetNpc) {
          sfxAlert();
          openCombat(initNpcCombat(res.ctx.player, targetNpc, false));
        }
      } else if (res.ok) {
        sfxClick();
      }
    });
  };

  const handleAdvanceSecretRealmFloor = () => {
    runAction((curSim) => {
      const res = advanceSecretRealmFloorAction(curSim);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleRetreatSecretRealm = () => {
    runAction((curSim) => {
      const res = retreatSecretRealmAction(curSim);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleRestInsideSecretRealm = () => {
    runAction((curSim) => {
      const res = restInsideSecretRealmAction(curSim);
      if (res.ok) sfxHeal();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleInspectLocationSecrets = (mode: LocationInspectMode) => {
    runAction((curSim) => {
      const res = inspectLocationSecretsAction(curSim, mode);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleResolveLocationSecretNode = (
    nodeId: string,
    approach: 'deduce' | 'element' | 'item' | 'force'
  ) => {
    runAction((curSim) => {
      const res = resolveLocationSecretNodeAction(curSim, nodeId, approach);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleResolveStage12Inheritance = (inheritanceId: string, decision: 'accept' | 'decline') => {
    runAction((curSim) => {
      const res = resolveStage12InheritanceAction(curSim, inheritanceId, decision);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleExploreRuin = (ruinId: string) => {
    runAction((curSim) => {
      const res = exploreRuinAction(curSim, ruinId);
      if (res.ok) sfxClick();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleAttemptRuinPuzzle = (ruinId: string, useAltItem: boolean) => {
    runAction((curSim) => {
      const res = attemptRuinPuzzleAction(curSim, ruinId, useAltItem);
      if (res.solved) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleChallengeRuinGuardian = (ruinId: string) => {
    runAction((curSim) => {
      const res = challengeRuinGuardianAction(curSim, ruinId);
      if (!res.ok || !res.enemyId) {
        sfxBreakthroughFail();
        notify(res.message);
        return;
      }
      sfxAlert();
      openCombat(initEnemyCombat(curSim.player, res.enemyId));
    });
  };

  const handleClaimRuinInheritance = (ruinId: string) => {
    runAction((curSim) => {
      const res = claimRuinInheritanceAction(curSim, ruinId);
      if (res.ok) sfxBreakthroughSuccess();
      else sfxBreakthroughFail();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  const handleResolveHeartDemon = (choiceId: string) => {
    runAction((curSim) => {
      const res = resolveHeartDemonAction(curSim, choiceId);
      if (res.ok) sfxBreakthroughSuccess();
      commitSim(res.ctx);
      notify(res.message);
    });
  };

  // Screen routing
  if (screen === 'TITLE') {
    return (
      <>
        <TitleScreen
          hasAutoSave={hasAutoSave}
          latestMeta={latestMeta}
          muted={muted}
          onToggleMute={handleToggleMute}
          onNewGame={() => setScreen('CREATOR')}
          onContinue={handleContinueAutoSave}
          onOpenLoad={() => setSaveModalOpen(true)}
        />
        <SaveLoadModal
          open={saveModalOpen}
          canSaveCurrent={false}
          onClose={() => setSaveModalOpen(false)}
          onLoadData={handleLoadSaveData}
          onNotify={notify}
        />
      </>
    );
  }

  if (screen === 'CREATOR') {
    return <CharacterCreator onBack={() => setScreen('TITLE')} onStart={handleStartNew} />;
  }

  if (!sim) return null;

  const currentLoc = LOCATION_MAP[sim.world.locationId];
  const claimableCount = sim.quests.filter((q) => q.status === 'completed').length;
  const activeSectionCfg = NAV_SECTION_MAP[navRoute.section];
  const activeSubTabCfg = activeSectionCfg.subTabs.find((s) => s.id === navRoute.subTab);

  const navBadges: Partial<Record<NavSectionId, number | string>> = {
    explore: claimableCount > 0 ? claimableCount : undefined,
    combat: combat ? '!' : undefined,
  };

  const inventorySubTab: 'equip' | 'bag' | 'beasts' =
    navRoute.subTab === 'trang_bi' ? 'equip' : navRoute.subTab === 'linh_thu' ? 'beasts' : 'bag';

  const handleRequestGoHome = () => {
    if (combat && !combat.finished) {
      setConfirmExitOpen(true);
      return;
    }
    const curSim = simRef.current;
    if (curSim?.world.worldTime?.running) {
      const now = Date.now();
      const synced = syncWorldTime(curSim, now, {
        combat: combatRef.current,
        activeEvent: activeEventRef.current,
      });
      commitSim(synced.ctx);
      const snap = buildSaveData(synced.ctx, AUTO_SAVE_ID, 'Tự động lưu');
      autosaveRef.current?.flushSync(snap);
      flushAutoSaveHonest(snap);
    }
    loadSessionEpochRef.current += 1;
    worldTimeSyncingRef.current = false;
    refreshSaveMetas();
    setScreen('TITLE');
  };

  const activeBlockerReason = resolveWorldTimeBlocker(sim, {
    combat,
    activeEvent,
  });
  const worldTimeBlockedMessage = activeBlockerReason ? getBlockerMessage(activeBlockerReason) : null;
  const worldTimeDisplay = projectWorldTimeDisplay(
    sim.world.day,
    sim.world.worldTime,
    clockNowMs,
    Boolean(activeBlockerReason)
  );

  const subNavItems = activeSectionCfg.subTabs.map((sub) => {
    if (sub.id === 'nhiem_vu' && claimableCount > 0) {
      return { id: sub.id, label: sub.label, count: claimableCount };
    }
    if (sub.id === 'tui_do') {
      return { id: sub.id, label: sub.label, count: sim.player.inventory.length };
    }
    if (sub.id === 'linh_thu' || sub.id === 'linh_thu_chien') {
      return { id: sub.id, label: sub.label, count: sim.player.beasts.length };
    }
    return { id: sub.id, label: sub.label };
  });

  const previousSectionLabel =
    previousRoute && !isSameRoute(previousRoute, navRoute)
      ? NAV_SECTION_MAP[previousRoute.section].label
      : undefined;

  return (
    <>
      <MainLayout
        activeSection={navRoute.section}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={handleToggleSidebar}
        onSelectSection={(sec) => navigateToRoute({ section: sec })}
        badges={navBadges}
        header={
          <CharacterStatusBar
            playerName={sim.player.name}
            realmIndex={sim.player.realmIndex}
            stage={sim.player.stage}
            cultivationProgress={getCultivationProgressSummary(sim.player)}
            hp={sim.player.stats.hp}
            maxHp={sim.player.stats.maxHp}
            mp={sim.player.stats.mp}
            maxMp={sim.player.stats.maxMp}
            spiritStones={sim.player.spiritStones}
            dateLabel={formatFullNumericDate(worldTimeDisplay.day)}
            dateTooltip={formatDate(worldTimeDisplay.day)}
            worldClockText={worldTimeDisplay.clockText}
            worldTimeRunning={worldTimeDisplay.running}
            worldTimeSpeed={worldTimeDisplay.speedMultiplier}
            worldTimeBlockedMessage={worldTimeBlockedMessage}
            onToggleWorldTime={handleToggleWorldTime}
            onChangeWorldTimeSpeed={handleChangeWorldTimeSpeed}
            onAdvanceOneDay={handleAdvanceOneDay}
            locationName={currentLoc.name}
            muted={muted}
            hasMinimizedCombat={Boolean(combat && combatMinimized)}
            onResumeCombat={() => setCombatMinimized(false)}
            onOpenSave={() => setSaveModalOpen(true)}
            onToggleMute={handleToggleMute}
            onGoHome={handleRequestGoHome}
          />
        }
      >
        <ActiveActivityBanner
          activity={sim.player.activeActivity}
          currentDay={sim.world.day}
          onCancel={handleCancelActivity}
        />

        {navRoute.section !== 'overview' && (
          <div className="space-y-3">
            <SectionHeader
              title={activeSectionCfg.label}
              description={activeSubTabCfg?.description ?? activeSectionCfg.description}
              backLabel={previousSectionLabel}
              onBack={
                previousRoute && previousSectionLabel
                  ? () => navigateToRoute(previousRoute)
                  : undefined
              }
            />
            {subNavItems.length > 0 && (
              <SubNavigation
                items={subNavItems}
                activeId={navRoute.subTab ?? activeSectionCfg.defaultSubTab ?? ''}
                onSelect={(id) =>
                  navigateToRoute({ section: navRoute.section, subTab: id as SubTabId })
                }
                ariaLabel={`Tab con ${activeSectionCfg.label}`}
              />
            )}
          </div>
        )}

        {/* Section 1: TỔNG QUAN */}
        {navRoute.section === 'overview' && (
          <OverviewPanel
            player={sim.player}
            world={sim.world}
            logs={sim.logs}
            quests={sim.quests}
            onCultivateQuick={handleCultivate}
            onBreakthrough={requestBreakthrough}
            onGather={handleGather}
            onExplore={handleExplore}
            onFightLocal={handleFightLocal}
            onRest={handleRest}
            onNavigate={navigateByLegacyTab}
            onClaimQuest={handleClaimQuest}
            onNavigateQuest={handleNavigateQuest}
          />
        )}

        {/* Section 2: NHÂN VẬT */}
        {navRoute.section === 'character' && (
          <>
            {navRoute.subTab === 'tu_luyen' && (
              <CultivationPanel
                player={sim.player}
                world={sim.world}
                onCultivate={handleCultivate}
                onBreakthrough={requestBreakthrough}
                onSwitchTechnique={handleSwitchTechnique}
                onToggleSecondaryTechnique={handleToggleSecondaryTechnique}
                onSetSecretArt={handleSetSecretArt}
                onChooseFoundationPath={handleChooseFoundationPath}
                onSelectDaoFortune={handleSelectDaoFortune}
                onApplyTechniqueTalentMod={handleApplyTechniqueTalentMod}
                onFuseTechnique={handleFuseTechnique}
                onOpenCave={() => navigateToRoute({ section: 'world', subTab: 'dong_phu' })}
              />
            )}
            {navRoute.subTab === 'dao_tam' && (
              <KarmaSensePanel player={sim.player} world={sim.world} />
            )}
            {(navRoute.subTab === 'tui_do' ||
              navRoute.subTab === 'trang_bi' ||
              navRoute.subTab === 'linh_thu') && (
              <InventoryPanel
                player={sim.player}
                world={sim.world}
                controlledSubTab={inventorySubTab}
                hideSubTabs
                onSubTabChange={(next) => {
                  const mapped: SubTabId =
                    next === 'equip' ? 'trang_bi' : next === 'beasts' ? 'linh_thu' : 'tui_do';
                  navigateToRoute({ section: 'character', subTab: mapped });
                }}
                onUseItem={handleUseItem}
                onSellItem={handleSellItem}
                onToggleBeast={handleToggleBeast}
                onCareBeast={handleCareBeast}
                onEvolveBeast={handleEvolveBeast}
                onReleaseBeast={handleReleaseBeast}
                onAddCustomBeastSkill={handleAddCustomBeastSkill}
                onRemoveCustomBeastSkill={handleRemoveCustomBeastSkill}
                onEquipForged={handleEquipForged}
                onUnequipForged={handleUnequipForged}
                onRepairForged={handleRepairForged}
                onSalvageForged={handleSalvageForged}
                onEquipSlot={handleEquipSlot}
                onUnequipSlot={handleUnequipSlot}
                onEnhanceSlot={handleEnhanceSlot}
                onRefineSlot={handleRefineSlot}
                onSocketStone={handleSocketStone}
                onUnsocketStone={handleUnsocketStone}
                onAppraiseSlot={handleAppraiseSlot}
                onRepairSlot={handleRepairSlot}
                onToggleAutoEquip={handleToggleAutoEquip}
                onAutoEquipAll={handleAutoEquipAll}
              />
            )}
            {navRoute.subTab === 'che_tao' && (
              <CraftingPanel
                player={sim.player}
                onCraft={handleCraft}
                onSelectFurnace={handleSelectFurnace}
                onDeployFormation={handleDeployFormation}
                onMaintainFormation={handleMaintainFormation}
                onDismantleFormation={handleDismantleFormation}
                onSynthesize={handleSynthesize}
                onSalvageItem={handleSalvageInventoryItem}
              />
            )}
          </>
        )}

        {/* Section 3: THẾ GIỚI */}
        {navRoute.section === 'world' && (
          <>
            {navRoute.subTab === 'ban_do' && (
              <WorldMapPanel
                player={sim.player}
                world={sim.world}
                npcs={sim.npcs}
                onTravel={handleTravel}
                onGather={handleGather}
                onExplore={handleExplore}
                onFightLocal={handleFightLocal}
                onFightBoss={handleFightBoss}
                onBuyItem={(id) => handleBuyItem(id)}
                onSelectNpcTab={() => navigateToRoute({ section: 'explore', subTab: 'npc' })}
                onStartJourney={handleStartJourney}
                onStepJourney={handleStepJourney}
                onAutoRunJourney={handleAutoRunJourney}
                onPauseJourney={handlePauseJourney}
                onCancelJourney={handleCancelJourney}
                focusLocationId={focusMapLocationId}
                scrollToNavTrigger={scrollToNavTrigger}
                onChallengeRoamingBoss={handleChallengeRoamingBoss}
                onRestInn={handleRestInn}
                onBuyInnItem={handleBuyInnItem}
                onInquireInnRumor={handleInquireInnRumor}
                onRepairTeleportRoute={handleRepairTeleportRoute}
                onInspectLocationSecrets={handleInspectLocationSecrets}
                onResolveLocationSecretNode={handleResolveLocationSecretNode}
                onOpenSecretRealmTab={() => navigateToRoute({ section: 'world', subTab: 'bi_canh' })}
              />
            )}
            {navRoute.subTab === 'dong_phu' && (
              <CavePanel
                player={sim.player}
                world={sim.world}
                onAcquireCave={handleAcquireCave}
                onUpgradeCaveGrade={handleUpgradeCaveGrade}
                onPayArrears={handlePayArrears}
                onRepelAttack={handleRepelCaveAttack}
                onStartBuilding={handleStartCaveBuilding}
                onPlantSeed={handlePlantSeed}
                onCarePlot={handleCarePlot}
                onHarvestPlot={handleHarvestPlot}
                onStartSeclusion={handleStartSeclusion}
                onStepSeclusion={handleStepSeclusion}
                onCancelSeclusion={handleCancelSeclusion}
              />
            )}
            {navRoute.subTab === 'bi_canh' && (
              <SecretRealmPanel
                player={sim.player}
                world={sim.world}
                npcs={sim.npcs}
                onEnterRealm={handleEnterSecretRealm}
                onExploreFloor={handleExploreSecretRealmFloor}
                onResolveEncounter={handleResolveSecretRealmEncounter}
                onAdvanceFloor={handleAdvanceSecretRealmFloor}
                onRestRealm={handleRestInsideSecretRealm}
                onRetreatRealm={handleRetreatSecretRealm}
                onExploreRuin={handleExploreRuin}
                onAttemptPuzzle={handleAttemptRuinPuzzle}
                onChallengeGuardian={handleChallengeRuinGuardian}
                onClaimInheritance={handleClaimRuinInheritance}
                onResolveStage12Inheritance={handleResolveStage12Inheritance}
              />
            )}
            {navRoute.subTab === 'lich_su' && (
              <WorldHistoryPanel
                world={sim.world}
                npcs={sim.npcs}
                onNavigateToNpc={(targetNpcId) => {
                  setFocusNpcId(targetNpcId);
                  navigateToRoute({ section: 'explore', subTab: 'npc' });
                }}
                onNavigateToFaction={() => {
                  setFocusSectTab('factions');
                  navigateToRoute({ section: 'explore', subTab: 'tong_mon' });
                }}
                onNavigateToMap={() => {
                  navigateToRoute({ section: 'world', subTab: 'ban_do' });
                }}
              />
            )}
          </>
        )}

        {/* Section 4: CHIẾN ĐẤU */}
        {navRoute.section === 'combat' && (
          <CombatHubPanel
            subTab={(navRoute.subTab as CombatSubTab) ?? 'san_dau'}
            player={sim.player}
            world={sim.world}
            logs={sim.logs}
            combat={combat}
            onResumeCombat={() => setCombatMinimized(false)}
            onFightLocal={handleFightLocal}
            onFightBoss={handleFightBoss}
            onToggleBeast={handleToggleBeast}
            onOpenBeastManager={() => navigateToRoute({ section: 'character', subTab: 'linh_thu' })}
            onOpenCultivation={() => navigateToRoute({ section: 'character', subTab: 'tu_luyen' })}
          />
        )}

        {/* Section 5: KHÁM PHÁ */}
        {navRoute.section === 'explore' && (
          <>
            {navRoute.subTab === 'nhiem_vu' && (
              <QuestsPanel
                quests={sim.quests}
                player={sim.player}
                world={sim.world}
                npcs={sim.npcs}
                onClaim={handleClaimQuest}
                onAccept={handleAcceptQuest}
                onNavigateQuest={handleNavigateQuest}
                onTrackQuest={handleTrackQuest}
                onTogglePauseMainStory={handleTogglePauseMainStory}
              />
            )}
            {navRoute.subTab === 'cot_truyen' && (
              <StoryPanel
                player={sim.player}
                world={sim.world}
                npcs={sim.npcs}
                quests={sim.quests}
                onTriggerEnding={handleTriggerEnding}
              />
            )}
            {navRoute.subTab === 'npc' && (
              <NpcPanel
                player={sim.player}
                world={sim.world}
                npcs={sim.npcs}
                quests={sim.quests}
                focusNpcId={focusNpcId}
                onInteract={handleNpcInteract}
                onFightNpc={handleFightNpc}
                onBuyFromNpc={handleBuyFromNpc}
                onDialogueChoice={handleDialogueChoice}
                onConfessRomance={handleConfessRomance}
                onBreakRomance={handleBreakRomance}
                onBetrayNpc={handleBetrayNpc}
              />
            )}
            {navRoute.subTab === 'tong_mon' && (
              <SectPanel
                player={sim.player}
                world={sim.world}
                quests={sim.quests}
                focusSubTab={focusSectTab}
                onJoinSect={handleJoinSect}
                onLeaveSect={handleLeaveSect}
                onSectMission={handleSectMission}
                onPromoteSect={handlePromoteSect}
                onBuySectItem={handleBuySectItem}
                onNavigateToLocation={(locId) => {
                  setFocusMapLocationId(locId);
                  setScrollToNavTrigger((n) => n + 1);
                  navigateToRoute({ section: 'world', subTab: 'ban_do' });
                }}
                onFoundFaction={handleFoundFaction}
                onRecruitDisciple={handleRecruitDisciple}
                onChangeDiscipleTask={handleChangeDiscipleTask}
                onCareDisciple={handleCareDisciple}
                onDismissDisciple={handleDismissDisciple}
                onUpgradeFaction={handleUpgradeFaction}
                onInteractFaction={handleInteractFaction}
                onDeclareWar={handleDeclareWar}
                onParticipateWar={handleParticipateWar}
              />
            )}
            {navRoute.subTab === 'dau_gia' && (
              <AuctionPanel
                player={sim.player}
                world={sim.world}
                onPlaceBid={handlePlaceBid}
                onSettle={handleSettleAuction}
                onStartNow={handleStartAuctionNow}
              />
            )}
            {navRoute.subTab === 'nhat_ky' && <EventLogPanel logs={sim.logs} />}
          </>
        )}
      </MainLayout>

      <Notification message={toast} onDismiss={() => setToast(null)} />

      {!combat && !activeEvent && !sim.player.activeHeartDemon && (
        <ItemAcquiredPopup
          entries={lootPopupQueue}
          player={sim.player}
          onDismiss={() => setLootPopupQueue([])}
          onEquipNow={(itemId, slot) => {
            handleEquipSlot(itemId, slot);
            setLootPopupQueue((q) => q.slice(1));
          }}
          onUseManualNow={(itemId) => {
            handleUseItem(itemId);
            setLootPopupQueue((q) => q.slice(1));
          }}
          onToggleAutoEquip={handleToggleAutoEquip}
        />
      )}

      {/* Modals (state preserved across navigation & minimization) */}
      {combat && !combatMinimized && (
        <CombatModal
          key={battleId}
          combat={combat}
          player={sim.player}
          onSkill={handleCombatSkill}
          onBasicAttack={handleCombatBasicAttack}
          onDefend={handleCombatDefend}
          onCounter={handleCombatCounter}
          onCleanse={handleCombatCleanse}
          onSelectEnemyTarget={handleSelectEnemyTarget}
          onUseItem={handleCombatItem}
          onFlee={handleCombatFlee}
          onSurrender={handleCombatSurrender}
          onCloseFinished={handleCloseCombat}
          onSummonCompanion={handleSummonCompanion}
          onRecallCompanion={handleRecallCompanion}
          onCompanionAction={handleCompanionAction}
          onComboAttack={handleComboAttack}
          onAutoCompanionTurn={handleAutoCompanionTurn}
          onToggleCompanionMode={handleToggleCompanionMode}
          onToggleAutoBattle={handleToggleAutoBattle}
          onActivateDefiance={handleActivateDefiance}
          onMinimize={() => {
            sfxClick();
            setCombatMinimized(true);
            navigateToRoute({ section: 'combat', subTab: 'san_dau' }, { silent: true });
          }}
        />
      )}

      {sim.player.activeHeartDemon && !combat && (
        <HeartDemonModal
          demon={sim.player.activeHeartDemon}
          player={sim.player}
          onResolve={handleResolveHeartDemon}
        />
      )}

      {activeEvent && !combat && !sim.player.activeHeartDemon && (
        <EventModal
          event={activeEvent}
          spiritStones={sim.player.spiritStones}
          onChoose={handleResolveEvent}
        />
      )}

      <SaveLoadModal
        open={saveModalOpen}
        canSaveCurrent={screen === 'PLAYING'}
        currentSaveBuilder={() => buildSaveData(simRef.current ?? sim, AUTO_SAVE_ID, 'Sao lưu')}
        onClose={() => setSaveModalOpen(false)}
        onLoadData={handleLoadSaveData}
        onSaveToSlot={handleSaveToSlot}
        onNotify={notify}
      />

      <BreakthroughPrepModal
        open={
          breakthroughModalOpen &&
          !combat &&
          !activeEvent &&
          !sim.player.activeHeartDemon &&
          !sim.gameOverReason
        }
        player={sim.player}
        world={sim.world}
        onClose={() => setBreakthroughModalOpen(false)}
        onChooseFoundationPath={handleChooseFoundationPath}
        onConfirmBreakthrough={executeBreakthrough}
      />

      <ConfirmDialog
        open={confirmExitOpen}
        title="Rời về màn hình chính?"
        description="Bạn đang ở giữa một trận chiến. Nếu quay về màn hình chính lúc này, trạng thái trận chưa kết thúc sẽ không được tiếp tục. Bản tự động lưu gần nhất vẫn được giữ nguyên."
        confirmLabel="Về màn hình chính"
        cancelLabel="Tiếp tục chơi"
        danger
        onCancel={() => setConfirmExitOpen(false)}
        onConfirm={() => {
          setConfirmExitOpen(false);
          clearEnemyTurnTimer();
          setCombatMinimized(false);
          refreshSaveMetas();
          setScreen('TITLE');
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingQuestTravel)}
        title="Thay thế hành trình hiện tại?"
        description={`Đạo hữu đang có hành trình chưa hoàn thành. Có muốn hủy lộ trình cũ để tự động di chuyển tới ${pendingQuestTravel?.label ?? 'mục tiêu nhiệm vụ'} không?`}
        confirmLabel="Thay thế lộ trình"
        cancelLabel="Giữ nguyên"
        onCancel={() => setPendingQuestTravel(null)}
        onConfirm={() => {
          const target = pendingQuestTravel;
          setPendingQuestTravel(null);
          if (target) {
            beginQuestAutoJourney(target.destinationId, target.label, true);
          }
        }}
      />

      {offlineSummaryData &&
        !combat &&
        !activeEvent &&
        !sim.player.activeHeartDemon &&
        !sim.gameOverReason &&
        !saveModalOpen &&
        !confirmExitOpen && (
          <WorldActivitySummary
            open
            world={sim.world}
            fromDay={offlineSummaryData.fromDay}
            toDay={offlineSummaryData.toDay}
            daysAdvanced={offlineSummaryData.daysAdvanced}
            onClose={() => setOfflineSummaryData(null)}
            onOpenHistory={() => navigateToRoute({ section: 'world', subTab: 'lich_su' })}
          />
        )}

      {screen === 'GAME_OVER' && sim.gameOverReason && (
        <GameOverModal
          player={sim.player}
          endingType={sim.endingType}
          endingSummary={sim.endingSummary}
          reason={sim.gameOverReason}
          day={sim.world.day}
          onRestart={() => setScreen('CREATOR')}
          onReturnTitle={() => {
            setOfflineSummaryData(null);
            refreshSaveMetas();
            setScreen('TITLE');
          }}
        />
      )}
    </>
  );
}
