import {
  BEASTS,
  ITEM_MAP,
  ITEMS,
  LOCATIONS,
  REALMS,
  TECHNIQUES,
} from '../data/gameData';
import type {
  AuctionLot,
  AuctionState,
  Disciple,
  DiscipleTask,
  FactionState,
  FactionWarState,
  GameSaveData,
  Gender,
  ItemAcquisitionSource,
  LogEntry,
  NpcState,
  OwnedBeast,
  PlayerState,
  WorldState,
} from '../types/game';
import { getForgedEquipAggregate, getFormationAggregate } from './deepCrafting';
import { appendItemProvenance, consumeItemProvenance } from './itemMetadata';
import {
  computeActivePillBuffBonuses,
  computeEquipmentBonuses,
  computeTechniqueBonuses,
} from './equipmentFoundation';
import {
  applyPlayerSectMonthlyCycle,
  destroyFactionPermanently,
  ensureSimRngOnWorld,
  maybeInitiateRationalWarDay,
  nextWorldRandom,
  recordWorldEvent,
  stepFactionsEconomyDay,
} from './worldSimulation';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function pushLog(
  logs: LogEntry[],
  day: number,
  category: LogEntry['category'],
  text: string
): LogEntry[] {
  return [{ id: makeUid('log'), day, category, text }, ...logs].slice(0, 160);
}

function addItemToInventory(
  player: PlayerState,
  itemId: string,
  qty: number,
  source?: ItemAcquisitionSource
): PlayerState {
  if (qty <= 0 || !ITEM_MAP[itemId]) return player;
  const idx = player.inventory.findIndex((x) => x.itemId === itemId);
  const nextPlayer =
    idx >= 0
      ? { ...player, inventory: player.inventory.map((x, i) => (i === idx ? { ...x, qty: x.qty + qty } : x)) }
      : { ...player, inventory: [...player.inventory, { itemId, qty }] };
  return source ? appendItemProvenance(nextPlayer, itemId, qty, source) : nextPlayer;
}

function removeItemFromInventory(player: PlayerState, itemId: string, qty: number): PlayerState {
  const idx = player.inventory.findIndex((x) => x.itemId === itemId);
  if (idx < 0) return player;
  const nextQty = player.inventory[idx].qty - qty;
  const nextPlayer =
    nextQty <= 0
      ? { ...player, inventory: player.inventory.filter((_, i) => i !== idx) }
      : {
          ...player,
          inventory: player.inventory.map((x, i) => (i === idx ? { ...x, qty: nextQty } : x)),
        };
  return consumeItemProvenance(nextPlayer, itemId, qty, Math.max(0, nextQty));
}

function getItemQty(player: PlayerState, itemId: string): number {
  return player.inventory.find((i) => i.itemId === itemId)?.qty ?? 0;
}

function shuffleArray<T>(arr: T[], randFn: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randFn() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function computeEffectiveStatsInternal(player: PlayerState): PlayerState['stats'] {
  const base = { ...player.stats };
  const tech = TECHNIQUES.find((t) => t.id === player.activeTechniqueId);
  if (tech) {
    base.atk += tech.atkBonus;
    base.def += tech.defBonus;
    base.maxMp += tech.mpBonus;
  }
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

  if (player.cave?.status !== 'none') {
    base.comprehension += player.cave?.buildings.tang_kinh_cac?.level ?? 0;
  }

  for (const ob of player.beasts) {
    if (!ob.active) continue;
    const effBeast = getBeastEffectiveStats(ob);
    base.atk += effBeast.atkBonus;
    base.def += effBeast.defBonus;
    base.maxHp += effBeast.hpBonus;
  }

  const formAgg = getFormationAggregate(player);
  if (formAgg.combatAtkPct > 0) {
    base.atk = Math.round(base.atk * (1 + formAgg.combatAtkPct / 100));
  }
  if (formAgg.combatDefPct > 0) {
    base.def = Math.round(base.def * (1 + formAgg.combatDefPct / 100));
  }

  if (player.injuryLevel > 0) {
    const mult = Math.max(0.55, 1 - player.injuryLevel * 0.14);
    base.atk = Math.max(5, Math.round(base.atk * mult));
    base.def = Math.max(3, Math.round(base.def * mult));
    base.spd = Math.max(5, Math.round(base.spd * mult));
  }
  if ((player.weakenedDays ?? 0) > 0) {
    base.atk = Math.max(5, Math.round(base.atk * 0.82));
    base.def = Math.max(3, Math.round(base.def * 0.82));
    base.spd = Math.max(5, Math.round(base.spd * 0.82));
  }
  base.hp = Math.max(0, Math.min(base.maxHp, base.hp));
  base.mp = Math.max(0, Math.min(base.maxMp, base.mp));
  return base;
}

function clampVitalsInternal(player: PlayerState): PlayerState {
  const eff = computeEffectiveStatsInternal(player);
  return {
    ...player,
    stats: {
      ...player.stats,
      hp: Math.max(0, Math.min(eff.maxHp, player.stats.hp)),
      mp: Math.max(0, Math.min(eff.maxMp, player.stats.mp)),
    },
  };
}

function refundAuctionBidder(
  lot: AuctionLot,
  player: PlayerState,
  npcs: NpcState[],
  factions: Record<string, FactionState>,
  day: number,
  logs: LogEntry[],
  reasonLabel: string
): { player: PlayerState; npcs: NpcState[]; factions: Record<string, FactionState>; logs: LogEntry[] } {
  const escrow = Math.max(0, Math.floor(lot.escrowedStones ?? 0));
  if (escrow <= 0 || !lot.highestBidderType) {
    return { player, npcs, factions, logs };
  }
  let nextPlayer = player;
  let nextNpcs = npcs;
  let nextFactions = factions;
  let nextLogs = logs;

  if (lot.highestBidderType === 'player' && lot.highestBidderId === 'player') {
    nextPlayer = { ...player, spiritStones: player.spiritStones + escrow };
    const itemName = ITEMS.find((i) => i.id === lot.itemId)?.name ?? lot.itemId;
    nextLogs = pushLog(nextLogs, day, 'dau_gia', `${reasonLabel}: hoàn lại ${escrow} linh thạch cọc cho ${itemName}.`);
  } else if (lot.highestBidderType === 'npc' && lot.highestBidderId) {
    const idx = npcs.findIndex((n) => n.id === lot.highestBidderId);
    if (idx >= 0) {
      nextNpcs = npcs.map((n, i) => (i === idx ? { ...n, spiritStones: n.spiritStones + escrow } : n));
    }
  } else if (lot.highestBidderType === 'faction' && lot.highestBidderId) {
    const fac = factions[lot.highestBidderId];
    if (fac) {
      nextFactions = {
        ...factions,
        [fac.id]: recomputeFactionPower({ ...fac, resources: fac.resources + escrow }),
      };
    }
  }

  return { player: nextPlayer, npcs: nextNpcs, factions: nextFactions, logs: nextLogs };
}

function runDailyProbability(days: number, pPerDay: number, world?: WorldState): number {
  const safeDays = Math.max(0, Math.floor(days));
  if (safeDays === 0) return 0;
  let hits = 0;
  for (let i = 0; i < safeDays; i += 1) {
    const r = world && world.simRngState !== undefined ? nextWorldRandom(world) : Math.random();
    if (r < pPerDay) hits += 1;
  }
  return hits;
}

// ---------------------------------------------------------------------------
// 1. INITIALIZATION & HYDRATION
// ---------------------------------------------------------------------------

export function createInitialLocationResources(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const loc of LOCATIONS) {
    map[loc.id] = loc.gatherPool.length > 0 ? 100 : 80;
  }
  return map;
}

export function recomputeFactionPower(faction: FactionState): FactionState {
  if (faction.destroyed) {
    return {
      ...faction,
      destroyed: true,
      territories: [],
      manpower: 0,
      power: 0,
    };
  }
  const territoryPower = faction.territories.length * 140;
  const resourcePower = Math.floor(Math.min(Math.max(0, faction.resources), 25000) * 0.08);
  const levelPower = faction.level * 260;
  const manpowerPower = faction.manpower * 18;
  const repPower = Math.floor(Math.max(0, faction.reputation) * 0.45);
  return {
    ...faction,
    power: Math.max(100, levelPower + manpowerPower + territoryPower + resourcePower + repPower),
  };
}

export function createInitialFactions(): Record<string, FactionState> {
  const list: FactionState[] = [
    {
      id: 'thanh_van',
      name: 'Thanh Vân Tông',
      alignment: 'Chính đạo',
      leaderName: 'Vân Hạc Chân Nhân',
      level: 4,
      reputation: 780,
      resources: 4200,
      manpower: 92,
      power: 0,
      territories: ['thanh_van_tong', 'pham_nhan_thanh'],
      diplomacy: {
        huyet_nguyet: 'neutral',
        lam_gia: 'ally',
        u_minh_giao: 'hostile',
      },
      description: 'Đại tông môn kiếm đạo lâu đời, bảo hộ Đông Vực và coi trọng chính tà phân minh.',
    },
    {
      id: 'lam_gia',
      name: 'Lâm Gia Trang',
      alignment: 'Chính đạo',
      leaderName: 'Lâm Thiên Hành',
      level: 3,
      reputation: 520,
      resources: 3100,
      manpower: 58,
      power: 0,
      territories: ['lam_gia_trang'],
      diplomacy: {
        thanh_van: 'ally',
        huyet_nguyet: 'neutral',
        u_minh_giao: 'hostile',
      },
      description: 'Thế gia tu tiên tinh thông đan dược và buôn bán thảo dược quý hiếm.',
    },
    {
      id: 'huyet_nguyet',
      name: 'Huyết Nguyệt Minh',
      alignment: 'Trung lập',
      leaderName: 'Nguyệt Vô Ngân',
      level: 4,
      reputation: 460,
      resources: 5400,
      manpower: 76,
      power: 0,
      territories: ['phuong_thi'],
      diplomacy: {
        thanh_van: 'neutral',
        lam_gia: 'neutral',
        u_minh_giao: 'neutral',
      },
      description: 'Minh hội nắm giữ phường thị và đấu giá hội, không màng chính tà, chỉ trọng lợi ích.',
    },
    {
      id: 'u_minh_giao',
      name: 'U Minh Giáo',
      alignment: 'Ma đạo',
      leaderName: 'Hắc Uyên Ma Tôn',
      level: 4,
      reputation: 380,
      resources: 3900,
      manpower: 84,
      power: 0,
      territories: ['cam_dia', 'u_minh_lam'],
      diplomacy: {
        thanh_van: 'hostile',
        lam_gia: 'hostile',
        huyet_nguyet: 'neutral',
      },
      description: 'Ma giáo ẩn sâu tại cấm địa và rừng sâu, tôn sùng kẻ mạnh và thường xuyên quấy phá linh mạch.',
    },
  ];
  const record: Record<string, FactionState> = {};
  for (const f of list) {
    record[f.id] = recomputeFactionPower(f);
  }
  return record;
}

export function ensureLivingWorldState(save: GameSaveData): GameSaveData {
  const rawFactions =
    save.world.factions && Object.keys(save.world.factions).length > 0
      ? { ...save.world.factions }
      : createInitialFactions();

  const destroyedSet = new Set<string>(save.world.destroyedFactionIds ?? []);
  for (const [fid, fac] of Object.entries(rawFactions)) {
    if (fac.destroyed || destroyedSet.has(fid)) {
      destroyedSet.add(fid);
      rawFactions[fid] = {
        ...fac,
        destroyed: true,
        territories: [],
        manpower: 0,
        power: 0,
      };
    }
  }

  let player: PlayerState = {
    ...save.player,
    karmaHistory: save.player.karmaHistory ?? [],
    factionRelations: save.player.factionRelations ?? {},
    discipleLogs: save.player.discipleLogs ?? [],
    beasts: save.player.beasts.map((b) => ({
      ...b,
      injury: clamp(b.injury ?? 0, 0, 3),
      role: b.role ?? (BEASTS.find((x) => x.id === b.beastId)?.roleHint ?? 'combat'),
      evolved: b.evolved ?? false,
    })),
    disciples: save.player.disciples.map((d) => ({
      ...d,
      relation: clamp(d.relation ?? 20, -100, 100),
      activeTaskProgress: d.activeTaskProgress ?? 0,
      activeTaskDuration: Math.max(1, d.activeTaskDuration ?? getDiscipleTaskMeta(d.task).durationDays),
      status: d.status ?? 'binh_thuong',
      injuryDays: Math.max(0, d.injuryDays ?? 0),
    })),
  };

  // Idempotent migration of legacy mid-auction player bids to real locked escrow
  let auction = save.world.auction ?? null;
  if (auction && !auction.settled && auction.status !== 'settled') {
    let changed = false;
    const migratedLots = auction.lots.map((lot) => {
      if (!lot.sold && lot.escrowedStones === undefined) {
        changed = true;
        if (lot.highestBidderType === 'player' && lot.highestBidderId === 'player') {
          if (player.spiritStones >= lot.currentBid) {
            player = { ...player, spiritStones: player.spiritStones - lot.currentBid };
            return { ...lot, escrowedStones: lot.currentBid };
          }
          // Player spent stones before escrow migration; do not force negative balance
          return { ...lot, escrowedStones: 0 };
        }
        return { ...lot, escrowedStones: 0 };
      }
      return lot;
    });
    if (changed) {
      auction = { ...auction, lots: migratedLots };
    }
  }

  const world: WorldState = ensureSimRngOnWorld({
    ...save.world,
    factions: rawFactions,
    wars: save.world.wars ?? [],
    auction,
    locationResources: save.world.locationResources ?? createInitialLocationResources(),
    qiVolatility: clamp(save.world.qiVolatility ?? 1, 0.8, 1.35),
    worldEventsHistory: save.world.worldEventsHistory ?? [],
    worldEvents: save.world.worldEvents ?? [],
    processedEventIds: save.world.processedEventIds ?? [],
    locationOccupiedUntilDay: save.world.locationOccupiedUntilDay ?? {},
    claimedWorldOpportunityIds: save.world.claimedWorldOpportunityIds ?? [],
    destroyedFactionIds: Array.from(destroyedSet),
    lastWarDay: save.world.lastWarDay ?? 0,
    auctionRound: save.world.auctionRound ?? 0,
    resourceGrowthCarry: save.world.resourceGrowthCarry ?? {},
    locationResourceCarry: save.world.locationResourceCarry ?? {},
  });

  return {
    ...save,
    player,
    world: syncPlayerFactionIntoWorld(player, world),
  };
}

