import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { branches as configuredBranches } from '@/components/secondyear/data';

const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const CYCLES = [
  { value: 'physics', label: 'Physics Cycle' },
  { value: 'chemistry', label: 'Chemistry Cycle' },
];

const EMPTY_SUBJECT = {
  alias: '',
  name: '',
  credits: 3,
  mse: true,
  sse: true,
  maxMSE: 40,
  mseScale: 30,
  maxCIA: 30,
  ciaScale: 30,
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function withIds(subjects) {
  return subjects.map((s) => ({
    ...EMPTY_SUBJECT,
    ...s,
    mseScale: s.mse === false ? '' : (s.mseScale ?? EMPTY_SUBJECT.mseScale),
    ciaScale: s.ciaScale ?? (s.maxCIA != null ? s.maxCIA : EMPTY_SUBJECT.ciaScale),
    _id: uid(),
  }));
}

function stripIds(subjects) {
  return subjects.map((subject) => {
    const rest = { ...subject };
    delete rest._id;
    const mse = Boolean(rest.mse);
    const out = {
      alias: String(rest.alias || '').trim(),
      name: String(rest.name || '').trim(),
      credits: Number(rest.credits),
      mse,
      sse: Boolean(rest.sse),
      maxMSE: mse ? Number(rest.maxMSE) : 0,
      maxCIA: Number(rest.maxCIA),
    };
    const mseScale = rest.mseScale;
    if (mse && mseScale !== '' && mseScale != null && !Number.isNaN(Number(mseScale))) {
      out.mseScale = Number(mseScale);
    }
    const ciaScale = rest.ciaScale;
    if (ciaScale !== '' && ciaScale != null && !Number.isNaN(Number(ciaScale))) {
      out.ciaScale = Number(ciaScale);
    }
    return out;
  });
}

function FieldLabel({ children, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
      {children}
    </label>
  );
}

function TextInput({ className = '', ...props }) {
  return (
    <input
      {...props}
      className={`h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 ${className}`}
    />
  );
}

function NumberInput({ className = '', ...props }) {
  return (
    <input
      {...props}
      type="number"
      className={`h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 ${className}`}
    />
  );
}

export default function SubjectEditorPage() {
  const [semester, setSemester] = useState('5');
  const [branch, setBranch] = useState(configuredBranches[0]?.value || 'cse');
  const [cycle, setCycle] = useState('physics');
  const [customBranch, setCustomBranch] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [useCustomBranch, setUseCustomBranch] = useState(false);
  const [subjects, setSubjects] = useState([withIds([EMPTY_SUBJECT])[0]]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [fileExists, setFileExists] = useState(false);

  const isCycleSemester = semester === '1' || semester === '2';
  const activeBranch = isCycleSemester
    ? cycle
    : useCustomBranch
      ? customBranch.trim().toLowerCase()
      : branch;
  const activeLabel = isCycleSemester
    ? (CYCLES.find((c) => c.value === cycle)?.label || cycle)
    : useCustomBranch
      ? customLabel.trim()
      : (configuredBranches.find((b) => b.value === branch)?.label || branch.toUpperCase());

  const targetPath = useMemo(() => {
    if (!activeBranch) return '';
    return `src/components/secondyear/data/sem${semester}/${activeBranch}.js`;
  }, [semester, activeBranch]);

  useEffect(() => {
    if (useCustomBranch || !activeBranch || !semester) return;
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setStatus(null);
      try {
        const res = await fetch(`/__dev/api/subjects?semester=${encodeURIComponent(semester)}&branch=${encodeURIComponent(activeBranch)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load');
        if (cancelled) return;
        const loaded = Array.isArray(data.subjects) ? data.subjects : [];
        setSubjects(loaded.length > 0 ? withIds(loaded) : [withIds([EMPTY_SUBJECT])[0]]);
        setFileExists(Boolean(data.exists));
      } catch (err) {
        if (cancelled) return;
        setStatus({ type: 'error', message: err.message || 'Failed to load subjects' });
        setSubjects([withIds([EMPTY_SUBJECT])[0]]);
        setFileExists(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [semester, activeBranch, useCustomBranch]);

  const updateSubject = (id, patch) => {
    setSubjects((prev) => prev.map((s) => (s._id === id ? { ...s, ...patch } : s)));
  };

  const addSubject = () => {
    setSubjects((prev) => [...prev, withIds([EMPTY_SUBJECT])[0]]);
  };

  const removeSubject = (id) => {
    setSubjects((prev) => {
      const next = prev.filter((s) => s._id !== id);
      return next.length > 0 ? next : [withIds([EMPTY_SUBJECT])[0]];
    });
  };

  const moveSubject = (id, direction) => {
    setSubjects((prev) => {
      const index = prev.findIndex((s) => s._id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const save = async () => {
    const br = activeBranch;
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(br)) {
      setStatus({ type: 'error', message: 'Branch value must be lowercase letters/numbers/hyphen/underscore (e.g. cse, ai_ml).' });
      return;
    }
    const cleaned = stripIds(subjects).filter((s) => s.alias || s.name);
    if (cleaned.length === 0) {
      setStatus({ type: 'error', message: 'Add at least one subject with alias and name.' });
      return;
    }
    for (const s of cleaned) {
      if (!s.alias || !s.name) {
        setStatus({ type: 'error', message: 'Every subject needs alias and name.' });
        return;
      }
    }

    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/__dev/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semester,
          branch: br,
          label: activeLabel,
          subjects: cleaned,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      setStatus({ type: 'success', message: `Saved ${data.count} subjects to ${data.file}. Index updated.` });
      setFileExists(true);
      if (useCustomBranch && !isCycleSemester) {
        setUseCustomBranch(false);
        setBranch(br);
        setCustomBranch('');
        setCustomLabel('');
      }
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Dev only · local
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Subject Data Editor</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Create or update semester/branch subject files in <code className="rounded bg-muted px-1 py-0.5 text-xs">src/components/secondyear/data</code>.
            </p>
          </div>
          <a
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
          >
            Back to app
          </a>
        </div>

        <div className="mb-6 grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="dev-semester">Semester</FieldLabel>
            <select
              id="dev-semester"
              value={semester}
              onChange={(e) => {
                const next = e.target.value;
                setSemester(next);
                if (next === '1' || next === '2') {
                  setUseCustomBranch(false);
                }
              }}
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>{s}{s === '1' ? 'st' : s === '2' ? 'nd' : s === '3' ? 'rd' : 'th'} Sem</option>
              ))}
            </select>
          </div>

          {isCycleSemester ? (
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="dev-cycle">Cycle</FieldLabel>
              <select
                id="dev-cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
              >
                {CYCLES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="dev-branch">Branch</FieldLabel>
              <select
                id="dev-branch"
                value={useCustomBranch ? '__custom__' : branch}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setUseCustomBranch(true);
                    setSubjects([withIds([EMPTY_SUBJECT])[0]]);
                    setFileExists(false);
                  } else {
                    setUseCustomBranch(false);
                    setBranch(e.target.value);
                  }
                }}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
              >
                {configuredBranches.map((b) => (
                  <option key={b.value} value={b.value}>{b.label} ({b.value})</option>
                ))}
                <option value="__custom__">+ New branch...</option>
              </select>
            </div>
          )}

          {useCustomBranch && !isCycleSemester && (
            <>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="dev-branch-value">New branch value</FieldLabel>
                <TextInput
                  id="dev-branch-value"
                  value={customBranch}
                  onChange={(e) => setCustomBranch(e.target.value)}
                  placeholder="e.g. ise"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="dev-branch-label">New branch label</FieldLabel>
                <TextInput
                  id="dev-branch-label"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="e.g. ISE"
                />
              </div>
            </>
          )}

          {!useCustomBranch && (
            <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-2">
              <FieldLabel>Target file</FieldLabel>
              <div className="flex h-10 items-center rounded-lg border border-border bg-muted/40 px-3 text-xs text-muted-foreground">
                <span className="truncate">{targetPath || 'Select semester and branch'}</span>
                <span className={`ml-auto shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${fileExists ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {loading ? 'loading...' : fileExists ? 'existing file' : 'new file'}
                </span>
              </div>
            </div>
          )}
        </div>

        {status && (
          <div
            className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
              status.type === 'error'
                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                : 'border-primary/30 bg-primary/10 text-primary'
            }`}
          >
            {status.message}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-3">Order</th>
                <th className="px-3 py-3">Alias</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Credits</th>
                <th className="px-3 py-3">MSE</th>
                <th className="px-3 py-3">SSE</th>
                <th className="px-3 py-3">Max MSE</th>
                <th className="px-3 py-3">MSE Scale</th>
                <th className="px-3 py-3">Max CIA</th>
                <th className="px-3 py-3">CIA Scale</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s, idx) => (
                <tr key={s._id} className="border-t border-border align-top">
                  <td className="px-3 py-2">
                    <div className="flex h-10 items-center gap-2">
                      <span className="w-4 text-center text-xs font-semibold text-muted-foreground">
                        {idx + 1}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveSubject(s._id, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${s.alias || `row ${idx + 1}`} up`}
                          title="Move up"
                          className="flex h-4 w-6 items-center justify-center rounded border border-border bg-card text-muted-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ChevronUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSubject(s._id, 1)}
                          disabled={idx === subjects.length - 1}
                          aria-label={`Move ${s.alias || `row ${idx + 1}`} down`}
                          title="Move down"
                          className="flex h-4 w-6 items-center justify-center rounded border border-border bg-card text-muted-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ChevronDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <TextInput value={s.alias} onChange={(e) => updateSubject(s._id, { alias: e.target.value })} placeholder="ASSP" className="min-w-24" />
                  </td>
                  <td className="px-3 py-2">
                    <TextInput value={s.name} onChange={(e) => updateSubject(s._id, { name: e.target.value })} placeholder="Subject name" className="min-w-64" />
                  </td>
                  <td className="px-3 py-2">
                    <NumberInput value={s.credits} min={0} step={1} onChange={(e) => updateSubject(s._id, { credits: e.target.value })} className="min-w-20" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex h-10 items-center">
                      <input
                        type="checkbox"
                        checked={Boolean(s.mse)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          updateSubject(s._id, {
                            mse: checked,
                            ...(checked
                              ? {
                                  maxMSE: Number(s.maxMSE) > 0 ? s.maxMSE : 40,
                                  mseScale:
                                    s.mseScale !== '' && s.mseScale != null
                                      ? s.mseScale
                                      : 30,
                                }
                              : { maxMSE: 0, mseScale: '' }),
                          });
                        }}
                        className="h-4 w-4 accent-primary"
                        aria-label={`MSE for row ${idx + 1}`}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex h-10 items-center">
                      <input type="checkbox" checked={Boolean(s.sse)} onChange={(e) => updateSubject(s._id, { sse: e.target.checked })} className="h-4 w-4 accent-primary" aria-label={`SSE for row ${idx + 1}`} />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <NumberInput
                      value={s.maxMSE}
                      min={0}
                      step={1}
                      disabled={!s.mse}
                      onChange={(e) => updateSubject(s._id, { maxMSE: e.target.value })}
                      className="min-w-24 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <NumberInput
                      value={s.mseScale ?? ''}
                      min={0}
                      step={1}
                      disabled={!s.mse}
                      onChange={(e) => updateSubject(s._id, { mseScale: e.target.value })}
                      placeholder={s.mse ? '30' : '—'}
                      className="min-w-24 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <NumberInput
                      value={s.maxCIA}
                      min={0}
                      step={1}
                      onChange={(e) => updateSubject(s._id, { maxCIA: e.target.value })}
                      aria-label={`Max CIA for row ${idx + 1}`}
                      className="min-w-24"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <NumberInput
                      value={s.ciaScale ?? ''}
                      min={0}
                      step={1}
                      onChange={(e) => updateSubject(s._id, { ciaScale: e.target.value })}
                      placeholder={String(s.maxCIA ?? 30)}
                      aria-label={`CIA Scale for row ${idx + 1}`}
                      className="min-w-24"
                    />
                    {Number(s.maxCIA) > 0 &&
                      s.ciaScale !== '' &&
                      s.ciaScale != null &&
                      Number(s.ciaScale) !== Number(s.maxCIA) && (
                        <div className="mt-1 text-[11px] font-medium text-primary">
                          {s.maxCIA} → {s.ciaScale}
                        </div>
                      )}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => removeSubject(s._id)}
                      className="h-10 rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={addSubject}
            className="h-10 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
          >
            + Add subject
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || loading}
            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save JS file'}
          </button>
          <span className="text-xs text-muted-foreground">
            Saves to <code className="rounded bg-muted px-1 py-0.5">{targetPath || '...'}</code> and updates <code className="rounded bg-muted px-1 py-0.5">data/index.js</code>.
          </span>
        </div>
      </div>
    </div>
  );
}
