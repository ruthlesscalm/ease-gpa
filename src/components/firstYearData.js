export const physicsCycleSubjects = [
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

export const chemistryCycleSubjects = [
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

export const commonSubjects = [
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

export function checkCredits(subObj) {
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

// Paused while updating for the new 1st-year syllabus so outdated weights don't mislead students.
export const FIRST_YEAR_SYLLABUS_PAUSED = true;

export function getFirstYearSubjects(cycle, semester) {
  if (FIRST_YEAR_SYLLABUS_PAUSED) return null;
  if (cycle !== 'physics' && cycle !== 'chemistry') return null;
  const cmnSub = commonSubjects[Number(semester) - 1];
  if (!cmnSub) return null;
  const cycleSubjects =
    cycle === 'physics' ? physicsCycleSubjects : chemistryCycleSubjects;
  return [cmnSub, ...cycleSubjects];
}

export function getFirstYearSplitOverrides(subject) {
  const creditInfo = checkCredits(subject);
  return {
    hasMethodSelector: Boolean(subject.mse && creditInfo?.maxCIAMarks === 30),
    canToggleSplit: false,
    maxMSE: creditInfo?.maxMSEMarks ?? 0,
    maxCIA: creditInfo?.maxCIAMarks ?? 30,
  };
}
