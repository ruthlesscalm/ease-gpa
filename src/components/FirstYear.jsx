import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@/components/ui/item';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
} from '@/components/ui/select';
import { useState, useMemo, useEffect, memo } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import {
  GRADE_TABLE,
  getGradeFromMarks,
  hasSSE,
  getNonSSETotalFromInternal,
  getAchievableGrades,
  calculateSSENeeded,
  calculateSGPA,
  calculateCATTotal,
  getEffectiveInternal,
} from '@/lib/grading';

const physicsCycleSubjects = [
  {
    alias: 'IEEE',
    name: 'Introduction to electrical and electronics engineering',
    credits: 3,
    mse: true,
  },
  {
    alias: 'CPPS',
    name: 'C programming for problem solving',
    credits: 4,
    mse: true,
  },
  { alias: 'PHY', name: 'Physics for CS cluster', credits: 4, mse: true },
  {
    alias: 'SE',
    name: 'Introduction to Sustainable Engineering',
    credits: 2,
    mse: true,
  },
  { alias: 'BIO', name: 'Biology for Enginners', credits: 2, mse: false },
  {
    alias: 'CIPE',
    name: 'Constitution of india and professional ethics',
    credits: 1,
    mse: false,
  },
];
const chemistryCycleSubjects = [
  {
    alias: 'CHEM',
    name: 'Chemistry for CSE Cluster',
    credits: 4,
    mse: true,
  },
  {
    alias: 'EGDT',
    name: 'Engineering Graphis and Design Thiking',
    credits: 4,
    mse: false,
    sseConfig: { maxActual: 60, modules: 3 },
  },
  { alias: 'OOP', name: 'Object Oriented Programming', credits: 3, mse: true },
  { alias: 'TE', name: 'Technical English', credits: 2, mse: false },
  { alias: 'ES', name: 'Environmental Science', credits: 2, mse: false },
  {
    alias: 'KN',
    name: 'Kannada',
    credits: 1,
    mse: false,
  },
];

const commonSubjects = [
  {
    alias: 'LADE',
    name: 'Linear Algebra and Differential Equations',
    credits: 4,
    mse: true,
  },
  {
    alias: 'SMC',
    name: 'Single and Multivariate Calculus',
    credits: 4,
    mse: true,
  },
];

function checkCredits(subObj) {
  const credits = subObj.credits;
  if (credits === 4 || credits == 3) {
    if (subObj.alias === 'EGDT') {
      return {
        placeholder: 'Out of 60 Marks',
        maxCIAMarks: 60,
        maxMSEMarks: 0,
      };
    }
    return {
      placeholder: 'Out of 30 Marks',
      maxCIAMarks: 30,
      maxMSEMarks: 40,
    };
  } else if (credits === 1) {
    return {
      placeholder: 'Out of 50 Marks',
      maxCIAMarks: 50,
      maxMSEMarks: 0,
    };
  } else if (credits === 2) {
    if (subObj.alias === 'SE') {
      return {
        placeholder: 'Out of 70 Marks',
        maxCIAMarks: 70,
        maxMSEMarks: 40,
      };
    }
    return {
      placeholder: 'Out of 100 Marks',
      maxCIAMarks: 100,
      maxMSEMarks: 0,
    };
  }
}

// Stable default for empty field data (avoids new object on every render)
const DEFAULT_FIELD = { value: '', isInvalid: false };

// ── Module Breakdown (extracted from IIFE) ──
const MODULE_INDICES = [1, 2, 3, 4, 5];

