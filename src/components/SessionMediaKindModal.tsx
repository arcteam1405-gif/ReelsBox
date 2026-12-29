import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Film } from 'lucide-react';
import type { MediaKindPreference } from '../types/movie';

interface SessionMediaKindModalProps {
  customerName: string;
  onSelect: (kind: MediaKindPreference) => void;
}

const KIND_OPTIONS: Array<{
  id: Exclude<MediaKindPreference, 'both'>;
  labelFa: string;
  subFa: string;
}> = [
  { id: 'movie', labelFa: 'سینمایی', subFa: 'یه داستان کامل' },
  { id: 'series', labelFa: 'سریال', subFa: 'قسمت به قسمت' },
];

export function SessionMediaKindModal({
  customerName,
  onSelect,
}: SessionMediaKindModalProps) {
  const [selectedKinds, setSelectedKinds] = useState<
    Array<Exclude<MediaKindPreference, 'both'>>
  >([]);

  const handleToggleKind = (kind: Exclude<MediaKindPreference, 'both'>) => {
    setSelectedKinds((prev) =>
      prev.includes(kind) ? prev.filter((item) => item !== kind) : [...prev, kind]
    );
  };

  const handleConfirm = () => {
    if (selectedKinds.length === 0) return;
    onSelect(selectedKinds.length === 2 ? 'both' : selectedKinds[0]);
  };

  return (
    <div className="vision-surface fixed inset-0 z-[70] h-dvh w-full overflow-y-auto cinema-scroll bg-[#07090e] text-white">
      <div className="flex min-h-full w-full flex-col items-center px-4 py-6 sm:px-6 sm:py-10">
        <div className="my-auto w-full max-w-xl">
          <div className="mb-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-base font-black tracking-tight text-white">
                DOWNBOX
              </span>
              <span className="text-sm font-normal text-white/60">
                سلام {customerName}
              </span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <div>
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06] text-white">
                <Film className="h-6 w-6" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                سینمایی یا سریال؟
              </h1>
              <p className="mt-1.5 text-sm font-normal text-emerald-300/75">
                هر دو رو هم می‌تونی بزنی
              </p>
            </div>

            <div className="space-y-3">
              {KIND_OPTIONS.map((opt) => {
                const selected = selectedKinds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToggleKind(opt.id)}
                    className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-right transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-400/65 bg-emerald-500/16 text-white'
                        : 'border-white/20 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/[0.1]'
                    }`}
                  >
                    <div>
                      <p className="text-base sm:text-lg font-bold text-white">
                        {opt.labelFa}
                      </p>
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

              <button
                type="button"
                onClick={() => onSelect('both')}
                className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border border-white/20 bg-white/[0.07] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white transition-all hover:border-white/35 hover:bg-white/[0.12] cursor-pointer"
              >
                هر دو رو بیار
              </button>
            </div>

            <button
              type="button"
              disabled={selectedKinds.length === 0}
              onClick={handleConfirm}
              className={`flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base sm:text-lg font-black transition-all ${
                selectedKinds.length === 0
                  ? 'cursor-not-allowed bg-white/10 text-slate-300'
                  : 'cursor-pointer bg-[#10e88a] text-slate-950 shadow-[0_12px_32px_rgba(16,232,138,0.35)] hover:bg-[#34f59e] active:scale-[0.985]'
              }`}
            >
              <span>بریم!</span>
              <ArrowLeft className="h-5 w-5 shrink-0" />
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
