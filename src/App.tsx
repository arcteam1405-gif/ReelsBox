import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Clapperboard,
  Eye,
  HelpCircle,
  Info,
  ListChecks,
  RotateCcw,
  Search,
  Star,
  ThumbsDown,
  ThumbsUp,
  Usb,
} from 'lucide-react';
import { BackgroundTrailer } from './components/BackgroundTrailer';
import { BottomMenuBar } from './components/BottomMenuBar';
import {
  CustomerIdentifyModal,
  type IdentifiedCustomerResult,
} from './components/CustomerIdentifyModal';
import { FirstTimeSetupModal } from './components/FirstTimeSetupModal';
import { MoviePoster } from './components/MoviePoster';
import { MovieSearchModal } from './components/MovieSearchModal';
import { MovieSlideCard } from './components/MovieSlideCard';
import { QueuedMoviesDrawer } from './components/QueuedMoviesDrawer';
import { ReelsActionRail } from './components/ReelsActionRail';
import { SeriesEpisodeModal } from './components/SeriesEpisodeModal';
import { SessionMediaKindModal } from './components/SessionMediaKindModal';
import {
  SpotlightTourOverlay,
  type TourStepItem,
} from './components/SpotlightTourOverlay';
import { TopMovieSlotsBar } from './components/TopMovieSlotsBar';
import { MOCK_MOVIES } from './data/mockMovies';
import {
  sendFeedback,
  sendPathsToSandBoxForTeraCopy,
  startFlashSession,
} from './services/sandboxBridge';
import type {
  CustomerProfileSettings,
  FlashSessionConfig,
  MediaKindPreference,
  MovieItem,
  QueuedFlashItem,
  SeriesEpisode,
  VisionProfile,
} from './types/movie';
import {
  isRestrictedRating,
  toPersianDigits,
} from './utils/formatFa';

const ONBOARDING_PROFILES_KEY = 'downbox_customer_profiles_v1';

const REELS_TOUR_STEPS: TourStepItem[] = [
  {
    id: 'feed-overview',
    selector: null,
    titleFa: 'پیشنهاد فیلم',
    descriptionFa: 'فیلم‌ها یکی‌یکی پخش می‌شن. بکش بالا تا بعدی بیاد.',
    icon: 'feed',
    accent: 'emerald',
  },
  {
    id: 'top-slots',
    selector: '[data-tour="top-slots"]',
    titleFa: 'جاهای خالی فلش',
    descriptionFa: 'تعداد جای خالی فلشته. روشون بزن تا فیلم‌ها بریزه.',
    icon: 'slots',
    accent: 'amber',
    shape: 'rect',
  },
  {
    id: 'btn-add',
    selector: '[data-tour="btn-add"]',
    titleFa: 'بریز رو فلش',
    descriptionFa: 'خوشت اومد؟ بزن بره تو لیست فلش.',
    icon: 'add',
    accent: 'emerald',
    shape: 'pill',
  },
  {
    id: 'btn-seen',
    selector: '[data-tour="btn-seen"]',
    titleFa: 'دیدم',
    descriptionFa: 'قبلاً دیدی؟ بزن تا پیشنهادای بهتری بیارم.',
    icon: 'seen',
    accent: 'slate',
    shape: 'pill',
  },
  {
    id: 'btn-next',
    selector: '[data-tour="btn-next"]',
    titleFa: 'نمی‌خوام',
    descriptionFa: 'نمی‌خوای؟ بزن بره فیلم بعدی.',
    icon: 'next',
    accent: 'rose',
    shape: 'pill',
  },
  {
    id: 'btn-info',
    selector: '[data-tour="btn-info"]',
    titleFa: 'اطلاعات فیلم',
    descriptionFa: 'داستان و بازیگرا رو اینجا ببین.',
    icon: 'info',
    accent: 'slate',
    shape: 'pill',
  },
  {
    id: 'btn-search',
    selector: '[data-tour="btn-search"]',
    titleFa: 'جستجو',
    descriptionFa: 'اسم فیلمو بنویس و مستقیم بریز رو فلش.',
    icon: 'search',
    accent: 'emerald',
    shape: 'rect',
  },
  {
    id: 'btn-queue',
    selector: '[data-tour="btn-queue"]',
    titleFa: 'لیست فلش',
    descriptionFa: 'فیلم‌های انتخابی اینجاست. از اینجا بریز رو فلش.',
    icon: 'queue',
    accent: 'sky',
    shape: 'rect',
  },
];

function loadSavedProfileForCustomer(
  customerKey: string
): CustomerProfileSettings | null {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_PROFILES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, CustomerProfileSettings>;
    const found = map?.[customerKey];
    if (found && found.completed) return found;
    return null;
  } catch {
    return null;
  }
}

function scoreMovieForCustomer(
  movie: MovieItem,
  profile: CustomerProfileSettings | null
): number {
  if (!profile) return 0;
  let score = 0;

  const audios = profile.audioPreferences?.length
    ? profile.audioPreferences
    : [profile.audioPreference];
  if (!audios.includes('any')) {
    if (audios.includes('dubbed') && movie.audio_label === 'دوبله فارسی') {
      score += 3;
    }
    if (audios.includes('subtitled') && movie.audio_label === 'زیرنویس فارسی') {
      score += 3;
    }
  }

  const kinds = profile.mediaKindPreferences?.length
    ? profile.mediaKindPreferences
    : profile.mediaKindPreference
      ? [profile.mediaKindPreference]
      : [];
  if (kinds.length > 0 && !kinds.includes('both') && kinds.includes(movie.kind)) {
    score += 2;
  }

  const genres = profile.genrePreferences?.length
    ? profile.genrePreferences
    : [profile.genrePreference];
  const g = movie.genres.join(' ');
  if (
    genres.includes('action') &&
    (g.includes('اکشن') || g.includes('هیجان‌انگیز') || g.includes('جنگی'))
  ) {
    score += 3;
  }
  if (genres.includes('crime') && (g.includes('جنایی') || g.includes('معمایی'))) {
    score += 3;
  }
  if (genres.includes('drama') && (g.includes('درام') || g.includes('اجتماعی'))) {
    score += 3;
  }
  if (
    genres.includes('scifi') &&
    (g.includes('علمی‌تخیلی') || g.includes('تاریخی') || g.includes('ماجراجویی'))
  ) {
    score += 3;
  }
  if (genres.includes('comedy') && g.includes('کمدی')) {
    score += 3;
  }
  if (
    genres.includes('family') &&
    (g.includes('انیمیشن') || g.includes('خانوادگی'))
  ) {
    score += 3;
  }
  if (
    genres.includes('action_scifi') &&
    (g.includes('اکشن') || g.includes('علمی‌تخیلی') || g.includes('تاریخی'))
  ) {
    score += 3;
  }

  const countries = profile.countryPreferences?.length
    ? profile.countryPreferences
    : profile.countryPreference
      ? [profile.countryPreference]
      : ['all'];
  if (!countries.includes('all')) {
    const c = movie.country;
    if (countries.includes('iran') && c.includes('ایران')) score += 5;
    if (countries.includes('usa') && c.includes('آمریکا')) score += 5;
    if (countries.includes('turkey') && c.includes('ترکیه')) score += 5;
    if (
      countries.includes('europe') &&
      /(اسپانیا|فرانسه|انگلیس|آلمان|ایتالیا)/.test(c)
    ) {
      score += 5;
    }
    if (countries.includes('asia') && /(ژاپن|کره|چین)/.test(c)) score += 5;
    if (countries.includes('india') && c.includes('هند')) score += 5;
  }

  return score;
}

