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
              'flex gap-3 rounded-xl px-3 py-2.5 transition',
              state === 'current' && 'bg-brand-500/[0.08] ring-1 ring-brand-400/20',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
                state === 'done' && 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
                state === 'current' && 'border-brand-400/60 bg-brand-500/20 text-brand-100',
                state === 'failed' && 'border-rose-400/40 bg-rose-400/10 text-rose-300',
                state === 'pending' && 'border-white/10 text-slate-600',
              )}
            >
              {state === 'done' ? (
                <Check className="h-3.5 w-3.5" aria-hidden />
              ) : state === 'failed' ? (
                <X className="h-3.5 w-3.5" aria-hidden />
              ) : state === 'current' ? (
                <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-300" aria-hidden />
              ) : (
                stage.index
              )}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  'text-sm leading-snug',
                  state === 'pending' ? 'text-slate-500' : state === 'done' ? 'text-slate-300' : 'font-medium text-white',
                )}
              >
                {stage.label}
              </p>
              {(state === 'current' || state === 'failed') && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{stage.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
