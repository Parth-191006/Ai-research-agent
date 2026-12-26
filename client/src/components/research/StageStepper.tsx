import { Check, X } from 'lucide-react';
import type { ProjectStatus } from '../../types';
import { STAGES } from '../../utils/constants';
import { cn } from '../../utils/cn';

/** Vertical stepper driven by the real stage index reported by the backend. */
export function StageStepper({ stageIndex, status }: { stageIndex: number; status: ProjectStatus }) {
  const failed = status === 'FAILED';
  const completed = status === 'COMPLETED';

  return (
    <ol className="space-y-1">
      {STAGES.map((stage) => {
        const state: 'done' | 'current' | 'failed' | 'pending' =
          completed || stage.index < stageIndex ? 'done' : stage.index === stageIndex ? (failed ? 'failed' : 'current') : 'pending';

        return (
          <li
            key={stage.index}
            className={cn(
              'flex gap-3 rounded-[3px] px-3 py-2.5 transition',
              state === 'current' && 'bg-brand-500/[0.08] ring-1 ring-brand-500/20',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
                state === 'done' && 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600',
                state === 'current' && 'border-brand-500/60 bg-brand-500/20 text-brand-700',
                state === 'failed' && 'border-rose-500/40 bg-rose-500/10 text-rose-500',
                state === 'pending' && 'border-line-strong text-faint',
              )}
            >
              {state === 'done' ? (
                <Check className="h-3.5 w-3.5" aria-hidden />
              ) : state === 'failed' ? (
                <X className="h-3.5 w-3.5" aria-hidden />
              ) : state === 'current' ? (
                <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-600" aria-hidden />
              ) : (
                stage.index
              )}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  'text-sm leading-snug',
                  state === 'pending' ? 'text-muted' : state === 'done' ? 'text-ink-soft' : 'font-medium text-ink',
                )}
              >
                {stage.label}
              </p>
              {(state === 'current' || state === 'failed') && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{stage.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
