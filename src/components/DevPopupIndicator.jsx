import { useEffect, useState } from 'react';
import { Ban, CircleCheck, Radio, Timer } from 'lucide-react';

const BLOCKER_INFO = {
  incomplete: { label: 'Waiting for complete results', Icon: Timer },
  'opted-out': { label: 'Blocked · opted out', Icon: Ban },
  open: { label: 'Popup is open', Icon: CircleCheck },
  'theme-picker': { label: 'Paused · theme picker open', Icon: Timer },
  tutorial: { label: 'Paused · quick guide open', Icon: Timer },
  'reset-confirm': { label: 'Paused · reset confirmation open', Icon: Timer },
  'shown-today': { label: 'Blocked · already shown today', Icon: Ban },
};

export default function DevPopupIndicator({
  blocker,
  deadlineRef,
  delayMs,
  detail,
  isAuto,
}) {
  const [now, setNow] = useState(() => Date.now());
  const [deadline, setDeadline] = useState(null);

  // Dev-only polling: copy the timer deadline out of the ref so rendering
  // never has to read a ref, and stay live while the timer is counting down.
  useEffect(() => {
    const timerId = setInterval(() => {
      setDeadline(deadlineRef.current);
      setNow(Date.now());
    }, 100);
    return () => clearInterval(timerId);
  }, [deadlineRef]);

  const isArmed = blocker === null;
  const remainingMs =
    isArmed && deadline != null
      ? Math.max(0, deadline - now)
      : isArmed
        ? delayMs
        : 0;
  const remaining = Math.ceil(remainingMs / 1000);
  const progress = isArmed
    ? Math.min(100, Math.max(0, ((delayMs - remainingMs) / delayMs) * 100))
    : 0;
  const info = blocker ? BLOCKER_INFO[blocker] : null;
  const Icon = isArmed ? Radio : info.Icon;

  const message = isArmed
    ? `Triggers in ${remaining}s`
    : blocker === 'incomplete'
      ? `Waiting on ${detail}`
      : blocker === 'open'
        ? `Open now · ${isAuto ? 'auto' : 'manual'}`
        : info.label;

  return (
    <div
      role="status"
      aria-label="Dev popup status"
      className="pointer-events-none fixed bottom-3 left-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-lg border border-border bg-popover px-2.5 py-2 text-xs text-popover-foreground shadow-lg"
    >
      <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[0.625rem] font-bold tracking-wider text-primary">
        DEV
      </span>
      <Icon
        className={`h-4 w-4 shrink-0 ${isArmed ? 'text-primary' : 'text-muted-foreground'}`}
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="font-semibold">Support popup</span>
        <span className="truncate text-muted-foreground">{message}</span>
      </div>
      {isArmed && (
        <span className="hidden h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted sm:block">
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-200 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </span>
      )}
    </div>
  );
}
