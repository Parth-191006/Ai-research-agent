import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { recoverInterruptedProjects } from './services/research.service';

async function main(): Promise<void> {
  if (!env.databaseUrl) {
    console.error('DATABASE_URL is not set. Copy .env.example to server/.env and set DATABASE_URL.');
    process.exit(1);
  }

  try {
    await prisma.$connect();
  } catch (err) {
    console.error('Could not connect to PostgreSQL. Check DATABASE_URL and make sure the database is running.');
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  await recoverInterruptedProjects();

  const app = createApp();
  const server = app.listen(env.port, env.host, () => {
    console.log(`[server] Vellum API listening on http://${env.host}:${env.port} (${env.nodeEnv})`);
    if (!env.llm.apiKey) console.warn('[server] LLM_API_KEY is not set. Research runs will fail until it is configured.');
    if (env.search.provider === 'exa' ? !env.search.exaApiKey : !env.search.tavilyApiKey) {
      console.warn(`[server] Search API key is not set. Research runs will fail until it is configured.`);
    }
    if (!env.firecrawl.apiKey) console.warn('[server] FIRECRAWL_API_KEY is not set. The built-in safe fetcher will be used for webpages.');
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[server] ${signal} received, shutting down...`);
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
    // Force exit if connections do not close in time (for example open SSE streams).
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

void main();
