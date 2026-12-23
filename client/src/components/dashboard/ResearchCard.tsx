import { Bookmark, CheckCircle2, Clock, FileText, Loader2, Pencil, Trash2, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ProjectSummary } from '../../types';
import { DEPTH_LABEL, isActiveStatus } from '../../utils/constants';
import { cn } from '../../utils/cn';
import { formatRelative } from '../../utils/format';
import { StatusBadge } from '../StatusBadge';
import { Badge } from '../ui/Badge';

interface ResearchCardProps {
  item: ProjectSummary;
  onRename: (item: ProjectSummary) => void;
  onDelete: (item: ProjectSummary) => void;
  onToggleSave: (item: ProjectSummary) => void;
}

export function ResearchCard({ item, onRename, onDelete, onToggleSave }: ResearchCardProps) {
  const navigate = useNavigate();
  const active = isActiveStatus(item.status);
  const completed = item.status === 'COMPLETED';
  const failed = item.status === 'FAILED';
  const stageLabel = active && item.stageIndex > 0 ? `Stage ${item.stageIndex} of ${item.stageTotal}` : null;

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/app/research/${item.id}`)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') navigate(`/app/research/${item.id}`);
      }}
      className={cn(
        'card card-hover group cursor-pointer p-4 sm:p-5',
        completed && item.isSaved && 'border-brand-400/20',
      )}
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            active && 'border-brand-400/25 bg-brand-500/10 text-brand-300',
            completed && 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
            failed && 'border-rose-400/25 bg-rose-400/10 text-rose-300',
            item.status === 'PENDING' && 'border-white/10 bg-white/[0.04] text-slate-400',
          )}
        >
          {active && item.status !== 'PENDING' && <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />}
          {completed && <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden />}
          {failed && <XCircle className="h-[18px] w-[18px]" aria-hidden />}
          {item.status === 'PENDING' && <Clock className="h-[18px] w-[18px]" aria-hidden />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-slate-100 transition group-hover:text-white">
              {item.title}
            </h3>
            <StatusBadge status={item.status} />
          </div>

          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-400">{item.question}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
            <Badge tone="neutral" className="text-[10.5px]">
              {DEPTH_LABEL[item.depth]}
            </Badge>
            <span>{formatRelative(item.updatedAt)}</span>
            {stageLabel && <span className="text-brand-300/90">{stageLabel}</span>}
            {item.counts.sources > 0 && <span>{item.counts.sources} sources</span>}
            {item.counts.findings > 0 && <span>{item.counts.findings} findings</span>}
            {item.report && <span>{item.report.wordCount.toLocaleString()} words</span>}
          </div>

          {failed && item.error && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-rose-300/80">{item.error}</p>}
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
          {item.report && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onToggleSave(item);
              }}
              title={item.isSaved ? 'Remove from saved' : 'Save report'}
              aria-label={item.isSaved ? 'Remove from saved' : 'Save report'}
              className={cn(
                'rounded-lg p-2 transition hover:bg-white/[0.07]',
                item.isSaved ? 'text-brand-300' : 'text-slate-500 hover:text-slate-200',
              )}
            >
              <Bookmark className={cn('h-4 w-4', item.isSaved && 'fill-current')} aria-hidden />
            </button>
          )}
          {item.report && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/app/research/${item.id}/report`);
              }}
              title="Open report"
              aria-label="Open report"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.07] hover:text-brand-200"
            >
              <FileText className="h-4 w-4" aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onRename(item);
            }}
            title="Rename"
            aria-label="Rename project"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.07] hover:text-slate-200"
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete(item);
            }}
            title="Delete"
            aria-label="Delete project"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
