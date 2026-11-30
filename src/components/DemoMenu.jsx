import { useEffect, useRef, useState } from 'react';
import { ChevronDown, FlaskConical } from 'lucide-react';
import { DEMO_SCENARIOS } from '@/components/demoScenarios';

export default function DemoMenu({ onApply }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        id="demo-trigger"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Load demo data"
        className="flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-primary sm:h-11 sm:px-2.5"
      >
        <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Demo</span>
        <ChevronDown
          className={`hidden h-3.5 w-3.5 shrink-0 transition-transform sm:block ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Demo scenarios"
          className="absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
            <span className="text-xs font-bold tracking-wider uppercase">
              Demo scenarios
            </span>
            <span className="rounded bg-muted px-1.5 py-0.5 text-[0.625rem] font-semibold text-muted-foreground">
              dev only
            </span>
          </div>
          <div className="max-h-[min(70vh,25rem)] overflow-y-auto p-1.5">
            {DEMO_SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onApply(scenario);
                  setOpen(false);
                }}
                className="flex w-full cursor-pointer flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                <span className="text-sm font-semibold">{scenario.label}</span>
                <span className="text-xs text-muted-foreground">
                  {scenario.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
