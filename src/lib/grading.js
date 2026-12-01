/**
 * EaseGPA — Grading & SGPA calculation logic
 * Dayananda Sagar University grading system
 *
 * Marks breakdown for exam subjects (3/4 credits):
 *   MSE:  written for 40, scaled to 30
 *   CIA:  30 marks (or 60 for EGDT)
 *   SSE:  written for 80, scaled to 40  |  5 modules × 16 marks
 *         EGDT: written for 60, scaled to 40  |  3 modules × 20 marks
 *   Total = MSE_scaled + CIA + SSE_scaled = 100
 *
 * Non-exam subjects (1/2 credits):
 *   Marks given directly. 1-credit subjects are out of 50, scaled to 100.
 */

export const GRADE_TABLE = [
  { min: 90, grade: 'O', points: 10 },
  { min: 80, grade: 'A+', points: 9 },
  { min: 70, grade: 'A', points: 8 },
  { min: 60, grade: 'B+', points: 7 },
  { min: 55, grade: 'B', points: 6 },
  { min: 50, grade: 'C', points: 5 },
  { min: 40, grade: 'P', points: 4 },
];

export const FAIL_GRADE = { grade: 'F', points: 0 };

/** Get grade and grade points from total marks (out of 100) */
export function getGradeFromMarks(totalMarks) {
  for (const entry of GRADE_TABLE) {
    if (totalMarks >= entry.min) {
      return { grade: entry.grade, points: entry.points };
    }
  }
  return { ...FAIL_GRADE };
}

/** Whether a subject has SSE (Semester End Exam) — only 3+ credit subjects */
export function hasSSE(subject) {
  return subject.credits >= 3;
}

/**
 * Parse a marks input. Besides plain numbers, a simple sum expression such as
 * "9+5+8+8" is accepted and evaluated (sum = 30). This lets students enter
 * individual test/assignment marks without adding them up manually.
 *
 * Returns { empty, valid, value, isExpression }.
 * A dangling "+" at the start/end is tolerated while the user is still typing.
 */
export function parseMarkInput(rawValue) {
  if (rawValue == null) {
    return { empty: true, valid: true, value: null, isExpression: false };
  }
  const trimmed = String(rawValue).trim();
  if (trimmed === '') {
    return { empty: true, valid: true, value: null, isExpression: false };
  }

  if (trimmed.includes('+')) {
    const parts = trimmed.split('+');
    let sum = 0;
    let terms = 0;
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i].trim();
      if (part === '') {
        if (i === 0 || i === parts.length - 1) continue;
        return { empty: false, valid: false, value: null, isExpression: true };
      }
      const num = Number(part);
      if (!Number.isFinite(num) || num < 0) {
        return { empty: false, valid: false, value: null, isExpression: true };
      }
      sum += num;
      terms += 1;
    }
    if (terms === 0) {
      return { empty: false, valid: false, value: null, isExpression: true };
    }
    return {
      empty: false,
      valid: true,
      value: Math.round(sum * 1000) / 1000,
      isExpression: true,
    };
  }

  const num = Number(trimmed);
  return {
    empty: false,
    valid: Number.isFinite(num),
    value: Number.isFinite(num) ? num : null,
    isExpression: false,
  };
}

/** Numeric value of a mark input (sum for expressions), or 0 when empty/invalid. */
export function getMarkNumericValue(rawValue) {
  const parsed = parseMarkInput(rawValue);
  return parsed.valid && parsed.value != null ? parsed.value : 0;
}

/**
 * Calculate internal marks from raw MSE and CIA inputs.
 * For MSE subjects: (mse/40)*30 + cia  (normalized to 30 from MSE + 30 from CIA = 60 max)
 * For non-MSE subjects: just cia
 */
export function calculateInternal(mseRaw, ciaRaw, subject) {
  if (subject.mse) {
    return (mseRaw / 40) * 30 + ciaRaw;
  }
  return ciaRaw;
}

/** Normalize MSE marks from out of 40 to out of 30 */
export function normalizeMSE(mseRaw) {
  const raw = getMarkNumericValue(mseRaw);
  if (raw <= 0) return 0;
  return Math.round(((raw / 40) * 30) * 100) / 100;
}

/** Sum up 3 CAT test marks (each out of 10, total out of 30) */
export function calculateCATTotal(cat1, cat2, cat3) {
  const c1 = getMarkNumericValue(cat1);
  const c2 = getMarkNumericValue(cat2);
  const c3 = getMarkNumericValue(cat3);
  return Math.round((c1 + c2 + c3) * 100) / 100;
}

