import { memo } from 'react';
import TermSubjectsSection from '@/components/TermSubjectsSection';
import { getFirstYearSplitOverrides } from '@/components/firstYearData';

const FirstYear = memo(function FirstYear({
  selectedCycle,
  selectedSemester,
  subjects,
  results,
  hasAnyMarks,
  marks,
  handleInputChange,
  onTargetChange,
}) {
  if (!subjects || (selectedCycle !== 'physics' && selectedCycle !== 'chemistry')) {
    return null;
  }

  return (
    <TermSubjectsSection
      subtitle={`${selectedCycle === 'physics' ? 'Physics' : 'Chemistry'} Cycle — Semester ${selectedSemester}`}
      subjects={subjects}
      results={results}
      hasAnyMarks={hasAnyMarks}
      marks={marks}
      handleInputChange={handleInputChange}
      onTargetChange={onTargetChange}
      getSplitOverrides={getFirstYearSplitOverrides}
    />
  );
});

export default FirstYear;
