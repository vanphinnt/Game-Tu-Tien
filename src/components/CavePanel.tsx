import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Droplets,
  Flame,
  Hammer,
  Home,
  Leaf,
  PauseCircle,
  Play,
  ShieldAlert,
  Sparkles,
  Sprout,
  Wrench,
} from 'lucide-react';
import { ITEM_MAP, LOCATION_MAP, REALMS } from '../data/gameData';
import {
  CAVE_BUILDINGS,
  CAVE_RENT_EVICTION_DAYS,
  CAVE_TEMPLATES,
  HERB_FERTILIZE_COST,
  HERB_SEEDS,
  HERB_SEED_MAP,
  HERB_TREAT_PEST_COST,
  SECLUSION_MODE_CONFIG,
} from '../data/phase4Data';
import {
  computeCaveEffectiveStats,
  createDefaultCaveAbode,
  createDefaultSeclusion,
  getActiveGardenPlotCount,
  getBuildingUpgradeCost,
} from '../engine/caveAbode';
import type {
  CaveBuildingId,
  PlayerState,
  SeclusionMode,
  SeclusionStatus,
  WorldState,
} from '../types/game';

interface Props {
  player: PlayerState;
  world: WorldState;
  onAcquireCave: (templateId: string, mode: 'rent' | 'buy') => void;
  onUpgradeCaveGrade: () => void;
  onPayArrears: () => void;
  onRepelAttack: () => void;
  onStartBuilding: (buildingId: CaveBuildingId) => void;
  onPlantSeed: (plotIndex: number, seedItemId: string) => void;
  onCarePlot: (plotIndex: number, action: 'water' | 'fertilize' | 'treat_pest') => void;
  onHarvestPlot: (plotIndex: number) => void;
  onStartSeclusion: (mode: SeclusionMode, plannedDays: number, spendStonesPerDay: number) => void;
  onStepSeclusion: (days: number) => void;
  onCancelSeclusion: () => void;
}

const SECLUSION_MODES: Array<{ id: SeclusionMode; label: string; desc: string }> = [
  { id: 'ngan_han', label: `Tu luyện ${SECLUSION_MODE_CONFIG.ngan_han.label.toLowerCase()}`, desc: SECLUSION_MODE_CONFIG.ngan_han.summary },
  { id: 'dai_han', label: `Bế quan ${SECLUSION_MODE_CONFIG.dai_han.label.toLowerCase()}`, desc: SECLUSION_MODE_CONFIG.dai_han.summary },
  { id: 'on_dinh_can_co', label: SECLUSION_MODE_CONFIG.on_dinh_can_co.label, desc: SECLUSION_MODE_CONFIG.on_dinh_can_co.summary },
  { id: 'dot_pha', label: SECLUSION_MODE_CONFIG.dot_pha.label, desc: SECLUSION_MODE_CONFIG.dot_pha.summary },
  { id: 'linh_ngo', label: SECLUSION_MODE_CONFIG.linh_ngo.label, desc: SECLUSION_MODE_CONFIG.linh_ngo.summary },
];

const SECLUSION_STATUS_LABEL: Record<SeclusionStatus, { label: string; color: string }> = {
  idle: { label: 'Chưa bế quan', color: '#9d8e76' },
  thuan_loi: { label: 'Thuận lợi', color: '#4fd1b0' },
  bao_hoa: { label: 'Bão hòa linh khí', color: '#e8c474' },
  can_co_bat_on: { label: 'Căn cơ bất ổn', color: '#e59a54' },
  tau_hoa: { label: 'Tẩu hỏa nhẹ', color: '#df6464' },
  ngo_dao: { label: 'Đốn ngộ thiên cơ!', color: '#f2d99b' },
  binh_canh: { label: 'Đã chạm bình cảnh', color: '#7ee3c7' },
  dot_pha_thanh_cong: { label: 'Hoàn tất kỳ bế quan', color: '#4fd1b0' },
  gian_doan: { label: 'Bị gián đoạn', color: '#df6464' },
};

