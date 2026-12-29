import { countWords, formatDate, stripMarkdownFormatting } from '../utils/text';

export interface RegistryEntry {
  sourceId: string;
  title: string;
  url: string;
  domain: string;
  publishedAt: string | null;
  imageUrl?: string | null;
  isPdf: boolean;
}

export interface ReferenceEntry extends RegistryEntry {
  index: number;
  accessedAt: string;
}

export interface FinalizedReport {
  contentMarkdown: string;
  references: ReferenceEntry[];
  wordCount: number;
  citationCount: number;
}

const REFERENCES_HEADING = /^#{1,4}[ \t]*(?:\d+[.)]?[ \t]*)?(references|sources|bibliography|works cited|reference list)[ \t]*$/im;
const CITATION_PATTERN = /\[(\d+(?:\s*(?:,|;|–|—|-)\s*\d+)*)\]/g;

function referenceTitle(title: string): string {
  return (
    stripMarkdownFormatting(title)
      .replace(/[[\]()]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180) || 'Untitled source'
  );
}

/**
 * Turn raw model markdown into the final report:
 * - removes any model-written references section and wrapping code fences,
 * - keeps only citations that point to real sources and renumbers them in order of first use,
 * - appends a References section built from the real source registry.
 */
export function finalizeReport(input: { raw: string; registry: RegistryEntry[]; generatedAt?: Date }): FinalizedReport {
  const generatedAt = input.generatedAt ?? new Date();
  let body = (input.raw || '').replace(/\r\n?/g, '\n').trim();

  const fenced = body.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  if (fenced) body = fenced[1].trim();

  // The page renders the report title itself, so drop a duplicated leading H1.
  body = body.replace(/^#\s+[^\n]+\n+/, '');

  // Remove a references section written by the model (we build our own from real sources).
  const refMatch = REFERENCES_HEADING.exec(body);
  if (refMatch && refMatch.index > body.length * 0.3) {
    body = body.slice(0, refMatch.index).trim();
  }

  const order: number[] = [];
  const numberMap = new Map<number, number>();
  const mapOne = (n: number): number | null => {
    if (!Number.isInteger(n) || n < 1 || n > input.registry.length) return null;
    let mapped = numberMap.get(n);
    if (mapped === undefined) {
      order.push(n);
      mapped = order.length;
      numberMap.set(n, mapped);
    }
    return mapped;
  };

  body = body.replace(CITATION_PATTERN, (_match, inner: string) => {
    const numbers: number[] = [];
    for (const part of inner.split(/[,;]/)) {
      const piece = part.trim();
      const range = piece.match(/^(\d+)\s*[-–—]\s*(\d+)$/);
      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);
        if (end >= start && end - start <= 25) {
          for (let n = start; n <= end; n++) numbers.push(n);
        }
      } else if (/^\d+$/.test(piece)) {
        numbers.push(Number(piece));
      }
    }
    const mapped = Array.from(new Set(numbers.map(mapOne).filter((v): v is number => v !== null)));
    return mapped.map((n) => `[${n}]`).join('');
  });

  // Remove spaces left in front of punctuation by dropped (invalid) citations.
  body = body.replace(/[ \t]+([.,;:!?])/g, '$1').trim();

  const accessedAt = generatedAt.toISOString();
  const references: ReferenceEntry[] = order.map((registryNumber, i) => {
    const entry = input.registry[registryNumber - 1];
    return {
      index: i + 1,
      sourceId: entry.sourceId,
      title: entry.title,
      url: entry.url,
      domain: entry.domain,
      publishedAt: entry.publishedAt,
      imageUrl: entry.imageUrl ?? null,
      isPdf: entry.isPdf,
      accessedAt,
    };
  });

  const refLines = references.map(
    (r) =>
      `[${r.index}] ${referenceTitle(r.title)} *${r.domain}*${r.publishedAt ? `, ${r.publishedAt}` : ''}. [${r.url}](${r.url})`,
  );
  const refsSection = refLines.length
    ? `## 11. References\n\n${refLines.join('\n\n')}`
    : '## 11. References\n\nNo sources were cited in this report.';
  const contentMarkdown = `${body}\n\n${refsSection}\n`;

  return {
    contentMarkdown,
    references,
    wordCount: countWords(body),
    citationCount: references.length,
  };
}

export interface ExportProjectInfo {
  title: string;
  question: string;
  depth: string;
  geographicScope?: string | null;
  timePeriod?: string | null;
  createdAt: Date | string;
  completedAt?: Date | string | null;
}

export interface ExportReportInfo {
  contentMarkdown: string;
  wordCount: number;
  citationCount: number;
  model?: string | null;
}

const DEPTH_LABEL: Record<string, string> = {
  QUICK: 'Quick',
  STANDARD: 'Standard',
  DEEP: 'Deep',
};

/** Build a standalone Markdown file for export. */
export function buildExportMarkdown(project: ExportProjectInfo, report: ExportReportInfo): string {
  const meta = [
    `**Research question:** ${project.question.replace(/\s+/g, ' ').trim()}`,
    `**Depth:** ${DEPTH_LABEL[project.depth] ?? project.depth} · **Words:** ${report.wordCount} · **Sources cited:** ${report.citationCount}`,
    `**Started:** ${formatDate(project.createdAt)}${project.completedAt ? ` · **Completed:** ${formatDate(project.completedAt)}` : ''}`,
  ];
  if (project.geographicScope) meta.push(`**Geographic scope:** ${project.geographicScope}`);
  if (project.timePeriod) meta.push(`**Time period:** ${project.timePeriod}`);

  return [
    `# ${project.title}`,
    '',
    ...meta.map((line) => `> ${line}`),
    '',
    '---',
    '',
    report.contentMarkdown.replace(/\r\n?/g, '\n').trim(),
    '',
    '---',
    '',
    `_Generated by Vellum Research Agent${report.model ? ` using ${report.model}` : ''}. Source URLs are listed in the References section._`,
    '',
  ].join('\n');
}

export function exportFileName(title: string, ext: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'research-report'}.${ext}`;
}
