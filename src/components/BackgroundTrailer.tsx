import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FastForward,
  Pause,
  Play,
  Rewind,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MovieItem } from '../types/movie';
import { toPersianDigits } from '../utils/formatFa';

interface BackgroundTrailerProps {
  movie: MovieItem;
  trailerOnlyMode: boolean;
  dimmedForInfo?: boolean;
  onExitTrailerOnly: () => void;
}

interface SeekRippleState {
  side: 'left' | 'right';
  seconds: number;
  key: number;
}

function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BackgroundTrailer({
  movie,
  trailerOnlyMode,
  dimmedForInfo = false,
  onExitTrailerOnly,
}: BackgroundTrailerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);
  const centerPulseTimerRef = useRef<number | null>(null);

  const [videoFailed, setVideoFailed] = useState(false);
  const [useFallbackVideo, setUseFallbackVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // Trailer-only interactive player state
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const [seekRipple, setSeekRipple] = useState<SeekRippleState | null>(null);
  const [centerPulse, setCenterPulse] = useState<'play' | 'pause' | null>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);

  const activeVideoSrc = useFallbackVideo
    ? '/trailers/cinema_fallback.mp4'
    : movie.trailer_url;

  // Reset state whenever movie changes
  useEffect(() => {
    setVideoFailed(false);
    setUseFallbackVideo(false);
    setVideoReady(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setSoundBlocked(false);
    setSeekRipple(null);
    setCenterPulse(null);
  }, [movie.id]);

  // Schedule auto-hide of controls during active playback
  const bumpControls = useCallback(
    (playingOverride?: boolean) => {
      setControlsVisible(true);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
      const playing = playingOverride ?? isPlaying;
      if (playing && !isScrubbing) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, 2500);
      }
    },
    [isPlaying, isScrubbing]
  );

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
      if (centerPulseTimerRef.current) window.clearTimeout(centerPulseTimerRef.current);
    };
  }, []);

  // Synchronize Trailer-Only Mode entry & exit
  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (trailerOnlyMode) {
      setControlsVisible(true);
      setIsPlaying(true);
      setIsMuted(false);
      setSoundBlocked(false);
      try {
        video.currentTime = 0;
        video.defaultMuted = false;
        video.muted = false;
        video.volume = 1;
        setCurrentTime(0);
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            video.defaultMuted = true;
            video.muted = true;
            setIsMuted(true);
            setSoundBlocked(true);
            video.play().catch(() => {});
          });
        }
      } catch {
        setSoundBlocked(true);
      }
      bumpControls(true);
    } else {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      video.defaultMuted = true;
      video.muted = true;
      setIsMuted(true);
      setSoundBlocked(false);
      setSeekRipple(null);
      setCenterPulse(null);
      setIsScrubbing(false);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }, [trailerOnlyMode, movie.id, useFallbackVideo, videoFailed, bumpControls]);

  // Keep controls visible whenever paused or scrubbing
  useEffect(() => {
    if (!trailerOnlyMode) return;
    if (!isPlaying || isScrubbing) {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      setControlsVisible(true);
    } else {
      bumpControls(true);
    }
  }, [isPlaying, isScrubbing, trailerOnlyMode, bumpControls]);

  // Core video controls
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

      const maxTime = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      const nextTime = Math.max(0, Math.min(maxTime || video.currentTime + delta, video.currentTime + delta));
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

  // YouTube-style keyboard shortcuts strictly while in Trailer-Only Mode
  useEffect(() => {
    if (!trailerOnlyMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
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

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [trailerOnlyMode, seekBySeconds, togglePlayPause, toggleMute]);

  // Interactive timeline scrubbing helpers (LTR physical coordinates)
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
    const ratio = getRatioFromClientX(clientX);
    const target = ratio * duration;
    video.currentTime = target;
    setCurrentTime(target);
  };

  const handleTimelinePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsScrubbing(true);
    seekToClientX(e.clientX);
  };

  const handleTimelinePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const ratio = getRatioFromClientX(e.clientX);
    setHoverPercent(ratio * 100);
    if (duration > 0) {
      setHoverTime(ratio * duration);
    }
    if (isScrubbing) {
      seekToClientX(e.clientX);
    }
  };

  const handleTimelinePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsScrubbing(false);
    bumpControls();
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || isScrubbing) return;
    setCurrentTime(video.currentTime);
    if (video.buffered.length > 0 && video.duration > 0) {
      const bufferedEnd = video.buffered.end(video.buffered.length - 1);
      setBufferedPercent(Math.min(100, (bufferedEnd / video.duration) * 100));
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    if (Number.isFinite(video.duration)) {
      setDuration(video.duration);
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#07090e]"
      onMouseMove={() => {
        if (trailerOnlyMode) bumpControls();
      }}
    >
      {/* Resilient ambient fallback backdrop */}
      <div className="absolute inset-0">
        {movie.poster_url ? (
          <img
            src={movie.poster_url}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`h-full w-full scale-110 object-cover transition-opacity duration-700 ${
              videoReady ? 'opacity-20' : 'opacity-45'
            } blur-2xl`}
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.12),transparent_55%),#07090e]" />
        )}
      </div>

      {/* Full-bleed live looping background video */}
      {!videoFailed && (
        <video
          key={`${movie.id}-${useFallbackVideo ? 'fallback' : 'primary'}`}
          ref={videoRef}
          src={activeVideoSrc}
          autoPlay
          muted={!trailerOnlyMode}
          loop
          playsInline
          preload="auto"
          onLoadedMetadata={handleLoadedMetadata}
          onLoadedData={() => {
            setVideoReady(true);
            if (!trailerOnlyMode && videoRef.current?.paused) {
              videoRef.current.muted = true;
              videoRef.current.play().catch(() => {});
            }
          }}
          onTimeUpdate={handleVideoTimeUpdate}
          onPlay={() => {
            setIsPlaying(true);
            setVideoReady(true);
          }}
          onPause={() => setIsPlaying(false)}
          onCanPlay={() => setVideoReady(true)}
          onError={() => {
            if (!useFallbackVideo) {
              setUseFallbackVideo(true);
              setVideoReady(false);
            } else {
              setVideoFailed(true);
              setVideoReady(false);
            }
          }}
          className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${
            trailerOnlyMode ? 'object-contain bg-black' : 'object-cover object-center'
          } ${videoReady ? 'opacity-100' : 'opacity-0'}`}
        />
      )}

      {/* Scrims: Light edge gradients in default trailer mode; full cinema contrast scrim when info card is expanded */}
      <div
        className={`vision-scrim pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          trailerOnlyMode ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Default full-bleed trailer mode: clean bright center video with subtle top/bottom edge fades */}
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            dimmedForInfo ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-60 sm:h-68 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
        </div>

        {/* Expanded info card mode: rich readable backdrop scrim behind cover, titles & story */}
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            dimmedForInfo ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="hidden landscape:block absolute inset-0 bg-gradient-to-t from-[#07090e]/95 via-[#07090e]/65 to-[#07090e]/40" />
          <div className="hidden landscape:block absolute inset-0 bg-gradient-to-r from-[#07090e]/88 via-[#07090e]/50 to-transparent" />

          <div className="portrait:block landscape:hidden absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/35 to-transparent" />
          <div className="portrait:block landscape:hidden absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#07090e] via-[#07090e]/88 to-transparent" />
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ULTRA-CLEAN YOUTUBE-STYLE TRAILER-ONLY FULLSCREEN PLAYER OVERLAY       */}
      {/* ===================================================================== */}
      {trailerOnlyMode && (
        <div className="absolute inset-0 z-40">
          {/* Physical Left / Center / Right Invisible Interactive Gesture Zones */}
          {!videoFailed && (
            <div dir="ltr" className="absolute inset-0 flex">
              {/* Physical Left 30% Zone: Tap/Click = -5s Rewind */}
              <button
                type="button"
                aria-label="۵ ثانیه به عقب"
                onClick={() => seekBySeconds(-5)}
                className="group relative flex h-full w-[30%] items-center justify-center bg-transparent focus:outline-none cursor-pointer"
              >
                <AnimatePresence>
                  {seekRipple?.side === 'left' && (
                    <motion.div
                      key={seekRipple.key}
                      initial={{ opacity: 0, scale: 0.82 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.08 }}
                      transition={{ duration: 0.22 }}
                      className="pointer-events-none flex flex-col items-center justify-center rounded-full bg-black/55 px-6 py-5 text-white backdrop-blur-md ring-1 ring-white/15"
                    >
                      <Rewind className="h-7 w-7 fill-white text-white" />
                      <span dir="rtl" className="mt-1.5 text-xs font-bold tabular-nums">
                        {toPersianDigits(seekRipple.seconds)} ثانیه عقب
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>

              {/* Physical Center 40% Zone: Tap/Click = Play / Pause */}
              <button
                type="button"
                aria-label={isPlaying ? 'نگه دار' : 'پخش کن'}
                onClick={togglePlayPause}
                className="relative flex h-full w-[40%] items-center justify-center bg-transparent focus:outline-none cursor-pointer"
              >
                <AnimatePresence>
                  {centerPulse && (
                    <motion.div
                      key={centerPulse}
                      initial={{ opacity: 0, scale: 0.78 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.18 }}
                      transition={{ duration: 0.22 }}
                      className="pointer-events-none flex h-16 w-16 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md ring-1 ring-white/20"
                    >
                      {centerPulse === 'play' ? (
                        <Play className="h-7 w-7 fill-white text-white translate-x-0.5" />
                      ) : (
                        <Pause className="h-7 w-7 fill-white text-white" />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>

              {/* Physical Right 30% Zone: Tap/Click = +5s Forward */}
              <button
                type="button"
                aria-label="۵ ثانیه به جلو"
                onClick={() => seekBySeconds(5)}
                className="group relative flex h-full w-[30%] items-center justify-center bg-transparent focus:outline-none cursor-pointer"
              >
                <AnimatePresence>
                  {seekRipple?.side === 'right' && (
                    <motion.div
                      key={seekRipple.key}
                      initial={{ opacity: 0, scale: 0.82 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.08 }}
                      transition={{ duration: 0.22 }}
                      className="pointer-events-none flex flex-col items-center justify-center rounded-full bg-black/55 px-6 py-5 text-white backdrop-blur-md ring-1 ring-white/15"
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

          {/* Minimal Top-Left Close Button (always reachable, subtly dims when HUD auto-hides) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExitTrailerOnly();
            }}
            aria-label="بستن پیش‌نمایش فیلم"
            className={`absolute top-5 left-5 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white hover:text-slate-950 cursor-pointer ${
              controlsVisible ? 'opacity-100' : 'opacity-40 hover:opacity-100'
            }`}
          >
            <X className="h-5 w-5" />
          </button>

          {/* Graceful error state if sample video fails to load */}
          {videoFailed && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/85 px-6 text-center">
              <div className="max-w-md rounded-2xl border border-white/10 bg-[#121622]/95 p-6">
                <p className="text-base font-bold text-white">پیش‌نمایش این فیلم الان پخش نمی‌شه</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  می‌تونی این پیش‌نمایش رو ببندی و بری فیلم بعدی یا مستقیم بریزی رو فلش.
                </p>
              </div>
            </div>
          )}

          {/* Browser autoplay sound unblock pill (only if browser muted initial unmuted play) */}
          {!videoFailed && soundBlocked && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              className="absolute top-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-slate-950 cursor-pointer"
            >
              <VolumeX className="h-4 w-4" />
              <span>صدا رو باز کن</span>
            </button>
          )}

          {/* Ultra-Minimal Floating Bottom Control Bar (Auto-hides cleanly like YouTube) */}
          {!videoFailed && (
            <div
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => {
                if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
                setControlsVisible(true);
              }}
              onMouseLeave={() => bumpControls()}
              className={`absolute inset-x-0 bottom-0 z-50 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-5 pb-5 pt-14 transition-opacity duration-300 sm:px-8 ${
                controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <div className="mx-auto max-w-5xl">
                {/* Interactive LTR Timeline Scrubber */}
                <div
                  ref={timelineRef}
                  dir="ltr"
                  role="slider"
                  aria-label="جلو و عقب بردن فیلم"
                  aria-valuemin={0}
                  aria-valuemax={Math.floor(duration)}
                  aria-valuenow={Math.floor(currentTime)}
                  tabIndex={0}
                  onPointerDown={handleTimelinePointerDown}
                  onPointerMove={handleTimelinePointerMove}
                  onPointerUp={handleTimelinePointerUp}
                  onPointerCancel={handleTimelinePointerUp}
                  onMouseLeave={() => {
                    if (!isScrubbing) setHoverTime(null);
                  }}
                  className="group relative flex h-6 w-full cursor-pointer items-center touch-none"
                >
                  {/* Hover timestamp preview bubble */}
                  {hoverTime !== null && (
                    <div
                      className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-md bg-black/85 px-2 py-0.5 font-mono text-[11px] font-medium text-white ring-1 ring-white/15"
                      style={{ left: `${Math.max(4, Math.min(96, hoverPercent))}%` }}
                    >
                      {formatVideoTime(hoverTime)}
                    </div>
                  )}

                  {/* Track */}
                  <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20 transition-all duration-150 group-hover:h-1.5">
                    {/* Buffered bar */}
                    <div
                      className="absolute inset-y-0 left-0 bg-white/30"
                      style={{ width: `${bufferedPercent}%` }}
                    />
                    {/* Played fill */}
                    <div
                      className="absolute inset-y-0 left-0 bg-white"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  {/* Scrubber Thumb */}
                  <div
                    className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md transition-transform duration-150 ${
                      isScrubbing
                        ? 'scale-115'
                        : 'scale-0 group-hover:scale-100'
                    }`}
                    style={{ left: `${progressPercent}%` }}
                  />
                </div>

                {/* Single Clean Row of Essential Controls */}
                <div dir="ltr" className="mt-1.5 flex items-center justify-between gap-4">
                  {/* Left: Play/Pause, -5s, +5s, Mute, Time */}
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label={isPlaying ? 'نگه دار' : 'پخش کن'}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/12 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5 fill-current" />
                      ) : (
                        <Play className="h-5 w-5 fill-current translate-x-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => seekBySeconds(-5)}
                      aria-label="۵ ثانیه عقب"
                      title="۵ ثانیه عقب"
                      className="relative flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-[18px] w-[18px]" />
                      <span className="pointer-events-none absolute text-[9px] font-bold leading-none mt-0.5">
                        5
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => seekBySeconds(5)}
                      aria-label="۵ ثانیه جلو"
                      title="۵ ثانیه جلو"
                      className="relative flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
                    >
                      <RotateCw className="h-[18px] w-[18px]" />
                      <span className="pointer-events-none absolute text-[9px] font-bold leading-none mt-0.5">
                        5
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'صدا رو باز کن' : 'بی‌صدا کن'}
                      title={isMuted ? 'صدا رو باز کن' : 'بی‌صدا کن'}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
                    >
                      {isMuted ? (
                        <VolumeX className="h-5 w-5 text-white/65" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </button>

                    <span className="ml-1 font-mono text-xs font-medium text-white/85 tabular-nums select-none">
                      {formatVideoTime(currentTime)}
                      <span className="mx-1 text-white/40">/</span>
                      <span className="text-white/60">{formatVideoTime(duration)}</span>
                    </span>
                  </div>

                  {/* Right: Quiet Movie Title */}
                  <div dir="rtl" className="hidden truncate text-xs font-medium text-white/65 sm:block">
                    {movie.title_fa}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