export function syncPlayerFactionIntoWorld(
  player: PlayerState,
  world: WorldState,
  options?: { initialResources?: number; manpowerDelta?: number }
): WorldState {
  const factions: Record<string, FactionState> = { ...(world.factions ?? createInitialFactions()) };
  if (player.factionName) {
    const prev = factions.player_faction;
    if (prev?.destroyed) {
      return { ...world, factions };
    }
    const disciplesPower = player.disciples.length * 6;
    const baseManpower = 8 + player.disciples.length * 3 + player.factionLevel * 6;
    const nextManpower =
      options?.manpowerDelta !== undefined && prev
        ? Math.max(0, prev.manpower + options.manpowerDelta)
        : prev
          ? Math.min(Math.max(prev.manpower, 0), baseManpower)
          : baseManpower;
    const diplomacy: Record<string, 'ally' | 'neutral' | 'hostile'> = prev?.diplomacy
      ? { ...prev.diplomacy }
      : { thanh_van: 'neutral', lam_gia: 'neutral', huyet_nguyet: 'neutral', u_minh_giao: 'neutral' };
    const nextPlayerFaction = recomputeFactionPower({
      id: 'player_faction',
      name: player.factionName,
      alignment: getKarmaAlignment(player.karma).factionAlignment,
      leaderName: player.name,
      level: Math.max(1, player.factionLevel),
      reputation: Math.max(0, player.factionReputation + Math.floor(player.reputation * 0.4) + disciplesPower),
      resources: prev?.resources ?? options?.initialResources ?? 0,
      manpower: Math.max(0, nextManpower),
      power: 0,
      territories: prev?.territories ?? (player.factionLevel >= 2 ? ['dong_phu'] : []),
      diplomacy,
      description: 'Thế lực do chính đạo hữu khai lập, phát triển cùng đệ tử và tài nguyên tích lũy.',
      isPlayerFaction: true,
    });
    factions.player_faction = nextPlayerFaction;
  }
  return { ...world, factions };
}

// ---------------------------------------------------------------------------
// 2. SPIRIT SENSE (THẦN THỨC)
// ---------------------------------------------------------------------------

export function getSpiritSenseTier(spiritSense: number): {
  tier: number;
  label: string;
  radiusLi: number;
  hiddenFindChance: number;
  dangerSensePct: number;
  dialogueThresholdLabel: string;
} {
  if (spiritSense < 25) {
    return { tier: 1, label: 'Sơ Giác', radiusLi: 1, hiddenFindChance: 4, dangerSensePct: 12, dialogueThresholdLabel: 'Cần 25 Thần thức để nhìn thấu tâm tư cơ bản' };
  }
  if (spiritSense < 60) {
    return { tier: 2, label: 'Linh Giác', radiusLi: 5, hiddenFindChance: 11, dangerSensePct: 26, dialogueThresholdLabel: 'Đủ cảm ứng sát khí & bí ẩn sơ cấp' };
  }
  if (spiritSense < 130) {
    return { tier: 3, label: 'Khai Thức', radiusLi: 20, hiddenFindChance: 20, dangerSensePct: 42, dialogueThresholdLabel: 'Có thể phát hiện cấm chế và dấu vết tu sĩ' };
  }
  if (spiritSense < 260) {
    return { tier: 4, label: 'Thông Huyền', radiusLi: 60, hiddenFindChance: 30, dangerSensePct: 58, dialogueThresholdLabel: 'Thấu thị khí tức kẻ địch cùng cấp hoặc thấp hơn' };
  }
  return { tier: 5, label: 'Thần Du', radiusLi: 150, hiddenFindChance: 40, dangerSensePct: 72, dialogueThresholdLabel: 'Thần thức bao phủ cả một vùng, nhìn thấu nhiều cơ duyên ẩn' };
}

export function getCombatSpiritSenseEdge(playerSpiritSense: number, enemyRealmIndex: number): {
  advantage: number; // bounded -10..15
  dodgeBonusPct: number; // 0..14
  critBonusPct: number; // 0..14
  weaknessRevealed: boolean;
  summary: string;
} {
  const enemyExpectedSense = 16 + enemyRealmIndex * 32 + enemyRealmIndex * enemyRealmIndex * 18;
  const ratio = playerSpiritSense / Math.max(10, enemyExpectedSense);
  const rawAdv = Math.round((ratio - 1) * 14);
  const advantage = clamp(rawAdv, -10, 15);
  const dodgeBonusPct = advantage > 0 ? clamp(Math.round(advantage * 0.8), 0, 12) : 0;
  const critBonusPct = advantage > 0 ? clamp(Math.round(advantage * 0.85), 0, 12) : 0;
  const weaknessRevealed = playerSpiritSense >= enemyExpectedSense * 0.95;

  let summary = 'Thần thức tương đương, cần thận trọng đối chiêu.';
  if (advantage >= 8) {
    summary = `Thần thức áp chế nhẹ (+${critBonusPct}% bạo kích, +${dodgeBonusPct}% né đòn, đã nhìn thấu sơ hở).`;
  } else if (advantage > 0) {
    summary = `Thần thức chiếm ưu thế nhỏ (+${critBonusPct}% bạo kích, +${dodgeBonusPct}% né đòn).`;
  } else if (advantage <= -6) {
    summary = 'Thần thức yếu hơn đối thủ, khó nắm bắt quỹ đạo công kích.';
  }
  return { advantage, dodgeBonusPct, critBonusPct, weaknessRevealed, summary };
}

export function getExploreSpiritSenseBonus(player: PlayerState, locationDanger: number): {
  dangerWarning: boolean;
  hiddenResourcePct: number;
  ruinTracePct: number;
  beastAssistName: string | null;
} {
  const sense = computeEffectiveStatsInternal(player).spiritSense;
  const exploreBeast = getActiveExploreBeastBonus(player);
  const tierInfo = getSpiritSenseTier(sense);
  const expectedSense = 12 + locationDanger * 28;
  const dangerWarning = sense >= expectedSense * 0.7;
  const hiddenResourcePct = clamp(tierInfo.hiddenFindChance + exploreBeast.exploreBonusPct, 0, 55);
  const ruinTracePct = clamp(Math.round(tierInfo.tier * 4 + exploreBeast.exploreBonusPct * 0.35), 0, 30);
  return {
    dangerWarning,
    hiddenResourcePct,
    ruinTracePct,
    beastAssistName: exploreBeast.beastName,
  };
}

// ---------------------------------------------------------------------------
// 3. KARMA (NHÂN QUẢ)
// ---------------------------------------------------------------------------

export function getKarmaAlignment(karma: number): {
  label: string;
  factionAlignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  colorClass: string;
  tribulationMod: number; // % chance modifier on major breakthrough
  tribulationNote: string;
} {
  if (karma >= 80) {
    return {
      label: 'Đại Đức Chính Đạo',
      factionAlignment: 'Chính đạo',
      colorClass: 'text-emerald-300',
      tribulationMod: 8,
      tribulationNote: 'Công đức hộ thân (+8% đột phá đại cảnh giới, giảm nhẹ sát khí tâm ma).',
    };
  }
  if (karma >= 25) {
    return {
      label: 'Thiện Tâm Hướng Đạo',
      factionAlignment: 'Chính đạo',
      colorClass: 'text-jade-300',
      tribulationMod: 4,
      tribulationNote: 'Đạo tâm thanh tịnh (+4% đột phá, dễ kết giao chính đạo).',
    };
  }
  if (karma > -25) {
    return {
      label: 'Tự Tại Trung Lập',
      factionAlignment: 'Trung lập',
      colorClass: 'text-amber-200',
      tribulationMod: 0,
      tribulationNote: 'Không vướng thiện ác quá sâu, tự do giao hảo mọi phe.',
    };
  }
  if (karma > -80) {
    return {
      label: 'Sát Nghiệt Nặng Nề',
      factionAlignment: 'Ma đạo',
      colorClass: 'text-orange-300',
      tribulationMod: -5,
      tribulationNote: 'Nhân quả sát khí (-5% đột phá thiên kiếp, ma đạo có thể xem trọng).',
    };
  }
  return {
    label: 'Nghịch Thiên Ma Đầu',
    factionAlignment: 'Ma đạo',
    colorClass: 'text-rose-400',
    tribulationMod: -10,
    tribulationNote: 'Thiên đạo căm ghét (-10% đột phá thiên kiếp), chính đạo coi là tử địch.',
  };
}

export function getKarmaRelationBiasForAlignment(
  karma: number,
  targetAlignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo'
): number {
  if (targetAlignment === 'Chính đạo') {
    if (karma >= 60) return 5;
    if (karma <= -60) return -6;
    if (karma <= -25) return -3;
    return 0;
  }
  if (targetAlignment === 'Ma đạo') {
    if (karma <= -60) return 5;
    if (karma >= 60) return -5;
    return 0;
  }
  return 0; // Trung lập chỉ nhìn lợi ích & quan hệ thực
}

export function recordKarma(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  delta: number,
  reason: string,
  factionId?: string
): { player: PlayerState; world: WorldState; logs: LogEntry[] } {
  if (delta === 0) return { player, world, logs };
  const nextKarma = clamp(player.karma + delta, -200, 200);
  const history = [
    { day: world.day, delta, reason, factionId },
    ...(player.karmaHistory ?? []),
  ].slice(0, 60);

  const factionRelations: Record<string, number> = { ...(player.factionRelations ?? {}) };
  const factions = world.factions ?? createInitialFactions();
  for (const fac of Object.values(factions)) {
    if (fac.isPlayerFaction) continue;
    let standingShift = 0;
    if (factionId && fac.id === factionId) {
      standingShift = delta < 0 ? Math.round(delta * 1.4) : Math.round(delta * 0.9);
    } else if (fac.alignment === 'Chính đạo') {
      standingShift = Math.round(delta * 0.35);
    } else if (fac.alignment === 'Ma đạo') {
      standingShift = Math.round(-delta * 0.3);
    } else {
      standingShift = 0;
    }
    if (standingShift !== 0) {
      factionRelations[fac.id] = clamp((factionRelations[fac.id] ?? 0) + standingShift, -100, 100);
    }
  }

  const sign = delta > 0 ? `+${delta}` : `${delta}`;
  const nextLogs = pushLog(
    logs,
    world.day,
    'nhan_qua',
    `Nhân quả ${sign}: ${reason} (Hiện tại: ${nextKarma}).`
  );

  return {
    player: { ...player, karma: nextKarma, karmaHistory: history, factionRelations },
    world,
    logs: nextLogs,
  };
}

// ---------------------------------------------------------------------------
// 4. SPIRIT BEASTS (LINH THÚ)
// ---------------------------------------------------------------------------

export function getBeastMaxSlots(realmIndex: number): number {
  return clamp(2 + Math.floor(realmIndex / 2), 2, 6);
}

export function getBeastExpRequired(level: number): number {
  return Math.round(60 + level * level * 22);
}

export function getBeastEffectiveStats(beast: OwnedBeast): {
  atkBonus: number;
  defBonus: number;
  hpBonus: number;
  exploreBonusPct: number;
  effectiveness: number;
} {
  const def = BEASTS.find((b) => b.id === beast.beastId);
  if (!def) {
    return { atkBonus: 0, defBonus: 0, hpBonus: 0, exploreBonusPct: 0, effectiveness: 0 };
  }
  const injury = clamp(beast.injury ?? 0, 0, 3);
  const injuryMult = injury === 0 ? 1 : injury === 1 ? 0.85 : injury === 2 ? 0.65 : 0.35;
  const loyaltyMult = beast.loyalty >= 80 ? 1.1 : beast.loyalty >= 50 ? 1 : beast.loyalty >= 25 ? 0.85 : 0.65;
  const levelMult = 1 + (beast.level - 1) * 0.14;
  const mult = levelMult * loyaltyMult * injuryMult;
  return {
    atkBonus: Math.round(def.atkBonus * mult),
    defBonus: Math.round(def.defBonus * mult),
    hpBonus: Math.round(def.hpBonus * mult),
    exploreBonusPct: Math.round((def.exploreBonus ?? 5) * loyaltyMult * (injury >= 3 ? 0.4 : 1)),
    effectiveness: Math.round(mult * 100),
  };
}

export function getActiveExploreBeastBonus(player: PlayerState): {
  exploreBonusPct: number;
  beastName: string | null;
} {
  const active = player.beasts.find((b) => b.active);
  if (!active) return { exploreBonusPct: 0, beastName: null };
  const def = BEASTS.find((b) => b.id === active.beastId);
  if (!def) return { exploreBonusPct: 0, beastName: null };
  const role = active.role ?? def.roleHint ?? 'combat';
  const eff = getBeastEffectiveStats(active);
  return {
    exploreBonusPct: role === 'explore' ? eff.exploreBonusPct : Math.round(eff.exploreBonusPct * 0.45),
    beastName: active.nickname || def.name,
  };
}

export function awardBeastCombatXp(
  player: PlayerState,
  enemyRealmIndex: number,
  xpAmount: number,
  day: number,
  logs: LogEntry[],
  options?: { isSpar?: boolean }
): { player: PlayerState; logs: LogEntry[] } {
  const activeIdx = player.beasts.findIndex((b) => b.active);
  if (activeIdx < 0) return { player, logs };
  const b = player.beasts[activeIdx];
  const def = BEASTS.find((x) => x.id === b.beastId);
  if (!def) return { player, logs };
  if ((b.injury ?? 0) >= 3) return { player, logs };

  const isSpar = Boolean(options?.isSpar);
  // Prevent infinite spar XP farming on the same game day
  if (isSpar && b.lastSparXpDay === day) {
    return { player, logs };
  }
  if (b.level >= 20) {
    return { player, logs };
  }

  const scaledXp = isSpar ? Math.max(5, Math.round(xpAmount * 0.25)) : Math.max(10, xpAmount);
  let level = b.level;
  let exp = b.exp + scaledXp;
  let leveledUp = false;
  while (level < 20 && exp >= getBeastExpRequired(level)) {
    exp -= getBeastExpRequired(level);
    level += 1;
    leveledUp = true;
  }
  if (level >= 20) exp = 0;

  let injury = b.injury ?? 0;
  let injuryNote = '';
  const bRealm = b.realmIndex ?? def.realmIndex;
  if (!isSpar && (b.role ?? 'combat') === 'combat' && enemyRealmIndex > bRealm && Math.random() < 0.25) {
    injury = clamp(injury + 1, 0, 3);
    injuryNote = ` ${def.name} chịu thương tích nhẹ (mức ${injury}/3).`;
  }

  const loyalty = isSpar ? b.loyalty : clamp(b.loyalty + (leveledUp ? 3 : 1), 0, 100);
  const nextBeasts = player.beasts.map((x, idx) =>
    idx === activeIdx
      ? {
          ...x,
          level,
          exp,
          loyalty,
          injury,
          ...(isSpar ? { lastSparXpDay: day } : {}),
        }
      : x
  );
  let nextLogs = logs;
  if (leveledUp) {
    nextLogs = pushLog(
      nextLogs,
      day,
      'linh_thu',
      `Linh thú ${b.nickname || def.name} thăng cấp lên Lv.${level}!${injuryNote}`
    );
  } else if (injuryNote) {
    nextLogs = pushLog(nextLogs, day, 'linh_thu', injuryNote.trim());
  }
  return { player: { ...player, beasts: nextBeasts }, logs: nextLogs };
}

