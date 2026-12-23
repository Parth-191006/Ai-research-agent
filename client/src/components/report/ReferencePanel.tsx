import { useEffect, useRef } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import type { Reference } from '../../types';
import { cn } from '../../utils/cn';
import { formatDateLong } from '../../utils/format';

interface ReferencePanelProps {
  references: Reference[];
  selected: number | null;
  onSelect: (index: number) => void;
}

function statusDot(status: string): string {
  if (status === 'SUPPORTED') return 'bg-emerald-400';
  if (status === 'UNVERIFIED') return 'bg-slate-500';
  return 'bg-amber-400';
}

/** Source reference panel: each reference expands to show URL, dates and the claims drawn from it. */
export function ReferencePanel({ references, selected, onSelect }: ReferencePanelProps) {
  const itemRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (selected === null) return;
    const node = itemRefs.current[selected];
    if (node) node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected]);

  if (references.length === 0) {
    return (
      <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm leading-relaxed text-slate-500">
        This report has no cited sources. Check the Research Limitations section for why evidence may be missing.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {references.map((ref) => {
        const open = selected === ref.index;
        return (
          <div
            key={ref.index}
            ref={(el) => {
              itemRefs.current[ref.index] = el;
            }}
            className={cn(
              'rounded-xl border transition',
              open ? 'ref-highlight border-brand-400/40 bg-brand-500/[0.07]' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14]',
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(ref.index)}
              aria-expanded={open}
              className="flex w-full items-start gap-3 p-3.5 text-left"
            >
              <span className="mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-brand-400/35 bg-brand-500/15 px-1.5 text-[10px] font-semibold text-brand-100">
                {ref.index}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[13px] font-medium leading-snug text-slate-100', !open && 'line-clamp-2')}>{ref.title}</span>
                <span className="mt-1 block text-[11px] text-slate-500">
                  {ref.domain}
                  {ref.publishedAt ? ` · ${ref.publishedAt}` : ''}
                  {ref.isPdf ? ' · PDF' : ''}
                </span>
              </span>
              <ChevronDown className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 transition', open && 'rotate-180')} aria-hidden />
            </button>

            {open && (
              <div className="space-y-3 border-t border-white/[0.06] px-3.5 pb-3.5 pt-3 text-xs leading-relaxed text-slate-400">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="block break-all font-mono text-[11px] text-brand-300 transition hover:text-brand-200"
                >
                  {ref.url}
                </a>
                <p>
                  <span className="text-slate-500">Published:</span> {ref.publishedAt || 'not stated'} · <span className="text-slate-500">Accessed:</span>{' '}
                  {formatDateLong(ref.accessedAt)}
                </p>

                {ref.claims && ref.claims.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Claims drawn from this source</p>
                    <ul className="mt-1.5 space-y-1.5">
                      {ref.claims.map((claim, i) => (
                        <li key={i} className="flex gap-2">
                          <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', statusDot(claim.status))} aria-hidden />
                          <span>{claim.claim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] text-xs font-medium text-slate-100 transition hover:border-white/20 hover:bg-white/[0.09]"
                >
                  Open original source <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