export const CavePanel: React.FC<Props> = ({
  player,
  world,
  onAcquireCave,
  onUpgradeCaveGrade,
  onPayArrears,
  onRepelAttack,
  onStartBuilding,
  onPlantSeed,
  onCarePlot,
  onHarvestPlot,
  onStartSeclusion,
  onStepSeclusion,
  onCancelSeclusion,
}) => {
  const [subTab, setSubTab] = useState<'cave' | 'garden' | 'seclusion'>('cave');
  const [showMoveList, setShowMoveList] = useState(false);
  const [selectedSeeds, setSelectedSeeds] = useState<Record<number, string>>({});
  const [secMode, setSecMode] = useState<SeclusionMode>('dai_han');
  const [secDays, setSecDays] = useState<number>(30);
  const [secStonesPerDay, setSecStonesPerDay] = useState<number>(0);

  const cave = player.cave ?? createDefaultCaveAbode();
  const seclusion = player.seclusion ?? createDefaultSeclusion();
  const caveEff = computeCaveEffectiveStats(player);
  const hasCave = cave.status !== 'none';
  const activePlots = getActiveGardenPlotCount(cave);

  const ownedSeeds = HERB_SEEDS.filter(
    (s) => (player.inventory.find((i) => i.itemId === s.seedItemId)?.qty ?? 0) > 0
  );

  const countOwned = (itemId: string) => player.inventory.find((i) => i.itemId === itemId)?.qty ?? 0;

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'cave', label: 'Động Phủ & Công Trình', icon: <Home className="h-3.5 w-3.5" /> },
            { id: 'garden', label: `Dược Viên (${activePlots} ô)`, icon: <Sprout className="h-3.5 w-3.5" /> },
            {
              id: 'seclusion',
              label: seclusion.active ? 'Bế Quan (Đang chạy)' : 'Bế Quan Trường Kỳ',
              icon: <Flame className="h-3.5 w-3.5" />,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'cave' | 'garden' | 'seclusion')}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#d4a853] text-[#0c0b09]'
                  : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="text-xs text-[#f2d99b] font-tabular">
          Linh thạch: {player.spiritStones} LT
        </div>
      </div>

      {/* Warning Banners */}
      {cave.underAttack && (
        <div className="rounded-xl border border-[#df6464]/70 bg-[#3a1616]/45 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#df6464]" />
              <div className="text-xs">
                <div className="font-semibold text-[#f4ecdd]">
                  Cảnh báo tập kích: {cave.underAttack.attackerName} đang công kích {cave.name}!
                </div>
                <p className="mt-0.5 text-[#c8ba9f]">
                  Chiến lực tập kích ước tính: {cave.underAttack.power}. Nếu bỏ mặc, hiệu suất linh mạch và dược viên sẽ bị ảnh hưởng.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRepelAttack}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#df6464] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#ec8282]"
            >
              Đẩy lùi tập kích
            </button>
          </div>
        </div>
      )}

      {hasCave && cave.arrearsDays > 0 && (
        <div className="rounded-xl border border-[#e59a54]/60 bg-[#2d1e10]/50 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e59a54]" />
              <div>
                <div className="font-semibold text-[#f2d99b]">
                  Động phủ đang nợ phí duy trì ({cave.arrearsDays} ngày)
                </div>
                <div className="mt-0.5 text-[#c8ba9f]">
                  Nếu nợ quá {CAVE_RENT_EVICTION_DAYS} ngày (khi thuê), động phủ có thể bị thu hồi.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onPayArrears}
              className="inline-flex h-10 shrink-0 items-center rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474]"
            >
              Thanh toán phí nợ
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: CAVE & BUILDINGS */}
      {subTab === 'cave' && (
        <div className="space-y-5">
          {!hasCave ? (
            <div className="surface-panel rounded-xl p-5">
              <h2 className="font-display text-xl font-bold text-[#f2d99b]">Khảo Sát & Lập Động Phủ</h2>
              <p className="mt-1 text-xs text-[#c8ba9f]">
                Sở hữu hoặc thuê một động phủ riêng giúp mở khóa 10 công trình tu chân, Bách Thảo Dược Viên và Bế Quan Trường Kỳ.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {CAVE_TEMPLATES.map((tpl) => {
                  const realmOk = player.realmIndex >= tpl.minRealm;
                  const locName = LOCATION_MAP[tpl.locationId]?.name ?? tpl.locationId;
                  return (
                    <div key={tpl.id} className="rounded-xl border border-[#574534]/60 bg-[#0c0b09]/75 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-base font-bold text-[#f4ecdd]">{tpl.name}</div>
                          <div className="mt-0.5 text-xs text-[#9d8e76]">
                            {locName} · Phẩm cấp {tpl.grade} · Yêu cầu {REALMS[tpl.minRealm]?.name}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#4fd1b0] font-tabular">
                          +{Math.round(tpl.baseQiBonus * 100)}% Tụ linh
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#c8ba9f]">{tpl.description}</p>
                      <div className="grid grid-cols-3 gap-2 text-[11px] text-[#c8ba9f] font-tabular">
                        <div>An toàn: {tpl.baseSafety}</div>
                        <div>Linh mạch: Lv.{tpl.baseSpiritVein}</div>
                        <div>Duy trì: {tpl.maintenancePerMonth}/tháng</div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={!realmOk || player.spiritStones < tpl.rentCostPerMonth}
                          onClick={() => onAcquireCave(tpl.id, 'rent')}
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-[#2da687]/60 px-3 text-xs font-semibold text-[#7ee3c7] hover:bg-[#144d3e]/40 disabled:opacity-40"
                        >
                          Thuê ({tpl.rentCostPerMonth} LT/tháng)
                        </button>
                        <button
                          type="button"
                          disabled={!realmOk || player.spiritStones < tpl.buyCostStones}
                          onClick={() => onAcquireCave(tpl.id, 'buy')}
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                        >
                          Mua đứt ({tpl.buyCostStones} LT)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Current Cave Summary Card */}
              <div className="surface-panel rounded-xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-bold text-[#f2d99b]">{cave.name}</h2>
                      <span className="text-xs font-semibold text-[#4fd1b0]">
                        {cave.status === 'owned' ? '· Sở hữu vĩnh viễn' : '· Đang thuê'} · Cấp {cave.grade}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#9d8e76] font-tabular">
                      Vị trí: {LOCATION_MAP[cave.locationId]?.name ?? cave.locationId}
                      {world.locationId === cave.locationId ? ' (Đang ở động phủ)' : ' (Đang bôn ba bên ngoài)'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {cave.status === 'owned' && cave.grade < 5 && (
                      <button
                        type="button"
                        onClick={onUpgradeCaveGrade}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Nâng linh mạch Cấp {cave.grade + 1}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowMoveList((v) => !v)}
                      className="inline-flex h-9 items-center rounded-lg border border-[#574534] px-3 text-xs text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b]"
                    >
                      {showMoveList ? 'Đóng danh sách động phủ' : 'Chuyển / Mua đứt'}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 font-tabular">
                  <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3">
                    <div className="text-[#9d8e76]">Hiệu suất tụ linh</div>
                    <div className="mt-0.5 text-base font-bold text-[#4fd1b0]">+{Math.round(caveEff.qiBonus * 100)}%</div>
                  </div>
                  <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3">
                    <div className="text-[#9d8e76]">Độ an toàn</div>
                    <div className="mt-0.5 text-base font-bold text-[#f2d99b]">{caveEff.safety}/100</div>
                  </div>
                  <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3">
                    <div className="text-[#9d8e76]">Hỗ trợ Luyện Đan / Khí</div>
                    <div className="mt-0.5 text-base font-bold text-[#ede4d3]">
                      +{caveEff.alchemyBonus}% / +{caveEff.forgingBonus}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3">
                    <div className="text-[#9d8e76]">Thanh lọc đan độc</div>
                    <div className="mt-0.5 text-base font-bold text-[#7ee3c7]">-{caveEff.detoxPerDay.toFixed(1)}/ngày</div>
                  </div>
                </div>

                {showMoveList && (
                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#574534]/40 pt-4 md:grid-cols-2">
                    {CAVE_TEMPLATES.map((tpl) => {
                      const realmOk = player.realmIndex >= tpl.minRealm;
                      return (
                        <div key={tpl.id} className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/75 p-3 text-xs">
                          <div className="flex items-center justify-between font-semibold text-[#f4ecdd]">
                            <span>{tpl.name} (Cấp {tpl.grade})</span>
                            <span className="text-[#4fd1b0]">+{Math.round(tpl.baseQiBonus * 100)}%</span>
                          </div>
                          <div className="mt-1 text-[#9d8e76]">{LOCATION_MAP[tpl.locationId]?.name} · {REALMS[tpl.minRealm]?.name}</div>
                          <div className="mt-2.5 flex gap-2">
                            <button
                              type="button"
                              disabled={!realmOk || player.spiritStones < tpl.rentCostPerMonth}
                              onClick={() => {
                                onAcquireCave(tpl.id, 'rent');
                                setShowMoveList(false);
                              }}
                              className="h-8 flex-1 rounded border border-[#2da687]/60 text-[#7ee3c7] disabled:opacity-40"
                            >
                              Thuê ({tpl.rentCostPerMonth} LT)
                            </button>
                            <button
                              type="button"
                              disabled={!realmOk || player.spiritStones < tpl.buyCostStones}
                              onClick={() => {
                                onAcquireCave(tpl.id, 'buy');
                                setShowMoveList(false);
                              }}
                              className="h-8 flex-1 rounded bg-[#d4a853] font-semibold text-[#0c0b09] disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                            >
                              Mua đứt ({tpl.buyCostStones} LT)
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 10 Buildings Grid */}
              <div className="surface-panel rounded-xl p-5">
                <div className="mb-4 flex items-center justify-between border-b border-[#574534]/40 pb-3">
                  <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
                    <Building2 className="h-4 w-4" />
                    <span>Công Trình Động Phủ (10 Hạng Mục)</span>
                  </h3>
                  <span className="text-xs text-[#9d8e76]">Hàn Ngọc: {countOwned('han_ngoc')} · Tinh Thiết: {countOwned('tinh_thiet')}</span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {CAVE_BUILDINGS.map((def) => {
                    const st = cave.buildings[def.id] ?? { id: def.id, level: 0, targetLevel: 0, upgradingDaysLeft: 0 };
                    const isMax = st.level >= def.maxLevel;
                    const upgrading = st.upgradingDaysLeft > 0;
                    const nextLv = st.level + 1;
                    const cost = isMax ? null : getBuildingUpgradeCost(def.id, nextLv);
                    const hasRealm = player.realmIndex >= def.minRealm;
                    const hasStones = cost ? player.spiritStones >= cost.stones : false;
                    const hasMats = cost ? cost.materials.every((m) => countOwned(m.itemId) >= m.qty) : false;

                    return (
                      <div key={def.id} className="flex flex-col justify-between rounded-xl border border-[#574534]/50 bg-[#0c0b09]/75 p-4 text-xs">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-display text-base font-semibold text-[#f4ecdd]">{def.name}</div>
                              <div className="mt-0.5 text-[#4fd1b0] font-tabular">
                                Cấp {st.level}/{def.maxLevel} · {def.effectPerLevel}
                              </div>
                            </div>
                            {upgrading && (
                              <span className="shrink-0 text-[11px] font-semibold text-[#e8c474] font-tabular">
                                Còn {st.upgradingDaysLeft}d
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 leading-relaxed text-[#c8ba9f]">{def.description}</p>

                          {!isMax && cost && !upgrading && (
                            <div className="mt-2.5 border-t border-[#574534]/35 pt-2 text-[11px] text-[#9d8e76] font-tabular">
                              Nâng Cấp {nextLv}: <span className={hasStones ? 'text-[#f2d99b]' : 'text-[#df6464]'}>{cost.stones} LT</span>
                              {cost.materials.map((m) => {
                                const have = countOwned(m.itemId);
                                const name = ITEM_MAP[m.itemId]?.name ?? m.itemId;
                                return (
                                  <span key={m.itemId} className="ml-2">
                                    · {name} <span className={have >= m.qty ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>{have}/{m.qty}</span>
                                  </span>
                                );
                              })}
                              <span className="ml-2">({cost.days}d)</span>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isMax || upgrading || !hasRealm || !hasStones || !hasMats}
                          onClick={() => onStartBuilding(def.id)}
                          className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a853] text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                        >
                          <Hammer className="h-3.5 w-3.5" />
                          <span>
                            {isMax
                              ? 'Đã đạt cấp tối đa'
                              : upgrading
                                ? `Đang thi công lên cấp ${st.targetLevel} (${st.upgradingDaysLeft} ngày)`
                                : !hasRealm
                                  ? `Cần ${REALMS[def.minRealm]?.name}`
                                  : `Nâng cấp Cấp ${nextLv}`}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: HERB GARDEN */}
      {subTab === 'garden' && (
        <div className="surface-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#f2d99b]">
                <Sprout className="h-4 w-4" />
                <span>Bách Thảo Dược Viên ({activePlots}/6 ô đất)</span>
              </h2>
              <p className="mt-1 text-xs text-[#9d8e76]">
                Linh thảo lớn lên theo số ngày thực tế trôi qua trong game. Nâng cấp Bách Thảo Dược Viên để mở thêm ô và rút ngắn ngày trồng.
              </p>
            </div>
            <div className="text-xs text-[#c8ba9f] font-tabular">
              Hạt giống hiện có: {ownedSeeds.length} loại
            </div>
          </div>

          {!hasCave ? (
            <div className="py-10 text-center text-xs text-[#9d8e76]">
              Hãy thuê hoặc mua động phủ trước để mở Dược Viên trồng linh thảo.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {cave.gardenPlots.map((plot, idx) => {
                const unlocked = idx < activePlots;
                const seedDef = plot.seedItemId ? HERB_SEED_MAP[plot.seedItemId] : null;
                const seedItem = plot.seedItemId ? ITEM_MAP[plot.seedItemId] : null;
                const herbItem = seedDef ? ITEM_MAP[seedDef.herbItemId] : null;
                const pct =
                  plot.seedItemId && plot.requiredDays > 0
                    ? Math.min(100, Math.round((plot.growthDays / plot.requiredDays) * 100))
                    : 0;
                const defaultSeed = selectedSeeds[idx] ?? ownedSeeds[0]?.seedItemId ?? '';

                return (
                  <div
                    key={plot.plotIndex}
                    className={`rounded-xl border p-4 text-xs space-y-3 ${
                      !unlocked
                        ? 'border-[#574534]/30 bg-[#0c0b09]/40 opacity-60'
                        : plot.ready
                          ? 'border-[#4fd1b0] bg-[#144d3e]/25'
                          : 'border-[#574534]/60 bg-[#0c0b09]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-[#f4ecdd]">
                        Ô đất #{idx + 1}
                      </span>
                      <span className="text-[11px] text-[#9d8e76]">
                        {!unlocked
                          ? `Mở ở Dược Viên Cấp ${idx}`
                          : !plot.seedItemId
                            ? 'Đất trống'
                            : plot.ready
                              ? 'Có thể thu hoạch!'
                              : `Đang sinh trưởng`}
                      </span>
                    </div>

                    {!unlocked ? (
                      <div className="py-4 text-center text-[11px] text-[#9d8e76]">
                        Nâng cấp Bách Thảo Dược Viên để khai khẩn ô này.
                      </div>
                    ) : !plot.seedItemId ? (
                      <div className="space-y-2.5">
                        {ownedSeeds.length === 0 ? (
                          <div className="py-3 text-[11px] text-[#9d8e76]">
                            Chưa có hạt giống. Có thể mua hạt giống tại Phường thị hoặc tìm trong bí cảnh.
                          </div>
                        ) : (
                          <>
                            <select
                              value={defaultSeed}
                              onChange={(e) => setSelectedSeeds((s) => ({ ...s, [idx]: e.target.value }))}
                              className="h-9 w-full rounded-lg border border-[#574534] bg-[#13110e] px-2.5 text-xs text-[#ede4d3]"
                            >
                              {ownedSeeds.map((sd) => {
                                const it = ITEM_MAP[sd.seedItemId];
                                const qty = countOwned(sd.seedItemId);
                                return (
                                  <option key={sd.seedItemId} value={sd.seedItemId}>
                                    {it?.name ?? sd.seedItemId} (x{qty}) · {sd.requiredDays}d
                                  </option>
                                );
                              })}
                            </select>
                            <button
                              type="button"
                              disabled={!defaultSeed}
                              onClick={() => onPlantSeed(idx, defaultSeed)}
                              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#2da687] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0]"
                            >
                              <Leaf className="h-3.5 w-3.5" />
                              <span>Gieo hạt</span>
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div>
                          <div className="font-semibold text-[#f2d99b]">{herbItem?.name ?? seedItem?.name}</div>
                          <div className="mt-0.5 text-[11px] text-[#c8ba9f] font-tabular">
                            Tiến độ: {plot.growthDays.toFixed(1)}/{plot.requiredDays} ngày · Phẩm chất: {plot.qualityScore}/100
                          </div>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#29211a]">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${pct}%`,
                              background: plot.ready ? '#4fd1b0' : '#d4a853',
                            }}
                          />
                        </div>

                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {plot.fertilized && <span className="text-[#4fd1b0]">Đã bón phân</span>}
                          {plot.mutated && <span className="text-[#f2d99b]">Đột biến dược tính!</span>}
                          {plot.hasPest && <span className="text-[#df6464]">Đang bị sâu linh thảo!</span>}
                        </div>

                        {plot.ready ? (
                          <button
                            type="button"
                            onClick={() => onHarvestPlot(idx)}
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a853] font-semibold text-[#0c0b09] hover:bg-[#e8c474]"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Thu hoạch linh thảo</span>
                          </button>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={plot.wateredDay === world.day}
                              onClick={() => onCarePlot(idx, 'water')}
                              className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded border border-[#2da687]/60 px-2 text-[#7ee3c7] disabled:opacity-40"
                            >
                              <Droplets className="h-3 w-3" />
                              <span>{plot.wateredDay === world.day ? 'Đã tưới' : 'Tưới'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={plot.fertilized || player.spiritStones < HERB_FERTILIZE_COST}
                              onClick={() => onCarePlot(idx, 'fertilize')}
                              className="inline-flex h-8 flex-1 items-center justify-center rounded border border-[#a87f31]/60 px-2 text-[#f2d99b] disabled:opacity-40"
                            >
                              Bón ({HERB_FERTILIZE_COST} LT)
                            </button>
                            {plot.hasPest && (
                              <button
                                type="button"
                                disabled={player.spiritStones < HERB_TREAT_PEST_COST}
                                onClick={() => onCarePlot(idx, 'treat_pest')}
                                className="inline-flex h-8 w-full items-center justify-center gap-1 rounded border border-[#df6464] px-2 text-[#df6464] disabled:opacity-40"
                              >
                                <Wrench className="h-3 w-3" />
                                <span>Trừ sâu bệnh ({HERB_TREAT_PEST_COST} LT)</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LONG-TERM SECLUSION */}
      {subTab === 'seclusion' && (
        <div className="surface-panel rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#f2d99b]">Bế Quan Trường Kỳ</h2>
              <p className="mt-1 text-xs text-[#9d8e76]">
                Tiến hành bế quan theo ngày thông qua đồng hồ chung của thế giới. Thế lực, đệ tử, đấu giá, bí cảnh và dược viên vẫn vận hành song song.
              </p>
            </div>
            <div className="text-right text-xs font-tabular">
              <div className="text-[#9d8e76]">Trạng thái bế quan</div>
              <div
                className="mt-0.5 font-semibold"
                style={{ color: SECLUSION_STATUS_LABEL[seclusion.lastStatus]?.color ?? '#c8ba9f' }}
              >
                {SECLUSION_STATUS_LABEL[seclusion.lastStatus]?.label ?? seclusion.lastStatus}
              </div>
            </div>
          </div>

          {seclusion.summary && (
            <div className="rounded-lg border border-[#a87f31]/40 bg-[#0c0b09]/80 p-3.5 text-xs text-[#ede4d3]">
              {seclusion.summary}
            </div>
          )}

          {!seclusion.active ? (
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-xs font-semibold text-[#f2d99b]">Chọn mục đích bế quan</div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {SECLUSION_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSecMode(m.id)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        secMode === m.id
                          ? 'border-[#d4a853] bg-[#d4a853]/15'
                          : 'border-[#574534]/50 bg-[#0c0b09]/70 hover:border-[#a87f31]'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#f4ecdd]">{m.label}</div>
                      <div className="mt-1 text-[11px] text-[#9d8e76]">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#c8ba9f]">Thời gian dự kiến (ngày)</span>
                    <span className="font-semibold text-[#f2d99b] font-tabular">{secDays} ngày</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[10, 30, 90, 180, 365].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSecDays(d)}
                        className={`h-8 rounded px-2.5 text-xs font-tabular ${
                          secDays === d
                            ? 'bg-[#d4a853] font-semibold text-[#0c0b09]'
                            : 'border border-[#574534] text-[#c8ba9f]'
                        }`}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#c8ba9f]">Tiêu hao linh thạch / ngày</span>
                    <span className="font-semibold text-[#4fd1b0] font-tabular">{secStonesPerDay} LT/ngày</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 5, 15, 30].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSecStonesPerDay(sp)}
                        className={`h-8 rounded px-2.5 text-xs font-tabular ${
                          secStonesPerDay === sp
                            ? 'bg-[#2da687] font-semibold text-[#0c0b09]'
                            : 'border border-[#574534] text-[#c8ba9f]'
                        }`}
                      >
                        {sp === 0 ? 'Không dùng' : `${sp} LT`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartSeclusion(secMode, secDays, secStonesPerDay)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#d4a853] text-sm font-semibold text-[#0c0b09] hover:bg-[#e8c474]"
              >
                <Play className="h-4 w-4" />
                <span>Khởi đầu kỳ Bế Quan ({secDays} ngày)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#4fd1b0]/50 bg-[#144d3e]/20 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-tabular">
                  <span className="font-semibold text-[#f4ecdd]">
                    Chế độ: {SECLUSION_MODES.find((m) => m.id === seclusion.mode)?.label ?? seclusion.mode}
                  </span>
                  <span className="text-[#4fd1b0]">
                    Tiến độ: {seclusion.elapsedDays} / {seclusion.plannedDays} ngày
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#0c0b09]">
                  <div
                    className="h-full bg-[#4fd1b0] transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((seclusion.elapsedDays / Math.max(1, seclusion.plannedDays)) * 100))}%`,
                    }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs font-tabular">
                  <div>
                    <div className="text-[#9d8e76]">Tu vi tích lũy</div>
                    <div className="font-semibold text-[#4fd1b0]">+{seclusion.totalExpGained}</div>
                  </div>
                  <div>
                    <div className="text-[#9d8e76]">Ngộ tính tăng</div>
                    <div className="font-semibold text-[#f2d99b]">+{seclusion.comprehensionGained}</div>
                  </div>
                  <div>
                    <div className="text-[#9d8e76]">Chi linh thạch</div>
                    <div className="font-semibold text-[#ede4d3]">{seclusion.spendStonesPerDay}/ngày</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[1, 10, 30].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => onStepSeclusion(step)}
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-[#2da687] text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] font-tabular"
                  >
                    Tiến +{step} ngày
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onCancelSeclusion}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#df6464]/70 text-xs font-semibold text-[#df6464] hover:bg-[#752727]/20"
                >
                  <PauseCircle className="h-4 w-4" />
                  <span>Xuất quan sớm</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
