import { useState } from 'react';
import { Film, Star } from 'lucide-react';
import type { CustomPosterTheme, MovieItem } from '../types/movie';
import { isRestrictedRating, toPersianDigits } from '../utils/formatFa';

interface MoviePosterProps {
  movie: MovieItem;
  compact?: boolean;
  className?: string;
}

function CustomCinemaArtwork({
  theme,
  titleEn,
  year,
  compact,
}: {
  theme?: CustomPosterTheme;
  titleEn: string;
  year: number;
  compact?: boolean;
}) {
  switch (theme) {
    case 'wild-robot':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#0b232b] via-[#133b44] to-[#0c1a1e]">
          <svg
            viewBox="0 0 300 450"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="wr-glow" cx="50%" cy="38%" r="48%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.6" />
                <stop offset="55%" stopColor="#10b981" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#091318" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="300" height="450" fill="url(#wr-glow)" />
            <path d="M0 300 Q80 250 165 288 T300 272 L300 450 L0 450 Z" fill="#0d292f" />
            <path d="M0 345 Q110 308 210 338 T300 326 L300 450 L0 450 Z" fill="#091b20" />
            <circle cx="150" cy="182" r="44" fill="#d9e4e2" fillOpacity="0.9" />
            <circle cx="136" cy="178" r="7" fill="#0c1c22" />
            <circle cx="164" cy="178" r="7" fill="#0c1c22" />
            <circle cx="136" cy="178" r="3" fill="#f59e0b" />
            <circle cx="164" cy="178" r="3" fill="#f59e0b" />
            <rect x="122" y="232" width="56" height="82" rx="28" fill="#cbd8d6" fillOpacity="0.86" />
            <circle cx="72" cy="140" r="3" fill="#fcd34d" opacity="0.85" />
            <circle cx="232" cy="156" r="2.5" fill="#fcd34d" opacity="0.75" />
            <circle cx="212" cy="236" r="3.5" fill="#34d399" opacity="0.8" />
          </svg>
          {!compact && (
            <div className="absolute inset-x-3 bottom-5 hidden text-center landscape:block">
              <p className="font-mono text-[9px] tracking-[0.2em] text-amber-200/75 uppercase">
                {year} · ANIMATION
              </p>
              <p className="mt-0.5 text-sm font-bold tracking-tight text-white/95">{titleEn}</p>
            </div>
          )}
        </div>
      );

    case 'lion-skin':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#16141a] via-[#1c1714] to-[#0b0b0f]">
          <svg
            viewBox="0 0 300 450"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ls-light" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d97706" stopOpacity="0.34" />
                <stop offset="60%" stopColor="#1e1b24" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#090b10" stopOpacity="0.92" />
              </linearGradient>
            </defs>
            <rect width="300" height="450" fill="url(#ls-light)" />
            {[60, 95, 130, 165, 200, 235].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="300"
                y2={y - 26}
                stroke="#f59e0b"
                strokeOpacity="0.12"
                strokeWidth="9"
              />
            ))}
            <circle
              cx="150"
              cy="195"
              r="74"
              fill="none"
              stroke="#d97706"
              strokeOpacity="0.48"
              strokeWidth="1.5"
            />
            <path d="M0 320 L300 296 L300 450 L0 450 Z" fill="#090b10" fillOpacity="0.88" />
          </svg>
          {!compact && (
            <div className="absolute inset-x-3 bottom-5 hidden text-center landscape:block">
              <p className="font-mono text-[9px] tracking-[0.2em] text-amber-400/80 uppercase">
                NOIR SERIES · {year}
              </p>
              <p className="mt-0.5 text-sm font-bold tracking-tight text-white/95">{titleEn}</p>
            </div>
          )}
        </div>
      );

    case 'inside-out':
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#171230] via-[#1f163b] to-[#0c1020]">
          <svg
            viewBox="0 0 300 450"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="io-orb1" cx="40%" cy="35%" r="55%">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.2" />
              </radialGradient>
              <radialGradient id="io-orb2" cx="40%" cy="35%" r="55%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.25" />
              </radialGradient>
              <radialGradient id="io-orb3" cx="40%" cy="35%" r="55%">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#c2410c" stopOpacity="0.25" />
              </radialGradient>
            </defs>
            <circle cx="150" cy="175" r="54" fill="url(#io-orb1)" opacity="0.92" />
            <circle cx="96" cy="238" r="34" fill="url(#io-orb2)" opacity="0.88" />
            <circle cx="212" cy="228" r="38" fill="url(#io-orb3)" opacity="0.88" />
          </svg>
          {!compact && (
            <div className="absolute inset-x-3 bottom-5 hidden text-center landscape:block">
              <p className="font-mono text-[9px] tracking-[0.2em] text-sky-200/80 uppercase">
                ANIMATION · {year}
              </p>
              <p className="mt-0.5 text-sm font-bold tracking-tight text-white/95">{titleEn}</p>
            </div>
          )}
        </div>
      );

    case 'berlin-heist':
    default:
      return (
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#250b12] via-[#150c14] to-[#090b10]">
          <svg
            viewBox="0 0 300 450"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="bh-glow" cx="50%" cy="34%" r="52%">
                <stop offset="0%" stopColor="#e11d48" stopOpacity="0.58" />
                <stop offset="65%" stopColor="#881337" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#090b10" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="300" height="450" fill="url(#bh-glow)" />
            <polygon
              points="150,74 172,290 128,290"
              fill="none"
              stroke="#fda4af"
              strokeOpacity="0.4"
              strokeWidth="1.4"
            />
            <circle
              cx="150"
              cy="192"
              r="76"
              fill="none"
              stroke="#f43f5e"
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <line x1="40" y1="290" x2="260" y2="290" stroke="#ffffff" strokeOpacity="0.18" />
          </svg>
          {!compact && (
            <div className="absolute inset-x-3 bottom-5 hidden text-center landscape:block">
              <p className="font-mono text-[9px] tracking-[0.22em] text-rose-300/85 uppercase">
                HEIST · {year}
              </p>
              <p className="mt-0.5 text-base font-bold tracking-[0.12em] text-white/95 uppercase">
                {titleEn}
              </p>
            </div>
          )}
        </div>
      );
  }
}

