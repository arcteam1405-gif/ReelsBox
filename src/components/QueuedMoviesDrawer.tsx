import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Trash2, Usb, X } from 'lucide-react';
import type { QueuedFlashItem } from '../types/movie';
import { formatGigFa, toPersianDigits } from '../utils/formatFa';
import { MoviePoster } from './MoviePoster';

interface QueuedMoviesDrawerProps {
  isOpen: boolean;
  queuedItems: QueuedFlashItem[];
  copyingIds: string[];
  isCopying: boolean;
  onClose: () => void;
  onRemoveItem: (itemId: string) => void;
  onStartCopying: () => void;
}

export function QueuedMoviesDrawer({
  isOpen,
  queuedItems,
  copyingIds,
  isCopying,
  onClose,
  onRemoveItem,
  onStartCopying,
}: QueuedMoviesDrawerProps) {
  const pendingItemsCount = queuedItems.filter(
    (item) => !copyingIds.includes(item.id)
  ).length;
  const allAlreadyCopied = queuedItems.length > 0 && pendingItemsCount === 0 && !isCopying;
  const busyCopyingOnly = queuedItems.length > 0 && pendingItemsCount === 0 && isCopying;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="ios-usb-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-6"
          onClick={onClose}
        >
          <motion.div
            key="ios-usb-modal-sheet"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] border border-white/14 bg-[#161922]/92 shadow-[0_32px_90px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:rounded-[32px]"
          >
            {/* iOS Grabber on Mobile */}
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

            {/* Spacious iOS-style Minimal Header */}
            <div className="flex items-center justify-between px-5 pb-3.5 pt-5 sm:px-7 sm:pb-4 sm:pt-6">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  فیلم‌های توی فلش
                </h2>
                {queuedItems.length > 0 && (
                  <span className="text-sm font-normal text-emerald-300/80 tabular-nums">
                    {formatGigFa(
                      Number(
                        queuedItems
                          .reduce((sum, item) => sum + item.totalSizeGb, 0)
                          .toFixed(2)
                      )
                    )}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="بستن"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/75 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Minimal Spacious Item List (Movies & Series Episodes) */}
            <div className="cinema-scroll flex-1 overflow-y-auto px-5 pb-4 sm:px-7">
              {queuedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 sm:py-14 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/[0.06] text-white/50">
                    <Usb className="h-7 w-7" />
                  </div>
                  <p className="mt-4 text-lg sm:text-xl font-bold text-white">
                    لیستت خالیه
                  </p>
                  <p className="mt-1.5 text-sm font-normal text-white/55">
                    رو هر فیلمی «بریز رو فلش» رو بزن تا بیاد اینجا.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  <AnimatePresence initial={false}>
                    {queuedItems.map((item) => {
                      const isInCopyBatch = copyingIds.includes(item.id);
                      const statusLabel = !isInCopyBatch
                        ? 'آماده (؟)'
                        : isCopying
                          ? 'در حال ریختن...'
                          : 'ریخته شد ✓';

                      return (
                        <motion.li
                          key={item.id}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="flex items-center justify-between gap-3 sm:gap-4 py-3.5 first:pt-1 last:pb-1"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                            <div className="w-14 shrink-0">
                              <MoviePoster movie={item.movie} compact />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-base sm:text-lg font-bold text-white">
                                  {item.movie.title_fa}
                                </p>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                    !isInCopyBatch
                                      ? 'border border-amber-300/35 bg-amber-400/15 text-amber-200/90'
                                      : isCopying
                                        ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200/90'
                                        : 'border border-emerald-400/35 bg-[#10e88a]/15 text-[#10e88a]/90'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-xs sm:text-sm font-normal text-white/50 tabular-nums">
                                {item.subtitleFa} · {formatGigFa(item.totalSizeGb)}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`حذف ${item.movie.title_fa}`}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-100 transition-colors hover:bg-rose-500/25 hover:text-rose-200 active:scale-95 cursor-pointer"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Large Primary CTA at Bottom */}
            <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-7">
              {allAlreadyCopied ? (
                <div className="flex min-h-[56px] sm:min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/18 px-6 py-3.5 text-base sm:text-lg font-black text-emerald-100">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10e88a]" />
                  <span>همه فیلم‌ها ریخت رو فلش</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={queuedItems.length === 0 || busyCopyingOnly}
                  onClick={onStartCopying}
                  className={`flex min-h-[56px] sm:min-h-[60px] w-full items-center justify-center rounded-2xl px-6 py-3.5 sm:py-4 text-base sm:text-lg font-black tracking-tight transition-all ${
                    queuedItems.length === 0 || busyCopyingOnly
                      ? 'cursor-not-allowed bg-white/10 text-slate-300'
                      : 'cursor-pointer bg-[#10e88a] text-slate-950 shadow-[0_12px_32px_rgba(16,232,138,0.35)] hover:bg-[#34f59e] active:scale-[0.985]'
                  }`}
                >
                  {busyCopyingOnly
                    ? 'در حال ریختن...'
                    : queuedItems.length > 0 && pendingItemsCount < queuedItems.length
                      ? `بریز رو فلش (${toPersianDigits(pendingItemsCount)} جدید)`
                      : 'بریز رو فلش'}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
