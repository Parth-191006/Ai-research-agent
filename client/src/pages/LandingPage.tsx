import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, ExternalLink, FileText, Search, ShieldCheck } from 'lucide-react';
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
          : 'border-brand-600/30 bg-brand-600/[0.08] text-brand-700 hover:bg-brand-600 hover:text-white',
      )}
      onClick={() => setActive((current) => (current === n ? null : n))}
      aria-pressed={active === n}
      aria-label={`Show placeholder source ${n}`}
    >
      {n}
    </button>
  );

  return (
    <section id="sample" className="border-y border-line bg-[#ece4d5]">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="font-display text-[17px] italic text-brand-700">The core idea</p>
          <h2 className="mt-2 font-display text-[2.1rem] font-medium leading-[1.08] tracking-[-0.01em] text-ink sm:text-[2.75rem]">
            See how a claim links to its source
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            This is a sample report with placeholder sources. Click a citation number to see the source title and highlight its supporting passage
            beside the report.
          </p>
        </div>

        <div className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <article className="card min-w-0 p-5 sm:p-10" aria-label="Sample report">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span className="rounded-full bg-ink px-3 py-0.5 font-medium text-[#fffdf9]">Sample report</span>
              <span>Placeholder sources, not real links</span>
            </div>
            <h3 className="mt-5 font-display text-[1.8rem] font-medium leading-[1.12] tracking-[-0.01em] text-ink sm:text-[2.2rem]">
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

          <aside aria-live="polite" aria-label="Selected source" className="lg:sticky lg:top-24">
            <div className="ink-panel rounded-2xl p-5 text-[#fffdf9] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-medium">Source panel</h3>
                <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-[13px] text-white/70">Sample</span>
              </div>

              {source ? (
                <>
                  <div className="mt-5 rounded-xl bg-[#fffdf9] p-4 text-ink shadow-card">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-[1.4rem] font-semibold leading-none text-brand-700">{source.n}</span>
                      <span className="text-[13px] font-medium text-muted">Source placeholder {source.n}</span>
                    </div>
                    <p className="mt-2.5 flex items-start gap-2 text-base font-semibold leading-snug text-ink">
                      <span className="min-w-0">{source.title}</span>
                      <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-faint" aria-hidden />
                    </p>
                    <p className="mt-1 text-[13px] text-muted">{source.note}</p>

                    <div className="mt-4 border-t border-line pt-3">
                      <p className="text-[13px] font-medium text-muted">Supporting passage</p>
                      <p className="mt-1.5 rounded-lg bg-highlight px-3.5 py-3 text-[15px] leading-relaxed text-ink">{source.passage}</p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="mt-4 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-base leading-relaxed text-white/75">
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
    <div className="min-h-screen bg-paper text-ink">
      <div className="h-1.5 bg-ink" />

      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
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
                  className="shrink-0 whitespace-nowrap rounded-lg px-2 py-2 text-base font-semibold text-ink underline-offset-4 hover:underline sm:px-3"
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
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
            <div>
              <p className="inline-flex items-center gap-2.5 font-display text-[17px] italic text-brand-700">
                <span className="h-px w-8 bg-brand-700" aria-hidden />
                Research that shows its sources
              </p>
              <h1 className="mt-4 font-display text-[3.15rem] font-medium leading-[0.98] tracking-[-0.025em] text-ink sm:text-[4.35rem]">
                Ask a <em className="font-normal italic text-brand-600">hard</em> question.
              </h1>
              <p className="mt-5 max-w-xl text-[1.15rem] leading-relaxed text-muted">
                Vellum searches the web, reads the sources, checks the claims and writes a report where every claim links to the page it came from.
              </p>

              <form onSubmit={onSubmit} className="mt-8 max-w-xl text-left">
                <div className="rounded-2xl border border-line-strong bg-card p-3 shadow-lift focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15 sm:p-4">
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
                    <div role="radiogroup" aria-label="Research depth" className="inline-flex self-start rounded-xl border border-line bg-paper p-1">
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
                              'rounded-lg px-3.5 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40',
                              selected ? 'bg-ink text-[#fffdf9] shadow-sm' : 'text-muted hover:text-ink',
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
                <p className="mt-3 text-center text-[13px] text-muted sm:text-left">
                  You can set the scope, time period and source types on the next step.
                </p>
              </form>

              <div className="mt-7 max-w-xl overflow-hidden rounded-2xl border border-line bg-card shadow-card">
                <p className="border-b border-line bg-paper/70 px-4 py-2.5 text-[13px] font-medium text-muted">Or start with one of these</p>
                {EXAMPLES.map((example, index) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => setTopic(example)}
                    className="group flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left text-base leading-snug text-ink transition-colors last:border-b-0 hover:bg-paper"
                  >
                    <span className="w-6 shrink-0 font-display text-[15px] font-semibold text-brand-700">{String(index + 1).padStart(2, '0')}</span>
                    <span className="min-w-0 flex-1">{example}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-brand-600" aria-hidden />
                  </button>
                ))}
              </div>
            </div>

            {/* Sample claim → source illustration */}
            <aside className="ink-panel relative overflow-hidden rounded-[1.75rem] p-5 text-[#fffdf9] shadow-lift sm:p-8" aria-label="How a report links a claim to its source">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] font-medium text-[#f3d58b]">How a report reads</p>
                <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-[13px] text-white/70">Illustration</span>
              </div>

              <p className="mt-6 font-display text-[1.65rem] font-normal leading-[1.28] text-[#fffdf9] sm:text-[1.9rem]">
                A claim in the report sits next to the source it rests on.
                <span className="ml-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#f3d58b] px-1.5 align-super text-[13px] font-semibold leading-none text-ink">
                  1
                </span>
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-white/60">Sample layout. The text and source below are placeholders.</p>

              <div className="ml-4 mt-6 flex items-center gap-3" aria-hidden>
                <span className="h-10 w-px bg-[#f3d58b]/60" />
                <span className="h-2 w-2 rounded-full bg-[#f3d58b]" />
                <span className="h-px flex-1 bg-white/15" />
              </div>

              <div className="mt-3 rounded-2xl bg-[#fffdf9] p-4 text-ink shadow-lift sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-[1.6rem] font-semibold leading-none text-brand-700">1</span>
                  <span className="rounded-full bg-paper px-2.5 py-0.5 text-[13px] font-medium text-muted">Placeholder source</span>
                </div>
                <p className="mt-3 text-[17px] font-semibold leading-snug text-ink">[Source placeholder — sample study on shorter working hours]</p>
                <p className="mt-2 rounded-lg bg-highlight px-3.5 py-2.5 font-serif text-[16px] leading-relaxed text-ink">
                  [Highlighted passage placeholder] This stands in for the passage that supports the claim, and is not a real quote.
                </p>
              </div>

              <p className="mt-5 text-[13px] leading-relaxed text-white/65">In a real report, open any citation to see the page, the link and the passage behind each claim.</p>
            </aside>
          </div>
        </section>

        {/* Capability strip */}
        <section className="border-y border-line bg-card/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 text-[15px] font-medium text-ink sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-8">
            {CAPABILITIES.map((item) => (
              <span key={item} className="inline-flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600/10 text-brand-700">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
                {item}
              </span>
            ))}
          </div>
        </section>

        <SampleReport />

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <p className="font-display text-[17px] italic text-brand-700">The method</p>
            <h2 className="mt-2 font-display text-[2.1rem] font-medium leading-[1.08] tracking-[-0.01em] text-ink sm:text-[2.75rem]">
              Three steps. Each one checked.
            </h2>
          </div>
          <div className="mt-9 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.title} className="bg-card p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[1.9rem] font-medium leading-none text-brand-700">{step.number}</span>
                  <step.icon className="h-5 w-5 text-muted" aria-hidden />
                </div>
                <h3 className="mt-6 font-display text-[1.5rem] font-medium leading-tight text-ink">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing call */}
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="ink-panel relative overflow-hidden rounded-[2rem] px-6 py-12 text-center text-[#fffdf9] sm:px-12 sm:py-16">
            <p className="font-display text-[17px] italic text-[#f3d58b]">Start with a question</p>
            <h2 className="mx-auto mt-2 max-w-2xl font-display text-[2.2rem] font-medium leading-[1.06] tracking-[-0.01em] sm:text-[3rem]">
              What do you want to find out?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/70">
              Vellum reads the sources, checks the claims and hands you a report you can verify line by line.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {user ? (
                <Link to="/app/new" className={buttonClasses('primary', 'lg')}>
                  Start research <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <>
                  <Link to="/app/new" className={buttonClasses('primary', 'lg')}>
                    Start research <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-12 items-center justify-center rounded-lg border border-white/25 px-6 text-base font-semibold text-[#fffdf9] transition-colors hover:bg-white/10"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo to="/" />
          <p className="max-w-xl leading-relaxed">
            Reports are generated from web sources. Check important facts against the original sources before you rely on them.
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <Link to="/login" className="font-medium text-brand-700 hover:underline">
              Sign in
            </Link>
            <Link to="/register" className="font-medium text-brand-700 hover:underline">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
