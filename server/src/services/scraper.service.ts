import pdfParse from 'pdf-parse';
import { env } from '../config/env';
import { ExternalServiceError, errorMessage } from '../utils/errors';
import { assertSafeUrl, safeFetch } from '../utils/ssrf';
import {
  extractHtmlTitle,
  extractMetaContent,
  htmlToText,
  sanitizeText,
  truncate,
} from '../utils/text';

export interface ScrapedPage {
  url: string;
  finalUrl: string;
  title: string | null;
  description: string | null;
  publishedAt: string | null;
  imageUrl: string | null;
  text: string;
  isPdf: boolean;
  provider: 'firecrawl' | 'direct' | 'pdf';
  statusCode: number | null;
}

const MAX_STORED_CHARS = 80000;
const PDF_MAGIC = Buffer.from('%PDF-');

function looksLikePdf(url: URL): boolean {
  return url.pathname.toLowerCase().endsWith('.pdf');
}

function isPdfBuffer(buffer: Buffer): boolean {
  return buffer.subarray(0, 1024).includes(PDF_MAGIC);
}

function toIsoDateString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value > 1e12 ? value : value * 1000);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    // Normalize full ISO timestamps to a plain calendar date.
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
    return trimmed.slice(0, 40);
  }
  return null;
}

/** Resolve a page preview image URL against the page URL; keep only http(s). */
function resolveImageUrl(value: unknown, baseUrl: string): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1500) return null;
  try {
    const url = new URL(trimmed, baseUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString().slice(0, 1000);
  } catch {
    return null;
  }
}

function safeUrlString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    return new URL(value).toString();
  } catch {
    return null;
  }
}

async function pdfToText(buffer: Buffer): Promise<{ text: string; title: string | null }> {
  try {
    const data = await pdfParse(buffer, { max: 40 });
    const info = (data as unknown as { info?: { Title?: string } }).info;
    const text = sanitizeText(data.text || '').slice(0, MAX_STORED_CHARS);
    if (text.replace(/\s/g, '').length < 80) throw new Error('No readable text was found in the PDF');
    const title = typeof info?.Title === 'string' && info.Title.trim() ? info.Title.trim().slice(0, 300) : null;
    return { text, title };
  } catch (err) {
    throw new ExternalServiceError(
      `Could not extract text from the PDF (${truncate(errorMessage(err), 120)}).`,
      502,
      'PDF_PARSE_FAILED',
    );
  }
}

/**
 * Reads a webpage or PDF. Uses Firecrawl when configured, and always falls back
 * to a direct fetch with SSRF protection and local HTML/PDF text extraction.
 */
export class ScraperService {
  get firecrawlConfigured(): boolean {
    return Boolean(env.firecrawl.apiKey);
  }

  async scrape(rawUrl: string): Promise<ScrapedPage> {
    const url = await assertSafeUrl(rawUrl);
    if (looksLikePdf(url)) return this.scrapePdf(url.toString());

    const errors: string[] = [];
    if (env.firecrawl.apiKey) {
      try {
        const page = await this.scrapeFirecrawl(url.toString());
        if (page.text.replace(/\s/g, '').length >= 200) return page;
        errors.push('Firecrawl returned too little text');
      } catch (err) {
        errors.push(`Firecrawl: ${truncate(errorMessage(err), 160)}`);
      }
    }

    try {
      return await this.scrapeDirect(url.toString());
    } catch (err) {
      errors.push(errorMessage(err));
      throw new ExternalServiceError(`Could not read the page (${truncate(errors.join('; '), 300)})`, 502, 'SCRAPE_FAILED');
    }
  }

  private async scrapePdf(url: string): Promise<ScrapedPage> {
    const fetched = await safeFetch(url, {
      timeoutMs: 30000,
      maxBytes: 25 * 1024 * 1024,
      headers: { Accept: 'application/pdf,*/*;q=0.8' },
    });
    if (fetched.status >= 400) {
      throw new ExternalServiceError(`The PDF returned HTTP ${fetched.status}.`, 502, 'SCRAPE_HTTP_ERROR');
    }
    if (!isPdfBuffer(fetched.body) && !fetched.contentType.includes('pdf')) {
      throw new ExternalServiceError('The URL did not return a PDF file.', 502, 'SCRAPE_UNSUPPORTED');
    }
    const parsed = await pdfToText(fetched.body);
    return {
      url,
      finalUrl: fetched.finalUrl,
      title: parsed.title,
      description: null,
      publishedAt: null,
      imageUrl: null,
      text: parsed.text,
      isPdf: true,
      provider: 'pdf',
      statusCode: fetched.status,
    };
  }

