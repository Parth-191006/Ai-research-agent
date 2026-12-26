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
      <header className="border-b border-line bg-paper/50">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/app" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Dashboard
          </Link>
          <Badge tone="brand">
            <Sparkles className="h-3 w-3" aria-hidden /> New research
          </Badge>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brand-600">New research / Brief</p>
          <h1 className="mt-3 font-display text-[2.3rem] font-semibold leading-[1.03] tracking-[-0.02em] text-ink sm:text-[2.9rem]">Configure your research</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            Only the research question is required. Everything else shapes how deep and how focused the agent goes.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            {error && (
              <div role="alert" className="rounded-[3px] border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-sm leading-relaxed text-rose-500">
                <p>{error.message}</p>
                {error.code === 'CONFIGURATION_ERROR' && (
                  <p className="mt-1 text-xs text-rose-500/80">
                    An administrator needs to add the AI or search API key to the server environment. You can still create the project, but the run will stop
                    with the same message.
                  </p>
                )}
                {error.code === 'TOO_MANY_ACTIVE' && (
                  <Link to="/app" className="mt-2 inline-block text-xs font-medium text-ink underline underline-offset-2">
                    Open the dashboard to see running projects
                  </Link>
                )}
              </div>
            )}

            <section className="card space-y-6 p-5 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center bg-ink font-mono text-[11px] font-medium text-paper">1</span>
                <h2 className="font-display text-[20px] font-semibold text-ink">The question</h2>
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
                <span className="flex h-7 w-7 items-center justify-center bg-ink font-mono text-[11px] font-medium text-paper">2</span>
                <h2 className="font-display text-[20px] font-semibold text-ink">Depth</h2>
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
                        'rounded-[3px] border p-4 text-left transition',
                        active
                          ? 'border-ink bg-raised shadow-[4px_4px_0_0_#14130F]'
                          : 'border-ink/15 bg-card hover:border-ink/50 hover:bg-raised',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className={cn('font-display text-[17px] font-semibold', active ? 'text-ink' : 'text-ink-soft')}>{option.label}</span>
                        <span
                          className={cn(
                            'flex h-4 w-4 items-center justify-center rounded-full border',
                            active ? 'border-brand-600 bg-brand-600 text-paper' : 'border-line-strong',
                          )}
                        >
                          {active && <Check className="h-2.5 w-2.5" aria-hidden />}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{option.tagline}</p>
                      <ul className="mt-3 space-y-1">
                        {option.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
                            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand-600/70" aria-hidden />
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
                <span className="flex h-7 w-7 items-center justify-center bg-ink font-mono text-[11px] font-medium text-paper">3</span>
                <h2 className="font-display text-[20px] font-semibold text-ink">Scope and sources</h2>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Geographic scope" htmlFor="research-scope" optional hint="A country, region or city. Leave empty for global.">
                  <div className="relative">
                    <Globe2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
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
                            ? 'border-brand-500/50 bg-brand-500/15 text-brand-700'
                            : 'border-line-strong bg-ink/[0.03] text-muted hover:border-line-strong hover:text-ink-soft',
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
            <div className="card relative overflow-hidden p-5">
              <div className="absolute inset-x-0 top-0 h-[3px] bg-brand-500" aria-hidden />
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-brand-600" aria-hidden />
                <h2 className="font-display text-[19px] font-semibold text-ink">Run summary</h2>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Depth</dt>
                  <dd className="text-right font-medium text-ink">{selectedDepth.label}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Max searches</dt>
                  <dd className="text-right text-ink-soft">{selectedDepth.details[0].replace('Up to ', '')}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Max sources read</dt>
                  <dd className="text-right text-ink-soft">{selectedDepth.details[1].replace('Up to ', '')}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Scope</dt>
                  <dd className="text-right text-ink-soft">{scope.trim() || 'Global'}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Time period</dt>
                  <dd className="text-right text-ink-soft">{timePeriod}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Source types</dt>
                  <dd className="max-w-[190px] text-right text-ink-soft">{sourceTypes.length ? sourceTypes.join(', ') : 'Any credible source'}</dd>
                </div>
              </dl>

              <Button type="submit" size="lg" loading={submitting} className="mt-6 w-full">
                {submitting ? 'Starting research…' : 'Start research'}
                {!submitting && <ArrowRight className="h-4 w-4" aria-hidden />}
              </Button>

              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                The run uses the real APIs you configured. Each depth has hard limits on searches, sources and AI calls.
              </p>
            </div>

            <div className="card p-5">
              <h2 className="font-display text-[19px] font-semibold text-ink">What happens next</h2>
              <ol className="mt-4 space-y-2">
                {STAGES.map((stage) => (
                  <li key={stage.key} className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-muted">
                    <span className="mt-0.5 font-mono text-[10px] text-brand-600/80">{String(stage.index).padStart(2, '0')}</span>
                    {stage.label}
                  </li>
                ))}
              </ol>
              <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-muted">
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
