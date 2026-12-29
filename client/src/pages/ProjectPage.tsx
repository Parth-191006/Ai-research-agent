import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  FileSearch,
  FileText,
  ListChecks,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { ActivityFeed } from '../components/research/ActivityFeed';
import { FindingCard } from '../components/research/FindingCard';
import { SourceCard } from '../components/research/SourceCard';
import { StageStepper } from '../components/research/StageStepper';
import { StatusBadge } from '../components/StatusBadge';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClasses } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useResearchStream } from '../hooks/useResearchStream';
import { researchApi } from '../services/research';
import type {
  Activity,
  ProjectDetail,
  ProjectStatus,
  QueryRow,
  ResearchPlan,
  ResearchStats,
  StreamEvent,
} from '../types';
import { DEPTH_LABEL, STAGES, STAGE_TOTAL, isActiveStatus } from '../utils/constants';
import { cn } from '../utils/cn';
import { formatNumber, formatRelative, formatTime } from '../utils/format';

type Tab = 'live' | 'sources' | 'findings' | 'plan';

const ORIGIN_LABEL: Record<string, string> = {
  plan: 'Research plan',
  verification: 'Verification',
  followup: 'Follow-up',
  gap_probe: 'Gap probe',
};

const FLAGGED = new Set(['SINGLE_SOURCE', 'CONFLICTING', 'OUTDATED', 'UNSUPPORTED', 'POTENTIALLY_BIASED']);

function QueryStatusBadge({ q }: { q: QueryRow }) {
  if (q.status === 'COMPLETED') {
    return (
      <Badge tone="success">
        {q.resultCount} result{q.resultCount === 1 ? '' : 's'}
      </Badge>
    );
  }
  if (q.status === 'FAILED') return <Badge tone="danger">Failed</Badge>;
  if (q.status === 'RUNNING' || q.status === 'PENDING') {
    return (
      <Badge tone="brand">
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-current" aria-hidden /> Searching
      </Badge>
    );
  }
  return <Badge tone="neutral">{q.status}</Badge>;
}

function StatCard({ label, value, note, icon: Icon }: { label: string; value: number; note?: string; icon: typeof FileSearch }) {
  return (
    <div className="card card-hover p-4 sm:p-5">
      <div className="flex items-center gap-2.5 text-muted">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-brand-600">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <p className="text-[13px] font-medium">{label}</p>
      </div>
      <p className="mt-3 font-display text-[2.1rem] font-bold leading-none tracking-[-0.035em] text-ink">{formatNumber(value)}</p>
      {note && <p className="mt-1.5 text-[13px] leading-snug text-muted">{note}</p>}
    </div>
  );
}

