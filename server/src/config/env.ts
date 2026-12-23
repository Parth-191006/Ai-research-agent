import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// Load .env files: repo root, then server/.env, then the current directory.
// Later files override earlier ones so server/.env wins over a root .env.
const serverRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(serverRoot, '..');
const candidates = [
  path.resolve(repoRoot, '.env'),
  path.resolve(serverRoot, '.env'),
  path.resolve(process.cwd(), '.env'),
];
for (const file of candidates) {
  if (fs.existsSync(file)) dotenv.config({ path: file, override: true });
}

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function optionalNum(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function list(value: string | undefined): string[] {
  return (value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = (process.env.JWT_SECRET || '').trim();
const DEV_SECRET = 'dev-only-insecure-secret-change-me';

if (nodeEnv === 'production' && (!jwtSecret || jwtSecret === DEV_SECRET)) {
  throw new Error('JWT_SECRET must be set to a long random value in production.');
}

const searchProvider = (process.env.SEARCH_PROVIDER || 'tavily').trim().toLowerCase() === 'exa' ? 'exa' : 'tavily';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: num(process.env.PORT, 4000),
  host: process.env.HOST || (nodeEnv === 'production' ? '0.0.0.0' : '127.0.0.1'),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: jwtSecret || DEV_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminEmails: list(process.env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
  corsOrigins: list(process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173'),
  llm: {
    apiKey: (process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || '').trim(),
    baseUrl: trimSlash(process.env.LLM_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'),
    model: (process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    temperature: optionalNum(process.env.LLM_TEMPERATURE),
    maxTokens: optionalNum(process.env.LLM_MAX_TOKENS),
    timeoutMs: num(process.env.LLM_TIMEOUT_MS, 120000),
  },
  search: {
    provider: searchProvider as 'tavily' | 'exa',
    tavilyApiKey: (process.env.TAVILY_API_KEY || '').trim(),
    tavilyApiUrl: trimSlash(process.env.TAVILY_API_URL || 'https://api.tavily.com'),
    exaApiKey: (process.env.EXA_API_KEY || '').trim(),
    exaApiUrl: trimSlash(process.env.EXA_API_URL || 'https://api.exa.ai'),
  },
  firecrawl: {
    apiKey: (process.env.FIRECRAWL_API_KEY || '').trim(),
    apiUrl: trimSlash(process.env.FIRECRAWL_API_URL || 'https://api.firecrawl.dev'),
  },
  research: {
    maxConcurrentPerUser: num(process.env.MAX_CONCURRENT_RESEARCH, 2),
    maxLlmCallsOverride: optionalNum(process.env.RESEARCH_MAX_LLM_CALLS),
    storeContentChars: 30000,
    extractChars: 12000,
  },
} as const;
