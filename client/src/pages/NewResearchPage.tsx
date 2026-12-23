import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, Globe2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClasses } from '../components/ui/Button';
import { Field, Input, Select, Textarea } from '../components/ui/Input';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ApiError } from '../services/api';
import { researchApi } from '../services/research';
import type { ResearchDepth } from '../types';
import {
  DEPTHS,
  GEOGRAPHY_SUGGESTIONS,
  SOURCE_TYPE_OPTIONS,
  STAGES,
  TIME_PERIOD_OPTIONS,
} from '../utils/constants';
import { cn } from '../utils/cn';

export default function NewResearchPage() {
  useDocumentTitle('New research');
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [question, setQuestion] = useState(params.get('topic')?.slice(0, 2000) ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [depth, setDepth] = useState<ResearchDepth>('STANDARD');
  const [scope, setScope] = useState('');
  const [timePeriod, setTimePeriod] = useState('Any time');
  const [sourceTypes, setSourceTypes] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedDepth = useMemo(() => DEPTHS.find((d) => d.value === depth) ?? DEPTHS[1], [depth]);

  const toggleSourceType = (type: string) => {
    setSourceTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const cleanQuestion = question.trim();
    if (cleanQuestion.length < 10) {
      setError({ message: 'Describe your research topic or question in at least 10 characters.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await researchApi.create({
        question: cleanQuestion,
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        depth,
        geographicScope: scope.trim() || undefined,
        timePeriod: timePeriod !== 'Any time' ? timePeriod : undefined,
        sourceTypes,
        instructions: instructions.trim() || undefined,
      });
      navigate(`/app/research/${res.project.id}`);
    } catch (err) {
      if (err instanceof ApiError) setError({ message: err.message, code: err.code });
      else setError({ message: 'Could not start the research. Try again.' });
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      <header className="border-b border-white/[0.06] bg-canvas/50">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/app" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Dashboard
          </Link>
          <Badge tone="brand">
            <Sparkles className="h-3 w-3" aria-hidden /> New research
          </Badge>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Configure your research</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Only the research question is required. Everything else shapes how deep and how focused the agent goes.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            {error && (
              <div role="alert" className="rounded-xl border border-rose-400/25 bg-rose-400/[0.08] px-4 py-3 text-sm leading-relaxed text-rose-200">
                <p>{error.message}</p>
                {error.code === 'CONFIGURATION_ERROR' && (
                  <p className="mt-1 text-xs text-rose-200/80">
                    An administrator needs to add the AI or search API key to the server environment. You can still create the project, but the run will stop
                    with the same message.
                  </p>
                )}
                {error.code === 'TOO_MANY_ACTIVE' && (
                  <Link to="/app" className="mt-2 inline-block text-xs font-medium text-white underline underline-offset-2">
                    Open the dashboard to see running projects
                  </Link>
                )}
              </div>
            )}

            <section className="card space-y-6 p-5 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/10 text-xs font-semibold text-brand-200">1</span>
                <h2 className="text-base font-semibold text-white">The question</h2>
              </div>

              <Field label="Research topic or question" htmlFor="research-question" hint={`${question.length}/2000 characters · Be specific. A clear question produces better searches and a sharper report.`}>
                <Textarea
                  id="research-question"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="e.g. What does the evidence say about the effect of congestion charges on air quality and local business revenue?"
                />
              </Field>

              <Field label="Report title" htmlFor="research-title" optional hint="Leave empty to let the planner name the report.">
                <Input
                  id="research-title"
                  maxLength={140}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Congestion charges: air quality and business effects"
                />
              </Field>

              <Field label="Objective or description" htmlFor="research-description" optional hint="What is this research for? Any angle or audience the agent should keep in mind.">
                <Textarea
                  id="research-description"
                  rows={3}
                  maxLength={1500}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="e.g. A briefing for a city council deciding whether to introduce a congestion charge."
                />
              </Field>
            </section>

            <section className="card space-y-6 p-5 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/10 text-xs font-semibold text-brand-200">2</span>
                <h2 className="text-base font-semibold text-white">Depth</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Research depth">
                {DEPTHS.map((option) => {
                  const active = depth === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setDepth(option.value)}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition',
                        active
                          ? 'border-brand-400/60 bg-brand-500/[0.10] shadow-[0_0_0_1px_rgba(117,97,255,0.25)]'
                          : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className={cn('text-sm font-semibold', active ? 'text-white' : 'text-slate-200')}>{option.label}</span>
                        <span
                          className={cn(
                            'flex h-4 w-4 items-center justify-center rounded-full border',
                            active ? 'border-brand-400 bg-brand-500 text-white' : 'border-white/20',
                          )}
                        >
                          {active && <Check className="h-2.5 w-2.5" aria-hidden />}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{option.tagline}</p>
                      <ul className="mt-3 space-y-1">
                        {option.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-slate-500">
                            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand-400/70" aria-hidden />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card space-y-6 p-5 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/10 text-xs font-semibold text-brand-200">3</span>
                <h2 className="text-base font-semibold text-white">Scope and sources</h2>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Geographic scope" htmlFor="research-scope" optional hint="A country, region or city. Leave empty for global.">
                  <div className="relative">
                    <Globe2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
                    <Input
                      id="research-scope"
                      list="geography-options"
                      maxLength={120}
                      value={scope}
                      onChange={(event) => setScope(event.target.value)}
                      placeholder="Global"
                      className="pl-10"
                    />
                    <datalist id="geography-options">
                      {GEOGRAPHY_SUGGESTIONS.map((option) => (
                        <option key={option} value={option} />
                      ))}
                    </datalist>
                  </div>
                </Field>

                <Field label="Time period" htmlFor="research-period" optional hint="How recent should the evidence be?">
                  <Select id="research-period" value={timePeriod} onChange={(event) => setTimePeriod(event.target.value)}>
                    {TIME_PERIOD_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Preferred source types" optional hint="The planner will phrase queries to surface these kinds of sources. Leave empty to accept any credible source.">
                <div className="flex flex-wrap gap-2">
                  {SOURCE_TYPE_OPTIONS.map((option) => {
                    const active = sourceTypes.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => toggleSourceType(option)}
                        aria-pressed={active}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition',
                          active
                            ? 'border-brand-400/50 bg-brand-500/15 text-brand-100'
                            : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200',
                        )}
                      >
                        {active && <Check className="h-3 w-3" aria-hidden />}
                        {option}
                      </button>
                    );
                  })}
                </div>
              </Field>

              <Field label="Additional instructions" htmlFor="research-instructions" optional hint="Language, emphasis, things to avoid, a required comparison, and so on.">
                <Textarea
                  id="research-instructions"
                  rows={3}
                  maxLength={1500}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="e.g. Focus on peer-reviewed studies from the last five years. Write the report in French."
                />
              </Field>
            </section>
          </div>

          {/* Summary column */}
          <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
            <div className="card p-5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-brand-300" aria-hidden />
                <h2 className="text-sm font-semibold text-white">Run summary</h2>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Depth</dt>
                  <dd className="text-right font-medium text-slate-100">{selectedDepth.label}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Max searches</dt>
                  <dd className="text-right text-slate-300">{selectedDepth.details[0].replace('Up to ', '')}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Max sources read</dt>
                  <dd className="text-right text-slate-300">{selectedDepth.details[1].replace('Up to ', '')}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Scope</dt>
                  <dd className="text-right text-slate-300">{scope.trim() || 'Global'}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Time period</dt>
                  <dd className="text-right text-slate-300">{timePeriod}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Source types</dt>
                  <dd className="max-w-[190px] text-right text-slate-300">{sourceTypes.length ? sourceTypes.join(', ') : 'Any credible source'}</dd>
                </div>
              </dl>

              <Button type="submit" size="lg" loading={submitting} className="mt-6 w-full">
                {submitting ? 'Starting research…' : 'Start research'}
                {!submitting && <ArrowRight className="h-4 w-4" aria-hidden />}
              </Button>

              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                The run uses the real APIs you configured. Each depth has hard limits on searches, sources and AI calls.
              </p>
            </div>

            <div className="card p-5">
              <h2 className="text-sm font-semibold text-white">What happens next</h2>
              <ol className="mt-4 space-y-2">
                {STAGES.map((stage) => (
                  <li key={stage.key} className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-slate-400">
                    <span className="mt-0.5 font-mono text-[10px] text-brand-300/80">{String(stage.index).padStart(2, '0')}</span>
                    {stage.label}
                  </li>
                ))}
              </ol>
              <p className="mt-4 border-t border-white/[0.06] pt-4 text-xs leading-relaxed text-slate-500">
                You can leave the page. The research keeps running on the server and you can return to it from your dashboard.
              </p>
            </div>

            <Link to="/app" className={buttonClasses('ghost', 'md', 'w-full')}>
              Cancel
            </Link>
          </aside>
        </form>
      </div>
    </div>
  );
}
