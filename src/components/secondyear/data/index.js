import { subjects as cseSem3 } from './sem3/cse';
import { subjects as cstSem3 } from './sem3/cst';

export const branches = [
  { value: 'cse', label: 'CSE' },
  { value: 'cst', label: 'CST' },
  { value: 'aiml', label: 'AI & ML' },
  { value: 'cybersec', label: 'Cyber Security' },
];

// Only verified, up-to-date curricula are active; unverified branches/semesters
// return null so students are not shown outdated credits or MSE/CIA weights.
const subjectData = {
  '3': {
    cse: cseSem3,
    cst: cstSem3,
  },
};

export function getSubjects(semester, branch) {
  return subjectData[semester]?.[branch] || null;
}

export function getBranchLabel(branchValue) {
  return branches.find((b) => b.value === branchValue)?.label || branchValue;
}
