import { ExternalLink, FileText, Globe } from 'lucide-react';
import type { SourceRow } from '../../types';
import { Badge } from '../ui/Badge';

const DOMAIN_GRADIENTS = [
  'from-brand-500/70 to-electric/70',
  'from-emerald-500/60 to-sky-500/60',
  'from-amber-500/60 to-rose-500/60',
  'from-fuchsia-500/60 to-brand-500/70',
  'from-sky-500/60 to-indigo-500/70',
];

function gradientFor(domain: string): string {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) hash = (hash * 31 + domain.charCodeAt(i)) >>> 0;
  return DOMAIN_GRADIENTS[hash % DOMAIN_GRADIENTS.length];
}

export function SourceCard({ source }: { source: SourceRow }) {
  const analysed = source.status === 'FETCHED';
  const failed = source.status === 'FAILED';

  return (
    <article className="card card-hover p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradientFor(source.domain)} text-sm font-semibold uppercase text-white`}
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
              className="group inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-slate-100 transition hover:text-brand-200"
            >
              <span className="line-clamp-2">{source.title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:text-brand-300" aria-hidden />
            </a>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              {source.isPdf ? <FileText className="h-3 w-3" aria-hidden /> : <Globe className="h-3 w-3" aria-hidden />}
              {source.domain}
            </span>
            {source.publishedAt && <span>· Published {source.publishedAt}</span>}
            {source.round > 0 && <span>· Follow-up round {source.round}</span>}
          </div>

          {source.description && !failed && (
            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-slate-400">{source.description}</p>
          )}

          {failed && source.error && (
            <p className="mt-2 rounded-lg border border-rose-400/15 bg-rose-400/[0.06] px-3 py-2 text-xs leading-relaxed text-rose-200/90">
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
              <span className="text-[11px] text-slate-500">{Math.max(1, Math.round(source.contentChars / 1000))}k characters read</span>
            )}
            {source.provider && <span className="text-[11px] text-slate-600">via {source.provider}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
