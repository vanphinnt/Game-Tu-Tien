import React, { useState } from 'react';
import { Flame, Hammer, Info, RefreshCw, Scroll, Shield, Sparkles, XCircle } from 'lucide-react';
import {
  ITEM_MAP,
  PROFESSION_LABEL,
  RARITY_COLOR,
  REALMS,
  RECIPES,
} from '../data/gameData';
import { FORMATION_DEFS, FURNACES } from '../data/phase4Data';
import { getActiveFurnace } from '../engine/deepCrafting';
import { SYNTHESIS_RECIPES } from '../data/synthesisRecipesData';
import { getSalvagePreview } from '../engine/synthesisEngine';
import { countItem, getCraftSuccessRate } from '../engine/simulation';
import type { FormationScope, FormationTypeId, PlayerState, RecipeDef } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface Props {
  player: PlayerState;
  onCraft: (recipe: RecipeDef, options?: { usePurifiedHerb?: boolean }) => void;
  onSelectFurnace?: (itemId: string) => void;
  onDeployFormation?: (typeId: FormationTypeId, scope: FormationScope) => void;
  onMaintainFormation?: (uid: string) => void;
  onDismantleFormation?: (uid: string) => void;
  onSynthesize?: (recipeId: string) => void;
  onSalvageItem?: (itemId: string, qty?: number) => void;
}

