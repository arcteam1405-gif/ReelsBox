import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Globe,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  AudioPreference,
  CountryPreference,
  CustomerProfileSettings,
  GenrePreference,
  VisionProfile,
} from '../types/movie';
import { toPersianDigits } from '../utils/formatFa';

interface FirstTimeSetupModalProps {
  customerName: string;
  onVisionPreview: (visions: VisionProfile[]) => void;
  onComplete: (settings: CustomerProfileSettings) => void;
}

const AUDIO_OPTIONS: Array<{
  id: Exclude<AudioPreference, 'any'>;
  labelFa: string;
  subFa: string;
}> = [
  { id: 'dubbed', labelFa: 'دوبله فارسی', subFa: 'صدای فارسی' },
  { id: 'subtitled', labelFa: 'زیرنویس فارسی', subFa: 'متن فارسی زیر فیلم' },
];

type SelectableGenre = 'action' | 'crime' | 'drama' | 'scifi' | 'comedy' | 'family';

const GENRE_OPTIONS: Array<{
  id: SelectableGenre;
  labelFa: string;
}> = [
  { id: 'action', labelFa: 'اکشن و هیجانی' },
  { id: 'crime', labelFa: 'پلیسی و معمایی' },
  { id: 'drama', labelFa: 'درام و اجتماعی' },
  { id: 'scifi', labelFa: 'علمی‌تخیلی و تاریخی' },
  { id: 'comedy', labelFa: 'کمدی و سرگرمی' },
  { id: 'family', labelFa: 'انیمیشن و خانوادگی' },
];

type SelectableCountry = Exclude<CountryPreference, 'all'>;

const COUNTRY_OPTIONS: Array<{
  id: SelectableCountry;
  labelFa: string;
}> = [
  { id: 'iran', labelFa: 'ایرانی' },
  { id: 'usa', labelFa: 'آمریکایی' },
  { id: 'turkey', labelFa: 'ترکی' },
  { id: 'europe', labelFa: 'اروپایی' },
  { id: 'asia', labelFa: 'کره‌ای و ژاپنی' },
  { id: 'india', labelFa: 'هندی' },
];