export function careForBeast(
  save: GameSaveData,
  uid: string,
  action: 'feed_herb' | 'feed_core' | 'train' | 'heal' | 'toggle_role'
): { save: GameSaveData; message: string; ok: boolean; daysSpent?: number } {
  const idx = save.player.beasts.findIndex((b) => b.uid === uid);
  if (idx < 0) return { save, message: 'Không tìm thấy linh thú.', ok: false };
  const beast = save.player.beasts[idx];
  const def = BEASTS.find((x) => x.id === beast.beastId);
  if (!def) return { save, message: 'Dữ liệu linh thú không hợp lệ.', ok: false };
  const displayName = beast.nickname || def.name;

  let player = save.player;
  const world = save.world;
  let logs = save.logs;
  const nextBeast = { ...beast };
  let message = '';
  let daysSpent = 0;

  if (action === 'toggle_role') {
    const cur = beast.role ?? def.roleHint ?? 'combat';
    nextBeast.role = cur === 'combat' ? 'explore' : 'combat';
    message = `${displayName} chuyển sang vai trò ${nextBeast.role === 'combat' ? 'Trợ chiến' : 'Thám hiểm'}.`;
  } else if (action === 'feed_herb') {
    if (nextBeast.level >= 20 && nextBeast.loyalty >= 100) {
      return { save, message: `${displayName} đã đạt cấp tối đa (Lv.20) và trung thành viên mãn.`, ok: false };
    }
    if (nextBeast.level >= 20) {
      return { save, message: `${displayName} đã đạt cấp tối đa (Lv.20), không thể dùng linh thảo để tăng cấp nữa.`, ok: false };
    }
    if (getItemQty(player, 'linh_cuc_thao') < 1) {
      return { save, message: 'Cần 1 Linh Cúc Thảo để cho linh thú ăn.', ok: false };
    }
    player = removeItemFromInventory(player, 'linh_cuc_thao', 1);
    nextBeast.loyalty = clamp(nextBeast.loyalty + 8, 0, 100);
    nextBeast.exp += 35;
    nextBeast.lastCareDay = world.day;
    message = `Cho ${displayName} ăn Linh Cúc Thảo: +8 Trung thành, +35 Kinh nghiệm.`;
  } else if (action === 'feed_core') {
    if (nextBeast.level >= 20) {
      return { save, message: `${displayName} đã đạt cấp tối đa (Lv.20), không thể luyện hóa Yêu Đan để tăng cấp nữa.`, ok: false };
    }
    if (getItemQty(player, 'yeu_dan_1') < 1) {
      return { save, message: 'Cần 1 Yêu Đan Nhất Giai để bồi bổ linh thú.', ok: false };
    }
    player = removeItemFromInventory(player, 'yeu_dan_1', 1);
    nextBeast.loyalty = clamp(nextBeast.loyalty + 10, 0, 100);
    nextBeast.exp += 110;
    nextBeast.lastCareDay = world.day;
    message = `Cho ${displayName} luyện hóa Yêu Đan: +10 Trung thành, +110 Kinh nghiệm.`;
  } else if (action === 'train') {
    if (nextBeast.level >= 20) {
      return { save, message: `${displayName} đã đạt cấp tối đa (Lv.20), không cần huấn luyện tăng cấp nữa.`, ok: false };
    }
    const costStones = 35;
    if (player.spiritStones < costStones) {
      return { save, message: `Cần ${costStones} linh thạch để huấn luyện linh thú.`, ok: false };
    }
    if ((nextBeast.injury ?? 0) >= 2) {
      return { save, message: `${displayName} đang trọng thương, cần chữa trị trước khi huấn luyện.`, ok: false };
    }
    const effSense = computeEffectiveStatsInternal(player).spiritSense;
    player = { ...player, spiritStones: player.spiritStones - costStones };
    nextBeast.exp += 90 + Math.floor(effSense * 0.4);
    nextBeast.loyalty = clamp(nextBeast.loyalty + 3, 0, 100);
    nextBeast.lastCareDay = world.day;
    daysSpent = 2;
    message = `Huấn luyện ${displayName} trong 2 ngày (-${costStones} linh thạch): tăng mạnh kinh nghiệm.`;
  } else if (action === 'heal') {
    if ((nextBeast.injury ?? 0) <= 0 && (nextBeast.recoveryDays ?? 0) <= 0) {
      return { save, message: `${displayName} hiện hoàn toàn khỏe mạnh.`, ok: false };
    }
    if (getItemQty(player, 'hoi_xuan_dan') >= 1) {
      player = removeItemFromInventory(player, 'hoi_xuan_dan', 1);
      nextBeast.injury = Math.max(0, (nextBeast.injury ?? 0) - 2);
      nextBeast.recoveryDays = 0;
      nextBeast.hp = undefined;
      nextBeast.mp = undefined;
      nextBeast.loyalty = clamp(nextBeast.loyalty + 6, 0, 100);
      message = `Dùng 1 Hồi Xuân Đan chữa trị cho ${displayName}. Thương tích giảm còn ${nextBeast.injury}/3.`;
    } else if (player.spiritStones >= 40) {
      player = { ...player, spiritStones: player.spiritStones - 40 };
      nextBeast.injury = Math.max(0, (nextBeast.injury ?? 0) - 1);
      nextBeast.recoveryDays = Math.max(0, (nextBeast.recoveryDays ?? 0) - 2);
      if (nextBeast.injury < 3) {
        nextBeast.hp = undefined;
        nextBeast.mp = undefined;
      }
      nextBeast.loyalty = clamp(nextBeast.loyalty + 3, 0, 100);
      message = `Chi 40 linh thạch điều dưỡng cho ${displayName}. Thương tích giảm còn ${nextBeast.injury}/3.`;
    } else {
      return { save, message: 'Cần 1 Hồi Xuân Đan hoặc 40 linh thạch để chữa thương cho linh thú.', ok: false };
    }
  }

  // Handle level up if EXP exceeded (cap strictly at Lv.20)
  while (nextBeast.level < 20 && nextBeast.exp >= getBeastExpRequired(nextBeast.level)) {
    nextBeast.exp -= getBeastExpRequired(nextBeast.level);
    nextBeast.level += 1;
    message += ` Đột phá Lv.${nextBeast.level}!`;
  }
  if (nextBeast.level >= 20) {
    nextBeast.exp = 0;
  }

  player = {
    ...player,
    beasts: player.beasts.map((b, i) => (i === idx ? nextBeast : b)),
  };
  logs = pushLog(logs, world.day, 'linh_thu', message);
  return { save: { ...save, player, world, logs }, message, ok: true, daysSpent: daysSpent > 0 ? daysSpent : undefined };
}

export function evolveBeast(
  save: GameSaveData,
  uid: string
): { save: GameSaveData; message: string; ok: boolean } {
  const idx = save.player.beasts.findIndex((b) => b.uid === uid);
  if (idx < 0) return { save, message: 'Không tìm thấy linh thú.', ok: false };
  const beast = save.player.beasts[idx];
  const def = BEASTS.find((x) => x.id === beast.beastId);
  if (!def || !def.evolveIntoId) {
    return { save, message: 'Linh thú này đã đạt hình thái tiến hóa tối đa.', ok: false };
  }
  const target = BEASTS.find((x) => x.id === def.evolveIntoId);
  if (!target) return { save, message: 'Không tìm thấy huyết mạch tiến hóa.', ok: false };

  const reqLv = def.evolveReqLevel ?? 6;
  const reqRealm = def.evolveReqRealm ?? 1;
  const reqItem = def.evolveReqItemId;
  const reqStones = def.evolveReqStones ?? 300;
  const reqItemName = reqItem ? ITEMS.find((i) => i.id === reqItem)?.name ?? reqItem : '';

  if (beast.level < reqLv) {
    return { save, message: `Cần linh thú đạt cấp ${reqLv} (hiện tại Lv.${beast.level}).`, ok: false };
  }
  if (save.player.realmIndex < reqRealm) {
    return { save, message: `Chủ nhân cần đạt cảnh giới ${REALMS[reqRealm]?.name ?? reqRealm} để khống chế huyết mạch mới.`, ok: false };
  }
  if ((beast.injury ?? 0) > 0) {
    return { save, message: 'Linh thú cần hồi phục hết thương tích trước khi tiến hóa.', ok: false };
  }
  if (save.player.spiritStones < reqStones) {
    return { save, message: `Cần ${reqStones} linh thạch để bày trận tiến hóa.`, ok: false };
  }
  if (reqItem && getItemQty(save.player, reqItem) < 1) {
    return { save, message: `Cần 1 ${reqItemName} làm vật dẫn tiến hóa.`, ok: false };
  }

  let player: PlayerState = {
    ...save.player,
    spiritStones: save.player.spiritStones - reqStones,
  };
  if (reqItem) {
    player = removeItemFromInventory(player, reqItem, 1);
  }
  const nextBeast: OwnedBeast = {
    ...beast,
    beastId: target.id,
    realmIndex: target.realmIndex,
    evolved: true,
    loyalty: clamp(beast.loyalty + 12, 0, 100),
    exp: 0,
  };
  player = {
    ...player,
    beasts: player.beasts.map((b, i) => (i === idx ? nextBeast : b)),
  };
  const msg = `Kỳ tích huyết mạch! ${def.name} đã tiến hóa thành ${target.name} (${target.skillName}).`;
  return {
    save: { ...save, player, logs: pushLog(save.logs, save.world.day, 'linh_thu', msg) },
    message: msg,
    ok: true,
  };
}

export function releaseBeast(
  save: GameSaveData,
  uid: string
): { save: GameSaveData; message: string; ok: boolean } {
  const beast = save.player.beasts.find((b) => b.uid === uid);
  if (!beast) return { save, message: 'Không tìm thấy linh thú.', ok: false };
  const def = BEASTS.find((x) => x.id === beast.beastId);
  const name = beast.nickname || def?.name || 'Linh thú';
  const nextPlayer = clampVitalsInternal({
    ...save.player,
    beasts: save.player.beasts.filter((b) => b.uid !== uid),
  });
  const karmaRes = recordKarma(
    nextPlayer,
    save.world,
    save.logs,
    4,
    `Phóng sinh ${name} về thiên nhiên`
  );
  const msg = `Đã phóng sinh ${name}. Nhân quả +4.`;
  return {
    save: {
      ...save,
      player: karmaRes.player,
      world: karmaRes.world,
      logs: pushLog(karmaRes.logs, save.world.day, 'linh_thu', msg),
    },
    message: msg,
    ok: true,
  };
}

// ---------------------------------------------------------------------------
// 5. DISCIPLES (ĐỆ TỬ)
// ---------------------------------------------------------------------------

export function getDiscipleTaskMeta(task: DiscipleTask): {
  label: string;
  durationDays: number;
  baseSuccessPct: number;
  injuryRiskPct: number;
  rewardDesc: string;
} {
  switch (task) {
    case 'tu_luyen':
      return { label: 'Tu luyện', durationDays: 14, baseSuccessPct: 92, injuryRiskPct: 2, rewardDesc: 'Tăng tiến tu vi & trung thành đệ tử' };
    case 'thu_thap':
      return { label: 'Thu thập thảo dược', durationDays: 10, baseSuccessPct: 80, injuryRiskPct: 12, rewardDesc: 'Linh thảo & ít linh thạch' };
    case 'luyen_dan':
      return { label: 'Luyện đan phụ tá', durationDays: 12, baseSuccessPct: 72, injuryRiskPct: 8, rewardDesc: 'Hồi Xuân Đan / Tụ Khí Đan & kinh nghiệm đan đạo' };
    case 'luyen_khi':
      return { label: 'Luyện khí rèn tạo', durationDays: 15, baseSuccessPct: 70, injuryRiskPct: 10, rewardDesc: 'Khoáng thạch, phù chỉ & kinh nghiệm luyện khí' };
    case 'tuan_tra':
      return { label: 'Tuần tra hộ sơn', durationDays: 12, baseSuccessPct: 78, injuryRiskPct: 16, rewardDesc: 'Danh vọng thế lực, linh thạch & tăng phòng thủ' };
    case 'tham_hiem':
      return { label: 'Thám hiểm bí cảnh', durationDays: 20, baseSuccessPct: 58, injuryRiskPct: 28, rewardDesc: 'Cơ hội mang về yêu đan, linh dược quý & linh thạch lớn' };
    case 'ho_dong_phu':
      return { label: 'Hộ trì Động phủ & Dược viên', durationDays: 10, baseSuccessPct: 88, injuryRiskPct: 6, rewardDesc: 'Tăng an toàn động phủ, dưỡng dược viên & thu hoạch linh thảo' };
  }
}

const DISCIPLE_TALENTS = ['Kiếm tâm sáng tỏ', 'Đan đạo linh khiếu', 'Ngộ tính thượng giai', 'Kiên nhẫn trầm ổn', 'Thân pháp linh hoạt'];
const DISCIPLE_PERSONALITIES = ['Trung thành', 'Cầu tiến', 'Hiếu thắng', 'Cẩn trọng', 'Tự tại'];

export function createDetailedDisciple(
  name: string,
  gender: Gender,
  spiritRoot: string,
  realmIndex: number,
  stage: number
): Disciple {
  const techPool = TECHNIQUES.filter((t) => t.minRealm <= realmIndex);
  const tech = techPool[Math.floor(Math.random() * techPool.length)] ?? TECHNIQUES[0];
  return {
    uid: makeUid('disc'),
    name,
    gender,
    spiritRoot,
    realmIndex,
    stage,
    loyalty: 70 + Math.floor(Math.random() * 16),
    task: 'tu_luyen',
    age: 16 + Math.floor(Math.random() * 10),
    lifespan: 120 + realmIndex * 60,
    talent: DISCIPLE_TALENTS[Math.floor(Math.random() * DISCIPLE_TALENTS.length)],
    personality: DISCIPLE_PERSONALITIES[Math.floor(Math.random() * DISCIPLE_PERSONALITIES.length)],
    techniqueId: tech.id,
    relation: 35,
    activeTaskProgress: 0,
    activeTaskDuration: getDiscipleTaskMeta('tu_luyen').durationDays,
    status: 'binh_thuong',
    injuryDays: 0,
  };
}