function PlanTab({ plan, queries, project }: { plan: ResearchPlan | null; queries: QueryRow[]; project: ProjectDetail['project'] }) {
  if (!plan) {
    return (
      <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted" aria-hidden />
        <p className="mt-3 text-base text-muted">The research plan appears here after the first planning stage.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Target className="h-4 w-4 text-muted" aria-hidden /> Objectives
        </h2>
        <ul className="mt-4 space-y-2.5">
          {plan.objectives.map((objective, i) => (
            <li key={i} className="flex items-start gap-2.5 text-base leading-relaxed text-ink-soft">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/80" aria-hidden />
              {objective}
            </li>
          ))}
        </ul>

        <h3 className="mt-6 text-[13px] font-semibold text-muted">Research questions</h3>
        <ol className="mt-3 space-y-2">
          {plan.researchQuestions.map((question, i) => (
            <li key={i} className="flex items-start gap-2.5 text-base leading-relaxed text-ink-soft">
              <span className="mt-0.5 text-[13px] text-muted">{String(i + 1).padStart(2, '0')}</span>
              {question}
            </li>
          ))}
        </ol>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <ListChecks className="h-4 w-4 text-muted" aria-hidden /> Subtopics
        </h2>
        <div className="mt-4 space-y-3">
          {plan.subtopics.map((subtopic, i) => (
            <div key={i} className="rounded-lg border border-line bg-ink/[0.03] p-4">
              <p className="text-base font-medium text-ink">{subtopic.title}</p>
              {subtopic.description && <p className="mt-1 text-[13px] leading-relaxed text-muted">{subtopic.description}</p>}
              {subtopic.questions.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {subtopic.questions.map((question, j) => (
                    <li key={j} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                      <span className="text-faint" aria-hidden>→</span>
                      {question}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        {(project.geographicScope || project.timePeriod || project.sourceTypes.length > 0 || project.instructions) && (
          <div className="mt-5 space-y-1 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
            {project.geographicScope && <p><span className="text-muted">Geography:</span> {project.geographicScope}</p>}
            {project.timePeriod && <p><span className="text-muted">Time period:</span> {project.timePeriod}</p>}
            {project.sourceTypes.length > 0 && <p><span className="text-muted">Preferred sources:</span> {project.sourceTypes.join(', ')}</p>}
            {project.instructions && <p><span className="text-muted">Instructions:</span> {project.instructions}</p>}
          </div>
        )}
      </section>

      <section className="card p-5 sm:p-6 lg:col-span-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Search className="h-4 w-4 text-muted" aria-hidden /> Search queries
          <span className="text-[13px] font-normal text-muted">({queries.length} run)</span>
        </h2>
        {queries.length === 0 ? (
          <p className="mt-3 text-base text-muted">No searches have been sent yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {queries.map((q) => (
              <li key={q.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="break-words text-base text-ink-soft">{q.query}</p>
                  {q.purpose && <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{q.purpose}</p>}
                  {q.error && <p className="mt-0.5 break-words text-[13px] text-rose-500">{q.error}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Badge tone="neutral" className="text-[13px]">
                    {ORIGIN_LABEL[q.origin] ?? q.origin}
                    {q.round > 0 ? ` · round ${q.round}` : ''}
                  </Badge>
                  <QueryStatusBadge q={q} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stats, setStats] = useState<ResearchStats | null>(null);
  const [live, setLive] = useState<{ status: ProjectStatus; stageIndex: number; error: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('live');
  const [findingFilter, setFindingFilter] = useState<'all' | 'supported' | 'flagged'>('all');
  const [saving, setSaving] = useState(false);

  useDocumentTitle(detail?.project.title ?? 'Research');

  const load = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const data = await researchApi.detail(id);
        setDetail(data);
        setActivities(data.activities);
        setStats(data.stats);
        setLive({ status: data.project.status, stageIndex: data.project.stageIndex, error: data.project.error });
        setLoadError(null);
      } catch (err) {
        if (!silent) setLoadError(err instanceof Error ? err.message : 'Could not load this research project.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const onStreamEvent = useCallback(
    (event: StreamEvent) => {
      if (event.type === 'snapshot' || event.type === 'status') {
        setLive({ status: event.data.status, stageIndex: event.data.stageIndex, error: event.data.error });
        setStats(event.data.stats);
        if (event.type === 'status' && !isActiveStatus(event.data.status)) void load(true);
      } else if (event.type === 'activity') {
        const incoming = event.data.activity;
        setActivities((prev) => (prev.some((item) => item.id === incoming.id) ? prev : [...prev, incoming]));
        setStats(event.data.stats);
      } else if (event.type === 'done') {
        setLive((prev) => ({
          status: event.data.status,
          stageIndex: prev && event.data.status === 'COMPLETED' ? STAGE_TOTAL : prev?.stageIndex ?? 0,
          error: event.data.error ?? null,
        }));
        setStats(event.data.stats);
        void load(true);
      }
    },
    [load],
  );

  const status: ProjectStatus = live?.status ?? detail?.project.status ?? 'PENDING';
  const running = isActiveStatus(status);

  useResearchStream(id, { enabled: running, onEvent: onStreamEvent });

  // Slow polling as a safety net in case the event stream is blocked by a proxy.
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => void load(true), 12000);
    return () => window.clearInterval(timer);
  }, [running, load]);

  const toggleSave = async () => {
    if (!detail?.report || saving) return;
    setSaving(true);
    try {
      const res = detail.isSaved ? await researchApi.unsave(detail.project.id) : await researchApi.save(detail.project.id);
      setDetail((prev) => (prev ? { ...prev, isSaved: res.isSaved } : prev));
      toast('success', res.isSaved ? 'Report saved.' : 'Report removed from saved.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update the saved state.');
    } finally {
      setSaving(false);
    }
  };

  const visibleFindings = useMemo(() => {
    if (!detail) return [];
    if (findingFilter === 'all') return detail.findings;
    if (findingFilter === 'supported') return detail.findings.filter((f) => f.verificationStatus === 'SUPPORTED');
    return detail.findings.filter((f) => FLAGGED.has(f.verificationStatus));
  }, [detail, findingFilter]);

  if (loading && !detail) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-muted" aria-hidden />
        <p className="text-base">Loading research project…</p>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-500" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold text-ink">Could not open this project</h1>
        <p className="mt-2 text-base leading-relaxed text-muted">{loadError ?? 'The project was not found, or it does not belong to your account.'}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="secondary" onClick={() => void load()}>
            Try again
          </Button>
          <Link to="/app" className={buttonClasses('primary', 'md')}>
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { project, plan, queries, sources, findings, report } = detail;
  const currentStats = stats ?? detail.stats;
  const stageIndex = live?.stageIndex ?? project.stageIndex;
  const error = live?.error ?? project.error;
  const completed = status === 'COMPLETED';
  const failed = status === 'FAILED';
  const currentStage = STAGES[Math.min(Math.max(stageIndex, 1), STAGE_TOTAL) - 1];
  const flaggedCount = findings.filter((f) => FLAGGED.has(f.verificationStatus)).length;
  const supportedCount = findings.filter((f) => f.verificationStatus === 'SUPPORTED').length;

  const tabs: { key: Tab; label: string; count?: number; icon: typeof ActivityIcon }[] = [
    { key: 'live', label: 'Live activity', icon: ActivityIcon },
    { key: 'sources', label: 'Sources', count: sources.length, icon: FileSearch },
    { key: 'findings', label: 'Findings', count: findings.length, icon: Sparkles },
    { key: 'plan', label: 'Research plan', icon: ListChecks },
  ];

  return (
    <div className="pb-20">
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:py-8">
        <nav className="flex items-center gap-2 text-[13px] text-muted" aria-label="Breadcrumb">
          <Link to="/app" className="-my-2 inline-flex min-h-10 items-center gap-1.5 py-2 transition hover:text-ink-soft">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Dashboard
          </Link>
          <span className="text-faint">/</span>
          <span className="truncate">Research project</span>
        </nav>

        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              <Badge tone="neutral">{DEPTH_LABEL[project.depth]} depth</Badge>
              {detail.isSaved && (
                <Badge tone="brand">
                  <Bookmark className="h-3 w-3 fill-current" aria-hidden /> Saved
                </Badge>
              )}
              <span className="text-[13px] text-muted">Started {formatRelative(project.createdAt)}</span>
            </div>
            <h1 className="mt-3 break-words font-display text-[2.1rem] font-bold leading-[1.0] tracking-[-0.035em] text-ink sm:text-[2.8rem]">{project.title}</h1>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted">{project.question}</p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {report && (
              <Link to={`/app/research/${project.id}/report`} className={buttonClasses('primary', 'md')}>
                <FileText className="h-4 w-4" aria-hidden /> Open report
              </Link>
            )}
            {report && (
              <Button variant="secondary" onClick={() => void toggleSave()} loading={saving}>
                <Bookmark className={cn('h-4 w-4', detail.isSaved && 'fill-current text-brand-600')} aria-hidden />
                {detail.isSaved ? 'Saved' : 'Save'}
              </Button>
            )}
          </div>
        </div>

        {/* Status panel */}
        <section className="card mt-6 p-5" aria-label="Research status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
                  running && 'border-line bg-paper text-brand-600',
                  completed && 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600',
                  failed && 'border-rose-500/25 bg-rose-500/10 text-rose-500',
                )}
              >
                {running && status !== 'PENDING' && <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />}
                {status === 'PENDING' && <Loader2 className="h-[18px] w-[18px] text-muted" aria-hidden />}
                {completed && <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden />}
                {failed && <AlertTriangle className="h-[18px] w-[18px]" aria-hidden />}
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-ink">
                  {running
                    ? stageIndex > 0
                      ? currentStage.label
                      : 'Research is queued'
                    : completed
                      ? 'Research complete'
                      : 'Research stopped before finishing'}
                </p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                  {running
                    ? stageIndex > 0
                      ? currentStage.description
                      : 'The agent will start in a moment.'
                    : completed
                      ? `Finished ${formatRelative(project.completedAt)} · ${project.llmCalls} AI calls · ${formatNumber(project.tokensUsed)} tokens`
                      : 'The activity log shows where it stopped.'}
                </p>
              </div>
            </div>
            {running && stageIndex > 0 && (
              <p className=" text-[13px] text-muted" aria-live="polite">
                Stage {stageIndex} of {STAGE_TOTAL}
              </p>
            )}
          </div>

          {running && stageIndex > 0 && (
            <div
              className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/[0.045]"
              role="progressbar"
              aria-label="Current research stage"
              aria-valuemin={0}
              aria-valuemax={STAGE_TOTAL}
              aria-valuenow={stageIndex}
            >
              <div
                className="h-full bg-ink transition-all duration-700"
                style={{ width: `${(stageIndex / STAGE_TOTAL) * 100}%` }}
              />
            </div>
          )}
        </section>

        {failed && error && (
          <div role="alert" className="mt-5 rounded-lg border border-rose-500/25 bg-rose-500/[0.07] p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" aria-hidden />
              <div className="min-w-0">
                <p className="text-base font-semibold text-rose-500">What went wrong</p>
                <p className="mt-1 break-words text-base leading-relaxed text-rose-500">{error}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to="/app/new" className={buttonClasses('secondary', 'sm')}>
                    <Plus className="h-3.5 w-3.5" aria-hidden /> Start new research
                  </Link>
                  <Link to="/app" className={buttonClasses('ghost', 'sm')}>
                    Back to dashboard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {report && (
          <div className="card mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <BookOpen className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-base font-semibold text-ink">The report is ready</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                  {formatNumber(report.wordCount)} words · {report.citationCount} cited source{report.citationCount === 1 ? '' : 's'} · {report.title}
                </p>
              </div>
            </div>
            <Link to={`/app/research/${project.id}/report`} className={buttonClasses('primary', 'md', 'shrink-0')}>
              Read the report <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        )}

        {/* Stats */}
        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Research statistics">
          <StatCard
            label="Sources discovered"
            value={currentStats.sourcesDiscovered}
            note={currentStats.queriesFailed > 0 ? `${currentStats.queriesFailed} search${currentStats.queriesFailed === 1 ? '' : 'es'} failed` : undefined}
            icon={FileSearch}
          />
          <StatCard label="Sources analysed" value={currentStats.sourcesRead} note="Pages and PDFs read in full" icon={FileText} />
          <StatCard label="Searches run" value={currentStats.queriesRun} note="Includes verification and follow-up" icon={Search} />
          <StatCard
            label="Findings extracted"
            value={currentStats.findings}
            note={findings.length > 0 ? `${supportedCount} supported · ${flaggedCount} flagged` : undefined}
            icon={Sparkles}
          />
        </section>

        {/* Tabs */}
        <div className="mt-8 inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-line bg-card p-1.5 shadow-card" role="tablist" aria-label="Project views">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 py-2 text-[15px] font-medium transition-all active:scale-[0.98]',
                tab === t.key ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-paper hover:text-ink',
              )}
            >
              <t.icon className="h-4 w-4" aria-hidden />
              {t.label}
              {t.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[13px] font-medium',
                    tab === t.key ? 'bg-white/15 text-white' : 'bg-paper text-muted',
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab panels */}
        {tab === 'live' && (
          <div className="mt-6 grid gap-6 xl:grid-cols-[340px_1fr]">
            <section className="card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Research stages</h2>
                <span className="text-[13px] text-muted">
                  {completed ? 'All stages complete' : stageIndex > 0 ? `${stageIndex} of ${STAGE_TOTAL}` : 'Not started'}
                </span>
              </div>
              <StageStepper stageIndex={completed ? STAGE_TOTAL : stageIndex} status={status} />
            </section>

            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Activity log</h2>
                <span className="inline-flex items-center gap-2 text-[13px] text-muted">
                  {running ? (
                    <>
                      <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-500" aria-hidden /> Live from the research engine
                    </>
                  ) : (
                    `${activities.length} event${activities.length === 1 ? '' : 's'}`
                  )}
                </span>
              </div>
              <ActivityFeed activities={activities} running={running} />
            </section>
          </div>
        )}

        {tab === 'sources' && (
          <div className="mt-6">
            {sources.length === 0 ? (
              <div className="card px-6 py-14 text-center text-base text-muted">
                No sources have been discovered yet. They appear here as the searches run.
              </div>
            ) : (
              <>
                <p className="mb-4 text-base text-muted">
                  {sources.length} source{sources.length === 1 ? '' : 's'} discovered · {currentStats.sourcesRead} analysed. Every finding is linked to one of
                  these pages.
                </p>
                <div className="grid gap-3 xl:grid-cols-2">
                  {sources.map((source) => (
                    <SourceCard key={source.id} source={source} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'findings' && (
          <div className="mt-6">
            {findings.length === 0 ? (
              <div className="card px-6 py-14 text-center text-base text-muted">
                Findings appear here after the agent reads the sources. Each one keeps the claim, the supporting quote and its source.
              </div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-1 rounded-full border border-line bg-card p-1">
                    {(
                      [
                        { value: 'all', label: `All (${findings.length})` },
                        { value: 'supported', label: `Supported (${supportedCount})` },
                        { value: 'flagged', label: `Needs attention (${flaggedCount})` },
                      ] as const
                    ).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setFindingFilter(option.value)}
                        className={cn(
                          'inline-flex min-h-10 items-center rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all active:scale-[0.97]',
                          findingFilter === option.value ? 'bg-ink text-white shadow-card' : 'text-muted hover:text-ink',
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[13px] text-muted">Ordered by importance</p>
                </div>

                {visibleFindings.length === 0 ? (
                  <div className="card px-6 py-12 text-center text-base text-muted">
                    No findings match this filter. Verification results improve as the run continues.
                  </div>
                ) : (
                  <div className="grid gap-3 xl:grid-cols-2">
                    {visibleFindings.map((finding) => (
                      <FindingCard key={finding.id} finding={finding} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'plan' && <PlanTab plan={plan} queries={queries} project={project} />}

        {/* Footer meta */}
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-5 text-[13px] text-faint">
          <span>Project created {formatRelative(project.createdAt)}</span>
          <span>Last update {formatTime(project.updatedAt)}</span>
          {project.completedAt && <span>Completed {formatRelative(project.completedAt)}</span>}
          {report?.model && <span>AI model: {report.model}</span>}
        </div>
      </div>
    </div>
  );
}
