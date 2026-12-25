import { ITEM_MAP, LOCATION_MAP, REALMS } from '../data/gameData';
import {
  CAVE_BUILDINGS,
  CAVE_BUILDING_MAP,
  CAVE_RENT_EVICTION_DAYS,
  CAVE_TEMPLATES,
  CAVE_TEMPLATE_MAP,
  HERB_FERTILIZE_COST,
  HERB_SEED_MAP,
  HERB_TREAT_PEST_COST,
  LINH_THU_VIEN_HEAL_DAYS,
  LINH_THU_VIEN_XP_PER_DAY,
  SECLUSION_MODE_CONFIG,
} from '../data/phase4Data';
import type {
  CaveAbodeState,
  CaveBuildingId,
  CaveBuildingState,
  HerbGardenPlot,
  LogEntry,
  PlayerState,
  SeclusionMode,
  SeclusionState,
  WorldState,
} from '../types/game';
import { getFormationAggregate, grantPlayerExp, p4AddItem, p4Clamp, p4GetItemQty, p4Log, p4RemoveItem, revokeCaveFormations } from './deepCrafting';

export function createEmptyBuildings(): Record<CaveBuildingId, CaveBuildingState> {
  const out = {} as Record<CaveBuildingId, CaveBuildingState>;
  for (const b of CAVE_BUILDINGS) {
    out[b.id] = { id: b.id, level: 0, targetLevel: 0, upgradingDaysLeft: 0 };
  }
  return out;
}

export function createEmptyGardenPlots(): HerbGardenPlot[] {
  return Array.from({ length: 6 }, (_, i) => ({
    plotIndex: i,
    seedItemId: null,
    plantedDay: 0,
    growthDays: 0,
    requiredDays: 0,
    wateredDay: null,
    fertilized: false,
    hasPest: false,
    mutated: false,
    qualityScore: 50,
    ready: false,
  }));
}

export function createDefaultCaveAbode(): CaveAbodeState {
  return {
    status: 'none',
    templateId: null,
    name: 'Chưa có động phủ',
    locationId: 'pham_nhan_thanh',
    grade: 0,
    qiDensityBonus: 0,
    safety: 0,
    spiritVeinLevel: 0,
    capacity: 0,
    maintenanceCostPerMonth: 0,
    rentCostPerMonth: 0,
    lastUpkeepDay: 1,
    arrearsDays: 0,
    buildings: createEmptyBuildings(),
    gardenPlots: createEmptyGardenPlots(),
    underAttack: null,
  };
}

export function createDefaultSeclusion(): SeclusionState {
  return {
    active: false,
    mode: 'ngan_han',
    plannedDays: 10,
    elapsedDays: 0,
    spendStonesPerDay: 0,
    carryExp: 0,
    carryComprehension: 0,
    totalExpGained: 0,
    comprehensionGained: 0,
    lastStatus: 'idle',
    summary: '',
    interruptedReason: null,
  };
}

export function ensureCaveAndSeclusion(player: PlayerState): PlayerState {
  let next = player;
  if (!next.cave) {
    next = { ...next, cave: createDefaultCaveAbode() };
  } else {
    const baseBuildings = createEmptyBuildings();
    const mergedBuildings = { ...baseBuildings, ...next.cave.buildings };
    const plots =
      Array.isArray(next.cave.gardenPlots) && next.cave.gardenPlots.length === 6
        ? next.cave.gardenPlots
        : createEmptyGardenPlots().map((empty, idx) => next.cave?.gardenPlots?.[idx] ?? empty);
    next = {
      ...next,
      cave: {
        ...next.cave,
        buildings: mergedBuildings,
        gardenPlots: plots,
      },
    };
  }
  if (!next.seclusion) {
    next = { ...next, seclusion: createDefaultSeclusion() };
  } else if (next.seclusion.carryComprehension === undefined) {
    next = { ...next, seclusion: { ...next.seclusion, carryComprehension: 0 } };
  }
  return next;
}

export function getActiveGardenPlotCount(cave?: CaveAbodeState): number {
  if (!cave || cave.status === 'none') return 0;
  return Math.min(6, 1 + (cave.buildings.duoc_vien?.level ?? 0));
}

export function computeCaveEffectiveStats(player: PlayerState): {
  qiBonus: number;
  safety: number;
  breakthroughBonus: number;
  alchemyBonus: number;
  forgingBonus: number;
  detoxPerDay: number;
  beastXpPerDay: number;
  discipleProtection: number;
} {
  const cave = player.cave;
  if (!cave || cave.status === 'none') {
    return {
      qiBonus: 0,
      safety: 0,
      breakthroughBonus: 0,
      alchemyBonus: 0,
      forgingBonus: 0,
      detoxPerDay: 0,
      beastXpPerDay: 0,
      discipleProtection: 0,
    };
  }
  const b = cave.buildings;
  const tpl = cave.templateId ? CAVE_TEMPLATE_MAP[cave.templateId] : undefined;
  const baseQi = tpl ? tpl.baseQiBonus + (cave.grade - tpl.grade) * 0.2 : cave.qiDensityBonus;
  const baseSafety = tpl ? tpl.baseSafety : cave.safety;
  const tuLinhLv = b.tu_linh_tran?.level ?? 0;
  const tinhThatLv = b.tinh_that?.level ?? 0;
  const danPhongLv = b.dan_phong?.level ?? 0;
  const khiPhongLv = b.khi_phong?.level ?? 0;
  const hoPhuLv = b.ho_phu_dai_tran?.level ?? 0;
  const linhTuyenLv = b.linh_tuyen?.level ?? 0;
  const linhThuLv = b.linh_thu_vien?.level ?? 0;

  const formAgg = getFormationAggregate(player, { atCave: true });
  const guardDisciples = player.disciples.filter((d) => d.task === 'ho_dong_phu' && d.status !== 'bi_thuong').length;

  return {
    qiBonus: Number((baseQi + tuLinhLv * 0.14).toFixed(2)),
    safety: p4Clamp(baseSafety + hoPhuLv * 8 + formAgg.caveSafetyBonus + guardDisciples * 6 - Math.floor(cave.arrearsDays / 10), 0, 100),
    breakthroughBonus: tinhThatLv * 4,
    alchemyBonus: danPhongLv * 5,
    forgingBonus: khiPhongLv * 5,
    detoxPerDay: linhTuyenLv * 1.2,
    beastXpPerDay: linhThuLv * LINH_THU_VIEN_XP_PER_DAY,
    discipleProtection: guardDisciples * 12 + hoPhuLv * 10,
  };
}

