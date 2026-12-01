import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Compass,
  HelpCircle,
  Palette,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const SPOTLIGHT_STEPS = [
  {
    id: 'setup',
    selectors: ['[data-tour="setup-fields"]', '#tour-setup'],
    prefer: 'bottom',
    pad: 8,
    title: '1. Term & Target CGPA',
    description:
      'Pick your semester & branch here. Optionally enter Current & Target CGPA (or slide the bar) to see what SGPA you need.',
    icon: Compass,
    accentClass: 'border-primary/30 bg-primary/12 text-primary',
  },
  {
    id: 'subjects',
    selectors: ['[data-tour="sample-subject"]', '#tour-subjects'],
    prefer: 'bottom',
    pad: 8,
    title: '2. Enter Internal Marks',
    description:
      'Add MSE & CIA marks per course. Type sums like 9+5+8+8 and the total is calculated for you—or switch a subject card to Combined (out of 60) if faculty gave one total.',
    icon: ClipboardList,
    accentClass: 'border-tone-info/30 bg-tone-info/12 text-tone-info',
  },
  {
    id: 'targets',
    selectors: ['[data-tour="sample-target"]', '#tour-targets'],
    prefer: 'bottom',
    pad: 8,
    title: '3. Target Grade & Modules',
    description:
      'Pick a goal grade (O to P) per exam subject to see the exact SSE exam marks and minimum modules needed for finals.',
    icon: Target,
    accentClass: 'border-tone-good/30 bg-tone-good/12 text-tone-good',
  },
  {
    id: 'prediction',
    selectors: ['#tour-prediction'],
    prefer: 'left',
    pad: 8,
    title: '4. Live SGPA Prediction',
    description:
      'Your predicted SGPA and per-subject grade breakdown update automatically right here as you edit.',
    icon: Sparkles,
    accentClass: 'border-tone-cyan/30 bg-tone-cyan/12 text-tone-cyan',
  },
  {
    id: 'themes',
    selectors: ['#theme-picker-trigger'],
    prefer: 'bottom',
    pad: 6,
    title: '5. Themes & Quick Replay',
    description:
      'Switch between 14 dark & light themes with hover preview anytime. Click ? next to it to replay this tour.',
    icon: Palette,
    accentClass: 'border-tone-warn/30 bg-tone-warn/12 text-tone-warn',
  },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function findTargetElement(selectors) {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return el;
    }
  }
  return null;
}

function computeTooltipPosition(rect, prefer, tooltipWidth, tooltipHeight) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const EDGE = 12;
  const GAP = 14;
  const w = tooltipWidth || 352;
  const h = tooltipHeight || 204;

  const centeredLeft = clamp(
    rect.left + rect.width / 2 - w / 2,
    EDGE,
    Math.max(EDGE, vw - w - EDGE),
  );
  const alignedTop = clamp(rect.top, EDGE, Math.max(EDGE, vh - h - EDGE));

  const candidates = {
    below:
      rect.bottom + GAP + h <= vh - EDGE
        ? { top: rect.bottom + GAP, left: centeredLeft }
        : null,
    above:
      rect.top - GAP - h >= EDGE
        ? { top: rect.top - GAP - h, left: centeredLeft }
        : null,
    left:
      rect.left - GAP - w >= EDGE
        ? { top: alignedTop, left: rect.left - GAP - w }
        : null,
    right:
      rect.right + GAP + w <= vw - EDGE
        ? { top: alignedTop, left: rect.right + GAP }
        : null,
  };

  const order =
    prefer === 'left'
      ? ['left', 'below', 'above', 'right']
      : prefer === 'above'
        ? ['above', 'below', 'left', 'right']
        : ['below', 'above', 'left', 'right'];

  for (const key of order) {
    if (candidates[key]) return candidates[key];
  }

  return {
    top: clamp(vh - h - 16, EDGE, Math.max(EDGE, vh - h - EDGE)),
    left: clamp((vw - w) / 2, EDGE, Math.max(EDGE, vw - w - EDGE)),
  };
}

function setStripStyle(el, top, left, width, height) {
  if (!el) return;
  el.style.top = `${top}px`;
  el.style.left = `${left}px`;
  el.style.width = `${Math.max(0, width)}px`;
  el.style.height = `${Math.max(0, height)}px`;
}

