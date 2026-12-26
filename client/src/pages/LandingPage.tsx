import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Globe2,
  ListChecks,
  Puzzle,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Button, buttonClasses } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { DEPTHS, EXAMPLE_QUERIES, STAGES } from '../utils/constants';
import { cn } from '../utils/cn';

function SectionHead({ index, kicker, title, intro }: { index: string; kicker: string; title: string; intro?: string }) {
  return (
    <div className="flex flex-col gap-5 border-b border-ink/20 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-600">
          {index} <span className="text-faint">/</span> {kicker}
        </p>
        <h2 className="mt-3 font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.02em] text-ink sm:text-[2.75rem]">{title}</h2>
      </div>
      {intro && <p className="max-w-md text-[14.5px] leading-relaxed text-muted sm:pb-1.5">{intro}</p>}
    </div>
  );
}

const SPECIMEN_ROWS: { label: string; state: 'done' | 'live' | 'wait' }[] = [
  { label: 'Research plan', state: 'done' },
  { label: 'Web searches', state: 'done' },
  { label: 'Reading sources', state: 'done' },
  { label: 'Extracting findings', state: 'done' },
  { label: 'Verifying claims', state: 'live' },
  { label: 'Gap analysis', state: 'wait' },
  { label: 'Final report', state: 'wait' },
];

function SpecimenRow({ label, state }: { label: string; state: 'done' | 'live' | 'wait' }) {
  return (
    <li className="flex items-baseline gap-2 py-[7px] text-[12.5px]">
      <span
        className={cn(
          'font-mono text-[9.5px] uppercase tracking-[0.1em]',
          state === 'done' && 'text-emerald-500',
          state === 'live' && 'text-brand-600',
          state === 'wait' && 'text-faint',
        )}
      >
        {state === 'done' ? 'ok' : state === 'live' ? 'live' : '—'}
      </span>
      <span className={cn(state === 'wait' ? 'text-faint' : state === 'live' ? 'font-medium text-ink' : 'text-ink-soft')}>{label}</span>
      <span className="mx-1 h-px min-w-4 flex-1 border-b border-dotted border-ink/30" aria-hidden />
      <span
        className={cn(
          'font-mono text-[9.5px] uppercase tracking-[0.12em]',
          state === 'done' && 'text-emerald-600',
          state === 'live' && 'text-brand-600',
          state === 'wait' && 'text-faint',
        )}
      >
        {state === 'done' ? 'Done' : state === 'live' ? 'Running' : 'Queued'}
      </span>
    </li>
  );
}

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Plans the investigation',
    text: 'The planner turns your question into objectives, subtopics, research questions and targeted search queries. You can set the depth, region, time period and preferred source types.',
  },
  {
    step: '02',
    title: 'Searches and reads real sources',
    text: 'The agent runs web searches through Tavily or Exa, then reads the pages and PDFs it finds. It extracts findings and keeps a link to the source of every one.',
  },
  {
    step: '03',
    title: 'Verifies claims and fills gaps',
    text: 'A verifier checks each important claim for independent support, conflicts, outdated evidence and bias. Weak spots trigger new searches and follow-up research within set limits.',
  },
  {
    step: '04',
    title: 'Writes a cited report',
    text: 'The report writer uses only the collected evidence. Every factual claim carries a citation. Click a citation to open the real source, then export, print or save the report.',
  },
];

const FEATURES = [
  {
    icon: ListChecks,
    title: 'Autonomous research planner',
    text: 'No prompt engineering needed. The agent breaks your question into subtopics, research questions and prioritised search queries before it searches.',
  },
  {
    icon: Search,
    title: 'Live web research, not memory',
    text: 'Answers come from current pages found through Tavily or Exa. Results are de-duplicated, scored and stored with the query that found them.',
  },
  {
    icon: FileText,
    title: 'Reads pages and PDFs',
    text: 'Firecrawl handles hard-to-scrape pages. A built-in safe fetcher and PDF text extractor take over when Firecrawl is not configured.',
  },
  {
    icon: ShieldCheck,
    title: 'Claim verification',
    text: 'Each key claim is graded: supported by two or more sources, single source, conflicting, outdated, unsupported or possibly biased. Conflicts are reported, not hidden.',
  },
  {
    icon: Puzzle,
    title: 'Gap-driven follow-up research',
    text: 'When evidence is thin, the agent proposes new searches, reads the new sources and re-checks its claims. Depth presets cap queries, sources and AI calls.',
  },
  {
    icon: Zap,
    title: 'Real-time research log',
    text: 'Watch every stage as it happens: searches, sources discovered, pages read, findings extracted, verification results and errors. No simulated progress bars.',
  },
];

