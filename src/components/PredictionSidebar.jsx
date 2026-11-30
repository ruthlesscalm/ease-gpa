import { memo } from 'react';
import { getGradeFromMarks } from '@/lib/grading';

const BADGE_DOT_COLORS = [
  'bg-blue-600 dark:bg-[#7aa6e0]',
  'bg-purple-600 dark:bg-[#9d79d6]',
  'bg-cyan-500 dark:bg-[#63cdcf]',
  'bg-emerald-600 dark:bg-[#81b29a]',
  'bg-amber-500 dark:bg-[#dbc074]',
  'bg-rose-500 dark:bg-[#d46a84]',
  'bg-indigo-600 dark:bg-[#86abdc]',
  'bg-teal-600 dark:bg-[#63cdcf]',
];

const GRADE_BADGE_STYLES = {
  O: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:border-[#81b29a]/40 dark:bg-[#81b29a]/12 dark:text-[#98c9b0]',
  'A+': 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:border-[#7aa6e0]/40 dark:bg-[#7aa6e0]/12 dark:text-[#8bb5ea]',
  A: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:border-[#63cdcf]/35 dark:bg-[#63cdcf]/10 dark:text-[#63cdcf]',
  'B+': 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:border-[#dbc074]/35 dark:bg-[#dbc074]/12 dark:text-[#dbc074]',
  B: 'border-orange-500/40 bg-orange-500/10 text-orange-600 dark:border-[#f4a261]/35 dark:bg-[#f4a261]/12 dark:text-[#f4a261]',
  C: 'border-yellow-500/40 bg-yellow-500/10 text-yellow-600 dark:border-[#dbc074]/30 dark:bg-[#dbc074]/10 dark:text-[#dbc074]',
  P: 'border-slate-500/40 bg-slate-500/10 text-slate-600 dark:border-[#8a9bb2]/30 dark:bg-[#8a9bb2]/10 dark:text-[#aeafb0]',
  F: 'border-red-500/40 bg-red-500/10 text-red-600 dark:border-[#d46a84]/40 dark:bg-[#d46a84]/12 dark:text-[#e08298]',
};

function getClassification(sgpa, targetSGPA) {
  if (sgpa == null || isNaN(sgpa) || sgpa <= 0) {
    return {
      title: 'Enter Marks',
      icon: '🎯',
      desc: 'Fill in your marks on the left to see live prediction.',
    };
  }

  if (targetSGPA != null && targetSGPA > 0) {
    if (sgpa >= targetSGPA) {
      return {
        title: 'Target Met! 🎉',
        icon: '⭐',
        desc: `Predicted SGPA exceeds your ${targetSGPA.toFixed(2)} goal!`,
      };
    }
  }

  if (sgpa >= 9.0) {
    return {
      title: 'Outstanding Distinction',
      icon: '🏆',
      desc: 'Exceptional academic excellence across all subjects!',
    };
  }
  if (sgpa >= 7.75) {
    return {
      title: 'Distinction',
      icon: '🌟',
      desc: 'Top tier performance. Keep pushing!',
    };
  }
  if (sgpa >= 6.75) {
    return {
      title: 'First Class',
      icon: '⭐',
      desc: 'Strong. Boost lowest subject SEE by 10 for Distinction.',
    };
  }
  if (sgpa >= 5.75) {
    return {
      title: 'Second Class',
      icon: '📈',
      desc: 'Good progress. Aim higher on external exams.',
    };
  }
  if (sgpa >= 4.0) {
    return {
      title: 'Pass Class',
      icon: '✓',
      desc: 'Passing threshold secured. Target higher grades!',
    };
  }
  return {
    title: 'Needs Improvement',
    icon: '⚠️',
    desc: 'Higher internal/SEE scores required.',
  };
}

const PredictionSidebar = memo(function PredictionSidebar({
  sgpa,
  results = [],
  targetSGPA,
}) {
  const classification = getClassification(sgpa, targetSGPA);

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-md shadow-indigo-500/5 [contain:layout_style] dark:border-[#31445c] dark:shadow-none">
      {/* ── Top Hero Gradient Card ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#5338ec] via-[#6340ed] to-[#7f42ef] p-6 text-white sm:p-7 dark:border-b dark:border-[#31445c] dark:from-[#131a24] dark:via-[#192330] dark:to-[#1f2c3f] dark:text-[#d8dce2]">
        {/* Zero-cost radial highlight */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_58%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(122,166,224,0.16),transparent_60%)]" />

        {/* Live Status Pill */}
        <div className="relative inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white dark:border dark:border-[#7aa6e0]/35 dark:bg-[#7aa6e0]/12 dark:text-[#8bb5ea]">
          SGPA PREDICTION
        </div>

        {/* Score Gauge & Status Row */}
        <div className="relative mt-5 flex items-center gap-4">
          {/* Circular Score Gauge */}
          <div className="relative flex h-22 w-22 shrink-0 flex-col items-center justify-center rounded-full border-[5px] border-white/30 bg-white/10 sm:h-24 sm:w-24 dark:border-[#7aa6e0]/45 dark:bg-[#131a24]/85">
            <span className="text-2xl font-black leading-none tracking-tight text-white sm:text-3xl dark:text-[#e4e8ee]">
              {sgpa != null && sgpa > 0 ? sgpa.toFixed(2) : '0.00'}
            </span>
            <span className="mt-1 text-[0.65rem] font-bold uppercase tracking-wider text-white/80 dark:text-[#8a9bb2]">
              / 10 SGPA
            </span>
          </div>

          {/* Details */}
          <div className="flex min-w-0 flex-col">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/75 dark:text-[#8a9bb2]">
              Expected SGPA
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl dark:text-[#e4e8ee]">
              {classification.title} {classification.icon}
            </span>
            <p className="mt-0.5 text-xs leading-snug text-white/85 sm:text-[0.8125rem] dark:text-[#aeafb0]">
              {classification.desc}
            </p>
          </div>
        </div>
      </div>

      {/* ── Lower Card Body ── */}
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        {/* Subject Breakdown List */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Subject Breakdown
          </span>

          {results.length === 0 ? (
            <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground dark:border-[#31445c] dark:bg-[#131a24]/60">
              {targetSGPA != null && targetSGPA > 0 && (
                <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 dark:border-[#31445c] dark:bg-[#1b2636]">
                  <span className="font-medium text-foreground">
                    Target Sem SGPA
                  </span>
                  <span className="text-sm font-bold text-primary">
                    {targetSGPA <= 10 ? targetSGPA.toFixed(2) : '> 10.00'}
                  </span>
                </div>
              )}
              <p>
                Select <span className="font-semibold text-foreground">3rd Semester — CSE</span> or{' '}
                <span className="font-semibold text-foreground">CST</span> to calculate subject-wise SGPA and SSE targets.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground">
                  <th scope="col" className="py-2 pr-1.5 text-left text-[0.6875rem] font-semibold uppercase tracking-wider">
                    Subject
                  </th>
                  <th scope="col" className="px-1 py-2 text-right text-[0.6875rem] font-semibold uppercase tracking-wider">
                    CIA
                    <span className="block text-[0.58rem] font-normal opacity-75">/60</span>
                  </th>
                  <th scope="col" className="px-1 py-2 text-right text-[0.6875rem] font-semibold uppercase tracking-wider">
                    SEE
                    <span className="block text-[0.58rem] font-normal opacity-75">/40</span>
                  </th>
                  <th scope="col" className="px-1 py-2 text-right text-[0.6875rem] font-semibold uppercase tracking-wider">
                    Total
                    <span className="block text-[0.58rem] font-normal opacity-75">/100</span>
                  </th>
                  <th scope="col" className="px-1 py-2 text-right text-[0.6875rem] font-semibold uppercase tracking-wider whitespace-nowrap">
                    Cr × Pts
                  </th>
                  <th scope="col" className="py-2 pl-1.5 text-right text-[0.6875rem] font-semibold uppercase tracking-wider">
                    Grade
                  </th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, idx) => {
                  const dotColor = BADGE_DOT_COLORS[idx % BADGE_DOT_COLORS.length];

                  // CIA (internal marks out of 60 for exam subjects)
                  const cia = r.internal ?? 0;
                  const hasInternal =
                    r.type !== 'non-exam' && (cia > 0 || r.hasMarksEntered);
                  const ciaDisplay =
                    r.type === 'non-exam'
                      ? '—'
                      : hasInternal
                        ? cia.toFixed(1)
                        : '—';

                  // SEE /40 taken from the target value:
                  // per-subject target grade -> SSE needed, scaled to /40
                  const hasTarget = Boolean(r.targetGrade) && r.sseInfo != null;
                  const see = hasTarget ? (r.sseInfo.sseScaled ?? 0) : null;
                  const seeDisplay =
                    r.type === 'non-exam'
                      ? '—'
                      : hasTarget
                        ? see.toFixed(1)
                        : '—';

                  // Total /100 = CIA + SEE (scaled to /40)
                  let total = null;
                  if (r.type === 'non-exam') {
                    total = r.hasMarksEntered && !r.hasInvalidMarks ? r.totalMarks : null;
                  } else if (hasInternal && hasTarget) {
                    total = Math.min(100, cia + see);
                  } else if (hasInternal && !r.hasInvalidMarks) {
                    total = r.totalMarks ?? cia;
                  }
                  const totalDisplay =
                    total != null && (total > 0 || r.hasMarksEntered)
                      ? total.toFixed(1)
                      : '—';

                  // Grade + grade points from the displayed total
                  let grade = '—';
                  let gradePoints = 0;
                  if (total != null && (total > 0 || (r.hasMarksEntered && !r.hasInvalidMarks))) {
                    const gi = getGradeFromMarks(total);
                    grade = gi.grade;
                    gradePoints = gi.points;
                  }
                  const hasGrade = grade !== '—';

                  return (
                    <tr
                      key={r.alias}
                      className="border-b border-border/40 last:border-0"
                    >
                      {/* Subject */}
                      <td className="py-2.5 pr-1.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                          <span className="truncate font-bold text-foreground">
                            {r.alias}
                          </span>
                        </div>
                      </td>
                      {/* CIA /60 */}
                      <td className="px-1 py-2.5 text-right whitespace-nowrap text-muted-foreground">
                        {ciaDisplay}
                      </td>
                      {/* SEE /40 */}
                      <td className="px-1 py-2.5 text-right whitespace-nowrap text-muted-foreground">
                        {seeDisplay}
                      </td>
                      {/* Total /100 */}
                      <td className="px-1 py-2.5 text-right font-semibold whitespace-nowrap">
                        {totalDisplay}
                      </td>
                      {/* Credits x Points */}
                      <td className="px-1 py-2.5 text-right whitespace-nowrap text-muted-foreground">
                        {r.credits}cr × {hasGrade ? gradePoints : 0}
                      </td>
                      {/* Grade */}
                      <td className="py-2.5 pl-1.5 text-right">
                        <span
                          className={`inline-flex w-8 items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-bold ${hasGrade && GRADE_BADGE_STYLES[grade]
                            ? GRADE_BADGE_STYLES[grade]
                            : 'border-dashed border-border/80 text-muted-foreground'
                            }`}
                        >
                          {grade}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default PredictionSidebar;
