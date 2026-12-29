import { useEffect, useRef, useState } from 'react';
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
  if (status === 'SUPPORTED') return 'bg-emerald-500';
  if (status === 'UNVERIFIED') return 'bg-faint';
  return 'bg-amber-500';
}

/** Source preview image in the expanded reference. Hidden when it cannot load. */
function PanelImage({ src, href }: { src: string; href: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="block overflow-hidden rounded-lg border border-line bg-ink/[0.04]"
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-36 w-full object-cover"
        onError={() => setFailed(true)}
      />
    </a>
  );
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
      <p className="rounded-lg border border-line bg-ink/[0.03] p-4 text-base leading-relaxed text-muted">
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
              'rounded-2xl border transition',
              open ? 'ref-highlight border-line-strong bg-paper' : 'border-line bg-raised hover:border-line-strong',
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(ref.index)}
              aria-expanded={open}
              className="flex w-full items-start gap-3 p-3.5 text-left"
            >
              <span className="mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-lg border border-line bg-paper px-1.5 text-[13px] font-semibold text-muted">
                {ref.index}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[13px] font-medium leading-snug text-ink', !open && 'line-clamp-2')}>{ref.title}</span>
                <span className="mt-1 block text-[13px] text-muted">
                  {ref.domain}
                  {ref.publishedAt ? ` · ${ref.publishedAt}` : ''}
                  {ref.isPdf ? ' · PDF' : ''}
                </span>
              </span>
              <ChevronDown className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 text-muted transition', open && 'rotate-180')} aria-hidden />
            </button>

            {open && (
              <div className="space-y-3 border-t border-line px-3.5 pb-3.5 pt-3 text-[13px] leading-relaxed text-muted">
                {ref.imageUrl && <PanelImage src={ref.imageUrl} href={ref.url} />}
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="block break-all text-[13px] text-brand-600 transition hover:underline"
                >
                  {ref.url}
                </a>
                <p>
                  <span className="text-muted">Published:</span> {ref.publishedAt || 'not stated'} · <span className="text-muted">Accessed:</span>{' '}
                  {formatDateLong(ref.accessedAt)}
                </p>

                {ref.claims && ref.claims.length > 0 && (
                  <div>
                    <p className="text-[13px] font-semibold text-muted">Claims drawn from this source</p>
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
                  className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-line-strong bg-card px-3 py-2 text-[13px] font-semibold text-ink transition-all hover:border-ink hover:bg-paper active:scale-[0.99]"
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
