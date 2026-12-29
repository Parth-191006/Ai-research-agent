import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, FileText, Search, ShieldCheck, Sparkles } from 'lucide-react';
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

const EXAMPLES: { chip: string; question: string }[] = [
  { chip: 'Four-day work week', question: 'Does a four-day work week improve productivity?' },
  { chip: 'AI rules: EU vs US', question: 'How is AI regulation diverging between the EU and the US?' },
  { chip: 'Grid batteries', question: 'Compare solid-state and sodium-ion batteries for grid storage.' },
];

const SAMPLE_QUESTION = 'Does a four-day work week improve productivity? What does recent evidence show?';

const CAPABILITIES = ['Reads pages and PDFs', 'Checks claims across sources', 'Exports to PDF and Markdown'];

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

/** Small interactive preview used in the hero: a claim and its linked source. */
const PREVIEW_CLAIMS = [
  {
    text: 'Some workplace trials suggest output can hold steady when hours fall.',
    source: '[Source placeholder 1 — sample study on shorter working hours]',
    passage: '[Highlighted passage placeholder] Sample text that stands in for the passage behind the claim.',
  },
  {
    text: 'Outcomes vary by sector, team and the way the shorter week is introduced.',
    source: '[Source placeholder 2 — sample review of workplace trials]',
    passage: '[Highlighted passage placeholder] Sample text that stands in for the passage behind the claim.',
  },
  {
    text: 'Evidence on long-term effects is still limited.',
    source: '[Source placeholder 3 — sample report on long-term effects]',
    passage: '[Highlighted passage placeholder] Sample text that stands in for the passage behind the claim.',
  },
];

function CitationPreview() {
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (manual) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % PREVIEW_CLAIMS.length), 4500);
    return () => window.clearInterval(timer);
  }, [manual]);

  const claim = PREVIEW_CLAIMS[active];

  const choose = (index: number) => {
    setManual(true);
    setActive(index);
  };

  return (
    <aside
      className="ink-panel relative overflow-hidden rounded-[2rem] p-5 text-white shadow-lift sm:p-7"
      aria-label="Interactive sample: how a claim links to its source"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-highlight">
          <Sparkles className="h-4 w-4" aria-hidden />
          How a claim links to its source
        </p>
        <span className="rounded-full border border-white/20 px-2.5 py-1 text-[13px] font-medium text-white/75">Sample</span>
      </div>

      <p className="mt-6 font-serif text-[1.45rem] italic leading-[1.35] text-white sm:text-[1.6rem]">
        &ldquo;{claim.text}&rdquo;
        <button
          type="button"
          onClick={() => choose(active)}
          className="ml-1.5 inline-flex h-7 min-w-7 -translate-y-1 items-center justify-center rounded-lg bg-highlight px-2 align-middle font-sans text-[13px] font-bold not-italic leading-none text-ink transition hover:bg-white"
          aria-label={`Highlight citation ${active + 1}`}
        >
          {active + 1}
        </button>
      </p>

      <div className="mt-5 flex items-center gap-2" role="tablist" aria-label="Choose a sample citation">
        {PREVIEW_CLAIMS.map((item, index) => {
          const selected = index === active;
          return (
            <button
              key={item.source}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => choose(index)}
              className={cn(
                'inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3.5 text-[15px] font-semibold transition-all active:scale-95',
                selected
                  ? 'border-highlight bg-highlight text-ink'
                  : 'border-white/25 text-white/75 hover:border-white/60 hover:bg-white/10 hover:text-white',
              )}
            >
              Claim {index + 1}
            </button>
          );
        })}
        <span className="ml-auto hidden text-[13px] text-white/55 sm:inline">Click to switch</span>
      </div>

      <div className="mt-5 flex items-center gap-3" aria-hidden>
        <span className="ml-3 h-9 w-px bg-highlight/60" />
        <span className="h-2 w-2 rounded-full bg-highlight" />
        <span className="h-px flex-1 bg-white/15" />
      </div>

      <div key={active} className="mt-3 animate-float-in rounded-2xl bg-white p-4 text-ink shadow-lift sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-brand-600 px-2 font-display text-[17px] font-bold leading-none text-white">
            {active + 1}
          </span>
          <span className="rounded-full bg-paper px-2.5 py-0.5 text-[13px] font-medium text-muted">Placeholder source</span>
        </div>
        <p className="mt-3 text-[17px] font-semibold leading-snug text-ink">{claim.source}</p>
        <p className="mt-2.5 rounded-xl border-l-[3px] border-ink bg-highlight px-3.5 py-2.5 font-serif text-[16px] leading-relaxed text-ink">
          {claim.passage}
        </p>
      </div>

      <p className="mt-5 text-[13px] leading-relaxed text-white/65">
        Sample text only. In a real report, open any citation to see the page, the link and the passage behind each claim.
      </p>
    </aside>
  );
}