/**
 * For non-SSE subjects, scale the internal total to 100 before grading.
 * The input can be out of 50 (e.g. CIA-only subjects), 100, or 60
 * (MSE + CIA without an SSE). Without this, a 40/50 mark would be graded
 * as 40/100 instead of 80/100.
 */
export function getNonSSETotal(mseRaw, ciaRaw, subject, maxInternal) {
  const internal = calculateInternal(mseRaw, ciaRaw, subject);
  return getNonSSETotalFromInternal(internal, subject, maxInternal);
}

/** Scale pre-computed effective internal to 100 for grading non-SSE subjects */
export function getNonSSETotalFromInternal(internal, subject, maxInternal) {
  const max =
    maxInternal ??
    subject.maxInternal ??
    subject.maxCIA ??
    (subject.credits === 1 ? 50 : 100);
  if (!max || max === 100) return internal;
  return Math.round((internal / max) * 100 * 100) / 100;
}

const ACHIEVABLE_SLICES = GRADE_TABLE.map((_, i) => GRADE_TABLE.slice(i));
const EMPTY_ACHIEVABLE = [];

/** Get list of grades achievable given internal marks (max SSE = 40 scaled) */
export function getAchievableGrades(internalMarks) {
  const maxTotal = internalMarks + 40;
  const idx = GRADE_TABLE.findIndex((g) => g.min <= maxTotal);
  return idx === -1 ? EMPTY_ACHIEVABLE : ACHIEVABLE_SLICES[idx];
}

/**
 * Validate a numeric mark input string against [0, max].
 */
export function isMarkInvalid(rawValue, max) {
  const parsed = parseMarkInput(rawValue);
  if (parsed.empty) return false;
  if (!parsed.valid || parsed.value == null) return true;
  return parsed.value < 0 || parsed.value > max;
}

/**
 * Resolve active MSE/CIA split configuration for a subject.
 * Supports arbitrary MSE scaling (maxMSE → mseScale) and CIA scaling (maxCIA → ciaScale),
 * plus legacy practical split toggles where explicit scales were omitted.
 */
export function getSubjectSplitConfig(subject, subjectState = {}, overrides = {}) {
  const hasMethodSelector =
    overrides.hasMethodSelector ?? Boolean(subject.mse && subject.sse);
  const canToggleSplit =
    overrides.canToggleSplit ??
    Boolean(
      hasMethodSelector &&
        subject.practical &&
        subject.mseScale == null &&
        subject.ciaScale == null,
    );
  const defaultScale = overrides.defaultMseScale ?? subject.mseScale ?? 30;
  const rawScale = subjectState.mseScale?.value;
  const mseScale =
    canToggleSplit && (rawScale === '20' || rawScale === '30')
      ? Number(rawScale)
      : defaultScale;
  const maxMSE = overrides.maxMSE ?? subject.maxMSE ?? (subject.mse ? 40 : 0);

  const fallbackCiaScale = hasMethodSelector
    ? 60 - mseScale
    : (overrides.maxCIA ?? subject.maxCIA ?? 30);
  const ciaScale = canToggleSplit
    ? 60 - mseScale
    : (overrides.ciaScale ?? subject.ciaScale ?? fallbackCiaScale);
  const maxCIA = canToggleSplit
    ? 60 - mseScale
    : (overrides.maxCIA ?? subject.maxCIA ?? ciaScale);

  return { hasMethodSelector, canToggleSplit, mseScale, maxMSE, maxCIA, ciaScale };
}

/**
 * Compute effective internal marks (out of 60 for MSE+SSE subjects) using one of
 * two input methods selected per subject card:
 *
 *   A → Separate: MSE (maxMSE → mseScale) + CIA (maxCIA → ciaScale)
 *   C → Combined: Total internal entered directly out of 60
 *
 * For non-MSE subjects, MSE contribution is 0 and scaled CIA provides internal marks.
 */