export function acquireOrMoveCave(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  templateId: string,
  mode: 'rent' | 'buy'
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const tpl = CAVE_TEMPLATE_MAP[templateId];
  if (!tpl) return { player, logs, ok: false, message: 'Động phủ không tồn tại.' };
  if (player.realmIndex < tpl.minRealm) {
    return {
      player,
      logs,
      ok: false,
      message: `Cảnh giới tối thiểu để chiếm lĩnh ${tpl.name} là ${REALMS[tpl.minRealm]?.name ?? tpl.minRealm}.`,
    };
  }
  const p0 = ensureCaveAndSeclusion(player);
  const current = p0.cave!;
  if (current.templateId === templateId && current.status === 'owned' && mode === 'buy') {
    return { player, logs, ok: false, message: `Ngươi đã mua đứt ${tpl.name} rồi.` };
  }
  if (current.templateId === templateId && current.status === 'rented' && mode === 'rent') {
    return { player, logs, ok: false, message: `Ngươi đang thuê ${tpl.name}.` };
  }

  const cost = mode === 'buy' ? tpl.buyCostStones : tpl.rentCostPerMonth;
  if (p0.spiritStones < cost) {
    return {
      player,
      logs,
      ok: false,
      message: `Không đủ linh thạch (cần ${cost} LT để ${mode === 'buy' ? 'mua đứt' : 'thuê tháng đầu'}).`,
    };
  }

  const preservingExisting = current.status !== 'none';
  const nextCave: CaveAbodeState = {
    status: mode === 'buy' ? 'owned' : 'rented',
    templateId: tpl.id,
    name: tpl.name,
    locationId: tpl.locationId,
    grade: tpl.grade,
    qiDensityBonus: tpl.baseQiBonus,
    safety: tpl.baseSafety,
    spiritVeinLevel: tpl.baseSpiritVein,
    capacity: tpl.baseCapacity,
    maintenanceCostPerMonth: tpl.maintenancePerMonth,
    rentCostPerMonth: mode === 'buy' ? 0 : tpl.rentCostPerMonth,
    lastUpkeepDay: world.day,
    arrearsDays: 0,
    buildings: preservingExisting ? current.buildings : createEmptyBuildings(),
    gardenPlots: preservingExisting ? current.gardenPlots : createEmptyGardenPlots(),
    underAttack: null,
  };

  const nextPlayer: PlayerState = {
    ...p0,
    spiritStones: p0.spiritStones - cost,
    cave: nextCave,
  };
  const locName = LOCATION_MAP[tpl.locationId]?.name ?? tpl.locationId;
  const actionText = mode === 'buy' ? 'mua đứt làm sản nghiệp vĩnh viễn' : 'ký khế ước thuê động phủ';
  const nextLogs = p4Log(logs, world.day, 'dong_phu', `Chi ${cost} linh thạch ${actionText} ${tpl.name} tại ${locName}.`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    message: `Đã ${mode === 'buy' ? 'sở hữu' : 'thuê'} ${tpl.name}!`,
  };
}

export function upgradeCaveGrade(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  if (cave.status !== 'owned') {
    return { player, logs, ok: false, message: 'Chỉ có thể cải tạo linh mạch cho động phủ đã mua đứt.' };
  }
  if (cave.grade >= 5) {
    return { player, logs, ok: false, message: 'Linh mạch động phủ đã đạt phẩm cấp cực hạn (Cấp 5).' };
  }
  const nextGrade = cave.grade + 1;
  const stoneCost = nextGrade * 360;
  const needHanNgoc = nextGrade;
  if (p0.spiritStones < stoneCost || p4GetItemQty(p0, 'han_ngoc') < needHanNgoc) {
    return {
      player,
      logs,
      ok: false,
      message: `Cần ${stoneCost} linh thạch và ${needHanNgoc} Băng Phách Hàn Ngọc để nâng linh mạch cấp ${nextGrade}.`,
    };
  }
  let nextPlayer = p4RemoveItem(p0, 'han_ngoc', needHanNgoc);
  nextPlayer = {
    ...nextPlayer,
    spiritStones: nextPlayer.spiritStones - stoneCost,
    cave: {
      ...cave,
      grade: nextGrade,
      spiritVeinLevel: Math.min(5, cave.spiritVeinLevel + 1),
      qiDensityBonus: Number((cave.qiDensityBonus + 0.25).toFixed(2)),
      capacity: cave.capacity + 2,
      safety: Math.min(100, cave.safety + 4),
    },
  };
  const nextLogs = p4Log(logs, world.day, 'dong_phu', `Cải tạo linh mạch ${cave.name} lên Cấp ${nextGrade}!`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Nâng cấp linh mạch động phủ lên Cấp ${nextGrade}!` };
}

export function payCaveArrears(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  if (cave.status === 'none' || cave.arrearsDays <= 0) {
    return { player, logs, ok: false, message: 'Động phủ hiện không nợ phí duy trì.' };
  }
  const monthly = cave.maintenanceCostPerMonth + (cave.status === 'rented' ? cave.rentCostPerMonth : 0);
  const owed = Math.max(10, Math.round((monthly * cave.arrearsDays) / 30));
  if (p0.spiritStones < owed) {
    return { player, logs, ok: false, message: `Cần ${owed} linh thạch để thanh toán phí tồn đọng.` };
  }
  const nextPlayer: PlayerState = {
    ...p0,
    spiritStones: p0.spiritStones - owed,
    cave: { ...cave, arrearsDays: 0, lastUpkeepDay: world.day },
  };
  const nextLogs = p4Log(logs, world.day, 'dong_phu', `Thanh toán ${owed} linh thạch phí duy trì cho ${cave.name}.`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã thanh toán ${owed} LT phí động phủ.` };
}