export function FirstTimeSetupModal({
  customerName,
  onVisionPreview,
  onComplete,
}: FirstTimeSetupModalProps) {
  const [step, setStep] = useState<number>(1);
  const [hasWeakVision, setHasWeakVision] = useState<boolean | null>(null);
  const [selectedAudios, setSelectedAudios] = useState<
    Array<Exclude<AudioPreference, 'any'>>
  >([]);
  const [selectedGenres, setSelectedGenres] = useState<SelectableGenre[]>([]);
  const [safeMode, setSafeMode] = useState<boolean>(false);
  const [selectedCountries, setSelectedCountries] = useState<SelectableCountry[]>([]);

  const handleSelectHealthyVision = () => {
    setHasWeakVision(false);
    onVisionPreview(['normal']);
    setStep(2);
  };

  const handleSelectWeakVision = () => {
    setHasWeakVision(true);
    onVisionPreview(['farsighted']);
    setStep(2);
  };

  const handleToggleAudio = (pref: Exclude<AudioPreference, 'any'>) => {
    setSelectedAudios((prev) =>
      prev.includes(pref) ? prev.filter((item) => item !== pref) : [...prev, pref]
    );
  };

  const handleToggleGenre = (genre: SelectableGenre) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((item) => item !== genre) : [...prev, genre]
    );
  };

  const handlePickAllGenres = () => {
    setSelectedGenres(GENRE_OPTIONS.map((g) => g.id));
    setStep(5);
  };

  const handlePickSafeMode = (isCensoredFamilySafe: boolean) => {
    setSafeMode(isCensoredFamilySafe);
    setStep(3);
  };

  const handleToggleCountry = (country: SelectableCountry) => {
    setSelectedCountries((prev) =>
      prev.includes(country) ? prev.filter((item) => item !== country) : [...prev, country]
    );
  };

  const finishWithCountries = (countriesToSave: CountryPreference[]) => {
    const visionList: VisionProfile[] = hasWeakVision ? ['farsighted'] : ['normal'];

    const audioPref: AudioPreference =
      selectedAudios.length === 2 || selectedAudios.length === 0
        ? 'any'
        : selectedAudios[0];

    const genreList: GenrePreference[] =
      selectedGenres.length === 0 || selectedGenres.length === GENRE_OPTIONS.length
        ? ['all']
        : selectedGenres;

    onComplete({
      completed: true,
      visionProfile: visionList[0],
      visionProfiles: visionList,
      audioPreference: audioPref,
      audioPreferences:
        selectedAudios.length === 2 || selectedAudios.length === 0
          ? ['any']
          : selectedAudios,
      genrePreference: genreList[0],
      genrePreferences: genreList,
      countryPreference: countriesToSave[0],
      countryPreferences: countriesToSave,
      safeMode,
      completedAt: new Date().toISOString(),
    });
  };

  const handleFinishSetup = () => {
    if (selectedCountries.length === 0) return;

    const countryList: CountryPreference[] =
      selectedCountries.length === COUNTRY_OPTIONS.length
        ? ['all']
        : selectedCountries;

    finishWithCountries(countryList);
  };

  const handlePickAllCountries = () => {
    finishWithCountries(['all']);
  };

  return (
    <div className="vision-surface fixed inset-0 z-[70] h-dvh w-full overflow-y-auto cinema-scroll bg-[#07090e] text-white">
      <div className="flex min-h-full w-full flex-col items-center px-4 py-6 sm:px-6 sm:py-10">
        <div className="my-auto w-full max-w-xl">
          {/* Top Minimal Onboarding Bar */}
          <div className="mb-6 sm:mb-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-base font-black tracking-tight text-white">
                DOWNBOX
              </span>
              <span className="text-sm font-normal text-white/60">
                سلام {customerName}
              </span>
            </div>

            <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-normal text-white/60 tabular-nums">
              {toPersianDigits(step)} از {toPersianDigits(5)}
            </span>
          </div>

          {/* 5-Step Progress Dots */}
          <div className="mb-8 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className={`h-1.5 rounded-full transition-colors duration-300 ${
                  index <= step ? 'bg-white' : 'bg-white/15'
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {step === 1 && (
              <motion.div
                key="onboarding-step-1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06] text-white">
                    <Eye className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    چشمات ضعیفه؟
                  </h1>
                  <p className="mt-2 text-sm sm:text-base font-normal leading-relaxed text-white/60">
                    بگو تا نوشته‌ها برات راحت‌تر شه.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleSelectHealthyVision}
                    className={`flex min-h-[72px] items-center justify-between rounded-2xl border px-5 py-4 text-right transition-all cursor-pointer ${
                      hasWeakVision === false
                        ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                        : 'border-white/20 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/[0.1]'
                    }`}
                  >
                    <span className="text-base sm:text-lg font-extrabold">نه، خوبه</span>
                    {hasWeakVision === false && (
                      <Check className="h-5 w-5 text-emerald-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSelectWeakVision}
                    className={`flex min-h-[72px] items-center justify-between rounded-2xl border px-5 py-4 text-right transition-all cursor-pointer ${
                      hasWeakVision === true
                        ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                        : 'border-white/20 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/[0.1]'
                    }`}
                  >
                    <span className="text-base sm:text-lg font-extrabold">آره، ضعیفه</span>
                    {hasWeakVision === true && (
                      <Check className="h-5 w-5 text-emerald-400" />
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="onboarding-step-2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06] text-white">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    سانسور شده یا بدون سانسور؟
                  </h1>
                  <p className="mt-1.5 text-sm sm:text-base font-normal text-white/60">
                    بگو با خانواده می‌بینی یا نسخه کامل و بدون سانسور می‌خوای.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => handlePickSafeMode(true)}
                    className="flex w-full flex-col items-start rounded-2xl border border-white/20 bg-white/[0.05] px-5 py-4 text-right transition-all hover:border-emerald-400/50 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    <span className="text-base sm:text-lg font-bold text-white">
                      با سانسور (مناسب خانواده)
                    </span>
                    <span className="mt-0.5 text-xs sm:text-sm font-normal text-white/55">
                      بدون صحنه‌های بزرگسال و مناسب جمع خانواده
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePickSafeMode(false)}
                    className="flex w-full flex-col items-start rounded-2xl border border-white/20 bg-white/[0.05] px-5 py-4 text-right transition-all hover:border-white/35 hover:bg-white/[0.1] cursor-pointer"
                  >
                    <span className="text-base sm:text-lg font-bold text-white">
                      بدون سانسور (نسخه کامل)
                    </span>
                    <span className="mt-0.5 text-xs sm:text-sm font-normal text-white/55">
                      پخش کامل همه فیلم‌ها و سریال‌ها بدون محدودیت
                    </span>
                  </button>
                </div>

                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex min-h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-xs sm:text-sm font-normal text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white/80 cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    <span>بازگشت</span>
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="onboarding-step-3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06] text-white">
                    <Volume2 className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    دوبله یا زیرنویس؟
                  </h1>
                  <p className="mt-1.5 text-sm font-normal text-emerald-300/75">
                    هر دو رو هم می‌تونی بزنی
                  </p>
                </div>

                <div className="space-y-3">
                  {AUDIO_OPTIONS.map((opt) => {
                    const selected = selectedAudios.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleAudio(opt.id)}
                        className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-right transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-400/65 bg-emerald-500/16 text-white'
                            : 'border-white/20 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/[0.1]'
                        }`}
                      >
                        <div>
                          <p className="text-base sm:text-lg font-bold">{opt.labelFa}</p>
                          <p className="mt-0.5 text-xs sm:text-sm font-normal text-white/55">
                            {opt.subFa}
                          </p>
                        </div>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            selected
                              ? 'border-emerald-400 bg-[#10e88a] text-slate-950'
                              : 'border-white/30 text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="flex min-h-[56px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-xs sm:text-sm font-normal text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white/80 cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    <span>بازگشت</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedAudios.length === 0}
                    onClick={() => setStep(4)}
                    className={`flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base sm:text-lg font-black transition-all ${
                      selectedAudios.length === 0
                        ? 'cursor-not-allowed bg-white/10 text-slate-300'
                        : 'cursor-pointer bg-[#10e88a] text-slate-950 shadow-[0_10px_28px_rgba(16,232,138,0.3)] hover:bg-[#34f59e] active:scale-[0.985]'
                    }`}
                  >
                    <span>بعدی</span>
                    <ArrowLeft className="h-5 w-5 shrink-0" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="onboarding-step-4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06] text-white">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    چه سبکی دوست داری؟
                  </h1>
                  <p className="mt-1.5 text-sm font-normal text-emerald-300/75">
                    چند تا هم می‌شه بزنی
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {GENRE_OPTIONS.map((opt) => {
                    const selected = selectedGenres.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleGenre(opt.id)}
                        className={`flex min-h-[62px] items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3.5 sm:px-5 sm:py-4 text-right transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-400/65 bg-emerald-500/16 text-white'
                            : 'border-white/20 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/[0.1]'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-extrabold leading-snug">
                          {opt.labelFa}
                        </span>
                        <span
                          className={`flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            selected
                              ? 'border-emerald-400 bg-[#10e88a] text-slate-950'
                              : 'border-white/30 text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handlePickAllGenres}
                    className="col-span-2 flex min-h-[56px] items-center justify-center rounded-2xl border border-white/20 bg-white/[0.07] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white transition-all hover:border-white/35 hover:bg-white/[0.12] cursor-pointer"
                  >
                    همه مدل دوست دارم
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="flex min-h-[56px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-xs sm:text-sm font-normal text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white/80 cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    <span>بازگشت</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedGenres.length === 0}
                    onClick={() => setStep(5)}
                    className={`flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base sm:text-lg font-black transition-all ${
                      selectedGenres.length === 0
                        ? 'cursor-not-allowed bg-white/10 text-slate-300'
                        : 'cursor-pointer bg-[#10e88a] text-slate-950 shadow-[0_10px_28px_rgba(16,232,138,0.3)] hover:bg-[#34f59e] active:scale-[0.985]'
                    }`}
                  >
                    <span>بعدی</span>
                    <ArrowLeft className="h-5 w-5 shrink-0" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div
                key="onboarding-step-5"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06] text-white">
                    <Globe className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    چه کشورهایی باشن؟
                  </h1>
                  <p className="mt-1.5 text-sm font-normal text-emerald-300/75">
                    چند تا هم می‌شه بزنی
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {COUNTRY_OPTIONS.map((opt) => {
                    const selected = selectedCountries.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleCountry(opt.id)}
                        className={`flex min-h-[62px] items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3.5 sm:px-5 sm:py-4 text-right transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-400/65 bg-emerald-500/16 text-white'
                            : 'border-white/20 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/[0.1]'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-extrabold leading-snug">
                          {opt.labelFa}
                        </span>
                        <span
                          className={`flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            selected
                              ? 'border-emerald-400 bg-[#10e88a] text-slate-950'
                              : 'border-white/30 text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handlePickAllCountries}
                    className="col-span-2 flex min-h-[56px] items-center justify-center rounded-2xl border border-white/20 bg-white/[0.07] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white transition-all hover:border-white/35 hover:bg-white/[0.12] cursor-pointer"
                  >
                    همه کشورها رو بیار
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="flex min-h-[58px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-xs sm:text-sm font-normal text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white/80 cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    <span>بازگشت</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedCountries.length === 0}
                    onClick={handleFinishSetup}
                    className={`flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base sm:text-lg font-black transition-all ${
                      selectedCountries.length === 0
                        ? 'cursor-not-allowed bg-white/10 text-slate-300'
                        : 'cursor-pointer bg-[#10e88a] text-slate-950 shadow-[0_12px_32px_rgba(16,232,138,0.35)] hover:bg-[#34f59e] active:scale-[0.985]'
                    }`}
                  >
                    <span>بعدی</span>
                    <ArrowLeft className="h-5 w-5 shrink-0" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
