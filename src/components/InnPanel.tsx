import React from 'react';
import { BedDouble, Coins, Compass, Lock, MessageSquare, ShoppingBag, Users, X } from 'lucide-react';
import { ITEM_MAP, LOCATION_MAP, REALMS } from '../data/gameData';
import { canPurchaseItemByRealm } from '../data/tierSystem';
import { INN_RUMOR_COST, INN_RUMOR_LABEL, getInnAtLocation, isRumorExpired } from '../engine/innEngine';
import type { InnRumorTier, PlayerState, WorldState } from '../types/game';

interface InnPanelProps {
  player: PlayerState;
  world: WorldState;
  onRest: (days: number) => void;
  onBuyItem: (itemId: string) => void;
  onInquireRumor: (tier: InnRumorTier) => void;
  onInspectItem?: (itemId: string, priceLabel?: string) => void;
  onClose?: () => void;
  onNavigateToLocation?: (locationId: string) => void;
}

const RUMOR_TIERS: InnRumorTier[] = ['free', 'low', 'mid', 'high', 'quest'];

export const InnPanel: React.FC<InnPanelProps> = ({
  player,
  world,
  onRest,
  onBuyItem,
  onInquireRumor,
  onInspectItem,
  onClose,
  onNavigateToLocation,
}) => {
  const inn = getInnAtLocation(world.locationId);
  if (!inn) {
    return (
      <div className="surface-panel rounded-xl p-4 text-center text-sm text-[#9aa6b2]">
        Địa điểm này không có quán trọ.
      </div>
    );
  }

  const inSeclusion = Boolean(player.seclusion?.active);
  const rumors = player.innRumors ?? [];

  return (
    <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-[#3a4a57]/60 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-bold text-[#f2d99b] sm:text-xl">{inn.name}</h3>
            <span className="rounded bg-[#1a242c] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#4fd1b0]">
              {inn.serviceTier === 'full' ? 'Quán trọ đầy đủ' : 'Dịch trạm nhỏ'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#9aa6b2]">{inn.description}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quán trọ"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] text-[#9aa6b2] hover:text-[#f4ecdd]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Rest Section */}
      <section className="rounded-lg border border-[#3a4a57]/55 bg-[#0f1419] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#ede4d3]">
            <BedDouble className="h-4 w-4 text-[#4fd1b0]" />
            <span>Nghỉ ngơi hồi phục</span>
          </span>
          <span className="font-tabular text-[#f2d99b]">{inn.restCostPerDay} LT / ngày</span>
        </div>
        <p className="text-[11px] text-[#9aa6b2]">
          Hồi ~{Math.round(inn.restHpPct * 100)}% HP và ~{Math.round(inn.restMpPct * 100)}% MP mỗi ngày.
          Không chữa khỏi tức thì trọng thương căn cơ hay thần hồn — vẫn cần bế quan hoặc đan dược.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((days) => {
            const cost = inn.restCostPerDay * days;
            const disabled = inSeclusion || player.spiritStones < cost;
            return (
              <button
                key={days}
                type="button"
                disabled={disabled}
                onClick={() => onRest(days)}
                className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-[#2da687]/65 bg-[#122e27] px-2 py-1.5 text-xs font-semibold text-[#7bf0cf] transition-colors hover:bg-[#173d34] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Nghỉ {days} ngày</span>
                <span className="text-[10px] font-tabular text-[#c8ba9f]">{cost} LT</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Rumors / Boss Intel Section */}
      <section className="rounded-lg border border-[#3a4a57]/55 bg-[#0f1419] p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ede4d3]">
          <MessageSquare className="h-4 w-4 text-[#d4a853]" />
          <span>Nghe ngóng tin tức &amp; Mật báo Boss lưu động</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {RUMOR_TIERS.map((tier) => {
            const cost = INN_RUMOR_COST[tier];
            const disabled = inSeclusion || player.spiritStones < cost;
            return (
              <button
                key={tier}
                type="button"
                disabled={disabled}
                onClick={() => onInquireRumor(tier)}
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#574534]/65 bg-[#181512] px-3 py-2 text-left text-xs transition-colors hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="min-w-0 truncate font-medium text-[#ede4d3]">{INN_RUMOR_LABEL[tier]}</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-tabular text-[11px] font-semibold text-[#f2d99b]">
                  <Coins className="h-3 w-3" />
                  {cost === 0 ? 'Miễn phí' : `${cost} LT`}
                </span>
              </button>
            );
          })}
        </div>

        {rumors.length > 0 && (
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1 pt-1">
            {rumors.slice(0, 8).map((rm) => {
              const expired = isRumorExpired(rm, world.day);
              return (
                <div
                  key={rm.id}
                  className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                    expired
                      ? 'border-[#3a4a57]/35 bg-[#111519]/60 opacity-65'
                      : rm.verified
                        ? 'border-[#d4a853]/65 bg-[#1e1912]'
                        : 'border-[#3a4a57]/60 bg-[#141a20]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold text-[#f4ecdd]">{rm.title}</span>
                    <span
                      className={`text-[10px] font-semibold font-tabular ${
                        expired ? 'text-[#df6464]' : 'text-[#4fd1b0]'
                      }`}
                    >
                      {expired ? `Đã hết hạn (Ngày ${rm.expiresDay})` : `Hạn ngày ${rm.expiresDay}`}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#c3cdd6]">{rm.content}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#9aa6b2] font-tabular">
                    <span>Ghi nhận ngày {rm.recordedDay} · {LOCATION_MAP[rm.locationId]?.name ?? rm.locationId}</span>
                    {!expired && rm.linkedLocationId && onNavigateToLocation && (
                      <button
                        type="button"
                        onClick={() => onNavigateToLocation(rm.linkedLocationId!)}
                        className="inline-flex items-center gap-1 rounded border border-[#2da687]/60 bg-[#122e27] px-2 py-1 text-[10px] font-semibold text-[#7bf0cf] hover:bg-[#173d34]"
                      >
                        <Compass className="h-3 w-3" />
                        <span>Tới {LOCATION_MAP[rm.linkedLocationId]?.name ?? rm.linkedLocationId}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Shop Section (basic supplies only; hard-blocked from Upper sets) */}
      <section className="rounded-lg border border-[#3a4a57]/55 bg-[#0f1419] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#ede4d3]">
            <ShoppingBag className="h-4 w-4 text-[#4fd1b0]" />
            <span>Quầy nhu yếu phẩm</span>
          </span>
          <span className="text-[11px] text-[#9aa6b2]">Không bán trang bị Thượng cấp</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {inn.shopItemIds.map((itemId) => {
            const def = ITEM_MAP[itemId];
            if (!def) return null;
            const realmCheck = canPurchaseItemByRealm(player.realmIndex, def);
            const reqRealmName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
            const disabled = inSeclusion || !realmCheck.ok || player.spiritStones < def.price;
            return (
              <div
                key={itemId}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                  realmCheck.ok
                    ? 'border-[#3a4a57]/50 bg-[#141a20] hover:border-[#d4a853]/50'
                    : 'border-[#3a4a57]/30 bg-[#141a20]/60 opacity-65'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onInspectItem?.(itemId, `${def.price} LT`)}
                  className="min-w-0 flex-1 text-left focus:outline-none"
                  title={`Xem thông tin ${def.name}`}
                  aria-label={`Xem thông tin ${def.name}`}
                >
                  <div className="truncate font-semibold text-[#ede4d3] transition-colors hover:text-[#f2d99b]">
                    {def.name}
                  </div>
                  <div className="truncate text-[10px] text-[#9aa6b2]">{def.description}</div>
                  {!realmCheck.ok && (
                    <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#df6464]">
                      <Lock className="h-2.5 w-2.5" />
                      <span>Cần tối thiểu {reqRealmName}</span>
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onBuyItem(itemId)}
                  className="min-h-[40px] shrink-0 rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-45 font-tabular"
                >
                  {!realmCheck.ok ? `Khóa · ${reqRealmName}` : `${def.price} LT`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Resident NPCs */}
      {inn.npcs.length > 0 && (
        <section className="rounded-lg border border-[#3a4a57]/45 bg-[#0f1419]/70 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9aa6b2]">
            <Users className="h-3.5 w-3.5" />
            <span>Người trong quán</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {inn.npcs.map((npc) => (
              <div key={npc.id} className="text-xs">
                <span className="font-semibold text-[#f2d99b]">{npc.name}</span>
                <span className="text-[#9aa6b2]"> · {npc.role}</span>
                <p className="mt-0.5 text-[11px] text-[#c3cdd6]">{npc.rumorHint}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