export function assignDiscipleTask(
  save: GameSaveData,
  uid: string,
  task: DiscipleTask
): { save: GameSaveData; message: string; ok: boolean } {
  const idx = save.player.disciples.findIndex((d) => d.uid === uid);
  if (idx < 0) return { save, message: 'Không tìm thấy đệ tử.', ok: false };
  const d = save.player.disciples[idx];
  if (d.status === 'bi_thuong' && task !== 'tu_luyen') {
    return { save, message: `${d.name} đang bị thương, chỉ có thể tĩnh dưỡng tu luyện.`, ok: false };
  }
  const meta = getDiscipleTaskMeta(task);
  if (d.task === task) {
    return {
      save,
      message: `${d.name} hiện đang thực hiện "${meta.label}", giữ nguyên tiến độ hiện tại.`,
      ok: true,
    };
  }
  const nextDisciples = save.player.disciples.map((item, i) =>
    i === idx
      ? {
          ...item,
          task,
          activeTaskProgress: 0,
          activeTaskDuration: meta.durationDays,
        }
      : item
  );
  const msg = `Giao nhiệm vụ "${meta.label}" (${meta.durationDays} ngày) cho đệ tử ${d.name}.`;
  return {
    save: {
      ...save,
      player: {
        ...save.player,
        disciples: nextDisciples,
        discipleLogs: [{ day: save.world.day, text: msg }, ...(save.player.discipleLogs ?? [])].slice(0, 40),
      },
      logs: pushLog(save.logs, save.world.day, 'tong_mon', msg),
    },
    message: msg,
    ok: true,
  };
}

export const DISCIPLE_GUIDE_COOLDOWN_DAYS = 15;

export function careDisciple(
  save: GameSaveData,
  uid: string,
  action: 'gift' | 'guide' | 'heal'
): { save: GameSaveData; message: string; ok: boolean } {
  const idx = save.player.disciples.findIndex((d) => d.uid === uid);
  if (idx < 0) return { save, message: 'Không tìm thấy đệ tử.', ok: false };
  const d = save.player.disciples[idx];
  let player = save.player;
  const nextD: Disciple = { ...d };
  let msg = '';

  if (action === 'gift') {
    if (player.spiritStones < 30) {
      return { save, message: 'Cần 30 linh thạch để ban thưởng cho đệ tử.', ok: false };
    }
    player = { ...player, spiritStones: player.spiritStones - 30 };
    nextD.loyalty = clamp(nextD.loyalty + 14, 0, 100);
    nextD.relation = clamp((nextD.relation ?? 20) + 12, -100, 100);
    if (nextD.status === 'bat_man' && nextD.loyalty >= 45) nextD.status = 'binh_thuong';
    msg = `Ban thưởng 30 linh thạch cho ${d.name}: trung thành và thiện cảm tăng mạnh.`;
  } else if (action === 'guide') {
    if (d.status === 'bi_thuong') {
      return { save, message: `${d.name} đang bị thương, cần chữa trị trước khi chỉ điểm tu hành.`, ok: false };
    }
    if (d.realmIndex >= 9 && d.stage >= 9) {
      return { save, message: `${d.name} đã đạt đỉnh phong Đăng Tiên tầng 9, không thể chỉ điểm tăng tầng thêm.`, ok: false };
    }
    if (d.realmIndex > player.realmIndex || (d.realmIndex === player.realmIndex && d.stage >= player.stage)) {
      return { save, message: `Cảnh giới của ${d.name} đã ngang bằng hoặc vượt ngươi, không thể chỉ điểm thêm.`, ok: false };
    }
    if (d.lastGuideDay !== undefined && save.world.day - d.lastGuideDay < DISCIPLE_GUIDE_COOLDOWN_DAYS) {
      const remain = DISCIPLE_GUIDE_COOLDOWN_DAYS - (save.world.day - d.lastGuideDay);
      return { save, message: `${d.name} cần thêm ${remain} ngày để tiêu hóa tâm pháp vừa lĩnh ngộ.`, ok: false };
    }
    if (player.stats.mp < 20) {
      return { save, message: 'Linh lực không đủ để truyền thụ tâm pháp.', ok: false };
    }
    player = { ...player, stats: { ...player.stats, mp: player.stats.mp - 20 } };
    if (nextD.stage < 9) {
      nextD.stage += 1;
    } else if (nextD.realmIndex < 9) {
      nextD.stage = 1;
      nextD.realmIndex += 1;
      nextD.lifespan += 60;
    }
    nextD.lastGuideDay = save.world.day;
    nextD.loyalty = clamp(nextD.loyalty + 8, 0, 100);
    nextD.relation = clamp((nextD.relation ?? 20) + 8, -100, 100);
    msg = `Chỉ điểm tu hành cho ${d.name}: đột phá tới ${REALMS[nextD.realmIndex].shortName} tầng ${nextD.stage}.`;
  } else if (action === 'heal') {
    if ((nextD.injuryDays ?? 0) <= 0 && nextD.status !== 'bi_thuong') {
      return { save, message: `${d.name} không bị thương.`, ok: false };
    }
    if (getItemQty(player, 'hoi_xuan_dan') >= 1) {
      player = removeItemFromInventory(player, 'hoi_xuan_dan', 1);
      nextD.injuryDays = 0;
      nextD.status = nextD.loyalty < 30 ? 'bat_man' : 'binh_thuong';
      nextD.loyalty = clamp(nextD.loyalty + 10, 0, 100);
      msg = `Dùng 1 Hồi Xuân Đan chữa khỏi thương tích cho ${d.name}.`;
    } else if (player.spiritStones >= 35) {
      player = { ...player, spiritStones: player.spiritStones - 35 };
      nextD.injuryDays = 0;
      nextD.status = nextD.loyalty < 30 ? 'bat_man' : 'binh_thuong';
      nextD.loyalty = clamp(nextD.loyalty + 5, 0, 100);
      msg = `Chi 35 linh thạch chữa trị cho ${d.name}.`;
    } else {
      return { save, message: 'Cần 1 Hồi Xuân Đan hoặc 35 linh thạch.', ok: false };
    }
  }

  player = {
    ...player,
    disciples: player.disciples.map((item, i) => (i === idx ? nextD : item)),
    discipleLogs: [{ day: save.world.day, text: msg }, ...(player.discipleLogs ?? [])].slice(0, 40),
  };
  return {
    save: { ...save, player, logs: pushLog(save.logs, save.world.day, 'tong_mon', msg) },
    message: msg,
    ok: true,
  };
}

export function dismissDisciple(
  save: GameSaveData,
  uid: string
): { save: GameSaveData; message: string; ok: boolean } {
  const hydrated = ensureLivingWorldState(save);
  const d = hydrated.player.disciples.find((x) => x.uid === uid);
  if (!d) return { save, message: 'Không tìm thấy đệ tử.', ok: false };
  const msg = `Đã trục xuất đệ tử ${d.name} khỏi môn hạ.`;
  const player: PlayerState = {
    ...hydrated.player,
    disciples: hydrated.player.disciples.filter((x) => x.uid !== uid),
    discipleLogs: [{ day: hydrated.world.day, text: msg }, ...(hydrated.player.discipleLogs ?? [])].slice(0, 40),
  };
  return {
    save: {
      ...hydrated,
      player,
      world: syncPlayerFactionIntoWorld(player, hydrated.world, { manpowerDelta: -3 }),
      logs: pushLog(hydrated.logs, hydrated.world.day, 'tong_mon', msg),
    },
    message: msg,
    ok: true,
  };
}

export function tickDisciples(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  days: number
): { player: PlayerState; logs: LogEntry[] } {
  if (player.disciples.length === 0 || days <= 0) return { player, logs };
  let nextPlayer = { ...player };
  let nextLogs = logs;
  const dLogs = [...(player.discipleLogs ?? [])];
  const survivors: Disciple[] = [];

  for (const raw of player.disciples) {
    const d: Disciple = {
      ...raw,
      age: raw.age + days / 360,
      relation: raw.relation ?? 25,
      activeTaskProgress: raw.activeTaskProgress ?? 0,
      activeTaskDuration: Math.max(1, raw.activeTaskDuration ?? getDiscipleTaskMeta(raw.task).durationDays),
      status: raw.status ?? 'binh_thuong',
      injuryDays: Math.max(0, raw.injuryDays ?? 0),
    };

    const curInjuryDays = d.injuryDays ?? 0;
    if (curInjuryDays > 0) {
      const nextInjuryDays = Math.max(0, curInjuryDays - days);
      d.injuryDays = nextInjuryDays;
      if (nextInjuryDays === 0 && d.status === 'bi_thuong') {
        d.status = d.loyalty < 30 ? 'bat_man' : 'binh_thuong';
      }
    }

    // Check lifespan
    if (d.age >= d.lifespan) {
      const text = `Đệ tử ${d.name} thọ nguyên cạn kiệt, tọa hóa trong tĩnh thất.`;
      dLogs.unshift({ day: world.day, text });
      nextLogs = pushLog(nextLogs, world.day, 'tong_mon', text);
      continue;
    }

    // Progress task cycle only when not severely injured
    if (d.status !== 'bi_thuong') {
      d.activeTaskProgress = (d.activeTaskProgress ?? 0) + days;
      const meta = getDiscipleTaskMeta(d.task);
      const duration = Math.max(1, d.activeTaskDuration ?? meta.durationDays);
      let cycles = 0;

      while (d.activeTaskProgress >= duration && cycles < 100) {
        cycles += 1;
        d.activeTaskProgress -= duration;
        const successRate = clamp(
          meta.baseSuccessPct + d.realmIndex * 4 + (d.loyalty >= 75 ? 6 : -6),
          25,
          96
        );
        const succeeded = Math.random() * 100 < successRate;

        if (succeeded) {
          if (d.task === 'tu_luyen') {
            if (d.realmIndex >= 9 && d.stage >= 9) {
              d.loyalty = clamp(d.loyalty + 2, 0, 100);
              dLogs.unshift({ day: world.day, text: `${d.name} tu vi đã đạt đỉnh phong Đăng Tiên tầng 9, củng cố đạo tâm.` });
            } else if (d.stage < 9) {
              d.stage += 1;
              d.loyalty = clamp(d.loyalty + 2, 0, 100);
              dLogs.unshift({ day: world.day, text: `${d.name} bế quan tinh tiến tới ${REALMS[d.realmIndex].shortName} tầng ${d.stage}.` });
            } else {
              d.stage = 1;
              d.realmIndex = Math.min(9, d.realmIndex + 1);
              d.lifespan += 50;
              d.loyalty = clamp(d.loyalty + 2, 0, 100);
              dLogs.unshift({ day: world.day, text: `${d.name} đột phá đại cảnh giới lên ${REALMS[d.realmIndex].shortName} tầng ${d.stage}!` });
            }
          } else if (d.task === 'thu_thap') {
            const qty = 1 + Math.floor(Math.random() * 2);
            const herb = Math.random() < 0.7 ? 'linh_cuc_thao' : 'thanh_tam_thao';
            nextPlayer = addItemToInventory(nextPlayer, herb, qty, {
              sourceType: 'disciple',
              sourceLabel: `Đệ tử ${d.name} thu thập`,
              day: world.day,
            });
            const stones = 10 + d.realmIndex * 8;
            nextPlayer.spiritStones += stones;
            dLogs.unshift({ day: world.day, text: `${d.name} thu thập thành công ${qty} ${ITEMS.find((i) => i.id === herb)?.name ?? herb} và ${stones} linh thạch.` });
          } else if (d.task === 'luyen_dan') {
            // Require & consume real herbs — never spawn free pills
            if (getItemQty(nextPlayer, 'linh_cuc_thao') >= 1) {
              nextPlayer = removeItemFromInventory(nextPlayer, 'linh_cuc_thao', 1);
              nextPlayer = addItemToInventory(nextPlayer, 'hoi_xuan_dan', 1, {
                sourceType: 'disciple',
                sourceLabel: `Đệ tử ${d.name} luyện đan`,
                detail: 'Từ Linh Cúc Thảo',
                day: world.day,
              });
              nextPlayer.professionExp = {
                ...nextPlayer.professionExp,
                luyen_dan: nextPlayer.professionExp.luyen_dan + 12,
              };
              dLogs.unshift({ day: world.day, text: `${d.name} tiêu hao 1 Linh Cúc Thảo, luyện thành 1 Hồi Xuân Đan.` });
            } else if (getItemQty(nextPlayer, 'thanh_tam_thao') >= 1) {
              nextPlayer = removeItemFromInventory(nextPlayer, 'thanh_tam_thao', 1);
              nextPlayer = addItemToInventory(nextPlayer, 'tu_khi_dan', 1, {
                sourceType: 'disciple',
                sourceLabel: `Đệ tử ${d.name} luyện đan`,
                detail: 'Từ Thanh Tâm Thảo',
                day: world.day,
              });
              nextPlayer.professionExp = {
                ...nextPlayer.professionExp,
                luyen_dan: nextPlayer.professionExp.luyen_dan + 12,
              };
              dLogs.unshift({ day: world.day, text: `${d.name} tiêu hao 1 Thanh Tâm Thảo, luyện thành 1 Tụ Khí Đan.` });
            } else {
              dLogs.unshift({ day: world.day, text: `${d.name} thiếu linh thảo (Linh Cúc Thảo / Thanh Tâm Thảo), tạm ngưng luyện đan.` });
              break;
            }
          } else if (d.task === 'luyen_khi') {
            // Require & consume real crafting material — never spawn free items
            if (getItemQty(nextPlayer, 'tinh_thiet') >= 1) {
              nextPlayer = removeItemFromInventory(nextPlayer, 'tinh_thiet', 1);
              const out = Math.random() < 0.5 ? 'hoa_dan_phu' : 'kim_cang_phu';
              nextPlayer = addItemToInventory(nextPlayer, out, 1, {
                sourceType: 'disciple',
                sourceLabel: `Đệ tử ${d.name} luyện chế`,
                detail: 'Từ Huyền Tinh Thiết',
                day: world.day,
              });
              nextPlayer.professionExp = {
                ...nextPlayer.professionExp,
                luyen_khi: nextPlayer.professionExp.luyen_khi + 12,
              };
              dLogs.unshift({ day: world.day, text: `${d.name} dùng 1 Huyền Tinh Thiết rèn thành 1 ${ITEMS.find((i) => i.id === out)?.name ?? out}.` });
            } else if (getItemQty(nextPlayer, 'phu_chi') >= 1) {
              nextPlayer = removeItemFromInventory(nextPlayer, 'phu_chi', 1);
              const out = Math.random() < 0.5 ? 'don_phu' : 'hoa_dan_phu';
              nextPlayer = addItemToInventory(nextPlayer, out, 1, {
                sourceType: 'disciple',
                sourceLabel: `Đệ tử ${d.name} vẽ phù`,
                detail: 'Từ Phù Chỉ',
                day: world.day,
              });
              nextPlayer.professionExp = {
                ...nextPlayer.professionExp,
                luyen_khi: nextPlayer.professionExp.luyen_khi + 12,
              };
              dLogs.unshift({ day: world.day, text: `${d.name} dùng 1 Phù Chỉ chế thành 1 ${ITEMS.find((i) => i.id === out)?.name ?? out}.` });
            } else {
              dLogs.unshift({ day: world.day, text: `${d.name} thiếu nguyên liệu (Huyền Tinh Thiết / Phù Chỉ), tạm ngưng rèn tạo.` });
              break;
            }
          } else if (d.task === 'tuan_tra') {
            const repGain = 8 + d.realmIndex * 4;
            const stones = 16 + d.realmIndex * 10;
            nextPlayer.factionReputation += repGain;
            nextPlayer.reputation += Math.floor(repGain * 0.5);
            nextPlayer.spiritStones += stones;
            dLogs.unshift({ day: world.day, text: `${d.name} tuần tra lập công: +${repGain} danh vọng thế lực, +${stones} linh thạch.` });
          } else if (d.task === 'tham_hiem') {
            const stones = 45 + d.realmIndex * 30;
            nextPlayer.spiritStones += stones;
            const rollDrop = Math.random();
            const drop = rollDrop < 0.35 ? 'yeu_dan_1' : rollDrop < 0.7 ? 'xich_linh_chi' : rollDrop < 0.88 ? 'hat_thanh_tam' : 'tran_ky_co_ban';
            nextPlayer = addItemToInventory(nextPlayer, drop, 1, {
              sourceType: 'disciple',
              sourceLabel: `Đệ tử ${d.name} thám hiểm`,
              day: world.day,
            });
            dLogs.unshift({ day: world.day, text: `${d.name} thám hiểm trở về, dâng nộp ${ITEMS.find((i) => i.id === drop)?.name ?? drop} và ${stones} linh thạch!` });
          } else if (d.task === 'ho_dong_phu') {
            const stones = 12 + d.realmIndex * 6;
            nextPlayer.spiritStones += stones;
            if (nextPlayer.cave && nextPlayer.cave.status !== 'none') {
              const boostedPlots = nextPlayer.cave.gardenPlots.map((pl) =>
                pl.seedItemId && !pl.ready ? { ...pl, qualityScore: clamp(pl.qualityScore + 4, 0, 100) } : pl
              );
              nextPlayer = {
                ...nextPlayer,
                cave: {
                  ...nextPlayer.cave,
                  safety: clamp(nextPlayer.cave.safety + 2, 0, 100),
                  gardenPlots: boostedPlots,
                },
              };
            }
            const herb = Math.random() < 0.65 ? 'linh_cuc_thao' : 'hat_linh_cuc';
            nextPlayer = addItemToInventory(nextPlayer, herb, 1, {
              sourceType: 'disciple',
              sourceLabel: `Đệ tử ${d.name} hộ động phủ`,
              day: world.day,
            });
            dLogs.unshift({
              day: world.day,
              text: `${d.name} chăm sóc động phủ & dược viên: +1 ${ITEMS.find((i) => i.id === herb)?.name ?? herb}, +${stones} linh thạch.`,
            });
          }
        } else {
          // Failed cycle
          d.loyalty = clamp(d.loyalty - 5, 0, 100);
          if (Math.random() * 100 < meta.injuryRiskPct) {
            d.status = 'bi_thuong';
            d.injuryDays = 10 + Math.floor(Math.random() * 10);
            const text = `${d.name} thất bại khi ${meta.label.toLowerCase()} và bị thương (${d.injuryDays} ngày tĩnh dưỡng).`;
            dLogs.unshift({ day: world.day, text });
            nextLogs = pushLog(nextLogs, world.day, 'tong_mon', text);
            break;
          } else {
            dLogs.unshift({ day: world.day, text: `${d.name} thực hiện ${meta.label.toLowerCase()} chưa đạt kết quả như ý (-5 trung thành).` });
            if (d.loyalty <= 10) break;
          }
        }
      }
    }

    // Discontent / departure risk scaled per actual day elapsed
    if (d.loyalty < 30) {
      if (d.status !== 'bi_thuong') d.status = 'bat_man';
      if (d.loyalty <= 10 && runDailyProbability(days, 0.03) > 0) {
        const text = `Đệ tử ${d.name} vì bất mãn lâu ngày đã âm thầm rời bỏ môn hạ!`;
        dLogs.unshift({ day: world.day, text });
        nextLogs = pushLog(nextLogs, world.day, 'tong_mon', text);
        continue;
      }
    }

    survivors.push(d);
  }

  return {
    player: {
      ...nextPlayer,
      disciples: survivors,
      discipleLogs: dLogs.slice(0, 40),
    },
    logs: nextLogs,
  };
}