export function getBuildingUpgradeCost(buildingId: CaveBuildingId, nextLevel: number): {
  stones: number;
  materials: { itemId: string; qty: number }[];
  days: number;
} {
  const def = CAVE_BUILDING_MAP[buildingId];
  return {
    stones: def.baseCostStones * nextLevel,
    materials: def.baseMaterials.map((m) => ({ itemId: m.itemId, qty: m.qty * nextLevel })),
    days: def.baseBuildDays + nextLevel - 1,
  };
}

export function startBuildingUpgrade(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  buildingId: CaveBuildingId
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  if (cave.status === 'none') {
    return { player, logs, ok: false, message: 'Ngươi chưa có động phủ để xây dựng công trình.' };
  }
  const def = CAVE_BUILDING_MAP[buildingId];
  const state = cave.buildings[buildingId];
  if (!def || !state) {
    return { player, logs, ok: false, message: 'Công trình không hợp lệ.' };
  }
  if (state.upgradingDaysLeft > 0) {
    return {
      player,
      logs,
      ok: false,
      message: `${def.name} đang được thi công (còn ${state.upgradingDaysLeft} ngày).`,
    };
  }
  if (state.level >= def.maxLevel) {
    return { player, logs, ok: false, message: `${def.name} đã đạt cấp tối đa (${def.maxLevel}).` };
  }
  if (p0.realmIndex < def.minRealm) {
    return {
      player,
      logs,
      ok: false,
      message: `Cần đạt cảnh giới ${REALMS[def.minRealm]?.name ?? def.minRealm} để xây ${def.name}.`,
    };
  }

  const nextLevel = state.level + 1;
  const cost = getBuildingUpgradeCost(buildingId, nextLevel);
  if (p0.spiritStones < cost.stones) {
    return { player, logs, ok: false, message: `Thiếu linh thạch (cần ${cost.stones} LT).` };
  }
  for (const m of cost.materials) {
    if (p4GetItemQty(p0, m.itemId) < m.qty) {
      const mName = ITEM_MAP[m.itemId]?.name ?? m.itemId;
      return { player, logs, ok: false, message: `Thiếu nguyên liệu: cần ${m.qty} ${mName}.` };
    }
  }

  // Deduct everything cleanly after all checks pass
  let nextPlayer = p0;
  for (const m of cost.materials) {
    nextPlayer = p4RemoveItem(nextPlayer, m.itemId, m.qty);
  }
  nextPlayer = {
    ...nextPlayer,
    spiritStones: nextPlayer.spiritStones - cost.stones,
    cave: {
      ...cave,
      buildings: {
        ...cave.buildings,
        [buildingId]: {
          ...state,
          targetLevel: nextLevel,
          upgradingDaysLeft: cost.days,
        },
      },
    },
  };
  const nextLogs = p4Log(
    logs,
    world.day,
    'dong_phu',
    `Khởi công nâng cấp ${def.name} lên Cấp ${nextLevel} (dự kiến ${cost.days} ngày).`
  );
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    message: `Đã khởi công ${def.name} cấp ${nextLevel} (${cost.days} ngày)!`,
  };
}

// =========================================================================
// HERB GARDEN ACTIONS (Strictly synced to world.day via advanceTime)
// =========================================================================

