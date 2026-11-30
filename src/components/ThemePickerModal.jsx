import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Moon, Palette, Search, Sun, X } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const MODE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

function ThemeSwatchRow({ swatches }) {
  return (
    <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
      {swatches.map((hex, index) => (
        <span
          key={`${hex}-${index}`}
          className="h-3 w-3 rounded-full ring-1 ring-black/15 dark:ring-white/15"
          style={{ backgroundColor: hex }}
        />
      ))}
    </span>
  );
}

function ThemePickerDialog({ onClose }) {
  const { theme, themes, setTheme, previewTheme, resetPreview } = useTheme();
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const searchRef = useRef(null);

  useEffect(() => {
    searchRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        resetPreview();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, resetPreview]);

  const counts = useMemo(() => {
    let dark = 0;
    let light = 0;
    for (const item of themes) {
      if (item.mode === 'dark') dark += 1;
      else light += 1;
    }
    return { all: themes.length, dark, light };
  }, [themes]);

  const filteredThemes = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return themes.filter((item) => {
      if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
      if (!normalized) return true;
      return (
        item.label.toLowerCase().includes(normalized) ||
        item.id.toLowerCase().includes(normalized)
      );
    });
  }, [themes, modeFilter, query]);

  const handleDismiss = () => {
    resetPreview();
    onClose();
  };

  const handleSelect = (themeId) => {
    setTheme(themeId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-picker-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleDismiss();
      }}
    >
      <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-field text-primary">
              <Palette className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="theme-picker-title"
                className="text-base font-bold tracking-tight text-foreground"
              >
                Theme Palette
              </h2>
              <p className="text-xs text-muted-foreground">
                Hover to preview · Click to apply ({themes.length} themes)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close theme picker"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-field text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search + Dark/Light Filters */}
        <div className="flex flex-col gap-2.5 border-b border-border bg-well/60 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search themes (e.g. nightfox, serika, nord)..."
              aria-label="Search themes"
              className="h-9 w-full rounded-xl border border-input bg-field pr-8 pl-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:border-field-hover focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className="flex items-center gap-1 rounded-xl border border-border bg-field p-1"
            role="group"
            aria-label="Filter themes by mode"
          >
            {MODE_FILTERS.map((filter) => {
              const isActive = modeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setModeFilter(filter.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-well hover:text-foreground'
                  )}
                >
                  {filter.id === 'dark' && (
                    <Moon className="h-3 w-3" aria-hidden="true" />
                  )}
                  {filter.id === 'light' && (
                    <Sun className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{filter.label}</span>
                  <span
                    className={cn(
                      'text-[0.6875rem] tabular-nums',
                      isActive ? 'opacity-85' : 'opacity-65'
                    )}
                  >
                    {counts[filter.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme Grid */}
        <div
          className="overflow-y-auto p-3 sm:p-4"
          onMouseLeave={resetPreview}
        >
          {filteredThemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-field px-4 py-10 text-center">
              <p className="text-sm font-semibold text-foreground">
                No themes matched &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setModeFilter('all');
                }}
                className="mt-2 cursor-pointer text-xs font-semibold text-primary hover:underline"
              >
                Show all themes
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredThemes.map((item) => {
                const isSelected = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    onMouseEnter={() => previewTheme(item.id)}
                    onFocus={() => previewTheme(item.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      'group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      isSelected
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-field hover:border-field-hover hover:bg-well'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                          isSelected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-well text-muted-foreground'
                        )}
                      >
                        {isSelected ? (
                          <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                        ) : item.mode === 'dark' ? (
                          <Moon className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Sun className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-foreground">
                          {item.label}
                        </div>
                        <div className="text-[0.6875rem] capitalize text-muted-foreground">
                          {item.mode}
                        </div>
                      </div>
                    </div>

                    <ThemeSwatchRow swatches={item.swatches} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Monkeytype-inspired theme switcher modal with instant hover previews and
 * dark/light filtering.
 */
export function ThemePickerModal({ open, onClose }) {
  if (!open) return null;
  return <ThemePickerDialog onClose={onClose} />;
}