export function getEffectiveInternal({
  mseRaw,
  method,
  mseScale = 30,
  ciaScale,
  maxMSE: maxMSEOverride,
  maxCIA: maxCIAOverride,
  ciaRaw,
  internalDirectRaw,
  subject,
}) {
  const maxMSE = maxMSEOverride ?? (subject.maxMSE || 40);

  // Method C: direct total internal entry out of 60
  if (method === 'C') {
    return getMarkNumericValue(internalDirectRaw);
  }

  // Method A (and fallback): MSE (maxMSE → mseScale) + CIA (maxCIA → ciaScale)
  const mseVal = getMarkNumericValue(mseRaw);
  const mseScaled =
    subject.mse && maxMSE > 0
      ? Math.round(((mseVal / maxMSE) * mseScale) * 100) / 100
      : 0;

  const ciaVal = getMarkNumericValue(ciaRaw);
  const resolvedMaxCIA = maxCIAOverride ?? (subject.maxCIA || 30);
  const resolvedCiaScale = ciaScale ?? subject.ciaScale ?? resolvedMaxCIA;
  const ciaScaled =
    resolvedMaxCIA > 0 && resolvedCiaScale !== resolvedMaxCIA
      ? Math.round(((ciaVal / resolvedMaxCIA) * resolvedCiaScale) * 100) / 100
      : ciaVal;

  return Math.round((mseScaled + ciaScaled) * 100) / 100;
}

/**
 * Determine whether marks are entered or invalid for the active input method.
 */
export function getSubjectInputStatus({
  subject,
  hasMethodSelector,
  methodValue,
  maxMSE,
  maxCIA,
  mseData,
  ciaData,
  internalDirectData,
}) {
  if (hasMethodSelector && methodValue === 'C') {
    const filled = internalDirectData.value !== '';
    return {
      hasMarksEntered: filled,
      hasAllMarksEntered: filled,
      hasInvalidMarks: isMarkInvalid(internalDirectData.value, 60),
    };
  }

  const hasMse = subject.mse ? mseData.value !== '' : false;
  const hasCia = ciaData.value !== '';

  return {
    hasMarksEntered: hasMse || hasCia,
    hasAllMarksEntered: (!subject.mse || hasMse) && hasCia,
    hasInvalidMarks:
      (subject.mse && isMarkInvalid(mseData.value, maxMSE)) ||
      isMarkInvalid(ciaData.value, maxCIA),
  };
}

/**
 * Calculate SSE marks needed to reach a target total.
 * Returns scaled (out of 40), actual (out of maxActual), and per-module.
 *
 * sseConfig: { maxActual, modules }
 *   Default: { maxActual: 80, modules: 5 }  (standard subjects)
 *   EGDT:    { maxActual: 60, modules: 3 }
 */
export function calculateSSENeeded(targetMinMarks, internalMarks, sseConfig) {
  const { maxActual = 80, modules = 5 } = sseConfig || {};
  const scaleFactor = maxActual / 40; // 80/40 = 2  or  60/40 = 1.5
  const marksPerModule = maxActual / modules; // 16 or 20
  const sseScaled = targetMinMarks - internalMarks;

  if (sseScaled <= 0) {
    return {
      sseScaled: 0,
      sseActual: 0,
      perModule: 0,
      marksPerModule,
      numModules: modules,
      isPossible: true,
      alreadyAchieved: true,
    };
  }

  if (sseScaled > 40) {
    return {
      sseScaled: Math.round(sseScaled * 100) / 100,
      sseActual: Math.round(sseScaled * scaleFactor * 100) / 100,
      perModule: Math.round(((sseScaled * scaleFactor) / modules) * 100) / 100,
      marksPerModule,
      numModules: modules,
      maxActual,
      isPossible: false,
      alreadyAchieved: false,
    };
  }

  const sseActual = sseScaled * scaleFactor;
  const perModule = sseActual / modules;

  return {
    sseScaled: Math.round(sseScaled * 100) / 100,
    sseActual: Math.round(sseActual * 100) / 100,
    perModule: Math.round(perModule * 100) / 100,
    marksPerModule,
    numModules: modules,
    maxActual,
    isPossible: true,
    alreadyAchieved: false,
  };
}

/**
 * Calculate SGPA from an array of { credits, gradePoints } objects.
 * Only includes subjects that have gradePoints defined.
 */
export function calculateSGPA(subjectResults) {
  let totalCredits = 0;
  let weightedSum = 0;

  for (const r of subjectResults) {
    if (r.gradePoints != null) {
      totalCredits += r.credits;
      weightedSum += r.credits * r.gradePoints;
    }
  }

  if (totalCredits === 0) return null;
  return Math.round((weightedSum / totalCredits) * 100) / 100;
}

const DEFAULT_FIELD = { value: '', isInvalid: false };
const EMPTY_SUMMARY_RESULTS = [];

