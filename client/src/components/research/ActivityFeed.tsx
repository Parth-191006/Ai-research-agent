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
  PLAN: 'border-brand-400/25 bg-brand-500/10 text-brand-200',
  QUERY: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  SOURCE: 'border-sky-400/20 bg-sky-400/[0.07] text-sky-300',
  READ: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  EXTRACT: 'border-violet-400/25 bg-violet-400/10 text-violet-300',
  VERIFY: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  GAP: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  ANALYSIS: 'border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-300',
  INFO: 'border-white/10 bg-white/[0.05] text-slate-300',
  WARNING: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  ERROR: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
  STATUS: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  STAGE: 'border-white/10 bg-white/[0.05] text-slate-300',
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
      className="max-h-[600px] min-h-[320px] overflow-y-auto rounded-2xl border border-white/[0.07] bg-canvas/60 p-2"
      aria-live="polite"
    >
      {activities.length === 0 && (
        <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-2 text-center text-slate-500">
          {running ? (
            <>
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-400" />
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
                <span className="flex h-5 w-5 items-center justify-center rounded-md border border-brand-400/30 bg-brand-500/10 text-brand-200">
                  <Flag className="h-3 w-3" aria-hidden />
                </span>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">{activity.message}</p>
                <span className="h-px flex-1 bg-white/[0.06]" />
                <span className="font-mono text-[10px] text-slate-600">{formatTime(activity.createdAt)}</span>
              </li>
            );
          }
          return (
            <li
              key={activity.id}
              className={cn(
                'flex items-start gap-3 rounded-xl px-3 py-2.5',
                i === activities.length - 1 && running && 'animate-fade-in',
                activity.type === 'WARNING' && 'bg-amber-400/[0.04]',
                activity.type === 'ERROR' && 'bg-rose-400/[0.05]',
              )}
            >
              <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border', TONES[activity.type] ?? TONES.INFO)}>
                <Icon className="h-3.5 w-3.5" aria-hidden />
              </span>
              <p
                className={cn(
                  'min-w-0 flex-1 break-words text-[13px] leading-relaxed',
                  activity.type === 'WARNING' ? 'text-amber-100/90' : activity.type === 'ERROR' ? 'text-rose-200' : 'text-slate-300',
                )}
              >
                {activity.message}
              </p>
              <span className="mt-0.5 shrink-0 font-mono text-[10px] text-slate-600">{formatTime(activity.createdAt)}</span>
            </li>
          );
        })}
        {running && (
          <li className="flex items-center gap-2 px-3 py-3 text-xs text-slate-500">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-400" aria-hidden />
            Working…
          </li>
        )}
      </ol>
    </div>
  );
}
