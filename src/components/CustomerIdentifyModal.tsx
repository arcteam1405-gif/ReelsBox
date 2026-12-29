import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HardDrive,
  RefreshCw,
  Smartphone,
  Usb,
  UserRound,
} from 'lucide-react';
import { formatGigFa, formatNumberFa, toPersianDigits } from '../utils/formatFa';

export interface IdentifiedCustomerResult {
  customerKey: string;
  customerName: string;
  customerPhone: string;
  flashDrive: string;
  totalGb: number;
  freeGb: number;
  previouslyCopiedEpisodeIds: string[];
  method: 'flash' | 'lookup';
}

interface CustomerIdentifyModalProps {
  onIdentified: (result: IdentifiedCustomerResult) => void;
}

type IdentifyMode = 'choose' | 'flash' | 'lookup';

interface DetectedFlashOption {
  id: string;
  drive: string;
  label: string;
  ownerName?: string;
  phone: string;
  totalGb: number;
  freeGb: number;
  previouslyCopiedEpisodeIds: string[];
}

const DETECTED_FLASH_DRIVES: DetectedFlashOption[] = [
  {
    id: 'flash-arash-g',
    drive: 'G:',
    label: 'فلش آرش',
    ownerName: 'آرش',
    phone: '0912-345-6789',
    totalGb: 32,
    freeGb: 22.8,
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
  },
  {
    id: 'flash-new-h',
    drive: 'H:',
    label: 'فلش جدید (ثبت‌نشده)',
    phone: '0900-000-0000',
    totalGb: 64,
    freeGb: 54.2,
    previouslyCopiedEpisodeIds: [],
  },
];

const KNOWN_SUBSCRIBERS: Record<
  string,
  { name: string; phone: string; drive: string; totalGb: number; freeGb: number }
> = {
  '09123456789': {
    name: 'آرش',
    phone: '0912-345-6789',
    drive: 'G:',
    totalGb: 32,
    freeGb: 22.8,
  },
  '1042': {
    name: 'آرش',
    phone: '0912-345-6789',
    drive: 'G:',
    totalGb: 32,
    freeGb: 22.8,
  },
  '09121112233': {
    name: 'مریم',
    phone: '0912-111-2233',
    drive: 'G:',
    totalGb: 64,
    freeGb: 41.5,
  },
  '2020': {
    name: 'مریم',
    phone: '0912-111-2233',
    drive: 'G:',
    totalGb: 64,
    freeGb: 41.5,
  },
};

