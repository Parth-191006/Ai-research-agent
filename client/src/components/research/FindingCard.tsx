import { ExternalLink, Quote } from 'lucide-react';
import type { FindingRow } from '../../types';
import { CATEGORY_LABEL } from '../../utils/constants';
import { cn } from '../../utils/cn';
import { VerificationBadge } from '../StatusBadge';
import { Badge } from '../ui/Badge';

export function FindingCard({ finding }: { finding: FindingRow }) {
  return (
    <article className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{CATEGORY_LABEL[finding.category] ?? finding.category}</Badge>
        <VerificationBadge status={finding.verificationStatus} />
        <span className="ml-auto inline-flex items-center gap-1" title={`Importance ${finding.importance} of 5`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className={cn('h-1.5 w-1.5 rounded-full', n <= finding.importance ? 'bg-brand-400' : 'bg-white/10')}
              aria-hidden
            />
          ))}
          <span className="ml-1 text-[11px] text-slate-500">importance</span>
        </span>
      </div>

      <p className="mt-3 text-[15px] font-medium leading-relaxed text-slate-100">{finding.claim}</p>
      {finding.detail && <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{finding.detail}</p>}

      {finding.quote && (
        <blockquote className="mt-3 flex gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5 text-[13px] italic leading-relaxed text-slate-400">
          <Quote className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-400/70" aria-hidden />
          <span>{finding.quote}</span>
        </blockquote>
      )}

      {finding.verificationNote && (
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          <span className="font-semibold uppercase tracking-wider text-slate-500">Verifier:</span> {finding.verificationNote}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        {finding.source ? (
          <a
            href={finding.source.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex min-w-0 items-center gap-1.5 transition hover:text-brand-200"
          >
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{finding.source.domain}</span>
            <span className="hidden truncate text-slate-600 sm:inline">· {finding.source.title}</span>
          </a>
        ) : (
          <span>Source unavailable</span>
        )}
        <span className="ml-auto">Confidence {finding.confidence}/5</span>
      </div>
    </article>
  );
}