// ---------------------------------------------------------------------------
// 6. FACTIONS & DIPLOMACY (THẾ LỰC)
// ---------------------------------------------------------------------------

export function interactWithFaction(
  save: GameSaveData,
  factionId: string,
  action: 'donate' | 'befriend' | 'provoke' | 'ally' | 'break_ally'
): { save: GameSaveData; message: string; ok: boolean; daysSpent?: number } {
  const hydrated = ensureLivingWorldState(save);
  const factions = { ...(hydrated.world.factions ?? {}) };
  const target = factions[factionId];
  if (!target || target.isPlayerFaction) {
    return { save, message: 'Không tìm thấy thế lực hợp lệ.', ok: false };
  }
  if (target.destroyed) {
    return { save, message: `${target.name} đã diệt vong, không thể ngoại giao hay giao dịch.`, ok: false };
  }

  let player = hydrated.player;
  let world = hydrated.world;
  let logs = hydrated.logs;
  const relations = { ...(player.factionRelations ?? {}) };
  const curRel = relations[factionId] ?? 0;
  let msg = '';
  let daysSpent = 0;

  if (action === 'donate') {
    const cost = 100;
    if (player.spiritStones < cost) {
      return { save, message: `Cần ${cost} linh thạch để quyên góp cho ${target.name}.`, ok: false };
    }
    player = { ...player, spiritStones: player.spiritStones - cost };
    factions[factionId] = recomputeFactionPower({
      ...target,
      resources: target.resources + cost,
      reputation: target.reputation + 15,
    });
    relations[factionId] = clamp(curRel + 16, -100, 100);
    player = { ...player, factionRelations: relations };
    if (player.sectId === factionId) {
      player = { ...player, sectContrib: player.sectContrib + 35 };
    }
    world = { ...world, factions };
    if (target.alignment === 'Chính đạo') {
      const k = recordKarma(player, world, logs, 6, `Hỗ trợ ${target.name}`, factionId);
      player = k.player;
      world = k.world;
      logs = k.logs;
    } else if (target.alignment === 'Ma đạo') {
      const k = recordKarma(player, world, logs, -6, `Tài trợ ${target.name}`, factionId);
      player = k.player;
      world = k.world;
      logs = k.logs;
    }
    const netRelDelta = ((player.factionRelations ?? {})[factionId] ?? 0) - curRel;
    const sign = netRelDelta >= 0 ? `+${netRelDelta}` : `${netRelDelta}`;
    msg = `Quyên góp 100 linh thạch cho ${target.name}: quan hệ ${sign} (gồm cả tác động nhân quả).`;
  } else if (action === 'befriend') {
    const effSense = computeEffectiveStatsInternal(player).spiritSense;
    const bias = getKarmaRelationBiasForAlignment(player.karma, target.alignment);
    const delta = 8 + Math.floor(effSense / 45) + bias;
    relations[factionId] = clamp(curRel + delta, -100, 100);
    player = { ...player, factionRelations: relations };
    daysSpent = 3;
    msg = `Giao hảo với ${target.name} trong 3 ngày: quan hệ ${delta >= 0 ? '+' : ''}${delta}.`;
  } else if (action === 'provoke') {
    relations[factionId] = clamp(curRel - 25, -100, 100);
    player = { ...player, factionRelations: relations };
    if (factions.player_faction) {
      factions[factionId] = {
        ...target,
        diplomacy: { ...target.diplomacy, player_faction: 'hostile' },
      };
      factions.player_faction = {
        ...factions.player_faction,
        diplomacy: { ...factions.player_faction.diplomacy, [factionId]: 'hostile' },
      };
    }
    world = { ...world, worldTension: clamp(world.worldTension + 8, 0, 100) };
    daysSpent = 1;
    msg = `Khiêu khích ${target.name}! Quan hệ -25, căng thẳng thế giới tăng lên.`;
  } else if (action === 'ally') {
    if (!player.factionName || !factions.player_faction) {
      return { save, message: 'Bạn cần khai lập thế lực riêng trước khi kết minh.', ok: false };
    }
    if (factions.player_faction.diplomacy[factionId] === 'ally') {
      return { save, message: `${player.factionName} và ${target.name} đã là đồng minh.`, ok: false };
    }
    if (curRel < 45) {
      return { save, message: `Cần quan hệ đạt ít nhất +45 với ${target.name} để kết minh (hiện tại ${curRel}).`, ok: false };
    }
    factions[factionId] = {
      ...target,
      diplomacy: { ...target.diplomacy, player_faction: 'ally' },
    };
    factions.player_faction = {
      ...factions.player_faction,
      diplomacy: { ...factions.player_faction.diplomacy, [factionId]: 'ally' },
    };
    msg = `${player.factionName} và ${target.name} chính thức kết thành đồng minh!`;
  } else if (action === 'break_ally') {
    if (!player.factionName || !factions.player_faction) {
      return { save, message: 'Bạn chưa khai lập thế lực riêng.', ok: false };
    }
    if (factions.player_faction.diplomacy[factionId] !== 'ally') {
      return { save, message: `Hiện chưa kết minh với ${target.name}.`, ok: false };
    }
    factions[factionId] = {
      ...target,
      diplomacy: { ...target.diplomacy, player_faction: 'neutral' },
    };
    factions.player_faction = {
      ...factions.player_faction,
      diplomacy: { ...factions.player_faction.diplomacy, [factionId]: 'neutral' },
    };
    relations[factionId] = clamp(curRel - 30, -100, 100);
    player = { ...player, factionRelations: relations };
    world = { ...world, factions };
    const k = recordKarma(player, world, logs, -5, `Hủy liên minh với ${target.name}`, factionId);
    player = k.player;
    world = k.world;
    logs = k.logs;
    msg = `Đã chính thức hủy liên minh với ${target.name} (quan hệ giảm mạnh).`;
  }

  world = syncPlayerFactionIntoWorld(player, { ...world, factions });
  logs = pushLog(logs, world.day, 'tong_mon', msg);
  return { save: { ...hydrated, player, world, logs }, message: msg, ok: true, daysSpent: daysSpent > 0 ? daysSpent : undefined };
}

export function upgradePlayerFaction(
  save: GameSaveData
): { save: GameSaveData; message: string; ok: boolean } {
  const hydrated = ensureLivingWorldState(save);
  const player = hydrated.player;
  if (!player.factionName) {
    return { save, message: 'Bạn chưa khai lập thế lực.', ok: false };
  }
  if (player.factionLevel >= 5) {
    return { save, message: 'Thế lực đã đạt cấp tối đa (Cấp 5).', ok: false };
  }
  const reqStones = 350 * player.factionLevel;
  const reqRep = 120 * player.factionLevel;
  if (player.spiritStones < reqStones) {
    return { save, message: `Cần ${reqStones} linh thạch để nâng cấp thế lực.`, ok: false };
  }
  if (player.factionReputation < reqRep) {
    return { save, message: `Cần ${reqRep} danh vọng thế lực để nâng cấp.`, ok: false };
  }
  const nextPlayer: PlayerState = {
    ...player,
    spiritStones: player.spiritStones - reqStones,
    factionLevel: player.factionLevel + 1,
    reputation: player.reputation + 80,
  };
  const nextWorld = syncPlayerFactionIntoWorld(nextPlayer, hydrated.world, { manpowerDelta: 6 });
  const msg = `${player.factionName} thăng cấp lên Cấp ${nextPlayer.factionLevel}! Uy danh vang khắp Đông Vực.`;
  return {
    save: {
      ...hydrated,
      player: nextPlayer,
      world: nextWorld,
      logs: pushLog(hydrated.logs, nextWorld.day, 'tong_mon', msg),
    },
    message: msg,
    ok: true,
  };
}

// ---------------------------------------------------------------------------
// 7. AUCTION HOUSE (ĐẤU GIÁ HỘI)
// ---------------------------------------------------------------------------

const AUCTION_POOL_IDS = [
  'truc_co_dan',
  'ket_dan_dan',
  'dien_tho_dan',
  'cuu_chuyen_dan',
  'huyen_thiet_dao',
  'tu_loi_kiem',
  'han_ngoc_giap',
  'chu_tuoc_ao',
  'hon_don_chau',
  'sach_thanh_van_kiem',
  'sach_chu_tuoc',
  'sach_cuu_tieu',
  'yeu_dan_2',
  'yeu_dan_3',
  'trung_linh_ho',
  'trung_huyen_quy',
  'trung_kim_dieu',
  'loi_kim',
  'han_ngoc',
];

export function generateAuction(world: WorldState): AuctionState {
  const round = (world.auctionRound ?? 0) + 1;
  const available = AUCTION_POOL_IDS
    .map((id) => ITEMS.find((i) => i.id === id))
    .filter((it): it is (typeof ITEMS)[number] => Boolean(it && !it.isSectExclusive && !it.exclusiveSectId));
  const randFn = world.simRngState !== undefined ? () => nextWorldRandom(world) : Math.random;
  const shuffled = shuffleArray(available, randFn).slice(0, 4);

  const sellers = ['Huyết Nguyệt Minh', 'Lâm Gia Trang', 'Tán tu thần bí', 'Thanh Vân Tông'];
  const lots: AuctionLot[] = shuffled.map((item, idx) => {
    const startPrice = Math.max(40, Math.round(item!.price * 0.72));
    return {
      id: `lot_${round}_${idx}_${item!.id}`,
      itemId: item!.id,
      qty: 1,
      startPrice,
      currentBid: startPrice,
      highestBidderId: null,
      highestBidderName: null,
      highestBidderType: null,
      sold: false,
      sellerName: sellers[idx % sellers.length],
      escrowedStones: 0,
    };
  });

  return {
    id: `auc_${round}_${world.day}`,
    round,
    locationId: 'phuong_thi',
    status: 'open',
    startDay: world.day,
    endDay: world.day + 15,
    lots,
    bidHistory: [],
    settled: false,
  };
}