export function plantHerbSeed(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  plotIndex: number,
  seedItemId: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  if (cave.status === 'none') {
    return { player, logs, ok: false, message: 'Ngươi cần có Động phủ để trồng linh thảo.' };
  }
  const activeCount = getActiveGardenPlotCount(cave);
  if (plotIndex < 0 || plotIndex >= activeCount) {
    return { player, logs, ok: false, message: 'Ô đất này chưa được mở khóa. Hãy nâng cấp Bách Thảo Dược Viên.' };
  }
  const plot = cave.gardenPlots[plotIndex];
  if (!plot || plot.seedItemId) {
    return { player, logs, ok: false, message: 'Ô đất này đang có cây trồng.' };
  }
  const seedDef = HERB_SEED_MAP[seedItemId];
  if (!seedDef) {
    return { player, logs, ok: false, message: 'Hạt giống không hợp lệ.' };
  }
  const duocVienLv = cave.buildings.duoc_vien?.level ?? 0;
  if (seedDef.minGardenLevel > 1 && duocVienLv < seedDef.minGardenLevel) {
    return {
      player,
      logs,
      ok: false,
      message: `Hạt giống này cần Bách Thảo Dược Viên Cấp ${seedDef.minGardenLevel} trở lên.`,
    };
  }
  if (p4GetItemQty(p0, seedItemId) < 1) {
    return { player, logs, ok: false, message: 'Ngươi không có hạt giống này trong túi.' };
  }

  let nextPlayer = p4RemoveItem(p0, seedItemId, 1);
  const nextPlot: HerbGardenPlot = {
    plotIndex,
    seedItemId,
    plantedDay: world.day,
    growthDays: 0,
    requiredDays: seedDef.requiredDays,
    wateredDay: null,
    fertilized: false,
    hasPest: false,
    mutated: false,
    qualityScore: p4Clamp(48 + cave.spiritVeinLevel * 6 + duocVienLv * 4, 40, 88),
    ready: false,
  };
  nextPlayer = {
    ...nextPlayer,
    cave: {
      ...cave,
      gardenPlots: cave.gardenPlots.map((pl, idx) => (idx === plotIndex ? nextPlot : pl)),
    },
  };
  const seedName = ITEM_MAP[seedItemId]?.name ?? seedItemId;
  const nextLogs = p4Log(logs, world.day, 'dong_phu', `Gieo ${seedName} tại ô Dược Viên số ${plotIndex + 1}.`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đã gieo ${seedName}!` };
}

export function careHerbPlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  plotIndex: number,
  action: 'water' | 'fertilize' | 'treat_pest'
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  const plot = cave.gardenPlots[plotIndex];
  if (!plot || !plot.seedItemId) {
    return { player, logs, ok: false, message: 'Ô đất này đang trống.' };
  }
  if (plot.ready) {
    return { player, logs, ok: false, message: 'Linh thảo đã chín, hãy thu hoạch ngay!' };
  }

  let nextPlot = { ...plot };
  let nextStones = p0.spiritStones;
  let msg = '';

  if (action === 'water') {
    if (plot.wateredDay === world.day) {
      return { player, logs, ok: false, message: 'Hôm nay đã tưới linh thủy cho ô này rồi.' };
    }
    nextPlot.wateredDay = world.day;
    nextPlot.qualityScore = p4Clamp(plot.qualityScore + 8, 0, 100);
    msg = 'Đã tưới linh thủy (+8 phẩm chất dược tính).';
  } else if (action === 'fertilize') {
    if (plot.fertilized) {
      return { player, logs, ok: false, message: 'Ô này đã được bón linh phân trong vụ này rồi.' };
    }
    if (nextStones < HERB_FERTILIZE_COST) {
      return { player, logs, ok: false, message: `Cần ${HERB_FERTILIZE_COST} linh thạch để điều chế linh dịch bón rễ.` };
    }
    nextStones -= HERB_FERTILIZE_COST;
    nextPlot.fertilized = true;
    nextPlot.qualityScore = p4Clamp(plot.qualityScore + 15, 0, 100);
    msg = `Đã bón linh dịch (-${HERB_FERTILIZE_COST} LT, +15 phẩm chất và tăng tỷ lệ biến dị).`;
  } else {
    if (!plot.hasPest) {
      return { player, logs, ok: false, message: 'Ô dược thảo không có sâu hại hay độc khí.' };
    }
    if (nextStones < HERB_TREAT_PEST_COST) {
      return { player, logs, ok: false, message: `Cần ${HERB_TREAT_PEST_COST} linh thạch để thanh trừ sâu hại.` };
    }
    nextStones -= HERB_TREAT_PEST_COST;
    nextPlot.hasPest = false;
    msg = `Đã trừ sâu linh trùng (-${HERB_TREAT_PEST_COST} LT), tốc độ sinh trưởng phục hồi.`;
  }

  const nextPlayer: PlayerState = {
    ...p0,
    spiritStones: nextStones,
    cave: {
      ...cave,
      gardenPlots: cave.gardenPlots.map((pl, idx) => (idx === plotIndex ? nextPlot : pl)),
    },
  };
  const nextLogs = p4Log(logs, world.day, 'dong_phu', `Ô Dược Viên #${plotIndex + 1}: ${msg}`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: msg };
}

export function harvestHerbPlot(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  plotIndex: number
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  const plot = cave.gardenPlots[plotIndex];
  if (!plot || !plot.seedItemId) {
    return { player, logs, ok: false, message: 'Ô đất trống, không thể thu hoạch.' };
  }
  if (!plot.ready || plot.growthDays < plot.requiredDays) {
    return {
      player,
      logs,
      ok: false,
      message: `Linh thảo chưa chín (${plot.growthDays.toFixed(1)}/${plot.requiredDays} ngày).`,
    };
  }
  const seedDef = HERB_SEED_MAP[plot.seedItemId];
  if (!seedDef) {
    return { player, logs, ok: false, message: 'Hạt giống không hợp lệ.' };
  }

  const duocVienLv = cave.buildings.duoc_vien?.level ?? 0;
  const qualityBonusQty = plot.qualityScore >= 85 ? 1 : 0;
  const baseQty = seedDef.minQty + Math.floor(Math.random() * (seedDef.maxQty - seedDef.minQty + 1)) + qualityBonusQty + (duocVienLv >= 4 ? 1 : 0);

  let nextPlayer = p4AddItem(p0, seedDef.herbItemId, baseQty, {
    sourceType: 'garden',
    sourceLabel: 'Thu hoạch Dược viên Động phủ',
    day: world.day,
  });
  const herbName = ITEM_MAP[seedDef.herbItemId]?.name ?? seedDef.herbItemId;
  let extraMsg = '';
  if (plot.mutated && seedDef.mutationItemId) {
    nextPlayer = p4AddItem(nextPlayer, seedDef.mutationItemId, 1, {
      sourceType: 'garden',
      sourceLabel: 'Dược viên Động phủ (Biến dị)',
      day: world.day,
    });
    const mutName = ITEM_MAP[seedDef.mutationItemId]?.name ?? seedDef.mutationItemId;
    extraMsg = ` Kèm 1 ${mutName} biến dị!`;
  }

  const clearedPlot: HerbGardenPlot = {
    plotIndex,
    seedItemId: null,
    plantedDay: 0,
    growthDays: 0,
    requiredDays: 0,
    wateredDay: null,
    fertilized: false,
    hasPest: false,
    mutated: false,
    qualityScore: 50,
    ready: false,
  };

  nextPlayer = {
    ...nextPlayer,
    cave: {
      ...cave,
      gardenPlots: cave.gardenPlots.map((pl, idx) => (idx === plotIndex ? clearedPlot : pl)),
    },
  };
  const nextLogs = p4Log(logs, world.day, 'dong_phu', `Thu hoạch ô #${plotIndex + 1}: nhận ${baseQty}x ${herbName}.${extraMsg}`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    message: `Thu hoạch ${baseQty}x ${herbName}!${extraMsg}`,
  };
}

export function repelCaveAttack(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  if (!cave.underAttack) {
    return { player, logs, ok: false, message: 'Động phủ hiện tại yên bình.' };
  }
  const eff = computeCaveEffectiveStats(p0);
  const playerPower = p0.stats.atk * 2 + p0.stats.def * 1.5 + eff.safety * 2 + eff.discipleProtection * 3;
  const win = playerPower >= cave.underAttack.power * 0.85;
  let nextPlayer = p0;
  let nextLogs = logs;
  if (win) {
    const stones = 35 + cave.grade * 25;
    nextPlayer = {
      ...p0,
      spiritStones: p0.spiritStones + stones,
      reputation: p0.reputation + 10,
      cave: { ...cave, underAttack: null },
    };
    nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Đánh lui ${cave.underAttack.attackerName} tập kích động phủ, thu chiến lợi phẩm ${stones} linh thạch!`);
    return { player: nextPlayer, logs: nextLogs, ok: true, message: `Đánh lui tập kích thành công (+${stones} LT)!` };
  }
  const hpLoss = Math.round(p0.stats.maxHp * 0.22);
  nextPlayer = {
    ...p0,
    injuryLevel: Math.min(3, p0.injuryLevel + 1),
    stats: { ...p0.stats, hp: Math.max(10, p0.stats.hp - hpLoss) },
    cave: { ...cave, underAttack: null, safety: Math.max(20, cave.safety - 8) },
  };
  nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Miễn cưỡng đẩy lui ${cave.underAttack.attackerName} nhưng bị thương nhẹ.`);
  return { player: nextPlayer, logs: nextLogs, ok: true, message: 'Đẩy lui kẻ địch nhưng bị thương nhẹ.' };
}

export function tickCaveAndGarden(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  days: number
): { player: PlayerState; logs: LogEntry[] } {
  const p0 = ensureCaveAndSeclusion(player);
  const cave = p0.cave!;
  if (cave.status === 'none' || days <= 0) return { player: p0, logs };

  let nextPlayer = p0;
  let nextLogs = logs;

  // 1. Advance building construction timers
  const nextBuildings = { ...cave.buildings };
  for (const key of Object.keys(nextBuildings) as CaveBuildingId[]) {
    const st = nextBuildings[key];
    if (st.upgradingDaysLeft > 0) {
      const left = st.upgradingDaysLeft - days;
      if (left <= 0) {
        const def = CAVE_BUILDING_MAP[key];
        nextBuildings[key] = {
          id: key,
          level: Math.min(def?.maxLevel ?? 5, st.targetLevel),
          targetLevel: Math.min(def?.maxLevel ?? 5, st.targetLevel),
          upgradingDaysLeft: 0,
        };
        nextLogs = p4Log(
          nextLogs,
          world.day,
          'dong_phu',
          `${def?.name ?? key} tại ${cave.name} đã hoàn công đạt Cấp ${nextBuildings[key].level}!`
        );
      } else {
        nextBuildings[key] = { ...st, upgradingDaysLeft: left };
      }
    }
  }

  // 2. Advance herb garden plots (strictly by days passed via advanceTime!)
  const duocVienLv = nextBuildings.duoc_vien?.level ?? 0;
  const guardDisciples = nextPlayer.disciples.filter((d) => d.task === 'ho_dong_phu' && d.status !== 'bi_thuong').length;
  const speedBase = 1 + duocVienLv * 0.06 + Math.max(0, cave.spiritVeinLevel - 1) * 0.05 + (guardDisciples > 0 ? 0.08 : 0);

  const nextPlots = cave.gardenPlots.map((pl) => {
    if (!pl.seedItemId || pl.ready) return pl;
    const seedDef = HERB_SEED_MAP[pl.seedItemId];
    if (!seedDef) return pl;

    let hasPest = pl.hasPest;
    const pestProb = 1 - Math.pow(1 - 0.025, days);
    if (!hasPest && Math.random() < pestProb && guardDisciples === 0) {
      hasPest = true;
      nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Ô Dược Viên #${pl.plotIndex + 1} xuất hiện sâu linh trùng, cần thanh trừ!`);
    }

    const mult = speedBase * (hasPest ? 0.5 : 1) * (pl.fertilized ? 1.15 : 1);
    const nextGrowth = Number(Math.min(pl.requiredDays, pl.growthDays + days * mult).toFixed(2));
    const readyNow = nextGrowth >= pl.requiredDays;
    let mutated = pl.mutated;
    if (readyNow && !pl.ready && seedDef.mutationItemId) {
      const mutChance = seedDef.mutationChance + (pl.fertilized ? 0.1 : 0) + duocVienLv * 0.03;
      if (Math.random() < mutChance) {
        mutated = true;
        nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Kỳ tích tại Dược Viên #${pl.plotIndex + 1}: linh thảo phát sinh biến dị!`);
      }
    }

    return {
      ...pl,
      hasPest,
      growthDays: nextGrowth,
      ready: readyNow,
      mutated,
    };
  });

  // 3. Linh Thú Viện passive beast healing & XP (linear across 1d vs 30d steps)
  const linhThuLv = nextBuildings.linh_thu_vien?.level ?? 0;
  let nextBeasts = nextPlayer.beasts;
  if (linhThuLv > 0 && nextBeasts.length > 0) {
    nextBeasts = nextBeasts.map((b) => {
      const gainedXp = Math.round(linhThuLv * LINH_THU_VIEN_XP_PER_DAY * days);
      const curInj = b.injury ?? 0;
      if (curInj <= 0) {
        return { ...b, exp: b.exp + gainedXp, injuryHealDays: 0 };
      }
      const totalHealDays = (b.injuryHealDays ?? 0) + days;
      const healed = Math.floor(totalHealDays / LINH_THU_VIEN_HEAL_DAYS);
      const nextInj = Math.max(0, curInj - healed);
      return {
        ...b,
        exp: b.exp + gainedXp,
        injury: nextInj,
        injuryHealDays: nextInj > 0 ? totalHealDays % LINH_THU_VIEN_HEAL_DAYS : 0,
      };
    });
  }

  // 4. Monthly Rent / Maintenance upkeep
  let nextCave: CaveAbodeState = {
    ...cave,
    buildings: nextBuildings,
    gardenPlots: nextPlots,
  };
  let nextStones = nextPlayer.spiritStones;
  let evictedCave = false;
  while (world.day - nextCave.lastUpkeepDay >= 30) {
    nextCave.lastUpkeepDay += 30;
    const monthlyFee =
      nextCave.maintenanceCostPerMonth + (nextCave.status === 'rented' ? nextCave.rentCostPerMonth : 0);
    if (monthlyFee > 0) {
      if (nextStones >= monthlyFee) {
        nextStones -= monthlyFee;
        nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Chi ${monthlyFee} linh thạch phí duy trì/thuê ${nextCave.name}.`);
      } else {
        nextCave.arrearsDays += 30;
        nextLogs = p4Log(
          nextLogs,
          world.day,
          'dong_phu',
          `Cảnh báo: Không đủ ${monthlyFee} LT trả phí ${nextCave.name} (tồn đọng ${nextCave.arrearsDays} ngày).`
        );
        if (nextCave.status === 'rented' && nextCave.arrearsDays >= CAVE_RENT_EVICTION_DAYS) {
          nextCave = createDefaultCaveAbode();
          evictedCave = true;
          nextLogs = p4Log(
            nextLogs,
            world.day,
            'dong_phu',
            `Do nợ tiền thuê quá ${CAVE_RENT_EVICTION_DAYS} ngày, chủ đất đã thu hồi ${cave.name} và các trận pháp hộ phủ đã tan rã!`
          );
          break;
        }
      }
    }
  }

  if (evictedCave) {
    nextPlayer = revokeCaveFormations(nextPlayer);
  }

  // 5. Occasional Raid when worldTension high and safety low (memoryless compound prob)
  if (nextCave.status !== 'none' && !nextCave.underAttack) {
    const caveStats = computeCaveEffectiveStats({ ...nextPlayer, cave: nextCave });
    const dailyRaidProb = p4Clamp((world.worldTension - caveStats.safety) * 0.0012, 0, 0.25);
    const raidProb = dailyRaidProb > 0 ? 1 - Math.pow(1 - dailyRaidProb, days) : 0;
    if (raidProb > 0 && Math.random() < raidProb) {
      const hoPhuLv = nextCave.buildings.ho_phu_dai_tran?.level ?? 0;
      if (hoPhuLv >= 3 || guardDisciples >= 2) {
        nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Có tán tu rình rập ${nextCave.name} nhưng bị Hộ Phủ Đại Trận và đệ tử trấn giữ đẩy lui.`);
      } else {
        nextCave.underAttack = {
          attackerName: 'Đạo tặc săn bảo',
          power: Math.round(90 + nextCave.grade * 110),
          day: world.day,
        };
        nextLogs = p4Log(nextLogs, world.day, 'dong_phu', `Cảnh báo: ${nextCave.underAttack.attackerName} đang tập kích ${nextCave.name}!`);
      }
    }
  }

  return {
    player: {
      ...nextPlayer,
      spiritStones: nextStones,
      beasts: nextBeasts,
      cave: nextCave,
    },
    logs: nextLogs,
  };
}