export const CraftingPanel: React.FC<Props> = ({
  player,
  onCraft,
  onSelectFurnace,
  onDeployFormation,
  onMaintainFormation,
  onDismantleFormation,
  onSynthesize,
  onSalvageItem,
}) => {
  const [craftMode, setCraftMode] = useState<'normal' | 'synthesis' | 'salvage'>('normal');
  const [synCategory, setSynCategory] = useState<string>('all');
  const [prof, setProf] = useState<RecipeDef['profession']>('luyen_dan');
  const [usePurifiedHerb, setUsePurifiedHerb] = useState(false);
  const [formationScopes, setFormationScopes] = useState<Record<string, FormationScope>>({});
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const recipes = RECIPES.filter((r) => r.profession === prof);

  const tabs: Array<{ id: RecipeDef['profession']; label: string; icon: React.ReactNode }> = [
    { id: 'luyen_dan', label: 'Luyện đan', icon: <Flame className="h-4 w-4" /> },
    { id: 'luyen_khi', label: 'Luyện khí', icon: <Hammer className="h-4 w-4" /> },
    { id: 'tran_phap', label: 'Trận pháp', icon: <Shield className="h-4 w-4" /> },
    { id: 'phu_luc', label: 'Phù lục', icon: <Scroll className="h-4 w-4" /> },
  ];

  const currentExp = player.professionExp[prof];
  const profLevel = Math.floor(currentExp / 50) + 1;
  const activeFurnace = getActiveFurnace(player);
  const ownedFurnaces = FURNACES.filter((f) => countItem(player, f.itemId) > 0);
  const purifiedQty = countItem(player, 'bien_di_linh_hoa');
  const deployed = player.deployedFormations ?? [];
  const inSeclusion = Boolean(player.seclusion?.active);

  return (
    <div className="space-y-5">
      <div className="surface-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#574534]/40 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f2d99b]">Tu Chân Bách Nghệ</h2>
            <p className="mt-1 text-xs text-[#9d8e76]">
              Đan lô, phẩm chất đan dược, từ tố rèn khí và đại trận hộ thân đều gắn với công trình động phủ và kinh nghiệm nghề.
            </p>
          </div>
          <div className="text-right text-xs font-tabular">
            <div className="text-[#9d8e76]">Đẳng cấp {PROFESSION_LABEL[prof]}</div>
            <div className="mt-0.5 text-base font-bold text-[#4fd1b0]">
              Phẩm {profLevel} ({currentExp} EXP)
            </div>
          </div>
        </div>

        {/* Mode Switcher: Chế tạo thường / Hợp thành / Phân giải */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {([
            ['normal', 'Chế tạo'],
            ['synthesis', 'Hợp thành'],
            ['salvage', 'Phân giải'],
          ] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setCraftMode(m)}
              className={`min-h-[42px] rounded-lg border text-xs font-semibold transition-colors sm:text-sm ${
                craftMode === m
                  ? 'border-[#d4a853] bg-[#2a2117] text-[#f2d99b]'
                  : 'border-[#3a4a57]/70 bg-[#0c0b09]/70 text-[#9aa6b2] hover:text-[#ede4d3]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {craftMode === 'normal' && (
          <div className="mt-3 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setProf(t.id)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap sm:h-11 sm:px-4 sm:text-sm ${
                  prof === t.id
                    ? 'bg-[#d4a853] text-[#0c0b09]'
                    : 'border border-[#574534] bg-[#0c0b09]/70 text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#ede4d3]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Active Furnace + Optional Herb Enhancement */}
        {craftMode === 'normal' && (prof === 'luyen_dan' || prof === 'luyen_khi') && (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[#9d8e76]">Lô đỉnh đang dùng:</div>
              {activeFurnace ? (
                <button
                  type="button"
                  onClick={() => setInspectItemId(activeFurnace.itemId)}
                  className="mt-0.5 inline-flex items-center gap-1 text-left font-semibold text-[#f2d99b] hover:underline font-tabular"
                >
                  <span>
                    {activeFurnace.name} (Cấp {activeFurnace.tier}: +{activeFurnace.successBonus}% thành công · +{activeFurnace.qualityBonus} phẩm chất · -{activeFurnace.toxinReducePct}% đan độc)
                  </span>
                  <Info className="h-3 w-3 shrink-0 opacity-75" />
                </button>
              ) : (
                <div className="mt-0.5 text-[#c8ba9f]">Lò luyện cơ bản (Chưa sở hữu Đan Lô chuyên dụng)</div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ownedFurnaces.length > 1 && onSelectFurnace && (
                <select
                  value={activeFurnace?.itemId ?? ''}
                  onChange={(e) => onSelectFurnace(e.target.value)}
                  className="h-9 rounded-lg border border-[#574534] bg-[#13110e] px-2.5 text-xs text-[#ede4d3]"
                >
                  {ownedFurnaces.map((f) => (
                    <option key={f.itemId} value={f.itemId}>
                      {f.name} (Cấp {f.tier})
                    </option>
                  ))}
                </select>
              )}

              {prof === 'luyen_dan' && (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#2da687]/40 bg-[#144d3e]/20 px-3 py-1.5 text-xs text-[#7ee3c7]">
                  <input
                    type="checkbox"
                    checked={usePurifiedHerb && purifiedQty > 0}
                    disabled={purifiedQty <= 0}
                    onChange={(e) => setUsePurifiedHerb(e.target.checked)}
                    className="accent-[#4fd1b0]"
                  />
                  <span>
                    Thêm Biến Dị Linh Hoa ({purifiedQty})
                  </span>
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Recipes Grid & Formations (normal mode only) */}
      {craftMode === 'normal' && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {recipes.map((rec) => {
          const outItem = ITEM_MAP[rec.outputItemId];
          const hasRealm = player.realmIndex >= rec.minRealm;
          const hasMats = rec.ingredients.every((ing) => countItem(player, ing.itemId) >= ing.qty);
          const rate = getCraftSuccessRate(player, rec);

          return (
            <div key={rec.id} className="surface-panel flex flex-col justify-between rounded-xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3
                      className="font-display text-lg font-semibold"
                      style={{ color: RARITY_COLOR[outItem?.rarity ?? 'Phàm'] }}
                    >
                      {rec.name}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-[#9d8e76] font-tabular">
                      <span>Sản phẩm:</span>
                      <button
                        type="button"
                        onClick={() => setInspectItemId(rec.outputItemId)}
                        className="inline-flex items-center gap-1 font-medium text-[#ede4d3] hover:text-[#f2d99b] hover:underline"
                      >
                        <span>{outItem?.name}</span>
                        <Info className="h-3 w-3 opacity-70" />
                      </button>
                      <span>x{rec.outputQty} · Yêu cầu {REALMS[rec.minRealm].name}</span>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#4fd1b0] font-tabular">
                    Tỷ lệ {rate}%
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#c8ba9f]">{rec.description}</p>

                <div className="mt-3 space-y-1.5 border-t border-[#574534]/40 pt-3 text-xs font-tabular">
                  <div className="text-[#9d8e76]">Nguyên liệu cần:</div>
                  {rec.ingredients.map((ing) => {
                    const owned = countItem(player, ing.itemId);
                    const ok = owned >= ing.qty;
                    return (
                      <div key={ing.itemId} className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setInspectItemId(ing.itemId)}
                          className="inline-flex items-center gap-1 text-left text-[#ede4d3] hover:text-[#f2d99b] hover:underline"
                        >
                          <span>{ITEM_MAP[ing.itemId]?.name ?? ing.itemId}</span>
                          <Info className="h-3 w-3 opacity-65" />
                        </button>
                        <span className={ok ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                          {owned} / {ing.qty}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={inSeclusion || !hasRealm || !hasMats}
                onClick={() =>
                  onCraft(rec, prof === 'luyen_dan' ? { usePurifiedHerb: usePurifiedHerb && purifiedQty > 0 } : undefined)
                }
                className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#d4a853] text-sm font-semibold text-[#0c0b09] transition-colors hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
              >
                {inSeclusion
                  ? 'Hãy xuất quan trước khi luyện chế'
                  : !hasRealm
                    ? `Cần ${REALMS[rec.minRealm].name}`
                    : !hasMats
                      ? 'Thiếu nguyên liệu'
                      : `Bắt đầu luyện chế (3 ngày)`}
              </button>
            </div>
          );
        })}
      </div>

      {/* 8-Formation Deployment & Management (visible in Trận pháp tab) */}
      {prof === 'tran_phap' && onDeployFormation && (
        <div className="space-y-5">
          {deployed.length > 0 && (
            <div className="surface-panel rounded-xl p-5 space-y-3">
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
                <Sparkles className="h-4 w-4" />
                <span>Đại Trận Đang Vận Hành ({deployed.length}/2 phạm vi)</span>
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {deployed.map((fm) => (
                  <div key={fm.uid} className="rounded-xl border border-[#4fd1b0]/50 bg-[#144d3e]/20 p-4 text-xs space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold text-[#f4ecdd]">{fm.name}</div>
                        <div className="text-[#9d8e76]">
                          Phạm vi: {fm.scope === 'dong_phu' ? 'Hộ Động Phủ' : 'Hộ Thân Theo Người'} · Uy lực {fm.power}
                        </div>
                      </div>
                      <span className="font-semibold text-[#4fd1b0] font-tabular">
                        {fm.daysLeft}/{fm.maxDays}d
                      </span>
                    </div>
                    <div className="text-[11px] text-[#c8ba9f] font-tabular">
                      {fm.qiBonus > 0 && `Tụ linh +${Math.round(fm.qiBonus * 100)}% · `}
                      {fm.combatAtkPct > 0 && `ATK +${fm.combatAtkPct}% · `}
                      {fm.combatDefPct > 0 && `DEF +${fm.combatDefPct}% · `}
                      {fm.tribulationResistPct > 0 && `Kháng kiếp ${fm.tribulationResistPct}% · `}
                      {fm.stealthPct > 0 && `Ẩn nặc ${fm.stealthPct}% · `}
                      {fm.travelSpeedPct > 0 && `Tốc độ đi +${fm.travelSpeedPct}% · `}
                      An toàn +{fm.caveSafetyBonus}
                    </div>
                    <div className="flex gap-2">
                      {onMaintainFormation && (
                        <button
                          type="button"
                          disabled={player.spiritStones < fm.maintenanceStones}
                          onClick={() => onMaintainFormation(fm.uid)}
                          className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded border border-[#2da687]/60 text-[#7ee3c7] disabled:opacity-40"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Duy trì ({fm.maintenanceStones} LT)</span>
                        </button>
                      )}
                      {onDismantleFormation && (
                        <button
                          type="button"
                          onClick={() => onDismantleFormation(fm.uid)}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded border border-[#752727] px-3 text-[#df6464]"
                        >
                          <XCircle className="h-3 w-3" />
                          <span>Thu hồi</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="surface-panel rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#f2d99b]">Bố Trí Trận Pháp (8 Hệ Thống Cổ Trận)</h3>
              <p className="mt-0.5 text-xs text-[#9d8e76]">
                Mỗi phạm vi (Động Phủ / Hộ Thân) chỉ vận hành 1 đại trận và không cộng dồn cùng loại trận pháp.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {FORMATION_DEFS.map((def) => {
                const chosenScope = formationScopes[def.id] ?? def.defaultScope;
                const alreadySameType = deployed.some((f) => f.typeId === def.id);
                const realmOk = player.realmIndex >= def.minRealm;
                const matsOk = def.requiredItems.every((ri) => countItem(player, ri.itemId) >= ri.qty);
                const needCave = chosenScope === 'dong_phu' && (!player.cave || player.cave.status === 'none');

                return (
                  <div key={def.id} className="flex flex-col justify-between rounded-xl border border-[#574534]/55 bg-[#0c0b09]/75 p-4 text-xs">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-base font-bold text-[#f4ecdd]">{def.name}</div>
                          <div className="text-[#9d8e76] font-tabular">
                            Cấp {def.grade} · Thời hạn {def.durationDays}d · Duy trì {def.maintenanceStones} LT
                          </div>
                        </div>
                        <span className="text-[#4fd1b0] font-tabular">{REALMS[def.minRealm]?.name}+</span>
                      </div>

                      <p className="leading-relaxed text-[#c8ba9f]">{def.description}</p>

                      <div className="space-y-1 border-t border-[#574534]/35 pt-2 text-[11px] font-tabular">
                        {def.requiredItems.map((ri) => {
                          const have = countItem(player, ri.itemId);
                          return (
                            <div key={ri.itemId} className="flex justify-between">
                              <span className="text-[#c8ba9f]">{ITEM_MAP[ri.itemId]?.name ?? ri.itemId}</span>
                              <span className={have >= ri.qty ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                                {have} / {ri.qty}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {def.allowedScopes.length > 1 && (
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[#9d8e76]">Phạm vi:</span>
                          {def.allowedScopes.map((sc) => (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => setFormationScopes((prev) => ({ ...prev, [def.id]: sc }))}
                              className={`h-7 rounded px-2 text-[11px] ${
                                chosenScope === sc
                                  ? 'bg-[#2da687] font-semibold text-[#0c0b09]'
                                  : 'border border-[#574534] text-[#c8ba9f]'
                              }`}
                            >
                              {sc === 'dong_phu' ? 'Động Phủ' : 'Hộ Thân'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={alreadySameType || !realmOk || !matsOk || needCave}
                      onClick={() => onDeployFormation(def.id, chosenScope)}
                      className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#d4a853] font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                    >
                      {alreadySameType
                        ? 'Đã đang vận hành loại này'
                        : !realmOk
                          ? `Cần ${REALMS[def.minRealm]?.name}`
                          : needCave
                            ? 'Cần có Động phủ để bày ở phạm vi này'
                            : !matsOk
                              ? 'Thiếu trận kỳ / vật liệu'
                              : `Bố trí (${chosenScope === 'dong_phu' ? 'Động Phủ' : 'Hộ Thân'})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
        </>
      )}
      {/* Synthesis Mode (Stage 11: Hợp thành công pháp, trang bị, trận pháp, phù lục, nguyên liệu) */}
      {craftMode === 'synthesis' && (
        <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#f2d99b]">Hợp Thành Đài</h3>
              <p className="text-xs text-[#9aa6b2]">
                Xác suất xác định (không thể reload để quay lại). Trang bị bộ Thượng cấp không thể hợp thành — độc quyền săn Boss / Bí cảnh.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {([
                ['all', 'Tất cả'],
                ['material', 'Nguyên liệu'],
                ['technique', 'Công pháp'],
                ['equipment', 'Trang bị'],
                ['formation', 'Trận pháp'],
                ['talisman', 'Phù lục'],
              ] as const).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSynCategory(cat)}
                  className={`min-h-[34px] rounded-lg px-2.5 font-medium ${
                    synCategory === cat ? 'bg-[#d4a853] text-[#0c0b09]' : 'bg-[#0c0b09] text-[#9aa6b2] hover:text-[#ede4d3]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {SYNTHESIS_RECIPES.filter((r) => synCategory === 'all' || r.category === synCategory).map((rec) => {
              const realmOk = player.realmIndex >= rec.minRealm;
              const stonesOk = player.spiritStones >= rec.stoneCost;
              const matsOk = rec.inputs.every((inp) => countItem(player, inp.itemId) >= inp.qty);
              const profBonus = Math.min(14, Math.floor((player.professionExp[rec.profession] ?? 0) / 60) * 2);
              const chance = Math.min(98, rec.baseSuccessPct + profBonus);
              const canRun = !inSeclusion && realmOk && stonesOk && matsOk && Boolean(onSynthesize);
              return (
                <div key={rec.id} className="flex flex-col justify-between rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3.5 text-xs space-y-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectItemId(rec.outputItemId)}
                        className="font-display text-sm font-bold text-[#f4ecdd] text-left hover:underline"
                      >
                        {rec.name}
                      </button>
                      <span className="shrink-0 font-tabular text-[#4fd1b0]">{chance}%</span>
                    </div>
                    <div className="text-[11px] text-[#9aa6b2]">{rec.description}</div>
                    <div className="flex flex-wrap gap-x-3 text-[11px] font-tabular text-[#c8ba9f]">
                      <span>{REALMS[rec.minRealm]?.name}+</span>
                      <span>· {rec.stoneCost} LT</span>
                      <span>· {rec.daysCost} ngày</span>
                    </div>
                    <div className="space-y-1 border-t border-[#574534]/35 pt-2 text-[11px] font-tabular">
                      {rec.inputs.map((inp) => {
                        const have = countItem(player, inp.itemId);
                        return (
                          <div key={inp.itemId} className="flex justify-between gap-2">
                            <span className="truncate text-[#c8ba9f]">{ITEM_MAP[inp.itemId]?.name ?? inp.itemId}</span>
                            <span className={have >= inp.qty ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                              {have}/{inp.qty}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canRun}
                    onClick={() => onSynthesize?.(rec.id)}
                    className="min-h-[40px] w-full rounded-lg bg-[#d4a853] font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#8a94a0]"
                  >
                    {!realmOk
                      ? `Cần ${REALMS[rec.minRealm]?.name}`
                      : !stonesOk
                        ? 'Thiếu linh thạch'
                        : !matsOk
                          ? 'Thiếu nguyên liệu'
                          : 'Bắt đầu hợp thành'}
                  </button>
                </div>
              );
            })}
          </div>

          {(player.synthesisHistory?.length ?? 0) > 0 && (
            <div className="border-t border-[#574534]/40 pt-3 space-y-1.5">
              <div className="text-xs font-semibold text-[#f2d99b]">Lịch sử hợp thành gần đây</div>
              <div className="max-h-40 space-y-1 overflow-y-auto text-[11px]">
                {player.synthesisHistory!.slice(0, 8).map((h) => (
                  <div key={h.id} className="flex flex-wrap justify-between gap-2 rounded bg-[#0c0b09]/60 px-2.5 py-1.5">
                    <span className={h.success ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>{h.note}</span>
                    <span className="font-tabular text-[#8a94a0]">Ngày {h.day}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Salvage Mode (Stage 11: Phân giải thu hồi 50% linh thạch, chống loop vô hạn) */}
      {craftMode === 'salvage' && (
        <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-3">
          <div className="border-b border-[#574534]/40 pb-3">
            <h3 className="font-display text-lg font-bold text-[#f2d99b]">Phân Giải Trang Bị</h3>
            <p className="text-xs text-[#9aa6b2]">
              Chỉ phân giải trang bị/pháp bảo/trận bàn dư trong túi (không ảnh hưởng đồ đang mặc). Giá trị thu hồi luôn thấp hơn chi phí gốc (50% giá cơ bản).
            </p>
          </div>
          {(() => {
            const salvageable = player.inventory
              .map((inv) => {
                const def = ITEM_MAP[inv.itemId];
                const preview = getSalvagePreview(inv.itemId);
                const equippedCnt = Object.values(player.equipped ?? {}).filter((id) => id === inv.itemId).length;
                const spare = Math.max(0, inv.qty - equippedCnt);
                return { inv, def, preview, spare };
              })
              .filter((x) => x.def && x.preview.canSalvage && x.spare > 0);
            if (salvageable.length === 0) {
              return <div className="py-8 text-center text-xs text-[#9aa6b2]">Không có trang bị dư nào có thể phân giải.</div>;
            }
            return (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {salvageable.map(({ inv, def, preview, spare }) => (
                  <div key={inv.itemId} className="flex items-center justify-between gap-2 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/75 p-3 text-xs">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#ede4d3]">{def!.name}</div>
                      <div className="text-[11px] font-tabular text-[#9aa6b2]">
                        Dư: {spare} · Thu hồi {preview.stones} LT/món
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={inSeclusion || !onSalvageItem}
                      onClick={() => onSalvageItem?.(inv.itemId, 1)}
                      className="min-h-[40px] shrink-0 rounded-lg border border-[#a87f31]/70 bg-[#2a2117] px-3 text-xs font-semibold text-[#f2d99b] hover:bg-[#3a2d1f] disabled:opacity-45"
                    >
                      Phân giải 1
                    </button>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      <ItemDetailModal
        open={Boolean(inspectItemId)}
        itemId={inspectItemId ?? undefined}
        player={player}
        onClose={() => setInspectItemId(null)}
      />
    </div>
  );
};