function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function CustomerIdentifyModal({ onIdentified }: CustomerIdentifyModalProps) {
  const [mode, setMode] = useState<IdentifyMode>('choose');

  // Flash Mode State
  const [isScanningFlash, setIsScanningFlash] = useState(false);
  const [selectedNewFlash, setSelectedNewFlash] = useState<DetectedFlashOption | null>(null);
  const [flashOwnerInput, setFlashOwnerInput] = useState('');

  // Lookup Mode State (Subscription code or Mobile number)
  const [identifierInput, setIdentifierInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [needsNewNameForCode, setNeedsNewNameForCode] = useState<string | null>(null);
  const [newSubscriberName, setNewSubscriberName] = useState('');

  // Brief celebratory confirmation state before transitioning out
  const [successGreeting, setSuccessGreeting] = useState<string | null>(null);

  // Trigger smooth scan animation whenever entering flash mode
  useEffect(() => {
    if (mode !== 'flash') return;
    setIsScanningFlash(true);
    setSelectedNewFlash(null);
    setFlashOwnerInput('');
    const timer = window.setTimeout(() => setIsScanningFlash(false), 680);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const finishWithGreeting = (result: IdentifiedCustomerResult) => {
    setSuccessGreeting(`سلام ${result.customerName}!`);
    window.setTimeout(() => {
      onIdentified(result);
    }, 520);
  };

  const handlePickFlashDrive = (flash: DetectedFlashOption) => {
    if (flash.ownerName) {
      finishWithGreeting({
        customerKey: `flash:${flash.drive}:${flash.ownerName}`,
        customerName: flash.ownerName,
        customerPhone: flash.phone,
        flashDrive: flash.drive,
        totalGb: flash.totalGb,
        freeGb: flash.freeGb,
        previouslyCopiedEpisodeIds: flash.previouslyCopiedEpisodeIds,
        method: 'flash',
      });
    } else {
      setSelectedNewFlash(flash);
    }
  };

  const handleConfirmNewFlash = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedNewFlash) return;
    const cleanName = flashOwnerInput.trim() || 'مهمان';
    finishWithGreeting({
      customerKey: `flash:${selectedNewFlash.drive}:${cleanName}`,
      customerName: cleanName,
      customerPhone: selectedNewFlash.phone,
      flashDrive: selectedNewFlash.drive,
      totalGb: selectedNewFlash.totalGb,
      freeGb: selectedNewFlash.freeGb,
      previouslyCopiedEpisodeIds: [],
      method: 'flash',
    });
  };

  const normalizedDigits = toEnglishDigits(identifierInput).replace(/\D/g, '');
  const looksLikeMobile = normalizedDigits.startsWith('09');

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);

    if (needsNewNameForCode) {
      const cleanName = newSubscriberName.trim();
      if (cleanName.length < 2) {
        setLookupError('اسمت رو بنویس (حداقل ۲ حرف)');
        return;
      }
      finishWithGreeting({
        customerKey: `sub:${needsNewNameForCode}`,
        customerName: cleanName,
        customerPhone: needsNewNameForCode,
        flashDrive: 'G:',
        totalGb: 32,
        freeGb: 24.0,
        previouslyCopiedEpisodeIds: [],
        method: 'lookup',
      });
      return;
    }

    if (normalizedDigits.length === 0) {
      setLookupError('شماره موبایل یا کد اشتراک رو وارد کن');
      return;
    }

    if (looksLikeMobile && normalizedDigits.length !== 11) {
      setLookupError('شماره موبایل باید ۱۱ رقم باشه (مثل 09123456789)');
      return;
    }

    if (!looksLikeMobile && normalizedDigits.length < 4) {
      setLookupError('کد اشتراک باید حداقل ۴ رقم باشه');
      return;
    }

    const known = KNOWN_SUBSCRIBERS[normalizedDigits];
    if (known) {
      finishWithGreeting({
        customerKey: `sub:${normalizedDigits}`,
        customerName: known.name,
        customerPhone: known.phone,
        flashDrive: known.drive,
        totalGb: known.totalGb,
        freeGb: known.freeGb,
        previouslyCopiedEpisodeIds:
          known.name === 'آرش' ? DETECTED_FLASH_DRIVES[0].previouslyCopiedEpisodeIds : [],
        method: 'lookup',
      });
      return;
    }

    // Valid new mobile/subscription code -> smoothly ask their first name
    setNeedsNewNameForCode(normalizedDigits);
  };

  return (
    <div className="vision-surface fixed inset-0 z-[80] h-dvh w-full overflow-y-auto cinema-scroll bg-[#07090e] text-white">
      {/* Subtle Ambient Cinema Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(16,232,138,0.12),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(10,132,255,0.10),transparent_50%)]"
      />

      <div className="relative flex min-h-full w-full flex-col items-center px-4 py-6 sm:px-6 sm:py-10">
        <div className="my-auto w-full max-w-xl">
          {/* Minimal Brand Bar */}
          <div className="mb-7 flex items-center justify-between gap-3">
            {mode !== 'choose' && !successGreeting ? (
              <button
                type="button"
                onClick={() => {
                  setMode('choose');
                  setLookupError(null);
                  setNeedsNewNameForCode(null);
                  setSelectedNewFlash(null);
                }}
                aria-label="بازگشت به انتخاب روش"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs sm:text-sm font-bold text-slate-100 transition-all hover:bg-white/15 active:scale-95 cursor-pointer"
              >
                <ArrowRight className="h-4 w-4 shrink-0" />
                <span>تغییر روش</span>
              </button>
            ) : (
              <span className="text-base font-black tracking-tight text-white">
                DOWNBOX
              </span>
            )}

            <span className="text-xs sm:text-sm font-normal text-white/50">
              ورود سریع
            </span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {successGreeting ? (
              <motion.div
                key="identify-success"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center justify-center rounded-3xl border border-emerald-400/35 bg-emerald-500/10 px-6 py-14 text-center backdrop-blur-xl"
              >
                <motion.div
                  initial={{ scale: 0.5, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[#10e88a] text-slate-950 shadow-[0_12px_36px_rgba(16,232,138,0.45)]"
                >
                  <CheckCircle2 className="h-9 w-9 stroke-[2.5]" />
                </motion.div>
                <h2 className="mt-5 text-2xl sm:text-3xl font-black text-white">
                  {successGreeting}
                </h2>
                <p className="mt-2 text-base font-semibold text-emerald-100">
                  چند لحظه...
                </p>
              </motion.div>
            ) : mode === 'choose' ? (
              <motion.div
                key="identify-choose"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="space-y-2 text-right">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white [text-wrap:balance]">
                    سلام! چطوری شروع کنیم؟
                  </h1>
                  <p className="text-sm sm:text-base font-normal leading-relaxed text-white/60">
                    یکی از این دو تا رو بزن:
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Option 1: USB Flash Drive */}
                  <motion.button
                    type="button"
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setMode('flash')}
                    className="group relative flex min-h-[150px] flex-col justify-between overflow-hidden rounded-3xl border border-white/20 bg-white/[0.06] p-6 text-right shadow-xl backdrop-blur-xl transition-colors hover:border-[#10e88a]/70 hover:bg-[#10e88a]/[0.1] cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#10e88a]/18 text-[#10e88a] ring-1 ring-[#10e88a]/40 transition-transform duration-300 group-hover:scale-110">
                        <Usb className="h-6 w-6" />
                      </span>
                      <ArrowLeft className="h-5 w-5 text-slate-200 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-[#10e88a]" />
                    </div>

                    <div className="mt-5">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white">با فلش</h2>
                      <p className="mt-1 text-sm font-normal text-white/55">
                        فلشتو وصل کن
                      </p>
                    </div>
                  </motion.button>

                  {/* Option 2: Subscription Number or Mobile Number */}
                  <motion.button
                    type="button"
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setMode('lookup')}
                    className="group relative flex min-h-[150px] flex-col justify-between overflow-hidden rounded-3xl border border-white/20 bg-white/[0.06] p-6 text-right shadow-xl backdrop-blur-xl transition-colors hover:border-[#38BDF8]/70 hover:bg-[#0A84FF]/[0.14] cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A84FF]/20 text-[#38BDF8] ring-1 ring-[#38BDF8]/40 transition-transform duration-300 group-hover:scale-110">
                        <Smartphone className="h-6 w-6" />
                      </span>
                      <ArrowLeft className="h-5 w-5 text-white/55 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-[#38BDF8]" />
                    </div>

                    <div className="mt-5">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                        موبایل یا کد اشتراک
                      </h2>
                      <p className="mt-1 text-sm font-normal text-white/55">
                        شمارتو بنویس
                      </p>
                    </div>
                  </motion.button>
                </div>
              </motion.div>
            ) : mode === 'flash' ? (
              <motion.div
                key="identify-flash"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    انتخاب فلش
                  </h1>
                  <p className="mt-1.5 text-sm sm:text-base font-medium text-slate-200">
                    {isScanningFlash
                      ? 'داریم دنبال فلش می‌گردیم...'
                      : 'رو فلش خودت بزن:'}
                  </p>
                </div>

                {isScanningFlash ? (
                  <div className="flex flex-col items-center justify-center rounded-3xl border border-white/15 bg-white/[0.05] px-6 py-12 text-center backdrop-blur-xl">
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.55], opacity: [0.55, 0] }}
                        transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
                        className="absolute inset-0 rounded-full border-2 border-[#10e88a]"
                      />
                      <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#10e88a]/20 text-[#10e88a] ring-1 ring-[#10e88a]/50">
                        <Usb className="h-8 w-8" />
                      </span>
                    </div>
                    <p className="mt-5 text-lg font-extrabold text-white">
                      در حال پیدا کردن فلش...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {DETECTED_FLASH_DRIVES.map((flash, index) => {
                      const isExpanded = selectedNewFlash?.id === flash.id;
                      return (
                        <motion.div
                          key={flash.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: index * 0.08,
                            duration: 0.24,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={`overflow-hidden rounded-2xl border transition-colors ${
                            isExpanded
                              ? 'border-[#10e88a]/70 bg-[#10e88a]/[0.1]'
                              : 'border-white/20 bg-white/[0.05] hover:border-[#10e88a]/60 hover:bg-white/[0.09]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handlePickFlashDrive(flash)}
                            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right cursor-pointer"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#10e88a]/18 text-[#10e88a] ring-1 ring-[#10e88a]/40">
                                <HardDrive className="h-5 w-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-lg font-bold text-white">
                                  {flash.label}
                                </p>
                                <p className="mt-0.5 text-sm font-normal text-white/55 tabular-nums">
                                  درایو {flash.drive} · {formatGigFa(flash.freeGb)} خالی از{' '}
                                  {formatNumberFa(flash.totalGb)} گیگ
                                </p>
                              </div>
                            </div>

                            <ArrowLeft className="h-5 w-5 shrink-0 text-white" />
                          </button>

                          <AnimatePresence>
                            {isExpanded && (
                              <motion.form
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.22 }}
                                onSubmit={handleConfirmNewFlash}
                                className="border-t border-white/15 px-5 pb-4 pt-3.5"
                              >
                                <label className="block text-sm font-extrabold text-white mb-2">
                                  اسمت چیه؟
                                </label>
                                <div className="flex flex-col gap-2.5 sm:flex-row">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={flashOwnerInput}
                                    onChange={(e) => setFlashOwnerInput(e.target.value)}
                                    placeholder="مثلاً علی"
                                    className="min-h-[50px] flex-1 rounded-xl border border-white/25 bg-[#0b0f18] px-4 text-base font-bold text-white placeholder:text-slate-300 focus:border-[#10e88a] focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    className="min-h-[50px] shrink-0 rounded-xl bg-[#10e88a] px-6 text-base font-black text-slate-950 transition-all hover:bg-[#34f59e] active:scale-95 cursor-pointer"
                                  >
                                    شروع
                                  </button>
                                </div>
                              </motion.form>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setIsScanningFlash(true);
                          setSelectedNewFlash(null);
                          window.setTimeout(() => setIsScanningFlash(false), 650);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-slate-200 transition-colors hover:text-white cursor-pointer"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>جستجوی دوباره فلش</span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.form
                key="identify-lookup"
                onSubmit={handleLookupSubmit}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-5"
              >
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    {needsNewNameForCode
                      ? 'اسمت چیه؟'
                      : 'شماره موبایل یا کد'}
                  </h1>
                  <p className="mt-1.5 text-sm sm:text-base font-normal text-white/60">
                    {needsNewNameForCode
                      ? `شماره ${toPersianDigits(needsNewNameForCode)} برات ثبت می‌شه.`
                      : 'شماره یا کد اشتراکتو بنویس:'}
                  </p>
                </div>

                {!needsNewNameForCode ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoFocus
                        dir="ltr"
                        value={identifierInput}
                        onChange={(e) => {
                          setIdentifierInput(e.target.value);
                          if (lookupError) setLookupError(null);
                        }}
                        placeholder="09123456789  یا  1042"
                        className={`min-h-[62px] w-full rounded-2xl border bg-[#0c111b] px-5 text-center text-xl sm:text-2xl font-bold tracking-wider text-white placeholder:text-sm sm:placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-white/40 focus:outline-none transition-colors tabular-nums ${
                          lookupError
                            ? 'border-rose-400/80 focus:border-rose-400'
                            : 'border-white/25 focus:border-[#38BDF8]'
                        }`}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs sm:text-sm font-normal text-white/55 px-1">
                      <span>
                        {normalizedDigits.length === 0
                          ? 'موبایل یا کد اشتراک'
                          : looksLikeMobile
                            ? 'شماره موبایل'
                            : 'کد اشتراک'}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          setIdentifierInput('1042');
                          setLookupError(null);
                        }}
                        className="font-medium text-[#38BDF8]/90 hover:underline cursor-pointer"
                      >
                        تست سریع (۱۰۴۲)
                      </button>
                    </div>
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <div className="relative flex items-center">
                      <UserRound className="pointer-events-none absolute right-4 h-5 w-5 text-slate-200" />
                      <input
                        type="text"
                        autoFocus
                        value={newSubscriberName}
                        onChange={(e) => {
                          setNewSubscriberName(e.target.value);
                          if (lookupError) setLookupError(null);
                        }}
                        placeholder="مثلاً سارا"
                        className="min-h-[62px] w-full rounded-2xl border border-white/25 bg-[#0c111b] pr-12 pl-4 text-lg font-extrabold text-white placeholder:text-base placeholder:font-medium placeholder:text-slate-300 focus:border-[#10e88a] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNeedsNewNameForCode(null);
                        setNewSubscriberName('');
                        setLookupError(null);
                      }}
                      className="text-sm font-bold text-slate-200 hover:text-white cursor-pointer"
                    >
                      تغییر شماره
                    </button>
                  </motion.div>
                )}

                <AnimatePresence>
                  {lookupError && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-sm sm:text-base font-extrabold text-rose-200"
                    >
                      {lookupError}
                    </motion.p>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0A84FF] px-6 py-4 text-base sm:text-lg font-black text-white shadow-[0_12px_32px_rgba(10,132,255,0.35)] transition-all hover:bg-[#2290ff] active:scale-[0.985] cursor-pointer"
                >
                  <span>{needsNewNameForCode ? 'شروع' : 'ادامه'}</span>
                  <ArrowLeft className="h-5 w-5 shrink-0" />
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
