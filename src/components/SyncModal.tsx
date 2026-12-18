import React, { useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Link2,
  RefreshCw,
  Unlink,
  X,
} from 'lucide-react';
import type { SyncMeta } from '../storage/db';
import { isValidSyncCode, normalizeSyncCode } from '../storage/sync';

interface SyncModalProps {
  isOpen: boolean;
  isOnline: boolean;
  syncMeta: SyncMeta;
  isSyncing: boolean;
  syncError: string | null;
  stats: {
    lessonsCompleted: number;
    srsCardsCount: number;
    progressionsCount: number;
  };
  onClose: () => void;
  onCreateCode: () => Promise<void>;
  onLinkCode: (code: string) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onUnlink: () => Promise<void>;
}

function formatSyncTime(ts: number | null): string {
  if (!ts) return 'Chưa đồng bộ';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Vừa xong';
  return new Date(ts).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  isOnline,
  syncMeta,
  isSyncing,
  syncError,
  stats,
  onClose,
  onCreateCode,
  onLinkCode,
  onSyncNow,
  onUnlink,
}) => {
  const [inputCode, setInputCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!syncMeta.syncCode) return;
    try {
      await navigator.clipboard.writeText(syncMeta.syncCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleSubmitLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const normalized = normalizeSyncCode(inputCode);
    if (!isValidSyncCode(normalized)) {
      setLocalError('Mã đồng bộ chưa đúng định dạng (ví dụ: HOP-ABCD-1234).');
      return;
    }
    await onLinkCode(normalized);
  };

  const displayedError = localError || syncError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Đồng bộ Cloudflare D1 bằng Sync Code"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Đồng bộ đa thiết bị (Cloudflare D1)
              </h2>
              <p className="text-xs text-slate-500">
                Không cần đăng ký tài khoản — chỉ dùng mã đồng bộ.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
          <div className="flex items-center justify-between font-semibold">
            <span className="inline-flex items-center gap-1.5">
              {isOnline ? (
                <>
                  <Cloud className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-800">Đang có mạng — tự đồng bộ lên D1</span>
                </>
              ) : (
                <>
                  <CloudOff className="h-4 w-4 text-amber-600" />
                  <span className="text-amber-800">Đang ngoại tuyến — lưu tạm vào IndexedDB</span>
                </>
              )}
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500">
            Dữ liệu hiện có: {stats.lessonsCompleted} bài học • {stats.srsCardsCount} thẻ SRS •{' '}
            {stats.progressionsCount} vòng hợp âm.
          </div>
        </div>

        {displayedError && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {displayedError}
          </div>
        )}

        {syncMeta.syncCode ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                Mã đồng bộ của bạn
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-teal-950">
                {syncMeta.syncCode}
              </div>
              <div className="mt-1 text-[11px] text-teal-800">
                Lần đồng bộ gần nhất: {formatSyncTime(syncMeta.lastSyncedAt)}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-teal-800 shadow-xs border border-teal-200 hover:bg-teal-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Đã sao chép mã!' : 'Sao chép mã'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!isOnline || isSyncing}
                onClick={() => void onSyncNow()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
              </button>

              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onUnlink()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Unlink className="h-3.5 w-3.5" />
                Ngắt mã trên máy này
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <button
              type="button"
              disabled={!isOnline || isSyncing}
              onClick={() => void onCreateCode()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Đang tạo mã trên D1...' : 'Tạo mã đồng bộ mới'}
            </button>

            <div className="relative flex items-center py-1">
              <div className="grow border-t border-slate-200" />
              <span className="mx-3 shrink text-[11px] font-semibold uppercase text-slate-400">
                Hoặc đã có mã
              </span>
              <div className="grow border-t border-slate-200" />
            </div>

            <form onSubmit={handleSubmitLink} className="space-y-2.5">
              <input
                type="text"
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value.toUpperCase());
                  setLocalError(null);
                }}
                placeholder="Nhập mã đồng bộ (VD: HOP-ABCD-1234)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!isOnline || isSyncing || !inputCode.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Link2 className="h-4 w-4" />
                Kết nối &amp; Đồng bộ ngay
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