/**
 * Compute per-subject results, SGPA, and credit totals in a single pass.
 * Used synchronously via useMemo to avoid cascading effect updates on keystrokes.
 */
export function computeTermSummary({
  subjects,
  marks,
  targetGrades,
  isExamSubject = (subject) => Boolean(subject.sse),
  getSplitOverrides,
}) {
  if (!subjects || subjects.length === 0) {
    return {
      results: EMPTY_SUMMARY_RESULTS,
      sgpa: null,
      totalCredits: 0,
      hasAnyMarks: false,
      allMarksComplete: false,
      allTargetsSelected: false,
      allResultsComplete: false,
    };
  }

  let totalCredits = 0;
  let hasAnyMarks = false;
  let allMarksComplete = true;
  let allTargetsSelected = true;
  let validCredits = 0;
  let validWeightedSum = 0;

  const results = subjects.map((subject) => {
    totalCredits += subject.credits;
    const subjectMarks = marks[subject.alias] || {};
    const mseData = subjectMarks.mse || DEFAULT_FIELD;
    const ciaData = subjectMarks.cia || DEFAULT_FIELD;
    const internalDirectData = subjectMarks.internalDirect || DEFAULT_FIELD;
    const methodData = subjectMarks.method || DEFAULT_FIELD;

    const overrides = getSplitOverrides ? getSplitOverrides(subject) : undefined;
    const { hasMethodSelector, mseScale, maxMSE, maxCIA, ciaScale } =
      getSubjectSplitConfig(subject, subjectMarks, overrides);
    const methodValue =
      hasMethodSelector && methodData.value === 'C' ? 'C' : 'A';

    const { hasMarksEntered, hasAllMarksEntered, hasInvalidMarks } =
      getSubjectInputStatus({
        subject,
        hasMethodSelector,
        methodValue,
        maxMSE,
        maxCIA,
        mseData,
        ciaData,
        internalDirectData,
      });

    if (hasMarksEntered) hasAnyMarks = true;
    if (!hasAllMarksEntered || hasInvalidMarks) allMarksComplete = false;

    const internal = getEffectiveInternal({
      mseRaw: mseData.value,
      method: methodValue,
      mseScale,
      ciaScale,
      maxMSE,
      maxCIA,
      ciaRaw: ciaData.value,
      internalDirectRaw: internalDirectData.value,
      subject,
    });

    if (isExamSubject(subject)) {
      const achievable = getAchievableGrades(internal);
      const target = targetGrades[subject.alias] || null;
      if (!target) allTargetsSelected = false;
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

      const seeScaled = sseInfo ? (sseInfo.sseScaled ?? 0) : 0;
      const totalMarks =
        Math.round(Math.min(100, internal + seeScaled) * 100) / 100;
      const gradeInfo = getGradeFromMarks(totalMarks);
      const gradePoints =
        hasMarksEntered && !hasInvalidMarks ? gradeInfo.points : null;

      if (gradePoints != null) {
        validCredits += subject.credits;
        validWeightedSum += subject.credits * gradePoints;
      }

      return {
        ...subject,
        type: 'exam',
        internal,
        see: seeScaled,
        totalMarks,
        grade: gradeInfo.grade,
        achievableGrades: achievable,
        targetGrade: target,
        sseInfo,
        gradePoints,
        hasMarksEntered,
        hasInvalidMarks,
      };
    } else {
      const maxInternal = subject.mse ? mseScale + ciaScale : ciaScale;
      const total = getNonSSETotalFromInternal(internal, subject, maxInternal);
      const gradeInfo = getGradeFromMarks(total);
      const gradePoints =
        hasMarksEntered && !hasInvalidMarks ? gradeInfo.points : null;

      if (gradePoints != null) {
        validCredits += subject.credits;
        validWeightedSum += subject.credits * gradePoints;
      }

      return {
        ...subject,
        type: 'non-exam',
        totalMarks: total,
        grade: gradeInfo.grade,
        gradePoints,
        hasMarksEntered,
        hasInvalidMarks,
      };
    }
  });

  const sgpa =
    validCredits === 0
      ? null
      : Math.round((validWeightedSum / validCredits) * 100) / 100;

  const marksReady = allMarksComplete && validCredits > 0;

  return {
    results,
    sgpa,
    totalCredits,
    hasAnyMarks,
    allMarksComplete: marksReady,
    allTargetsSelected,
    allResultsComplete: marksReady && allTargetsSelected,
  };
}