function SpotlightTourDialog({ onClose }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [ready, setReady] = useState(false);

  const topBackdropRef = useRef(null);
  const bottomBackdropRef = useRef(null);
  const leftBackdropRef = useRef(null);
  const rightBackdropRef = useRef(null);
  const frameRef = useRef(null);
  const tooltipRef = useRef(null);
  const rafRef = useRef(null);

  const currentStep = SPOTLIGHT_STEPS[stepIndex];
  const Icon = currentStep.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === SPOTLIGHT_STEPS.length - 1;

  // Imperatively sync 4 backdrop strips, frame outline, and floating card via refs
  // so scrolling triggers zero React re-renders and zero 9999px box-shadow repaints.
  const applyGeometry = useCallback(() => {
    const el = findTargetElement(currentStep.selectors);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tipEl = tooltipRef.current;
    const tipW = tipEl?.offsetWidth || 352;
    const tipH = tipEl?.offsetHeight || 204;

    if (!el) {
      setStripStyle(topBackdropRef.current, 0, 0, vw, vh);
      setStripStyle(bottomBackdropRef.current, vh, 0, vw, 0);
      setStripStyle(leftBackdropRef.current, 0, 0, 0, 0);
      setStripStyle(rightBackdropRef.current, 0, vw, 0, 0);
      if (frameRef.current) frameRef.current.style.opacity = '0';
      if (tipEl) {
        tipEl.style.top = `${Math.max(12, Math.round(vh / 2 - tipH / 2))}px`;
        tipEl.style.left = `${Math.max(12, Math.round(vw / 2 - tipW / 2))}px`;
      }
      setReady(true);
      return;
    }

    const r = el.getBoundingClientRect();
    const pad = currentStep.pad ?? 8;
    const x1 = Math.max(0, Math.round(r.left - pad));
    const y1 = Math.max(0, Math.round(r.top - pad));
    const x2 = Math.min(vw, Math.round(r.right + pad));
    const y2 = Math.min(vh, Math.round(r.bottom + pad));
    const holeW = Math.max(0, x2 - x1);
    const holeH = Math.max(0, y2 - y1);

    setStripStyle(topBackdropRef.current, 0, 0, vw, y1);
    setStripStyle(bottomBackdropRef.current, y2, 0, vw, vh - y2);
    setStripStyle(leftBackdropRef.current, y1, 0, x1, holeH);
    setStripStyle(rightBackdropRef.current, y1, x2, vw - x2, holeH);

    if (frameRef.current) {
      frameRef.current.style.opacity = '1';
      setStripStyle(frameRef.current, y1, x1, holeW, holeH);
    }

    if (tipEl) {
      const pos = computeTooltipPosition(r, currentStep.prefer, tipW, tipH);
      tipEl.style.top = `${Math.round(pos.top)}px`;
      tipEl.style.left = `${Math.round(pos.left)}px`;
    }

    setReady(true);
  }, [currentStep]);

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      applyGeometry();
    });
  }, [applyGeometry]);

  useEffect(() => {
    const el = findTargetElement(currentStep.selectors);
    if (el) {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.top < 20 || r.bottom > vh - 20) {
        const reduced = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches;
        el.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: r.height > vh * 0.65 ? 'start' : 'center',
        });
      }
    }

    scheduleMeasure();
    const settleId = window.setTimeout(scheduleMeasure, 50);
    return () => window.clearTimeout(settleId);
  }, [currentStep, scheduleMeasure]);

  useEffect(() => {
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure);
    return () => {
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [scheduleMeasure]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowRight') {
        setStepIndex((prev) =>
          prev < SPOTLIGHT_STEPS.length - 1 ? prev + 1 : prev,
        );
      } else if (event.key === 'ArrowLeft') {
        setStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 transition-opacity duration-150',
        ready ? 'opacity-100' : 'opacity-0',
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-dialog-title"
    >
      {/* 4 lightweight edge panels surrounding the spotlight cutout */}
      <div
        ref={topBackdropRef}
        onClick={onClose}
        className="fixed bg-black/62"
        aria-hidden="true"
      />
      <div
        ref={bottomBackdropRef}
        onClick={onClose}
        className="fixed bg-black/62"
        aria-hidden="true"
      />
      <div
        ref={leftBackdropRef}
        onClick={onClose}
        className="fixed bg-black/62"
        aria-hidden="true"
      />
      <div
        ref={rightBackdropRef}
        onClick={onClose}
        className="fixed bg-black/62"
        aria-hidden="true"
      />

      {/* Crisp static border frame (no width/height morph animation) */}
      <div
        ref={frameRef}
        aria-hidden="true"
        className="pointer-events-none fixed rounded-lg border-2 border-primary"
      />

      {/* Floating Tour Card */}
      <div
        ref={tooltipRef}
        onClick={(event) => event.stopPropagation()}
        className="fixed z-10 flex w-[calc(100vw-24px)] max-w-sm flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-xs font-bold tracking-tight text-foreground">
              Quick Tour
            </span>
            <span className="rounded-full border border-border bg-well px-2 py-0.5 text-[0.6875rem] font-semibold text-muted-foreground tabular-nums">
              {stepIndex + 1} / {SPOTLIGHT_STEPS.length}
            </span>
            <span className="rounded border border-border bg-field px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
              Sample preview
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick tour"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-field text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3.5 px-4 py-4">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                currentStep.accentClass,
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="tutorial-dialog-title"
                className="text-sm font-bold text-foreground sm:text-base"
              >
                {currentStep.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {currentStep.description}
              </p>
            </div>
          </div>

          <div
            className="flex items-center justify-center gap-1.5"
            role="tablist"
            aria-label="Tour steps"
          >
            {SPOTLIGHT_STEPS.map((step, index) => {
              const active = index === stepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to step ${index + 1}`}
                  onClick={() => setStepIndex(index)}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-colors',
                    active
                      ? 'w-5 bg-primary'
                      : 'w-1.5 bg-border hover:bg-muted-foreground/60',
                  )}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border bg-well/40 px-4 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
          >
            {isLast ? 'Close' : 'Skip'}
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => prev - 1)}
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-border bg-field px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-field-hover hover:bg-well"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span>Done</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => prev + 1)}
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Lightweight, zero-rerender interactive spotlight tour backed by transient sample data.
 */
export function TutorialModal({ open, onClose }) {
  if (!open) return null;
  return <SpotlightTourDialog onClose={onClose} />;
}
