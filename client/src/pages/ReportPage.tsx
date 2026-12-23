import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  List,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { MarkdownReport } from '../components/MarkdownReport';
import { ReferencePanel } from '../components/report/ReferencePanel';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClasses } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ApiError } from '../services/api';
import { researchApi } from '../services/research';
import type { ReportBundle } from '../types';
import { countMatches, extractToc, getSections, preprocessCitations, splitReport } from '../utils/citations';
import { DEPTH_LABEL } from '../utils/constants';
import { cn } from '../utils/cn';
import { copyToClipboard, formatDateLong, formatNumber, slugifyFileName } from '../utils/format';

interface ToolButtonProps {
  label: string;
  icon: typeof Copy;
  onClick: () => void;
  active?: boolean;
  showLabel?: boolean;
  disabled?: boolean;
}

function ToolButton({ label, icon: Icon, onClick, active, showLabel = true, disabled }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition disabled:opacity-50',
        active ? 'bg-brand-500/15 text-brand-100' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      <span className={cn(showLabel ? 'hidden md:inline' : 'hidden')}>{label}</span>
    </button>
  );
}

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [bundle, setBundle] = useState<ReportBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [selectedRef, setSelectedRef] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [tocOpen, setTocOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await researchApi.report(id);
      setBundle(data);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError) setError({ message: err.message, code: err.code });
      else setError({ message: 'Could not load the report. Try again.' });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useDocumentTitle(bundle?.report.title ?? 'Report');

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const report = bundle?.report;
  const project = bundle?.project;

  const { body, references } = useMemo(
    () => (report ? splitReport(report.contentMarkdown) : { body: '', references: '' }),
    [report],
  );
  const processedBody = useMemo(() => preprocessCitations(body), [body]);
  const toc = useMemo(() => extractToc(body), [body]);
  const sections = useMemo(() => getSections(body), [body]);

  const sectionMatches = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return [] as number[];
    return sections.map((section) => countMatches(`${section.heading} ${section.text}`, q));
  }, [sections, query]);
  const totalMatches = useMemo(() => sectionMatches.reduce((sum, n) => sum + n, 0), [sectionMatches]);

  const goTo = useCallback((anchorId: string) => {
    document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const jumpToFirstMatch = () => {
    const index = sectionMatches.findIndex((count) => count > 0);
    if (index >= 0) goTo(sections[index].id);
  };

  const openReference = useCallback((index: number) => {
    setSelectedRef(index);
    if (window.innerWidth < 1024) setDrawerOpen(true);
  }, []);

  if (loading && !bundle) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-brand-400" aria-hidden />
        <p className="text-sm">Opening report…</p>
      </div>
    );
  }

  if (!bundle || !report || !project) {
    const notReady = error?.code === 'REPORT_NOT_READY';
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-center">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden />
        <div className="relative max-w-md">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-brand-200">
            {notReady ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <AlertTriangle className="h-5 w-5 text-amber-300" aria-hidden />}
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-white">{notReady ? 'The report is not ready yet' : 'Could not open the report'}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {notReady
              ? 'Research is still running. Open the project workspace to watch progress — the report link will work when it finishes.'
              : error?.message ?? 'The report may have been removed.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {id && (
              <Link to={`/app/research/${id}`} className={buttonClasses('primary', 'md')}>
                Open project workspace
              </Link>
            )}
            <Button variant="secondary" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
            </Button>
            <Link to="/app" className={buttonClasses('ghost', 'md')}>
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleCopy = async () => {
    const ok = await copyToClipboard(report.contentMarkdown);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      toast('success', 'Report copied to clipboard.');
    } else {
      toast('error', 'Could not copy. Your browser blocked clipboard access.');
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = bundle.isSaved ? await researchApi.unsave(project.id) : await researchApi.save(project.id);
      setBundle((prev) => (prev ? { ...prev, isSaved: res.isSaved } : prev));
      toast('success', res.isSaved ? 'Report saved.' : 'Report removed from saved.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update the saved state.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportMarkdown = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await researchApi.exportFile(project.id, 'markdown', `${slugifyFileName(report.title)}.md`);
      toast('success', 'Markdown file downloaded.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const tocList = (
    <>
      {toc.map((entry) => {
        const count = sectionMatches[entry.sectionIndex] ?? 0;
        return (
          <button
            key={`${entry.id}-${entry.level}-${entry.text}`}
            type="button"
            onClick={() => {
              goTo(entry.id);
              setTocOpen(false);
            }}
            className={cn(
              'flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left leading-snug transition hover:bg-white/[0.05] hover:text-white',
              entry.level === 2 ? 'text-[13px] text-slate-300' : 'pl-5 text-xs text-slate-500',
            )}
          >
            <span className="min-w-0 flex-1">{entry.text}</span>
            {query.trim().length >= 2 && count > 0 && (
              <span className="mt-0.5 rounded-full bg-brand-500/20 px-1.5 text-[10px] font-medium text-brand-200">{count}</span>
            )}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => {
          if (references.length > 0) goTo('sec-11-references');
          setSelectedRef(1);
          setTocOpen(false);
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
      >
        References <span className="rounded-full bg-white/[0.06] px-1.5 text-[10px] text-slate-400">{report.citationCount}</span>
      </button>
    </>
  );

  return (
    <div className="print-root min-h-screen bg-canvas text-slate-200">
      {/* Top toolbar */}
      <header className="no-print sticky top-0 z-30 border-b border-white/[0.06] bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1700px] items-center gap-2 px-3 sm:px-5">
          <button
            type="button"
            onClick={() => navigate(`/app/research/${project.id}`)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
            aria-label="Back to project workspace"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Workspace</span>
          </button>
          <span className="hidden h-5 w-px bg-white/10 sm:block" aria-hidden />
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-100">{report.title}</p>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => setTocOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.07] hover:text-white xl:hidden"
              aria-label="Table of contents"
              title="Contents"
            >
              <List className="h-4 w-4" aria-hidden />
            </button>
            <ToolButton label="Search in report" icon={Search} onClick={() => setSearchOpen((v) => !v)} active={searchOpen} showLabel={false} />
            <ToolButton label={copied ? 'Copied' : 'Copy report'} icon={copied ? Check : Copy} onClick={() => void handleCopy()} showLabel={false} />
            <ToolButton
              label={bundle.isSaved ? 'Saved' : 'Save report'}
              icon={Bookmark}
              onClick={() => void handleSave()}
              active={bundle.isSaved}
              showLabel={false}
              disabled={saving}
            />
            <ToolButton label="Export Markdown" icon={Download} onClick={() => void handleExportMarkdown()} disabled={exporting} />
            <ToolButton label="Export PDF" icon={FileText} onClick={handlePrint} />
            <ToolButton label="Print report" icon={Printer} onClick={handlePrint} showLabel={false} />
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-white/[0.06] bg-canvas/90 px-3 py-2.5 sm:px-5">
            <div className="mx-auto flex max-w-[1700px] items-center gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') jumpToFirstMatch();
                    if (event.key === 'Escape') {
                      setSearchOpen(false);
                      setQuery('');
                    }
                  }}
                  placeholder="Search inside the report. Press Enter to jump to the first matching section."
                  aria-label="Search inside the report"
                  className="h-9 w-full rounded-lg border border-white/10 bg-white/[0.04] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-brand-400/50 focus:outline-none"
                />
              </div>
              {query.trim().length >= 2 && (
                <span className="shrink-0 text-xs text-slate-400">
                  {totalMatches > 0 ? `${totalMatches} match${totalMatches === 1 ? '' : 'es'} in ${sectionMatches.filter((n) => n > 0).length} section${sectionMatches.filter((n) => n > 0).length === 1 ? '' : 's'}` : 'No matches'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery('');
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white"
                aria-label="Close search"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        )}

        {tocOpen && (
          <div className="absolute right-3 top-[3.6rem] z-40 max-h-[70vh] w-72 animate-fade-up overflow-y-auto rounded-2xl border border-white/10 bg-raised p-2 shadow-2xl xl:hidden">
            <p className="px-2.5 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Contents</p>
            {tocList}
          </div>
        )}
      </header>

      <div className="flex h-[calc(100dvh-3.5rem)] overflow-hidden">
        {/* Table of contents */}
        <aside className="no-print hidden w-64 shrink-0 overflow-y-auto border-r border-white/[0.06] px-4 py-7 xl:block" aria-label="Table of contents">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Contents</p>
          <nav className="mt-2 space-y-0.5">{tocList}</nav>
          <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 text-xs leading-relaxed text-slate-500">
            Click any citation chip in the text to open its source in the reference panel.
          </div>
        </aside>

        {/* Document */}
        <main className="print-scroll min-w-0 flex-1 overflow-y-auto">
          <article className="print-area mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-14">
            <header className="border-b border-white/[0.08] pb-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">
                  <Sparkles className="h-3 w-3" aria-hidden /> Research report
                </Badge>
                <Badge tone="neutral">{DEPTH_LABEL[project.depth]} depth</Badge>
                {bundle.isSaved && (
                  <Badge tone="brand">
                    <Bookmark className="h-3 w-3 fill-current" aria-hidden /> Saved
                  </Badge>
                )}
              </div>
              <h1 className="print-title mt-5 break-words font-serif text-3xl font-semibold leading-[1.15] tracking-tight text-white sm:text-[2.4rem]">{report.title}</h1>
              <p className="print-muted mt-4 text-[15px] leading-relaxed text-slate-400">{project.question}</p>
              <dl className="print-muted mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                <div>
                  <dt className="inline text-slate-600">Completed: </dt>
                  <dd className="inline">{formatDateLong(project.completedAt || report.createdAt)}</dd>
                </div>
                <div>
                  <dt className="inline text-slate-600">Length: </dt>
                  <dd className="inline">{formatNumber(report.wordCount)} words</dd>
                </div>
                <div>
                  <dt className="inline text-slate-600">Sources cited: </dt>
                  <dd className="inline">{report.citationCount}</dd>
                </div>
                {project.geographicScope && (
                  <div>
                    <dt className="inline text-slate-600">Scope: </dt>
                    <dd className="inline">{project.geographicScope}</dd>
                  </div>
                )}
                {project.timePeriod && (
                  <div>
                    <dt className="inline text-slate-600">Period: </dt>
                    <dd className="inline">{project.timePeriod}</dd>
                  </div>
                )}
              </dl>
            </header>

            <div className="mt-9">
              <MarkdownReport body={processedBody} referencesMarkdown={references} onCitationClick={openReference} />
            </div>

            <p className="print-muted mt-12 border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-slate-600">
              Generated by Vellum Research Agent{report.model ? ` with ${report.model}` : ''}. Reports are written automatically from the sources listed above.
              Check important facts against the original sources before you rely on them.
            </p>
          </article>
        </main>

        {/* Source reference panel */}
        <aside className="no-print hidden w-[350px] shrink-0 overflow-y-auto border-l border-white/[0.06] bg-surface/40 px-4 py-6 lg:block" aria-label="Source references">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-sm font-semibold text-white">References</h2>
            <span className="text-xs text-slate-500">{report.citationCount} source{report.citationCount === 1 ? '' : 's'}</span>
          </div>
          <p className="mt-1 px-1 pb-4 text-xs leading-relaxed text-slate-500">Every reference links to the real page the agent read. Select one to see details.</p>
          <ReferencePanel references={report.references} selected={selectedRef} onSelect={(index) => setSelectedRef((current) => (current === index ? null : index))} />
        </aside>
      </div>

      {/* Reference drawer for small screens */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-black/70 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(92vw,390px)] animate-fade-up flex-col border-l border-white/10 bg-surface">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-white">References</h2>
                <p className="text-[11px] text-slate-500">{report.citationCount} cited sources</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white"
                aria-label="Close references"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <ReferencePanel
                references={report.references}
                selected={selectedRef}
                onSelect={(index) => setSelectedRef((current) => (current === index ? null : index))}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
