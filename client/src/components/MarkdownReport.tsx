import { memo, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Reference } from '../types';
import { headingId } from '../utils/citations';
import { ReportReferences } from './report/ReportReferences';

function textOf(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(textOf).join('');
  if (children && typeof children === 'object' && 'props' in children) {
    return textOf((children as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

/** Keep internal `cite:` links and normal web links; strip any other scheme. */
function safeUrl(url: string): string {
  if (/^cite:\d+$/.test(url)) return url;
  if (/^(https?:\/\/|mailto:|#|\/)/i.test(url)) return url;
  return '';
}

interface MarkdownReportProps {
  body: string;
  references?: Reference[];
  referencesMarkdown?: string;
  onCitationClick?: (index: number) => void;
}

/**
 * Renders the report body. Citations were pre-processed into `cite:` links and
 * become clickable chips that open the matching source in the reference panel.
 */
export const MarkdownReport = memo(function MarkdownReport({ body, references, referencesMarkdown, onCitationClick }: MarkdownReportProps) {
  const components: Components = {
    h2: ({ children }) => <h2 id={headingId(textOf(children))}>{children}</h2>,
    h3: ({ children }) => <h3 id={headingId(textOf(children))}>{children}</h3>,
    a: ({ href, children }) => {
      if (href && href.startsWith('cite:')) {
        const index = Number(href.slice(5));
        return (
          <span
            role="button"
            tabIndex={0}
            className="cite-chip"
            onClick={(event) => {
              event.preventDefault();
              onCitationClick?.(index);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onCitationClick?.(index);
              }
            }}
            title={`View source ${index}`}
            aria-label={`View source ${index}`}
          >
            {children}
          </span>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow">
          {children}
        </a>
      );
    },
    table: ({ children }) => (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    ),
  };

  const referenceComponents: Components = {
    a: ({ href, children }) => (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-all">
        {children}
      </a>
    ),
  };

  return (
    <div className="report-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} urlTransform={safeUrl}>
        {body}
      </ReactMarkdown>
      {references ? (
        <ReportReferences references={references} />
      ) : (
        referencesMarkdown && (
          <div className="report-references">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={referenceComponents}>
              {referencesMarkdown}
            </ReactMarkdown>
          </div>
        )
      )}
    </div>
  );
});
