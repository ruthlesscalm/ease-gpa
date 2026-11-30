import { memo } from 'react';
import { BookOpen } from 'lucide-react';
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
  if (!subjects) {
    const cycleText =
      selectedCycle === 'physics'
        ? 'Physics Cycle'
        : selectedCycle === 'chemistry'
          ? 'Chemistry Cycle'
          : '1st Year';

    return (
      <div className="flex w-full flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-muted/20 px-5 py-10 text-center dark:border-[#31445c] dark:bg-[#131a24]/60">
        <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-border bg-card text-primary dark:border-[#31445c] dark:bg-[#1b2636]">
          <BookOpen className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-2">
          <div className="inline-flex items-center rounded-full border border-amber-600/25 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-[#dbc074]/30 dark:bg-[#dbc074]/10 dark:text-[#dbc074]">
            Syllabus Update in Progress
          </div>
          <h3 className="text-lg font-bold text-foreground">
            {cycleText} (Semester {selectedSemester}) Paused
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The 1st-year engineering syllabus has changed, so previous subject credits and MSE/CIA weights are hidden to prevent incorrect SGPA calculations.
          </p>
          <p className="text-xs text-muted-foreground">
            You can still use <span className="font-semibold text-foreground">Step 1</span> above to calculate your Required Semester SGPA. Currently updated streams:{' '}
            <span className="font-semibold text-primary">3rd Sem CSE &amp; CST</span>.
          </p>
        </div>
      </div>
    );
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
