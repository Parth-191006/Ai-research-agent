import { useState } from 'react';
import type { Reference } from '../../types';
import { formatDateLong } from '../../utils/format';

/** Thumbnail from the source page. Hides itself when the image cannot load. */
function RefThumb({ src, href }: { src: string; href: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <a
      className="ref-thumb"
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      tabIndex={-1}
      aria-hidden="true"
    >
      <img
        src={src}
        alt=""
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </a>
  );
}

/**
 * Reference list at the end of the report. Uses the structured reference data so
 * each entry can show its source image, title, domain and full URL.
 */
export function ReportReferences({ references }: { references: Reference[] }) {
  return (
    <section className="report-references" aria-label="References">
      <h2 id="sec-11-references" className="ref-heading">
        11. References
      </h2>
      {references.length === 0 ? (
        <p className="ref-empty">No sources were cited in this report.</p>
      ) : (
        <ol className="ref-list">
          {references.map((ref) => (
            <li key={ref.index} id={`reference-${ref.index}`} className="ref-card">
              {ref.imageUrl && <RefThumb src={ref.imageUrl} href={ref.url} />}
              <div className="ref-main">
                <div className="ref-head">
                  <span className="ref-num">{ref.index}</span>
                  <a
                    className="ref-title"
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    {ref.title}
                  </a>
                </div>
                <p className="ref-meta">
                  {ref.domain}
                  {ref.publishedAt ? ` · ${ref.publishedAt}` : ''}
                  {ref.isPdf ? ' · PDF' : ''} · Accessed {formatDateLong(ref.accessedAt)}
                </p>
                <a
                  className="ref-url"
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  {ref.url}
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
