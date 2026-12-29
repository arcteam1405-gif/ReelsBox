import { ArrowDownToLine, Eye, ThumbsDown } from 'lucide-react';
import type { MovieItem } from '../types/movie';

interface ReelsActionRailProps {
  movie: MovieItem;
  onAddToFlash: (movie: MovieItem) => void;
  onOpenSeenPrompt: () => void;
  onDislikeNext: (movie: MovieItem) => void;
}

/**
 * نوار اکشن عمودی الهام‌گرفته از اینستاگرام ریلز (آیکون‌های شناور بدون باکس + برچسب‌های کم‌کنتراست):
 * ۱) بریز رو فلش
 * ۲) دیدم
 * ۳) نمی‌خوام
 */
export function ReelsActionRail({
  movie,
  onAddToFlash,
  onOpenSeenPrompt,
  onDislikeNext,
}: ReelsActionRailProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 z-30 mx-auto flex max-w-6xl justify-end portrait:bottom-[calc(4.65rem+env(safe-area-inset-bottom))] portrait:px-3 sm:portrait:px-5 landscape:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] landscape:px-4 md:landscape:px-8 [@media(max-height:500px)]:bottom-[calc(3.4rem+env(safe-area-inset-bottom))]">
      <aside
        aria-label="دکمه‌های سریع"
        className="pointer-events-auto flex w-16 sm:w-[4.5rem] flex-col items-center portrait:gap-3.5 sm:portrait:gap-4 landscape:gap-3 md:landscape:gap-4 [@media(max-height:500px)]:gap-2"
      >
        {/* 1. Add to Flash (Clean Floating Instagram-Style Save/Download Icon) */}
        <button
          type="button"
          data-tour="btn-add"
          onClick={() => onAddToFlash(movie)}
          aria-label="بریز رو فلش"
          className="group flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-1 text-white transition-transform duration-150 hover:scale-105 active:scale-75 cursor-pointer"
        >
          <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            <ArrowDownToLine className="h-7 w-7 sm:h-[30px] sm:w-[30px] [@media(max-height:500px)]:h-6 [@media(max-height:500px)]:w-6 stroke-[2.1] text-[#2ee59d] transition-colors group-hover:text-[#5fffbf]" />
          </span>
          <span className="text-[11px] sm:text-xs font-normal leading-tight text-white/75 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
            بریز رو فلش
          </span>
        </button>

        {/* 2. Seen (Floating Instagram-Style Eye Icon) */}
        <button
          type="button"
          data-tour="btn-seen"
          onClick={onOpenSeenPrompt}
          aria-label="اینو دیدم"
          className="group flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-1 text-white transition-transform duration-150 hover:scale-105 active:scale-75 cursor-pointer"
        >
          <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            <Eye className="h-7 w-7 sm:h-[30px] sm:w-[30px] [@media(max-height:500px)]:h-6 [@media(max-height:500px)]:w-6 stroke-[1.9] text-white transition-opacity group-hover:opacity-100" />
          </span>
          <span className="text-[11px] sm:text-xs font-normal leading-tight text-white/65 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
            دیدم
          </span>
        </button>

        {/* 3. Dislike / Next (Floating Instagram-Style ThumbsDown Icon) */}
        <button
          type="button"
          data-tour="btn-next"
          onClick={() => onDislikeNext(movie)}
          aria-label="نمی‌خوام، بعدی"
          className="group flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-1 text-white/85 transition-transform duration-150 hover:scale-105 active:scale-75 cursor-pointer"
        >
          <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            <ThumbsDown className="h-6 w-6 sm:h-[26px] sm:w-[26px] [@media(max-height:500px)]:h-5 [@media(max-height:500px)]:w-5 stroke-[1.85] text-white/85 transition-colors group-hover:text-rose-400" />
          </span>
          <span className="text-[11px] sm:text-xs font-normal leading-tight text-white/55 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
            نمی‌خوام
          </span>
        </button>
      </aside>
    </div>
  );
}
