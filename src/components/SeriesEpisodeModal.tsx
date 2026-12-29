import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  Eye,
  FastForward,
  Pause,
  Play,
  Rewind,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MovieItem, SeriesEpisode } from '../types/movie';
import { formatGb, formatGigFa, toPersianDigits } from '../utils/formatFa';
import { MoviePoster } from './MoviePoster';

interface SeriesEpisodeModalProps {
  series: MovieItem | null;
  remainingGb: number;
  copiedEpisodeIds?: string[];
  onClose: () => void;
  onConfirmEpisodes: (series: MovieItem, episodes: SeriesEpisode[]) => void;
}

function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * پخش‌کننده تمام‌صفحه پیش‌نمایش قسمت (هنگام نگه داشتن دست روی کارت قسمت)
 */
function EpisodeFullscreenPreview({
  seriesTitle,
  episode,
  fallbackUrl,
  onClose,
}: {
  seriesTitle: string;
  episode: SeriesEpisode;
  fallbackUrl: string;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);
  const centerPulseTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [useFallbackVideo, setUseFallbackVideo] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [seekRipple, setSeekRipple] = useState<{
    side: 'left' | 'right';
    seconds: number;
    key: number;
  } | null>(null);
  const [centerPulse, setCenterPulse] = useState<'play' | 'pause' | null>(null);

  const srcUrl = useFallbackVideo
    ? '/trailers/cinema_fallback.mp4'
    : episode.previewUrl || fallbackUrl;

  const bumpControls = useCallback(
    (playingOverride?: boolean) => {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      const playing = playingOverride ?? isPlaying;
      if (playing && !isScrubbing) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, 2400);
      }
    },
    [isPlaying, isScrubbing]
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = 1;
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        video.muted = true;
        setIsMuted(true);
        setSoundBlocked(true);
        video.play().catch(() => {});
      });
    }
    bumpControls(true);

    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
      if (centerPulseTimerRef.current) window.clearTimeout(centerPulseTimerRef.current);
    };
  }, [bumpControls]);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
      setCenterPulse('play');
      bumpControls(true);
    } else {
      video.pause();
      setIsPlaying(false);
      setCenterPulse('pause');
      setControlsVisible(true);
    }
    if (centerPulseTimerRef.current) window.clearTimeout(centerPulseTimerRef.current);
    centerPulseTimerRef.current = window.setTimeout(() => setCenterPulse(null), 500);
  }, [videoFailed, bumpControls]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    if (!nextMuted) {
      video.volume = 1;
      setSoundBlocked(false);
    }
    setIsMuted(nextMuted);
    bumpControls();
  }, [videoFailed, bumpControls]);

  const seekBySeconds = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video || videoFailed) return;
      const maxTime =
        Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      const nextTime = Math.max(
        0,
        Math.min(maxTime || video.currentTime + delta, video.currentTime + delta)
      );
      video.currentTime = nextTime;
      setCurrentTime(nextTime);

      const side: 'left' | 'right' = delta > 0 ? 'right' : 'left';
      setSeekRipple((prev) => {
        const accumulated =
          prev && prev.side === side ? prev.seconds + Math.abs(delta) : Math.abs(delta);
        return { side, seconds: accumulated, key: Date.now() };
      });
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
      rippleTimerRef.current = window.setTimeout(() => setSeekRipple(null), 650);
      bumpControls();
    },
    [duration, videoFailed, bumpControls]
  );

  // Escape & playback shortcuts while episode preview is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBySeconds(5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBySeconds(-5);
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, seekBySeconds, togglePlayPause, toggleMute]);

  const getRatioFromClientX = (clientX: number): number => {
    const el = timelineRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const seekToClientX = (clientX: number) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const target = getRatioFromClientX(clientX) * duration;
    video.currentTime = target;
    setCurrentTime(target);
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <motion.div
      key={`episode-preview-${episode.id}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={() => bumpControls()}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black select-none"
    >
      {!videoFailed ? (
        <video
          ref={videoRef}
          src={srcUrl}
          autoPlay
          loop
          playsInline
          preload="auto"
          onLoadedMetadata={() => {
            if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
              setDuration(videoRef.current.duration);
            }
          }}
          onTimeUpdate={() => {
            if (videoRef.current && !isScrubbing) {
              setCurrentTime(videoRef.current.currentTime);
            }
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => {
            if (!useFallbackVideo) {
              setUseFallbackVideo(true);
            } else {
              setVideoFailed(true);
            }
          }}
          className="h-full w-full bg-black object-contain"
        />
      ) : (
        <div className="px-6 text-center">
          <p className="text-base font-bold text-white">پیش‌نمایش این قسمت الان پخش نمی‌شه</p>
        </div>
      )}

      {/* Physical Left / Center / Right Gesture Zones (-5s / Play-Pause / +5s) */}
      {!videoFailed && (
        <div dir="ltr" className="absolute inset-0 flex">
          <button
            type="button"
            aria-label="۵ ثانیه به عقب"
            onClick={() => seekBySeconds(-5)}
            className="flex h-full w-[30%] items-center justify-center bg-transparent focus:outline-none cursor-pointer"
          >
            <AnimatePresence>
              {seekRipple?.side === 'left' && (
                <motion.div
                  key={seekRipple.key}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.08 }}
                  className="pointer-events-none flex flex-col items-center rounded-full bg-black/60 px-6 py-5 text-white backdrop-blur-md ring-1 ring-white/15"
                >
                  <Rewind className="h-7 w-7 fill-white text-white" />
                  <span dir="rtl" className="mt-1.5 text-xs font-bold tabular-nums">
                    {toPersianDigits(seekRipple.seconds)} ثانیه عقب
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </button>

          <button
            type="button"
            aria-label={isPlaying ? 'نگه دار' : 'پخش کن'}
            onClick={togglePlayPause}
            className="flex h-full w-[40%] items-center justify-center bg-transparent focus:outline-none cursor-pointer"
          >
            <AnimatePresence>
              {centerPulse && (
                <motion.div
                  key={centerPulse}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.15 }}
                  className="pointer-events-none flex h-16 w-16 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md ring-1 ring-white/20"
                >
                  {centerPulse === 'play' ? (
                    <Play className="h-7 w-7 fill-white translate-x-0.5" />
                  ) : (
                    <Pause className="h-7 w-7 fill-white" />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </button>

          <button
            type="button"
            aria-label="۵ ثانیه به جلو"
            onClick={() => seekBySeconds(5)}
            className="flex h-full w-[30%] items-center justify-center bg-transparent focus:outline-none cursor-pointer"
          >
            <AnimatePresence>
              {seekRipple?.side === 'right' && (
                <motion.div
                  key={seekRipple.key}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.08 }}
                  className="pointer-events-none flex flex-col items-center rounded-full bg-black/60 px-6 py-5 text-white backdrop-blur-md ring-1 ring-white/15"
                >
                  <FastForward className="h-7 w-7 fill-white text-white" />
                  <span dir="rtl" className="mt-1.5 text-xs font-bold tabular-nums">
                    {toPersianDigits(seekRipple.seconds)} ثانیه جلو
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>
      )}

      {/* Top Bar: Episode Info + High-Contrast Close Button */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 bg-gradient-to-b from-black/80 via-black/35 to-transparent px-5 pb-10 pt-5 transition-opacity duration-300 sm:px-8 ${
          controlsVisible ? 'opacity-100' : 'opacity-45'
        }`}
      >
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-300">
            پیش‌نمایش · {seriesTitle}
          </p>
          <p className="mt-0.5 truncate text-base sm:text-lg font-bold text-white tabular-nums">
            فصل {toPersianDigits(episode.seasonNumber)} · قسمت {toPersianDigits(episode.episodeNumber)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="بستن پیش‌نمایش"
          className="pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_8px_24px_rgba(255,255,255,0.22)] transition-all hover:bg-slate-200 active:scale-95 cursor-pointer"
        >
          <X className="h-4 w-4 stroke-[2.75]" />
          <span>بستن</span>
        </button>
      </div>

      {/* Unmute Prompt if browser blocked unmuted autoplay */}
      {!videoFailed && soundBlocked && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute top-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/25 bg-black/80 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white hover:text-slate-950 cursor-pointer"
        >
          <VolumeX className="h-4 w-4" />
          <span>صدا رو باز کن</span>
        </button>
      )}

      {/* Minimal Bottom Timeline & Controls */}
      {!videoFailed && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-5 pb-5 pt-14 transition-opacity duration-300 sm:px-8 ${
            controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div className="mx-auto max-w-5xl">
            <div
              ref={timelineRef}
              dir="ltr"
              role="slider"
              aria-label="نوار زمان پیش‌نمایش قسمت"
              aria-valuemin={0}
              aria-valuemax={Math.floor(duration)}
              aria-valuenow={Math.floor(currentTime)}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                setIsScrubbing(true);
                seekToClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (isScrubbing) seekToClientX(e.clientX);
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                setIsScrubbing(false);
                bumpControls();
              }}
              className="group relative flex h-6 w-full cursor-pointer items-center touch-none"
            >
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/25 group-hover:h-1.5 transition-all">
                <div
                  className="absolute inset-y-0 left-0 bg-white"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div
                className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md"
                style={{ left: `${progressPercent}%` }}
              />
            </div>

            <div dir="ltr" className="mt-1.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'نگه دار' : 'پخش کن'}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/12 cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current translate-x-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'صدا رو باز کن' : 'بی‌صدا کن'}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:bg-white/12 cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="h-5 w-5 text-white/65" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </button>
                <span className="ml-1 font-mono text-xs font-medium text-white/85 tabular-nums">
                  {formatVideoTime(currentTime)}
                  <span className="mx-1 text-white/40">/</span>
                  <span className="text-white/60">{formatVideoTime(duration)}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function SeriesEpisodeModal({
  series,
  remainingGb,
  copiedEpisodeIds = [],
  onClose,
  onConfirmEpisodes,
}: SeriesEpisodeModalProps) {
  const [seasonFilter, setSeasonFilter] = useState<'all' | number>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pressingId, setPressingId] = useState<string | null>(null);
  const [previewEpisode, setPreviewEpisode] = useState<SeriesEpisode | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);

  const seasons = useMemo(() => series?.seasons ?? [], [series]);
  const allEpisodes = useMemo(
    () => seasons.flatMap((s) => s.episodes),
    [seasons]
  );

  // Keep episodes unselected by default whenever a series modal opens
  useEffect(() => {
    setSelectedIds([]);
    setPreviewEpisode(null);
    setSeasonFilter('all');
  }, [series?.id]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setPressingId(null);
    pressOriginRef.current = null;
  }, []);

  useEffect(() => {
    return () => clearHoldTimer();
  }, [clearHoldTimer]);

  const visibleSeasons = useMemo(() => {
    if (seasonFilter === 'all') return seasons;
    return seasons.filter((s) => s.seasonNumber === seasonFilter);
  }, [seasons, seasonFilter]);

  const selectedEpisodes = useMemo(
    () => allEpisodes.filter((ep) => selectedIds.includes(ep.id)),
    [allEpisodes, selectedIds]
  );

  const selectedSizeGb = useMemo(
    () =>
      Number(selectedEpisodes.reduce((sum, ep) => sum + ep.fileSizeGb, 0).toFixed(2)),
    [selectedEpisodes]
  );

  const exceedsSpace = selectedSizeGb > remainingGb + 0.001;

  const toggleEpisode = (episodeId: string) => {
    setSelectedIds((prev) =>
      prev.includes(episodeId)
        ? prev.filter((id) => id !== episodeId)
        : [...prev, episodeId]
    );
  };

  // Press-and-hold handlers on each episode box
  const handleEpisodePointerDown = (
    ep: SeriesEpisode,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    clearHoldTimer();
    longPressTriggeredRef.current = false;
    pressOriginRef.current = { x: e.clientX, y: e.clientY };
    setPressingId(ep.id);

    holdTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setPressingId(null);
      setPreviewEpisode(ep);
    }, 380);
  };

  const handleEpisodePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pressOriginRef.current || !holdTimerRef.current) return;
    const dx = Math.abs(e.clientX - pressOriginRef.current.x);
    const dy = Math.abs(e.clientY - pressOriginRef.current.y);
    if (dx > 10 || dy > 10) {
      clearHoldTimer();
    }
  };

  const handleEpisodeClick = (ep: SeriesEpisode) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    toggleEpisode(ep.id);
  };

  const uncopiedEpisodes = useMemo(
    () => allEpisodes.filter((ep) => !copiedEpisodeIds.includes(ep.id)),
    [allEpisodes, copiedEpisodeIds]
  );

  const copiedInSeriesCount = allEpisodes.length - uncopiedEpisodes.length;

  const handleToggleSeason = (seasonNumber: number) => {
    const targetSeason = seasons.find((s) => s.seasonNumber === seasonNumber);
    if (!targetSeason) return;
    const uncopiedInSeason = targetSeason.episodes
      .filter((ep) => !copiedEpisodeIds.includes(ep.id))
      .map((ep) => ep.id);
    const targetIds =
      uncopiedInSeason.length > 0
        ? uncopiedInSeason
        : targetSeason.episodes.map((ep) => ep.id);

    const allTargetSelected =
      targetIds.length > 0 && targetIds.every((id) => selectedIds.includes(id));

    if (allTargetSelected) {
      setSelectedIds((prev) => prev.filter((id) => !targetIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...targetIds])));
    }
  };

  const targetAllIds = useMemo(
    () =>
      uncopiedEpisodes.length > 0
        ? uncopiedEpisodes.map((ep) => ep.id)
        : allEpisodes.map((ep) => ep.id),
    [uncopiedEpisodes, allEpisodes]
  );

  const allTargetsSelected =
    targetAllIds.length > 0 && targetAllIds.every((id) => selectedIds.includes(id));

  const handleToggleAllSeasons = () => {
    if (allTargetsSelected) {
      setSelectedIds((prev) => prev.filter((id) => !targetAllIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...targetAllIds])));
    }
  };

  return (
    <AnimatePresence>
      {series && (
        <motion.div
          key="series-episode-fullscreen"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-[#07090e]/96 backdrop-blur-2xl"
        >
          {/* Fullscreen Top Header with High-Contrast Exit Button */}
          <header className="shrink-0 border-b border-white/10 bg-[#0b0e16]/80 px-4 py-3 sm:px-8 sm:py-4">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 sm:gap-4">
              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                <div className="w-11 shrink-0 sm:w-14">
                  <MoviePoster movie={series} compact />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-black tracking-tight text-white sm:text-2xl">
                    {series.title_fa}
                  </h2>
                  <p className="mt-0.5 text-xs sm:text-sm font-normal text-white/55">
                    بزن انتخاب شه · نگه دار برای پخش
                  </p>
                  {copiedInSeriesCount > 0 && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-rose-300/45 bg-[#9e1b32] px-3 py-0.5 text-xs font-extrabold text-white tabular-nums">
                      <Eye className="h-3.5 w-3.5 shrink-0" />
                      <span>{toPersianDigits(copiedInSeriesCount)} قسمت دیده‌شده</span>
                    </span>
                  )}
                </div>
              </div>

              {/* High-Contrast Exit Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن و بازگشت"
                className="inline-flex min-h-[44px] sm:min-h-[46px] shrink-0 items-center gap-1.5 sm:gap-2 rounded-full bg-white px-4 py-2 sm:px-5 sm:py-2.5 text-sm sm:text-base font-black text-slate-950 shadow-[0_8px_24px_rgba(255,255,255,0.2)] transition-all hover:bg-slate-200 active:scale-95 cursor-pointer"
              >
                <X className="h-4 w-4 stroke-[2.75]" />
                <span>بستن</span>
              </button>
            </div>
          </header>

          {/* Ultra-Minimal Season Filter Strip + Remaining Flash Space */}
          <div className="shrink-0 border-b border-white/[0.07] bg-white/[0.015] px-4 py-2.5 sm:px-8 sm:py-3">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
              {/* Season Pills (Calm & Minimal) */}
              <div className="flex flex-wrap items-center gap-2">
                {seasons.length > 1 ? (
                  <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/[0.08] bg-black/30 p-1">
                    <button
                      type="button"
                      onClick={() => setSeasonFilter('all')}
                      className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
                        seasonFilter === 'all'
                          ? 'bg-white/20 font-semibold text-white'
                          : 'font-normal text-white/55 hover:text-white'
                      }`}
                    >
                      همه فصل‌ها
                    </button>

                    {seasons.map((season) => {
                      const active = seasonFilter === season.seasonNumber;
                      const selectedInSeason = season.episodes.filter((ep) =>
                        selectedIds.includes(ep.id)
                      ).length;

                      return (
                        <button
                          key={season.seasonNumber}
                          type="button"
                          onClick={() => setSeasonFilter(season.seasonNumber)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-white/20 font-semibold text-white'
                              : 'font-normal text-white/55 hover:text-white'
                          }`}
                        >
                          <span className="tabular-nums">
                            فصل {toPersianDigits(season.seasonNumber)}
                          </span>
                          {selectedInSeason > 0 && (
                            <span className="tabular-nums rounded-full bg-emerald-500/30 px-2 py-0.5 text-xs font-semibold text-emerald-200">
                              {toPersianDigits(selectedInSeason)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs sm:text-sm font-normal text-white/65 tabular-nums">
                    ۱ فصل · {toPersianDigits(allEpisodes.length)} قسمت
                  </span>
                )}

                {seasons.length > 1 && (
                  <button
                    type="button"
                    onClick={handleToggleAllSeasons}
                    className="min-h-[40px] rounded-full border border-white/15 px-4 py-1.5 text-xs sm:text-sm font-normal text-white/75 transition-colors hover:border-white/30 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  >
                    {allTargetsSelected
                      ? 'هیچ‌کدوم'
                      : copiedInSeriesCount > 0
                        ? 'همه جدیدا'
                        : 'انتخاب همه'}
                  </button>
                )}
              </div>

              {/* Minimal Space Counter */}
              <div className="tabular-nums text-sm sm:text-base">
                <span className={`font-bold ${exceedsSpace ? 'text-rose-300' : 'text-white'}`}>
                  {formatGigFa(selectedSizeGb)}
                </span>{' '}
                <span className="font-normal text-white/50">
                  از {formatGigFa(remainingGb)} خالی
                </span>
              </div>
            </div>
          </div>

          {/* Minimal Grouped Season Sections + Clean Numbered Episode Boxes */}
          <div className="cinema-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            <div className="mx-auto max-w-5xl space-y-8">
              {visibleSeasons.map((season) => {
                const seasonEpIds = season.episodes.map((ep) => ep.id);
                const uncopiedInSeasonIds = season.episodes
                  .filter((ep) => !copiedEpisodeIds.includes(ep.id))
                  .map((ep) => ep.id);
                const copiedInSeasonCount =
                  seasonEpIds.length - uncopiedInSeasonIds.length;
                const selectedInSeasonCount = seasonEpIds.filter((id) =>
                  selectedIds.includes(id)
                ).length;

                const toggleTargetIds =
                  uncopiedInSeasonIds.length > 0 ? uncopiedInSeasonIds : seasonEpIds;
                const allTargetSelected =
                  toggleTargetIds.length > 0 &&
                  toggleTargetIds.every((id) => selectedIds.includes(id));

                const seasonTotalGb = Number(
                  season.episodes
                    .reduce((sum, ep) => sum + ep.fileSizeGb, 0)
                    .toFixed(1)
                );

                return (
                  <section key={season.seasonNumber} className="space-y-3.5">
                    {/* Clean, Unmistakable Minimal Season Header */}
                    <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-2.5">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-base sm:text-lg font-bold tracking-tight text-white tabular-nums">
                          فصل {toPersianDigits(season.seasonNumber)}
                        </h3>
                        <span className="text-xs font-normal text-white/45 tabular-nums">
                          {toPersianDigits(season.episodes.length)} قسمت ·{' '}
                          <span dir="ltr">{formatGb(seasonTotalGb)}</span>
                        </span>
                        {copiedInSeasonCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/40 bg-[#9e1b32] px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                            <Eye className="h-3 w-3 shrink-0" />
                            <span>{toPersianDigits(copiedInSeasonCount)} قبلاً دیده شده</span>
                          </span>
                        )}
                        {selectedInSeasonCount > 0 && (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 tabular-nums">
                            {toPersianDigits(selectedInSeasonCount)} تا انتخاب شد
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSeason(season.seasonNumber)}
                        className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          allTargetSelected
                            ? 'border-emerald-400/25 bg-emerald-500/[0.08] text-emerald-200 hover:bg-emerald-500/[0.14]'
                            : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        {allTargetSelected && (
                          <Check className="h-3.5 w-3.5 stroke-[2.75] text-emerald-400" />
                        )}
                        <span className="tabular-nums">
                          {allTargetSelected
                            ? `برداشتن فصل ${toPersianDigits(season.seasonNumber)}`
                            : copiedInSeasonCount > 0 && uncopiedInSeasonIds.length > 0
                              ? `بقیه فصل ${toPersianDigits(season.seasonNumber)} رو بگیر`
                              : `کل فصل ${toPersianDigits(season.seasonNumber)} رو بگیر`}
                        </span>
                      </button>
                    </div>

                    {/* Minimal Number-Only Boxy Episode Grid (Green Active Checkmarks + Flash History) */}
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
                      {season.episodes.map((ep) => {
                        const checked = selectedIds.includes(ep.id);
                        const isCopiedOnFlash = copiedEpisodeIds.includes(ep.id);
                        const isPressing = pressingId === ep.id;

                        return (
                          <button
                            key={ep.id}
                            type="button"
                            onPointerDown={(e) => handleEpisodePointerDown(ep, e)}
                            onPointerMove={handleEpisodePointerMove}
                            onPointerUp={clearHoldTimer}
                            onPointerCancel={clearHoldTimer}
                            onPointerLeave={clearHoldTimer}
                            onContextMenu={(e) => e.preventDefault()}
                            onClick={() => handleEpisodeClick(ep)}
                            aria-label={`قسمت ${toPersianDigits(ep.episodeNumber)}${isCopiedOnFlash ? ' (قبلاً دیده شده)' : ''}`}
                            aria-pressed={checked}
                            className={`group relative flex min-h-[92px] sm:min-h-[100px] flex-col items-center justify-center overflow-hidden rounded-2xl border px-2 transition-all select-none touch-manipulation cursor-pointer ${
                              isPressing
                                ? 'scale-[0.96] border-white/30 bg-white/[0.14]'
                                : checked
                                  ? 'border-emerald-400/35 bg-emerald-400/[0.08] text-white'
                                  : isCopiedOnFlash
                                    ? 'border-[#a81c33]/85 bg-[#3f0c17]/75 text-rose-100/55 hover:border-[#c82340] hover:bg-[#4e101e]/85'
                                    : 'border-white/[0.07] bg-white/[0.025] text-slate-400 hover:border-white/16 hover:bg-white/[0.055] hover:text-slate-200'
                            }`}
                          >
                            {/* Subtle Hold-Progress Indicator Bar at Top while pressing */}
                            {isPressing && (
                              <motion.div
                                aria-hidden="true"
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{ duration: 0.36, ease: 'linear' }}
                                className="absolute inset-x-0 top-0 h-0.5 origin-left bg-white/60"
                              />
                            )}

                            {/* Green Corner Selection Checkmark */}
                            {checked && (
                              <span className="absolute top-2.5 left-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/90 text-slate-950">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </span>
                            )}

                            {/* Large Minimal Episode Number Only */}
                            <span
                              className={`tabular-nums text-3xl sm:text-4xl font-black tracking-tight transition-colors ${
                                checked
                                  ? 'text-white'
                                  : isCopiedOnFlash
                                    ? 'text-rose-100 group-hover:text-white'
                                    : 'text-slate-100 group-hover:text-white'
                              }`}
                            >
                              {toPersianDigits(ep.episodeNumber)}
                            </span>

                            {/* High-Contrast Liver-Red "دیده‌شده" Badge */}
                            {isCopiedOnFlash && (
                              <span className="mt-1.5 inline-flex items-center justify-center rounded-full border border-rose-300/50 bg-[#9e1b32] px-2.5 py-0.5 text-xs font-black leading-none text-white shadow-sm whitespace-nowrap">
                                دیده‌شده
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>

          {/* Fullscreen Sticky Bottom Confirm Bar */}
          <footer className="shrink-0 border-t border-white/[0.08] bg-[#0b0e16]/95 px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-8 sm:py-5">
            <div className="mx-auto max-w-5xl">
              {exceedsSpace && (
                <div
                  role="alert"
                  className="mb-3 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/65 px-4 py-2.5 text-sm sm:text-base font-bold text-rose-100"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
                  <span>
                    جا پر شده! چند قسمت کم کن (خالی: {formatGigFa(remainingGb)})
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={selectedEpisodes.length === 0 || exceedsSpace}
                onClick={() => onConfirmEpisodes(series, selectedEpisodes)}
                className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base sm:text-lg font-black tracking-tight transition-all ${
                  selectedEpisodes.length === 0 || exceedsSpace
                    ? 'cursor-not-allowed bg-white/[0.1] text-slate-300'
                    : 'cursor-pointer bg-[#10e88a] text-slate-950 hover:bg-[#34f59e] active:scale-[0.99]'
                }`}
              >
                {selectedEpisodes.length === 0 ? (
                  <span>روی شماره‌ها بزن</span>
                ) : (
                  <span className="tabular-nums">
                    ریختن {toPersianDigits(selectedEpisodes.length)} قسمت ({formatGigFa(selectedSizeGb)})
                  </span>
                )}
              </button>
            </div>
          </footer>

          {/* Fullscreen Episode Video Preview Overlay */}
          <AnimatePresence>
            {previewEpisode && (
              <EpisodeFullscreenPreview
                seriesTitle={series.title_fa}
                episode={previewEpisode}
                fallbackUrl={series.trailer_url}
                onClose={() => {
                  longPressTriggeredRef.current = false;
                  setPreviewEpisode(null);
                }}
              />
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
