import { subjects as cseSem3 } from './sem3/cse';
import { subjects as cstSem3 } from './sem3/cst';
import { subjects as aimlSem3 } from './sem3/aiml';
import { subjects as cybersecSem3 } from './sem3/cybersec';
import { subjects as csmeSem3 } from './sem3/csme';
import { subjects as eceSem3 } from './sem3/ece';

import { subjects as cseSem5 } from './sem5/cse';
import { subjects as cstSem5 } from './sem5/cst';
import { subjects as aimlSem5 } from './sem5/aiml';
import { subjects as cybersecSem5 } from './sem5/cybersec';
import { subjects as eceSem5 } from './sem5/ece';
import { subjects as cseroboSem3 } from './sem3/cserobo';
import { subjects as csedsSem3 } from './sem3/cseds';
import { subjects as csedsSem5 } from './sem5/cseds';
import { subjects as chemistrySem1 } from './sem1/chemistry';
import { subjects as physicsSem1 } from './sem1/physics';

export const branches = [
  { value: 'cse', label: 'CSE' },
  { value: 'cst', label: 'CST' },
  { value: 'aiml', label: 'AI & ML' },
  { value: 'cybersec', label: 'Cyber Security' },
  { value: 'csme', label: 'CSME' },
  { value: 'ece', label: 'ECE' },
  { value: 'cserobo', label: "CSE (AI & Robotics)" },
  { value: 'cseds', label: "CS (DS)" },
];

// Only verified, up-to-date curricula are active; unverified branches/semesters
// return null so students are not shown outdated credits or MSE/CIA weights.
const subjectData = {
  '3': {
    cse: cseSem3,
    cst: cstSem3,
    aiml: aimlSem3,
    cybersec: cybersecSem3,
    csme: csmeSem3,
    ece: eceSem3,
    cserobo: cseroboSem3,
    cseds: csedsSem3,
  },
  '5': {
    cse: cseSem5,
    cst: cstSem5,
    aiml: aimlSem5,
    cybersec: cybersecSem5,
    ece: eceSem5,
    cseds: csedsSem5,
  },
  '1': {
    chemistry: chemistrySem1,
    physics: physicsSem1,
  },

};

export function getSubjects(semester, branch) {
  const subjects = subjectData[semester]?.[branch];
  return Array.isArray(subjects) && subjects.length > 0 ? subjects : null;
}

export function getBranchLabel(branchValue) {
  return branches.find((b) => b.value === branchValue)?.label || branchValue;
}

export function getAvailableBranches(semester) {
  const semData = subjectData[semester] || {};
  return branches.filter((b) => {
    const subjects = semData[b.value];
    return Array.isArray(subjects) && subjects.length > 0;
  });
}
