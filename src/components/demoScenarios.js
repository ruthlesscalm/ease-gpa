import { isMarkInvalid } from '@/lib/grading';

// The only curriculum currently live in Step 2 — used as the demo baseline.
export const DEMO_TERM = { semester: '3', branch: 'cse' };

const field = (value, max) => ({ value, isInvalid: isMarkInvalid(value, max) });

const baseMarks = () => ({
  APSP: { mse: field('32', 40), cia: field('24', 30) },
  DSA: { mse: field('36', 40), cia: field('32', 40) },
  DLD: { mse: field('34', 40), cia: field('30', 40) },
  DBMS: { mse: field('38', 40), cia: field('34', 40) },
  DMGT: { mse: field('30', 40), cia: field('25', 30) },
  FAI: { mse: field('34', 40), cia: field('26', 30) },
  SEC: { cia: field('88', 100) },
});

const baseTargets = () => ({
  APSP: 'A+',
  DSA: 'A',
  DLD: 'A',
  DBMS: 'A',
  DMGT: 'B+',
  FAI: 'A+',
});

function scenario({
  id,
  label,
  hint,
  currentCgpa = '8.15',
  targetCgpa = '8.50',
  change,
  popupBlock = null,
}) {
  const marks = baseMarks();
  const targets = baseTargets();
  change?.({ marks, targets });
  return {
    id,
    label,
    hint,
    currentCgpa,
    targetCgpa,
    marks,
    targets,
    popupBlock,
  };
}

export const DEMO_SCENARIOS = [
  scenario({
    id: 'complete',
    label: 'Complete result',
    hint: 'Every input valid — popup opens after 10s',
  }),
  scenario({
    id: 'missing-mark',
    label: 'Missing one mark',
    hint: 'DBMS CIA left blank — popup stays closed',
    change: ({ marks }) => {
      delete marks.DBMS.cia;
    },
  }),
  scenario({
    id: 'missing-target',
    label: 'Missing target grade',
    hint: 'FAI target grade unset — popup stays closed',
    change: ({ targets }) => {
      delete targets.FAI;
    },
  }),
  scenario({
    id: 'invalid-mark',
    label: 'Invalid mark',
    hint: 'DSA MSE above max — popup stays closed',
    change: ({ marks }) => {
      marks.DSA.mse = field('99', 40);
    },
  }),
  scenario({
    id: 'opted-out',
    label: 'Opted out',
    hint: '"Don\'t show again" saved — popup stays closed',
    popupBlock: 'opted-out',
  }),
  scenario({
    id: 'shown-today',
    label: 'Already shown today',
    hint: 'Daily limit reached — popup stays closed',
    popupBlock: 'shown-today',
  }),
  scenario({
    id: 'unreachable',
    label: 'Unreachable target',
    hint: 'Target needs SGPA above 10 — check the banner',
    currentCgpa: '5.00',
    targetCgpa: '10.00',
  }),
];
