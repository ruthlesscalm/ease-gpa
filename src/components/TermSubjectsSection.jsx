import { memo } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Item } from '@/components/ui/item';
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
  GRADE_TABLE,
  getSubjectSplitConfig,
  isMarkInvalid,
  parseMarkInput,
} from '@/lib/grading';

const EMPTY_SUBJECT_STATE = {};
const DEFAULT_FIELD = { value: '', isInvalid: false };
const MODULE_INDICES = [1, 2, 3, 4, 5];

const GRADE_COLORS = {
  O: 'border-tone-good/35 bg-tone-good/12 text-tone-good',
  'A+': 'border-tone-good/35 bg-tone-good/12 text-tone-good',
  A: 'border-tone-info/35 bg-tone-info/12 text-tone-info',
  'B+': 'border-tone-cyan/35 bg-tone-cyan/10 text-tone-cyan',
  B: 'border-tone-warn/35 bg-tone-warn/12 text-tone-warn',
  C: 'border-tone-orange/35 bg-tone-orange/12 text-tone-orange',
  P: 'border-border bg-muted/40 text-muted-foreground',
  F: 'border-tone-bad/35 bg-tone-bad/12 text-tone-bad',
};

function ModuleBreakdown({
  sseActual,
  perModule,
  numModules = 5,
  marksPerModule = 16,
  showMSEPrep = true,
}) {
  const minModules = Math.ceil(sseActual / marksPerModule);
  const indices = MODULE_INDICES.slice(0, numModules);
  const gridColsClass = numModules === 3 ? 'grid-cols-3' : 'grid-cols-5';

  return (
    <>
      <div className="flex items-center justify-between rounded-lg border border-tone-warn/30 bg-tone-warn/10 px-3 py-2 text-xs sm:text-[0.8125rem]">
        <span className="font-medium text-tone-warn">
          Min. Modules to Study
        </span>
        <span className="font-bold text-tone-warn">
          {minModules}{' '}
          <span className="font-normal opacity-75">of {numModules}</span>
        </span>
      </div>
      <div className={`grid ${gridColsClass} gap-1.5 pt-1`}>
        {indices.map((m) => {
          const isNeeded = m <= minModules;
          const isMSECovered = showMSEPrep && m <= 2;
          return (
            <div
              key={m}
              className={`flex flex-col items-center justify-center rounded-lg border px-1 py-2 text-center ${
                isNeeded
                  ? isMSECovered
                    ? 'border-primary/45 bg-primary/12'
                    : 'border-border bg-muted/40 dark:bg-field/70'
                  : 'border-border/50 bg-muted/20 opacity-50 dark:bg-field/35'
              }`}
            >
              <span
                className={`text-xs font-bold sm:text-[0.8125rem] ${
                  isNeeded ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                M{m}
              </span>
              <span
                className={`text-[0.6875rem] font-medium sm:text-xs ${
                  isNeeded ? 'text-foreground/90' : 'text-muted-foreground'
                }`}
              >
                {perModule}/{marksPerModule}
              </span>
              {isMSECovered && (
                <span className="mt-0.5 text-[0.625rem] leading-tight font-medium text-primary sm:text-[0.6875rem]">
                  MSE prep
                </span>
              )}
              {!isNeeded && (
                <span className="mt-0.5 text-[0.625rem] leading-tight text-muted-foreground sm:text-[0.6875rem]">
                  skip
                </span>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function GradeBadge({ grade, points, size = 'sm' }) {
  const colors = GRADE_COLORS[grade] || GRADE_COLORS.F;
  const sizeClasses =
    size === 'lg'
      ? 'px-3 py-1 text-sm font-bold'
      : 'px-2.5 py-0.5 text-xs font-semibold';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border ${colors} ${sizeClasses}`}
    >
      {grade}
      {points != null && <span className="opacity-70">({points})</span>}
    </span>
  );
}

const SubjectItem = memo(function SubjectItem({
  subject,
  subjectState,
  handleInputChange,
  getSplitOverrides,
  dataTour,
}) {
  const splitOverrides = getSplitOverrides ? getSplitOverrides(subject) : undefined;
  const { hasMethodSelector, canToggleSplit, mseScale, maxMSE, maxCIA, ciaScale } =
    getSubjectSplitConfig(subject, subjectState, splitOverrides);

  const mseData = subjectState.mse || DEFAULT_FIELD;
  const ciaData = subjectState.cia || DEFAULT_FIELD;
  const internalDirectData = subjectState.internalDirect || DEFAULT_FIELD;
  const activeMethod =
    hasMethodSelector && subjectState.method?.value === 'C' ? 'C' : 'A';

  const mseInvalid = isMarkInvalid(mseData.value, maxMSE);
  const ciaInvalid = isMarkInvalid(ciaData.value, maxCIA);
  const internalDirectInvalid = isMarkInvalid(internalDirectData.value, 60);

  const mseParsed = parseMarkInput(mseData.value);
  const mseNum = mseParsed.valid && mseParsed.value != null ? mseParsed.value : null;
  const normalizedMSE =
    mseNum !== null && mseNum >= 0 && !mseInvalid
      ? Math.round(((mseNum / (maxMSE || 40)) * mseScale) * 100) / 100
      : null;

  const isCIAScaled = maxCIA > 0 && ciaScale !== maxCIA;
  const ciaParsed = parseMarkInput(ciaData.value);
  const ciaNum = ciaParsed.valid && ciaParsed.value != null ? ciaParsed.value : null;
  const normalizedCIA =
    ciaNum !== null && ciaNum >= 0 && !ciaInvalid
      ? isCIAScaled
        ? Math.round(((ciaNum / maxCIA) * ciaScale) * 100) / 100
        : ciaNum
      : null;
  const ciaSummaryText = isCIAScaled
    ? `CIA (out of ${maxCIA} → ${ciaScale})`
    : `CIA (out of ${maxCIA})`;
  const maxInternalTotal = (subject.mse ? mseScale : 0) + ciaScale;

  return (
    <Item
      variant="outline"
      data-tour={dataTour}
      className="@container/card content-start scroll-mt-5 rounded-xl border-border/80 bg-card p-4 transition-colors duration-150 [contain:layout_style] hover:border-primary/45 sm:p-5 dark:border-border dark:bg-well"
    >
      {/* ── Compact Header ── */}
      <div className="flex w-full items-center justify-between gap-2.5 border-b border-border/60 pb-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-base font-bold tracking-wide text-primary">
            {subject.alias}
          </span>
          <span
            className="truncate text-sm font-medium text-muted-foreground"
            title={subject.name}
          >
            {subject.name}
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-transparent bg-muted/80 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground dark:border-border dark:bg-field">
          {subject.credits} cr
        </span>
      </div>

      {hasMethodSelector ? (
        <>
          {/* ── Input Method Selector (Separate MSE+CIA or Combined) ── */}
          <Field className="flex flex-col justify-between pt-1">
            <div className="mb-1.5 flex items-center justify-between">
              <FieldLabel
                htmlFor={`method-${subject.alias}`}
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Input Method
              </FieldLabel>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-muted/70 p-1">
              {[
                { id: 'A', label: 'MSE + CIA' },
                { id: 'C', label: 'Combined' },
              ].map((m) => {
                const active = activeMethod === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition-all duration-200 ${
                      active
                        ? 'bg-card font-semibold text-primary shadow-sm ring-1 ring-border/50'
                        : 'font-medium text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`method-${subject.alias}`}
                      checked={active}
                      onChange={() =>
                        handleInputChange(m.id, 'method', subject.alias, 1)
                      }
                      className="sr-only"
                    />
                    <span className="whitespace-nowrap">{m.label}</span>
                  </label>
                );
              })}
            </div>

            {activeMethod === 'A' ? (
              canToggleSplit ? (
                <div className="mt-2.5 flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    MSE &amp; CIA Weight Split
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { scale: 30, label: 'MSE → 30 · CIA /30' },
                      { scale: 20, label: 'MSE → 20 · CIA /40' },
                    ].map((opt) => {
                      const isSelected = mseScale === opt.scale;
                      return (
                        <button
                          key={opt.scale}
                          type="button"
                          onClick={() =>
                            handleInputChange(
                              String(opt.scale),
                              'mseScale',
                              subject.alias,
                              40,
                            )
                          }
                          className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? 'border-primary/55 bg-primary/12 font-semibold text-primary'
                              : 'border-input bg-field text-muted-foreground hover:border-field-hover hover:bg-muted/40 dark:hover:bg-field'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    MSE (out of {maxMSE || 40} → {mseScale}) + {ciaSummaryText}
                  </div>
                </div>
              ) : (
                <div className="mt-1.5 text-xs text-muted-foreground">
                  Separate: MSE (out of {maxMSE || 40} → {mseScale}) + {ciaSummaryText}
                </div>
              )
            ) : (
              <div className="mt-1.5 text-xs text-muted-foreground">
                Combined: Enter total internal marks directly out of 60
              </div>
            )}
          </Field>

          <FieldGroup className="grid basis-full grid-cols-1 gap-3.5 pt-1 @[620px]/card:grid-cols-2">
            {/* ── Separate Mode: MSE + CIA ── */}
            {activeMethod === 'A' && (
              <>
                <Field
                  data-invalid={mseInvalid}
                  className="flex min-w-0 flex-col rounded-xl border border-border/80 bg-muted/20 px-4 py-3 transition-all"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <FieldLabel
                      htmlFor={`mse-${subject.alias}`}
                      className="text-xs font-semibold text-foreground"
                    >
                      <span className="flex items-center gap-1.5">
                        MSE Marks
                        {mseInvalid && (
                          <span className="text-[11px] font-semibold text-destructive">
                            Invalid!
                          </span>
                        )}
                      </span>
                    </FieldLabel>
                    <span className="rounded border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                      Max {maxMSE}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <Input
                      id={`mse-${subject.alias}`}
                      type="text"
                      inputMode="text"
                      placeholder="0.0"
                      max={maxMSE}
                      min={0}
                      value={mseData.value}
                      className={`h-auto w-full border-0 bg-transparent px-0 pr-10 text-lg font-bold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none sm:text-xl ${
                        mseInvalid ? 'text-destructive' : 'text-foreground'
                      }`}
                      onChange={(e) =>
                        handleInputChange(e.target.value, 'mse', subject.alias, maxMSE)
                      }
                    />
                    <span className="pointer-events-none absolute right-0 text-xs font-semibold text-muted-foreground">
                      / {maxMSE}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
                    <span className="font-medium text-muted-foreground">Scaled (to {mseScale}):</span>
                    <span
                      className={`rounded px-2 py-0.5 font-bold ${
                        mseInvalid ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {normalizedMSE !== null ? normalizedMSE : '0'} / {mseScale}
                    </span>
                  </div>
                </Field>

                <Field
                  data-invalid={ciaInvalid}
                  className="flex min-w-0 flex-col rounded-xl border border-border/80 bg-muted/20 px-4 py-3 transition-all"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <FieldLabel
                      htmlFor={`cia-${subject.alias}`}
                      className="text-xs font-semibold text-foreground"
                    >
                      <span className="flex items-center gap-1.5">
                        CIA Marks
                        {ciaInvalid && (
                          <span className="text-[11px] font-semibold text-destructive">
                            Invalid!
                          </span>
                        )}
                      </span>
                    </FieldLabel>
                    <span className="rounded border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                      Max {maxCIA}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <Input
                      id={`cia-${subject.alias}`}
                      type="text"
                      inputMode="text"
                      placeholder="0.0 or 9+5+8"
                      max={maxCIA}
                      min={0}
                      value={ciaData.value}
                      className={`h-auto w-full border-0 bg-transparent px-0 pr-10 text-lg font-bold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none sm:text-xl ${
                        ciaInvalid ? 'text-destructive' : 'text-foreground'
                      }`}
                      onChange={(e) =>
                        handleInputChange(e.target.value, 'cia', subject.alias, maxCIA)
                      }
                    />
                    <span className="pointer-events-none absolute right-0 text-xs font-semibold text-muted-foreground">
                      / {maxCIA}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-col gap-1 border-t border-border/60 pt-2 text-xs">
                    {isCIAScaled && (
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-muted-foreground">
                          Scaled (to {ciaScale}):
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-bold ${
                            ciaInvalid
                              ? 'bg-destructive/10 text-destructive'
                              : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {normalizedCIA !== null ? normalizedCIA : '0'} / {ciaScale}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-muted-foreground">
                        Internal (MSE + CIA):
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-bold ${
                          ciaInvalid
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        {Math.round(((normalizedMSE || 0) + (normalizedCIA || 0)) * 100) / 100}{' '}
                        / {maxInternalTotal}
                      </span>
                    </div>
                  </div>
                </Field>
              </>
            )}

            {/* ── Combined Mode: Direct Total /60 ── */}
            {activeMethod === 'C' && (
              <Field
                data-invalid={internalDirectInvalid}
                className="col-span-full flex min-w-0 flex-col rounded-xl border border-border/80 bg-muted/20 px-4 py-3 transition-all"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <FieldLabel
                    htmlFor={`internal-direct-${subject.alias}`}
                    className="text-xs font-semibold text-foreground"
                  >
                    <span className="flex items-center gap-1.5">
                      Total Internal Marks
                      {internalDirectInvalid && (
                        <span className="text-[11px] font-semibold text-destructive">
                          Invalid!
                        </span>
                      )}
                    </span>
                  </FieldLabel>
                  <span className="rounded border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                    Max 60
                  </span>
                </div>
                <div className="relative flex items-center">
                  <Input
                    id={`internal-direct-${subject.alias}`}
                    type="text"
                    inputMode="text"
                    placeholder="0.0 or 9+5+8"
                    max={60}
                    min={0}
                    value={internalDirectData.value}
                    className={`h-auto w-full border-0 bg-transparent px-0 pr-10 text-lg font-bold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none sm:text-xl ${
                      internalDirectInvalid ? 'text-destructive' : 'text-foreground'
                    }`}
                    onChange={(e) =>
                      handleInputChange(e.target.value, 'internalDirect', subject.alias, 60)
                    }
                  />
                  <span className="pointer-events-none absolute right-0 text-xs font-semibold text-muted-foreground">
                    / 60
                  </span>
                </div>
                <div className="mt-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
                  Replaces separate MSE + CIA entry
                </div>
              </Field>
            )}
          </FieldGroup>
        </>
      ) : (
        /* ── Non-exam / direct-score subjects ── */
        <FieldGroup className="grid basis-full grid-cols-1 gap-3.5 pt-1 @[290px]/card:grid-cols-2">
          {subject.mse && (
            <Field
              data-invalid={mseInvalid}
              className="flex flex-col justify-between"
            >
              <div>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <FieldLabel
                    htmlFor={`mse-${subject.alias}`}
                    className="text-sm font-medium"
                  >
                    <span className="flex items-center gap-1.5">
                      MSE Marks
                      {mseInvalid && (
                        <span className="text-xs font-semibold text-destructive">
                          Invalid!
                        </span>
                      )}
                    </span>
                  </FieldLabel>
                  <span className="text-xs font-medium text-muted-foreground">
                    Out of {maxMSE} (→ {mseScale})
                  </span>
                </div>
                <Input
                  id={`mse-${subject.alias}`}
                  type="text"
                  inputMode="text"
                  placeholder={`Out of ${maxMSE} Marks`}
                  max={maxMSE}
                  min={0}
                  value={mseData.value}
                  className={
                    mseInvalid
                      ? 'h-10 border-destructive/50 text-sm ring-2 ring-destructive/20'
                      : 'h-10 text-sm'
                  }
                  onChange={(e) =>
                    handleInputChange(e.target.value, 'mse', subject.alias, maxMSE)
                  }
                />
                <div className="flex items-center justify-between pt-1.5 text-xs text-muted-foreground">
                  <span>Scaled (to {mseScale}):</span>
                  <span
                    className={`font-semibold ${
                      mseInvalid ? 'text-destructive' : 'text-primary'
                    }`}
                  >
                    {normalizedMSE !== null ? normalizedMSE : '0'}{' '}
                    <span className="font-normal opacity-70">/ {mseScale}</span>
                  </span>
                </div>
              </div>
            </Field>
          )}

          <Field
            data-invalid={ciaInvalid}
            className={
              subject.mse
                ? 'flex flex-col justify-between'
                : 'col-span-full flex flex-col justify-between'
            }
          >
            <div>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                <FieldLabel
                  htmlFor={`cia-${subject.alias}`}
                  className="text-sm font-medium"
                >
                  <span className="flex items-center gap-1.5">
                    CIA Marks
                    {ciaInvalid && (
                      <span className="text-xs font-semibold text-destructive">
                        Invalid!
                      </span>
                    )}
                  </span>
                </FieldLabel>
                <span className="text-xs font-medium text-muted-foreground">
                  {isCIAScaled ? `Out of ${maxCIA} (→ ${ciaScale})` : `Out of ${maxCIA}`}
                </span>
              </div>
              <Input
                id={`cia-${subject.alias}`}
                type="text"
                inputMode="text"
                placeholder={`Out of ${maxCIA} Marks`}
                max={maxCIA}
                min={0}
                value={ciaData.value}
                className={`h-10 text-sm ${
                  ciaInvalid
                    ? 'border-destructive/50 ring-2 ring-destructive/20'
                    : ''
                }`}
                onChange={(e) =>
                  handleInputChange(e.target.value, 'cia', subject.alias, maxCIA)
                }
              />
              <div className="flex items-center justify-between pt-1.5 text-xs text-muted-foreground">
                <span>{isCIAScaled ? `Scaled (to ${ciaScale}):` : 'Score:'}</span>
                <span
                  className={`font-semibold ${
                    ciaInvalid ? 'text-destructive' : 'text-primary'
                  }`}
                >
                  {normalizedCIA !== null ? normalizedCIA : '0'}{' '}
                  <span className="font-normal opacity-70">/ {ciaScale}</span>
                </span>
              </div>
            </div>
          </Field>
        </FieldGroup>
      )}
    </Item>
  );
});

const ExamSubjectResult = memo(function ExamSubjectResult({
  subject,
  internal,
  achievableGrades,
  targetGrade,
  sseInfo,
  onTargetChange,
  dataTour,
}) {
  const maxInternal = 60;

  return (
    <div
      data-tour={dataTour}
      className="scroll-mt-5 rounded-xl border border-border/80 bg-card p-4 transition-colors duration-150 [contain:layout_style] sm:p-5 dark:border-border dark:bg-well"
    >
      {/* Header */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary/12 text-xs font-bold text-primary">
            {subject.alias.slice(0, 2)}
          </span>
          <span className="text-base font-semibold">{subject.alias}</span>
          <span className="rounded-full border border-transparent bg-muted px-2 py-0.5 text-xs text-muted-foreground dark:border-border dark:bg-field">
            {subject.credits} cr
          </span>
        </div>
        {targetGrade && sseInfo && (
          <GradeBadge
            grade={targetGrade}
            points={GRADE_TABLE.find((g) => g.grade === targetGrade)?.points}
          />
        )}
      </div>

      {/* Internal marks */}
      <div className="mb-3.5 flex items-center justify-between rounded-lg border border-transparent bg-muted/60 px-3.5 py-2.5 dark:border-border/70 dark:bg-field/80">
        <span className="text-sm text-muted-foreground">Internal Marks</span>
        <span className="text-base font-semibold">
          {Math.round(internal * 100) / 100}{' '}
          <span className="font-normal text-muted-foreground">
            / {maxInternal}
          </span>
        </span>
      </div>

      {/* Target grade selector */}
      <div className="mb-3.5">
        <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
          Target Grade
        </label>
        <Select
          value={targetGrade || ''}
          onValueChange={(grade) => onTargetChange(subject.alias, grade)}
        >
          <SelectTrigger className="h-11 w-full text-sm" id={`target-${subject.alias}`}>
            <SelectValue placeholder="Select target grade" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel className="sr-only">Target Grades</SelectLabel>
              {achievableGrades.map((g) => (
                <SelectItem key={g.grade} value={g.grade}>
                  {g.grade} — {g.points} grade points (≥ {g.min} marks)
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {/* SSE breakdown */}
      {targetGrade && sseInfo && (
        <div className="space-y-2.5">
          {sseInfo.alreadyAchieved ? (
            <div className="flex items-center gap-2 rounded-lg bg-tone-good/12 px-3.5 py-2.5 text-sm text-tone-good">
              <CheckCircle className="h-4 w-4 shrink-0" />
              Already achieved — no SSE marks needed!
            </div>
          ) : !sseInfo.isPossible ? (
            <div className="flex items-center gap-2 rounded-lg bg-tone-bad/12 px-3.5 py-2.5 text-sm text-tone-bad">
              <XCircle className="h-4 w-4 shrink-0" />
              Not possible with current internal marks
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-transparent bg-muted/50 px-2.5 py-2.5 text-center dark:border-border/60 dark:bg-field/75">
                  <div className="text-xs text-muted-foreground">
                    Scaled down
                  </div>
                  <div className="text-base font-bold">
                    {sseInfo.sseScaled}
                    <span className="text-sm font-normal text-muted-foreground">
                      /40
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-transparent bg-muted/50 px-2.5 py-2.5 text-center dark:border-border/60 dark:bg-field/75">
                  <div className="text-xs text-muted-foreground">
                    Target Marks
                  </div>
                  <div className="text-base font-bold">
                    {sseInfo.sseActual}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{sseInfo.maxActual || 80}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-primary/35 bg-primary/12 px-2.5 py-2.5 text-center">
                  <div className="text-xs text-muted-foreground">
                    Per Module
                  </div>
                  <div className="text-base font-bold text-primary">
                    {sseInfo.perModule}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{sseInfo.marksPerModule || 16}
                    </span>
                  </div>
                </div>
              </div>

              <ModuleBreakdown
                sseActual={sseInfo.sseActual}
                perModule={sseInfo.perModule}
                numModules={sseInfo.numModules}
                marksPerModule={sseInfo.marksPerModule}
                showMSEPrep={subject.mse}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
});

const NonExamSubjectResult = memo(function NonExamSubjectResult({
  subject,
  totalMarks,
  grade,
  gradePoints,
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border/80 bg-card px-4 py-3.5 [contain:layout_style] dark:border-border dark:bg-well">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground dark:bg-field">
          {subject.alias.slice(0, 2)}
        </span>
        <span className="text-base font-medium">{subject.alias}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {subject.credits} cr
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">
          {Math.round(totalMarks * 100) / 100}/100
        </span>
        <GradeBadge grade={grade} points={gradePoints} />
      </div>
    </div>
  );
});

const TermSubjectsSection = memo(function TermSubjectsSection({
  subtitle,
  subjects,
  results,
  hasAnyMarks,
  marks,
  handleInputChange,
  onTargetChange,
  getSplitOverrides,
}) {
  return (
    <div className="@container/section flex w-full flex-col gap-6">
      <div id="tour-subjects" className="flex flex-col gap-6 scroll-mt-5">
        {/* Marks Header */}
        <div className="border-t border-border pt-5">
          <h3 className="text-base font-bold text-foreground sm:text-lg">
            Step 2 • Course Internals (MSE &amp; CIA)
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {/* Subject Cards Form */}
        <form className="grid w-full grid-cols-1 gap-4 @[740px]/section:grid-cols-2">
          {subjects.map((subject, index) => (
            <SubjectItem
              key={subject.alias}
              subject={subject}
              subjectState={marks[subject.alias] || EMPTY_SUBJECT_STATE}
              handleInputChange={handleInputChange}
              getSplitOverrides={getSplitOverrides}
              dataTour={index === 0 ? 'sample-subject' : undefined}
            />
          ))}
        </form>
      </div>

      {/* Target Grades Section */}
      {hasAnyMarks && (
        <div
          id="tour-targets"
          className="flex flex-col gap-4 border-t border-border pt-6 scroll-mt-5"
        >
          <div>
            <h3 className="text-base font-bold text-foreground sm:text-lg">
              Step 3 • Target Grades &amp; Exam Strategy
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Select target grades to calculate required semester end exam (SSE) marks and module study targets.
            </p>
          </div>

          {/* Exam subjects */}
          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Exam Subjects (SSE Required)
            </span>
            <div className="grid grid-cols-1 gap-4 @[740px]/section:grid-cols-2">
              {results
                .filter((r) => r.type === 'exam')
                .map((r, index) => (
                  <ExamSubjectResult
                    key={r.alias}
                    subject={r}
                    internal={r.internal}
                    achievableGrades={r.achievableGrades}
                    targetGrade={r.targetGrade}
                    sseInfo={r.sseInfo}
                    onTargetChange={onTargetChange}
                    dataTour={index === 0 ? 'sample-target' : undefined}
                  />
                ))}
            </div>
          </div>

          {/* Non-exam subjects */}
          {results.some(
            (r) =>
              r.type === 'non-exam' &&
              r.hasMarksEntered &&
              !r.hasInvalidMarks,
          ) && (
            <div className="flex flex-col gap-2.5 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Non-Exam Subjects
              </span>
              <div className="grid grid-cols-1 gap-3 @[740px]/section:grid-cols-2">
                {results
                  .filter((r) => r.type === 'non-exam')
                  .map((r) =>
                    r.hasMarksEntered && !r.hasInvalidMarks ? (
                      <NonExamSubjectResult
                        key={r.alias}
                        subject={r}
                        totalMarks={r.totalMarks}
                        grade={r.grade}
                        gradePoints={r.gradePoints}
                      />
                    ) : null,
                  )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default TermSubjectsSection;
