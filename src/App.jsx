import FirstYear from '@/components/FirstYear';
import SecondYear from '@/components/secondyear/SecondYear';
import PredictionSidebar from '@/components/PredictionSidebar';
import {
  getFirstYearSubjects,
  getFirstYearSplitOverrides,
} from '@/components/firstYearData';
import { branches, getAvailableBranches, getSubjects } from '@/components/secondyear/data';
import { computeTermSummary, parseMarkInput } from '@/lib/grading';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
} from '@/components/ui/select';
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  memo,
} from 'react';
import { ThemePickerModal } from '@/components/ThemePickerModal';
import { TutorialModal } from '@/components/TutorialModal';
import { SAMPLE_TOUR_DATA } from '@/lib/tourSample';
import upiQrUrl from '@/assets/upi-qr.png?no-inline';
import { useTheme } from '@/context/ThemeContext';
import {
  Palette,
  GraduationCap,
  HelpCircle,
  RotateCcw,
  Coffee,
  X,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
  Sliders,
  Database,
} from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import DemoMenu from '@/components/DemoMenu';
import DevPopupIndicator from '@/components/DevPopupIndicator';
import { DEMO_TERM } from '@/components/demoScenarios';

const semesters = [
  '1st Sem',
  '2nd Sem',
  '3rd Sem',
  '4th Sem',
  '5th Sem',
  '6th Sem',
  '7th Sem',
  '8th Sem',
];

const SNAP_POINTS = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0];
const SNAP_THRESHOLD = 0.08;

const STORAGE_KEYS = {
  SEMESTER: 'ease-gpa-semester',
  CYCLE: 'ease-gpa-cycle',
  BRANCH: 'ease-gpa-branch',
  CURRENT_CGPA: 'ease-gpa-current-cgpa',
  TARGET_CGPA: 'ease-gpa-target-cgpa',
  MARKS: 'ease-gpa-marks',
  TARGET_GRADES: 'ease-gpa-target-grades',
  SUPPORT_LAST_SHOWN: 'ease-gpa-support-last-shown',
  SUPPORT_NEVER: 'ease-gpa-support-never',
  TUTORIAL_SEEN: 'ease-gpa-tutorial-seen',
};

const PRESERVED_RESET_KEYS = new Set([
  'ease-gpa-theme',
  STORAGE_KEYS.SUPPORT_LAST_SHOWN,
  STORAGE_KEYS.SUPPORT_NEVER,
  STORAGE_KEYS.TUTORIAL_SEEN,
]);

const AUTO_SUPPORT_DELAY_MS = 10_000;
const SUPPORT_QR_SRC = upiQrUrl;
const SUPPORT_UPI_ID = 'ruthlesscalm.dev@oksbi';

