import React, { useEffect, useState } from 'react';
import { Download, FolderOpen, RotateCcw, Save, Trash2, Upload, X } from 'lucide-react';
import { getFullRealmName } from '../data/gameData';
import { formatDate } from '../engine/simulation';
import {
  AUTO_SAVE_ID,
  CURRENT_SCHEMA_VERSION,
  MANUAL_SLOT_IDS,
  deleteGame,
  exportSaveJson,
  listSaveMetas,
  loadGameWithStatus,
  parseImportedSave,
  restoreFromBackup,
  type SaveSlotMeta,
} from '../engine/storage';
import type { GameSaveData } from '../types/game';

interface Props {
  open: boolean;
  canSaveCurrent: boolean;
  currentSaveBuilder?: () => GameSaveData;
  onClose: () => void;
  onLoadData: (data: GameSaveData) => void;
  onSaveToSlot?: (slotId: string, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export const SaveLoadModal: React.FC<Props> = ({
  open,
  canSaveCurrent,
  currentSaveBuilder,
  onClose,
  onLoadData,
  onSaveToSlot,
  onNotify,
}) => {
  const [metas, setMetas] = useState<SaveSlotMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      setMetas(await listSaveMetas());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setStatusMessage(null);
      void refresh();
    }
  }, [open]);

  if (!open) return null;

  const metaById = Object.fromEntries(metas.map((m) => [m.saveId, m]));
  const slots = [
    { id: AUTO_SAVE_ID, title: 'Tự động lưu', manual: false },
    ...MANUAL_SLOT_IDS.map((id, idx) => ({ id, title: `Vị trí lưu ${idx + 1}`, manual: true })),
  ];

  const handleLoad = async (id: string) => {
    setBusySlotId(id);
    setStatusMessage(null);
    try {
      const outcome = await loadGameWithStatus(id);
      if (!outcome.ok || !outcome.data) {
        const msg = outcome.message ?? 'Không thể tải bản lưu này.';
        setStatusMessage({ kind: 'error', text: msg });
        onNotify(msg);
        await refresh();
        return;
      }
      if (outcome.migrated && outcome.message) {
        onNotify(outcome.message);
      }
      onLoadData(outcome.data);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định khi tải bản lưu.';
      setStatusMessage({ kind: 'error', text: msg });
      onNotify(msg);
    } finally {
      setBusySlotId(null);
    }
  };

  const handleRestoreBackup = async (id: string) => {
    setBusySlotId(id);
    setStatusMessage(null);
    try {
      const outcome = await restoreFromBackup(id);
      if (!outcome.ok || !outcome.data) {
        const msg = outcome.message ?? 'Không thể khôi phục bản sao lưu.';
        setStatusMessage({ kind: 'error', text: msg });
        onNotify(msg);
        return;
      }
      const msg = outcome.message ?? 'Đã khôi phục bản sao lưu thành công.';
      setStatusMessage({ kind: 'info', text: msg });
      onNotify(msg);
      await refresh();
      onLoadData(outcome.data);
      onClose();
    } finally {
      setBusySlotId(null);
    }
  };

  const handleSave = async (id: string, title: string) => {
    if (!onSaveToSlot || busySlotId) return;
    setBusySlotId(id);
    setStatusMessage(null);
    try {
      await onSaveToSlot(id, title);
      await refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lưu dữ liệu thất bại. Vui lòng thử lại.';
      setStatusMessage({ kind: 'error', text: msg });
      onNotify(msg);
    } finally {
      setBusySlotId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusySlotId(id);
    setStatusMessage(null);
    try {
      await deleteGame(id);
      onNotify('Đã xóa bản lưu.');
      await refresh();
    } finally {
      setBusySlotId(null);
    }
  };

  const handleExport = () => {
    if (!currentSaveBuilder) return;
    try {
      const data = currentSaveBuilder();
      const blob = new Blob([exportSaveJson(data)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nghich_thien_tu_tien_${data.player.name.replace(/\s+/g, '_')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify('Đã xuất tệp sao lưu JSON.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xuất tệp JSON.';
      setStatusMessage({ kind: 'error', text: msg });
      onNotify(msg);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so user can re-select the same file after fixing it
    e.target.value = '';
    if (!file) return;
    setStatusMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseImportedSave(String(reader.result ?? ''));
        onLoadData(parsed);
        onNotify('Đã nhập và tải tệp lưu thành công!');
        onClose();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Tệp lưu không hợp lệ. Bản lưu hiện tại không bị ảnh hưởng.';
        setStatusMessage({ kind: 'error', text: msg });
        onNotify(msg);
      }
    };
    reader.onerror = () => {
      const msg = 'Không thể đọc tệp JSON từ thiết bị.';
      setStatusMessage({ kind: 'error', text: msg });
      onNotify(msg);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 pt-[env(safe-area-inset-top)] sm:items-center sm:p-4">
      <div className="surface-panel animate-modal-in flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl sm:rounded-xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#574534]/50 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f2d99b]">Lưu &amp; Tải Hành Trình</h2>
            <p className="text-xs text-[#9d8e76]">
              IndexedDB &amp; sao lưu cục bộ · Phiên bản dữ liệu v{CURRENT_SCHEMA_VERSION}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#574534] text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#ede4d3]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Independently scrollable body */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
          {statusMessage && (
            <div
              role="alert"
              className={`rounded-lg border px-3 py-2 text-xs ${
                statusMessage.kind === 'error'
                  ? 'border-[#c04848]/70 bg-[#752727]/25 text-[#f2b3b3]'
                  : 'border-[#2da687]/60 bg-[#144d3e]/30 text-[#7ee3c7]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {loading ? (
            <div className="py-8 text-center text-sm text-[#9d8e76]">Đang tải danh sách bản lưu...</div>
          ) : (
            slots.map((slot) => {
              const m = metaById[slot.id];
              const isBusy = busySlotId === slot.id;
              return (
                <div
                  key={slot.id}
                  className="flex flex-col gap-3 rounded-lg border border-[#574534]/60 bg-[#0c0b09]/75 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#ede4d3]">{slot.title}</span>
                      {m && (
                        <span
                          className={`text-[11px] font-mono ${
                            m.schemaVersion > CURRENT_SCHEMA_VERSION ? 'text-[#df6464]' : 'text-[#9d8e76]'
                          }`}
                        >
                          v{m.schemaVersion}
                        </span>
                      )}
                    </div>
                    {m ? (
                      <div className="mt-1 text-xs text-[#c8ba9f] font-tabular">
                        {m.playerName} · {getFullRealmName(m.realmIndex, m.stage)} · {formatDate(m.day)}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-[#9d8e76]">Trống</div>
                    )}
                    {m && (
                      <div className="mt-0.5 text-xs text-[#9d8e76] font-tabular">
                        Lưu lúc: {new Date(m.savedAt).toLocaleString('vi-VN')}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canSaveCurrent && slot.manual && (
                      <button
                        type="button"
                        disabled={Boolean(busySlotId)}
                        onClick={() => void handleSave(slot.id, slot.title)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#a87f31]/60 px-3 text-xs font-medium text-[#f2d99b] hover:bg-[#d4a853]/15 disabled:opacity-45 whitespace-nowrap"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{isBusy ? 'Đang lưu...' : 'Lưu'}</span>
                      </button>
                    )}
                    {m && (
                      <>
                        <button
                          type="button"
                          disabled={Boolean(busySlotId)}
                          onClick={() => void handleLoad(slot.id)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2da687] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-45 whitespace-nowrap"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          <span>Tải</span>
                        </button>
                        {m.hasBackup && (
                          <button
                            type="button"
                            disabled={Boolean(busySlotId)}
                            onClick={() => void handleRestoreBackup(slot.id)}
                            className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#a87f31]/50 px-2.5 text-xs text-[#e8c474] hover:bg-[#d4a853]/15 disabled:opacity-45 whitespace-nowrap"
                            title="Khôi phục từ bản sao lưu gần nhất"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Khôi phục</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={Boolean(busySlotId)}
                          onClick={() => void handleDelete(slot.id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#752727] text-[#df6464] hover:bg-[#752727]/25 disabled:opacity-45"
                          aria-label={`Xóa ${slot.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer with safe-area bottom inset */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#574534]/50 bg-[#13110e] px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex items-center gap-2">
            {canSaveCurrent && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#574534] px-3 text-xs text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#ede4d3] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xuất JSON</span>
              </button>
            )}
            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#574534] px-3 text-xs text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#ede4d3] whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" />
              <span>Nhập JSON</span>
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
            </label>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-lg border border-[#574534] px-4 text-xs font-medium text-[#ede4d3] hover:border-[#d4a853]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
