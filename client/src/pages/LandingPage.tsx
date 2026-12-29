import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, Search, ShieldCheck, FileText } from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { buttonClasses } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { cn } from '../utils/cn';
import type { ResearchDepth } from '../types';

const DEPTH_OPTIONS: { value: ResearchDepth; label: string }[] = [
  { value: 'QUICK', label: 'Quick' },
  { value: 'STANDARD', label: 'Standard' },
  { value: 'DEEP', label: 'Deep' },
];

const EXAMPLES = [
  'Does a four-day work week improve productivity?',
  'How is AI regulation diverging between the EU and the US?',
  'Compare solid-state and sodium-ion batteries for grid storage.',
];

const SAMPLE_QUESTION = 'Does a four-day work week improve productivity? What does recent evidence show?';

interface SampleSource {
  n: number;
  title: string;
  note: string;
  passage: string;
}

const SAMPLE_SOURCES: SampleSource[] = [
  {
    n: 1,
    title: '[Source placeholder 1 — sample study on shorter working hours]',
    note: 'Placeholder source · not a real paper or link',
    passage:
      '[Supporting passage placeholder 1] This is sample text that stands in for the passage in the source. It is not a quote from a real study.',
  },
  {
    n: 2,
    title: '[Source placeholder 2 — sample review of workplace trials]',
    note: 'Placeholder source · not a real paper or link',
    passage:
      '[Supporting passage placeholder 2] This is sample text that stands in for the passage in the source. It is not a quote from a real study.',
  },
  {
    n: 3,
    title: '[Source placeholder 3 — sample report on long-term effects]',
    note: 'Placeholder source · not a real paper or link',
    passage:
      '[Supporting passage placeholder 3] This is sample text that stands in for the passage in the source. It is not a quote from a real study.',
  },
];

/** A short sample report with placeholder sources, used to show how citations work. */
function SampleReport() {
  const [active, setActive] = useState<number | null>(1);
  const source = SAMPLE_SOURCES.find((item) => item.n === active) ?? null;

  const Cite = ({ n }: { n: number }) => (
    <button
      type="button"
      className={cn(
        'mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 align-super text-[13px] font-semibold leading-none transition-colors',
        active === n
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-brand-600/30 bg-brand-600/[0.07] text-brand-600 hover:bg-brand-600 hover:text-white',
      )}
      onClick={() => setActive((current) => (current === n ? null : n))}
      aria-pressed={active === n}
      aria-label={`Show placeholder source ${n}`}
    >
      {n}
    </button>
  );

  return (
    <section id="sample" className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-[1.75rem] font-semibold tracking-[-0.02em] text-ink sm:text-[2rem]">See how a claim links to its source</h2>
          <p className="mt-2 text-base leading-relaxed text-muted">
            This is a sample report with placeholder sources. Click a citation number to see the source title and highlight its supporting passage
            beside the report.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <article className="card min-w-0 p-5 sm:p-9" aria-label="Sample report">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span className="rounded-full border border-line bg-paper px-2.5 py-0.5">Sample report</span>
              <span>Placeholder sources, not real links</span>
            </div>
            <h3 className="mt-4 text-[1.6rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[1.9rem]">
              The four-day work week and productivity
            </h3>
            <p className="mt-2 text-base leading-relaxed text-muted">{SAMPLE_QUESTION}</p>

            <div className="report-prose mt-6">
              <h2>1. Short answer</h2>
              <p>
                The evidence on a four-day work week is mixed. Some workplace trials suggest that output can hold steady when hours fall, while other
                accounts stress that results depend on the kind of work and how the change is run.
                <Cite n={1} />
                <Cite n={2} />
              </p>

              <h2>2. What the evidence suggests</h2>
              <ul>
                <li>
                  A shorter week may protect focus and reduce burnout in some workplaces.
                  <Cite n={1} />
                </li>
                <li>
                  Outcomes vary by sector, team and the way the shorter week is introduced.
                  <Cite n={2} />
                </li>
                <li>
                  Evidence on long-term effects is still limited.
                  <Cite n={3} />
                </li>
              </ul>

              <h2>3. What to watch</h2>
              <p>
                Any claim about productivity should state which workplace it comes from and how productivity was measured. A cited report keeps that
                link visible, so a reader can open the source and judge the passage.
                <Cite n={3} />
              </p>
            </div>

            <p className="mt-6 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
              Sample text only. The sources above are clearly marked placeholders. A real Vellum report links every citation to a page the agent read.
            </p>
          </article>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-live="polite" aria-label="Selected source">
            <div className="card p-5">
              <h3 className="text-base font-semibold text-ink">Source for the selected citation</h3>
              {source ? (
                <>
                  <p className="mt-3 text-[13px] font-medium text-muted">Source placeholder {source.n}</p>
                  <p className="mt-1 flex items-start gap-2 text-base font-semibold leading-snug text-ink">
                    <span className="min-w-0">{source.title}</span>
                    <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-faint" aria-hidden />
                  </p>
                  <p className="mt-1 text-[13px] text-muted">{source.note}</p>

                  <div className="mt-4">
                    <p className="text-[13px] font-medium text-muted">Supporting passage</p>
                    <p className="mt-1.5 rounded-lg bg-highlight px-3.5 py-3 text-base leading-relaxed text-ink">{source.passage}</p>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-base leading-relaxed text-muted">
                  Select a citation number in the sample report to see its source title and supporting passage here.
                </p>
              )}
              <p className="mt-5 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
                In a real report, the source panel shows the page title, the full link, the date and the claims drawn from that page.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    icon: Search,
    title: 'Plans and reads real sources',
    text: 'Vellum turns your question into focused searches, then reads the pages and PDFs it finds.',
  },
  {
    icon: ShieldCheck,
    title: 'Checks each claim',
    text: 'Important claims are compared across sources. Conflicts, weak support and gaps are flagged, not hidden.',
  },
  {
    icon: FileText,
    title: 'Writes a cited report',
    text: 'Every factual claim carries a citation. Open any source, save the report, or export it as PDF or Markdown.',
  },
];

