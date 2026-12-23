export interface TocEntry {
  id: string;
  text: string;
  level: 2 | 3;
  sectionIndex: number;
}

export interface ReportSection {
  id: string;
  heading: string;
  text: string;
}

export function stripInlineMarkdown(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function headingId(text: string): string {
  const slug = stripInlineMarkdown(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return `sec-${slug || 'section'}`;
}

/** Split the report markdown into the main body and the appended References section. */
export function splitReport(markdown: string): { body: string; references: string } {
  const match = /^##\s+(?:\d+\.?\s*)?References\s*$/m.exec(markdown);
  if (!match || match.index === undefined) return { body: markdown.trim(), references: '' };
  return { body: markdown.slice(0, match.index).trim(), references: markdown.slice(match.index).trim() };
}

function parseHeading(line: string, level: 2 | 3): string | null {
  const match = (level === 2 ? /^##\s+(.+?)\s*#*\s*$/ : /^###\s+(.+?)\s*#*\s*$/).exec(line);
  return match ? stripInlineMarkdown(match[1]) : null;
}

/** Build a table of contents from the H2/H3 headings in the body. */
export function extractToc(body: string): TocEntry[] {
  const entries: TocEntry[] = [];
  let sectionIndex = -1;
  let inFence = false;

  for (const line of body.split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const h2 = parseHeading(line, 2);
    if (h2) {
      sectionIndex += 1;
      entries.push({ id: headingId(h2), text: h2, level: 2, sectionIndex });
      continue;
    }
    const h3 = parseHeading(line, 3);
    if (h3) entries.push({ id: headingId(h3), text: h3, level: 3, sectionIndex: Math.max(0, sectionIndex) });
  }
  return entries;
}

/** Split the body into H2 sections (used for search inside the report). */
export function getSections(body: string): ReportSection[] {
  const sections: ReportSection[] = [];
  let current: { heading: string; id: string; lines: string[] } | null = null;
  let inFence = false;

  const flush = () => {
    if (!current) return;
    sections.push({ heading: current.heading, id: current.id, text: stripInlineMarkdown(current.lines.join('\n')) });
  };

  for (const line of body.split('\n')) {
    const fence = /^\s*```/.test(line);
    const h2 = !inFence && !fence ? parseHeading(line, 2) : null;
    if (h2) {
      flush();
      current = { heading: h2, id: headingId(h2), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
    if (fence) inFence = !inFence;
  }
  flush();
  return sections;
}

export function countMatches(text: string, query: string): number {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return 0;
  const haystack = text.toLowerCase();
  let count = 0;
  let index = 0;
  while ((index = haystack.indexOf(needle, index)) !== -1) {
    count += 1;
    index += needle.length;
    if (count > 500) break;
  }
  return count;
}

const CITATION_GROUP = /\[(\d+(?:\s*(?:,|;|–|—|-)\s*\d+)*)\]/g;

/**
 * Turn citations like [1], [1, 2] or [2-4] into markdown links with a `cite:`
 * scheme. The markdown renderer turns those links into clickable citation chips.
 */
export function preprocessCitations(body: string): string {
  return body.replace(CITATION_GROUP, (_match, inner: string) => {
    const numbers: string[] = [];
    for (const part of inner.split(/[,;]/)) {
      const piece = part.trim();
      const range = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(piece);
      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);
        if (end >= start && end - start <= 25) {
          for (let n = start; n <= end; n++) numbers.push(String(n));
        }
      } else if (/^\d+$/.test(piece)) {
        numbers.push(piece);
      }
    }
    return Array.from(new Set(numbers))
      .map((n) => `[${n}](cite:${n})`)
      .join('');
  });
}
