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
  const raw = parseFloat(mseRaw);
  if (isNaN(raw) || raw <= 0) return 0;
  return Math.round(((raw / 40) * 30) * 100) / 100;
}

/** Sum up 3 CAT test marks (each out of 10, total out of 30) */
export function calculateCATTotal(cat1, cat2, cat3) {
  const c1 = parseFloat(cat1) || 0;
  const c2 = parseFloat(cat2) || 0;
  const c3 = parseFloat(cat3) || 0;
  return Math.round((c1 + c2 + c3) * 100) / 100;
}

/**
 * For non-SSE subjects, get the total marks used for grading.
 * 1-credit subjects: scale from 50 to 100.
 * Others: internal marks are the total.
 */
export function getNonSSETotal(mseRaw, ciaRaw, subject) {
  const internal = calculateInternal(mseRaw, ciaRaw, subject);
  if (subject.credits === 1) {
    return (internal / 50) * 100;
  }
  return internal;
}

/** Scale pre-computed effective internal to 100 for grading non-SSE subjects */
export function getNonSSETotalFromInternal(internal, subject) {
  if (subject.credits === 1) {
    return (internal / 50) * 100;
  }
  return internal;
}

/** Get list of grades achievable given internal marks (max SSE = 40 scaled) */
export function getAchievableGrades(internalMarks) {
  const maxTotal = internalMarks + 40;
  return GRADE_TABLE.filter((g) => g.min <= maxTotal);
}

/**
 * Compute effective internal marks (out of 60 for MSE subjects) using one of
 * three input methods selected per subject card:
 *
 *   A → MSE (out of 40, scaled to 30) + CIA (out of 30)
 *   B → MSE (out of 40, scaled to 20) + CAT (out of 20) + Practical (out of 20)
 *       Total = 20 + 20 + 20 = 60
 *   C → Total internal entered directly out of 60
 *
 * For non-MSE subjects, MSE contribution is 0 and CIA/Practical+CAT/direct
 * provide the internal marks.
 */
export function getEffectiveInternal({
  mseRaw,
  method,
  ciaRaw,
  practicalRaw,
  catRaw,
  internalDirectRaw,
  subject,
}) {
  const mseVal = parseFloat(mseRaw) || 0;

  // Method C: direct total internal entry
  if (method === 'C') {
    const direct = parseFloat(internalDirectRaw);
    if (internalDirectRaw !== '' && !isNaN(direct)) return direct;
  }

  // Method B: MSE /40 → 20 + CAT /20 + Practical /20 = 60
  if (method === 'B') {
    const mseScaledB = subject.mse
      ? Math.round(((mseVal / 40) * 20) * 100) / 100
      : 0;
    const practical = parseFloat(practicalRaw) || 0;
    const cat = parseFloat(catRaw) || 0;
    return mseScaledB + practical + cat;
  }

  // Method A (and fallback): MSE /40 → 30 + CIA /30 = 60
  const mseScaled = subject.mse
    ? Math.round(((mseVal / 40) * 30) * 100) / 100
    : 0;
  const ciaVal = parseFloat(ciaRaw) || 0;
  return mseScaled + ciaVal;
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
