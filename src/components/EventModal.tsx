import React, { useState } from 'react';
import { Compass, Info } from 'lucide-react';
import { ITEM_MAP } from '../data/gameData';
import type { ActiveEventModal } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface Props {
  event: ActiveEventModal;
  spiritStones: number;
  onChoose: (choiceId: string) => void;
}

const CATEGORY_NAME: Record<string, string> = {
  dong_phu: 'Phát hiện động phủ',
  tu_si: 'Tu sĩ bí ẩn',
  dau_gia: 'Đấu giá hội',
  yeu_thu: 'Yêu thú tập kích',
  linh_duoc: 'Tranh đoạt linh dược',
  bi_canh: 'Bí cảnh dị tượng',
  dai_chien: 'Phong vân tông môn',
  thien_tai: 'Thiên tài xuất thế',
  di_tich: 'Di tích thượng cổ',
};

export const EventModal: React.FC<Props> = ({ event, spiritStones, onChoose }) => {
  const [inspectOpen, setInspectOpen] = useState(false);
  const auctionItem = event.auctionItem ? ITEM_MAP[event.auctionItem.itemId] : null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 pt-[env(safe-area-inset-top)] sm:items-center sm:p-4">
      <div className="surface-panel animate-modal-in flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl sm:rounded-xl">
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
        <div className="flex items-center gap-2 text-xs text-[#d4a853]">
          <Compass className="h-4 w-4" />
          <span>{CATEGORY_NAME[event.category] ?? 'Kỳ ngộ giang hồ'}</span>
        </div>
        <h2 className="mt-2 font-display text-2xl font-bold text-[#f4ecdd]">{event.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#c8ba9f]">{event.description}</p>

        {auctionItem && event.auctionItem && (
          <div className="mt-4 rounded-lg border border-[#a87f31]/40 bg-[#0c0b09]/70 p-3 text-xs">
            <button
              type="button"
              onClick={() => setInspectOpen(true)}
              className="inline-flex items-center gap-1.5 text-left font-semibold text-[#f2d99b] hover:underline"
            >
              <span>{auctionItem.name}</span>
              <Info className="h-3.5 w-3.5 opacity-75" />
            </button>
            <div className="mt-1 text-[#9d8e76]">{auctionItem.description}</div>
            <div className="mt-1.5 text-[#4fd1b0] font-tabular">
              Giá đấu: {event.auctionItem.price} linh thạch (Ngươi có {spiritStones})
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          {event.choices.map((c) => {
            const needStones = c.costStones ?? (event.eventId === 'ev_dau_gia' && c.id === 'bid' ? event.auctionItem?.price ?? 0 : 0);
            const cantAfford = needStones > 0 && spiritStones < needStones;
            return (
              <button
                key={c.id}
                type="button"
                disabled={cantAfford}
                onClick={() => onChoose(c.id)}
                className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                  cantAfford
                    ? 'cursor-not-allowed border-[#574534]/30 bg-[#0c0b09]/40 opacity-50'
                    : 'border-[#a87f31]/45 bg-[#1f1914] hover:border-[#d4a853] hover:bg-[#29211a]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#ede4d3]">{c.label}</span>
                  {needStones > 0 && (
                    <span className="text-xs text-[#d4a853] font-tabular">-{needStones} LT</span>
                  )}
                </div>
                <div className="mt-1 text-xs text-[#9d8e76]">
                  {cantAfford ? 'Không đủ linh thạch.' : c.hint}
                </div>
              </button>
            );
          })}
        </div>
        </div>
      </div>

      <ItemDetailModal
        open={inspectOpen}
        itemId={event.auctionItem?.itemId}
        customPriceLabel={event.auctionItem ? `Giá khởi điểm: ${event.auctionItem.price} LT` : undefined}
        onClose={() => setInspectOpen(false)}
      />
    </div>
  );
};