export function getPlayerReservedAuctionStones(auction: AuctionState | null | undefined, excludeLotId?: string): number {
  if (!auction || auction.status === 'settled' || auction.settled) return 0;
  return auction.lots.reduce((sum, lot) => {
    if (lot.sold || lot.id === excludeLotId) return sum;
    if (lot.highestBidderType === 'player' && lot.highestBidderId === 'player') {
      return sum + Math.max(0, Math.floor(lot.escrowedStones ?? 0));
    }
    return sum;
  }, 0);
}

export function startAuctionNow(save: GameSaveData): { save: GameSaveData; message: string; ok: boolean } {
  const hydrated = ensureLivingWorldState(save);
  const existing = hydrated.world.auction;
  if (existing && existing.status === 'open') {
    return { save: hydrated, message: 'Đấu giá hội hiện đang diễn ra.', ok: false };
  }
  if (existing && existing.status === 'ended' && !existing.settled) {
    return { save: hydrated, message: 'Vui lòng tất toán phiên đấu giá đã kết thúc trước khi mở kỳ mới.', ok: false };
  }
  const auc = generateAuction(hydrated.world);
  const msg = `Phường Thị mở màn Đấu Giá Hội kỳ ${auc.round} (${auc.lots.length} bảo vật, kéo dài 15 ngày).`;
  return {
    save: {
      ...hydrated,
      world: {
        ...hydrated.world,
        auction: auc,
        auctionRound: auc.round,
        auctionDaysLeft: 15,
      },
      logs: pushLog(hydrated.logs, hydrated.world.day, 'dau_gia', msg),
    },
    message: msg,
    ok: true,
  };
}

export function placeAuctionBid(
  save: GameSaveData,
  lotId: string,
  amount: number
): { save: GameSaveData; message: string; ok: boolean } {
  const hydrated = ensureLivingWorldState(save);
  const auc = hydrated.world.auction;
  if (!auc || auc.status !== 'open' || auc.settled) {
    return { save: hydrated, message: 'Hiện không có phiên đấu giá nào đang mở.', ok: false };
  }
  const lotIdx = auc.lots.findIndex((l) => l.id === lotId);
  if (lotIdx < 0) return { save: hydrated, message: 'Không tìm thấy vật phẩm đấu giá.', ok: false };
  const lot = auc.lots[lotIdx];
  if (lot.sold) return { save: hydrated, message: 'Vật phẩm này đã kết thúc giao dịch.', ok: false };

  // Block player from outbidding themselves
  if (lot.highestBidderType === 'player' && lot.highestBidderId === 'player') {
    return { save: hydrated, message: 'Ngươi đang là người trả giá cao nhất cho bảo vật này.', ok: false };
  }

  const minBid = lot.highestBidderId ? lot.currentBid + Math.max(15, Math.round(lot.currentBid * 0.08)) : lot.startPrice;
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
    return { save: hydrated, message: 'Giá đấu phải là số nguyên dương hợp lệ.', ok: false };
  }
  const cleanAmount = amount;
  if (cleanAmount < minBid) {
    return { save: hydrated, message: `Giá đặt tối thiểu là ${minBid} linh thạch.`, ok: false };
  }

  // Real escrow: player.spiritStones is already net of deposits locked on other active lots
  if (hydrated.player.spiritStones < cleanAmount) {
    return {
      save: hydrated,
      message: `Linh thạch khả dụng không đủ (hiện có ${hydrated.player.spiritStones} LT, cần ${cleanAmount} LT).`,
      ok: false,
    };
  }

  // Atomically refund previous NPC/faction highest bidder exactly once before locking player's escrow
  const refunded = refundAuctionBidder(
    lot,
    hydrated.player,
    hydrated.npcs,
    { ...(hydrated.world.factions ?? {}) },
    hydrated.world.day,
    hydrated.logs,
    'Bị vượt giá đấu giá'
  );

  const nextPlayer: PlayerState = {
    ...refunded.player,
    spiritStones: refunded.player.spiritStones - cleanAmount,
  };
  const itemName = ITEMS.find((i) => i.id === lot.itemId)?.name ?? lot.itemId;
  const nextLots = auc.lots.map((l, i) =>
    i === lotIdx
      ? {
          ...l,
          currentBid: cleanAmount,
          highestBidderId: 'player',
          highestBidderName: nextPlayer.name,
          highestBidderType: 'player' as const,
          escrowedStones: cleanAmount,
        }
      : l
  );
  const nextHistory = [
    {
      day: hydrated.world.day,
      bidderName: nextPlayer.name,
      bidderType: 'player' as const,
      lotId,
      amount: cleanAmount,
    },
    ...auc.bidHistory,
  ].slice(0, 40);

  const msg = `Bạn đặt giá ${cleanAmount} linh thạch cho ${itemName} (đã giữ cọc ${cleanAmount} LT).`;
  return {
    save: {
      ...hydrated,
      player: nextPlayer,
      npcs: refunded.npcs,
      world: {
        ...hydrated.world,
        factions: refunded.factions,
        auction: { ...auc, lots: nextLots, bidHistory: nextHistory },
      },
      logs: pushLog(refunded.logs, hydrated.world.day, 'dau_gia', msg),
    },
    message: msg,
    ok: true,
  };
}

export function advanceAuction(
  world: WorldState,
  playerIn: PlayerState,
  npcsIn: NpcState[],
  logsIn: LogEntry[],
  days: number
): { world: WorldState; player: PlayerState; npcs: NpcState[]; logs: LogEntry[] } {
  const auc = world.auction;
  if (!auc || auc.status !== 'open' || auc.settled) {
    return { world, player: playerIn, npcs: npcsIn, logs: logsIn };
  }

  const workingWorld: WorldState = { ...world };
  const randFn = () =>
    workingWorld.simRngState !== undefined ? nextWorldRandom(workingWorld) : Math.random();

  let nextPlayer = playerIn;
  let nextNpcs = npcsIn.map((n) => ({ ...n }));
  let nextFactions: Record<string, FactionState> = { ...(workingWorld.factions ?? {}) };
  const nextLots = auc.lots.map((l) => ({ ...l }));
  const nextHistory = [...auc.bidHistory];
  let nextLogs = logsIn;

  // Competitive bidding scaled by actual active open days in this step (no arbitrary day cap)
  const prevDay = workingWorld.day - Math.max(0, days);
  const activeDays = Math.max(0, Math.min(days, auc.endDay - prevDay));
  const pBidPerDay = 0.09;

  for (let d = 0; d < activeDays; d += 1) {
    const bidDay = prevDay + d + 1;
    for (let i = 0; i < nextLots.length; i += 1) {
      const lot = nextLots[i];
      if (lot.sold || randFn() >= pBidPerDay) continue;
      const item = ITEMS.find((x) => x.id === lot.itemId);
      if (!item) continue;
      const maxWilling = Math.round(item.price * 1.18);
      const nextMin = lot.highestBidderId
        ? lot.currentBid + Math.max(15, Math.round(lot.currentBid * 0.08))
        : lot.startPrice;
      if (nextMin > maxWilling) continue;

      const aliveNpcs = nextNpcs.filter((n) => n.alive && n.spiritStones >= nextMin && n.id !== lot.highestBidderId);
      const eligibleFactions = Object.values(nextFactions).filter(
        (f) => !f.isPlayerFaction && !f.destroyed && f.resources >= nextMin * 2 && f.id !== lot.highestBidderId
      );

      const useNpc = aliveNpcs.length > 0 && (eligibleFactions.length === 0 || randFn() < 0.6);
      if (useNpc) {
        const npc = aliveNpcs[Math.floor(randFn() * aliveNpcs.length)];
        // Refund previous bidder (player/NPC/faction) exactly once before deducting NPC escrow
        const refunded = refundAuctionBidder(lot, nextPlayer, nextNpcs, nextFactions, bidDay, nextLogs, 'Bị vượt giá đấu giá');
        nextPlayer = refunded.player;
        nextNpcs = refunded.npcs;
        nextFactions = refunded.factions;
        nextLogs = refunded.logs;

        const npcIdx = nextNpcs.findIndex((n) => n.id === npc.id);
        if (npcIdx < 0 || !nextNpcs[npcIdx].alive || nextNpcs[npcIdx].spiritStones < nextMin) continue;
        nextNpcs[npcIdx] = {
          ...nextNpcs[npcIdx],
          spiritStones: nextNpcs[npcIdx].spiritStones - nextMin,
        };
        lot.currentBid = nextMin;
        lot.highestBidderId = npc.id;
        lot.highestBidderName = npc.name;
        lot.highestBidderType = 'npc';
        lot.escrowedStones = nextMin;
        nextHistory.unshift({
          day: bidDay,
          bidderName: npc.name,
          bidderType: 'npc',
          lotId: lot.id,
          amount: nextMin,
        });
      } else if (eligibleFactions.length > 0) {
        const fac = eligibleFactions[Math.floor(randFn() * eligibleFactions.length)];
        const refunded = refundAuctionBidder(lot, nextPlayer, nextNpcs, nextFactions, bidDay, nextLogs, 'Bị vượt giá đấu giá');
        nextPlayer = refunded.player;
        nextNpcs = refunded.npcs;
        nextFactions = refunded.factions;
        nextLogs = refunded.logs;

        const curFac = nextFactions[fac.id];
        if (!curFac || curFac.destroyed || curFac.resources < nextMin * 2) continue;
        nextFactions[fac.id] = recomputeFactionPower({
          ...curFac,
          resources: curFac.resources - nextMin,
        });
        lot.currentBid = nextMin;
        lot.highestBidderId = fac.id;
        lot.highestBidderName = fac.name;
        lot.highestBidderType = 'faction';
        lot.escrowedStones = nextMin;
        nextHistory.unshift({
          day: bidDay,
          bidderName: fac.name,
          bidderType: 'faction',
          lotId: lot.id,
          amount: nextMin,
        });
      }
    }
  }

  let status: AuctionState['status'] = auc.status;
  if (workingWorld.day >= auc.endDay) {
    status = 'ended';
    nextLogs = pushLog(
      nextLogs,
      workingWorld.day,
      'dau_gia',
      `Đấu Giá Hội kỳ ${auc.round} đã đóng phiên! Hãy tất toán để nhận bảo vật đã trúng thầu.`
    );
  }

  return {
    world: {
      ...workingWorld,
      factions: nextFactions,
      auction: {
        ...auc,
        status,
        lots: nextLots,
        bidHistory: nextHistory.slice(0, 40),
      },
      auctionDaysLeft: Math.max(0, auc.endDay - workingWorld.day),
    },
    player: nextPlayer,
    npcs: nextNpcs,
    logs: nextLogs,
  };
}

export function settleAuctionNow(save: GameSaveData): { save: GameSaveData; message: string; ok: boolean } {
  const hydrated = ensureLivingWorldState(save);
  const auc = hydrated.world.auction;
  if (!auc || auc.settled || auc.status === 'settled') {
    return { save: hydrated, message: 'Không có phiên đấu giá nào cần tất toán.', ok: false };
  }
  if (auc.status !== 'ended') {
    return { save: hydrated, message: 'Phiên đấu giá chưa kết thúc, chưa thể tất toán.', ok: false };
  }

  let player = hydrated.player;
  let npcs = hydrated.npcs.map((n) => ({ ...n, memories: [...n.memories] }));
  const factions: Record<string, FactionState> = { ...(hydrated.world.factions ?? {}) };
  let logs = hydrated.logs;
  const wonNames: string[] = [];
  const defaultNames: string[] = [];
  const wonNpcIds: string[] = [];
  const wonFactionIds: string[] = [];
  let totalFinalized = 0;

  const settledLots: AuctionLot[] = auc.lots.map((lot) => {
    if (lot.sold) return lot;
    const escrow = Math.max(0, Math.floor(lot.escrowedStones ?? 0));
    const itemName = ITEMS.find((i) => i.id === lot.itemId)?.name ?? lot.itemId;

    if (lot.highestBidderType === 'player' && lot.highestBidderId === 'player') {
      const remainingOwed = Math.max(0, lot.currentBid - escrow);
      if (player.spiritStones >= remainingOwed) {
        if (remainingOwed > 0) {
          player = { ...player, spiritStones: player.spiritStones - remainingOwed };
        }
        player = addItemToInventory(player, lot.itemId, lot.qty, {
          sourceType: 'auction',
          sourceLabel: `Đấu giá hội kỳ ${auc.round}`,
          detail: `Trúng thầu ${lot.currentBid} LT`,
          day: hydrated.world.day,
        });
        totalFinalized += lot.currentBid;
        wonNames.push(itemName);
        return { ...lot, sold: true, escrowedStones: 0 };
      }
      // Explicit default handling: refund partial escrow, do NOT mark lot as sold, clear winner
      if (escrow > 0) {
        player = { ...player, spiritStones: player.spiritStones + escrow };
      }
      defaultNames.push(itemName);
      logs = pushLog(
        logs,
        hydrated.world.day,
        'dau_gia',
        `Không đủ linh thạch tất toán ${itemName} (vỡ cọc): hoàn ${escrow} LT đã giữ, giao dịch hủy và bảo vật không được bán.`
      );
      return {
        ...lot,
        sold: false,
        escrowedStones: 0,
        highestBidderId: null,
        highestBidderName: null,
        highestBidderType: null,
      };
    }

    if (lot.highestBidderType === 'npc' && lot.highestBidderId) {
      const npcIdx = npcs.findIndex((n) => n.id === lot.highestBidderId);
      const remainingOwed = Math.max(0, lot.currentBid - escrow);
      if (npcIdx >= 0 && npcs[npcIdx].alive && npcs[npcIdx].spiritStones >= remainingOwed) {
        npcs[npcIdx] = {
          ...npcs[npcIdx],
          spiritStones: npcs[npcIdx].spiritStones - remainingOwed,
          memories: [
            { day: hydrated.world.day, text: `Trúng thầu ${itemName} (${lot.currentBid} LT) tại Đấu Giá Hội kỳ ${auc.round}.` },
            ...npcs[npcIdx].memories,
          ].slice(0, 8),
        };
        if (!wonNpcIds.includes(npcs[npcIdx].id)) wonNpcIds.push(npcs[npcIdx].id);
        return { ...lot, sold: true, escrowedStones: 0 };
      }
      if (npcIdx >= 0 && escrow > 0) {
        npcs[npcIdx] = { ...npcs[npcIdx], spiritStones: npcs[npcIdx].spiritStones + escrow };
      }
      return {
        ...lot,
        sold: false,
        escrowedStones: 0,
        highestBidderId: null,
        highestBidderName: null,
        highestBidderType: null,
      };
    }

    if (lot.highestBidderType === 'faction' && lot.highestBidderId) {
      const fac = factions[lot.highestBidderId];
      const remainingOwed = Math.max(0, lot.currentBid - escrow);
      if (fac && !fac.destroyed && fac.resources >= remainingOwed) {
        factions[fac.id] = recomputeFactionPower({
          ...fac,
          resources: fac.resources - remainingOwed,
          reputation: fac.reputation + 10,
        });
        if (!wonFactionIds.includes(fac.id)) wonFactionIds.push(fac.id);
        return { ...lot, sold: true, escrowedStones: 0 };
      }
      if (fac && escrow > 0) {
        factions[fac.id] = recomputeFactionPower({ ...fac, resources: fac.resources + escrow });
      }
      return {
        ...lot,
        sold: false,
        escrowedStones: 0,
        highestBidderId: null,
        highestBidderName: null,
        highestBidderType: null,
      };
    }

    return { ...lot, sold: false, escrowedStones: 0 };
  });

  const nextAuction: AuctionState = {
    ...auc,
    status: 'settled',
    settled: true,
    lots: settledLots,
  };

  let msg = '';
  if (wonNames.length > 0) {
    msg = `Tất toán Đấu Giá Hội kỳ ${auc.round}: nhận ${wonNames.join(', ')} (tổng giá trị ${totalFinalized} LT, đã tất toán cọc).`;
  } else if (defaultNames.length > 0) {
    msg = `Tất toán Đấu Giá Hội kỳ ${auc.round}: ${defaultNames.join(', ')} bị hủy do không đủ linh thạch.`;
  } else {
    msg = `Tất toán Đấu Giá Hội kỳ ${auc.round}: không trúng thầu bảo vật nào.`;
  }
  const soldLotsCount = settledLots.filter((l) => l.sold).length;
  const auctionWorldBase: WorldState = {
    ...hydrated.world,
    factions,
    auction: nextAuction,
    auctionDaysLeft: 60,
  };
  const evtRes = recordWorldEvent(
    auctionWorldBase,
    logs,
    {
      id: `evt_auction_end_r${auc.round}_d${hydrated.world.day}`,
      kind: 'dau_gia_ket_thuc',
      title: `Đấu Giá Hội kỳ ${auc.round} hạ màn`,
      summary:
        soldLotsCount > 0
          ? `Có ${soldLotsCount}/${settledLots.length} bảo vật tìm được chủ nhân.${wonNames.length > 0 ? ` Ngươi trúng thầu: ${wonNames.join(', ')}.` : ''}`
          : `Phiên đấu giá kỳ ${auc.round} khép lại không có bảo vật nào chốt giá thành công.`,
      startDay: hydrated.world.day,
      locationId: auc.locationId || 'phuong_thi',
      status: 'resolved',
      affectedNpcIds: wonNpcIds.length > 0 ? wonNpcIds : undefined,
      affectedFactionIds: wonFactionIds.length > 0 ? wonFactionIds : undefined,
      importance: wonNames.length > 0 ? 'major' : 'normal',
    },
    'dau_gia'
  );

  return {
    save: {
      ...hydrated,
      player,
      npcs,
      world: evtRes.world,
      logs: evtRes.logs,
    },
    message: msg,
    ok: true,
  };
}