/** A short sample report with placeholder sources, used to show how citations work. */
function SampleReport() {
  const [active, setActive] = useState<number | null>(1);
  const source = SAMPLE_SOURCES.find((item) => item.n === active) ?? null;

  const Cite = ({ n }: { n: number }) => (
    <button
      type="button"
      className={cn(
        'mx-0.5 inline-flex h-7 min-w-7 items-center justify-center rounded-lg border px-1.5 align-super text-[13px] font-bold leading-none transition-all active:scale-95',
        active === n
          ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
          : 'border-brand-600/35 bg-brand-50 text-brand-700 hover:border-brand-600 hover:bg-brand-600 hover:text-white',
      )}
      onClick={() => setActive((current) => (current === n ? null : n))}
      aria-pressed={active === n}
      aria-label={`Show placeholder source ${n}`}
    >
      {n}
    </button>
  );

  return (
    <section id="sample" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">The core idea</p>
            <h2 className="mt-3 font-display text-[2.2rem] font-bold leading-[1.0] tracking-[-0.03em] text-ink sm:text-[3rem]">
              See how a claim links to its source
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-muted">
              This is a sample report with placeholder sources. Click a citation number to see the source title and highlight its supporting passage beside the
              report.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-[13px] font-medium text-muted">
            <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot" aria-hidden />
            Click a citation number to try it
          </span>
        </div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <article className="card min-w-0 p-5 sm:p-10" aria-label="Sample report">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span className="rounded-full bg-ink px-3 py-1 font-semibold text-highlight">Sample report</span>
              <span>Placeholder sources, not real links</span>
            </div>
            <h3 className="mt-5 font-display text-[1.9rem] font-bold leading-[1.02] tracking-[-0.03em] text-ink sm:text-[2.4rem]">
              The four-day work week and productivity
            </h3>
            <p className="mt-2 text-base leading-relaxed text-muted">{SAMPLE_QUESTION}</p>

            <div className="report-prose mt-6">
              <h2>1. Short answer</h2>
              <p>
                The evidence on a four-day work week is mixed. Some workplace trials suggest that output can hold steady when hours fall, while other accounts
                stress that results depend on the kind of work and how the change is run.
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
                Any claim about productivity should state which workplace it comes from and how productivity was measured. A cited report keeps that link
                visible, so a reader can open the source and judge the passage.
                <Cite n={3} />
              </p>
            </div>

            <p className="mt-6 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
              Sample text only. The sources above are clearly marked placeholders. A real Vellum report links every citation to a page the agent read.
            </p>
          </article>

          <aside aria-live="polite" aria-label="Selected source" className="lg:sticky lg:top-24">
            <div className="ink-panel rounded-[2rem] p-5 text-white shadow-lift sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-[1.4rem] font-bold tracking-[-0.02em]">Source panel</h3>
                <span className="rounded-full border border-white/25 px-2.5 py-1 text-[13px] font-medium text-white/75">Sample</span>
              </div>

              {source ? (
                <div key={source.n} className="mt-5 animate-float-in rounded-2xl bg-white p-4 text-ink shadow-card">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-ink px-2 font-display text-[17px] font-bold leading-none text-highlight">
                      {source.n}
                    </span>
                    <span className="text-[13px] font-medium text-muted">Source placeholder {source.n}</span>
                  </div>
                  <p className="mt-3 text-base font-semibold leading-snug text-ink">{source.title}</p>
                  <p className="mt-1 text-[13px] text-muted">{source.note}</p>

                  <div className="mt-4 border-t border-line pt-3">
                    <p className="text-[13px] font-semibold text-muted">Supporting passage</p>
                    <p className="mt-2 rounded-xl border-l-[3px] border-ink bg-highlight px-3.5 py-3 text-[15px] leading-relaxed text-ink">{source.passage}</p>
                  </div>
                </div>
              ) : (
                <p className="mt-4 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-base leading-relaxed text-white/80">
                  Select a citation number in the sample report to see its source title and supporting passage here.
                </p>
              )}

              <p className="mt-5 border-t border-white/15 pt-4 text-[13px] leading-relaxed text-white/65">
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
    number: '01',
    icon: Search,
    title: 'Plans and reads real sources',
    text: 'Vellum turns your question into focused searches, then reads the pages and PDFs it finds.',
  },
  {
    number: '02',
    icon: ShieldCheck,
    title: 'Checks each claim',
    text: 'Important claims are compared across sources. Conflicts, weak support and gaps are flagged, not hidden.',
  },
  {
    number: '03',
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
    <div className="min-h-screen overflow-x-clip bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo to="/" className="group" />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Page sections">
            <a href="#sample" className="rounded-full px-4 py-2 text-[15px] font-medium text-muted transition hover:bg-card hover:text-ink">
              Sample report
            </a>
            <a href="#method" className="rounded-full px-4 py-2 text-[15px] font-medium text-muted transition hover:bg-card hover:text-ink">
              How it works
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {user ? (
              <Link to="/app" className={buttonClasses('primary', 'md')}>
                Open workspace <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-base font-semibold text-ink transition hover:bg-card sm:px-4"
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
        <section className="mx-auto max-w-6xl px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-14">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-[13px] font-medium text-ink shadow-card">
                <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot" aria-hidden />
                Research that shows its sources
              </p>
              <h1 className="mt-5 font-display text-[3.2rem] font-bold leading-[0.94] tracking-[-0.04em] text-ink sm:text-[4.4rem]">
                Ask a{' '}
                <span className="relative inline-block">
                  <span className="relative z-10">hard</span>
                  <span className="absolute inset-x-[-0.04em] bottom-[0.08em] z-0 h-[0.3em] -rotate-1 rounded-md bg-highlight" aria-hidden />
                </span>{' '}
                question.
              </h1>
              <p className="mt-5 max-w-xl text-[1.15rem] leading-relaxed text-muted">
                Vellum searches the web, reads the sources, checks the claims and writes a report where every claim links to the page it came from.
              </p>

              <form onSubmit={onSubmit} className="mt-8 max-w-xl text-left">
                <div className="rounded-[1.75rem] border border-line bg-card p-3 shadow-lift transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15 sm:p-4">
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
                    className="w-full resize-none rounded-xl bg-transparent px-2 py-2 text-lg leading-relaxed text-ink placeholder:text-faint focus:outline-none"
                  />

                  <div className="mt-2 flex flex-col gap-3 border-t border-line px-1 pb-1 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div role="radiogroup" aria-label="Research depth" className="inline-flex self-start rounded-full border border-line bg-paper p-1">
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
                              'rounded-full px-3.5 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
                              selected ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink',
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
                <p className="mt-3 text-[13px] text-muted">You can set the scope, time period and source types on the next step.</p>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-faint">Try one:</span>
                {EXAMPLES.map((example) => (
                  <button
                    key={example.chip}
                    type="button"
                    onClick={() => setTopic(example.question)}
                    className="group inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-[13px] font-medium text-ink transition-all hover:border-ink hover:bg-ink hover:text-white active:scale-[0.97]"
                  >
                    {example.chip}
                    <ArrowUpRight className="h-3.5 w-3.5 text-faint transition-colors group-hover:text-highlight" aria-hidden />
                  </button>
                ))}
              </div>
            </div>

            <CitationPreview />
          </div>
        </section>

        {/* Capability strip */}
        <section className="border-y border-line bg-card">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 text-[15px] font-medium text-ink sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-8">
            {CAPABILITIES.map((item) => (
              <span key={item} className="inline-flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-highlight text-ink">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
                {item}
              </span>
            ))}
          </div>
        </section>

        <SampleReport />

        {/* How it works */}
        <section id="method" className="scroll-mt-24 border-t border-line bg-card">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow">The method</p>
                <h2 className="mt-3 font-display text-[2.2rem] font-bold leading-[1.0] tracking-[-0.03em] text-ink sm:text-[3rem]">
                  Three steps. Each one checked.
                </h2>
              </div>
              <p className="max-w-xs text-base leading-relaxed text-muted">The work is logged as it happens, so you can follow each stage or leave and come back.</p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.title}
                  className="group rounded-3xl border border-line bg-paper p-6 transition-all duration-200 hover:-translate-y-1 hover:border-line-strong hover:bg-card hover:shadow-lift sm:p-7"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[2.3rem] font-bold leading-none tracking-[-0.04em] text-brand-600">{step.number}</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-highlight">
                      <step.icon className="h-5 w-5" aria-hidden />
                    </span>
                  </div>
                  <h3 className="mt-7 font-display text-[1.5rem] font-bold leading-[1.1] tracking-[-0.02em] text-ink">{step.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-muted">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="ink-panel relative overflow-hidden rounded-[2.25rem] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            <p className="font-serif text-[19px] italic leading-none text-highlight">Start with a question</p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-[2.3rem] font-bold leading-[0.98] tracking-[-0.035em] sm:text-[3.2rem]">
              What do you want to find out?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/75">
              Vellum reads the sources, checks the claims and hands you a report you can verify line by line.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {user ? (
                <Link to="/app/new" className={buttonClasses('onDark', 'lg')}>
                  Start research <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <>
                  <Link to="/app/new" className={buttonClasses('onDark', 'lg')}>
                    Start research <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-12 items-center justify-center rounded-full border border-white/30 px-6 text-base font-semibold text-white transition-all hover:border-white hover:bg-white/10 active:scale-[0.98]"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-8">
          <Logo to="/" className="group" />
          <p className="max-w-xl leading-relaxed">
            Reports are generated from web sources. Check important facts against the original sources before you rely on them.
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <Link to="/login" className="font-semibold text-ink underline-offset-4 hover:text-brand-600 hover:underline">
              Sign in
            </Link>
            <Link to="/register" className="font-semibold text-ink underline-offset-4 hover:text-brand-600 hover:underline">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
