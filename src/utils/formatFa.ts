import type { AgeRating, FeedbackAction, MediaKind } from '../types/movie';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function formatNumberFa(value: number): string {
  const fixed = Math.max(0, value).toFixed(1).replace(/\.0$/, '');
  return toPersianDigits(fixed);
}

export function formatGb(gb: number): string {
  const fixed = Math.max(0, gb).toFixed(1).replace(/\.0$/, '');
  return `${fixed} GB`;
}

export function formatGigFa(gb: number): string {
  return `${formatNumberFa(gb)} گیگ`;
}

export function formatDuration(minutes: number, kind: MediaKind): string {
  if (kind === 'series') {
    const hours = Math.floor(minutes / 60);
    return `${toPersianDigits(hours)} ساعت (فصل کامل)`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${toPersianDigits(m)} دقیقه`;
  if (m === 0) return `${toPersianDigits(h)} ساعت`;
  return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
}

export function isRestrictedRating(ageRating: AgeRating): boolean {
  return ageRating === 'R' || ageRating === '18+';
}

export function getFeedbackLabelFa(action: FeedbackAction): string {
  switch (action) {
    case 'like':
      return 'افزودن به فلش (پسندیده)';
    case 'dislike':
      return 'خوشم نیومد، بعدی';
    case 'seen_like':
      return 'دیدم · دوست داشتم';
    case 'seen_dislike':
      return 'دیدم · دوست نداشتم';
  }
}

export function formatTimeFa(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}