// =========================================================================
// LONG-TERM SECLUSION (Single Central Clock, Strict Linear Consistency)
// =========================================================================

export function startSeclusion(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  mode: SeclusionMode,
  plannedDays: number,
  spendStonesPerDay: number
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  if (p0.activeHeartDemon) {
    return {
      player,
      logs,
      ok: false,
      message: 'Tâm ma đang quấy nhiễu thức hải, phải hóa giải Tâm Ma trước khi bế quan!',
    };
  }
  if (p0.secretRealmRun && !p0.secretRealmRun.finished) {
    return {
      player,
      logs,
      ok: false,
      message: 'Đang ở trong bí cảnh, hãy rút lui hoặc hoàn thành bí cảnh trước khi bế quan.',
    };
  }
  if (p0.seclusion?.active) {
    return { player, logs, ok: false, message: 'Đạo hữu đang trong trạng thái bế quan rồi.' };
  }
  const safeDays = Math.max(1, Math.min(360, Math.floor(plannedDays)));
  const safeStonesPerDay = Math.max(0, Math.floor(spendStonesPerDay));

  const nextSecl: SeclusionState = {
    active: true,
    mode,
    plannedDays: safeDays,
    elapsedDays: 0,
    spendStonesPerDay: safeStonesPerDay,
    carryExp: 0,
    carryComprehension: 0,
    totalExpGained: 0,
    comprehensionGained: 0,
    lastStatus: 'thuan_loi',
    summary: `Bắt đầu bế quan (${safeDays} ngày).`,
    interruptedReason: null,
  };

  const modeNames: Record<SeclusionMode, string> = {
    ngan_han: 'Bế quan ngắn hạn',
    dai_han: 'Bế quan dài hạn',
    on_dinh_can_co: 'Ổn định căn cơ',
    dot_pha: 'Bế quan đột phá',
    linh_ngo: 'Lĩnh ngộ đạo pháp',
  };
  const nextLogs = p4Log(
    logs,
    world.day,
    'tu_luyen',
    `${modeNames[mode]} khởi động (dự kiến ${safeDays} ngày${safeStonesPerDay > 0 ? `, đốt ${safeStonesPerDay} LT/ngày` : ''}).`
  );
  return {
    player: { ...p0, seclusion: nextSecl },
    logs: nextLogs,
    ok: true,
    message: `Đã bước vào ${modeNames[mode]} (${safeDays} ngày)!`,
  };
}