function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readStorageFlag(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function writeStorageFlag(key, value) {
  try {
    if (value == null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

function loadJSON(key, fallback = {}) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getStoragePrefix(semester, cycle, branch) {
  if (!semester) return '';
  const sem = Number(semester);
  const stream = sem <= 2 ? cycle : branch;
  return stream ? `${stream}-${semester}` : '';
}

// Shared by the auto-open timer and the dev indicator so both agree on why
// the support popup is or isn't scheduled.
function getPopupBlocker({
  allResultsComplete,
  supportNeverAuto,
  isSupportOpen,
  showThemePicker,
  showTutorial,
  showResetConfirm,
  alreadyShownToday,
}) {
  if (!allResultsComplete) return 'incomplete';
  if (supportNeverAuto) return 'opted-out';
  if (isSupportOpen) return 'open';
  if (showThemePicker) return 'theme-picker';
  if (showTutorial) return 'tutorial';
  if (showResetConfirm) return 'reset-confirm';
  if (alreadyShownToday) return 'shown-today';
  return null;
}

const AppHeader = memo(function AppHeader({
  showReset,
  showDemo,
  onApplyDemo,
  onRequestReset,
  onOpenTutorial,
  themeMeta,
  onOpenThemePicker,
}) {
  return (
    <header className="flex w-full items-center justify-between gap-2.5 border-b border-border pb-4 sm:gap-3">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 text-primary sm:h-12 sm:w-12 dark:bg-field">
          <GraduationCap className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              EaseGPA
            </span>
            <span className="hidden rounded border border-border bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground sm:inline-block">
              DSU
            </span>
          </div>
          <span className="mt-0.5 inline-block rounded border border-border bg-muted px-1.5 py-0.5 text-[0.6875rem] font-semibold leading-none text-muted-foreground sm:hidden">
            DSU
          </span>
          <p className="hidden truncate text-xs text-muted-foreground sm:block sm:text-sm">
            Engineering SGPA Calculator &amp; Exam Goal Planner
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {showDemo && <DemoMenu onApply={onApplyDemo} />}
        {showDemo && (
          <a
            href="/dev/subjects"
            aria-label="Open dev subject editor"
            title="Dev subject editor"
            className="flex h-9.5 w-9.5 cursor-pointer items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-primary sm:h-11 sm:w-11"
          >
            <Database className="h-4.5 w-4.5" aria-hidden="true" />
          </a>
        )}

        {showReset && (
          <button
            id="reset-all"
            type="button"
            onClick={onRequestReset}
            aria-label="Reset all inputs"
            title="Reset all inputs"
            className="flex h-9.5 w-9.5 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card text-sm font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive focus-visible:ring-2 focus-visible:ring-primary sm:h-11 sm:w-auto sm:px-3.5"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}

        <button
          id="open-tutorial"
          type="button"
          onClick={onOpenTutorial}
          aria-label="Open quick guide"
          title="Quick guide"
          className="flex h-9.5 w-9.5 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-field-hover hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary sm:h-11 sm:w-11"
        >
          <HelpCircle className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <button
          id="theme-picker-trigger"
          type="button"
          onClick={onOpenThemePicker}
          aria-label={`Change theme (current: ${themeMeta.label})`}
          title={`Theme: ${themeMeta.label}`}
          className="flex h-9.5 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-2 text-sm font-medium text-foreground transition-colors hover:border-field-hover hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary sm:h-11 sm:px-3"
        >
          <Palette className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="hidden max-w-[8.5rem] truncate sm:inline">
            {themeMeta.label}
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {themeMeta.swatches.slice(0, 3).map((hex, index) => (
              <span
                key={`${hex}-${index}`}
                className="h-2.5 w-2.5 rounded-full ring-1 ring-black/15 dark:ring-white/20"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
        </button>
      </div>
    </header>
  );
});

const AcademicSetupPanel = memo(function AcademicSetupPanel({
  selectedSemester,
  selectedCycle,
  selectedBranch,
  currentCgpa,
  targetCgpa,
  semNum,
  isFirstYear,
  isHigherSem,
  hasSelectedStream,
  reqSGPAInfo,
  onSemesterChange,
  onCycleChange,
  onBranchChange,
  onCurrentCgpaChange,
  onTargetCgpaChange,
  onSliderSnapChange,
  onSetTargetCgpa,
}) {
  return (
    <>
      <div
        id="tour-setup"
        data-tour="setup-fields"
        className="flex flex-col gap-6 scroll-mt-5"
      >
        <div className="border-b border-border pb-4">
        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Step 1 • Configuration
        </span>
        <h2 className="mt-0.5 text-lg font-bold text-foreground sm:text-xl">
          Academic Term &amp; Target CGPA
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select your current term, stream, and target cumulative score to calculate the required semester SGPA.
        </p>
      </div>

      {/* 4 Form Controls */}
      <div className="grid grid-cols-1 gap-4 @md/panel:grid-cols-2 @3xl/panel:grid-cols-4">
        {/* 1. Semester */}
        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor="semester-select"
            className="text-sm font-semibold text-foreground"
          >
            1. Semester
          </label>
          <Select value={selectedSemester} onValueChange={onSemesterChange}>
            <SelectTrigger
              className="h-11 w-full rounded-lg bg-background text-sm transition-colors"
              id="semester-select"
            >
              <SelectValue placeholder="Select semester" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel className="sr-only">Semesters</SelectLabel>
                {semesters.map((v) => (
                  <SelectItem value={v.slice(0, 1)} key={v.slice(0, 1)}>
                    {v}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">
            Current study term
          </span>
        </div>

        {/* 2. Cycle or Branch */}
        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor={
              isFirstYear
                ? 'cycle-select'
                : isHigherSem
                  ? 'branch-select'
                  : 'cycle-branch-disabled'
            }
            className="text-sm font-semibold text-foreground"
          >
            {isFirstYear ? '2. Cycle' : isHigherSem ? '2. Branch' : '2. Stream'}
          </label>

          {!selectedSemester ? (
            <Select disabled>
              <SelectTrigger
                className="h-11 w-full cursor-not-allowed rounded-lg bg-muted/40 text-sm opacity-60"
                id="cycle-branch-disabled"
              >
                <SelectValue placeholder="Select sem first" />
              </SelectTrigger>
            </Select>
          ) : isFirstYear ? (
            <Select value={selectedCycle} onValueChange={onCycleChange}>
              <SelectTrigger
                className="h-11 w-full rounded-lg bg-background text-sm transition-colors"
                id="cycle-select"
              >
                <SelectValue placeholder="Select cycle" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel className="sr-only">Cycles</SelectLabel>
                  <SelectItem value="physics">Physics Cycle</SelectItem>
                  <SelectItem value="chemistry">Chemistry Cycle</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          ) : (
            <Select value={selectedBranch} onValueChange={onBranchChange}>
              <SelectTrigger
                className="h-11 w-full rounded-lg bg-background text-sm transition-colors"
                id="branch-select"
              >
                <SelectValue placeholder="Select branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel className="sr-only">Branches</SelectLabel>
                  {branches.map((b) => (
                    <SelectItem value={b.value} key={b.value}>
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
          {(() => {
            if (isFirstYear) {
              return (
                <span className="text-xs text-muted-foreground">
                  Syllabus update in progress
                </span>
              );
            }
            if (!isHigherSem) {
              return (
                <span className="text-xs text-muted-foreground">
                  Requires semester selection
                </span>
              );
            }
            const available = getAvailableBranches(String(semNum));
            if (available.length === 0) {
              return (
                <span className="text-xs text-muted-foreground">
                  Updates coming soon
                </span>
              );
            }
            if (available.length < branches.length) {
              return (
                <span className="text-xs text-muted-foreground">
                  Some branches still updating
                </span>
              );
            }
            return null;
          })()}
        </div>

        {/* 3. Prior CGPA */}
        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor="current-cgpa"
            className="text-sm font-semibold text-foreground"
          >
            {semNum === 2 ? '3. 1st Sem CGPA' : '3. Current CGPA'}
          </label>

          {semNum === 1 ? (
            <div className="flex h-11 w-full items-center rounded-lg border border-dashed border-border bg-muted/30 px-3 text-sm text-muted-foreground dark:bg-field/60">
              Starting semester (N/A)
            </div>
          ) : (
            <input
              id="current-cgpa"
              type="text"
              inputMode="decimal"
              placeholder={semNum === 2 ? 'e.g. 8.20' : 'e.g. 8.15'}
              disabled={!selectedSemester}
              value={currentCgpa}
              onChange={onCurrentCgpaChange}
              className="h-11 w-full rounded-lg border border-input bg-field px-3 text-sm font-medium text-foreground transition-colors hover:border-field-hover focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            />
          )}
          <span className="text-xs text-muted-foreground">
            {semNum === 2
              ? 'Score from 1st semester'
              : isHigherSem
                ? `Cumulative score before sem ${semNum}`
                : semNum === 1
                  ? 'First semester baseline'
                  : 'Select semester first'}
          </span>
        </div>

        {/* 4. Target CGPA */}
        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor="target-cgpa"
            className="text-sm font-semibold text-foreground"
          >
            4. Target CGPA
          </label>

          <input
            id="target-cgpa"
            type="text"
            inputMode="decimal"
            placeholder="e.g. 8.50"
            disabled={!selectedSemester}
            value={targetCgpa}
            onChange={onTargetCgpaChange}
            className="h-11 w-full rounded-lg border border-input bg-field px-3 text-sm font-medium text-foreground transition-colors hover:border-field-hover focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
          <span className="text-xs text-muted-foreground">
            {selectedSemester
              ? `Target CGPA after sem ${selectedSemester}`
              : 'Select semester first'}
          </span>
        </div>
      </div>

      {/* ── Target CGPA Slider ── */}
      {selectedSemester && (
        <div className="rounded-lg border border-border bg-muted/30 p-4 sm:p-5 dark:bg-well">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-sm font-semibold">
            <span className="flex items-center gap-2 text-foreground">
              <Sliders className="h-4 w-4 text-primary" aria-hidden="true" />
              Adjust Target CGPA
            </span>
            <span className="rounded border border-border bg-field px-2.5 py-0.5 text-sm font-bold text-foreground">
              {targetCgpa && !isNaN(parseFloat(targetCgpa))
                ? `${parseFloat(targetCgpa).toFixed(2)} CGPA`
                : 'Slide or type'}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            <input
              type="range"
              min="5.0"
              max="10.0"
              step="0.01"
              aria-label="Target CGPA Slider"
              list="target-slider-ticks"
              value={
                targetCgpa && !isNaN(parseFloat(targetCgpa))
                  ? Math.max(5.0, Math.min(10.0, parseFloat(targetCgpa)))
                  : 7.5
              }
              onChange={onSliderSnapChange}
              className="gpa-slider m-0 block h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-muted dark:bg-field"
            />
            <datalist id="target-slider-ticks">
              {SNAP_POINTS.map((pt) => (
                <option key={pt} value={pt.toFixed(1)} label={pt.toFixed(1)} />
              ))}
            </datalist>
            <div className="relative h-5 w-full text-xs text-muted-foreground">
              {SNAP_POINTS.map((pt) => {
                const tick = pt.toFixed(1);
                const isHalfStep = pt % 1 !== 0;
                const isSelected =
                  targetCgpa &&
                  !isNaN(parseFloat(targetCgpa)) &&
                  Math.abs(parseFloat(targetCgpa) - pt) < 0.01;
                const ratio = (pt - 5) / 5;
                return (
                  <button
                    key={tick}
                    type="button"
                    onClick={() => onSetTargetCgpa(pt.toFixed(2))}
                    style={{ left: `calc(0.5rem + ${ratio} * (100% - 1rem))` }}
                    className={`absolute top-0 -translate-x-1/2 cursor-pointer whitespace-nowrap tabular-nums transition-colors hover:text-foreground ${
                      isHalfStep ? 'hidden sm:inline-block' : ''
                    } ${isSelected ? 'font-bold text-primary underline' : ''}`}
                  >
                    {tick}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      </div>

      {/* ── Required SGPA Roadmap Banner ── */}
      {reqSGPAInfo &&
        (() => {
          const isUnachievable =
            !reqSGPAInfo.achievable || reqSGPAInfo.requiredSGPA > 10;
          return (
            <div
              role="status"
              className={`flex flex-col justify-between gap-4 rounded-lg border p-4 transition-colors sm:p-5 md:flex-row md:items-center ${
                isUnachievable
                  ? 'border-tone-bad/40 bg-tone-bad/10 text-foreground'
                  : 'border-primary/35 bg-primary/8 text-foreground'
              }`}
            >
              <div className="flex items-start gap-3 text-left">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    isUnachievable
                      ? 'bg-destructive/20 text-destructive'
                      : 'bg-primary/20 text-primary'
                  }`}
                >
                  {isUnachievable ? (
                    <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold tracking-wider uppercase">
                      Required Semester SGPA
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-bold ${
                        isUnachievable
                          ? 'bg-destructive text-white'
                          : 'bg-tone-good/15 text-tone-good'
                      }`}
                    >
                      {isUnachievable ? 'Exceeds 10.0' : 'Achievable'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {reqSGPAInfo.explanation}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3.5 rounded-lg border border-border bg-card px-4 py-2.5 dark:bg-field">
                <div className="text-left">
                  <div className="text-xs font-semibold text-muted-foreground uppercase">
                    Target SGPA
                  </div>
                  <div
                    className={`text-2xl font-bold tracking-tight ${
                      isUnachievable ? 'text-destructive' : 'text-primary'
                    }`}
                  >
                    {reqSGPAInfo.requiredSGPA > 0
                      ? reqSGPAInfo.requiredSGPA.toFixed(2)
                      : 'Clear All'}
                  </div>
                </div>
                {reqSGPAInfo.maxPossibleCGPA != null && isUnachievable && (
                  <div className="border-l border-border pl-3.5 text-left">
                    <div className="text-xs font-semibold text-muted-foreground uppercase">
                      Max CGPA
                    </div>
                    <div className="text-base font-bold text-foreground">
                      {reqSGPAInfo.maxPossibleCGPA.toFixed(2)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

      {/* Guided Setup Message if stream not chosen */}
      {!isFirstYear && !hasSelectedStream && (
        <div
          id="tour-guided-box"
          className="flex items-center gap-3.5 rounded-lg border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground scroll-mt-5 sm:p-5 dark:bg-field/60"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground dark:bg-card">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <span className="font-semibold text-foreground">
              {!selectedSemester
                ? 'Select your semester above to begin.'
                : isHigherSem && !selectedBranch
                  ? 'Select your engineering branch above.'
                  : 'Complete configuration above to view course strategy.'}
            </span>
          </div>
        </div>
      )}
    </>
  );
});

const AppFooter = memo(function AppFooter({ onOpenSupport }) {
  return (
    <footer className="mt-auto flex flex-wrap items-center justify-center gap-6 border-t border-border pt-6 pb-4 text-sm text-muted-foreground">
      <a
        id="github-link"
        href="https://github.com/ruthlesscalm"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub profile of ruthlesscalm"
        className="flex items-center gap-2 transition-colors hover:text-foreground"
      >
        <svg
          className="h-4.5 w-4.5 fill-current"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
        </svg>
        <span>Pavan Gowda S R</span>
      </a>

      <a
        id="github-link-towards-that"
        href="https://github.com/towards-that"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub profile of towards-that"
        className="flex items-center gap-2 transition-colors hover:text-foreground"
      >
        <svg
          className="h-4.5 w-4.5 fill-current"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
        </svg>
        <span>Shreyas K N</span>
      </a>

      <button
        type="button"
        onClick={onOpenSupport}
        aria-label="Support the project creator"
        className="flex cursor-pointer items-center gap-2 transition-colors hover:text-foreground"
      >
        <Coffee className="h-4.5 w-4.5" aria-hidden="true" />
        <span>Support Project</span>
      </button>
    </footer>
  );
});

const App = () => {
  const [selectedSemester, setSelectedSemester] = useState(
    () => localStorage.getItem(STORAGE_KEYS.SEMESTER) || '',
  );
  const [selectedCycle, setSelectedCycle] = useState(() => {
    const sem = Number(localStorage.getItem(STORAGE_KEYS.SEMESTER) || 0);
    return sem > 0 && sem <= 2
      ? localStorage.getItem(STORAGE_KEYS.CYCLE) || ''
      : '';
  });
  const [selectedBranch, setSelectedBranch] = useState(() => {
    const sem = Number(localStorage.getItem(STORAGE_KEYS.SEMESTER) || 0);
    return sem > 2 ? localStorage.getItem(STORAGE_KEYS.BRANCH) || '' : '';
  });
  const [currentCgpa, setCurrentCgpa] = useState(
    () => localStorage.getItem(STORAGE_KEYS.CURRENT_CGPA) || '',
  );
  const [targetCgpa, setTargetCgpa] = useState(
    () => localStorage.getItem(STORAGE_KEYS.TARGET_CGPA) || '',
  );
  const [supportDialog, setSupportDialog] = useState(null);
  const [supportNeverAuto, setSupportNeverAuto] = useState(
    () => readStorageFlag(STORAGE_KEYS.SUPPORT_NEVER) === '1',
  );
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showTutorial, setShowTutorial] = useState(
    () => readStorageFlag(STORAGE_KEYS.TUTORIAL_SEEN) !== '1',
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const isSupportOpen = supportDialog !== null;
  const isAutoSupport = supportDialog === 'auto';
  const { themeMeta } = useTheme();
  const handleOpenThemePicker = useCallback(() => setShowThemePicker(true), []);
  const handleCloseThemePicker = useCallback(
    () => setShowThemePicker(false),
    [],
  );
  const handleOpenTutorial = useCallback(() => setShowTutorial(true), []);
  const handleCloseTutorial = useCallback(() => {
    writeStorageFlag(STORAGE_KEYS.TUTORIAL_SEEN, '1');
    setShowTutorial(false);
  }, []);
  const handleRequestReset = useCallback(() => setShowResetConfirm(true), []);
  const handleCancelReset = useCallback(() => setShowResetConfirm(false), []);

  const storagePrefix = getStoragePrefix(
    selectedSemester,
    selectedCycle,
    selectedBranch,
  );
  const marksKey = storagePrefix ? `${STORAGE_KEYS.MARKS}-${storagePrefix}` : '';
  const targetsKey = storagePrefix
    ? `${STORAGE_KEYS.TARGET_GRADES}-${storagePrefix}`
    : '';

  const [marks, setMarks] = useState(() =>
    marksKey ? loadJSON(marksKey) : {},
  );
  const [targetGrades, setTargetGrades] = useState(() =>
    targetsKey ? loadJSON(targetsKey) : {},
  );

  // Refs & debounced persistence so typing and slider drags never stall on storage I/O
  const marksSaveTimer = useRef(null);
  const targetsSaveTimer = useRef(null);
  const cgpaSaveTimer = useRef(null);
  const popupDeadlineRef = useRef(null);
  const latestTermRef = useRef({
    marksKey,
    targetsKey,
    marks,
    targetGrades,
  });

  useEffect(() => {
    latestTermRef.current = { marksKey, targetsKey, marks, targetGrades };
  }, [marksKey, targetsKey, marks, targetGrades]);

  const flushTermStorage = useCallback(() => {
    if (marksSaveTimer.current) {
      clearTimeout(marksSaveTimer.current);
      marksSaveTimer.current = null;
    }
    if (targetsSaveTimer.current) {
      clearTimeout(targetsSaveTimer.current);
      targetsSaveTimer.current = null;
    }
    const {
      marksKey: mk,
      targetsKey: tk,
      marks: m,
      targetGrades: tg,
    } = latestTermRef.current;
    if (mk) localStorage.setItem(mk, JSON.stringify(m));
    if (tk) localStorage.setItem(tk, JSON.stringify(tg));
  }, []);

  useEffect(() => {
    if (!marksKey) return;
    marksSaveTimer.current = setTimeout(() => {
      localStorage.setItem(marksKey, JSON.stringify(marks));
      marksSaveTimer.current = null;
    }, 250);
    return () => {
      if (marksSaveTimer.current) {
        clearTimeout(marksSaveTimer.current);
        marksSaveTimer.current = null;
      }
    };
  }, [marks, marksKey]);

  useEffect(() => {
    if (!targetsKey) return;
    targetsSaveTimer.current = setTimeout(() => {
      localStorage.setItem(targetsKey, JSON.stringify(targetGrades));
      targetsSaveTimer.current = null;
    }, 250);
    return () => {
      if (targetsSaveTimer.current) {
        clearTimeout(targetsSaveTimer.current);
        targetsSaveTimer.current = null;
      }
    };
  }, [targetGrades, targetsKey]);

  useEffect(() => {
    const onPageHide = () => flushTermStorage();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushTermStorage();
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushTermStorage();
    };
  }, [flushTermStorage]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SEMESTER, selectedSemester);
  }, [selectedSemester]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CYCLE, selectedCycle);
  }, [selectedCycle]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BRANCH, selectedBranch);
  }, [selectedBranch]);

  useEffect(() => {
    cgpaSaveTimer.current = setTimeout(() => {
      localStorage.setItem(STORAGE_KEYS.CURRENT_CGPA, currentCgpa);
      localStorage.setItem(STORAGE_KEYS.TARGET_CGPA, targetCgpa);
    }, 150);
    return () => {
      if (cgpaSaveTimer.current) clearTimeout(cgpaSaveTimer.current);
    };
  }, [currentCgpa, targetCgpa]);

  const handleCopyUPI = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  useEffect(() => {
    if (!showTutorial) return;
    writeStorageFlag(STORAGE_KEYS.TUTORIAL_SEEN, '1');
  }, [showTutorial]);

  useEffect(() => {
    if (!showResetConfirm) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowResetConfirm(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showResetConfirm]);

  useEffect(() => {
    if (!isSupportOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSupportDialog(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSupportOpen]);

  const handleCgpaInput = useCallback(
    (setter) => (e) => {
      const raw = e.target.value;
      if (raw === '') {
        setter('');
        return;
      }
      if (!/^\d*\.?\d*$/.test(raw)) return;
      const num = parseFloat(raw);
      if (!isNaN(num) && num > 10) {
        setter('10');
        return;
      }
      setter(raw);
    },
    [],
  );

  const handleCurrentCgpaChange = useMemo(
    () => handleCgpaInput(setCurrentCgpa),
    [handleCgpaInput],
  );
  const handleTargetCgpaChange = useMemo(
    () => handleCgpaInput(setTargetCgpa),
    [handleCgpaInput],
  );

  const handleSliderSnapChange = useCallback((e) => {
    const raw = parseFloat(e.target.value);
    if (isNaN(raw)) return;
    const snap = SNAP_POINTS.find((pt) => Math.abs(raw - pt) <= SNAP_THRESHOLD);
    const val = snap !== undefined ? snap : raw;
    setTargetCgpa(val.toFixed(2));
  }, []);

  const loadTermForSelection = useCallback(
    (nextSem, nextCycle, nextBranch) => {
      flushTermStorage();
      const nextPrefix = getStoragePrefix(nextSem, nextCycle, nextBranch);
      setMarks(nextPrefix ? loadJSON(`${STORAGE_KEYS.MARKS}-${nextPrefix}`) : {});
      setTargetGrades(
        nextPrefix
          ? loadJSON(`${STORAGE_KEYS.TARGET_GRADES}-${nextPrefix}`)
          : {},
      );
    },
    [flushTermStorage],
  );

  const handleSemesterChange = useCallback(
    (value) => {
      loadTermForSelection(value, '', '');
      setSelectedSemester(value);
      setSelectedCycle('');
      setSelectedBranch('');
      if (value === '1') {
        setCurrentCgpa('');
      }
    },
    [loadTermForSelection],
  );

  const handleCycleChange = useCallback(
    (value) => {
      loadTermForSelection(selectedSemester, value, '');
      setSelectedCycle(value);
    },
    [loadTermForSelection, selectedSemester],
  );

  const handleBranchChange = useCallback(
    (value) => {
      loadTermForSelection(selectedSemester, '', value);
      setSelectedBranch(value);
    },
    [loadTermForSelection, selectedSemester],
  );

  const handleReset = useCallback(() => {
    if (marksSaveTimer.current) {
      clearTimeout(marksSaveTimer.current);
      marksSaveTimer.current = null;
    }
    if (targetsSaveTimer.current) {
      clearTimeout(targetsSaveTimer.current);
      targetsSaveTimer.current = null;
    }
    setSelectedSemester('');
    setSelectedCycle('');
    setSelectedBranch('');
    setCurrentCgpa('');
    setTargetCgpa('');
    setMarks({});
    setTargetGrades({});
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ease-gpa-') && !PRESERVED_RESET_KEYS.has(key)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  }, []);

  // Dev-only helper: load a full scenario and reset the popup guards so the
  // auto support dialog can be exercised repeatedly without waiting a day.
  const applyDemoScenario = useCallback(
    (scenario) => {
      // Save any in-progress inputs before moving to a different term key.
      flushTermStorage();

      setSupportDialog(null);
      setShowThemePicker(false);
      setSupportNeverAuto(false);
      writeStorageFlag(STORAGE_KEYS.SUPPORT_LAST_SHOWN, null);
      writeStorageFlag(STORAGE_KEYS.SUPPORT_NEVER, null);

      if (scenario.popupBlock === 'opted-out') {
        writeStorageFlag(STORAGE_KEYS.SUPPORT_NEVER, '1');
        setSupportNeverAuto(true);
      } else if (scenario.popupBlock === 'shown-today') {
        writeStorageFlag(STORAGE_KEYS.SUPPORT_LAST_SHOWN, getTodayDateKey());
      }

      setSelectedSemester(DEMO_TERM.semester);
      setSelectedCycle('');
      setSelectedBranch(DEMO_TERM.branch);
      setCurrentCgpa(scenario.currentCgpa);
      setTargetCgpa(scenario.targetCgpa);
      setMarks(scenario.marks);
      setTargetGrades(scenario.targets);
    },
    [flushTermStorage],
  );

  const handleConfirmReset = useCallback(() => {
    handleReset();
    setShowResetConfirm(false);
  }, [handleReset]);

  const handleInputChange = useCallback((value, field, alias, max) => {
    const isMetaField = field === 'method' || field === 'mseScale';
    let isInvalid = false;
    if (!isMetaField && value !== '') {
      const parsed = parseMarkInput(value);
      isInvalid =
        !parsed.valid ||
        (parsed.value != null && (parsed.value > max || parsed.value < 0));
    }

    setMarks((prev) => {
      const currentSubject = prev[alias] || {};
      return {
        ...prev,
        [alias]: {
          ...currentSubject,
          [field]: { value, isInvalid },
        },
      };
    });
  }, []);

  const handleTargetGradeChange = useCallback((alias, grade) => {
    setTargetGrades((prev) => ({
      ...prev,
      [alias]: grade,
    }));
  }, []);

  const handleOpenSupport = useCallback(() => {
    writeStorageFlag(STORAGE_KEYS.SUPPORT_LAST_SHOWN, getTodayDateKey());
    setSupportDialog('manual');
  }, []);

  const handleCloseSupport = useCallback(() => {
    setSupportDialog(null);
  }, []);

  const handleToggleSupportNever = useCallback((e) => {
    const checked = e.target.checked;
    setSupportNeverAuto(checked);
    writeStorageFlag(STORAGE_KEYS.SUPPORT_NEVER, checked ? '1' : null);
  }, []);

  // Derive display values: temporarily showcase realistic sample data while the tour runs
  // without mutating user inputs or localStorage.
  const tourSample = showTutorial ? SAMPLE_TOUR_DATA : null;
  const viewSemester = tourSample ? tourSample.semester : selectedSemester;
  const viewCycle = tourSample ? tourSample.cycle : selectedCycle;
  const viewBranch = tourSample ? tourSample.branch : selectedBranch;
  const viewCurrentCgpa = tourSample ? tourSample.currentCgpa : currentCgpa;
  const viewTargetCgpa = tourSample ? tourSample.targetCgpa : targetCgpa;
  const viewMarks = tourSample ? tourSample.marks : marks;
  const viewTargetGrades = tourSample ? tourSample.targetGrades : targetGrades;
  const viewSemNum = viewSemester ? Number(viewSemester) : null;
  const viewIsFirstYear = viewSemNum !== null && viewSemNum <= 2;
  const viewIsHigherSem = viewSemNum !== null && viewSemNum > 2;

  // Calculate required SGPA based on current CGPA and target CGPA
  const reqSGPAInfo = useMemo(() => {
    if (!viewSemNum || !viewTargetCgpa) return null;
    const target = parseFloat(viewTargetCgpa);
    if (isNaN(target) || target <= 0 || target > 10) return null;

    if (viewSemNum === 1) {
      return {
        requiredSGPA: target,
        maxPossibleCGPA: 10,
        achievable: target <= 10,
        explanation: `In Semester 1, your SGPA is your starting CGPA. Aim for ${target.toFixed(2)} SGPA this semester.`,
      };
    }

    const current = parseFloat(viewCurrentCgpa);
    if (isNaN(current) || current < 0 || current > 10) return null;

    const required = viewSemNum * target - (viewSemNum - 1) * current;
    const maxPossible = ((viewSemNum - 1) * current + 10) / viewSemNum;
    const roundedReq = Math.round(required * 100) / 100;
    const roundedMax = Math.round(maxPossible * 100) / 100;

    let explanation;
    if (required > 10) {
      explanation = `Reaching a ${target.toFixed(2)} CGPA requires an SGPA of ${roundedReq.toFixed(2)} (exceeds the 10.00 scale). With a perfect 10.00 SGPA, your maximum possible CGPA this semester is ${roundedMax.toFixed(2)}.`;
    } else if (required <= 0) {
      explanation = `Your target CGPA of ${target.toFixed(2)} is secured as long as you clear all semester courses.`;
    } else if (viewSemNum === 2) {
      explanation = `With a 1st Sem CGPA of ${current.toFixed(2)}, you need an SGPA of ${roundedReq.toFixed(2)} in Semester 2 to achieve a cumulative ${target.toFixed(2)} CGPA.`;
    } else {
      explanation = `With a current CGPA of ${current.toFixed(2)}, you need an SGPA of ${roundedReq.toFixed(2)} in Semester ${viewSemNum} to achieve your cumulative ${target.toFixed(2)} CGPA goal.`;
    }

    return {
      requiredSGPA: roundedReq,
      maxPossibleCGPA: roundedMax,
      achievable: required <= 10,
      explanation,
    };
  }, [viewSemNum, viewTargetCgpa, viewCurrentCgpa]);

  const hasSelectedStream =
    (viewIsFirstYear &&
      (viewCycle === 'physics' || viewCycle === 'chemistry')) ||
    (viewIsHigherSem && Boolean(viewBranch));

  const activeSubjects = useMemo(() => {
    if (viewIsFirstYear) {
      return getFirstYearSubjects(viewCycle, viewSemester);
    }
    if (viewIsHigherSem && viewBranch) {
      return getSubjects(viewSemester, viewBranch);
    }
    return null;
  }, [viewIsFirstYear, viewIsHigherSem, viewCycle, viewBranch, viewSemester]);

  const calcData = useMemo(() => {
    return computeTermSummary({
      subjects: activeSubjects,
      marks: viewMarks,
      targetGrades: viewTargetGrades,
      isExamSubject: viewIsFirstYear
        ? (subject) => subject.credits >= 3
        : (subject) => Boolean(subject.sse),
      getSplitOverrides: viewIsFirstYear
        ? getFirstYearSplitOverrides
        : undefined,
    });
  }, [activeSubjects, viewMarks, viewTargetGrades, viewIsFirstYear]);

  // Prefetch the static UPI QR asset during idle time after initial load
  useEffect(() => {
    if (typeof window === 'undefined' || navigator.connection?.saveData) {
      return;
    }

    let idleId = null;
    let timerId = null;

    const prefetchQR = () => {
      const img = new Image();
      img.decoding = 'async';
      img.src = SUPPORT_QR_SRC;
    };

    const schedulePrefetch = () => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(prefetchQR, { timeout: 3000 });
      } else {
        timerId = window.setTimeout(prefetchQR, 1500);
      }
    };

    if (document.readyState === 'complete') {
      schedulePrefetch();
    } else {
      window.addEventListener('load', schedulePrefetch, { once: true });
    }

    return () => {
      window.removeEventListener('load', schedulePrefetch);
      if (idleId !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  // Open Support dialog automatically 10s after all marks and subject target grades are completed, max once/day unless opted out
  useEffect(() => {
    const blocker = getPopupBlocker({
      allResultsComplete: calcData.allResultsComplete,
      supportNeverAuto,
      isSupportOpen,
      showThemePicker,
      showTutorial,
      showResetConfirm,
      alreadyShownToday:
        readStorageFlag(STORAGE_KEYS.SUPPORT_LAST_SHOWN) === getTodayDateKey(),
    });

    if (blocker) {
      popupDeadlineRef.current = null;
      return;
    }

    popupDeadlineRef.current = Date.now() + AUTO_SUPPORT_DELAY_MS;
    const timerId = setTimeout(() => {
      writeStorageFlag(STORAGE_KEYS.SUPPORT_LAST_SHOWN, getTodayDateKey());
      setSupportDialog('auto');
    }, AUTO_SUPPORT_DELAY_MS);

    return () => clearTimeout(timerId);
  }, [
    calcData.allResultsComplete,
    supportNeverAuto,
    isSupportOpen,
    showThemePicker,
    showTutorial,
    showResetConfirm,
    marks,
    targetGrades,
    currentCgpa,
    targetCgpa,
    selectedSemester,
    selectedCycle,
    selectedBranch,
  ]);

  const showReset = Boolean(
    selectedSemester ||
      selectedCycle ||
      selectedBranch ||
      currentCgpa ||
      targetCgpa,
  );

  const popupBlocker = getPopupBlocker({
    allResultsComplete: calcData.allResultsComplete,
    supportNeverAuto,
    isSupportOpen,
    showThemePicker,
    showTutorial,
    showResetConfirm,
    alreadyShownToday:
      readStorageFlag(STORAGE_KEYS.SUPPORT_LAST_SHOWN) === getTodayDateKey(),
  });
  const popupDetail = !calcData.allMarksComplete && !calcData.allTargetsSelected
    ? 'marks & target grades'
    : !calcData.allMarksComplete
      ? 'marks'
      : 'target grades';

  return (
    <div className="relative min-h-[100dvh] bg-background text-foreground">
      <main
        inert={showTutorial || undefined}
        className="mx-auto flex min-h-[100dvh] w-full max-w-[1560px] flex-col gap-6 px-4 py-5 sm:gap-8 sm:px-6 sm:py-8 lg:px-8"
      >
        <AppHeader
          showReset={showReset}
          showDemo={import.meta.env.DEV}
          onApplyDemo={applyDemoScenario}
          onRequestReset={handleRequestReset}
          onOpenTutorial={handleOpenTutorial}
          themeMeta={themeMeta}
          onOpenThemePicker={handleOpenThemePicker}
        />

        {/* ── Main Workspace Grid ── */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_440px] 2xl:grid-cols-[minmax(0,1fr)_470px]">
          {/* Left Column: Setup & Subject Marks Strategy Form */}
          <div className="flex min-w-0 flex-col gap-6">
            <Card
              id="tour-workspace"
              className="@container/panel flex w-full flex-col gap-6 overflow-visible rounded-xl border border-border bg-card p-5 ring-0 shadow-xs scroll-mt-5 sm:p-7 dark:shadow-none"
            >
              <AcademicSetupPanel
                selectedSemester={viewSemester}
                selectedCycle={viewCycle}
                selectedBranch={viewBranch}
                currentCgpa={viewCurrentCgpa}
                targetCgpa={viewTargetCgpa}
                semNum={viewSemNum}
                isFirstYear={viewIsFirstYear}
                isHigherSem={viewIsHigherSem}
                hasSelectedStream={hasSelectedStream}
                reqSGPAInfo={reqSGPAInfo}
                onSemesterChange={handleSemesterChange}
                onCycleChange={handleCycleChange}
                onBranchChange={handleBranchChange}
                onCurrentCgpaChange={handleCurrentCgpaChange}
                onTargetCgpaChange={handleTargetCgpaChange}
                onSliderSnapChange={handleSliderSnapChange}
                onSetTargetCgpa={setTargetCgpa}
              />

              {viewIsFirstYear && (
                <FirstYear
                  selectedCycle={viewCycle}
                  selectedSemester={viewSemester}
                  subjects={activeSubjects}
                  results={calcData.results}
                  hasAnyMarks={calcData.hasAnyMarks}
                  marks={viewMarks}
                  handleInputChange={handleInputChange}
                  onTargetChange={handleTargetGradeChange}
                />
              )}

              {viewIsHigherSem && viewBranch && (
                <SecondYear
                  selectedBranch={viewBranch}
                  selectedSemester={viewSemester}
                  subjects={activeSubjects}
                  results={calcData.results}
                  hasAnyMarks={calcData.hasAnyMarks}
                  marks={viewMarks}
                  handleInputChange={handleInputChange}
                  onTargetChange={handleTargetGradeChange}
                />
              )}
            </Card>
          </div>

          {/* Right Column: Sticky Live SGPA Prediction Panel */}
          <div id="tour-prediction" className="min-w-0 scroll-mt-5 lg:sticky lg:top-6">
            <PredictionSidebar
              sgpa={calcData.sgpa}
              results={calcData.results}
              targetSGPA={reqSGPAInfo?.requiredSGPA}
            />
          </div>
        </div>

        <AppFooter onOpenSupport={handleOpenSupport} />
      </main>

      {/* ── Accessible Support Dialog ── */}
      {isSupportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={handleCloseSupport}
        >
          <div
            className="relative flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseSupport}
              className="absolute top-4 right-4 rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Close dialog"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-muted text-primary">
              <Coffee className="h-6 w-6" aria-hidden="true" />
            </div>

            <div className="text-center">
              <h2
                id="support-dialog-title"
                className="text-lg font-bold text-foreground"
              >
                Support EaseGPA
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                EaseGPA is an independent student utility built for DSU engineers. If it helped you save time during exams, contributions are appreciated!
              </p>
            </div>

            <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-border bg-muted/30 p-4 dark:bg-field">
              <div className="rounded-lg border border-border bg-white p-2">
                <img
                  src={SUPPORT_QR_SRC}
                  alt="UPI QR Code for EaseGPA"
                  width="180"
                  height="180"
                  decoding="async"
                  className="h-[180px] w-[180px]"
                />
              </div>
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Scan with any UPI App
              </p>
            </div>

            <div className="flex w-full items-center justify-between rounded-lg border border-border bg-field p-3">
              <div className="flex min-w-0 flex-col pr-2">
                <span className="text-xs font-medium text-muted-foreground">
                  UPI ID
                </span>
                <span className="truncate text-sm font-semibold text-foreground">
                  {SUPPORT_UPI_ID}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyUPI}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border bg-muted text-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Copy UPI ID"
              >
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            {isAutoSupport && (
              <label
                htmlFor="support-dont-show-again"
                className="flex w-full cursor-pointer items-center justify-center gap-2 pt-1 text-xs text-muted-foreground select-none hover:text-foreground"
              >
                <input
                  id="support-dont-show-again"
                  type="checkbox"
                  checked={supportNeverAuto}
                  onChange={handleToggleSupportNever}
                  className="h-3.5 w-3.5 cursor-pointer rounded border border-input accent-primary"
                />
                <span>Don&apos;t show this popup again</span>
              </label>
            )}
          </div>
        </div>
      )}

      <ThemePickerModal
        open={showThemePicker}
        onClose={handleCloseThemePicker}
      />

      {import.meta.env.DEV && (
        <DevPopupIndicator
          blocker={popupBlocker}
          deadlineRef={popupDeadlineRef}
          delayMs={AUTO_SUPPORT_DELAY_MS}
          detail={popupDetail}
          isAuto={isAutoSupport}
        />
      )}

      <TutorialModal open={showTutorial} onClose={handleCloseTutorial} />

      {/* ── Reset Confirmation Dialog ── */}
      {showResetConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={handleCancelReset}
        >
          <div
            className="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-lg sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2
                  id="reset-confirm-title"
                  className="text-base font-bold text-foreground"
                >
                  Reset all entered data?
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  This clears your selected semester, branch, CGPA values, and all saved marks &amp; target grades.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleCancelReset}
                autoFocus
                className="h-9 cursor-pointer rounded-lg border border-border bg-field px-3.5 text-sm font-medium text-foreground transition-colors hover:border-field-hover hover:bg-well focus-visible:ring-2 focus-visible:ring-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="h-9 cursor-pointer rounded-lg bg-destructive px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-destructive"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}

      <Analytics />
      <SpeedInsights />
    </div>
  );
};

export default App;
