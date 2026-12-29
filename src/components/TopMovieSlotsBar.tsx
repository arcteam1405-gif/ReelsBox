import { useEffect, useState, type RefObject } from 'react';
import { motion } from 'motion/react';
import { Check, Film, Usb } from 'lucide-react';
import type { QueuedFlashItem } from '../types/movie';
import { toPersianDigits } from '../utils/formatFa';

interface TopMovieSlotsBarProps {
  buttonRef: RefObject<HTMLButtonElement | null>;
  pulseKey: number;
  freeGb: number;
  selectedSizeGb: number;
  queuedItems: QueuedFlashItem[];
  copyingIds: string[];
  isCopying: boolean;
  hasPendingNew: boolean;
  copyPercent: number;
  copyProgressRatio: number;
  onClick: () => void;
  onCopySelected: () => void;
}

export function TopMovieSlotsBar({
  buttonRef,
  pulseKey,
  freeGb,
  selectedSizeGb,
  queuedItems,
  copyingIds,
  isCopying,
  hasPendingNew,
  copyPercent,
  copyProgressRatio,
  onClick,
  onCopySelected,
}: TopMovieSlotsBarProps) {
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    if (pulseKey === 0) return;
    setIsPulsing(true);
    const timer = window.setTimeout(() => setIsPulsing(false), 380);
    return () => window.clearTimeout(timer);
  }, [pulseKey]);

  const safeFreeGb = Math.max(0.5, freeGb);
  const totalSlots = Math.max(1, Math.floor(safeFreeGb / 2.4));

  const filledSlots =
    queuedItems.length === 0
      ? 0
      : Math.min(
          totalSlots,
          Math.max(queuedItems.length, Math.round(selectedSizeGb / 2.4))
        );

  // Split filled slots into already-started/copied vs waiting-to-copy
  const startedItems = queuedItems.filter((item) => copyingIds.includes(item.id));
  const startedSizeGb = startedItems.reduce((sum, item) => sum + item.totalSizeGb, 0);

  let startedSlots = 0;
  if (startedItems.length > 0) {
    if (startedItems.length === queuedItems.length) {
      startedSlots = filledSlots;
    } else {
      startedSlots = Math.min(
        filledSlots,
        Math.max(startedItems.length, Math.round(startedSizeGb / 2.4))
      );
    }
  }

  const pendingSlots = Math.max(0, filledSlots - startedSlots);
  const remainingSlots = Math.max(0, totalSlots - filledSlots);
  const showActiveCopying = isCopying && startedSlots > 0;

  // Compact upright overlapping stack (up to 10 visible cards so it never overflows)
  const visibleStackCount = Math.min(totalSlots, 10);
  const mappedVisibleFilled =
    totalSlots <= 10
      ? filledSlots
      : Math.min(
          visibleStackCount,
          queuedItems.length > 0
            ? Math.max(1, Math.round((filledSlots / totalSlots) * visibleStackCount))
            : 0
        );
  const mappedVisibleStarted =
    totalSlots <= 10
      ? startedSlots
      : Math.min(
          mappedVisibleFilled,
          startedSlots > 0
            ? Math.max(1, Math.round((startedSlots / totalSlots) * visibleStackCount))
            : 0
        );

  const canStartCopyNow = queuedItems.length > 0 && pendingSlots > 0;
  const allAlreadyCopied = queuedItems.length > 0 && pendingSlots === 0 && !showActiveCopying;

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      {/* Right side (RTL start): Overlapping upright film card stack + remaining count */}
      <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start sm:gap-3.5">
        <motion.button
          ref={buttonRef}
          type="button"
          data-tour="top-slots"
          onClick={onClick}
          aria-label={`ظرفیت فلش: ${toPersianDigits(remainingSlots)} تا فیلم دیگه تو فلشت جا میشه. برای دیدن لیست فیلم‌ها بزنید`}
          animate={isPulsing ? { scale: [1, 1.04, 0.98, 1] } : { scale: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="group relative flex min-h-[44px] shrink-0 items-center rounded-xl px-1 py-0.5 transition-opacity hover:opacity-95 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10e88a]"
        >
          <div className="flex items-center">
            {Array.from({ length: visibleStackCount }).map((_, index) => {
              const isStartedOrCopied = index < mappedVisibleStarted;
              const isPending =
                index >= mappedVisibleStarted && index < mappedVisibleFilled;
              const queuedMatch = queuedItems[index];

              let boxCopyRatio = 0;
              if (showActiveCopying && isStartedOrCopied && mappedVisibleStarted > 0) {
                const perSlot = 1 / mappedVisibleStarted;
                const slotStart = index * perSlot;
                boxCopyRatio = Math.max(
                  0,
                  Math.min(1, (copyProgressRatio - slotStart) / perSlot)
                );
              }

              return (
                <span
                  key={index}
                  style={{ zIndex: index + 1 }}
                  className={`relative -ms-3 first:ms-0 flex h-9 w-[26px] sm:h-10 sm:w-7 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border transition-all duration-200 shadow-[-2px_2px_8px_rgba(0,0,0,0.75)] ${
                    isStartedOrCopied
                      ? showActiveCopying
                        ? 'border-emerald-400/70 bg-emerald-950'
                        : 'border-emerald-300 bg-[#10e88a] text-slate-950'
                      : isPending
                        ? 'border-amber-300/90 bg-[#1d2230] text-amber-200'
                        : 'border-white/22 bg-[#141925]/95 text-white/30'
                  }`}
                >
                  {/* Subtle miniature poster thumbnail when queued */}
                  {(isPending || isStartedOrCopied) && queuedMatch?.movie.poster_url && (
                    <img
                      src={queuedMatch.movie.poster_url}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className={`absolute inset-0 h-full w-full object-cover ${
                        isStartedOrCopied ? 'opacity-35' : 'opacity-80'
                      }`}
                    />
                  )}

                  {/* Active copy fill overlay */}
                  {showActiveCopying && isStartedOrCopied && (
                    <span
                      aria-hidden="true"
                      style={{
                        transform: `scaleY(${boxCopyRatio})`,
                        transformOrigin: 'bottom center',
                      }}
                      className="absolute inset-0 bg-[#10e88a]/85 transition-transform duration-150 ease-linear"
                    />
                  )}

                  <span className="relative z-10 flex items-center justify-center">
                    {isStartedOrCopied ? (
                      <Check
                        className={`h-3.5 w-3.5 stroke-[3] ${
                          showActiveCopying && boxCopyRatio < 0.5
                            ? 'text-emerald-200'
                            : 'text-slate-950'
                        }`}
                      />
                    ) : isPending ? (
                      <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]" />
                    ) : index === visibleStackCount - 1 ? (
                      <Film className="h-3 w-3 text-white/35" />
                    ) : null}
                  </span>
                </span>
              );
            })}
          </div>
        </motion.button>

        {/* Remaining capacity text directly in front of the card stack */}
        <button
          type="button"
          onClick={onClick}
          className="min-w-0 text-right text-xs sm:text-sm leading-snug text-white/70 hover:text-white transition-colors cursor-pointer"
        >
          {showActiveCopying && !hasPendingNew ? (
            <span className="font-medium text-[#10e88a] tabular-nums">
              داره می‌ریزه روی فلش... {toPersianDigits(copyPercent)}٪
            </span>
          ) : remainingSlots > 0 ? (
            <span className="font-normal">
              <strong className="font-semibold text-white tabular-nums">
                {toPersianDigits(remainingSlots)}
              </strong>{' '}
              تا فیلم دیگه تو فلشت جا می‌شه
            </span>
          ) : (
            <span className="font-medium text-amber-300">
              جای فلشت پر شد!
            </span>
          )}
        </button>
      </div>

      {/* Left side (RTL end): High-contrast button to copy selected films onto the flash */}
      <button
        type="button"
        onClick={onCopySelected}
        className={`relative inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 overflow-hidden rounded-xl px-4 py-2 text-xs sm:text-sm whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10e88a] ${
          canStartCopyNow
            ? 'bg-[#10e88a] font-bold text-slate-950 shadow-[0_6px_22px_rgba(16,232,138,0.38)] hover:bg-[#34f59e]'
            : showActiveCopying && !hasPendingNew
              ? 'border border-emerald-400/50 bg-emerald-950/90 font-semibold text-emerald-100'
              : allAlreadyCopied
                ? 'border border-emerald-400/45 bg-emerald-500/20 font-semibold text-emerald-200 hover:bg-emerald-500/30'
                : 'border border-white/25 bg-[#161b28]/90 font-medium text-white/90 hover:border-white/40 hover:bg-[#1e2436]'
        }`}
      >
        {showActiveCopying && !hasPendingNew && (
          <span
            aria-hidden="true"
            style={{
              transform: `scaleX(${copyProgressRatio})`,
              transformOrigin: 'right center',
            }}
            className="absolute inset-0 bg-[#10e88a]/25 transition-transform duration-150 ease-linear"
          />
        )}
        <Usb className="relative z-10 h-4 w-4 shrink-0 stroke-[2.2]" />
        <span className="relative z-10">
          {showActiveCopying && !hasPendingNew
            ? `در حال ریختن روی فلش (${toPersianDigits(copyPercent)}٪)`
            : allAlreadyCopied
              ? 'همه فیلم‌ها ریخته شد ✓'
              : 'فیلم‌های انتخاب‌شده رو بریز روی فلش'}
        </span>
      </button>
    </div>
  );
}