export function MoviePoster({ movie, compact = false, className = '' }: MoviePosterProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const restricted = isRestrictedRating(movie.age_rating);
  const showImage = Boolean(movie.poster_url) && !imgFailed;

  return (
      <div
        className={`relative aspect-[2/3] w-full overflow-hidden border border-white/15 bg-[#121622] shadow-2xl shadow-black/75 ${
          compact ? 'rounded-lg' : 'rounded-xl landscape:rounded-2xl'
        } ${className}`}
      >
        {showImage ? (
          <img
            src={movie.poster_url}
            alt={`پوستر ${movie.title_fa}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : movie.custom_poster_theme ? (
          <CustomCinemaArtwork
            theme={movie.custom_poster_theme}
            titleEn={movie.title_en}
            year={movie.year}
            compact={compact}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#171d2d] to-[#0c1018] p-3 text-center">
            <Film className={compact ? 'h-5 w-5 text-amber-400/70' : 'h-8 w-8 text-amber-400/70'} />
            {!compact && (
              <p className="mt-2 hidden text-xs font-semibold text-white landscape:block">
                {movie.title_fa}
              </p>
            )}
          </div>
        )}

        {/* Overlay ONLY 2 crisp badges on full landscape poster: Rating + Age Rating */}
        {!compact && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-20 bg-gradient-to-b from-black/80 via-black/35 to-transparent landscape:block" />
            <div className="absolute inset-x-2.5 top-2.5 hidden items-center justify-between gap-1.5 landscape:flex">
              {/* Badge 1: Rating (★ 8.5 IMDb / TMDB) */}
              <div className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/75 px-2 py-1 backdrop-blur-md">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                <span className="tabular-nums text-xs font-bold text-amber-300">
                  {toPersianDigits(movie.rating.toFixed(1))}
                </span>
                <span className="font-mono text-[10px] font-semibold text-slate-200">
                  {movie.rating_source}
                </span>
              </div>

              {/* Badge 2: Age Rating */}
              <div
                dir="ltr"
                className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-bold backdrop-blur-md ${
                  restricted
                    ? 'border-rose-400/45 bg-rose-950/85 text-rose-200'
                    : 'border-white/15 bg-black/75 text-white'
                }`}
              >
                {movie.age_rating}
              </div>
            </div>
          </>
        )}
      </div>
  );
}
