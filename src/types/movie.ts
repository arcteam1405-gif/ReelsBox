export type MediaKind = 'movie' | 'series';

export type AgeRating = 'G' | 'PG' | 'PG-13' | 'R' | '18+';

export type RatingSource = 'TMDB' | 'IMDb';

export type AudioLabel = 'دوبله فارسی' | 'زیرنویس فارسی' | 'ایرانی';

export type FeedbackAction = 'like' | 'dislike' | 'seen_like' | 'seen_dislike';

export type CustomPosterTheme =
  | 'wild-robot'
  | 'lion-skin'
  | 'inside-out'
  | 'berlin-heist';

export interface CastMember {
  name_fa: string;
  avatar_url: string;
}

export interface SeriesEpisode {
  id: string;
  seasonNumber: number;
  episodeNumber: number;
  titleFa: string;
  durationMin: number;
  fileSizeGb: number;
  filePath: string;
  previewUrl?: string;
}

export interface SeriesSeason {
  seasonNumber: number;
  titleFa: string;
  episodes: SeriesEpisode[];
}

export interface MovieItem {
  id: string;
  title_fa: string;
  title_en: string;
  year: number;
  country: string;
  kind: MediaKind;
  age_rating: AgeRating;
  rating: number;
  rating_source: RatingSource;
  duration_min: number;
  file_size_gb: number;
  file_path: string;
  genres: string[];
  audio_label: AudioLabel;
  director: string;
  cast: CastMember[];
  story_fa: string;
  poster_url: string;
  custom_poster_theme?: CustomPosterTheme;
  trailer_url: string;
  seasons?: SeriesSeason[];
}

export interface QueuedFlashItem {
  id: string;
  movie: MovieItem;
  selectedEpisodes?: SeriesEpisode[];
  subtitleFa: string;
  totalSizeGb: number;
  filePaths: string[];
}

export interface FlashSessionConfig {
  sessionId: string;
  customerName: string;
  customerPhone: string;
  flashDrive: string;
  totalGb: number;
  freeGb: number;
  safeMode: boolean;
  previouslyCopiedEpisodeIds: string[];
  startedAt: string;
}

export interface FeedbackLogEntry {
  id: string;
  sessionId: string;
  movieId: string;
  titleFa: string;
  action: FeedbackAction;
  timestamp: string;
}

export interface TeraCopyHandoffPayload {
  handoffId: string;
  sessionId: string;
  customerName: string;
  flashDrive: string;
  targetDirectory: string;
  movieIds: string[];
  movieTitles: string[];
  filePaths: string[];
  totalSizeGb: number;
  teracopyCommand: string;
  sentAt: string;
  status: 'queued_in_sandbox';
}

export type VisionProfile = 'normal' | 'farsighted' | 'nearsighted' | 'astigmatism';

export type AudioPreference = 'dubbed' | 'subtitled' | 'any';

export type GenrePreference =
  | 'action'
  | 'crime'
  | 'drama'
  | 'scifi'
  | 'comedy'
  | 'family'
  | 'action_scifi'
  | 'all';

export type CountryPreference =
  | 'iran'
  | 'usa'
  | 'turkey'
  | 'europe'
  | 'asia'
  | 'india'
  | 'all';

export type MediaKindPreference = 'movie' | 'series' | 'both';

export interface CustomerProfileSettings {
  completed: boolean;
  visionProfile: VisionProfile;
  visionProfiles?: VisionProfile[];
  audioPreference: AudioPreference;
  audioPreferences?: AudioPreference[];
  genrePreference: GenrePreference;
  genrePreferences?: GenrePreference[];
  countryPreference?: CountryPreference;
  countryPreferences?: CountryPreference[];
  safeMode: boolean;
  mediaKindPreference?: MediaKindPreference;
  mediaKindPreferences?: MediaKindPreference[];
  completedAt: string;
}

