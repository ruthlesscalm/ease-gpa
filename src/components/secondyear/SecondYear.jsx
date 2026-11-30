import { memo } from 'react';
import { Clock } from 'lucide-react';
import TermSubjectsSection from '@/components/TermSubjectsSection';
import { getBranchLabel } from './data';

const SecondYear = memo(function SecondYear({
  selectedBranch,
  selectedSemester,
  subjects,
  results,
  hasAnyMarks,
  marks,
  handleInputChange,
  onTargetChange,
}) {
  if (!subjects) {
    return (
      <div className="flex w-full flex-col items-center gap-4 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Clock className="h-7 w-7 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Coming Soon</h2>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Support for {getBranchLabel(selectedBranch)} — Semester{' '}
            {selectedSemester} is on the way. Stay tuned!
          </p>
        </div>
      </div>
    );
  }

  return (
    <TermSubjectsSection
      subtitle={`${getBranchLabel(selectedBranch)} — Semester ${selectedSemester}`}
      subjects={subjects}
      results={results}
      hasAnyMarks={hasAnyMarks}
      marks={marks}
      handleInputChange={handleInputChange}
      onTargetChange={onTargetChange}
    />
  );
});

export default SecondYear;
