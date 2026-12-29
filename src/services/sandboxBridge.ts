import type {
  FeedbackAction,
  FeedbackLogEntry,
  FlashSessionConfig,
  TeraCopyHandoffPayload,
} from '../types/movie';

/**
 * لایه ارتباطی آزمایشی بین رابط وب DOWNBOX و نرم‌افزار محلی SandBox (Windows / TeraCopy)
 *
 * در نسخه نهایی شبکه محلی:
 * - این توابع به API محلی SandBox (مثلاً http://192.168.1.10:4820/api/...) متصل می‌شوند.
 * - SandBox فایل‌های انتخابی را از مسیر دیسک آرشیو (D:\DOWNBOX\...) دریافت کرده و
 *   به صف TeraCopy برای کپی روی درایو فلش مشتری ارسال می‌کند.
 */

export interface StartFlashSessionParams {
  customerName: string;
  customerPhone?: string;
  flashDrive: string;
  totalGb: number;
  freeGb: number;
  safeMode: boolean;
  previouslyCopiedEpisodeIds?: string[];
}

export interface SendFeedbackParams {
  sessionId: string;
  movieId: string;
  titleFa: string;
  action: FeedbackAction;
}

export interface SendPathsToSandBoxParams {
  sessionId: string;
  customerName: string;
  flashDrive: string;
  movieIds: string[];
  movieTitles: string[];
  filePaths: string[];
  totalSizeGb: number;
}

function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const time = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${time}-${rand}`;
}

function normalizeDriveLetter(drive: string): string {
  const cleaned = drive.trim().toUpperCase().replace(/\\+$/, '');
  if (!cleaned) return 'G:';
  return cleaned.endsWith(':') ? cleaned : `${cleaned}:`;
}

/**
 * ۱. شروع یا به‌روزرسانی جلسه فلش در SandBox
 * در نسخه واقعی: POST /api/sandbox/sessions/start
 */
export function startFlashSession(params: StartFlashSessionParams): FlashSessionConfig {
  const drive = normalizeDriveLetter(params.flashDrive);
  const safeTotal = Math.max(2, Number(params.totalGb) || 32);
  const safeFree = Math.min(safeTotal, Math.max(0.5, Number(params.freeGb) || 18.4));

  const session: FlashSessionConfig = {
    sessionId: createId('SBX'),
    customerName: params.customerName.trim() || 'مشتری حضوری',
    customerPhone: params.customerPhone?.trim() || '0912-000-0000',
    flashDrive: drive,
    totalGb: Number(safeTotal.toFixed(1)),
    freeGb: Number(safeFree.toFixed(1)),
    safeMode: Boolean(params.safeMode),
    previouslyCopiedEpisodeIds: [...(params.previouslyCopiedEpisodeIds ?? [])],
    startedAt: new Date().toISOString(),
  };

  return session;
}

/**
 * ۲. ثبت بازخورد مشتری برای موتور پیشنهاددهنده DOWNBOX
 * اکشن‌های مجاز: "like" | "dislike" | "seen_like" | "seen_dislike"
 * در نسخه واقعی: POST /api/downbox/feedback
 */
export function sendFeedback(params: SendFeedbackParams): FeedbackLogEntry {
  const entry: FeedbackLogEntry = {
    id: createId('FBK'),
    sessionId: params.sessionId,
    movieId: params.movieId,
    titleFa: params.titleFa,
    action: params.action,
    timestamp: new Date().toISOString(),
  };

  return entry;
}

/**
 * ۳. ارسال دقیق مسیر فایل‌ها به SandBox برای اجرای کپی با TeraCopy
 * در نسخه واقعی: POST /api/sandbox/teracopy/enqueue
 *
 * خروجی شامل مسیر دقیق تک‌تک فایل‌ها (`filePaths`) و درایو مقصد (`flashDrive`)
 * به‌علاوه پیش‌نمایش دستور اجرایی TeraCopy است تا توسعه‌دهنده صحت payload را بررسی کند.
 */
export function sendPathsToSandBoxForTeraCopy(
  params: SendPathsToSandBoxParams
): TeraCopyHandoffPayload {
  const drive = normalizeDriveLetter(params.flashDrive);
  const targetDirectory = `${drive}\\DOWNBOX\\`;
  const listFileName = `sandbox_queue_${params.sessionId.toLowerCase()}.txt`;
  const teracopyCommand = `TeraCopy.exe Copy "*C:\\SandBox\\Queues\\${listFileName}" "${targetDirectory}" /SkipAll`;

  const payload: TeraCopyHandoffPayload = {
    handoffId: createId('TCP'),
    sessionId: params.sessionId,
    customerName: params.customerName,
    flashDrive: drive,
    targetDirectory,
    movieIds: [...params.movieIds],
    movieTitles: [...params.movieTitles],
    filePaths: [...params.filePaths],
    totalSizeGb: Number(params.totalSizeGb.toFixed(2)),
    teracopyCommand,
    sentAt: new Date().toISOString(),
    status: 'queued_in_sandbox',
  };

  return payload;
}