// ---------------------------------------------------------------------------
// 8. SECT WARS (CHIẾN TRANH TÔNG MÔN)
// ---------------------------------------------------------------------------

export function declareFactionWar(
  save: GameSaveData,
  attackerId: string,
  defenderId: string,
  cause: string
): { save: GameSaveData; message: string; ok: boolean } {
  const hydrated = ensureLivingWorldState(save);
  const factions = { ...(hydrated.world.factions ?? {}) };
  const attacker = factions[attackerId];
  const defender = factions[defenderId];
  if (!attacker || !defender || attackerId === defenderId) {
    return { save: hydrated, message: 'Cặp thế lực khai chiến không hợp lệ.', ok: false };
  }
  if (attacker.destroyed || defender.destroyed) {
    return { save: hydrated, message: 'Không thể khai chiến với thế lực đã diệt vong.', ok: false };
  }
  if (attacker.diplomacy[defenderId] === 'ally' || defender.diplomacy[attackerId] === 'ally') {
    return {
      save: hydrated,
      message: `Không thể tuyên chiến khi đang là đồng minh với ${defender.name}. Hãy hủy liên minh trước.`,
      ok: false,
    };
  }
  const wars = hydrated.world.wars ?? [];
  const exists = wars.some(
    (w) =>
      (w.status === 'preparing' || w.status === 'active') &&
      ((w.attackerId === attackerId && w.defenderId === defenderId) ||
        (w.attackerId === defenderId && w.defenderId === attackerId))
  );
  if (exists) {
    return { save: hydrated, message: 'Hai thế lực này đang trong tình trạng chiến tranh.', ok: false };
  }
  const targetLocationId = defender.territories[0] ?? 'u_minh_lam';
  const war: FactionWarState = {
    id: makeUid('war'),
    attackerId,
    defenderId,
    cause,
    targetLocationId,
    status: 'preparing',
    startDay: hydrated.world.day,
    warScore: 0,
    attackerCasualties: 0,
    defenderCasualties: 0,
  };
  factions[attackerId] = { ...attacker, diplomacy: { ...attacker.diplomacy, [defenderId]: 'hostile' } };
  factions[defenderId] = { ...defender, diplomacy: { ...defender.diplomacy, [attackerId]: 'hostile' } };
  const msg = `Bùng nổ xung đột! ${attacker.name} tuyên chiến với ${defender.name} vì "${cause}".`;
  return {
    save: {
      ...hydrated,
      world: {
        ...hydrated.world,
        factions,
        wars: [war, ...wars].slice(0, 20),
        sectWarActive: true,
        worldTension: clamp(hydrated.world.worldTension + 16, 0, 100),
        lastWarDay: hydrated.world.day,
      },
      logs: pushLog(hydrated.logs, hydrated.world.day, 'chien_tranh', msg),
    },
    message: msg,
    ok: true,
  };
}

export const WAR_MEDIATE_COST = 100;
export const WAR_MEDIATE_COOLDOWN_DAYS = 15;

export function participateInWar(
  save: GameSaveData,
  warId: string,
  sideFactionId: string,
  mode: 'skirmish' | 'supply' | 'mediate',
  effectiveStats?: PlayerState['stats']
): { save: GameSaveData; message: string; ok: boolean; daysSpent?: number } {
  const hydrated = ensureLivingWorldState(save);
  const wars = [...(hydrated.world.wars ?? [])];
  const warIdx = wars.findIndex((w) => w.id === warId);
  if (warIdx < 0) return { save: hydrated, message: 'Không tìm thấy cuộc chiến này.', ok: false };
  const war = { ...wars[warIdx] };
  if (war.status === 'ended' || war.status === 'truce') {
    return { save: hydrated, message: 'Cuộc chiến này đã khép lại.', ok: false };
  }
  if (war.status !== 'active') {
    return {
      save: hydrated,
      message: 'Chiến tranh đang trong giai đoạn dàn trận, chưa thể giao tranh, chi viện hay hòa giải.',
      ok: false,
    };
  }
  const factions = { ...(hydrated.world.factions ?? {}) };
  const isAttacker = sideFactionId === war.attackerId;
  if (!isAttacker && sideFactionId !== war.defenderId && mode !== 'mediate') {
    return { save: hydrated, message: 'Phe tham gia không hợp lệ.', ok: false };
  }

  let player = hydrated.player;
  let world = hydrated.world;
  let logs = hydrated.logs;
  const eff = effectiveStats ?? computeEffectiveStatsInternal(player);
  let msg = '';
  let daysSpent = 0;

  if (mode === 'supply') {
    const enemyOfPlayerFaction =
      player.factionName &&
      ((war.attackerId === 'player_faction' && sideFactionId === war.defenderId) ||
        (war.defenderId === 'player_faction' && sideFactionId === war.attackerId));
    if (enemyOfPlayerFaction) {
      return { save: hydrated, message: 'Không thể chi viện cho phe đang giao chiến trực tiếp với thế lực của ngươi.', ok: false };
    }
    const relWithSide = (player.factionRelations ?? {})[sideFactionId] ?? 0;
    if (sideFactionId !== 'player_faction' && relWithSide <= -50) {
      return { save: hydrated, message: 'Quan hệ quá thù địch, đối phương từ chối nhận chi viện từ ngươi.', ok: false };
    }
    if (player.spiritStones < 80) {
      return { save: hydrated, message: 'Cần 80 linh thạch để chi viện quân lương.', ok: false };
    }
    player = { ...player, spiritStones: player.spiritStones - 80, reputation: player.reputation + 18 };
    const fac = factions[sideFactionId];
    if (fac) {
      factions[sideFactionId] = recomputeFactionPower({ ...fac, resources: fac.resources + 80 });
    }
    war.warScore = clamp(war.warScore + (isAttacker ? 14 : -14), -100, 100);
    const relations = { ...(player.factionRelations ?? {}) };
    if (sideFactionId !== 'player_faction') {
      relations[sideFactionId] = clamp((relations[sideFactionId] ?? 0) + 14, -100, 100);
      player = { ...player, factionRelations: relations };
    }
    daysSpent = 1;
    msg = `Chi viện 80 linh thạch cho ${fac?.name ?? sideFactionId}: chuyển biến cục diện (+14 thế chiến).`;
  } else if (mode === 'skirmish') {
    const enemyFac = factions[isAttacker ? war.defenderId : war.attackerId];
    const powerScore = eff.atk * 2 + eff.def + player.realmIndex * 90;
    const foeScore = (enemyFac?.power ?? 800) * 0.25 + 160;
    const win = powerScore * (0.8 + Math.random() * 0.45) >= foeScore;
    daysSpent = 4;
    if (win) {
      const rewardStones = 60 + player.realmIndex * 40;
      player = { ...player, spiritStones: player.spiritStones + rewardStones, reputation: player.reputation + 28, wins: player.wins + 1 };
      if (player.sectId === sideFactionId) {
        player = { ...player, sectContrib: player.sectContrib + 60 };
      }
      war.warScore = clamp(war.warScore + (isAttacker ? 22 : -22), -100, 100);
      if (isAttacker) war.defenderCasualties += 5;
      else war.attackerCasualties += 5;
      msg = `Đại thắng tiền tuyến cho ${factions[sideFactionId]?.name}! +${rewardStones} linh thạch, +28 danh vọng.`;
    } else {
      const dmg = Math.max(20, Math.round(eff.maxHp * 0.28));
      player = clampVitalsInternal({
        ...player,
        injuryLevel: clamp(player.injuryLevel + 1, 0, 3),
        stats: { ...player.stats, hp: Math.max(1, Math.min(eff.maxHp, player.stats.hp) - dmg) },
      });
      war.warScore = clamp(war.warScore + (isAttacker ? -8 : 8), -100, 100);
      msg = `Giao chiến bất lợi, bạn buộc phải rút lui (-${dmg} Sinh mệnh, trọng thương tăng).`;
    }
    if (sideFactionId !== 'player_faction') {
      const relations = { ...(player.factionRelations ?? {}) };
      relations[sideFactionId] = clamp((relations[sideFactionId] ?? 0) + (win ? 18 : 6), -100, 100);
      player = { ...player, factionRelations: relations };
    }
  } else if (mode === 'mediate') {
    if (player.reputation < 120 && eff.spiritSense < 60) {
      return { save: hydrated, message: 'Cần danh vọng >= 120 hoặc Thần thức hiệu lực >= 60 để đứng ra hòa giải hai tông.', ok: false };
    }
    if (war.lastMediateDay !== undefined && world.day - war.lastMediateDay < WAR_MEDIATE_COOLDOWN_DAYS) {
      const remain = WAR_MEDIATE_COOLDOWN_DAYS - (world.day - war.lastMediateDay);
      return { save: hydrated, message: `Vừa điều đình gần đây, cần chờ ${remain} ngày mới có thể hòa giải lại.`, ok: false };
    }
    if (player.spiritStones < WAR_MEDIATE_COST) {
      return { save: hydrated, message: `Cần ${WAR_MEDIATE_COST} linh thạch làm lễ vật điều đình hai phe.`, ok: false };
    }
    player = { ...player, spiritStones: player.spiritStones - WAR_MEDIATE_COST };
    war.lastMediateDay = world.day;
    daysSpent = 3;

    const successChance = clamp(
      35 + Math.floor(player.reputation / 10) + Math.floor(eff.spiritSense / 8) - Math.floor(world.worldTension / 4),
      25,
      85
    );
    const succeeded = Math.random() * 100 < successChance;

    if (succeeded) {
      war.status = 'truce';
      war.endDay = world.day;
      war.summary = `Hòa giải thành công nhờ uy tín của ${player.name} (tỷ lệ ${successChance}%).`;
      const atkFac = factions[war.attackerId];
      const defFac = factions[war.defenderId];
      if (atkFac) {
        factions[war.attackerId] = { ...atkFac, diplomacy: { ...atkFac.diplomacy, [war.defenderId]: 'neutral' } };
      }
      if (defFac) {
        factions[war.defenderId] = { ...defFac, diplomacy: { ...defFac.diplomacy, [war.attackerId]: 'neutral' } };
      }
      const relations = { ...(player.factionRelations ?? {}) };
      if (war.attackerId !== 'player_faction') relations[war.attackerId] = clamp((relations[war.attackerId] ?? 0) + 8, -100, 100);
      if (war.defenderId !== 'player_faction') relations[war.defenderId] = clamp((relations[war.defenderId] ?? 0) + 8, -100, 100);
      player = { ...player, factionRelations: relations };
      world = { ...world, factions, worldTension: clamp(world.worldTension - 10, 0, 100) };
      const k = recordKarma(
        player,
        world,
        logs,
        10,
        `Hòa giải chiến tranh ${atkFac?.name ?? ''} - ${defFac?.name ?? ''}`
      );
      player = { ...k.player, reputation: k.player.reputation + 25 };
      world = k.world;
      logs = k.logs;
      msg = `Điều đình thành công (tỷ lệ ${successChance}%)! Hai thế lực đình chiến, khôi phục ngoại giao trung lập. Danh vọng +25, Nhân quả +10.`;
    } else {
      msg = `Điều đình chưa thành công (tỷ lệ ${successChance}%), mất ${WAR_MEDIATE_COST} LT lễ vật. Có thể thử lại sau ${WAR_MEDIATE_COOLDOWN_DAYS} ngày.`;
    }
  }

  wars[warIdx] = war;
  const activeCount = wars.filter((w) => w.status === 'preparing' || w.status === 'active').length;
  world = {
    ...world,
    factions,
    wars,
    sectWarActive: activeCount > 0,
  };
  logs = pushLog(logs, world.day, 'chien_tranh', msg);
  return { save: { ...hydrated, player, world, logs }, message: msg, ok: true, daysSpent: daysSpent > 0 ? daysSpent : undefined };
}

