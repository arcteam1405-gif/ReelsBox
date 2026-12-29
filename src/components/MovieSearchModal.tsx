import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownToLine,
  Check,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { MovieItem, QueuedFlashItem } from '../types/movie';
import { formatGb, toPersianDigits } from '../utils/formatFa';
import { MoviePoster } from './MoviePoster';

interface MovieSearchModalProps {
  isOpen: boolean;
  movies: MovieItem[];
  queuedItems: QueuedFlashItem[];
  remainingGb: number;
  onClose: () => void;
  onAddMovie: (movie: MovieItem, originRect?: DOMRect) => void;
}

type SearchFilterKey = 'all' | 'movie' | 'series' | 'dubbed' | 'iran' | 'animation';

const FILTER_OPTIONS: { key: SearchFilterKey; label: string }[] = [
  { key: 'all', label: 'همه' },
  { key: 'movie', label: 'سینمایی' },
  { key: 'series', label: 'سریال' },
  { key: 'dubbed', label: 'دوبله فارسی' },
  { key: 'iran', label: 'ایرانی' },
  { key: 'animation', label: 'انیمیشن' },
];

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .trim();
}

export function MovieSearchModal({
  isOpen,
  movies,
  queuedItems,
  remainingGb,
  onClose,
  onAddMovie,
}: MovieSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SearchFilterKey>('all');
  const posterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const normalizedQuery = normalizeSearchText(query);

  const filteredMovies = useMemo(() => {
    return movies.filter((movie) => {
      if (activeFilter === 'movie' && movie.kind !== 'movie') return false;
      if (activeFilter === 'series' && movie.kind !== 'series') return false;
      if (activeFilter === 'dubbed' && movie.audio_label !== 'دوبله فارسی') return false;
      if (activeFilter === 'iran' && movie.country !== 'ایران') return false;
      if (
        activeFilter === 'animation' &&
        !movie.genres.some((g) => g.includes('انیمیشن'))
      ) {
        return false;
      }

      if (!normalizedQuery) return true;

      const haystack = normalizeSearchText(
        [
          movie.title_fa,
          movie.title_en,
          String(movie.year),
          movie.country,
          movie.audio_label,
          movie.director,
          movie.genres.join(' '),
          movie.cast.map((c) => c.name_fa).join(' '),
        ].join(' ')
      );

      return haystack.includes(normalizedQuery);
    });
  }, [movies, activeFilter, normalizedQuery]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          key="movie-search-overlay"
          aria-label="جستجوی سینمایی و سریال"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 z-30 flex flex-col bg-[#07090e]/96 backdrop-blur-2xl"
        >
          {/* Sticky Search Input + Quick Filters */}
          <div className="shrink-0 border-b border-white/[0.08] bg-[#0b0f18]/85 px-3 py-3 sm:px-8 sm:py-4">
            <div className="mx-auto max-w-6xl space-y-2.5 sm:space-y-3">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="اسم فیلم یا بازیگر..."
                    className="min-h-[50px] sm:min-h-[54px] w-full rounded-2xl border border-white/20 bg-[#121723] pr-11 sm:pr-12 pl-11 text-base sm:text-lg font-bold text-white placeholder:text-sm sm:placeholder:text-base placeholder:font-medium placeholder:text-slate-300 focus:border-[#10e88a] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="پاک کردن جستجو"
                      className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="برگشت به پیشنهادها"
                  className="inline-flex min-h-[50px] sm:min-h-[54px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] px-4 sm:px-5 text-sm sm:text-base font-normal text-white/75 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4 shrink-0" />
                  <span>بستن</span>
                </button>
              </div>

              {/* Quick Filter Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 cinema-scroll">
                {FILTER_OPTIONS.map((opt) => {
                  const selected = activeFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setActiveFilter(opt.key)}
                      className={`min-h-[42px] shrink-0 rounded-xl border px-4 py-1.5 text-xs sm:text-sm transition-all active:scale-95 cursor-pointer ${
                        selected
                          ? 'border-[#10e88a]/60 bg-[#10e88a]/15 font-semibold text-[#10e88a]'
                          : 'border-white/10 bg-white/[0.03] font-normal text-white/55 hover:bg-white/[0.08] hover:text-white/90'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Scrollable Results List */}
          <div className="min-h-0 flex-1 overflow-y-auto cinema-scroll px-3 py-3 sm:px-8 sm:py-5">
            <div className="mx-auto max-w-6xl">
              {filteredMovies.length === 0 ? (
                <div className="mx-auto my-8 max-w-md rounded-3xl border border-white/12 bg-white/[0.04] p-7 text-center">
                  <Sparkles className="mx-auto h-8 w-8 text-white/55" />
                  <p className="mt-3 text-lg sm:text-xl font-bold text-white">
                    پیدا نشد!
                  </p>
                  <p className="mt-1.5 text-sm font-normal text-white/55">
                    اسم دیگه‌ای بنویس یا همه فیلم‌ها رو ببین.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveFilter('all');
                    }}
                    className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-white px-6 py-2.5 text-sm sm:text-base font-bold text-slate-950 hover:bg-slate-200 cursor-pointer"
                  >
                    همه فیلم‌ها
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredMovies.map((movie) => {
                    const queuedMatch = queuedItems.find(
                      (item) => item.movie.id === movie.id
                    );
                    const isQueued = Boolean(queuedMatch);

                    const minRequiredGb =
                      movie.kind === 'series' && movie.seasons?.length
                        ? Math.min(
                            ...movie.seasons
                              .flatMap((s) => s.episodes)
                              .map((ep) => ep.fileSizeGb)
                          )
                        : movie.file_size_gb;

                    const noSpace = !isQueued && minRequiredGb > remainingGb;

                    return (
                      <div
                        key={movie.id}
                        className="flex items-start gap-3 sm:gap-4 rounded-2xl border border-white/10 bg-[#111622]/90 p-3.5 sm:p-4 transition-colors hover:border-white/25"
                      >
                        <div
                          ref={(el) => {
                            posterRefs.current[movie.id] = el;
                          }}
                          className="w-16 sm:w-20 shrink-0"
                        >
                          <MoviePoster movie={movie} compact />
                        </div>

                        <div className="min-w-0 flex-1 text-right">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="truncate text-base sm:text-lg font-bold text-white">
                              {movie.title_fa}
                            </h3>
                            <span className="text-xs sm:text-sm font-normal text-white/45 tabular-nums">
                              {toPersianDigits(movie.year)}
                            </span>
                          </div>

                          <p className="mt-1 line-clamp-2 text-xs sm:text-sm font-normal leading-relaxed text-white/55">
                            {movie.story_fa}
                          </p>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-normal text-white/60">
                            <span className="inline-flex items-center gap-1 text-amber-300/80 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-amber-300/80 text-amber-300/80" />
                              {toPersianDigits(movie.rating.toFixed(1))}
                            </span>
                            <span className="text-white/25">·</span>
                            <span className="text-emerald-300/80">{movie.audio_label}</span>
                            <span className="text-white/25">·</span>
                            <span dir="ltr" className="text-white/65 tabular-nums">
                              {movie.kind === 'series'
                                ? `${toPersianDigits(movie.seasons?.length ?? 1)} فصل`
                                : formatGb(movie.file_size_gb)}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-normal text-white/45">
                              {movie.genres.slice(0, 2).join('، ')}
                            </span>

                            {isQueued && movie.kind === 'movie' ? (
                              <span className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/18 px-3.5 py-1.5 text-xs sm:text-sm font-black text-emerald-200">
                                <Check className="h-4 w-4 stroke-[2.8]" />
                                <span>تو لیستته</span>
                              </span>
                            ) : noSpace ? (
                              <span className="inline-flex min-h-[42px] shrink-0 items-center rounded-xl border border-rose-400/45 bg-rose-500/18 px-3.5 py-1.5 text-xs sm:text-sm font-black text-rose-100">
                                جا نداره
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onAddMovie(
                                    movie,
                                    posterRefs.current[movie.id]?.getBoundingClientRect()
                                  )
                                }
                                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#10e88a] px-4 py-2 text-xs sm:text-sm font-black text-slate-950 shadow-[0_6px_18px_rgba(16,232,138,0.28)] transition-all hover:bg-[#34f59e] active:scale-95 cursor-pointer"
                              >
                                <ArrowDownToLine className="h-4 w-4 stroke-[2.5]" />
                                <span>
                                  {isQueued && movie.kind === 'series'
                                    ? 'تغییر قسمت‌ها'
                                    : 'بریز رو فلش'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
