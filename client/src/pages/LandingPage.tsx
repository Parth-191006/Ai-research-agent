import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  FileText,
  Globe2,
  Layers,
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

function SectionHeading({ eyebrow, title, description, align = 'center' }: { eyebrow: string; title: string; description?: string; align?: 'center' | 'left' }) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.015em] text-ink sm:text-[2.5rem]">{title}</h2>
      {description && <p className="mt-4 text-[15px] leading-relaxed text-muted">{description}</p>}
    </div>
  );
}

function PreviewStage({ label, state }: { label: string; state: 'done' | 'current' | 'pending' }) {
  return (
    <li className="flex items-center gap-2.5 text-[12.5px]">
      <span
        className={cn(
          'flex h-4 w-4 items-center justify-center rounded-full border',
          state === 'done' && 'border-brand-500/35 bg-brand-500/10 text-brand-600',
          state === 'current' && 'border-brand-600 bg-brand-600 text-paper',
          state === 'pending' && 'border-line-strong',
        )}
      >
        {state === 'done' ? <Check className="h-2.5 w-2.5" aria-hidden /> : state === 'current' ? <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-paper" /> : null}
      </span>
      <span className={state === 'pending' ? 'text-faint' : state === 'current' ? 'font-medium text-ink' : 'text-muted'}>{label}</span>
    </li>
  );
}

function FeatureRow({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-5 border-b border-line py-7">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-brand-600">{icon}</span>
      <div>
        <h3 className="font-serif text-[19px] font-medium leading-snug text-ink">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{children}</p>
      </div>
    </div>
  );
}

const HOW_IT_WORKS = [
  {
    icon: ListChecks,
    step: '01',
    title: 'Plans the investigation',
    text: 'The planner turns your question into objectives, subtopics, research questions and targeted search queries. You can set the depth, region, time period and preferred source types.',
  },
  {
    icon: Globe2,
    step: '02',
    title: 'Searches and reads real sources',
    text: 'The agent runs web searches through Tavily or Exa, then reads the pages and PDFs it finds. It extracts findings and keeps a link to the source of every one.',
  },
  {
    icon: ShieldCheck,
    step: '03',
    title: 'Verifies claims and fills gaps',
    text: 'A verifier checks each important claim for independent support, conflicts, outdated evidence and bias. Weak spots trigger new searches and follow-up research within set limits.',
  },
  {
    icon: BookOpen,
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
      {/* Header */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo to="/" />
          <nav className="hidden items-center gap-8 text-[13.5px] text-muted md:flex" aria-label="Main">
            <a href="#how" className="transition-colors hover:text-ink">How it works</a>
            <a href="#features" className="transition-colors hover:text-ink">Features</a>
            <a href="#workflow" className="transition-colors hover:text-ink">Workflow</a>
            <a href="#pricing" className="transition-colors hover:text-ink">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to="/app" className={buttonClasses('primary', 'md')}>
                Open workspace <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <>
                <Link to="/login" className={buttonClasses('ghost', 'md', 'hidden sm:inline-flex')}>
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

      {/* Hero */}
      <section className="relative overflow-hidden pt-[68px]">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top_left,black_10%,transparent_65%)]" aria-hidden />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pb-24 pt-16 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:pb-32 lg:pt-24">
          <div className="min-w-0 animate-fade-up">
            <p className="flex items-center gap-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-600">
              <span className="h-px w-8 bg-brand-500/50" aria-hidden />
              Autonomous research · Live web evidence
            </p>

            <h1 className="mt-7 font-serif text-[2.6rem] font-normal leading-[1.04] tracking-[-0.02em] text-ink sm:text-[4.1rem]">
              Ask a hard question.
              <br />
              <span className="italic text-brand-600">Get a cited report.</span>
            </h1>

            <p className="mt-6 max-w-xl text-[16.5px] leading-relaxed text-muted">
              Vellum plans the research, searches the web, reads the sources, checks the claims for conflicts and writes a structured report where every
              fact links to the page it came from.
            </p>

            <form onSubmit={onSubmit} className="mt-9">
              <div className="rounded-lg border border-line-strong bg-raised p-2 shadow-card transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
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
                  className="w-full resize-none bg-transparent px-3 pb-2 pt-2.5 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 px-1.5 pb-1 pt-1">
                  <p className="pl-1.5 text-xs text-muted">Quick, Standard or Deep depth · you can refine the scope next</p>
                  <Button type="submit" size="md" className="px-5">
                    Start research
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">Try</span>
              {EXAMPLE_QUERIES.slice(0, 3).map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setTopic(example)}
                  className="max-w-full truncate rounded-md border border-line bg-transparent px-3 py-1 text-left text-xs text-muted transition hover:border-ink/30 hover:text-ink sm:max-w-[250px]"
                  title={example}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* Product preview illustration */}
          <div className="relative mx-auto w-full min-w-0 max-w-lg animate-fade-up lg:max-w-none [animation-delay:120ms]">
            <div className="card overflow-hidden rounded-xl bg-raised shadow-lift">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-500" aria-hidden />
                  Research run
                  <span className="text-faint">·</span>
                  <span className="normal-case tracking-normal">Standard depth</span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">Vellum / 01</span>
              </div>

              <div className="grid gap-6 p-5 sm:grid-cols-[0.85fr_1.15fr]">
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-faint">Stages</p>
                  <ul className="mt-3.5 space-y-2.5">
                    <PreviewStage label="Research plan" state="done" />
                    <PreviewStage label="Web search" state="done" />
                    <PreviewStage label="Reading sources" state="done" />
                    <PreviewStage label="Extracting findings" state="done" />
                    <PreviewStage label="Verifying claims" state="current" />
                    <PreviewStage label="Gap analysis" state="pending" />
                    <PreviewStage label="Final report" state="pending" />
                  </ul>
                </div>

                <div className="rounded-lg border border-line bg-paper/70 p-3.5">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-faint">Activity</p>
                  <div className="mt-3 space-y-0 text-[12px] leading-relaxed">
                    <p className="flex items-center gap-2 border-b border-line/70 py-2 text-ink-soft"><Search className="h-3 w-3 shrink-0 text-sky-500" aria-hidden />6 searches · 24 results</p>
                    <p className="flex items-center gap-2 border-b border-line/70 py-2 text-ink-soft"><FileText className="h-3 w-3 shrink-0 text-sky-500" aria-hidden />6 sources read</p>
                    <p className="flex items-center gap-2 border-b border-line/70 py-2 text-ink-soft"><Layers className="h-3 w-3 shrink-0 text-brand-600" aria-hidden />Findings with quotes</p>
                    <p className="flex items-center gap-2 border-b border-line/70 py-2 text-brand-700"><ShieldCheck className="h-3 w-3 shrink-0" aria-hidden />Checked against independent sources</p>
                    <p className="flex items-center gap-2 py-2 text-muted"><Puzzle className="h-3 w-3 shrink-0 text-amber-500" aria-hidden />Gaps found → follow-up queries</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line px-5 py-3 font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
                <span>Sources discovered</span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-ink-soft">24</span>
                  <span>·</span>
                  <span>Analysed</span>
                  <span className="text-ink-soft">6</span>
                  <span>·</span>
                  <span>Findings</span>
                  <span className="text-ink-soft">21</span>
                </div>
              </div>
            </div>

            <div className="card absolute -bottom-12 -left-4 hidden w-64 -rotate-2 bg-raised p-4 shadow-lift sm:block lg:-left-10">
              <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-brand-600">Report preview</p>
              <p className="mt-2 font-serif text-[17px] font-medium text-ink">1. Executive Summary</p>
              <div className="mt-3 space-y-1.5" aria-hidden>
                <div className="h-1 w-full rounded-full bg-ink/10" />
                <div className="h-1 w-11/12 rounded-full bg-ink/10" />
                <div className="h-1 w-4/5 rounded-full bg-ink/[0.07]" />
              </div>
              <p className="mt-3 text-[11px] text-muted">
                Every claim carries a citation
                <span className="cite-chip mx-1">1</span>
                <span className="cite-chip">2</span>
              </p>
            </div>

            <p className="mt-16 text-center text-[11px] text-faint sm:mt-16">Illustration of the Vellum workspace, not a live run.</p>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 sm:px-8 lg:grid-cols-4">
          {[
            { icon: Layers, value: '11', label: 'research stages, from question to cited report' },
            { icon: ShieldCheck, value: '3', label: 'verification passes available at Deep depth' },
            { icon: Globe2, value: '2', label: 'search providers supported: Tavily and Exa' },
            { icon: Zap, value: '0', label: 'simulated steps: every event comes from the backend' },
          ].map((stat) => (
            <div key={stat.label} className="flex items-start gap-4 px-1 py-8 sm:px-6">
              <stat.icon className="mt-1.5 h-4 w-4 shrink-0 text-brand-500" aria-hidden />
              <div>
                <p className="font-serif text-[2.2rem] font-normal leading-none tracking-tight text-ink">{stat.value}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8">
        <SectionHeading
          align="left"
          eyebrow="How it works"
          title="From question to defensible report"
          description="Vellum is not a chat window with a search button. It runs a fixed research workflow with separate agents and hard limits on cost."
        />
        <div className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((step) => (
            <div key={step.step} className="border-t-2 border-ink pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.12em] text-brand-600">{step.step}</span>
                <step.icon className="h-[18px] w-[18px] text-brand-600/80" aria-hidden />
              </div>
              <h3 className="mt-4 font-serif text-[21px] font-medium leading-snug text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-y border-line bg-card py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            align="left"
            eyebrow="Inside the agent"
            title="Built for evidence, not vibes"
            description="Every stage saves its intermediate results. If a source fails or a search errors, the run logs it and continues where it can."
          />
          <div className="mt-12 grid gap-x-14 md:grid-cols-2">
            {FEATURES.map((feature) => (
              <FeatureRow key={feature.title} icon={<feature.icon className="h-[18px] w-[18px]" aria-hidden />} title={feature.title}>
                {feature.text}
              </FeatureRow>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <p className="eyebrow">Research workflow</p>
            <h2 className="mt-3 font-serif text-[2rem] font-normal leading-[1.12] tracking-[-0.015em] text-ink sm:text-[2.5rem]">Watch the work happen</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              When a run starts, the workspace shows the current stage, the number of sources discovered and analysed, the live activity log and any
              errors. The progress you see is driven by events from the research engine — not a timer.
            </p>
            <div className="mt-7 space-y-2.5">
              {DEPTHS.map((depth) => (
                <div key={depth.value} className="rounded-lg border border-line bg-card px-4 py-3.5">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-brand-600">{depth.label}</span>
                  <p className="mt-1 font-serif text-[16px] font-medium text-ink">{depth.tagline}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{depth.details.join(' · ')}</p>
                </div>
              ))}
            </div>
          </div>

          <ol className="rounded-xl border border-line bg-card px-3 py-2 shadow-card sm:px-5 sm:py-3">
            {STAGES.map((stage, i) => (
              <li key={stage.key} className={cn('flex items-start gap-5 py-4', i !== STAGES.length - 1 && 'border-b border-line/80')}>
                <span className="mt-1 w-6 shrink-0 font-mono text-[11px] tracking-[0.08em] text-brand-600">{String(stage.index).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-[18px] font-medium leading-snug text-ink">{stage.label}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{stage.description}</p>
                </div>
                {i === STAGES.length - 1 && (
                  <span className="mt-1 hidden items-center gap-1.5 rounded-md border border-brand-500/25 bg-brand-500/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-brand-700 sm:inline-flex">
                    <BookOpen className="h-3 w-3" aria-hidden /> Report
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 border-t border-line bg-card py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="Pricing"
            title="Example plans"
            description="These plans show how Vellum could be packaged. Billing is not connected in this build, so every plan starts with the same full workspace."
          />
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  'relative flex flex-col rounded-xl border p-7',
                  plan.highlight ? 'border-ink bg-raised shadow-lift' : 'border-line bg-paper/40',
                )}
              >
                {plan.highlight && (
                  <span className="absolute right-6 top-6 rounded-md bg-ink px-2 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-paper">
                    Most popular
                  </span>
                )}
                <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-brand-600">{plan.name}</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-serif text-[3rem] font-normal leading-none tracking-tight text-ink">{plan.price}</span>
                  <span className="text-sm text-muted">{plan.period}</span>
                </div>
                <p className="mt-3 text-sm text-muted">{plan.blurb}</p>
                <ul className="mt-6 flex-1 space-y-3 border-t border-line pt-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-ink-soft">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  to={user ? '/app/new' : '/register'}
                  className={buttonClasses(plan.highlight ? 'primary' : 'secondary', 'lg', 'mt-8 w-full')}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-faint">Placeholder pricing for demonstration. No payment provider is connected.</p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="rounded-xl bg-brand-700 px-6 py-16 text-center sm:px-12">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-200">Vellum Research</p>
          <h2 className="mx-auto mt-4 max-w-2xl font-serif text-[2.2rem] font-normal leading-[1.1] tracking-[-0.015em] text-paper sm:text-[2.8rem]">
            Have a question that deserves a <span className="italic">real answer?</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-brand-100/85">
            Give Vellum a topic. Get a plan, a trail of real sources and a report you can check line by line.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? '/app/new' : '/register'} className={buttonClasses('secondary', 'lg', 'border-transparent bg-paper px-7 text-ink hover:border-transparent hover:bg-white')}>
              Start research <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href="#workflow" className={buttonClasses('secondary', 'lg', 'border-brand-500/60 bg-transparent text-paper hover:border-paper hover:bg-transparent')}>
              See the workflow
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo to="/" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              An autonomous research agent that shows its work: every search, every source, every claim it could not verify.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-faint">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><a href="#how" className="transition hover:text-ink">How it works</a></li>
              <li><a href="#features" className="transition hover:text-ink">Features</a></li>
              <li><a href="#workflow" className="transition hover:text-ink">Workflow</a></li>
              <li><a href="#pricing" className="transition hover:text-ink">Pricing</a></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-faint">Workspace</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link to="/app" className="transition hover:text-ink">Dashboard</Link></li>
              <li><Link to="/app/new" className="transition hover:text-ink">New research</Link></li>
              <li><Link to="/app/saved" className="transition hover:text-ink">Saved reports</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-faint">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link to="/login" className="transition hover:text-ink">Sign in</Link></li>
              <li><Link to="/register" className="transition hover:text-ink">Create account</Link></li>
              <li className="inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5" aria-hidden /> Markdown &amp; PDF export</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-faint sm:flex-row sm:px-8">
            <p>© {new Date().getFullYear()} Vellum. Research that can be checked.</p>
            <p>Reports are AI-generated from web sources. Verify important facts before you rely on them.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