export function tickFactionWars(
  world: WorldState,
  logs: LogEntry[],
  days: number
): { world: WorldState; logs: LogEntry[] } {
  const wars = [...(world.wars ?? [])];
  if (wars.length === 0 || days <= 0) return { world, logs };
  let workingWorld: WorldState = {
    ...world,
    factions: { ...(world.factions ?? {}) },
    wars,
  };
  let nextLogs = logs;

  for (let i = 0; i < wars.length; i += 1) {
    const w = { ...wars[i] };
    if (w.status === 'ended' || w.status === 'truce') continue;
    const factions = workingWorld.factions!;
    const atk = factions[w.attackerId];
    const def = factions[w.defenderId];
    if (!atk || !def || atk.destroyed || def.destroyed) {
      w.status = 'ended';
      w.endDay = workingWorld.day;
      w.summary = w.summary || 'Một bên tham chiến đã diệt vong, chiến tranh chấm dứt.';
      wars[i] = w;
      continue;
    }

    const prepEndDay = w.startDay + 10;
    const prevDay = workingWorld.day - days;
    let activeDays = 0;

    if (w.status === 'preparing') {
      if (workingWorld.day >= prepEndDay) {
        w.status = 'active';
        nextLogs = pushLog(nextLogs, workingWorld.day, 'chien_tranh', `Chiến tranh giữa ${atk.name} và ${def.name} chính thức bùng nổ!`);
        activeDays = Math.min(days, Math.max(0, workingWorld.day - prepEndDay));
      }
    } else if (w.status === 'active') {
      activeDays = Math.min(days, Math.max(0, workingWorld.day - Math.max(prevDay, prepEndDay)));
    }

    if (w.status === 'active' && activeDays > 0) {
      // Step active days chronologically so 10x1d === 1x10d identically with seeded PRNG
      for (let d = 0; d < activeDays; d += 1) {
        const curAtk = factions[w.attackerId];
        const curDef = factions[w.defenderId];
        if (!curAtk || !curDef || curAtk.destroyed || curDef.destroyed) break;

        const atkEffPower = curAtk.power * (curAtk.resources <= 0 ? 0.65 : 1) + Math.min(curAtk.manpower * 6, 400);
        const defEffPower = curDef.power * (curDef.resources <= 0 ? 0.65 : 1) + Math.min(curDef.manpower * 6, 400);
        const powerDelta = atkEffPower - defEffPower;

        const rand = workingWorld.simRngState !== undefined ? nextWorldRandom(workingWorld) : Math.random();
        const noise = (rand - 0.5) * 1.4;
        const dailyScoreRate = clamp(powerDelta / 240, -1.8, 1.8) + noise;
        const rawScore = (w.scoreCarry ?? 0) + dailyScoreRate;
        const stepSwing = Math.trunc(rawScore);
        w.scoreCarry = Number((rawScore - stepSwing).toFixed(4));
        w.warScore = clamp(w.warScore + stepSwing, -100, 100);

        const prevActiveIdx = Math.max(0, Math.max(prevDay, prepEndDay) - prepEndDay) + d;
        const currActiveIdx = prevActiveIdx + 1;
        const atkCasRate = 0.25 + (powerDelta < 0 ? 0.12 : 0);
        const defCasRate = 0.25 + (powerDelta >= 0 ? 0.12 : 0);
        const casA = Math.max(0, Math.floor(currActiveIdx * atkCasRate) - Math.floor(prevActiveIdx * atkCasRate));
        const casD = Math.max(0, Math.floor(currActiveIdx * defCasRate) - Math.floor(prevActiveIdx * defCasRate));
        w.casualtyCarry = Number((currActiveIdx * 0.25 - Math.floor(currActiveIdx * 0.25)).toFixed(4));
        w.attackerCasualties += casA;
        w.defenderCasualties += casD;

        const nextAtkMan = Math.max(0, curAtk.manpower - casA);
        const nextDefMan = Math.max(0, curDef.manpower - casD);
        factions[w.attackerId] = recomputeFactionPower({ ...curAtk, manpower: nextAtkMan });
        factions[w.defenderId] = recomputeFactionPower({ ...curDef, manpower: nextDefMan });

        const warCollapsed = nextAtkMan <= 0 || nextDefMan <= 0;
        if (Math.abs(w.warScore) >= 85 || workingWorld.day - w.startDay >= 140 || warCollapsed) {
          const atkWon = warCollapsed ? nextDefMan <= 0 : w.warScore >= 0;
          let winner: FactionState = { ...factions[atkWon ? w.attackerId : w.defenderId] };
          let loser: FactionState = { ...factions[atkWon ? w.defenderId : w.attackerId] };
          w.status = 'ended';
          w.endDay = workingWorld.day;
          w.winnerId = winner.id;

          const locName = LOCATIONS.find((l) => l.id === w.targetLocationId)?.name ?? w.targetLocationId;
          const decisiveCapture =
            atkWon &&
            loser.territories.includes(w.targetLocationId) &&
            (loser.territories.length > 1 || Math.abs(w.warScore) >= 85 || loser.manpower <= 15);

          if (decisiveCapture) {
            loser = { ...loser, territories: loser.territories.filter((t) => t !== w.targetLocationId) };
            if (!winner.territories.includes(w.targetLocationId)) {
              winner = { ...winner, territories: [...winner.territories, w.targetLocationId] };
            }
            w.summary = `${winner.name} thắng lớn và đoạt quyền kiểm soát ${locName}!`;
          } else {
            w.summary = `${winner.name} đẩy lui đối thủ, giữ vững lãnh thổ sau nhiều ngày giao tranh.`;
          }

          const loot = Math.min(loser.resources, 300);
          factions[winner.id] = recomputeFactionPower({
            ...winner,
            resources: winner.resources + loot,
            reputation: winner.reputation + 40,
            peaceCooldownUntilDay: workingWorld.day + 45,
          });
          factions[loser.id] = recomputeFactionPower({
            ...loser,
            resources: Math.max(0, loser.resources - loot),
            peaceCooldownUntilDay: workingWorld.day + 45,
          });

          nextLogs = pushLog(nextLogs, workingWorld.day, 'chien_tranh', `Kết thúc chiến tranh: ${w.summary}`);
          const evtRes = recordWorldEvent(
            { ...workingWorld, factions, wars },
            nextLogs,
            {
              id: `evt_war_end_${w.id}`,
              kind: 'chien_tranh_ket_thuc',
              title: `${winner.name} thắng chiến tranh`,
              summary: w.summary,
              startDay: workingWorld.day,
              locationId: w.targetLocationId,
              status: 'resolved',
              affectedFactionIds: [winner.id, loser.id],
              outcome: w.summary,
            },
            'chien_tranh'
          );
          workingWorld = evtRes.world;
          nextLogs = evtRes.logs;

          // Permanent faction elimination if loser lost all territories or collapsed completely (non-player factions)
          const updatedLoser = workingWorld.factions![loser.id];
          if (
            updatedLoser &&
            !updatedLoser.isPlayerFaction &&
            (updatedLoser.territories.length === 0 || updatedLoser.manpower <= 0)
          ) {
            const destroyRes = destroyFactionPermanently(
              workingWorld,
              nextLogs,
              updatedLoser.id,
              `${updatedLoser.name} thất thủ hoàn toàn trước ${winner.name} tại ${locName} và bị xóa sổ.`,
              winner.id
            );
            workingWorld = destroyRes.world;
            nextLogs = destroyRes.logs;
          }
          break;
        }
      }
    }
    wars[i] = w;
  }

  const activeCount = wars.filter((w) => w.status === 'preparing' || w.status === 'active').length;
  return {
    world: { ...workingWorld, wars, sectWarActive: activeCount > 0 },
    logs: nextLogs,
  };
}

// ---------------------------------------------------------------------------
// 9. LIVING WORLD TICK (DETERMINISTIC STEP-BY-STEP, NO 360-DAY CAP)
// ---------------------------------------------------------------------------

function tickLivingWorldSingleDay(
  worldIn: WorldState,
  playerIn: PlayerState,
  npcsIn: NpcState[],
  logsIn: LogEntry[]
): { world: WorldState; player: PlayerState; npcs: NpcState[]; logs: LogEntry[] } {
  let world = ensureSimRngOnWorld({
    ...worldIn,
    locationResources: { ...(worldIn.locationResources ?? createInitialLocationResources()) },
    locationResourceCarry: { ...(worldIn.locationResourceCarry ?? {}) },
    locationOccupiedUntilDay: { ...(worldIn.locationOccupiedUntilDay ?? {}) },
  });
  let player = playerIn;
  let npcs = npcsIn;
  let logs = logsIn;

  // 1. Recover location resources strictly by resourceRegenDays (paused when beast-occupied)
  const resMap = world.locationResources!;
  const locCarry = world.locationResourceCarry!;
  const occMap = world.locationOccupiedUntilDay!;
  const activeWarLocIds = new Set(
    (world.wars ?? [])
      .filter((w) => w.status === 'active')
      .map((w) => w.targetLocationId)
  );

  for (const loc of LOCATIONS) {
    const cur = resMap[loc.id] ?? 100;
    const occUntil = occMap[loc.id] ?? 0;
    const isOccupied = occUntil > 0 && occUntil >= world.day;
    if (isOccupied) {
      locCarry[loc.id] = 0;
      resMap[loc.id] = clamp(Number((cur - 1.5).toFixed(2)), 5, 100);
      continue;
    }
    if (cur >= 100) {
      locCarry[loc.id] = 0;
      resMap[loc.id] = 100;
      continue;
    }
    const regenDays = Math.max(1, loc.resourceRegenDays ?? (4 + loc.dangerLevel * 2));
    const warMult = activeWarLocIds.has(loc.id) ? 0.5 : 1;
    const dailyRate = (9 / regenDays) * warMult;
    const exact = (locCarry[loc.id] ?? 0) + dailyRate;
    const gain = Math.floor(exact);
    locCarry[loc.id] = exact - gain;
    resMap[loc.id] = clamp(cur + gain, 5, 100);
    if (resMap[loc.id] >= 100) locCarry[loc.id] = 0;
  }

  // 2. Smooth seasonal Qi Volatility wave
  const wave = Math.sin(world.day / 65) * 0.16;
  world.qiVolatility = clamp(Number((1 + wave).toFixed(2)), 0.82, 1.32);

  // 3. Autonomous faction economy, attrition, growth & permanent elimination
  const facRes = stepFactionsEconomyDay(world, logs);
  world = facRes.world;
  logs = facRes.logs;

  // 4. Periodic player sect monthly stipend (if sect not destroyed)
  const sectRes = applyPlayerSectMonthlyCycle(player, world, logs);
  player = sectRes.player;
  world = sectRes.world;
  logs = sectRes.logs;

  // 5. Auction House lifecycle (no double settlement; expired uncollected auctions auto-settle safely after 7-day grace)
  if (world.auction && world.auction.status === 'open') {
    const aucRes = advanceAuction(world, player, npcs, logs, 1);
    world = aucRes.world;
    player = aucRes.player;
    npcs = aucRes.npcs;
    logs = aucRes.logs;
  } else if (world.auction && world.auction.status === 'ended' && !world.auction.settled) {
    if (world.day >= world.auction.endDay + 7) {
      const autoSettled = settleAuctionNow({
        version: 5,
        schemaVersion: 5,
        saveId: 'autosave',
        label: 'auto',
        savedAt: '',
        player,
        world,
        npcs,
        quests: [],
        logs,
        gameOverReason: null,
        endingType: null,
      });
      player = autoSettled.save.player;
      world = autoSettled.save.world;
      npcs = autoSettled.save.npcs;
      logs = autoSettled.save.logs;
    }
  } else if (!world.auction || world.auction.status === 'settled') {
    const nextCd = Math.max(0, world.auctionDaysLeft - 1);
    world = { ...world, auctionDaysLeft: nextCd };
    if (nextCd === 0) {
      const auc = generateAuction(world);
      const msg = `Phường Thị mở màn Đấu Giá Hội kỳ ${auc.round} (${auc.lots.length} bảo vật hiếm)!`;
      logs = pushLog(logs, world.day, 'dau_gia', msg);
      world = {
        ...world,
        auction: auc,
        auctionRound: auc.round,
        auctionDaysLeft: 15,
        worldEventsHistory: [
          { day: world.day, title: `Đấu Giá Hội kỳ ${auc.round}`, summary: msg },
          ...(world.worldEventsHistory ?? []),
        ].slice(0, 30),
      };
    }
  }

  // 6. Advance ongoing Sect Wars
  const warRes = tickFactionWars(world, logs, 1);
  world = warRes.world;
  logs = warRes.logs;

  // 7. Rational autonomous war initiation
  const initWarRes = maybeInitiateRationalWarDay(world, logs);
  world = initWarRes.world;
  logs = initWarRes.logs;

  return { world, player, npcs, logs };
}

export function tickLivingWorld(
  world: WorldState,
  player: PlayerState,
  npcs: NpcState[],
  logs: LogEntry[],
  days: number
): { world: WorldState; player: PlayerState; npcs: NpcState[]; logs: LogEntry[] } {
  const safeDays = Math.max(0, Math.floor(days));
  if (safeDays <= 0) return { world, player, npcs, logs };

  // Rewind starting day so multi-day direct calls simulate chronologically day by day
  const startDay = world.day - safeDays;
  let curWorld: WorldState = ensureSimRngOnWorld({ ...world, day: Math.max(1, startDay) });
  let curPlayer = player;
  let curNpcs = npcs;
  let curLogs = logs;

  for (let d = 1; d <= safeDays; d += 1) {
    curWorld = { ...curWorld, day: Math.max(1, startDay + d) };
    const step = tickLivingWorldSingleDay(curWorld, curPlayer, curNpcs, curLogs);
    curWorld = step.world;
    curPlayer = step.player;
    curNpcs = step.npcs;
    curLogs = step.logs;
  }

  return { world: { ...curWorld, day: world.day }, player: curPlayer, npcs: curNpcs, logs: curLogs };
}
