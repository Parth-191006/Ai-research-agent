import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  FileText,
  Flag,
  Globe,
  Info,
  ListChecks,
  Puzzle,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { Activity } from '../../types';
import { cn } from '../../utils/cn';
import { formatTime } from '../../utils/format';

const ICONS: Record<string, LucideIcon> = {
  STAGE: Flag,
  PLAN: ListChecks,
  QUERY: Search,
  SOURCE: Globe,
  READ: FileText,
  EXTRACT: Sparkles,
  VERIFY: ShieldCheck,
  GAP: Puzzle,
  ANALYSIS: BarChart3,
  INFO: Info,
  WARNING: AlertTriangle,
  ERROR: XCircle,
  STATUS: CheckCircle2,
};

const TONES: Record<string, string> = {
  PLAN: 'border-brand-500/25 bg-brand-500/10 text-brand-600',
  QUERY: 'border-sky-400/25 bg-sky-400/10 text-sky-500',
  SOURCE: 'border-sky-400/20 bg-sky-400/[0.07] text-sky-500',
  READ: 'border-sky-400/25 bg-sky-400/10 text-sky-500',
  EXTRACT: 'border-violet-500/25 bg-violet-500/10 text-violet-500',
  VERIFY: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600',
  GAP: 'border-amber-400/25 bg-amber-400/10 text-amber-500',
  ANALYSIS: 'border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-500',
  INFO: 'border-line-strong bg-ink/[0.045] text-ink-soft',
  WARNING: 'border-amber-400/25 bg-amber-400/10 text-amber-500',
  ERROR: 'border-rose-500/30 bg-rose-500/10 text-rose-500',
  STATUS: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600',
  STAGE: 'border-line-strong bg-ink/[0.045] text-ink-soft',
};

export function ActivityFeed({ activities, running }: { activities: Activity[]; running: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activities.length]);

  return (
    <div
      ref={scrollRef}
      className="max-h-[600px] min-h-[320px] overflow-y-auto rounded-[3px] border border-line bg-raised p-2"
      aria-live="polite"
    >
      {activities.length === 0 && (
        <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-2 text-center text-muted">
          {running ? (
            <>
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-600" />
              <p className="text-sm">Waiting for the first events…</p>
            </>
          ) : (
            <p className="text-sm">No activity was recorded for this project.</p>
          )}
        </div>
      )}

      <ol className="space-y-0.5">
        {activities.map((activity, i) => {
          const Icon = ICONS[activity.type] ?? Info;
          if (activity.type === 'STAGE') {
            return (
              <li key={activity.id} className="flex items-center gap-3 px-3 pb-1 pt-4 first:pt-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-[2px] border border-brand-500/25 bg-brand-500/[0.08] text-brand-600">
                  <Flag className="h-3 w-3" aria-hidden />
                </span>
                <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink-soft">{activity.message}</p>
                <span className="h-px flex-1 bg-ink/[0.045]" />
                <span className="font-mono text-[10px] text-faint">{formatTime(activity.createdAt)}</span>
              </li>
            );
          }
          return (
            <li
              key={activity.id}
              className={cn(
                'flex items-start gap-3 rounded-[3px] px-3 py-2.5',
                i === activities.length - 1 && running && 'animate-fade-in',
                activity.type === 'WARNING' && 'bg-amber-400/[0.04]',
                activity.type === 'ERROR' && 'bg-rose-500/[0.05]',
              )}
            >
              <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border', TONES[activity.type] ?? TONES.INFO)}>
                <Icon className="h-3.5 w-3.5" aria-hidden />
              </span>
              <p
                className={cn(
                  'min-w-0 flex-1 break-words text-[13px] leading-relaxed',
                  activity.type === 'WARNING' ? 'text-amber-500' : activity.type === 'ERROR' ? 'text-rose-500' : 'text-ink-soft',
                )}
              >
                {activity.message}
              </p>
              <span className="mt-0.5 shrink-0 font-mono text-[10px] text-faint">{formatTime(activity.createdAt)}</span>
            </li>
          );
        })}
        {running && (
          <li className="flex items-center gap-2 px-3 py-3 text-xs text-muted">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-600" aria-hidden />
            Working…
          </li>
        )}
      </ol>
    </div>
  );
}
