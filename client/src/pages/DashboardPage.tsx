import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  FileSearch,
  Layers,
  Plus,
  Search,
  Sparkles,
  Telescope,
  X,
} from 'lucide-react';
import { ResearchCard } from '../components/dashboard/ResearchCard';
import { Button, buttonClasses } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { useDebounce } from '../hooks/useDebounce';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { researchApi } from '../services/research';
import type { Overview, ProjectSummary } from '../types';
import { isActiveStatus } from '../utils/constants';
import { cn } from '../utils/cn';
import { formatNumber } from '../utils/format';

type StatusFilter = 'all' | 'completed' | 'running' | 'failed';

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'running', label: 'Running' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
];

export default function DashboardPage({ savedOnly = false }: { savedOnly?: boolean }) {
  useDocumentTitle(savedOnly ? 'Saved reports' : 'Research workspace');
  const navigate = useNavigate();
  const { toast } = useToast();

  const [overview, setOverview] = useState<Overview | null>(null);
  const [items, setItems] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [quickTopic, setQuickTopic] = useState('');

  const [renaming, setRenaming] = useState<ProjectSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleting, setDeleting] = useState<ProjectSummary | null>(null);
  const [busy, setBusy] = useState(false);

  const requestId = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const id = ++requestId.current;
      if (!silent) setLoading(true);
      try {
        const [o, list] = await Promise.all([
          researchApi.overview(),
          researchApi.list({ search: debouncedSearch.trim() || undefined, saved: savedOnly }),
        ]);
        if (id !== requestId.current) return;
        setOverview(o);
        setItems(list.items);
        setError(null);
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err instanceof Error ? err.message : 'Could not load your research.');
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [debouncedSearch, savedOnly],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Refresh the list while visible projects are still running.
  const hasRunning = useMemo(() => items.some((item) => isActiveStatus(item.status)), [items]);
  useEffect(() => {
    if (!hasRunning) return;
    const timer = window.setInterval(() => void load(true), 6000);
    return () => window.clearInterval(timer);
  }, [hasRunning, load]);

  const visible = useMemo(
    () =>
      items.filter((item) => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'running') return isActiveStatus(item.status);
        if (statusFilter === 'completed') return item.status === 'COMPLETED';
        return item.status === 'FAILED';
      }),
    [items, statusFilter],
  );

  const startQuick = () => {
    const q = quickTopic.trim();
    navigate(`/app/new${q ? `?topic=${encodeURIComponent(q)}` : ''}`);
  };

  const openRename = (item: ProjectSummary) => {
    setRenaming(item);
    setRenameValue(item.title);
  };

  const confirmRename = async () => {
    if (!renaming) return;
    const title = renameValue.trim();
    if (title.length < 2) {
      toast('error', 'A title needs at least 2 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await researchApi.rename(renaming.id, title);
      setItems((prev) => prev.map((item) => (item.id === renaming.id ? { ...item, title: res.project.title } : item)));
      toast('success', 'Project renamed.');
      setRenaming(null);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not rename the project.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await researchApi.remove(deleting.id);
      setItems((prev) => prev.filter((item) => item.id !== deleting.id));
      setOverview((prev) => (prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev));
      toast('success', 'Project deleted.');
      setDeleting(null);
      void load(true);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not delete the project.');
    } finally {
      setBusy(false);
    }
  };

  const toggleSave = async (item: ProjectSummary) => {
    try {
      const res = item.isSaved ? await researchApi.unsave(item.id) : await researchApi.save(item.id);
      if (savedOnly && !res.isSaved) {
        setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      } else {
        setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, isSaved: res.isSaved } : entry)));
      }
      toast('success', res.isSaved ? 'Report saved.' : 'Report removed from saved.');
      void researchApi.overview().then(setOverview).catch(() => undefined);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update the saved state.');
    }
  };

  const statCards = [
    { label: 'Research projects', value: overview?.total ?? 0, icon: Layers, tone: 'border-ink/15 bg-paper text-brand-600', bar: 'bg-brand-500' },
    { label: 'Completed reports', value: overview?.completed ?? 0, icon: CheckCircle2, tone: 'border-ink/15 bg-paper text-emerald-600', bar: 'bg-emerald-500' },
    { label: 'Sources discovered', value: overview?.sources ?? 0, icon: FileSearch, tone: 'border-ink/15 bg-paper text-sky-500', bar: 'bg-sky-400' },
    { label: 'Findings extracted', value: overview?.findings ?? 0, icon: Sparkles, tone: 'border-ink/15 bg-paper text-amber-500', bar: 'bg-amber-400' },
  ];

  return (
    <div className="pb-20">
      <header className="border-b border-line bg-paper/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-brand-600">Index / Workspace</p>
            <h1 className="mt-1 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.02em] text-ink">{savedOnly ? 'Saved reports' : 'Research workspace'}</h1>
          </div>
          <Link to="/app/new" className={buttonClasses('primary', 'md')}>
            <Plus className="h-4 w-4" aria-hidden /> New research
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {!savedOnly && (
          <section className="panel-dark relative overflow-hidden border border-ink p-6 text-paper shadow-[6px_6px_0_0_rgba(20,19,15,0.16)] sm:p-8">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.12]" aria-hidden />
            <div className="relative">
              <p className="flex items-center gap-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-300">
                <span className="h-2 w-2 bg-brand-500" aria-hidden /> New research
              </p>
              <h2 className="mt-3 font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.02em] text-paper sm:text-[2.5rem]">What should the agent investigate?</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper/65">
                Enter a question or topic. Next, choose the depth, scope and preferred sources — or keep the defaults and start right away.
              </p>
              <div className="mt-6 border border-ink bg-card p-2">
                <label htmlFor="quick-topic" className="sr-only">
                  Research topic or question
                </label>
                <textarea
                  id="quick-topic"
                  value={quickTopic}
                  onChange={(event) => setQuickTopic(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      startQuick();
                    }
                  }}
                  rows={2}
                  maxLength={2000}
                  placeholder="e.g. How have heat pump subsidies changed adoption rates in Europe?"
                  className="w-full resize-none bg-transparent px-3.5 pb-2 pt-3 text-[15px] leading-relaxed text-ink placeholder:text-muted focus:outline-none"
                />
                <div className="flex items-center justify-end border-t border-ink/10 px-1.5 pb-1 pt-2">
                  <Button onClick={startQuick} size="md">
                    Configure research <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}

        {savedOnly && (
          <section className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[3px] border border-brand-500/25 bg-brand-500/10 text-brand-600">
                <Bookmark className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-[1.5rem] font-semibold text-ink">Reports you marked as important</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {overview ? `${overview.saved} saved report${overview.saved === 1 ? '' : 's'}.` : 'Loading…'} Save a report from the viewer to find it here.
                </p>
              </div>
            </div>
            <Link to="/app" className={buttonClasses('secondary', 'md')}>
              Back to dashboard
            </Link>
          </section>
        )}

        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="card card-hover relative overflow-hidden p-4 sm:p-5">
              <div className={cn('absolute inset-x-0 top-0 h-[3px]', card.bar)} aria-hidden />
              <div className="flex items-start justify-between gap-3">
                <p className="pt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{card.label}</p>
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center border', card.tone)}>
                  <card.icon className="h-4 w-4" aria-hidden />
                </span>
              </div>
              <p className="mt-1 font-display text-[2.2rem] font-semibold leading-none tracking-tight text-ink">{formatNumber(card.value)}</p>
            </div>
          ))}
        </section>

        <section className="mt-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-ink">{savedOnly ? 'Saved reports' : 'Research history'}</h2>
              <p className="mt-0.5 text-sm text-muted">
                {loading && items.length === 0 ? 'Loading…' : `${visible.length} project${visible.length === 1 ? '' : 's'}`}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search title or question"
                  aria-label="Search research projects"
                  className="h-10 py-2 pl-10 pr-9"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-[2px] p-1 text-muted hover:text-ink-soft"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="flex gap-1 rounded-[3px] border border-ink/15 bg-card p-1">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setStatusFilter(filter.value)}
                    className={cn(
                      'rounded-[3px] px-3 py-1.5 text-xs font-medium transition',
                      statusFilter === filter.value ? 'bg-ink text-paper' : 'text-muted hover:text-ink',
                    )}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-rose-500/25 bg-rose-500/[0.07] px-4 py-3 text-sm text-rose-500">
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={() => void load()}>
                Try again
              </Button>
            </div>
          )}

          <div className="mt-5 space-y-3">
            {loading && items.length === 0 && (
              <>
                {[0, 1, 2].map((n) => (
                  <div key={n} className="card flex animate-pulse items-start gap-4 p-5">
                    <div className="h-10 w-10 rounded-[3px] bg-ink/[0.045]" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-3.5 w-1/3 rounded-full bg-ink/[0.06]" />
                      <div className="h-3 w-3/4 rounded-full bg-ink/[0.045]" />
                      <div className="h-2.5 w-1/4 rounded-full bg-ink/[0.045]" />
                    </div>
                  </div>
                ))}
              </>
            )}

            {!loading && visible.length === 0 && !error && (
              <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-[3px] border border-brand-500/25 bg-brand-500/10 text-brand-600">
                  {savedOnly ? <Bookmark className="h-5 w-5" aria-hidden /> : <Telescope className="h-5 w-5" aria-hidden />}
                </span>
                <h3 className="mt-4 font-display text-[1.5rem] font-semibold text-ink">
                  {debouncedSearch
                    ? 'No projects match your search'
                    : savedOnly
                      ? 'No saved reports yet'
                      : statusFilter !== 'all'
                        ? 'Nothing with this status'
                        : 'Your first research project starts here'}
                </h3>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
                  {debouncedSearch
                    ? 'Try a different word, or clear the search to see everything.'
                    : savedOnly
                      ? 'Open a completed report and press Save to keep it here.'
                      : 'Ask a question. Vellum will plan the research, gather real sources, verify the claims and write a cited report.'}
                </p>
                {!savedOnly && !debouncedSearch && (
                  <Link to="/app/new" className={buttonClasses('primary', 'md', 'mt-6')}>
                    <Plus className="h-4 w-4" aria-hidden /> Start research
                  </Link>
                )}
              </div>
            )}

            {visible.map((item) => (
              <ResearchCard key={item.id} item={item} onRename={openRename} onDelete={setDeleting} onToggleSave={toggleSave} />
            ))}
          </div>
        </section>
      </div>

      {/* Rename modal */}
      <Modal
        open={Boolean(renaming)}
        onClose={() => (!busy ? setRenaming(null) : undefined)}
        title="Rename research project"
        description="Give this project a short, recognisable name."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenaming(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void confirmRename()} loading={busy}>
              Save name
            </Button>
          </>
        }
      >
        <label htmlFor="rename-title" className="sr-only">
          Project title
        </label>
        <Input
          id="rename-title"
          autoFocus
          value={renameValue}
          maxLength={140}
          onChange={(event) => setRenameValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void confirmRename();
          }}
          placeholder="Project title"
        />
      </Modal>

      {/* Delete modal */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => (!busy ? setDeleting(null) : undefined)}
        title="Delete this research project?"
        description="This permanently removes the plan, sources, findings and report. It cannot be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={busy}>
              Keep it
            </Button>
            <Button variant="danger" onClick={() => void confirmDelete()} loading={busy}>
              Delete project
            </Button>
          </>
        }
      >
        <p className="rounded-[3px] border border-line bg-ink/[0.03] px-4 py-3 text-sm text-ink-soft">{deleting?.title}</p>
      </Modal>
    </div>
  );
}
