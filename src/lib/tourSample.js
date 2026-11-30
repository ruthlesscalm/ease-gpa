/**
 * Realistic 3rd Semester CSE sample dataset shown only while the interactive
 * spotlight tour is active. Never persisted to localStorage so user data stays untouched.
 */
export const SAMPLE_TOUR_DATA = {
  semester: '3',
  cycle: '',
  branch: 'cse',
  currentCgpa: '8.20',
  targetCgpa: '8.50',
  marks: {
    APSP: {
      mse: { value: '34', isInvalid: false },
      cia: { value: '26', isInvalid: false },
    },
    DSA: {
      mse: { value: '32', isInvalid: false },
      cia: { value: '35', isInvalid: false },
    },
    DLD: {
      method: { value: 'C', isInvalid: false },
      internalDirect: { value: '49', isInvalid: false },
    },
    DBMS: {
      mse: { value: '35', isInvalid: false },
      cia: { value: '36', isInvalid: false },
    },
    DMGT: {
      mse: { value: '30', isInvalid: false },
      cia: { value: '24', isInvalid: false },
    },
    FAI: {
      mse: { value: '36', isInvalid: false },
      cia: { value: '27', isInvalid: false },
    },
    SEC: {
      cia: { value: '90', isInvalid: false },
    },
  },
  targetGrades: {
    APSP: 'A+',
    DSA: 'A+',
    DLD: 'A',
    DBMS: 'O',
    DMGT: 'A',
    FAI: 'O',
  },
};
