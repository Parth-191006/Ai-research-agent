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
        completed && item.isSaved && 'border-brand-500/40',
      )}
    >
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3 sm:flex-nowrap">
        <div
          className={cn(
            'mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
            active && 'border-line bg-paper text-brand-600',
            completed && 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600',
            failed && 'border-rose-500/25 bg-rose-500/10 text-rose-500',
            item.status === 'PENDING' && 'border-line-strong bg-ink/[0.045] text-muted',
          )}
        >
          {active && item.status !== 'PENDING' && <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />}
          {completed && <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden />}
          {failed && <XCircle className="h-[18px] w-[18px]" aria-hidden />}
          {item.status === 'PENDING' && <Clock className="h-[18px] w-[18px]" aria-hidden />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
            <h3 className="min-w-0 line-clamp-3 text-[19px] font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors group-hover:text-brand-700 sm:flex-1 sm:line-clamp-2">
              {item.title}
            </h3>
            <StatusBadge status={item.status} className="shrink-0" />
          </div>

          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">{item.question}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted">
            <Badge tone="neutral" className="text-[13px]">
              {DEPTH_LABEL[item.depth]}
            </Badge>
            <span>{formatRelative(item.updatedAt)}</span>
            {stageLabel && <span className="text-muted">{stageLabel}</span>}
            {item.counts.sources > 0 && <span>{item.counts.sources} sources</span>}
            {item.counts.findings > 0 && <span>{item.counts.findings} findings</span>}
            {item.report && <span>{item.report.wordCount.toLocaleString()} words</span>}
          </div>

          {failed && item.error && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-rose-500">{item.error}</p>}
        </div>

        <div className="flex w-full shrink-0 items-center justify-end gap-1 border-t border-line pt-2 sm:w-auto sm:border-0 sm:pt-0">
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
                'inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-paper',
                item.isSaved ? 'text-brand-600' : 'text-muted hover:text-ink',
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-brand-50 hover:text-brand-600"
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-paper hover:text-ink"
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-rose-500/10 hover:text-rose-500"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
