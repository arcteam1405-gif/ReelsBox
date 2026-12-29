import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Check,
  Clapperboard,
  Eye,
  Film,
  Info,
  ListChecks,
  Search,
  ThumbsDown,
  X,
} from 'lucide-react';
import { toPersianDigits } from '../utils/formatFa';

export type TourAccent = 'emerald' | 'slate' | 'rose' | 'sky' | 'amber';
export type TourIconKey =
  | 'feed'
  | 'slots'
  | 'add'
  | 'seen'
  | 'next'
  | 'info'
  | 'search'
  | 'queue';

export interface TourStepItem {
  id: string;
  selector: string | null;
  titleFa: string;
  descriptionFa: string;
  icon: TourIconKey;
  accent: TourAccent;
  shape?: 'pill' | 'rect';
}

interface SpotlightTourOverlayProps {
  isOpen: boolean;
  steps: TourStepItem[];
  onClose: () => void;
}

interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

type ArrowDirection = 'up' | 'down' | 'left' | 'right' | 'none';

const ACCENT_STYLES: Record<
  TourAccent,
  {
    badgeBg: string;
    ring: string;
    cardBorder: string;
    buttonBg: string;
    dotActive: string;
  }
> = {
  emerald: {
    badgeBg: 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40',
    ring: 'ring-[#10e88a]',
    cardBorder: 'border-emerald-400/35',
    buttonBg: 'bg-[#10e88a] text-slate-950 hover:bg-[#34f59e]',
    dotActive: 'bg-[#10e88a]',
  },
  slate: {
    badgeBg: 'bg-white/15 text-white ring-1 ring-white/25',
    ring: 'ring-white',
    cardBorder: 'border-white/25',
    buttonBg: 'bg-white text-slate-950 hover:bg-slate-200',
    dotActive: 'bg-white',
  },
  rose: {
    badgeBg: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40',
    ring: 'ring-rose-400',
    cardBorder: 'border-rose-400/35',
    buttonBg: 'bg-rose-500 text-white hover:bg-rose-400',
    dotActive: 'bg-rose-400',
  },
  sky: {
    badgeBg: 'bg-[#0A84FF]/20 text-sky-300 ring-1 ring-sky-400/40',
    ring: 'ring-sky-400',
    cardBorder: 'border-sky-400/35',
    buttonBg: 'bg-[#0A84FF] text-white hover:bg-[#2290ff]',
    dotActive: 'bg-[#0A84FF]',
  },
  amber: {
    badgeBg: 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40',
    ring: 'ring-amber-300',
    cardBorder: 'border-amber-400/35',
    buttonBg: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    dotActive: 'bg-amber-400',
  },
};

function renderStepIcon(icon: TourIconKey) {
  const cls = 'h-5 w-5 shrink-0 stroke-[2.4]';
  switch (icon) {
    case 'feed':
      return <Clapperboard className={cls} />;
    case 'slots':
      return <Film className={cls} />;
    case 'add':
      return <ArrowDownToLine className={cls} />;
    case 'seen':
      return <Eye className={cls} />;
    case 'next':
      return <ThumbsDown className={cls} />;
    case 'info':
      return <Info className={cls} />;
    case 'search':
      return <Search className={cls} />;
    case 'queue':
      return <ListChecks className={cls} />;
  }
}

