import { Search } from 'lucide-react';
import { toPersianDigits } from '../utils/formatFa';

export type BottomMenuTab = 'feed' | 'search' | 'queue';

interface BottomMenuBarProps {
  activeTab: BottomMenuTab;
  queuedCount: number;
  pendingCount: number;
  onSelectFeed: () => void;
  onOpenSearch: () => void;
  onOpenQueue: () => void;
}

function InstagramReelsIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-6 w-6 shrink-0 text-white"
        fill="none"
      >
        <path
          d="M6.2 3h11.6A3.2 3.2 0 0 1 21 6.2v11.6a3.2 3.2 0 0 1-3.2 3.2H6.2A3.2 3.2 0 0 1 3 17.8V6.2A3.2 3.2 0 0 1 6.2 3Z"
          fill="currentColor"
        />
        <path
          d="M3 8.2h18M8.3 3l2.4 5.2M14.3 3l2.4 5.2"
          stroke="#000"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M10.2 11.4a.7.7 0 0 1 1.06-.6l4.1 2.4a.7.7 0 0 1 0 1.2l-4.1 2.4a.7.7 0 0 1-1.06-.6v-4.8Z"
          fill="#000"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-6 w-6 shrink-0"
      fill="none"
    >
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="4"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M3.5 8.5h17M8.5 3.5l2.3 5M14.2 3.5l2.3 5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M10.4 11.7a.55.55 0 0 1 .84-.47l3.7 2.15a.55.55 0 0 1 0 .95l-3.7 2.15a.55.55 0 0 1-.84-.47v-4.31Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InstagramBookmarkQueueIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-6 w-6 shrink-0"
      fill={active ? 'currentColor' : 'none'}
    >
      <path
        d="M6.25 4.25h11.5a1 1 0 0 1 1 1v14.85a.5.5 0 0 1-.83.37L12 15.2l-5.92 5.27a.5.5 0 0 1-.83-.37V5.25a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth={active ? '1.6' : '1.75'}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BottomMenuBar({
  activeTab,
  queuedCount,
  pendingCount,
  onSelectFeed,
  onOpenSearch,
  onOpenQueue,
}: BottomMenuBarProps) {
  return (
    <nav
      aria-label="منوی پایین صفحه"
      className="relative z-30 shrink-0 border-t border-white/[0.1] bg-black/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-3 items-center px-2 sm:px-8">
        {/* 1. Reels / Proposals */}
        <button
          type="button"
          onClick={onSelectFeed}
          aria-current={activeTab === 'feed' ? 'page' : undefined}
          className={`flex min-h-[54px] [@media(max-height:500px)]:min-h-[44px] flex-col items-center justify-center gap-0.5 py-1.5 transition-all active:scale-90 cursor-pointer ${
            activeTab === 'feed'
              ? 'text-white'
              : 'text-white/50 hover:text-white/85'
          }`}
        >
          <InstagramReelsIcon active={activeTab === 'feed'} />
          <span
            className={`text-[11px] leading-tight whitespace-nowrap [@media(max-height:500px)]:hidden ${
              activeTab === 'feed'
                ? 'font-medium text-white/90'
                : 'font-normal text-white/45'
            }`}
          >
            پیشنهادها
          </span>
        </button>

        {/* 2. Search */}
        <button
          type="button"
          data-tour="btn-search"
          onClick={onOpenSearch}
          aria-current={activeTab === 'search' ? 'page' : undefined}
          className={`flex min-h-[54px] [@media(max-height:500px)]:min-h-[44px] flex-col items-center justify-center gap-0.5 py-1.5 transition-all active:scale-90 cursor-pointer ${
            activeTab === 'search'
              ? 'text-white'
              : 'text-white/50 hover:text-white/85'
          }`}
        >
          <Search
            className={`h-6 w-6 shrink-0 transition-transform ${
              activeTab === 'search' ? 'stroke-[2.7] scale-105' : 'stroke-[1.75]'
            }`}
          />
          <span
            className={`text-[11px] leading-tight whitespace-nowrap [@media(max-height:500px)]:hidden ${
              activeTab === 'search'
                ? 'font-medium text-white/90'
                : 'font-normal text-white/45'
            }`}
          >
            جستجو
          </span>
        </button>

        {/* 3. Flash List / Queue */}
        <button
          type="button"
          data-tour="btn-queue"
          onClick={onOpenQueue}
          aria-current={activeTab === 'queue' ? 'page' : undefined}
          className={`flex min-h-[54px] [@media(max-height:500px)]:min-h-[44px] flex-col items-center justify-center gap-0.5 py-1.5 transition-all active:scale-90 cursor-pointer ${
            activeTab === 'queue'
              ? 'text-white'
              : 'text-white/50 hover:text-white/85'
          }`}
        >
          <span className="relative inline-flex items-center justify-center">
            <InstagramBookmarkQueueIcon active={activeTab === 'queue'} />
            {queuedCount > 0 && (
              <span
                className={`absolute -top-1.5 -left-2.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums ring-2 ring-black ${
                  pendingCount > 0
                    ? 'bg-[#ff3040] text-white'
                    : 'bg-[#10e88a] text-slate-950'
                }`}
              >
                {toPersianDigits(queuedCount)}
              </span>
            )}
          </span>
          <span
            className={`text-[11px] leading-tight whitespace-nowrap [@media(max-height:500px)]:hidden ${
              activeTab === 'queue'
                ? 'font-medium text-white/90'
                : 'font-normal text-white/45'
            }`}
          >
            لیست فلش
          </span>
        </button>
      </div>
    </nav>
  );
}