const PLANS = [
  {
    name: 'Explorer',
    price: '$0',
    period: 'forever',
    blurb: 'Try autonomous research on a quick question.',
    features: ['Quick depth research', 'Up to 3 research projects a month', 'Markdown export', 'Research history'],
    cta: 'Start free',
    highlight: false,
  },
  {
    name: 'Analyst',
    price: '$19',
    period: 'per month',
    blurb: 'For people who need verified answers every week.',
    features: ['Standard and Deep depth', 'Verification research and follow-up rounds', 'PDF and Markdown export', 'Saved reports'],
    cta: 'Choose Analyst',
    highlight: true,
  },
  {
    name: 'Team',
    price: '$79',
    period: 'per month',
    blurb: 'Shared research capacity for a small team.',
    features: ['Everything in Analyst', '5 team seats (example)', 'Admin overview endpoint', 'Usage and token reporting'],
    cta: 'Choose Team',
    highlight: false,
  },
];

export default function LandingPage() {
  useDocumentTitle('Autonomous AI Research Agent');
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState('');

  const startResearch = (question: string = topic) => {
    const q = question.trim();
    const suffix = q ? `?topic=${encodeURIComponent(q)}` : '';
    if (user) navigate(`/app/new${suffix}`);
    else navigate(`/register${suffix}`);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    startResearch();
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Masthead */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-ink bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <Logo to="/" />
          <nav className="hidden items-center gap-7 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted lg:flex" aria-label="Main">
            <a href="#method" className="transition-colors hover:text-ink"><span className="text-brand-500">01</span> Method</a>
            <a href="#features" className="transition-colors hover:text-ink"><span className="text-brand-500">02</span> Features</a>
            <a href="#workflow" className="transition-colors hover:text-ink"><span className="text-brand-500">03</span> Workflow</a>
            <a href="#pricing" className="transition-colors hover:text-ink"><span className="text-brand-500">04</span> Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to="/app" className={buttonClasses('primary', 'md')}>
                Open workspace <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden px-3 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted transition hover:text-ink sm:inline-flex"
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

      {/* Issue strip */}
      <div className="mt-16 border-b border-ink/20 bg-card">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-5 py-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted sm:px-8">
          <span className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 bg-brand-500" aria-hidden /> Vol. 01 — Autonomous research
          </span>
          <span className="hidden text-faint md:inline">Plans · Searches · Reads · Verifies · Writes</span>
          <span className="text-faint">No. 04 — Web edition</span>
        </div>
      </div>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top_left,black_5%,transparent_62%)]" aria-hidden />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="min-w-0 animate-fade-up">
            <p className="flex items-center gap-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-600">
              <span className="h-2 w-2 bg-brand-500" aria-hidden />
              The research desk
            </p>

            <h1 className="mt-6 font-display text-[3rem] font-semibold leading-[0.96] tracking-[-0.025em] text-ink sm:text-[3.9rem] lg:text-[4.2rem]">
              Ask a hard
              <br />
              question.
              <br />
              <span className="text-brand-600">Get a cited report.</span>
            </h1>

            <p className="mt-7 max-w-xl border-l-2 border-ink/20 pl-4 text-[16px] leading-relaxed text-ink-soft">
              Vellum plans the research, searches the web, reads the sources, checks the claims for conflicts and writes a structured report where every
              fact links to the page it came from.
            </p>

            <form onSubmit={onSubmit} className="mt-9 max-w-xl">
              <div className="border border-ink bg-card shadow-[5px_5px_0_0_#14130F]">
                <label htmlFor="hero-topic" className="sr-only">
                  Research topic or question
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
                  placeholder="What do you want to research? e.g. Is a four-day work week good for productivity?"
                  className="w-full resize-none bg-transparent px-4 pb-2 pt-4 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 bg-paper/70 px-3 py-2.5">
                  <p className="pl-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">Quick · Standard · Deep — scope next</p>
                  <Button type="submit" size="md" className="px-5">
                    Start research
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-faint">Try a question</span>
              {EXAMPLE_QUERIES.slice(0, 3).map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setTopic(example)}
                  className="max-w-full truncate border-b border-line-strong pb-0.5 text-left text-[12.5px] text-ink-soft transition hover:border-brand-500 hover:text-brand-700 sm:max-w-[240px]"
                  title={example}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* Specimen report sheet */}
          <div className="relative mx-auto w-full min-w-0 max-w-[540px] animate-fade-up [animation-delay:120ms]">
            <div className="absolute inset-0 translate-x-3 translate-y-3 border border-ink/25 bg-paper" aria-hidden />
            <div className="relative border border-ink bg-card shadow-[8px_8px_0_0_#14130F]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink px-5 py-3">
                <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-ink-soft">Vellum Research — Report specimen</span>
                <span className="inline-flex items-center gap-1.5 border border-brand-600 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-brand-600">
                  <span className="h-1 w-1 animate-pulse-dot bg-brand-500" aria-hidden /> Verifying
                </span>
              </div>

              <div className="px-5 py-5">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-faint">Standard depth · Run 014</p>
                <p className="mt-2 font-display text-[27px] font-semibold leading-[1.05] tracking-[-0.015em] text-ink">Specimen report</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">What a finished question looks like before the writer starts.</p>

                <ul className="mt-5 border-t border-ink/15 pt-2">
                  {SPECIMEN_ROWS.map((row) => (
                    <SpecimenRow key={row.label} {...row} />
                  ))}
                </ul>
              </div>

              <div className="border-t border-ink/15 px-5 py-4">
                <p className="font-display text-[15px] font-semibold text-ink">I. Executive summary</p>
                <p className="mt-1.5 font-serif text-[13px] leading-relaxed text-ink-soft">
                  Findings keep the quote, the domain and the date. Every claim in the report points back to the source it came from
                  <span className="cite-chip mx-0.5">1</span>
                  <span className="cite-chip">2</span>.
                </p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-ink/15 border-t border-ink/15 bg-paper/60">
                {[
                  { k: 'Discovered', v: '24' },
                  { k: 'Read in full', v: '6' },
                  { k: 'Findings', v: '21' },
                ].map((metric) => (
                  <div key={metric.k} className="px-4 py-3">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint">{metric.k}</p>
                    <p className="mt-0.5 font-display text-[22px] font-semibold leading-none text-ink">{metric.v}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center font-mono text-[9.5px] uppercase tracking-[0.16em] text-faint">Illustration of the Vellum workspace, not a live run.</p>
          </div>
        </div>
      </section>

      {/* Ink stats band */}
      <section className="bg-ink text-paper">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-y-8 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:gap-y-0 lg:py-12">
          {[
            { value: '11', label: 'research stages, from question to cited report' },
            { value: '3', label: 'verification passes available at Deep depth' },
            { value: '2', label: 'search providers supported: Tavily and Exa' },
            { value: '0', label: 'simulated steps: every event comes from the backend' },
          ].map((stat, i) => (
            <div key={stat.label} className={cn('px-4 sm:px-7 lg:py-2', i > 0 && 'lg:border-l lg:border-white/15', i % 2 === 0 && 'pl-0 sm:pl-0 lg:pl-7')}>
              <p className="font-display text-[2.8rem] font-semibold leading-none tracking-[-0.02em] text-paper">
                {stat.value}
              </p>
              <p className="mt-3 max-w-[200px] text-[12px] leading-relaxed text-paper/60">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Method */}
      <section id="method" className="mx-auto max-w-[1200px] scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24">
        <SectionHead
          index="01"
          kicker="Method"
          title="From question to defensible report"
          intro="Vellum is not a chat window with a search button. It runs a fixed research workflow with separate agents and hard limits on cost."
        />
        <div>
          {HOW_IT_WORKS.map((step) => (
            <div
              key={step.step}
              className="group grid gap-3 border-b border-ink/15 py-6 transition-colors hover:bg-card sm:grid-cols-[76px_1fr] sm:gap-6 lg:grid-cols-[110px_1fr_1.15fr] lg:gap-10"
            >
              <span className="font-display text-[2.1rem] font-semibold leading-none text-brand-500/80 transition-colors group-hover:text-brand-600">{step.step}</span>
              <h3 className="font-display text-[1.35rem] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[1.5rem]">{step.title}</h3>
              <p className="text-[14.5px] leading-relaxed text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-y border-ink bg-card/60">
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 sm:py-24">
          <SectionHead
            index="02"
            kicker="Inside the agent"
            title="Built for evidence, not vibes"
            intro="Every stage saves its intermediate results. If a source fails or a search errors, the run logs it and continues where it can."
          />
          <div className="mt-10 grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <div key={feature.title} className="group bg-card p-6 transition-colors hover:bg-raised">
                <div className="flex items-center justify-between">
                  <feature.icon className="h-5 w-5 text-brand-600" aria-hidden />
                  <span className="font-mono text-[10px] tracking-[0.12em] text-faint">F.{String(index + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="mt-5 font-display text-[1.25rem] font-semibold leading-snug tracking-[-0.01em] text-ink">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="panel-dark scroll-mt-20 border-b border-ink py-20 text-paper sm:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div className="lg:sticky lg:top-24">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-300">
                03 <span className="text-paper/30">/</span> Workflow
              </p>
              <h2 className="mt-3 font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.02em] text-paper sm:text-[2.75rem]">Watch the work happen</h2>
              <p className="mt-5 text-[15px] leading-relaxed text-paper/65">
                When a run starts, the workspace shows the current stage, the number of sources discovered and analysed, the live activity log and any
                errors. The progress you see is driven by events from the research engine — not a timer.
              </p>
              <div className="mt-8 space-y-0 border-t border-white/15">
                {DEPTHS.map((depth) => (
                  <div key={depth.value} className="border-b border-white/15 py-4">
                    <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-brand-300">{depth.label}</span>
                    <p className="mt-1 font-display text-[17px] font-semibold text-paper">{depth.tagline}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-paper/55">{depth.details.join(' · ')}</p>
                  </div>
                ))}
              </div>
            </div>

            <ol className="border border-ink bg-card text-ink shadow-[8px_8px_0_0_rgba(216,73,31,0.9)]">
              {STAGES.map((stage, i) => (
                <li key={stage.key} className={cn('grid grid-cols-[44px_1fr] gap-3 px-4 py-4 sm:grid-cols-[56px_1fr] sm:gap-5 sm:px-6', i !== STAGES.length - 1 && 'border-b border-ink/12')}>
                  <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-brand-600">{String(stage.index).padStart(2, '0')}</span>
                  <div className="min-w-0">
                    <p className="font-display text-[18px] font-semibold leading-snug text-ink">{stage.label}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{stage.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 border-b border-ink py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <SectionHead
            index="04"
            kicker="Pricing"
            title="Example plans"
            intro="These plans show how Vellum could be packaged. Billing is not connected in this build, so every plan starts with the same full workspace."
          />
          <div className="mt-10 grid gap-px border border-ink/15 bg-ink/15 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div key={plan.name} className={cn('relative flex flex-col p-7', plan.highlight ? 'bg-ink text-paper' : 'bg-card text-ink')}>
                {plan.highlight && (
                  <span className="absolute right-0 top-0 bg-brand-500 px-3 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-paper">
                    Most popular
                  </span>
                )}
                <p className={cn('font-mono text-[10px] font-medium uppercase tracking-[0.18em]', plan.highlight ? 'text-brand-300' : 'text-brand-600')}>{plan.name}</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className={cn('font-display text-[3.2rem] font-semibold leading-none tracking-[-0.02em]', plan.highlight ? 'text-paper' : 'text-ink')}>{plan.price}</span>
                  <span className={cn('text-sm', plan.highlight ? 'text-paper/55' : 'text-muted')}>{plan.period}</span>
                </div>
                <p className={cn('mt-3 text-sm leading-relaxed', plan.highlight ? 'text-paper/65' : 'text-muted')}>{plan.blurb}</p>
                <ul className={cn('mt-6 flex-1 space-y-3 border-t pt-6', plan.highlight ? 'border-white/15' : 'border-ink/15')}>
                  {plan.features.map((feature) => (
                    <li key={feature} className={cn('flex items-start gap-2.5 text-sm', plan.highlight ? 'text-paper/85' : 'text-ink-soft')}>
                      <Check className={cn('mt-0.5 h-4 w-4 shrink-0', plan.highlight ? 'text-brand-400' : 'text-brand-600')} aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  to={user ? '/app/new' : '/register'}
                  className={buttonClasses(plan.highlight ? 'paper' : 'secondary', 'lg', 'mt-8 w-full')}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-faint">Placeholder pricing for demonstration. No payment provider is connected.</p>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-ink text-paper">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden px-5 py-20 sm:px-8 sm:py-24">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 border border-white/10" aria-hidden />
          <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 border border-brand-500/50" aria-hidden />
          <div className="relative">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-300">Vellum Research</p>
            <h2 className="mt-4 max-w-3xl font-display text-[2.4rem] font-semibold leading-[1.0] tracking-[-0.025em] text-paper sm:text-[3.4rem]">
              Have a question that deserves a <span className="text-brand-400">real answer?</span>
            </h2>
            <p className="mt-5 max-w-xl border-l-2 border-brand-500 pl-4 text-[15px] leading-relaxed text-paper/65">
              Give Vellum a topic. Get a plan, a trail of real sources and a report you can check line by line.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={user ? '/app/new' : '/register'} className={buttonClasses('primary', 'lg', 'px-7')}>
                Start research <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a href="#workflow" className={buttonClasses('onDark', 'lg')}>
                See the workflow
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink bg-ink text-paper/60">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo to="/" inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/60">
              An autonomous research agent that shows its work: every search, every source, every claim it could not verify.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-brand-300">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><a href="#method" className="transition hover:text-paper">Method</a></li>
              <li><a href="#features" className="transition hover:text-paper">Features</a></li>
              <li><a href="#workflow" className="transition hover:text-paper">Workflow</a></li>
              <li><a href="#pricing" className="transition hover:text-paper">Pricing</a></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-brand-300">Workspace</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/app" className="transition hover:text-paper">Dashboard</Link></li>
              <li><Link to="/app/new" className="transition hover:text-paper">New research</Link></li>
              <li><Link to="/app/saved" className="transition hover:text-paper">Saved reports</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-brand-300">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/login" className="transition hover:text-paper">Sign in</Link></li>
              <li><Link to="/register" className="transition hover:text-paper">Create account</Link></li>
              <li className="inline-flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" aria-hidden /> Markdown &amp; PDF export</li>
              <li className="inline-flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5" aria-hidden /> Tavily &amp; Exa search</li>
            </ul>
          </div>
        </div>
        <div className="overflow-hidden px-5 sm:px-8" aria-hidden>
          <p className="mx-auto max-w-[1200px] select-none font-display text-[clamp(4rem,17vw,15rem)] font-semibold leading-[0.78] tracking-[-0.04em] text-paper/[0.07]">Vellum</p>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-5 py-5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-paper/40 sm:flex-row sm:px-8">
            <p>© {new Date().getFullYear()} Vellum. Research that can be checked.</p>
            <p>Reports are AI-generated from web sources. Verify important facts before you rely on them.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
