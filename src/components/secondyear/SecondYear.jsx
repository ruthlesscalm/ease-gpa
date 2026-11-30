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
    const branchLabel = getBranchLabel(selectedBranch);
    const isSem3Pending = selectedSemester === '3';

    return (
      <div className="flex w-full flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-muted/20 px-5 py-10 text-center dark:border-[#31445c] dark:bg-[#131a24]/60">
        <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-border bg-card text-primary dark:border-[#31445c] dark:bg-[#1b2636]">
          <Clock className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-2">
          <div className="inline-flex items-center rounded-full border border-amber-600/25 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-[#dbc074]/30 dark:bg-[#dbc074]/10 dark:text-[#dbc074]">
            {isSem3Pending ? 'Syllabus Update Pending' : 'Coming Soon'}
          </div>
          <h3 className="text-lg font-bold text-foreground">
            {branchLabel} — Semester {selectedSemester}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isSem3Pending
              ? `Course weights and credits for 3rd Semester ${branchLabel} haven't been updated for the latest syllabus yet, so old inputs are paused to avoid confusion.`
              : `Verified course inputs for Semester ${selectedSemester} ${branchLabel} are not available yet.`}
          </p>
          <p className="text-xs text-muted-foreground">
            Currently live and verified:{' '}
            <span className="font-semibold text-primary">
              3rd Semester — CSE &amp; CST
            </span>
            . Step 1&apos;s Required SGPA calculator above works for any semester.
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
