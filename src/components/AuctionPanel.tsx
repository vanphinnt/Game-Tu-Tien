import React, { useState } from 'react';
import { CheckCircle2, Clock, Coins, Gavel, Info, Sparkles } from 'lucide-react';
import { ITEM_MAP, RARITY_COLOR } from '../data/gameData';
import { getPlayerReservedAuctionStones } from '../engine/livingWorld';
import { formatDate } from '../engine/simulation';
import { getItemGradeQualityBadge } from '../engine/items/itemStats';
import type { PlayerState, WorldState } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface AuctionPanelProps {
  player: PlayerState;
  world: WorldState;
  onPlaceBid: (lotId: string, amount: number) => void;
  onSettle: () => void;
  onStartNow: () => void;
}

export const AuctionPanel: React.FC<AuctionPanelProps> = ({
  player,
  world,
  onPlaceBid,
  onSettle,
  onStartNow,
}) => {
  const auction = world.auction;
  const reservedTotal = getPlayerReservedAuctionStones(auction);
  // player.spiritStones already has escrowed deposits deducted
  const availableStones = Math.max(0, player.spiritStones);
  const [bidInputs, setBidInputs] = useState<Record<string, string>>({});
  const [inspectLot, setInspectLot] = useState<{ itemId: string; currentBid: number } | null>(null);

  return (
    <div className="space-y-5">
      <section className="surface-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#a87f31]/45 bg-[#29211a] text-[#f2d99b]">
              <Gavel className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f2d99b]">
                Đấu Giá Hội · Phường Thị
              </h2>
              <p className="text-xs text-[#9d8e76]">
                {auction?.status === 'open'
                  ? `Kỳ ${auction.round} đang mở · Còn ${Math.max(0, auction.endDay - world.day)} ngày`
                  : auction?.status === 'ended'
                    ? `Kỳ ${auction.round} đã đóng phiên · Chờ tất toán nhận vật phẩm`
                    : `Phiên tiếp theo dự kiến sau ${world.auctionDaysLeft} ngày`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-tabular">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#574534]/60 bg-[#0c0b09]/75 px-3 py-2">
              <Coins className="h-3.5 w-3.5 text-[#d4a853]" />
              <span className="text-[#9d8e76]">Khả dụng:</span>
              <span className="font-semibold text-[#f2d99b]">{availableStones} LT</span>
            </div>
            {reservedTotal > 0 && (
              <div className="rounded-lg border border-[#a87f31]/50 bg-[#29211a] px-3 py-2 text-[#f2d99b]">
                Giữ cọc: {reservedTotal} LT
              </div>
            )}
          </div>
        </div>

        {auction?.status === 'ended' && !auction.settled && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#4fd1b0]/45 bg-[#144d3e]/30 p-3.5">
            <div className="inline-flex items-center gap-2 text-xs text-[#7ee3c7]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Phiên đấu giá đã kết thúc. Nhấn tất toán để chuyển linh thạch và nhận các lô trúng thầu.</span>
            </div>
            <button
              type="button"
              onClick={onSettle}
              className="h-9 rounded-lg bg-[#2da687] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] whitespace-nowrap"
            >
              Tất toán ngay
            </button>
          </div>
        )}

        {(!auction || auction.status === 'settled') && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/75 p-4">
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-[#ede4d3]">Hiện chưa có phiên đấu giá nào đang mở</div>
              <p className="text-[#9d8e76]">
                Phường thị tự động mở phiên định kỳ theo thời gian. Bạn cũng có thể khai mạc sớm kỳ mới.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartNow}
              className="h-10 rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] whitespace-nowrap"
            >
              Mở phiên đấu giá
            </button>
          </div>
        )}
      </section>

      {auction && auction.status !== 'settled' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {auction.lots.map((lot) => {
            const item = ITEM_MAP[lot.itemId];
            const minBid = lot.highestBidderId
              ? lot.currentBid + Math.max(15, Math.round(lot.currentBid * 0.08))
              : lot.startPrice;
            const lotAvailable = Math.max(0, player.spiritStones);
            const rawInput = bidInputs[lot.id];
            const bidValue = rawInput !== undefined ? Number(rawInput) : minBid;
            const isWinning = lot.highestBidderType === 'player';
            const canBid =
              auction.status === 'open' &&
              !lot.sold &&
              !isWinning &&
              Number.isFinite(bidValue) &&
              Number.isInteger(bidValue) &&
              bidValue > 0 &&
              bidValue >= minBid &&
              bidValue <= lotAvailable;

            return (
              <div
                key={lot.id}
                className={`surface-panel flex flex-col gap-3 rounded-xl p-4 ${
                  isWinning ? 'border-[#4fd1b0]/55' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectLot({ itemId: lot.itemId, currentBid: lot.currentBid })}
                        className="inline-flex items-center gap-1.5 text-left font-display text-base font-bold hover:underline"
                        style={{ color: item ? RARITY_COLOR[item.rarity] ?? '#f2d99b' : '#f2d99b' }}
                      >
                        <span>{item?.name ?? lot.itemId}</span>
                        <Info className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      </button>
                      {item && (
                        <span className="text-[11px] text-[#9d8e76]">{getItemGradeQualityBadge(item)}</span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#c8ba9f]">
                      {item?.description ?? 'Bảo vật quý hiếm tại Phường Thị.'}
                    </p>
                    <p className="mt-1 text-[11px] text-[#9d8e76]">Ký gửi: {lot.sellerName}</p>
                  </div>
                  {isWinning && (
                    <span className="shrink-0 rounded-lg border border-[#4fd1b0]/45 bg-[#144d3e]/40 px-2 py-1 text-[11px] font-medium text-[#7ee3c7]">
                      Dẫn đầu
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-2.5 text-xs">
                  <div>
                    <div className="text-[#9d8e76]">Giá hiện tại</div>
                    <div className="font-semibold text-[#f2d99b] font-tabular">{lot.currentBid} LT</div>
                  </div>
                  <div>
                    <div className="text-[#9d8e76]">Trả giá cao nhất</div>
                    <div className="truncate font-medium text-[#ede4d3]">
                      {lot.highestBidderName ?? 'Chưa có'}
                    </div>
                  </div>
                </div>

                {auction.status === 'open' && !lot.sold && (
                  <>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={minBid}
                        step={10}
                        value={rawInput !== undefined ? rawInput : String(minBid)}
                        onChange={(e) => setBidInputs((prev) => ({ ...prev, [lot.id]: e.target.value }))}
                        className="h-10 min-w-0 flex-1 rounded-lg border border-[#574534] bg-[#0c0b09] px-3 text-xs text-[#ede4d3] font-tabular"
                      />
                      <button
                        type="button"
                        disabled={!canBid}
                        onClick={() => {
                          onPlaceBid(lot.id, bidValue);
                          setBidInputs((prev) => {
                            if (prev[lot.id] === undefined) return prev;
                            const next = { ...prev };
                            delete next[lot.id];
                            return next;
                          });
                        }}
                        className="h-10 shrink-0 rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                      >
                        {isWinning ? 'Đang dẫn đầu' : 'Đặt giá'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#9d8e76] font-tabular">
                      <span>Tối thiểu: {minBid} LT</span>
                      <span>Khả dụng: {lotAvailable} LT</span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {auction && auction.bidHistory.length > 0 && (
        <section className="surface-panel rounded-xl p-5">
          <h3 className="mb-3 inline-flex items-center gap-2 font-display text-base font-bold text-[#f2d99b]">
            <Clock className="h-4 w-4" />
            <span>Diễn biến trả giá</span>
          </h3>
          <div className="max-h-56 divide-y divide-[#574534]/25 overflow-y-auto pr-1 text-xs">
            {auction.bidHistory.map((b, i) => {
              const lot = auction.lots.find((l) => l.id === b.lotId);
              const itemName = lot ? ITEM_MAP[lot.itemId]?.name ?? lot.itemId : b.lotId;
              return (
                <div key={`${b.day}_${i}`} className="flex items-center justify-between gap-2 py-2">
                  <div className="truncate text-[#c8ba9f]">
                    <span className="mr-1.5 font-mono text-[#9d8e76]">{formatDate(b.day)}</span>
                    <span
                      className={
                        b.bidderType === 'player'
                          ? 'font-medium text-[#7ee3c7]'
                          : b.bidderType === 'faction'
                            ? 'text-[#f2d99b]'
                            : 'text-[#ede4d3]'
                      }
                    >
                      {b.bidderName}
                    </span>{' '}
                    trả giá {itemName}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#f2d99b] font-tabular">
                    <Sparkles className="h-3 w-3" /> {b.amount} LT
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <ItemDetailModal
        open={Boolean(inspectLot)}
        itemId={inspectLot?.itemId}
        player={player}
        world={world}
        customPriceLabel={inspectLot ? `Giá đấu hiện tại: ${inspectLot.currentBid} LT` : undefined}
        onClose={() => setInspectLot(null)}
      />
    </div>
  );
};
