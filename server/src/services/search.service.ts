import { env } from '../config/env';
import { AppError, ConfigurationError, ExternalServiceError, errorMessage } from '../utils/errors';
import { sleep } from '../utils/async';
import { truncate } from '../utils/text';

export interface SearchResult {
  title: string;
  url: string;
  description: string;
  publishedAt: string | null;
  score: number | null;
  provider: string;
}

export interface SearchOptions {
  maxResults?: number;
}

function toScore(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value > 1e12 ? value : value * 1000);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 40);
  return null;
}

/** Web search through Tavily (default) or Exa. Returns normalized results. */
export class SearchService {
  get providerName(): 'tavily' | 'exa' {
    return env.search.provider;
  }

  get isConfigured(): boolean {
    return this.providerName === 'exa' ? Boolean(env.search.exaApiKey) : Boolean(env.search.tavilyApiKey);
  }

  get missingKeyName(): string {
    return this.providerName === 'exa' ? 'EXA_API_KEY' : 'TAVILY_API_KEY';
  }

  assertConfigured(): void {
    if (!this.isConfigured) {
      throw new ConfigurationError(
        `Web search is not configured. Set ${this.missingKeyName} on the server (SEARCH_PROVIDER=${this.providerName}).`,
      );
    }
  }

  async search(query: string, opts: SearchOptions = {}): Promise<SearchResult[]> {
    this.assertConfigured();
    const maxResults = Math.min(Math.max(Math.round(opts.maxResults ?? 5), 1), 10);
    const cleanQuery = query.trim().slice(0, 400);
    if (!cleanQuery) return [];
    const results = this.providerName === 'exa' ? await this.searchExa(cleanQuery, maxResults) : await this.searchTavily(cleanQuery, maxResults);
    return this.normalize(results, maxResults);
  }

  private normalize(raw: unknown[], limit: number): SearchResult[] {
    const out: SearchResult[] = [];
    const seen = new Set<string>();
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const row = item as Record<string, unknown>;
      const url = typeof row.url === 'string' ? row.url.trim() : '';
      if (!url) continue;
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        continue;
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      const key = parsed.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      const title = (typeof row.title === 'string' && row.title.trim()) || parsed.hostname;
      out.push({
        title: truncate(title.replace(/\s+/g, ' '), 300),
        url: key,
        description: truncate(String(row.description ?? row.content ?? row.text ?? '').replace(/\s+/g, ' '), 1500),
        publishedAt: toDate(row.publishedAt ?? row.published_date ?? row.publishedDate),
        score: toScore(row.score),
        provider: this.providerName,
      });
      if (out.length >= limit) break;
    }
    return out;
  }

  private async searchTavily(query: string, maxResults: number): Promise<unknown[]> {
    const data = await this.postJson(
      `${env.search.tavilyApiUrl}/search`,
      {
        api_key: env.search.tavilyApiKey,
        query,
        max_results: maxResults,
        search_depth: 'basic',
        include_answer: false,
        include_raw_content: false,
      },
      { Authorization: `Bearer ${env.search.tavilyApiKey}` },
    );
    const rows = Array.isArray(data?.results) ? data.results : [];
    return rows.map((r: Record<string, unknown>) => ({
      title: r.title,
      url: r.url,
      description: r.content ?? r.snippet,
      publishedAt: r.published_date ?? r.publishedDate,
      score: r.score,
    }));
  }

  private async searchExa(query: string, maxResults: number): Promise<unknown[]> {
    const data = await this.postJson(
      `${env.search.exaApiUrl}/search`,
      {
        query,
        numResults: maxResults,
        type: 'auto',
        contents: { text: { maxCharacters: 900 } },
      },
      { 'x-api-key': env.search.exaApiKey },
    );
    const rows = Array.isArray(data?.results) ? data.results : [];
    return rows.map((r: Record<string, unknown>) => ({
      title: r.title,
      url: r.url,
      description: r.text ?? r.summary ?? r.highlights,
      publishedAt: r.publishedDate,
      score: r.score,
    }));
  }

  private async postJson(url: string, body: unknown, headers: Record<string, string>): Promise<Record<string, unknown>> {
    let lastNetworkError = '';
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(25000),
        });
      } catch (err) {
        lastNetworkError = errorMessage(err);
        if (attempt < maxAttempts) {
          await sleep(600 * attempt);
          continue;
        }
        break;
      }

      const text = await res.text().catch(() => '');
      if (res.ok) {
        try {
          return JSON.parse(text) as Record<string, unknown>;
        } catch {
          throw new ExternalServiceError('The search provider returned invalid JSON.', 502, 'SEARCH_BAD_RESPONSE');
        }
      }

      if (res.status === 401 || res.status === 403) {
        throw new ConfigurationError('The search provider rejected the API key. Check the search API key on the server.');
      }
      if ([408, 409, 429, 500, 502, 503, 504].includes(res.status) && attempt < maxAttempts) {
        await sleep(600 * attempt * attempt);
        continue;
      }

      let message = `HTTP ${res.status}`;
      try {
        const data = JSON.parse(text) as Record<string, unknown> & { detail?: unknown };
        const detail = data.detail;
        if (typeof detail === 'string') message = detail;
        else if (detail && typeof detail === 'object') {
          const nested = detail as { error?: string };
          if (nested.error) message = nested.error;
        } else if (typeof data.error === 'string') message = data.error;
        else if (typeof data.message === 'string') message = data.message;
      } catch {
        // keep default
      }
      throw new ExternalServiceError(`Search provider error: ${truncate(message, 200)}`, 502, 'SEARCH_ERROR');
    }

    throw new ExternalServiceError(`Could not reach the search provider: ${lastNetworkError || 'network error'}`, 502, 'SEARCH_UNREACHABLE');
  }
}

export { AppError };
