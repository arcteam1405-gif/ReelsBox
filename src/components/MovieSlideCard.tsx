import { ArrowRight, Star } from 'lucide-react';
import type { MovieItem } from '../types/movie';
import { formatGb, isRestrictedRating, toPersianDigits } from '../utils/formatFa';
import { MoviePoster } from './MoviePoster';

interface MovieSlideCardProps {
  movie: MovieItem;
  copiedEpisodeIds?: string[];
  posterRef?: React.RefObject<HTMLDivElement | null>;
  onBackToPreview?: () => void;
}

export function MovieSlideCard({
  movie,
  copiedEpisodeIds = [],
  posterRef,
  onBackToPreview,
}: MovieSlideCardProps) {
  const setPosterElement = (el: HTMLDivElement | null) => {
    if (posterRef) {
      posterRef.current = el;
    }
  };

  const copiedCountForSeries =
    movie.kind === 'series' && movie.seasons
      ? movie.seasons
          .flatMap((s) => s.episodes)
          .filter((ep) => copiedEpisodeIds.includes(ep.id)).length
      : 0;

  const restricted = isRestrictedRating(movie.age_rating);

  return (
    <div
      className="relative mx-auto w-full portrait:grid portrait:grid-cols-[4rem_minmax(0,1fr)] sm:portrait:grid-cols-[6.25rem_minmax(0,1fr)] portrait:items-center portrait:gap-x-3 sm:portrait:gap-x-4 portrait:gap-y-2.5 sm:portrait:gap-y-3 portrait:pl-[6.25rem] sm:portrait:pl-[7.5rem] portrait:pr-4 portrait:pb-1 landscape:flex landscape:max-w-6xl landscape:flex-row landscape:items-center landscape:justify-center landscape:gap-7 md:landscape:gap-11 lg:landscape:gap-14 landscape:pl-[6.75rem] md:landscape:px-28 lg:landscape:px-32"
    >

      {/* Column 1 (Landscape): Viewport-height-safe Poster + High-Contrast Back Button | Portrait: Compact poster next to Title */}
      <div className="portrait:contents landscape:flex landscape:w-[clamp(7.5rem,24dvh,16.5rem)] landscape:shrink-0 landscape:flex-col landscape:items-center">
        <div
          ref={setPosterElement}
          className="portrait:col-start-1 portrait:row-start-1 portrait:w-16 sm:portrait:w-[6.25rem] landscape:w-full"
        >
          <MoviePoster movie={movie} />
        </div>

        {onBackToPreview && (
          <button
            type="button"
            onClick={onBackToPreview}
            className="inline-flex items-center justify-center gap-2 border-2 border-white bg-white font-extrabold text-slate-950 shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-all hover:bg-slate-200 active:scale-[0.98] whitespace-nowrap cursor-pointer portrait:col-span-2 portrait:row-start-3 portrait:mt-0.5 portrait:min-h-[44px] sm:portrait:min-h-[48px] portrait:justify-self-start portrait:rounded-full portrait:px-6 portrait:py-2 portrait:text-xs sm:portrait:text-sm landscape:mt-3 landscape:min-h-[44px] md:landscape:min-h-[48px] landscape:w-full landscape:rounded-xl landscape:px-3.5 landscape:py-2 landscape:text-xs md:landscape:text-sm"
          >
            <ArrowRight className="h-4 w-4 shrink-0 stroke-[2.5]" />
            <span>برگشت</span>
          </button>
        )}
      </div>

      {/* Column 2 (Landscape): Movie Info | Portrait: Title Lockup + Bottom Meta/Synopsis */}
      <div className="portrait:contents landscape:min-w-0 landscape:flex-1 landscape:text-right">
        {/* Title Lockup (Next to compact poster in Portrait; Top of info column in Landscape) */}
        <div className="min-w-0 text-right portrait:col-start-2 portrait:row-start-1">
          {/* Series & Season Tag Above Title */}
          {movie.kind === 'series' && movie.seasons && (
            <div className="mb-1.5 flex flex-wrap items-center gap-2 landscape:mb-2">
              <span className="text-xs sm:text-sm font-normal text-sky-300/80 tabular-nums">
                سریال · {toPersianDigits(movie.seasons.length)} فصل ·{' '}
                {toPersianDigits(
                  movie.seasons.reduce((sum, s) => sum + s.episodes.length, 0)
                )}{' '}
                قسمت
              </span>
              {copiedCountForSeries > 0 && (
                <span className="rounded-full bg-[#9e1b32]/90 px-2.5 py-0.5 text-xs font-medium text-white/95 tabular-nums">
                  {toPersianDigits(copiedCountForSeries)} قسمت دیده‌شده
                </span>
              )}
            </div>
          )}

          {/* Persian Title + Quieter Release Year Beside It */}
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 landscape:gap-x-3.5 landscape:gap-y-1">
            <h1 className="font-extrabold tracking-tight text-white [text-wrap:balance] portrait:text-2xl portrait:leading-[1.2] sm:portrait:text-3xl landscape:text-2xl md:landscape:text-[34px] xl:landscape:text-[40px] landscape:leading-[1.18]">
              {movie.title_fa}
            </h1>
            <span className="tabular-nums font-normal text-white/50 portrait:text-sm sm:portrait:text-base landscape:text-base md:landscape:text-xl">
              {toPersianDigits(movie.year)}
            </span>
          </div>

          {/* English Title Directly Below */}
          <p
            dir="ltr"
            className="mt-0.5 truncate text-right font-sans font-normal tracking-wide text-white/50 portrait:text-xs sm:portrait:text-sm landscape:text-sm md:landscape:text-base"
          >
            {movie.title_en}
          </p>

          {/* Compact Rating + Age Rating in Portrait */}
          <div className="mt-1.5 flex items-center gap-2 text-xs sm:portrait:text-sm font-normal landscape:hidden">
            <span className="inline-flex items-center gap-1 font-medium text-amber-300/85 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-300/85 text-amber-300/85 shrink-0" />
              <span>{toPersianDigits(movie.rating.toFixed(1))}</span>
            </span>
            <span className="text-white/30" aria-hidden="true">
              ·
            </span>
            <span
              dir="ltr"
              className={`font-mono text-xs font-normal ${
                restricted ? 'text-rose-300/85' : 'text-white/60'
              }`}
            >
              {movie.age_rating}
            </span>
          </div>
        </div>

        {/* Quieter Meta Labels + Readable Synopsis */}
        <div className="min-w-0 text-right portrait:col-span-2 portrait:row-start-2">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-normal text-white/60 landscape:mt-2.5 md:landscape:mt-3.5">
            <span dir="ltr" className="tabular-nums text-white/65">
              {formatGb(movie.file_size_gb)}
            </span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span className="text-emerald-300/85">{movie.audio_label}</span>
            {movie.genres.map((genre, index) => (
              <span
                key={genre}
                className={`inline-flex items-center gap-2 ${
                  index >= 2 ? 'portrait:hidden sm:portrait:inline-flex landscape:inline-flex' : ''
                }`}
              >
                <span className="text-white/30" aria-hidden="true">·</span>
                <span>{genre}</span>
              </span>
            ))}
          </div>

          <p className="max-w-2xl font-normal text-white/85 portrait:mt-2 portrait:text-sm portrait:leading-[1.7] portrait:line-clamp-3 sm:portrait:mt-2.5 sm:portrait:text-base sm:portrait:line-clamp-4 landscape:mt-2.5 md:landscape:mt-4 landscape:text-base md:landscape:text-[17px] landscape:leading-[1.8] landscape:line-clamp-3 md:landscape:line-clamp-4">
            {movie.story_fa}
          </p>
        </div>
      </div>
    </div>
  );
}
