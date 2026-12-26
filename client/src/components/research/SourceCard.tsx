import { ExternalLink, FileText, Globe } from 'lucide-react';
import type { SourceRow } from '../../types';
import { Badge } from '../ui/Badge';

export function SourceCard({ source }: { source: SourceRow }) {
  const analysed = source.status === 'FETCHED';
  const failed = source.status === 'FAILED';

  return (
    <article className="card card-hover p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-ink/15 bg-paper font-display text-[19px] font-semibold uppercase text-brand-600"
          aria-hidden
        >
          {source.domain.slice(0, 1) || '?'}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="group inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink transition hover:text-brand-600"
            >
              <span className="line-clamp-2">{source.title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-faint transition group-hover:text-brand-500" aria-hidden />
            </a>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              {source.isPdf ? <FileText className="h-3 w-3" aria-hidden /> : <Globe className="h-3 w-3" aria-hidden />}
              {source.domain}
            </span>
            {source.publishedAt && <span>· Published {source.publishedAt}</span>}
            {source.round > 0 && <span>· Follow-up round {source.round}</span>}
          </div>

          {source.description && !failed && (
            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{source.description}</p>
          )}

          {failed && source.error && (
            <p className="mt-2 rounded-[2px] border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 text-xs leading-relaxed text-rose-500">
              Could not read this source: {source.error}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {analysed && (
              <Badge tone="success">
                Analysed · {source.findingsCount} finding{source.findingsCount === 1 ? '' : 's'}
              </Badge>
            )}
            {failed && <Badge tone="danger">Unreadable</Badge>}
            {source.status === 'DISCOVERED' && <Badge tone="neutral">Discovered · not read</Badge>}
            {analysed && source.contentChars > 0 && (
              <span className="text-[11px] text-muted">{Math.max(1, Math.round(source.contentChars / 1000))}k characters read</span>
            )}
            {source.provider && <span className="font-mono text-[10px] uppercase tracking-wide text-faint">via {source.provider}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
