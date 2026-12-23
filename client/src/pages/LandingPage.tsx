import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  FileText,
  ListChecks,
  Puzzle,
  Search,
  ShieldCheck,
  Sparkles,
  Activity,
  Zap,
  Globe2,
  Layers,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Button, buttonClasses } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { DEPTHS, EXAMPLE_QUERIES, STAGES } from '../utils/constants';
import { cn } from '../utils/cn';

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-[15px] leading-relaxed text-slate-400">{description}</p>}
    </div>
  );
}

function PreviewStage({ label, state }: { label: string; state: 'done' | 'current' | 'pending' }) {
  return (
    <li className="flex items-center gap-2.5 text-[12.5px]">
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-full border',
          state === 'done' && 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
          state === 'current' && 'border-brand-400/60 bg-brand-500/20 text-brand-100',
          state === 'pending' && 'border-white/10 text-slate-600',
        )}
      >
        {state === 'done' ? <Check className="h-3 w-3" aria-hidden /> : state === 'current' ? <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-300" /> : null}
      </span>
      <span className={state === 'pending' ? 'text-slate-600' : state === 'current' ? 'font-medium text-white' : 'text-slate-400'}>{label}</span>
    </li>
  );
}

function FeatureCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="card card-hover p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-400/25 bg-gradient-to-br from-brand-500/20 to-electric/10 text-brand-200">
        {icon}
      </div>
      <h3 className="mt-4 text-[15px] font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">{children}</p>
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
    icon: Activity,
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
    <div className="relative min-h-screen overflow-x-hidden bg-canvas text-slate-200">
      {/* Header */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-canvas/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo to="/" />
          <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex" aria-label="Main">
            <a href="#how" className="transition hover:text-white">How it works</a>
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#workflow" className="transition hover:text-white">Workflow</a>
            <a href="#pricing" className="transition hover:text-white">Pricing</a>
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
      <section className="relative overflow-hidden pt-16">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" aria-hidden />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]" aria-hidden />
        <div className="pointer-events-none absolute right-[-10%] top-40 h-[360px] w-[360px] rounded-full bg-electric/10 blur-[100px]" aria-hidden />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-brand-500/[0.08] px-3 py-1 text-xs font-medium text-brand-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Autonomous research agent · live web evidence
            </span>

            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
              Ask a hard question.
              <br />
              <span className="text-gradient">Get a cited report.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-400">
              Vellum plans the research, searches the web, reads the sources, checks the claims for conflicts and writes a structured report where every
              fact links to the page it came from.
            </p>

            <form onSubmit={onSubmit} className="mt-8">
              <div className="relative rounded-2xl border border-white/10 bg-surface/80 p-2 shadow-card transition focus-within:border-brand-400/50 focus-within:shadow-glow">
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
                  rows={2}
                  maxLength={2000}
                  placeholder="What do you want to research? e.g. Is a four-day work week good for productivity?"
                  className="w-full resize-none bg-transparent px-3.5 pb-2 pt-3 text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-1 pt-1">
                  <p className="pl-1.5 text-xs text-slate-500">Quick, Standard or Deep depth · you can refine the scope next</p>
                  <Button type="submit" size="md" className="px-5">
                    Start research
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Try:</span>
              {EXAMPLE_QUERIES.slice(0, 3).map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setTopic(example)}
                  className="max-w-full truncate rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-left text-xs text-slate-400 transition hover:border-brand-400/30 hover:text-slate-100 sm:max-w-[260px]"
                  title={example}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* Product preview illustration */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up lg:max-w-none [animation-delay:120ms]">
            <div className="absolute -inset-8 -z-10 rounded-[3rem] bg-gradient-to-tr from-brand-600/25 via-electric/10 to-transparent blur-3xl" aria-hidden />
            <div className="card relative overflow-hidden bg-surface/90 shadow-card">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                  <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-400" aria-hidden />
                  Research run
                  <span className="text-slate-600">·</span>
                  <span className="font-normal text-slate-500">Standard depth</span>
                </div>
                <div className="flex gap-1.5" aria-hidden>
                  <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
                </div>
              </div>

              <div className="grid gap-5 p-5 sm:grid-cols-[0.9fr_1.1fr]">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Stages</p>
                  <ul className="mt-3 space-y-2.5">
                    <PreviewStage label="Research plan" state="done" />
                    <PreviewStage label="Web search" state="done" />
                    <PreviewStage label="Reading sources" state="done" />
                    <PreviewStage label="Extracting findings" state="done" />
                    <PreviewStage label="Verifying claims" state="current" />
                    <PreviewStage label="Gap analysis" state="pending" />
                    <PreviewStage label="Final report" state="pending" />
                  </ul>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-canvas/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Activity</p>
                  <div className="mt-3 space-y-2.5 text-[11.5px] leading-relaxed">
                    <p className="flex gap-2 text-slate-400"><Search className="mt-0.5 h-3 w-3 shrink-0 text-sky-300" aria-hidden />6 searches · 24 results</p>
                    <p className="flex gap-2 text-slate-400"><FileText className="mt-0.5 h-3 w-3 shrink-0 text-sky-300" aria-hidden />6 sources read</p>
                    <p className="flex gap-2 text-slate-400"><Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-violet-300" aria-hidden />Findings with quotes</p>
                    <p className="flex gap-2 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.05] px-2.5 py-2 text-emerald-100/90">
                      <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-emerald-300" aria-hidden />
                      Checked against independent sources
                    </p>
                    <p className="flex gap-2 text-slate-500"><Puzzle className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" aria-hidden />Gaps found → follow-up queries</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 text-[11px] text-slate-500">
                <span>Sources discovered</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-slate-400">24</span>
                  <span className="text-slate-700">·</span>
                  <span>Analysed</span>
                  <span className="font-mono text-slate-400">6</span>
                  <span className="text-slate-700">·</span>
                  <span>Findings</span>
                  <span className="font-mono text-slate-400">21</span>
                </div>
              </div>
            </div>

            <div className="card absolute -bottom-10 -left-3 hidden w-60 -rotate-3 bg-raised/95 p-4 shadow-2xl sm:block lg:-left-10">
              <p className="eyebrow text-[9.5px]">Report preview</p>
              <p className="mt-2 font-serif text-[15px] font-semibold text-white">1. Executive Summary</p>
              <div className="mt-2.5 space-y-1.5" aria-hidden>
                <div className="h-1.5 w-full rounded-full bg-white/10" />
                <div className="h-1.5 w-11/12 rounded-full bg-white/10" />
                <div className="h-1.5 w-4/5 rounded-full bg-white/[0.07]" />
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Every claim carries a citation
                <span className="cite-chip mx-1">1</span>
                <span className="cite-chip">2</span>
              </p>
            </div>

            <p className="mt-14 text-center text-[11px] text-slate-600 sm:mt-16">Illustration of the Vellum workspace, not a live run.</p>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y border-white/[0.06] bg-surface/40">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 sm:px-8 lg:grid-cols-4">
          {[
            { icon: Layers, value: '11', label: 'research stages, from question to cited report' },
            { icon: ShieldCheck, value: '3', label: 'verification passes available at Deep depth' },
            { icon: Globe2, value: '2', label: 'search providers supported: Tavily and Exa' },
            { icon: Zap, value: '0', label: 'simulated steps: every event comes from the backend' },
          ].map((stat) => (
            <div key={stat.label} className="flex items-start gap-3 px-2 py-7 sm:px-6">
              <stat.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden />
              <div>
                <p className="text-2xl font-semibold tracking-tight text-white">{stat.value}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From question to defensible report"
          description="Vellum is not a chat window with a search button. It runs a fixed research workflow with separate agents and hard limits on cost."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((step) => (
            <div key={step.step} className="card card-hover relative p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-400/25 bg-brand-500/10 text-brand-200">
                  <step.icon className="h-[18px] w-[18px]" aria-hidden />
                </div>
                <span className="font-mono text-xs text-slate-600">{step.step}</span>
              </div>
              <h3 className="mt-5 text-[15px] font-semibold text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative scroll-mt-20 border-y border-white/[0.06] bg-surface/30 py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="Inside the agent"
            title="Built for evidence, not vibes"
            description="Every stage saves its intermediate results. If a source fails or a search errors, the run logs it and continues where it can."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <FeatureCard key={feature.title} icon={<feature.icon className="h-[18px] w-[18px]" aria-hidden />} title={feature.title}>
                {feature.text}
              </FeatureCard>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <p className="eyebrow">Research workflow</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Watch the work happen</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
              When a run starts, the workspace shows the current stage, the number of sources discovered and analysed, the live activity log and any
              errors. The progress you see is driven by events from the research engine — not a timer.
            </p>
            <div className="mt-6 space-y-3">
              {DEPTHS.map((depth) => (
                <div key={depth.value} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                  <span className="mt-0.5 rounded-md border border-brand-400/25 bg-brand-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-200">
                    {depth.label}
                  </span>
                  <div>
                    <p className="text-sm text-slate-200">{depth.tagline}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{depth.details.join(' · ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ol className="relative space-y-2 rounded-3xl border border-white/[0.07] bg-surface/60 p-4 sm:p-6">
            {STAGES.map((stage, i) => (
              <li key={stage.key} className="flex items-start gap-4 rounded-2xl px-3 py-3.5 transition hover:bg-white/[0.03] sm:px-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] font-mono text-xs text-brand-200">
                  {String(stage.index).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-100">{stage.label}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{stage.description}</p>
                </div>
                {i === STAGES.length - 1 && (
                  <span className="mt-1 hidden items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-300 sm:inline-flex">
                    <BookOpen className="h-3 w-3" aria-hidden /> Report
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 border-t border-white/[0.06] bg-surface/30 py-24">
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
                  'relative flex flex-col rounded-3xl border p-7',
                  plan.highlight
                    ? 'border-brand-400/40 bg-gradient-to-b from-brand-500/[0.12] to-surface shadow-glow'
                    : 'border-white/[0.07] bg-surface/70',
                )}
              >
                {plan.highlight && (
                  <span className="absolute right-6 top-6 rounded-full border border-brand-400/40 bg-brand-500/20 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-brand-100">
                    Most popular
                  </span>
                )}
                <p className="text-sm font-medium text-slate-300">{plan.name}</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tracking-tight text-white">{plan.price}</span>
                  <span className="text-sm text-slate-500">{plan.period}</span>
                </div>
                <p className="mt-2 text-sm text-slate-400">{plan.blurb}</p>
                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden />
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
          <p className="mt-6 text-center text-xs text-slate-600">Placeholder pricing for demonstration. No payment provider is connected.</p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-brand-600/25 via-surface to-electric/10 px-6 py-14 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" aria-hidden />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Have a question that deserves a real answer?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-slate-300">
              Give Vellum a topic. Get a plan, a trail of real sources and a report you can check line by line.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={user ? '/app/new' : '/register'} className={buttonClasses('primary', 'lg', 'px-7')}>
                Start research <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a href="#workflow" className={buttonClasses('secondary', 'lg')}>
                See the workflow
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-surface/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo to="/" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">
              An autonomous research agent that shows its work: every search, every source, every claim it could not verify.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li><a href="#how" className="transition hover:text-slate-200">How it works</a></li>
              <li><a href="#features" className="transition hover:text-slate-200">Features</a></li>
              <li><a href="#workflow" className="transition hover:text-slate-200">Workflow</a></li>
              <li><a href="#pricing" className="transition hover:text-slate-200">Pricing</a></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li><Link to="/app" className="transition hover:text-slate-200">Dashboard</Link></li>
              <li><Link to="/app/new" className="transition hover:text-slate-200">New research</Link></li>
              <li><Link to="/app/saved" className="transition hover:text-slate-200">Saved reports</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li><Link to="/login" className="transition hover:text-slate-200">Sign in</Link></li>
              <li><Link to="/register" className="transition hover:text-slate-200">Create account</Link></li>
              <li className="inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5" aria-hidden /> Markdown &amp; PDF export</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/[0.06]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-slate-600 sm:flex-row sm:px-8">
            <p>© {new Date().getFullYear()} Vellum. Research that can be checked.</p>
            <p>Reports are AI-generated from web sources. Verify important facts before you rely on them.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