  private async scrapeFirecrawl(url: string): Promise<ScrapedPage> {
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.firecrawl.apiKey}`,
    };
    const endpoints = [
      { path: '/v1/scrape', body: { url, formats: ['markdown'], onlyMainContent: true, timeout: 30000 } },
      { path: '/v2/scrape', body: { url, formats: ['markdown'], onlyMainContent: true, timeout: 30000 } },
    ];
    let lastError = 'request failed';

    for (const endpoint of endpoints) {
      let res: Response;
      try {
        res = await fetch(`${env.firecrawl.apiUrl}${endpoint.path}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(endpoint.body),
          signal: AbortSignal.timeout(50000),
        });
      } catch (err) {
        lastError = errorMessage(err);
        continue;
      }

      const text = await res.text().catch(() => '');
      if (res.status === 404) {
        lastError = `${endpoint.path} not found`;
        continue;
      }
      if (res.status === 401 || res.status === 403) {
        throw new ExternalServiceError('Firecrawl rejected the API key.', 502, 'FIRECRAWL_AUTH');
      }
      if (!res.ok) {
        let message = `HTTP ${res.status}`;
        try {
          const data = JSON.parse(text) as { error?: string; message?: string };
          message = data.error || data.message || message;
        } catch {
          // keep default
        }
        throw new ExternalServiceError(`Firecrawl error: ${truncate(message, 200)}`, 502, 'FIRECRAWL_ERROR');
      }

      let data: { success?: boolean; error?: string; data?: Record<string, unknown> } & Record<string, unknown>;
      try {
        data = JSON.parse(text);
      } catch {
        throw new ExternalServiceError('Firecrawl returned invalid JSON.', 502, 'FIRECRAWL_ERROR');
      }
      if (data.success === false) {
        throw new ExternalServiceError(
          `Firecrawl could not read the page: ${truncate(String(data.error || 'unknown error'), 200)}`,
          502,
          'FIRECRAWL_ERROR',
        );
      }

      const doc = (data.data ?? data) as Record<string, unknown>;
      const markdown = typeof doc.markdown === 'string' ? doc.markdown : typeof doc.content === 'string' ? doc.content : '';
      const meta = (doc.metadata ?? {}) as Record<string, unknown>;
      const finalUrl = safeUrlString(meta.sourceURL ?? meta.url) ?? url;

      return {
        url,
        finalUrl,
        title: typeof meta.title === 'string' && meta.title.trim() ? meta.title.trim().slice(0, 300) : null,
        description:
          typeof meta.description === 'string' && meta.description.trim() ? meta.description.trim().slice(0, 1000) : null,
        publishedAt: toIsoDateString(meta.publishedTime ?? meta.published_time ?? meta.publishedDate ?? null),
        imageUrl: resolveImageUrl(meta.ogImage ?? meta.og_image ?? meta.image, finalUrl),
        text: sanitizeText(markdown).slice(0, MAX_STORED_CHARS),
        isPdf: false,
        provider: 'firecrawl',
        statusCode: typeof meta.statusCode === 'number' ? meta.statusCode : 200,
      };
    }

    throw new ExternalServiceError(`Firecrawl request failed: ${truncate(lastError, 200)}`, 502, 'FIRECRAWL_ERROR');
  }

  private async scrapeDirect(url: string): Promise<ScrapedPage> {
    const fetched = await safeFetch(url, { timeoutMs: 20000, maxBytes: 8 * 1024 * 1024 });
    if (fetched.status >= 400) {
      throw new ExternalServiceError(`The page returned HTTP ${fetched.status}.`, 502, 'SCRAPE_HTTP_ERROR');
    }

    if (isPdfBuffer(fetched.body) || fetched.contentType.includes('application/pdf')) {
      const parsed = await pdfToText(fetched.body);
      return {
        url,
        finalUrl: fetched.finalUrl,
        title: parsed.title,
        description: null,
        publishedAt: null,
        imageUrl: null,
        text: parsed.text,
        isPdf: true,
        provider: 'pdf',
        statusCode: fetched.status,
      };
    }

    const html = fetched.body.toString('utf8');
    const looksLikeMarkup = /<html|<body|<article|<main|<p[\s>]/i.test(html.slice(0, 4000));
    if (!/html|xml|text\/plain/i.test(fetched.contentType) && !looksLikeMarkup) {
      throw new ExternalServiceError(
        `Unsupported content type: ${fetched.contentType || 'unknown'}.`,
        502,
        'SCRAPE_UNSUPPORTED',
      );
    }

    const title = extractHtmlTitle(html);
    const description = extractMetaContent(html, ['description', 'og:description']);
    const imageUrl = resolveImageUrl(
      extractMetaContent(html, ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']),
      fetched.finalUrl,
    );
    const publishedAt = toIsoDateString(
      extractMetaContent(html, ['article:published_time', 'date', 'datePublished', 'og:updated_time', 'pubdate']),
    );
    const text = sanitizeText(looksLikeMarkup ? htmlToText(html) : html).slice(0, MAX_STORED_CHARS);

    return {
      url,
      finalUrl: fetched.finalUrl,
      title: title ? title.slice(0, 300) : null,
      description: description ? description.slice(0, 1000) : null,
      publishedAt,
      imageUrl,
      text,
      isPdf: false,
      provider: 'direct',
      statusCode: fetched.status,
    };
  }
}