export function SpotlightTourOverlay({
  isOpen,
  steps,
  onClose,
}: SpotlightTourOverlayProps) {
  const maskId = useId();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [cardSize, setCardSize] = useState<{ w: number; h: number }>({
    w: 320,
    h: 210,
  });
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  const activeStep = steps[stepIndex] ?? steps[0];

  const measureAll = useCallback(() => {
    if (!isOpen || !activeStep) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport({ w: vw, h: vh });

    if (cardRef.current) {
      const cW = cardRef.current.offsetWidth;
      const cH = cardRef.current.offsetHeight;
      if (cW > 0 && cH > 0) {
        setCardSize((prev) =>
          Math.abs(prev.w - cW) > 1 || Math.abs(prev.h - cH) > 1
            ? { w: cW, h: cH }
            : prev
        );
      }
    }

    if (!activeStep.selector) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(activeStep.selector);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const rect = el.getBoundingClientRect();
    const pad = 8;
    const left = Math.max(4, rect.left - pad);
    const top = Math.max(4, rect.top - pad);
    const width = Math.min(vw - 8, rect.width + pad * 2);
    const height = Math.min(vh - 8, rect.height + pad * 2);

    setTargetRect({
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
    });
  }, [isOpen, activeStep]);

  useLayoutEffect(() => {
    measureAll();
  }, [measureAll, stepIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const onResize = () => measureAll();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    const raf = window.requestAnimationFrame(measureAll);
    const timer = window.setTimeout(measureAll, 60);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [isOpen, measureAll]);

  const handleNext = useCallback(() => {
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      onClose();
    }
  }, [stepIndex, steps.length, onClose]);

  const handlePrev = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' || e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, handleNext, handlePrev]);

  if (!isOpen || !activeStep) return null;

  const isLastStep = stepIndex >= steps.length - 1;
  const accentStyle = ACCENT_STYLES[activeStep.accent];

  // Strict non-overlapping placement calculation using REAL measured cardSize
  const maxCardW = Math.min(340, viewport.w - 24);
  const cardW = Math.min(maxCardW, cardSize.w || maxCardW);
  const cardH = cardSize.h || 210;
  const margin = 12;
  const gap = 18;

  const placement: {
    cardLeft: number;
    cardTop: number;
    arrowDir: ArrowDirection;
    arrowOffset: number;
  } = (() => {
    if (!targetRect) {
      return {
        cardLeft: Math.max(margin, (viewport.w - maxCardW) / 2),
        cardTop: Math.max(margin, (viewport.h - cardH) / 2),
        arrowDir: 'none' as ArrowDirection,
        arrowOffset: 0,
      };
    }

    const targetCX = targetRect.left + targetRect.width / 2;
    const targetCY = targetRect.top + targetRect.height / 2;
    const isNarrowSideTarget = targetRect.width <= 140;

    const fitsBelow = targetRect.bottom + gap + cardH <= viewport.h - margin;
    const fitsAbove = targetRect.top - gap - cardH >= margin;
    const fitsRight = targetRect.right + gap + maxCardW <= viewport.w - margin;
    const fitsLeft = targetRect.left - gap - maxCardW >= margin;

    const makeRight = () => {
      const left = targetRect.right + gap;
      const top = Math.max(
        margin,
        Math.min(viewport.h - cardH - margin, targetCY - cardH / 2)
      );
      return {
        cardLeft: left,
        cardTop: top,
        arrowDir: 'left' as ArrowDirection,
        arrowOffset: Math.max(24, Math.min(cardH - 24, targetCY - top)),
      };
    };

    const makeLeft = () => {
      const left = targetRect.left - gap - maxCardW;
      const top = Math.max(
        margin,
        Math.min(viewport.h - cardH - margin, targetCY - cardH / 2)
      );
      return {
        cardLeft: left,
        cardTop: top,
        arrowDir: 'right' as ArrowDirection,
        arrowOffset: Math.max(24, Math.min(cardH - 24, targetCY - top)),
      };
    };

    const makeBelow = () => {
      const left = Math.max(
        margin,
        Math.min(viewport.w - maxCardW - margin, targetCX - maxCardW / 2)
      );
      const top = targetRect.bottom + gap;
      return {
        cardLeft: left,
        cardTop: top,
        arrowDir: 'up' as ArrowDirection,
        arrowOffset: Math.max(24, Math.min(cardW - 24, targetCX - left)),
      };
    };

    const makeAbove = () => {
      const left = Math.max(
        margin,
        Math.min(viewport.w - maxCardW - margin, targetCX - maxCardW / 2)
      );
      const top = targetRect.top - gap - cardH;
      return {
        cardLeft: left,
        cardTop: top,
        arrowDir: 'down' as ArrowDirection,
        arrowOffset: Math.max(24, Math.min(cardW - 24, targetCX - left)),
      };
    };

    if (isNarrowSideTarget && fitsRight) return makeRight();
    if (isNarrowSideTarget && fitsLeft) return makeLeft();
    if (fitsBelow) return makeBelow();
    if (fitsAbove) return makeAbove();
    if (fitsRight) return makeRight();
    if (fitsLeft) return makeLeft();

    const fallbackTop =
      targetCY > viewport.h / 2
        ? margin
        : Math.max(margin, viewport.h - cardH - margin);
    const fallbackLeft = Math.max(
      margin,
      Math.min(viewport.w - maxCardW - margin, targetCX - maxCardW / 2)
    );
    const fallbackArrow: ArrowDirection =
      targetCY > viewport.h / 2 ? 'down' : 'up';
    return {
      cardLeft: fallbackLeft,
      cardTop: fallbackTop,
      arrowDir: fallbackArrow,
      arrowOffset: Math.max(24, Math.min(cardW - 24, targetCX - fallbackLeft)),
    };
  })();

  const { cardLeft, cardTop, arrowDir, arrowOffset } = placement;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="آموزش مرحله به مرحله برنامه"
        className="fixed inset-0 z-[75] overflow-hidden"
      >
        {/* Crisp Full-Screen SVG Cutout Mask Backdrop */}
        <svg
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 h-full w-full cursor-pointer"
        >
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {targetRect && (
                <rect
                  x={targetRect.left}
                  y={targetRect.top}
                  width={targetRect.width}
                  height={targetRect.height}
                  rx={activeStep.shape === 'pill' ? 24 : 16}
                  ry={activeStep.shape === 'pill' ? 24 : 16}
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(4, 7, 13, 0.80)"
            mask={`url(#${maskId})`}
          />
        </svg>

        {/* Animated Crisp Spotlight Ring Around Target (Zero Dimming Inside Cutout) */}
        {targetRect && (
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              left: targetRect.left,
              top: targetRect.top,
              width: targetRect.width,
              height: targetRect.height,
            }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className={`pointer-events-none fixed z-10 ring-[2.5px] ${accentStyle.ring} shadow-[0_0_26px_rgba(255,255,255,0.35)] ${
              activeStep.shape === 'pill' ? 'rounded-3xl' : 'rounded-2xl'
            }`}
          />
        )}

        {/* Native Dark Cinema Floating Coach Card */}
        <motion.div
          ref={cardRef}
          key={activeStep.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{
            opacity: 1,
            scale: 1,
            left: cardLeft,
            top: cardTop,
            width: maxCardW,
          }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className={`fixed z-20 rounded-3xl border ${accentStyle.cardBorder} bg-[#111623]/98 p-4 sm:p-5 text-right text-white shadow-[0_24px_64px_rgba(0,0,0,0.88)] backdrop-blur-2xl`}
        >
          {/* Directional Pointer Caret Pointing Cleanly Toward Highlighted Button */}
          {arrowDir === 'up' && (
            <span
              aria-hidden="true"
              style={{ left: arrowOffset - 7 }}
              className={`absolute -top-2 h-4 w-4 rotate-45 border-l border-t ${accentStyle.cardBorder} bg-[#111623]`}
            />
          )}
          {arrowDir === 'down' && (
            <span
              aria-hidden="true"
              style={{ left: arrowOffset - 7 }}
              className={`absolute -bottom-2 h-4 w-4 rotate-45 border-b border-r ${accentStyle.cardBorder} bg-[#111623]`}
            />
          )}
          {arrowDir === 'left' && (
            <span
              aria-hidden="true"
              style={{ top: arrowOffset - 7 }}
              className={`absolute -left-2 h-4 w-4 rotate-45 border-b border-l ${accentStyle.cardBorder} bg-[#111623]`}
            />
          )}
          {arrowDir === 'right' && (
            <span
              aria-hidden="true"
              style={{ top: arrowOffset - 7 }}
              className={`absolute -right-2 h-4 w-4 rotate-45 border-r border-t ${accentStyle.cardBorder} bg-[#111623]`}
            />
          )}

          {/* Header: Matching Button Icon + Step Dots + Close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${accentStyle.badgeBg}`}
              >
                {renderStepIcon(activeStep.icon)}
              </span>

              <div className="flex items-center gap-1" aria-label={`مرحله ${toPersianDigits(stepIndex + 1)} از ${toPersianDigits(steps.length)}`}>
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`رفتن به مرحله ${toPersianDigits(idx + 1)}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === stepIndex
                        ? `w-5 ${accentStyle.dotActive}`
                        : idx < stepIndex
                          ? 'w-2 bg-white/45'
                          : 'w-2 bg-white/15 hover:bg-white/30'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="بستن آموزش"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-slate-300 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Crisp Title + Concise Spoken Explanation */}
          <h3 className="mt-3 text-lg sm:text-xl font-bold tracking-tight text-white">
            {activeStep.titleFa}
          </h3>
          <p className="mt-1.5 text-sm sm:text-base font-normal leading-relaxed text-white/75">
            {activeStep.descriptionFa}
          </p>

          {/* Bottom Controls */}
          <div className="mt-4 flex items-center justify-between gap-2 pt-1">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-normal text-white/75 transition-colors hover:bg-white/14 hover:text-white active:scale-95 cursor-pointer"
              >
                <ArrowRight className="h-4 w-4 shrink-0" />
                <span>قبلی</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 py-2 text-sm font-normal text-white/50 transition-colors hover:text-white cursor-pointer"
              >
                بستن
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm sm:text-base font-black shadow-sm transition-all active:scale-95 cursor-pointer ${accentStyle.buttonBg}`}
            >
              {isLastStep ? (
                <>
                  <Check className="h-4 w-4 shrink-0 stroke-[2.8]" />
                  <span>باشه</span>
                </>
              ) : (
                <>
                  <span>بعدی</span>
                  <ArrowLeft className="h-4 w-4 shrink-0 stroke-[2.5]" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
