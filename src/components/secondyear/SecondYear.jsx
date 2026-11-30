import { memo } from 'react';
import { Clock } from 'lucide-react';
import TermSubjectsSection from '@/components/TermSubjectsSection';
import { getAvailableBranches, getBranchLabel } from './data';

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
    const branchLabel = getBranchLabel(selectedBranch);
    const available = getAvailableBranches(selectedSemester);
    const availableLabels = available.map((b) => b.label).join(', ');

    return (
      <div className="flex w-full flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-well/60 px-5 py-10 text-center">
        <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-border bg-card text-primary">
          <Clock className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-2">
          <div className="inline-flex items-center rounded-full border border-tone-warn/30 bg-tone-warn/10 px-2.5 py-0.5 text-xs font-semibold text-tone-warn">
            {available.length > 0 ? 'Syllabus Update Pending' : 'Coming Soon'}
          </div>
          <h3 className="text-lg font-bold text-foreground">
            {branchLabel} — Semester {selectedSemester}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {available.length > 0
              ? `Course weights and credits for Semester ${selectedSemester} ${branchLabel} haven't been added yet, so inputs are paused to avoid confusion.`
              : `Verified course inputs for Semester ${selectedSemester} ${branchLabel} are not available yet.`}
          </p>
          <p className="text-xs text-muted-foreground">
            {available.length > 0 ? (
              <>
                Currently live for Semester {selectedSemester}:{' '}
                <span className="font-semibold text-primary">
                  {availableLabels}
                </span>
                .{' '}
              </>
            ) : null}
            Step 1&apos;s Required SGPA calculator above works for any semester.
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