interface InlineToast {
  id: number;
  tone: 'emerald' | 'rose' | 'neutral';
  message: string;
}

interface FlyingMovieGhost {
  id: string;
  movie: MovieItem;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  targetX: number;
  targetY: number;
}

function createInitialSession(): FlashSessionConfig {
  return startFlashSession({
    customerName: 'آرش',
    customerPhone: '0912-345-6789',
    flashDrive: 'G:',
    totalGb: 32,
    freeGb: 22.8,
    safeMode: false,
    previouslyCopiedEpisodeIds: [
      'dbx-003-S01E01',
      'dbx-003-S01E02',
      'dbx-003-S01E03',
      'dbx-006-S01E01',
      'dbx-006-S01E02',
      'dbx-006-S01E03',
      'dbx-006-S01E04',
      'dbx-006-S02E01',
      'dbx-006-S02E02',
      'dbx-004-S01E01',
      'dbx-004-S01E02',
      'dbx-004-S01E03',
      'dbx-004-S01E04',
    ],
  });
}

export default function App() {
  const [isIdentified, setIsIdentified] = useState(false);
  const [customerKey, setCustomerKey] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] =
    useState<CustomerProfileSettings | null>(null);
  const [sessionMediaKind, setSessionMediaKind] =
    useState<MediaKindPreference | null>(null);
  const [liveVisions, setLiveVisions] = useState<VisionProfile[]>(['normal']);
  const [session, setSession] = useState<FlashSessionConfig>(() =>
    createInitialSession()
  );
  const [queuedItems, setQueuedItems] = useState<QueuedFlashItem[]>([]);
  const [reviewedIds, setReviewedIds] = useState<string[]>([]);
  const [copiedEpisodeIds, setCopiedEpisodeIds] = useState<string[]>(
    () => session.previouslyCopiedEpisodeIds
  );

  // Active series episode picker popup state
  const [seriesPickerTarget, setSeriesPickerTarget] = useState<{
    movie: MovieItem;
    originRect?: DOMRect;
  } | null>(null);

  // Active flash copying simulation state
  const [copyingIds, setCopyingIds] = useState<string[]>([]);
  const [isCopying, setIsCopying] = useState(false);
  const [copyProgressRatio, setCopyProgressRatio] = useState(0);

  const [showMovieInfo, setShowMovieInfo] = useState(false);
  const [trailerDoubleTapBurst, setTrailerDoubleTapBurst] = useState<{
    x: number;
    y: number;
    key: number;
  } | null>(null);
  const trailerLastTapRef = useRef<number>(0);
  const [isSeenPromptOpen, setIsSeenPromptOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [flashCopyAskMovie, setFlashCopyAskMovie] = useState<MovieItem | null>(null);
  const [hasAskedCopyOnce, setHasAskedCopyOnce] = useState(false);
  const [showFlashPointerTip, setShowFlashPointerTip] = useState(false);
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [toast, setToast] = useState<InlineToast | null>(null);
  const [flyingMovies, setFlyingMovies] = useState<FlyingMovieGhost[]>([]);
  const [cartPulseKey, setCartPulseKey] = useState(0);

  const usbCartRef = useRef<HTMLButtonElement | null>(null);
  const activePosterRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pointerTipTimerRef = useRef<number | null>(null);
  const scrollCooldownRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Sync adaptive vision typography & contrast profile(s) on document root
  useEffect(() => {
    document.documentElement.dataset.vision = liveVisions.join(' ');
  }, [liveVisions]);

  const triggerFlashPointerTip = useCallback(() => {
    if (pointerTipTimerRef.current) {
      window.clearTimeout(pointerTipTimerRef.current);
    }
    setShowFlashPointerTip(true);
    pointerTipTimerRef.current = window.setTimeout(() => {
      setShowFlashPointerTip(false);
    }, 6500);
  }, []);

  const handleCustomerIdentified = useCallback(
    (result: IdentifiedCustomerResult) => {
      const nextSession = startFlashSession({
        customerName: result.customerName,
        customerPhone: result.customerPhone,
        flashDrive: result.flashDrive,
        totalGb: result.totalGb,
        freeGb: result.freeGb,
        safeMode: false,
        previouslyCopiedEpisodeIds: result.previouslyCopiedEpisodeIds,
      });

      setSession(nextSession);
      setCopiedEpisodeIds(nextSession.previouslyCopiedEpisodeIds);
      setCustomerKey(result.customerKey);
      setSessionMediaKind(null);

      const saved = loadSavedProfileForCustomer(result.customerKey);
      if (saved) {
        setCustomerProfile(saved);
        setLiveVisions(
          saved.visionProfiles?.length
            ? saved.visionProfiles
            : [saved.visionProfile]
        );
      } else {
        setCustomerProfile(null);
        setLiveVisions(['normal']);
      }
      setIsIdentified(true);
    },
    []
  );

  const handleCompleteOnboarding = useCallback(
    (settings: CustomerProfileSettings) => {
      try {
        const key = customerKey ?? 'default';
        const raw = window.localStorage.getItem(ONBOARDING_PROFILES_KEY);
        const existing = raw
          ? (JSON.parse(raw) as Record<string, CustomerProfileSettings>)
          : {};
        window.localStorage.setItem(
          ONBOARDING_PROFILES_KEY,
          JSON.stringify({ ...existing, [key]: settings })
        );
      } catch {
        // Ignore storage quota errors in private contexts
      }
      setLiveVisions(
        settings.visionProfiles?.length
          ? settings.visionProfiles
          : [settings.visionProfile]
      );
      setCustomerProfile(settings);
    },
    [customerKey]
  );

  const showToast = useCallback(
    (message: string, tone: InlineToast['tone'] = 'neutral') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), tone, message });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (pointerTipTimerRef.current) {
        window.clearTimeout(pointerTipTimerRef.current);
      }
    };
  }, []);

  // Animate copying progress smoothly along the segmented bottom bar when copying is active
  useEffect(() => {
    if (!isCopying) return;

    const timer = window.setInterval(() => {
      setCopyProgressRatio((prev) => Math.min(1, prev + 0.018));
    }, 120);

    return () => window.clearInterval(timer);
  }, [isCopying]);

  // Finalize copying batch cleanly outside the progress updater
  useEffect(() => {
    if (!isCopying || copyProgressRatio < 1) return;

    setIsCopying(false);
    const newlyCopiedEpIds = queuedItems
      .filter((item) => copyingIds.includes(item.id))
      .flatMap((item) => item.selectedEpisodes?.map((ep) => ep.id) ?? []);
    if (newlyCopiedEpIds.length > 0) {
      setCopiedEpisodeIds((prevIds) =>
        Array.from(new Set([...prevIds, ...newlyCopiedEpIds]))
      );
    }
    showToast('تموم شد! همه رو فلش ریخت ✓', 'emerald');
  }, [isCopying, copyProgressRatio, queuedItems, copyingIds, showToast]);

  const effectiveSafeMode = customerProfile?.safeMode ?? session.safeMode;

  // Strictly one-way remaining unreviewed catalog, personalized by once-forever profile & per-login media kind
  const remainingCatalog = useMemo(() => {
    const eligible = MOCK_MOVIES.filter((movie) => {
      if (reviewedIds.includes(movie.id)) return false;
      if (effectiveSafeMode && isRestrictedRating(movie.age_rating)) return false;
      if (
        sessionMediaKind &&
        sessionMediaKind !== 'both' &&
        movie.kind !== sessionMediaKind
      ) {
        return false;
      }
      return true;
    });

    if (!customerProfile) return eligible;
    return [...eligible].sort(
      (a, b) =>
        scoreMovieForCustomer(b, customerProfile) -
        scoreMovieForCustomer(a, customerProfile)
    );
  }, [reviewedIds, effectiveSafeMode, sessionMediaKind, customerProfile]);

  const currentMovie: MovieItem | null = remainingCatalog[0] ?? null;

  // Always start each new movie cleanly in fullscreen trailer mode
  useEffect(() => {
    setShowMovieInfo(false);
  }, [currentMovie?.id]);

  // Flash capacity calculations across both movies and selected series episodes
  const selectedSizeGb = useMemo(
    () =>
      Number(queuedItems.reduce((sum, item) => sum + item.totalSizeGb, 0).toFixed(2)),
    [queuedItems]
  );

  const remainingGb = useMemo(
    () => Number(Math.max(0, session.freeGb - selectedSizeGb).toFixed(2)),
    [session.freeGb, selectedSizeGb]
  );

  const searchableMovies = useMemo(
    () =>
      MOCK_MOVIES.filter(
        (movie) => !effectiveSafeMode || !isRestrictedRating(movie.age_rating)
      ),
    [effectiveSafeMode]
  );

  const pendingNewCount = useMemo(
    () => queuedItems.filter((item) => !copyingIds.includes(item.id)).length,
    [queuedItems, copyingIds]
  );

  const copyPercent = Math.round(Math.max(0, Math.min(1, copyProgressRatio)) * 100);
  const hasPendingNew = pendingNewCount > 0;

  const customerFirstName = useMemo(() => {
    const trimmed = session.customerName.trim();
    if (!trimmed) return 'مهمان';
    return trimmed.split(/\s+/)[0] ?? trimmed;
  }, [session.customerName]);

  // Trigger flying poster animation into the floating bottom-right button
  const launchFlyToUsbAnimation = useCallback(
    (movie: MovieItem, originRect?: DOMRect) => {
      const targetRect = usbCartRef.current?.getBoundingClientRect();
      if (!originRect || !targetRect) {
        setCartPulseKey((k) => k + 1);
        return;
      }

      const ghostId = `${movie.id}-${Date.now()}`;
      setFlyingMovies((prev) => [
        ...prev,
        {
          id: ghostId,
          movie,
          startX: originRect.left,
          startY: originRect.top,
          startW: originRect.width,
          startH: originRect.height,
          targetX: targetRect.left + targetRect.width / 2,
          targetY: targetRect.top + targetRect.height / 2,
        },
      ]);
    },
    []
  );

  // Mandatory Feedback Gate Handler for "افزودن به فلش"
  const handleAddToFlash = useCallback(
    (movie: MovieItem, originRect?: DOMRect) => {
      // If it's a series with episodes, open the episode selection popup modal!
      if (movie.kind === 'series' && movie.seasons && movie.seasons.length > 0) {
        const eps = movie.seasons.flatMap((s) => s.episodes);
        const minSeriesEpSize =
          eps.length > 0 ? Math.min(...eps.map((ep) => ep.fileSizeGb)) : movie.file_size_gb;
        if (minSeriesEpSize > remainingGb) {
          showToast('فلشت پر شده! جای خالی نداری', 'rose');
          return;
        }
        setSeriesPickerTarget({ movie, originRect });
        return;
      }

      // Single movie direct add
      if (movie.file_size_gb > remainingGb) {
        showToast('فلشت پر شده! این فیلم جا نمی‌شه', 'rose');
        return;
      }

      sendFeedback({
        sessionId: session.sessionId,
        movieId: movie.id,
        titleFa: movie.title_fa,
        action: 'like',
      });

      const newItem: QueuedFlashItem = {
        id: movie.id,
        movie,
        subtitleFa: movie.audio_label,
        totalSizeGb: movie.file_size_gb,
        filePaths: [movie.file_path],
      };

      launchFlyToUsbAnimation(movie, originRect);
      setQueuedItems((prev) =>
        prev.some((item) => item.id === newItem.id) ? prev : [...prev, newItem]
      );
      setReviewedIds((prev) => (prev.includes(movie.id) ? prev : [...prev, movie.id]));

      if (!hasAskedCopyOnce && !isCopying) {
        setHasAskedCopyOnce(true);
        window.setTimeout(() => setFlashCopyAskMovie(movie), 360);
      } else if (!isCopying) {
        showToast('اضافه شد! بالا روی خونه‌ها بزن', 'emerald');
      }
    },
    [
      remainingGb,
      session.sessionId,
      showToast,
      launchFlyToUsbAnimation,
      hasAskedCopyOnce,
      isCopying,
    ]
  );

  // Confirm selected episodes from SeriesEpisodeModal
  const handleConfirmSeriesEpisodes = useCallback(
    (series: MovieItem, episodes: SeriesEpisode[]) => {
      if (episodes.length === 0) return;

      const totalSizeGb = Number(
        episodes.reduce((sum, ep) => sum + ep.fileSizeGb, 0).toFixed(2)
      );

      if (totalSizeGb > remainingGb + 0.001) {
        showToast('فلشت برای این همه قسمت جا نداره', 'rose');
        return;
      }

      sendFeedback({
        sessionId: session.sessionId,
        movieId: series.id,
        titleFa: series.title_fa,
        action: 'like',
      });

      const totalEpisodesCount =
        series.seasons?.reduce((sum, s) => sum + s.episodes.length, 0) ?? episodes.length;

      const selectedSeasonNums = Array.from(
        new Set(episodes.map((ep) => ep.seasonNumber))
      ).sort((a, b) => a - b);

      const seasonLabel =
        selectedSeasonNums.length === 1
          ? `فصل ${toPersianDigits(selectedSeasonNums[0])}`
          : selectedSeasonNums.length === (series.seasons?.length ?? 0)
            ? `تمام ${toPersianDigits(selectedSeasonNums.length)} فصل`
            : `فصل ${selectedSeasonNums.map((n) => toPersianDigits(n)).join(' و ')}`;

      const subtitleFa =
        episodes.length === totalEpisodesCount
          ? `${seasonLabel} · همه ${toPersianDigits(episodes.length)} قسمت`
          : `${seasonLabel} · ${toPersianDigits(episodes.length)} قسمت`;

      const newItem: QueuedFlashItem = {
        id: series.id,
        movie: series,
        selectedEpisodes: episodes,
        subtitleFa,
        totalSizeGb,
        filePaths: episodes.map((ep) => ep.filePath),
      };

      const savedOriginRect = seriesPickerTarget?.originRect;
      setSeriesPickerTarget(null);

      launchFlyToUsbAnimation(series, savedOriginRect);
      setQueuedItems((prev) =>
        prev.some((item) => item.id === newItem.id)
          ? prev.map((item) => (item.id === newItem.id ? newItem : item))
          : [...prev, newItem]
      );
      setReviewedIds((prev) => (prev.includes(series.id) ? prev : [...prev, series.id]));

      if (!hasAskedCopyOnce && !isCopying) {
        setHasAskedCopyOnce(true);
        window.setTimeout(() => setFlashCopyAskMovie(series), 360);
      } else if (!isCopying) {
        showToast('اضافه شد! بالا روی خونه‌ها بزن', 'emerald');
      }
    },
    [
      remainingGb,
      session.sessionId,
      seriesPickerTarget,
      showToast,
      launchFlyToUsbAnimation,
      hasAskedCopyOnce,
      isCopying,
    ]
  );

  const handleSeenChoice = useCallback(
    (movie: MovieItem, liked: boolean) => {
      sendFeedback({
        sessionId: session.sessionId,
        movieId: movie.id,
        titleFa: movie.title_fa,
        action: liked ? 'seen_like' : 'seen_dislike',
      });

      setIsSeenPromptOpen(false);
      setReviewedIds((prev) => (prev.includes(movie.id) ? prev : [...prev, movie.id]));
    },
    [session.sessionId]
  );

  const handleDislike = useCallback(
    (movie: MovieItem) => {
      setShowFlashPointerTip(false);
      sendFeedback({
        sessionId: session.sessionId,
        movieId: movie.id,
        titleFa: movie.title_fa,
        action: 'dislike',
      });

      setReviewedIds((prev) => (prev.includes(movie.id) ? prev : [...prev, movie.id]));
    },
    [session.sessionId]
  );

  const handleGoBack = useCallback(() => {
    setShowFlashPointerTip(false);
    setIsSeenPromptOpen(false);
    setReviewedIds((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  }, []);

  const handleResetSkipped = useCallback(() => {
    const queuedMovieIds = new Set(queuedItems.map((item) => item.movie.id));
    setReviewedIds((prev) => prev.filter((id) => queuedMovieIds.has(id)));
    showToast('فیلم‌های ردشده دوباره برگشت', 'neutral');
  }, [queuedItems, showToast]);

  // Order Modal Actions
  const handleOpenOrderDrawer = useCallback(() => {
    setShowFlashPointerTip(false);
    setOrderDrawerOpen(true);
  }, []);

  const handleCloseOrderDrawer = useCallback(() => {
    setOrderDrawerOpen(false);
  }, []);

  const handleRemoveQueuedItem = useCallback(
    (itemId: string) => {
      const next = queuedItems.filter((item) => item.id !== itemId);
      setQueuedItems(next);
      if (next.length === 0) {
        setIsCopying(false);
        setCopyProgressRatio(0);
      }
      setCopyingIds((prev) => prev.filter((id) => id !== itemId));
    },
    [queuedItems]
  );

  // Confirmed Behavior: Close iOS modal, show brief top toast, and start pouring on bottom progress bar
  const handleStartCopying = useCallback(() => {
    if (queuedItems.length === 0) return;

    const allFilePaths = queuedItems.flatMap((item) => item.filePaths);

    sendPathsToSandBoxForTeraCopy({
      sessionId: session.sessionId,
      customerName: session.customerName,
      flashDrive: session.flashDrive,
      movieIds: queuedItems.map((item) => item.movie.id),
      movieTitles: queuedItems.map((item) => item.movie.title_fa),
      filePaths: allFilePaths,
      totalSizeGb: selectedSizeGb,
    });

    const previousCopyingGb = queuedItems
      .filter((item) => copyingIds.includes(item.id))
      .reduce((sum, item) => sum + item.totalSizeGb, 0);
    const nextTotalGb = queuedItems.reduce((sum, item) => sum + item.totalSizeGb, 0);

    const preservedRatio =
      nextTotalGb > 0 && previousCopyingGb > 0
        ? Math.min(0.95, (previousCopyingGb * copyProgressRatio) / nextTotalGb)
        : 0;

    setCopyingIds(queuedItems.map((item) => item.id));
    setCopyProgressRatio(preservedRatio);
    setIsCopying(true);
    setOrderDrawerOpen(false);
    showToast(
      `داره ${toPersianDigits(queuedItems.length)} فیلم رو می‌ریزه رو فلشت...`,
      'emerald'
    );
  }, [
    queuedItems,
    copyingIds,
    copyProgressRatio,
    selectedSizeGb,
    session.customerName,
    session.flashDrive,
    session.sessionId,
    showToast,
  ]);

  // Only Escape key is bound (strictly for closing overlays / returning to trailer)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isTourOpen) {
        setIsTourOpen(false);
      } else if (flashCopyAskMovie) {
        setFlashCopyAskMovie(null);
        triggerFlashPointerTip();
      } else if (seriesPickerTarget) {
        setSeriesPickerTarget(null);
      } else if (orderDrawerOpen) {
        handleCloseOrderDrawer();
      } else if (isSearchOpen) {
        setIsSearchOpen(false);
      } else if (isSeenPromptOpen) {
        setIsSeenPromptOpen(false);
      } else if (showMovieInfo) {
        setShowMovieInfo(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isTourOpen,
    flashCopyAskMovie,
    seriesPickerTarget,
    orderDrawerOpen,
    isSearchOpen,
    isSeenPromptOpen,
    showMovieInfo,
    handleCloseOrderDrawer,
    triggerFlashPointerTip,
  ]);

  const isReadyForFeed =
    isIdentified && Boolean(customerProfile?.completed) && Boolean(sessionMediaKind);

  return (
    <div className="vision-surface fixed inset-0 h-dvh w-full overflow-hidden bg-[#07090e]">
      {/* Step 0: Smooth 2-Mode Customer Identification (Flash Drive or Subscription/Mobile) */}
      {!isIdentified && (
        <CustomerIdentifyModal onIdentified={handleCustomerIdentified} />
      )}

      {/* Step 1: Once-For-All 5-Question Initial Onboarding (Vision + Censorship + Audio + Genre + Country) */}
      {isIdentified && !customerProfile?.completed && (
        <FirstTimeSetupModal
          customerName={customerFirstName}
          onVisionPreview={setLiveVisions}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {/* Step 2: Per-Login Question — Movie or Series? */}
      {isIdentified && Boolean(customerProfile?.completed) && !sessionMediaKind && (
        <SessionMediaKindModal
          customerName={customerFirstName}
          onSelect={setSessionMediaKind}
        />
      )}

      <div className="vision-surface relative flex h-full w-full flex-col overflow-hidden bg-[#07090e] text-white select-none">
        {/* 1. Full-Bleed Live Background Trailer Video */}
        {currentMovie && isReadyForFeed && (
          <BackgroundTrailer
            movie={currentMovie}
            trailerOnlyMode={false}
            dimmedForInfo={showMovieInfo}
            onExitTrailerOnly={() => {}}
          />
        )}

        {/* 2. Sleek Floating Top Header Over Full-Bleed Video */}
        {!isSeenPromptOpen && (
          <header className="relative z-30 shrink-0 bg-gradient-to-b from-black/75 via-black/35 to-transparent portrait:pt-[env(safe-area-inset-top)]">
            <div className="relative mx-auto max-w-6xl px-3 pb-2 pt-2.5 sm:px-8 sm:pt-3">
              <TopMovieSlotsBar
                buttonRef={usbCartRef}
                pulseKey={cartPulseKey}
                freeGb={session.freeGb}
                selectedSizeGb={selectedSizeGb}
                queuedItems={queuedItems}
                copyingIds={copyingIds}
                isCopying={isCopying}
                hasPendingNew={hasPendingNew}
                copyPercent={copyPercent}
                copyProgressRatio={copyProgressRatio}
                onClick={handleOpenOrderDrawer}
                onCopySelected={() => {
                  setShowFlashPointerTip(false);
                  if (queuedItems.length === 0) {
                    showToast('اول روی یه فیلم «بریز رو فلش» رو بزن', 'neutral');
                    return;
                  }
                  if (pendingNewCount > 0) {
                    handleStartCopying();
                  } else {
                    handleOpenOrderDrawer();
                  }
                }}
              />

              <AnimatePresence>
                {showFlashPointerTip && isReadyForFeed && (
                  <motion.button
                    type="button"
                    onClick={handleOpenOrderDrawer}
                    initial={{ opacity: 0, y: -6, scale: 0.94 }}
                    animate={{ opacity: 1, y: [0, 4, 0], scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.94 }}
                    transition={{
                      opacity: { duration: 0.2 },
                      y: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
                    }}
                    className="absolute left-1/2 top-[calc(100%+8px)] z-40 w-max max-w-[90vw] sm:max-w-[340px] -translate-x-1/2 rounded-2xl border border-[#10e88a]/70 bg-[#0b1f17]/95 px-4 py-2.5 text-center text-xs sm:text-sm font-extrabold leading-relaxed text-emerald-100 shadow-[0_14px_34px_rgba(0,0,0,0.75)] backdrop-blur-xl cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-[#10e88a]/70 bg-[#0b1f17]"
                    />
                    <span className="flex items-center justify-center gap-2 text-sm sm:text-base font-black">
                      <ArrowUp className="h-5 w-5 shrink-0 text-[#10e88a]" />
                      <span>
                        تموم شد؟ دکمه ریختن روی فلش رو بزن
                      </span>
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </header>
        )}

        {/* Top Brief Toast Notification */}
        <AnimatePresence>
          {!isSeenPromptOpen && toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none fixed top-24 sm:top-28 left-1/2 z-50 w-max max-w-[92%] -translate-x-1/2"
            >
              <div
                role="status"
                className={`flex items-center gap-2.5 rounded-full border px-5 py-3 text-sm sm:text-base font-extrabold shadow-2xl backdrop-blur-2xl ${
                  toast.tone === 'emerald'
                    ? 'border-emerald-400/50 bg-emerald-950/95 text-emerald-100'
                    : toast.tone === 'rose'
                      ? 'border-rose-400/55 bg-rose-950/95 text-rose-100'
                      : 'border-white/20 bg-[#121622]/95 text-white'
                }`}
              >
                {toast.tone === 'emerald' && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
                {toast.tone === 'rose' && (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
                )}
                <span>{toast.message}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3. Main Centered 2-Column Stage + Search Overlay Inside Flex Stage */}
        {!isSeenPromptOpen && (
          <div className="relative z-20 flex min-h-0 flex-1 flex-col overflow-hidden">
            <main
              onWheel={(e) => {
                if (
                  !isReadyForFeed ||
                  isTourOpen ||
                  isSeenPromptOpen ||
                  isSearchOpen ||
                  Boolean(flashCopyAskMovie) ||
                  seriesPickerTarget ||
                  orderDrawerOpen
                ) {
                  return;
                }
              const el = e.currentTarget;
              const scrollContainer =
                (showMovieInfo && currentMovie ? (el.firstElementChild as HTMLElement | null) : el) ??
                el;
              const atTop = scrollContainer.scrollTop <= 4;
              const atBottom =
                scrollContainer.scrollTop + scrollContainer.clientHeight >=
                scrollContainer.scrollHeight - 4;
              if (
                currentMovie &&
                atBottom &&
                e.deltaY > 36 &&
                Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
                Date.now() > scrollCooldownRef.current
              ) {
                scrollCooldownRef.current = Date.now() + 700;
                handleDislike(currentMovie);
              } else if (
                reviewedIds.length > 0 &&
                atTop &&
                e.deltaY < -36 &&
                Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
                Date.now() > scrollCooldownRef.current
              ) {
                scrollCooldownRef.current = Date.now() + 700;
                handleGoBack();
              }
            }}
            onTouchStart={(e) => {
              if (e.touches.length === 1) {
                touchStartRef.current = {
                  x: e.touches[0].clientX,
                  y: e.touches[0].clientY,
                };
              }
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              touchStartRef.current = null;
              if (
                !start ||
                !isReadyForFeed ||
                isTourOpen ||
                isSearchOpen ||
                Boolean(flashCopyAskMovie) ||
                seriesPickerTarget ||
                orderDrawerOpen ||
                e.changedTouches.length === 0
              ) {
                return;
              }
              const el = e.currentTarget;
              const scrollContainer =
                (showMovieInfo && currentMovie ? (el.firstElementChild as HTMLElement | null) : el) ??
                el;
              const atTop = scrollContainer.scrollTop <= 4;
              const atBottom =
                scrollContainer.scrollTop + scrollContainer.clientHeight >=
                scrollContainer.scrollHeight - 4;
              const dy = start.y - e.changedTouches[0].clientY;
              const dx = Math.abs(start.x - e.changedTouches[0].clientX);
              if (
                currentMovie &&
                atBottom &&
                dy > 68 &&
                dy > dx * 1.4 &&
                Date.now() > scrollCooldownRef.current
              ) {
                scrollCooldownRef.current = Date.now() + 600;
                handleDislike(currentMovie);
              } else if (
                reviewedIds.length > 0 &&
                atTop &&
                dy < -68 &&
                Math.abs(dy) > dx * 1.4 &&
                Date.now() > scrollCooldownRef.current
              ) {
                scrollCooldownRef.current = Date.now() + 600;
                handleGoBack();
              }
            }}
            onClick={(e) => {
              if (
                !currentMovie ||
                !isReadyForFeed ||
                isTourOpen ||
                showMovieInfo ||
                isSeenPromptOpen ||
                isSearchOpen ||
                Boolean(flashCopyAskMovie) ||
                seriesPickerTarget ||
                orderDrawerOpen ||
                (e.target as HTMLElement).closest('button')
              ) {
                return;
              }
              const now = Date.now();
              if (now - trailerLastTapRef.current < 340) {
                trailerLastTapRef.current = 0;
                setTrailerDoubleTapBurst({
                  x: e.clientX,
                  y: e.clientY,
                  key: now,
                });
                window.setTimeout(() => setTrailerDoubleTapBurst(null), 580);
                setIsSeenPromptOpen(true);
              } else {
                trailerLastTapRef.current = now;
              }
            }}
            className={`relative z-20 flex min-h-0 flex-1 flex-col overflow-hidden portrait:justify-end portrait:px-0 portrait:pb-3 portrait:pt-2 landscape:px-0 landscape:pb-3 landscape:pt-3 [@media(max-height:500px)]:pb-2 ${
              showMovieInfo ? 'landscape:justify-center' : 'landscape:justify-end'
            }`}
          >
            {currentMovie ? (
              <AnimatePresence mode="wait" initial={false}>
                {showMovieInfo ? (
                  <motion.div
                    key={`info-${currentMovie.id}`}
                    initial={{ opacity: 0, y: 36 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 24 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-h-full overflow-y-auto cinema-scroll portrait:mt-auto landscape:my-auto"
                  >
                    <MovieSlideCard
                      movie={currentMovie}
                      copiedEpisodeIds={copiedEpisodeIds}
                      posterRef={activePosterRef}
                      onBackToPreview={() => setShowMovieInfo(false)}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key={`trailer-${currentMovie.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="relative mx-auto flex min-h-0 w-full flex-1 flex-col justify-end portrait:pl-[6.25rem] sm:portrait:pl-[7.5rem] portrait:pr-4 portrait:pb-5 sm:portrait:pb-7 landscape:max-w-6xl landscape:pl-[6.75rem] md:landscape:pl-[8.25rem] landscape:pr-4 md:landscape:pr-8 landscape:pb-5 md:landscape:pb-7"
                  >
                    {/* Instagram Reels Bottom-Edge Title, Quiet Metadata & Frosted Glass Chips */}
                    <div ref={activePosterRef} className="w-fit max-w-full text-right">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <h1 className="font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] [text-wrap:balance] portrait:text-2xl sm:portrait:text-3xl landscape:text-2xl md:landscape:text-3xl xl:landscape:text-[38px]">
                          {currentMovie.title_fa}
                        </h1>
                        <span className="tabular-nums font-normal text-white/55 drop-shadow-[0_1px_8px_rgba(0,0,0,0.9)] portrait:text-sm sm:portrait:text-base landscape:text-sm md:landscape:text-base">
                          {toPersianDigits(currentMovie.year)}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-normal text-white/65 drop-shadow-[0_1px_8px_rgba(0,0,0,0.95)] tabular-nums">
                        {currentMovie.kind === 'series' && currentMovie.seasons ? (
                          <>
                            <span className="font-medium text-white/80">سریال</span>
                            <span aria-hidden="true" className="text-white/30">·</span>
                            <span>
                              {toPersianDigits(currentMovie.seasons.length)} فصل،{' '}
                              {toPersianDigits(
                                currentMovie.seasons.reduce(
                                  (sum, s) => sum + s.episodes.length,
                                  0
                                )
                              )}{' '}
                              قسمت
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="font-medium text-white/80">سینمایی</span>
                            {currentMovie.genres.length > 0 && (
                              <>
                                <span aria-hidden="true" className="text-white/30">·</span>
                                <span>
                                  {currentMovie.genres.slice(0, 2).join('، ')}
                                </span>
                              </>
                            )}
                          </>
                        )}
                        <span aria-hidden="true" className="text-white/30">·</span>
                        <span>{currentMovie.audio_label}</span>
                        <span aria-hidden="true" className="text-white/30">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-300/80">
                          <Star className="h-3.5 w-3.5 fill-amber-300/80 text-amber-300/80 shrink-0" />
                          <span>{toPersianDigits(currentMovie.rating.toFixed(1))}</span>
                        </span>
                      </div>

                      <div className="mt-3.5 sm:mt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-tour="btn-info"
                          onClick={() => {
                            setShowFlashPointerTip(false);
                            setShowMovieInfo(true);
                          }}
                          className="inline-flex min-h-[42px] sm:min-h-[44px] items-center gap-2 rounded-full border border-white/18 bg-black/45 px-4 py-1.5 text-xs sm:text-sm font-medium text-white/90 shadow-lg backdrop-blur-md transition-all hover:bg-white/15 hover:text-white active:scale-95 whitespace-nowrap cursor-pointer"
                        >
                          <Info className="h-4 w-4 shrink-0 stroke-[2]" />
                          <span>اطلاعات فیلم</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowFlashPointerTip(false);
                            setShowMovieInfo(false);
                            setIsSearchOpen(false);
                            setOrderDrawerOpen(false);
                            setIsTourOpen(true);
                          }}
                          aria-label="آموزش کار با صفحه"
                          className="inline-flex min-h-[42px] sm:min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-3.5 py-1.5 text-xs sm:text-sm font-normal text-white/60 backdrop-blur-md transition-all hover:border-white/20 hover:text-white/90 active:scale-95 whitespace-nowrap cursor-pointer"
                        >
                          <HelpCircle className="h-4 w-4 shrink-0 stroke-[1.9]" />
                          <span>آموزش</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            ) : (
              /* Clean End-of-Feed Empty State With Clear Recovery Paths */
              <div className="mx-auto max-w-md rounded-3xl border border-white/15 bg-[#10141f]/95 p-7 sm:p-9 text-center shadow-2xl backdrop-blur-xl portrait:mx-5 portrait:my-auto">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-emerald-400">
                  <Clapperboard className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-2xl sm:text-3xl font-black text-white">
                  همه فیلم‌ها رو دیدی!
                </h2>
                <p className="mt-2 text-sm sm:text-base font-medium leading-relaxed text-slate-200">
                  {queuedItems.length > 0
                    ? `${toPersianDigits(queuedItems.length)} فیلم تو لیستته. بریز رو فلش یا سرچ کن.`
                    : 'فیلم دیگه‌ای می‌خوای سرچ کن یا ردشده‌ها رو بیار.'}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  {queuedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={handleOpenOrderDrawer}
                      className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#10e88a] px-6 py-2.5 text-base font-black text-slate-950 shadow-lg shadow-[#10e88a]/25 transition-all hover:bg-[#34f59e] active:scale-[0.98] cursor-pointer"
                    >
                      <ListChecks className="h-5 w-5 shrink-0" />
                      <span>لیست فلش</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowFlashPointerTip(false);
                      setIsSearchOpen(true);
                    }}
                    className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#0A84FF] px-6 py-2.5 text-base font-black text-white shadow-lg shadow-[#0A84FF]/30 transition-all hover:bg-[#2290ff] active:scale-[0.98] cursor-pointer"
                  >
                    <Search className="h-5 w-5 shrink-0" />
                    <span>جستجو</span>
                  </button>

                  {reviewedIds.length > queuedItems.length && (
                    <button
                      type="button"
                      onClick={handleResetSkipped}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm sm:text-base font-extrabold text-white transition-all hover:bg-white hover:text-slate-950 active:scale-[0.98] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      <span>ردشده‌ها</span>
                    </button>
                  )}

                  {reviewedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/8 px-5 py-2.5 text-sm sm:text-base font-bold text-white transition-all hover:bg-white/15 active:scale-[0.98] cursor-pointer"
                    >
                      <ArrowRight className="h-4 w-4 shrink-0" />
                      <span>برگشت</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </main>

          <MovieSearchModal
            isOpen={isSearchOpen}
            movies={searchableMovies}
            queuedItems={queuedItems}
            remainingGb={remainingGb}
            onClose={() => setIsSearchOpen(false)}
            onAddMovie={handleAddToFlash}
          />
        </div>
        )}

        {/* Double-Tap "دیدم" Eye Pulse Feedback Over Any Screen Location */}
        <AnimatePresence>
          {trailerDoubleTapBurst && (
            <motion.div
              key={trailerDoubleTapBurst.key}
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.45 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.45, 1.2, 1, 1.35] }}
              transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
              style={{
                left: trailerDoubleTapBurst.x,
                top: trailerDoubleTapBurst.y,
              }}
              className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)]"
            >
              <Eye className="h-16 w-16 stroke-[2.2]" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Instagram-Reels Side Thumb Action Rail (Add to Flash / Seen / Dislike Next) */}
        {!isSeenPromptOpen && !isSearchOpen && currentMovie && isReadyForFeed && (
          <ReelsActionRail
            movie={currentMovie}
            onAddToFlash={(movie) =>
              handleAddToFlash(movie, activePosterRef.current?.getBoundingClientRect())
            }
            onOpenSeenPrompt={() => setIsSeenPromptOpen(true)}
            onDislikeNext={handleDislike}
          />
        )}

        {/* Mandatory Full-Focus "Seen" Question (With Accidental-Tap Back Button) */}
        <AnimatePresence>
          {isSeenPromptOpen && currentMovie && (
            <motion.div
              key={`seen-gate-${currentMovie.id}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07090e]/88 px-6 text-center backdrop-blur-2xl"
            >
              <div className="w-full max-w-md space-y-7">
                <div className="space-y-2.5">
                  <p className="text-base sm:text-lg font-bold text-slate-200">
                    {currentMovie.title_fa}
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white [text-wrap:balance]">
                    دوستش داشتی؟
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleSeenChoice(currentMovie, true)}
                    className="flex min-h-[70px] items-center justify-center gap-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/22 px-6 py-4 text-lg sm:text-xl font-black text-emerald-100 transition-all hover:bg-emerald-500 hover:text-slate-950 active:scale-95 cursor-pointer"
                  >
                    <ThumbsUp className="h-6 w-6 shrink-0" />
                    <span>دوست داشتم</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSeenChoice(currentMovie, false)}
                    className="flex min-h-[70px] items-center justify-center gap-3 rounded-2xl border border-rose-400/50 bg-rose-500/22 px-6 py-4 text-lg sm:text-xl font-black text-rose-100 transition-all hover:bg-rose-500 hover:text-white active:scale-95 cursor-pointer"
                  >
                    <ThumbsDown className="h-6 w-6 shrink-0" />
                    <span>دوست نداشتم</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSeenPromptOpen(false)}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/12 px-7 py-2.5 text-base font-extrabold text-white transition-all hover:bg-white/20 active:scale-95 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4 shrink-0" />
                  <span>برگشت</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Low-Literacy Friendly Copy-Now Prompt When Adding to Flash */}
        <AnimatePresence>
          {flashCopyAskMovie && (
            <motion.div
              key={`copy-ask-${flashCopyAskMovie.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090e]/85 px-5 backdrop-blur-2xl"
              onClick={() => {
                setFlashCopyAskMovie(null);
                triggerFlashPointerTip();
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-white/20 bg-[#121622]/98 p-6 sm:p-7 text-center shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
              >
                <div className="mx-auto flex items-center justify-center gap-3">
                  <div className="w-14 shrink-0 overflow-hidden rounded-xl ring-2 ring-[#10e88a]/70">
                    <MoviePoster movie={flashCopyAskMovie} compact />
                  </div>
                  <ArrowLeft className="h-5 w-5 text-[#10e88a] shrink-0" />
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#10e88a]/15 text-[#10e88a] ring-1 ring-[#10e88a]/40">
                    <Usb className="h-7 w-7" />
                  </div>
                </div>

                <h2 className="mt-5 text-2xl sm:text-3xl font-black tracking-tight text-white [text-wrap:balance]">
                  الان بریزه رو فلشت؟
                </h2>
                <p className="mt-2.5 text-sm sm:text-base font-medium leading-relaxed text-slate-100">
                  «{flashCopyAskMovie.title_fa}» آماده شد.
                </p>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFlashCopyAskMovie(null);
                      setShowFlashPointerTip(false);
                      handleStartCopying();
                    }}
                    className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10e88a] px-6 py-3.5 text-base sm:text-lg font-black text-slate-950 shadow-[0_12px_30px_rgba(16,232,138,0.35)] transition-all hover:bg-[#34f59e] active:scale-[0.985] cursor-pointer"
                  >
                    <Usb className="h-5 w-5 shrink-0 stroke-[2.4]" />
                    <span>آره، بریز رو فلش</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFlashCopyAskMovie(null);
                      triggerFlashPointerTip();
                    }}
                    className="flex min-h-[54px] w-full items-center justify-center rounded-2xl border border-white/25 bg-white/12 px-6 py-3 text-base font-black text-white transition-all hover:bg-white/20 active:scale-[0.985] cursor-pointer"
                  >
                    نه، بازم انتخاب می‌کنم
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4. Flying Movie/Series-to-Top-Basket Animation Layer */}
        {!isSeenPromptOpen &&
          flyingMovies.map((ghost) => {
            const targetSize = 36;
            const dx = ghost.targetX - targetSize / 2 - ghost.startX;
            const dy = ghost.targetY - targetSize / 2 - ghost.startY;
            const scaleX = targetSize / Math.max(1, ghost.startW);

            return (
              <motion.div
                key={ghost.id}
                aria-hidden="true"
                className="pointer-events-none fixed z-50 origin-top-left"
                style={{
                  left: ghost.startX,
                  top: ghost.startY,
                  width: ghost.startW,
                  height: ghost.startH,
                }}
                initial={{ x: 0, y: 0, scale: 1, opacity: 0.95, rotate: 0 }}
                animate={{
                  x: [0, dx * 0.45, dx],
                  y: [0, Math.min(-45, dy * 0.25), dy],
                  scale: [1, 0.55, scaleX],
                  opacity: [0.95, 0.9, 0.15],
                  rotate: [0, 6, 12],
                }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                onAnimationComplete={() => {
                  setFlyingMovies((prev) => prev.filter((item) => item.id !== ghost.id));
                  setCartPulseKey((k) => k + 1);
                }}
              >
                <MoviePoster
                  movie={ghost.movie}
                  compact
                  className="shadow-2xl ring-2 ring-[#10e88a]/70"
                />
              </motion.div>
            );
          })}

        {/* 5. Bottom Navigation Menu Bar (Proposals / Search / Flash List) */}
        {!isSeenPromptOpen && (
          <BottomMenuBar
            activeTab={orderDrawerOpen ? 'queue' : isSearchOpen ? 'search' : 'feed'}
            queuedCount={queuedItems.length}
            pendingCount={pendingNewCount}
            onSelectFeed={() => {
              setIsSearchOpen(false);
              setOrderDrawerOpen(false);
            }}
            onOpenSearch={() => {
              setShowFlashPointerTip(false);
              setOrderDrawerOpen(false);
              setIsSearchOpen((prev) => !prev);
            }}
            onOpenQueue={() => {
              setIsSearchOpen(false);
              handleOpenOrderDrawer();
            }}
          />
        )}

        {/* 6. Series Episode Picker Pop-up Modal (Opens when tapping بریز رو فلش on a Series) */}
        <SeriesEpisodeModal
          series={seriesPickerTarget?.movie ?? null}
          remainingGb={remainingGb}
          copiedEpisodeIds={copiedEpisodeIds}
          onClose={() => setSeriesPickerTarget(null)}
          onConfirmEpisodes={handleConfirmSeriesEpisodes}
        />

        {/* 7. Minimal iOS-Style Spacious Queue Modal (سبد فیلم) */}
        <QueuedMoviesDrawer
          isOpen={orderDrawerOpen}
          queuedItems={queuedItems}
          copyingIds={copyingIds}
          isCopying={isCopying}
          onClose={handleCloseOrderDrawer}
          onRemoveItem={handleRemoveQueuedItem}
          onStartCopying={handleStartCopying}
        />

        {/* 8. Interactive Step-by-Step Spotlight Tutorial */}
        <SpotlightTourOverlay
          isOpen={isTourOpen}
          steps={REELS_TOUR_STEPS}
          onClose={() => setIsTourOpen(false)}
        />
      </div>
    </div>
  );
}