function ModuleBreakdown({ sseActual, perModule, numModules = 5, marksPerModule = 16, showMSEPrep = true }) {
  const minModules = Math.ceil(sseActual / marksPerModule);
  const indices = MODULE_INDICES.slice(0, numModules);
  return (
    <>
      <div className="flex items-center justify-between rounded-lg border border-amber-600/20 bg-amber-500/10 px-3 py-1.5 text-xs">
        <span className="font-medium text-amber-800 dark:text-amber-300">
          Min. Modules to Study
        </span>
        <span className="font-bold text-amber-800 dark:text-amber-300">
          {minModules} <span className="font-normal opacity-70">of {numModules}</span>
        </span>
      </div>
      <div className="flex gap-1.5 pt-1">
        {indices.map((m) => {
          const isNeeded = m <= minModules;
          const isMSECovered = showMSEPrep && m <= 2;
          return (
            <div
              key={m}
              className={`flex flex-1 flex-col items-center rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                isNeeded
                  ? isMSECovered
                    ? 'border-primary/40 bg-primary/10'
                    : 'border-border bg-muted/40'
                  : 'border-border/40 bg-muted/20 opacity-50'
              }`}
            >
              <span
                className={`text-xs font-bold ${isNeeded ? 'text-foreground' : 'text-muted-foreground'}`}
              >
                M{m}
              </span>
              <span
                className={`text-[11px] font-medium ${isNeeded ? 'text-foreground/90' : 'text-muted-foreground'}`}
              >
                {perModule}/{marksPerModule}
              </span>
              {isMSECovered && (
                <span className="mt-0.5 text-[10px] font-medium text-primary">
                  MSE covered
                </span>
              )}
              {!isNeeded && (
                <span className="mt-0.5 text-[10px] text-muted-foreground">skip</span>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

// ── Grade badge color mapping (Semantic System) ──
const GRADE_COLORS = {
  O: 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  'A+': 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  A: 'border-primary/30 bg-primary/10 text-primary dark:text-primary',
  'B+': 'border-primary/30 bg-primary/10 text-primary dark:text-primary',
  B: 'border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  C: 'border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  P: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  F: 'border-destructive/30 bg-destructive/10 text-destructive',
};

function GradeBadge({ grade, points, size = 'sm' }) {
  const colors = GRADE_COLORS[grade] || GRADE_COLORS.F;
  const sizeClasses =
    size === 'lg'
      ? 'px-2.5 py-1 text-xs font-bold'
      : 'px-2 py-0.5 text-[11px] font-semibold';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border ${colors} ${sizeClasses}`}
    >
      {grade}
      {points != null && <span className="opacity-70">({points})</span>}
    </span>
  );
}

// ── Subject Input Item (First Year) ──
const SubjectItem = memo(function SubjectItem({
  subject,
  subjectState = {},
  handleInputChange,
}) {
  const creditInfo = checkCredits(subject);
  const maxMSE = creditInfo?.maxMSEMarks ?? 0;
  const maxCIA = creditInfo?.maxCIAMarks ?? 30;
  // Standard "out of 60" subjects: MSE out of 40 + CIA out of 30
  const isStandard = subject.mse && maxCIA === 30;

  const mseData = subjectState.mse || DEFAULT_FIELD;
  const ciaData = subjectState.cia || DEFAULT_FIELD;
  const practicalData = subjectState.practical || DEFAULT_FIELD;
  const catData = subjectState.cat || DEFAULT_FIELD;
  const internalDirectData = subjectState.internalDirect || DEFAULT_FIELD;
  const seeData = subjectState.see || DEFAULT_FIELD;
  const method = subjectState.method?.value || 'A';
  // Non-practical subjects only offer A (MSE + CIA) and C (direct total).
  // Practical subjects also get B (MSE + CAT + Practical).
  const isPractical = subject.practical === true;
  const methods = isPractical ? ['A', 'B', 'C'] : ['A', 'C'];
  const activeMethod = methods.includes(method) ? method : 'A';

  const mseNum = parseFloat(mseData.value);
  // Method A scales MSE /40 → 30; method B scales /40 → 20
  const mseScale = activeMethod === 'B' ? 20 : 30;
  const normalizedMSE =
    !isNaN(mseNum) && mseNum >= 0 && !mseData.isInvalid
      ? Math.round(((mseNum / 40) * mseScale) * 100) / 100
      : null;

  const ciaNum = parseFloat(ciaData.value);
  // Method B: Practical (20) + CAT (20) = 40
  const ciaFromBC =
    (parseFloat(practicalData.value) || 0) + (parseFloat(catData.value) || 0);

  return (
    <Item
      variant="outline"
      className="rounded-xl border-border/60 p-3.5 transition-colors duration-200 hover:border-primary/20"
    >
      {/* ── Compact Header (Single Line) ── */}
      <div className="flex w-full items-center justify-between gap-2 border-b border-border/40 pb-2.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-sm font-bold tracking-wide text-primary">
            {subject.alias}
          </span>
          <span
            className="truncate text-xs font-medium text-muted-foreground"
            title={subject.name}
          >
            {subject.name}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-muted/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
          {subject.credits} cr
        </span>
      </div>

      {isStandard ? (
        <>
          {/* ── Input Method Selector (A / B / C) ── */}
          <Field className="flex flex-col justify-between pt-1">
            <div className="mb-1.5 flex items-center justify-between">
              <FieldLabel
                htmlFor={`method-${subject.alias}`}
                className="text-xs font-medium"
              >
                <span className="flex items-center gap-1.5">Input Method</span>
              </FieldLabel>
            </div>
            <div className="flex gap-2">
              {methods.map((m) => (
                <label
                  key={m}
                  className={`flex flex-1 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    activeMethod === m
                      ? 'border-primary/50 bg-primary/10'
                      : 'border-input bg-background'
                  }`}
                  onClick={() =>
                    handleInputChange(m, 'method', subject.alias, 1)
                  }
                >
                  <input
                    type="radio"
                    checked={activeMethod === m}
                    readOnly
                    className="h-3 w-3 text-primary"
                  />
                  <span
                    className={
                      activeMethod === m ? 'font-semibold text-primary' : 'text-muted-foreground'
                    }
                  >
                    {m}
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-1.5 text-[10px] text-muted-foreground">
              {activeMethod === 'A' && 'MSE (out of 40 → 30) + CIA (out of 30)'}
              {activeMethod === 'B' && 'MSE (out of 40 → 20) + CAT (out of 20) + Practical (out of 20)'}
              {activeMethod === 'C' && 'Enter total internal marks directly out of 60'}
            </div>
          </Field>

          <FieldGroup className="grid basis-full grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
            {/* ── MSE Section (Methods A & B) ── */}
            {activeMethod !== 'C' && (
              <Field
                data-invalid={mseData.isInvalid}
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <FieldLabel
                      htmlFor={`mse-${subject.alias}`}
                      className="text-xs font-medium"
                    >
                      <span className="flex items-center gap-1.5">
                        MSE Marks
                        {mseData.isInvalid && (
                          <span className="text-[10px] font-semibold text-destructive">
                            Invalid!
                          </span>
                        )}
                      </span>
                    </FieldLabel>
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Out of 40 (→ {mseScale})
                    </span>
                  </div>
                  <Input
                    id={`mse-${subject.alias}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="Out of 40 Marks"
                    max={maxMSE}
                    min={0}
                    value={mseData.value}
                    className={
                      mseData.isInvalid
                        ? 'h-8 text-xs border-destructive/50 ring-2 ring-destructive/20'
                        : 'h-8 text-xs'
                    }
                    onChange={(e) =>
                      handleInputChange(e.target.value, 'mse', subject.alias, maxMSE)
                    }
                  />
                  <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                    <span>Scaled (to {mseScale}):</span>
                    <span
                      className={`font-semibold ${
                        mseData.isInvalid ? 'text-destructive' : 'text-primary'
                      }`}
                    >
                      {normalizedMSE !== null ? normalizedMSE : '0'}{' '}
                      <span className="font-normal opacity-70">/ {mseScale}</span>
                    </span>
                  </div>
                </div>
              </Field>
            )}

            {/* ── Method A: CIA /30 ── */}
            {activeMethod === 'A' && (
              <Field
                data-invalid={ciaData.isInvalid}
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <FieldLabel
                      htmlFor={`cia-${subject.alias}`}
                      className="text-xs font-medium"
                    >
                      <span className="flex items-center gap-1.5">
                        CIA Marks
                        {ciaData.isInvalid && (
                          <span className="text-[10px] font-semibold text-destructive">
                            Invalid!
                          </span>
                        )}
                      </span>
                    </FieldLabel>
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Out of 30
                    </span>
                  </div>
                  <Input
                    id={`cia-${subject.alias}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="Out of 30 Marks"
                    max={maxCIA}
                    min={0}
                    value={ciaData.value}
                    className={`h-8 text-xs ${
                      ciaData.isInvalid
                        ? 'border-destructive/50 ring-2 ring-destructive/20'
                        : ''
                    }`}
                    onChange={(e) =>
                      handleInputChange(e.target.value, 'cia', subject.alias, maxCIA)
                    }
                  />
                  <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                    <span>Internal (MSE + CIA):</span>
                    <span className="font-semibold text-primary">
                      {Math.round((normalizedMSE || 0) + (ciaNum || 0))}{' '}
                      <span className="font-normal opacity-70">/ 60</span>
                    </span>
                  </div>
                </div>
              </Field>
            )}

            {/* ── Method B: Practical /20 + CAT /20 ── */}
            {activeMethod === 'B' && (
              <>
                <Field
                  data-invalid={practicalData.isInvalid}
                  className="flex flex-col justify-between"
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <FieldLabel
                        htmlFor={`practical-${subject.alias}`}
                        className="text-xs font-medium"
                      >
                        <span className="flex items-center gap-1.5">
                          Practical Marks
                          {practicalData.isInvalid && (
                            <span className="text-[10px] font-semibold text-destructive">
                              Invalid!
                            </span>
                          )}
                        </span>
                      </FieldLabel>
                      <span className="text-[10px] font-medium text-muted-foreground">
                        Out of 20
                      </span>
                    </div>
                    <Input
                      id={`practical-${subject.alias}`}
                      type="text"
                      inputMode="decimal"
                      placeholder="Out of 20 Marks"
                      max={20}
                      min={0}
                      value={practicalData.value}
                      className={`h-8 text-xs ${
                        practicalData.isInvalid
                          ? 'border-destructive/50 ring-2 ring-destructive/20'
                          : ''
                      }`}
                      onChange={(e) =>
                        handleInputChange(e.target.value, 'practical', subject.alias, 20)
                      }
                    />
                  </div>
                </Field>

                <Field
                  data-invalid={catData.isInvalid}
                  className="flex flex-col justify-between"
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <FieldLabel
                        htmlFor={`cat-${subject.alias}`}
                        className="text-xs font-medium"
                      >
                        <span className="flex items-center gap-1.5">
                          CAT Marks
                          {catData.isInvalid && (
                            <span className="text-[10px] font-semibold text-destructive">
                              Invalid!
                            </span>
                          )}
                        </span>
                      </FieldLabel>
                      <span className="text-[10px] font-medium text-muted-foreground">
                        Out of 20
                      </span>
                    </div>
                    <Input
                      id={`cat-${subject.alias}`}
                      type="text"
                      inputMode="decimal"
                      placeholder="Out of 20 Marks"
                      max={20}
                      min={0}
                      value={catData.value}
                      className={`h-8 text-xs ${
                        catData.isInvalid
                          ? 'border-destructive/50 ring-2 ring-destructive/20'
                          : ''
                      }`}
                      onChange={(e) =>
                        handleInputChange(e.target.value, 'cat', subject.alias, 20)
                      }
                    />
                    <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                      <span>CIA (Practical + CAT):</span>
                      <span className="font-semibold text-primary">
                        {ciaFromBC}{' '}
                        <span className="font-normal opacity-70">/ 40</span>
                      </span>
                    </div>
                  </div>
                </Field>

                <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                  <span>Internal (MSE + CAT + Practical):</span>
                  <span className="font-semibold text-primary">
                    {Math.round((normalizedMSE || 0) + ciaFromBC)}{' '}
                    <span className="font-normal opacity-70">/ 60</span>
                  </span>
                </div>
              </>
            )}

            {/* ── Method C: Direct Total /60 ── */}
            {activeMethod === 'C' && (
              <Field
                data-invalid={internalDirectData.isInvalid}
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <FieldLabel
                      htmlFor={`internal-direct-${subject.alias}`}
                      className="text-xs font-medium"
                    >
                      <span className="flex items-center gap-1.5">
                        Total Internal Marks
                        {internalDirectData.isInvalid && (
                          <span className="text-[10px] font-semibold text-destructive">
                            Invalid!
                          </span>
                        )}
                      </span>
                    </FieldLabel>
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Out of 60
                    </span>
                  </div>
                  <Input
                    id={`internal-direct-${subject.alias}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="Enter total internal / 60"
                    max={60}
                    min={0}
                    value={internalDirectData.value}
                    className={
                      internalDirectData.isInvalid
                        ? 'h-8 text-xs border-destructive/50 ring-2 ring-destructive/20'
                        : 'h-8 text-xs'
                    }
                    onChange={(e) =>
                      handleInputChange(e.target.value, 'internalDirect', subject.alias, 60)
                    }
                  />
                  <div className="pt-1 text-[11px] text-muted-foreground">
                    Replaces MSE + CIA entry
                  </div>
                </div>
              </Field>
            )}
          </FieldGroup>
        </>
      ) : (
        /* ── Non-standard subjects: simple MSE + CIA input ── */
        <FieldGroup className="grid basis-full grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
          {subject.mse && (
            <Field
              data-invalid={mseData.isInvalid}
              className="flex flex-col justify-between"
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <FieldLabel
                    htmlFor={`mse-${subject.alias}`}
                    className="text-xs font-medium"
                  >
                    <span className="flex items-center gap-1.5">
                      MSE Marks
                      {mseData.isInvalid && (
                        <span className="text-[10px] font-semibold text-destructive">
                          Invalid!
                        </span>
                      )}
                    </span>
                  </FieldLabel>
                  <span className="text-[10px] font-medium text-muted-foreground">
                    Out of 40 (→ 30)
                  </span>
                </div>
                <Input
                  id={`mse-${subject.alias}`}
                  type="text"
                  inputMode="decimal"
                  placeholder="Out of 40 Marks"
                  max={maxMSE}
                  min={0}
                  value={mseData.value}
                  className={
                    mseData.isInvalid
                      ? 'h-8 text-xs border-destructive/50 ring-2 ring-destructive/20'
                      : 'h-8 text-xs'
                  }
                  onChange={(e) =>
                    handleInputChange(e.target.value, 'mse', subject.alias, maxMSE)
                  }
                />
                <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                  <span>Scaled (to 30):</span>
                  <span
                    className={`font-semibold ${
                      mseData.isInvalid ? 'text-destructive' : 'text-primary'
                    }`}
                  >
                    {normalizedMSE !== null ? normalizedMSE : '0'}{' '}
                    <span className="font-normal opacity-70">/ 30</span>
                  </span>
                </div>
              </div>
            </Field>
          )}

          <Field
            data-invalid={ciaData.isInvalid}
            className="flex flex-col justify-between"
          >
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <FieldLabel
                  htmlFor={`cia-${subject.alias}`}
                  className="text-xs font-medium"
                >
                  <span className="flex items-center gap-1.5">
                    CIA Marks
                    {ciaData.isInvalid && (
                      <span className="text-[10px] font-semibold text-destructive">
                        Invalid!
                      </span>
                    )}
                  </span>
                </FieldLabel>
                <span className="text-[10px] font-medium text-muted-foreground">
                  Out of {maxCIA}
                </span>
              </div>
              <Input
                id={`cia-${subject.alias}`}
                type="text"
                inputMode="decimal"
                placeholder={`Out of ${maxCIA} Marks`}
                max={maxCIA}
                min={0}
                value={ciaData.value}
                className={`h-8 text-xs ${
                  ciaData.isInvalid
                    ? 'border-destructive/50 ring-2 ring-destructive/20'
                    : ''
                }`}
                onChange={(e) =>
                  handleInputChange(e.target.value, 'cia', subject.alias, maxCIA)
                }
              />
              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span>Score:</span>
                <span
                  className={`font-semibold ${
                    ciaData.isInvalid ? 'text-destructive' : 'text-primary'
                  }`}
                >
                  {ciaData.value !== '' && !ciaData.isInvalid ? ciaNum : '0'}{' '}
                  <span className="font-normal opacity-70">/ {maxCIA}</span>
                </span>
              </div>
            </div>
          </Field>
        </FieldGroup>
      )}

      {/* ── SEE Marks (External Exam) ── */}
      {hasSSE(subject) && (
        <Field
          data-invalid={seeData.isInvalid}
          className="flex flex-col justify-between pt-3 border-t border-border/40"
        >
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <FieldLabel
                htmlFor={`see-${subject.alias}`}
                className="text-xs font-medium"
              >
                <span className="flex items-center gap-1.5">
                  SEE Marks
                  {seeData.isInvalid && (
                    <span className="text-[10px] font-semibold text-destructive">
                      Invalid!
                    </span>
                  )}
                </span>
              </FieldLabel>
              <span className="text-[10px] font-medium text-muted-foreground">
                Out of {subject.sseConfig?.maxActual ?? 80}
              </span>
            </div>
            <Input
              id={`see-${subject.alias}`}
              type="text"
              inputMode="decimal"
              placeholder={`Out of ${
                subject.sseConfig?.maxActual ?? 80
              } Marks`}
              max={subject.sseConfig?.maxActual ?? 80}
              min={0}
              value={seeData.value}
              className={`h-8 text-xs ${
                seeData.isInvalid
                  ? 'border-destructive/50 ring-2 ring-destructive/20'
                  : ''
              }`}
              onChange={(e) =>
                handleInputChange(
                  e.target.value,
                  'see',
                  subject.alias,
                  subject.sseConfig?.maxActual ?? 80,
                )
              }
            />
            <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
              <span>Scaled (to 40):</span>
              <span
                className={`font-semibold ${
                  seeData.isInvalid ? 'text-destructive' : 'text-primary'
                }`}
              >
                {(() => {
                  const raw = parseFloat(seeData.value);
                  const max = subject.sseConfig?.maxActual ?? 80;
                  if (isNaN(raw) || raw < 0 || seeData.isInvalid) return '0';
                  return Math.round(((raw / max) * 40) * 100) / 100;
                })()}{' '}
                <span className="font-normal opacity-70">/ 40</span>
              </span>
            </div>
          </div>
        </Field>
      )}
    </Item>
  );
});

// ── Exam Subject Result Card ──
function ExamSubjectResult({
  subject,
  internal,
  achievableGrades,
  targetGrade,
  sseInfo,
  onTargetChange,
}) {
  const maxInternal = 60;

  return (
    <div className="rounded-xl border border-border/60 p-4 transition-colors duration-200">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-[10px] font-bold text-primary">
            {subject.alias.slice(0, 2)}
          </span>
          <span className="text-sm font-semibold">{subject.alias}</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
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
      <div className="mb-3 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
        <span className="text-xs text-muted-foreground">Internal Marks</span>
        <span className="text-sm font-semibold">
          {Math.round(internal * 100) / 100}{' '}
          <span className="font-normal text-muted-foreground">
            / {maxInternal}
          </span>
        </span>
      </div>

      {/* Target grade selector */}
      <div className="mb-3">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          Target Grade
        </label>
        <Select value={targetGrade || ''} onValueChange={onTargetChange}>
          <SelectTrigger className="w-full" id={`target-${subject.alias}`}>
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
        <div className="animate-fade-in space-y-2">
          {sseInfo.alreadyAchieved ? (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-4 w-4" />
              Already achieved — no SSE marks needed!
            </div>
          ) : !sseInfo.isPossible ? (
            <div className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
              <XCircle className="h-4 w-4" />
              Not possible with current internal marks
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                  <div className="text-[10px] text-muted-foreground">
                    Scaled down
                  </div>
                  <div className="text-sm font-bold">
                    {sseInfo.sseScaled}
                    <span className="font-normal text-muted-foreground">
                      /40
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                  <div className="text-[10px] text-muted-foreground">
                    Target Marks
                  </div>
                  <div className="text-sm font-bold">
                    {sseInfo.sseActual}
                    <span className="font-normal text-muted-foreground">
                      /{sseInfo.maxActual || 80}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-primary/10 px-3 py-2 text-center">
                  <div className="text-[10px] text-muted-foreground">
                    Per Module
                  </div>
                  <div className="text-sm font-bold text-primary">
                    {sseInfo.perModule}
                    <span className="font-normal text-muted-foreground">
                      /{sseInfo.marksPerModule || 16}
                    </span>
                  </div>
                </div>
              </div>

              {/* Minimum modules stat */}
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
}

// ── Non-Exam Subject Result Card ──
function NonExamSubjectResult({ subject, totalMarks, grade, gradePoints }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border/60 px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-muted text-[10px] font-bold text-muted-foreground">
          {subject.alias.slice(0, 2)}
        </span>
        <span className="text-sm font-medium">{subject.alias}</span>
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {subject.credits} cr
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">
          {Math.round(totalMarks * 100) / 100}/100
        </span>
        <GradeBadge grade={grade} points={gradePoints} />
      </div>
    </div>
  );
}

const TARGETS_KEY = 'ease-gpa-target-grades';

function loadJSON(key, fallback = {}) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// ── Main Component ──
const FirstYear = ({
  selectedCycle,
  selectedSemester,
  targetSGPA,
  marks,
  handleInputChange,
  onSummaryChange,
}) => {
  const storagePrefix = `${selectedCycle}-${selectedSemester}`;
  const targetsKey = `${TARGETS_KEY}-${storagePrefix}`;

  const [targetGrades, setTargetGrades] = useState(() => loadJSON(targetsKey));

  // Re-load target grades from storage when cycle/semester changes
  useEffect(() => {
    setTargetGrades(loadJSON(targetsKey));
  }, [targetsKey]);

  // Persist target grades to localStorage
  useEffect(() => {
    localStorage.setItem(targetsKey, JSON.stringify(targetGrades));
  }, [targetGrades, targetsKey]);

  // Listen for storage clear (reset from App)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === targetsKey && e.newValue === null) setTargetGrades({});
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [targetsKey]);

  // Memoize allSubjects so downstream useMemo deps are stable
  const allSubjects = useMemo(() => {
    const cycleSubjects =
      selectedCycle === 'physics'
        ? physicsCycleSubjects
        : chemistryCycleSubjects;
    const cmnSub = commonSubjects[selectedSemester - 1];
    return [cmnSub, ...cycleSubjects];
  }, [selectedCycle, selectedSemester]);

  // ── Compute results for all subjects ──
  const results = useMemo(() => {
    return allSubjects.map((subject) => {
      const subjectMarks = marks[subject.alias] || {};
      const mseData = subjectMarks.mse || DEFAULT_FIELD;
      const ciaData = subjectMarks.cia || DEFAULT_FIELD;
      const practicalData = subjectMarks.practical || DEFAULT_FIELD;
      const catData = subjectMarks.cat || DEFAULT_FIELD;
      const internalDirectData = subjectMarks.internalDirect || DEFAULT_FIELD;
      const seeData = subjectMarks.see || DEFAULT_FIELD;
      const methodData = subjectMarks.method || DEFAULT_FIELD;

      const allowedMethods = subject.practical === true ? ['A', 'B', 'C'] : ['A', 'C'];
      const methodValue = allowedMethods.includes(methodData.value)
        ? methodData.value
        : 'A';

      const hasMseEntered = mseData.value !== '';
      const hasPracticalEntered = practicalData.value !== '';
      const hasCatEntered = catData.value !== '';
      const hasCiaEntered = ciaData.value !== '';
      const hasInternalDirectEntered = internalDirectData.value !== '';
      const hasSeeEntered = seeData.value !== '';
      const hasMarksEntered =
        (subject.mse ? hasMseEntered : false) ||
        hasPracticalEntered ||
        hasCatEntered ||
        hasCiaEntered ||
        hasInternalDirectEntered ||
        hasSeeEntered;
      const hasInvalidMarks =
        (subject.mse && mseData.isInvalid) ||
        practicalData.isInvalid ||
        catData.isInvalid ||
        ciaData.isInvalid ||
        internalDirectData.isInvalid ||
        seeData.isInvalid;

      if (hasSSE(subject)) {
        const internal = getEffectiveInternal({
          mseRaw: mseData.value,
          method: methodValue,
          ciaRaw: ciaData.value,
          practicalRaw: practicalData.value,
          catRaw: catData.value,
          internalDirectRaw: internalDirectData.value,
          subject,
        });
        const seeNum = parseFloat(seeData.value);
        const seeScaled =
          !isNaN(seeNum) && seeNum >= 0 && !seeData.isInvalid
            ? Math.round(
                ((seeNum / (subject.sseConfig?.maxActual ?? 80)) * 40) * 100,
              ) / 100
            : 0;
        const totalMarks = Math.round((internal + seeScaled) * 100) / 100;
        const gradeInfo = getGradeFromMarks(totalMarks);
        const achievable = getAchievableGrades(internal);
        const target = targetGrades[subject.alias];
        let sseInfo = null;

        if (target) {
          const gradeEntry = GRADE_TABLE.find((g) => g.grade === target);
          if (gradeEntry) {
            sseInfo = calculateSSENeeded(
              gradeEntry.min,
              internal,
              subject.sseConfig,
            );
          }
        }

        return {
          ...subject,
          type: 'exam',
          internal,
          see: seeScaled,
          totalMarks,
          grade: gradeInfo.grade,
          achievableGrades: achievable,
          targetGrade: target || null,
          sseInfo,
          gradePoints:
            hasMarksEntered && !hasInvalidMarks ? gradeInfo.points : null,
          hasMarksEntered,
          hasInvalidMarks,
        };
      } else {
        const internal = getEffectiveInternal({
          mseRaw: mseData.value,
          method: methodValue,
          ciaRaw: ciaData.value,
          practicalRaw: practicalData.value,
          catRaw: catData.value,
          internalDirectRaw: internalDirectData.value,
          subject,
        });
        const total = getNonSSETotalFromInternal(internal, subject);
        const gradeInfo = getGradeFromMarks(total);

        return {
          ...subject,
          type: 'non-exam',
          totalMarks: total,
          grade: gradeInfo.grade,
          gradePoints:
            hasMarksEntered && !hasInvalidMarks ? gradeInfo.points : null,
          hasMarksEntered,
          hasInvalidMarks,
        };
      }
    });
  }, [marks, targetGrades, allSubjects]);

  // ── SGPA calculation ──
  const sgpa = useMemo(() => {
    const validResults = results.filter(
      (r) => r.gradePoints != null && !r.hasInvalidMarks,
    );
    if (validResults.length === 0) return null;
    return calculateSGPA(validResults);
  }, [results]);

  const totalCredits = useMemo(() => {
    return allSubjects.reduce((sum, s) => sum + s.credits, 0);
  }, [allSubjects]);

  const hasAnyMarks = results.some((r) => r.hasMarksEntered);

  // Notify parent of calculation summary
  useEffect(() => {
    if (onSummaryChange) {
      onSummaryChange({
        sgpa,
        results,
        totalCredits,
        hasAnyMarks,
        subtitle: `${selectedCycle === 'physics' ? 'Physics' : 'Chemistry'} Cycle — Semester ${selectedSemester}`,
      });
    }
  }, [sgpa, results, totalCredits, hasAnyMarks, selectedCycle, selectedSemester, onSummaryChange]);

  return (
    <>
      {(selectedCycle === 'physics' || selectedCycle === 'chemistry') && (
        <div className="flex w-full flex-col gap-6">
          {/* Marks Header */}
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-bold text-foreground">
              Step 2 • Course Internals (MSE &amp; CIA)
            </h3>
            <p className="text-xs text-muted-foreground">
              {selectedCycle === 'physics' ? 'Physics' : 'Chemistry'} Cycle — Semester {selectedSemester}
            </p>
          </div>

          {/* Subject Cards Form (2 columns) */}
          <form className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
            {allSubjects.map((subject, index) => {
              const subjectState = marks[subject.alias] || {};
              return (
                <SubjectItem
                  key={subject.alias}
                  subject={subject}
                  subjectState={subjectState}
                  handleInputChange={handleInputChange}
                  index={index}
                />
              );
            })}
          </form>

          {/* Target Grades Section (when marks entered) */}
          {hasAnyMarks && (
            <div className="flex flex-col gap-4 border-t border-border pt-5">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Step 3 • Target Grades &amp; Exam Strategy
                </h3>
                <p className="text-xs text-muted-foreground">
                  Select target grades to calculate required semester end exam (SSE) marks and module study targets.
                </p>
              </div>

              {/* Exam subjects */}
              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Exam Subjects (SSE Required)
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {results
                    .filter((r) => r.type === 'exam')
                    .map((r) => (
                      <ExamSubjectResult
                        key={r.alias}
                        subject={r}
                        internal={r.internal}
                        achievableGrades={r.achievableGrades}
                        targetGrade={r.targetGrade}
                        sseInfo={r.sseInfo}
                        onTargetChange={(grade) =>
                          setTargetGrades((prev) => ({
                            ...prev,
                            [r.alias]: grade,
                          }))
                        }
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
                <div className="flex flex-col gap-2 pt-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Non-Exam Subjects
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
      )}
    </>
  );
};

export default FirstYear;