export default function LandingPage() {
  useDocumentTitle('Ask a hard question.');
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState('');
  const [depth, setDepth] = useState<ResearchDepth>('STANDARD');

  const startResearch = (question: string = topic) => {
    const q = question.trim();
    const params = new URLSearchParams();
    if (q) params.set('topic', q);
    params.set('depth', depth);
    const suffix = `?${params.toString()}`;
    if (user) navigate(`/app/new${suffix}`);
    else navigate(`/register${suffix}`);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    startResearch();
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo to="/" />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {user ? (
              <Link to="/app" className={buttonClasses('primary', 'md')}>
                Open workspace <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="shrink-0 whitespace-nowrap rounded-lg px-2 py-2 text-base font-medium text-brand-600 underline-offset-4 hover:underline sm:px-3"
                >
                  Sign in
                </Link>
                <Link to="/app/new" className={buttonClasses('primary', 'md')}>
                  Start research
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-3xl px-5 pb-16 pt-14 text-center sm:px-8 sm:pb-20 sm:pt-20">
          <h1 className="text-[2.5rem] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[3.25rem]">Ask a hard question.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            Vellum searches the web, reads the sources, checks the claims and writes a report where every claim links to the page it came from.
          </p>

          <form onSubmit={onSubmit} className="mx-auto mt-9 max-w-2xl text-left">
            <div className="card p-3 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15 sm:p-4">
              <label htmlFor="hero-topic" className="sr-only">
                Research question
              </label>
              <textarea
                id="hero-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    startResearch();
                  }
                }}
                rows={3}
                maxLength={2000}
                placeholder="What do you want to find out?"
                className="w-full resize-none rounded-lg bg-transparent px-2 py-2 text-lg leading-relaxed text-ink placeholder:text-faint focus:outline-none"
              />

              <div className="mt-2 flex flex-col gap-3 border-t border-line px-1 pb-1 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <div role="radiogroup" aria-label="Research depth" className="inline-flex self-start rounded-lg border border-line bg-paper p-1">
                  {DEPTH_OPTIONS.map((option) => {
                    const selected = depth === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setDepth(option.value)}
                        className={cn(
                          'rounded-md px-3.5 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40',
                          selected ? 'bg-card text-ink shadow-card' : 'text-muted hover:text-ink',
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                <button type="submit" className={buttonClasses('primary', 'lg', 'w-full sm:w-auto')}>
                  Start research
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
            <p className="mt-3 text-center text-[13px] text-muted">
              You can set the scope, time period and source types on the next step.
            </p>
          </form>

          <div className="mx-auto mt-9 max-w-2xl text-left">
            <p className="text-center text-[13px] font-medium text-muted">Try one of these questions</p>
            <div className="mt-3 flex flex-col gap-2.5">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setTopic(example)}
                  className="rounded-lg border border-line bg-card px-4 py-3 text-left text-base leading-snug text-ink transition-colors hover:border-line-strong hover:bg-paper"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </section>

        <SampleReport />

        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
            <h2 className="text-center text-[1.5rem] font-semibold tracking-[-0.02em] text-ink">How Vellum works</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.title} className="rounded-xl border border-line bg-card p-5">
                  <step.icon className="h-5 w-5 text-ink" aria-hidden />
                  <h3 className="mt-3 text-base font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1 text-base leading-relaxed text-muted">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo to="/" />
          <p className="max-w-xl leading-relaxed">
            Reports are generated from web sources. Check important facts against the original sources before you rely on them.
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <Link to="/login" className="text-brand-600 hover:underline">
              Sign in
            </Link>
            <Link to="/register" className="text-brand-600 hover:underline">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