export function cancelSeclusion(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  reason = 'Chủ động xuất quan'
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureCaveAndSeclusion(player);
  const secl = p0.seclusion!;
  if (!secl.active) {
    return { player, logs, ok: false, message: 'Hiện không ở trong trạng thái bế quan.' };
  }
  const nextSecl: SeclusionState = {
    ...secl,
    active: false,
    lastStatus: 'gian_doan',
    interruptedReason: reason,
    summary: `Đã xuất quan sau ${secl.elapsedDays}/${secl.plannedDays} ngày (${reason}). Tổng +${secl.totalExpGained} tu vi.`,
  };
  const nextLogs = p4Log(logs, world.day, 'tu_luyen', nextSecl.summary);
  return { player: { ...p0, seclusion: nextSecl }, logs: nextLogs, ok: true, message: 'Đã xuất quan an toàn.' };
}

export function tickSeclusion(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  days: number,
  dailyCultivationRate: number,
  expRequired: number
): { player: PlayerState; logs: LogEntry[]; reachedBottleneck: boolean; triggerHeartDemonSource?: 'be_quan' } {
  const p0 = ensureCaveAndSeclusion(player);
  const secl = p0.seclusion!;
  if (!secl.active || days <= 0) {
    return { player: p0, logs, reachedBottleneck: false };
  }

  const remainingPlanned = Math.max(0, secl.plannedDays - secl.elapsedDays);
  const effectiveDays = Math.min(days, remainingPlanned);
  if (effectiveDays <= 0) {
    return {
      player: { ...p0, seclusion: { ...secl, active: false } },
      logs,
      reachedBottleneck: false,
    };
  }

  let nextLogs = logs;
  let nextStones = p0.spiritStones;
  let stoneWarned = false;
  let nextExp = p0.exp;
  let nextBottleneck = p0.bottleneck;
  let nextStability = p0.foundationStability ?? 85;
  let nextMindset = p0.mindset ?? 75;
  let nextComp = p0.stats.comprehension;
  let nextBreakthroughBonus = p0.breakthroughBonus;
  let nextCarryExp = secl.carryExp ?? 0;
  let nextCarryComp = secl.carryComprehension ?? 0;
  let totalExpGained = secl.totalExpGained;
  let comprehensionGained = secl.comprehensionGained;
  let nextElapsed = secl.elapsedDays;
  let status: SeclusionState['lastStatus'] = secl.mode === 'linh_ngo' ? 'ngo_dao' : 'thuan_loi';
  let active = true;
  let interruptedReason: string | null = null;
  let triggerHeartDemonSource: 'be_quan' | undefined;
  let reachedBottleneck = nextExp >= expRequired;

  const caveStats = computeCaveEffectiveStats(p0);
  const caveMult = p0.cave && p0.cave.status !== 'none' ? 1 + caveStats.qiBonus * 0.35 : 1;
  const tinhThatLv = p0.cave?.status !== 'none' ? (p0.cave?.buildings.tinh_that?.level ?? 0) : 0;
  const tangKinhLv = p0.cave?.status !== 'none' ? (p0.cave?.buildings.tang_kinh_cac?.level ?? 0) : 0;
  const modeCfg = SECLUSION_MODE_CONFIG[secl.mode];

  // Step strictly day-by-day so 30 x advanceTime(1) === 1 x advanceTime(30)
  for (let d = 0; d < effectiveDays; d += 1) {
    let stoneMult = 1;
    if (secl.spendStonesPerDay > 0) {
      const spent = Math.min(nextStones, secl.spendStonesPerDay);
      nextStones -= spent;
      const ratio = spent / secl.spendStonesPerDay;
      const perDayBoost = Math.min(0.45, Math.log1p(secl.spendStonesPerDay / 12) * 0.22);
      stoneMult = 1 + perDayBoost * ratio;
      if (spent < secl.spendStonesPerDay && !stoneWarned) {
        stoneWarned = true;
        nextLogs = p4Log(nextLogs, world.day, 'tu_luyen', 'Linh thạch trợ tu đã cạn giữa kỳ bế quan, hiệu suất trở về bình thường.');
      }
    }

    const toxin = p0.pillToxin ?? 0;
    let modeExpMult = modeCfg.expMult;
    let stabilityDelta = 0;
    let mindsetDelta = 0;

    if (secl.mode === 'dai_han') {
      stabilityDelta = Math.max(-0.25, modeCfg.stabilityPerDay - 0.07 + tinhThatLv * 0.08);
      nextCarryComp += modeCfg.comprehensionBonusPerDay;
    } else if (secl.mode === 'on_dinh_can_co') {
      stabilityDelta = modeCfg.stabilityPerDay + tinhThatLv * 0.25;
      mindsetDelta = 0.55;
      nextCarryComp += modeCfg.comprehensionBonusPerDay;
    } else if (secl.mode === 'linh_ngo') {
      nextCarryComp += modeCfg.comprehensionBonusPerDay + tangKinhLv * 0.04;
      mindsetDelta = 0.35;
    } else if (secl.mode === 'dot_pha') {
      stabilityDelta = modeCfg.stabilityPerDay + tinhThatLv * 0.1;
      nextCarryComp += modeCfg.comprehensionBonusPerDay;
      nextBreakthroughBonus = Math.min(18, Number((nextBreakthroughBonus + modeCfg.breakthroughBoostPerDay).toFixed(2)));
    } else {
      stabilityDelta = modeCfg.stabilityPerDay + tinhThatLv * 0.05;
    }

    status = secl.mode === 'linh_ngo' ? 'ngo_dao' : 'thuan_loi';
    if (toxin >= 60) {
      modeExpMult *= 0.8;
      status = 'bao_hoa';
    }
    if (nextStability < 40 && secl.mode !== 'on_dinh_can_co') {
      modeExpMult *= 0.75;
      status = 'can_co_bat_on';
    }

    const exactDailyGain = dailyCultivationRate * modeExpMult * stoneMult * caveMult;
    const rawCarryExp = nextCarryExp + exactDailyGain;
    const wholeExp = Math.floor(rawCarryExp);
    nextCarryExp = Number((rawCarryExp - wholeExp).toFixed(6));

    const expRes = grantPlayerExp({ ...p0, exp: nextExp, bottleneck: nextBottleneck }, wholeExp);
    nextExp = expRes.player.exp;
    nextBottleneck = expRes.player.bottleneck;
    reachedBottleneck = expRes.reachedBottleneck || nextExp >= expRequired;
    totalExpGained += expRes.gained;

    const wholeComp = Math.floor(nextCarryComp + 1e-9);
    if (wholeComp > 0) {
      nextComp += wholeComp;
      comprehensionGained += wholeComp;
      nextCarryComp = Number(Math.max(0, nextCarryComp - wholeComp).toFixed(6));
    }

    nextStability = p4Clamp(nextStability + stabilityDelta, 0, 100);
    nextMindset = p4Clamp(nextMindset + mindsetDelta, 0, 100);
    nextElapsed += 1;

    if (reachedBottleneck && status === 'thuan_loi') {
      status = 'binh_canh';
    }

    if (p0.cave?.underAttack) {
      active = false;
      status = 'gian_doan';
      interruptedReason = 'Động phủ bị tập kích!';
      break;
    }
    if (secl.mode === 'dai_han' && nextStability < 30 && toxin >= 55 && Math.random() < 0.015) {
      active = false;
      status = 'tau_hoa';
      interruptedReason = 'Căn cơ bất ổn kèm đan độc bộc phát gây tẩu hỏa nhẹ!';
      triggerHeartDemonSource = 'be_quan';
      break;
    }
    if (reachedBottleneck && secl.mode === 'dot_pha') {
      active = false;
      status = 'binh_canh';
      interruptedReason = 'Tu vi đã chạm bình cảnh, sẵn sàng đột phá!';
      break;
    }
  }

  const completedPlan = nextElapsed >= secl.plannedDays;
  if (completedPlan) {
    active = false;
  }

  const rawReason = interruptedReason ?? 'Đạt mục tiêu';
  const reasonSuffix = /[!?.]$/.test(rawReason) ? '' : '.';
  const summary = active
    ? `Đang bế quan ngày ${nextElapsed}/${secl.plannedDays}, tích lũy +${totalExpGained} tu vi.`
    : completedPlan
      ? `Hoàn thành kỳ bế quan ${secl.plannedDays} ngày! Thu hoạch +${totalExpGained} tu vi${comprehensionGained > 0 ? `, +${comprehensionGained} ngộ tính` : ''}.`
      : `Bế quan kết thúc sớm (${nextElapsed}/${secl.plannedDays} ngày): ${rawReason}${reasonSuffix}`;

  if (!active) {
    nextLogs = p4Log(nextLogs, world.day, 'tu_luyen', summary);
  }

  const nextPlayer: PlayerState = {
    ...p0,
    exp: nextExp,
    bottleneck: nextBottleneck,
    breakthroughBonus: Number(nextBreakthroughBonus.toFixed(2)),
    spiritStones: nextStones,
    foundationStability: Number(nextStability.toFixed(3)),
    mindset: Number(nextMindset.toFixed(3)),
    stats: {
      ...p0.stats,
      comprehension: nextComp,
    },
    seclusion: {
      ...secl,
      active,
      elapsedDays: nextElapsed,
      carryExp: nextCarryExp,
      carryComprehension: Number(nextCarryComp.toFixed(6)),
      totalExpGained,
      comprehensionGained,
      lastStatus: status,
      summary,
      interruptedReason,
    },
  };

  return { player: nextPlayer, logs: nextLogs, reachedBottleneck, triggerHeartDemonSource };
}

export function getCaveTemplatesCatalog() {
  return CAVE_TEMPLATES;
}
