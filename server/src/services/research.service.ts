import { Prisma, type ResearchProject, type ResearchReport } from '@prisma/client';
import { orchestrator } from '../agents/orchestrator';
import { ACTIVE_STATUSES, isActiveStatus } from '../agents/stages';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { researchBus, type ResearchStats } from '../services/events';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { buildExportMarkdown, exportFileName, type ReferenceEntry } from './report.service';

export type ResearchDepthValue = 'QUICK' | 'STANDARD' | 'DEEP';

export interface CreateResearchInput {
  title?: string;
  question: string;
  description?: string;
  depth?: ResearchDepthValue;
  geographicScope?: string;
  timePeriod?: string;
  sourceTypes?: string[];
  instructions?: string;
}

export interface ListResearchOptions {
  search?: string;
  savedOnly?: boolean;
  limit?: number;
}

// Projects that this server process is running right now.
const activeRuns = new Set<string>();

function deriveTitle(question: string): string {
  const clean = question.replace(/\s+/g, ' ').trim();
  return clean.length <= 90 ? clean : `${clean.slice(0, 87).trimEnd()}…`;
}

export function isResearchRunning(projectId: string): boolean {
  return activeRuns.has(projectId);
}

export function startResearch(projectId: string): void {
  if (activeRuns.has(projectId)) return;
  activeRuns.add(projectId);
  setImmediate(() => {
    orchestrator
      .run(projectId)
      .catch((err) => console.error(`[research] unhandled failure for ${projectId}:`, err))
      .finally(() => activeRuns.delete(projectId));
  });
}

/** Mark jobs left in an active state by a previous server process as failed. */
export async function recoverInterruptedProjects(): Promise<void> {
  const stale = await prisma.researchProject.findMany({
    where: { status: { in: ACTIVE_STATUSES } },
    select: { id: true },
  });
  if (stale.length === 0) return;
  const ids = stale.map((s) => s.id);
  await prisma.researchProject.updateMany({
    where: { id: { in: ids } },
    data: {
      status: 'FAILED',
      error: 'Research was interrupted by a server restart. Start a new research project to try again.',
      completedAt: new Date(),
    },
  });
  await prisma.researchActivity.createMany({
    data: ids.map((projectId) => ({
      projectId,
      type: 'ERROR' as const,
      message: 'Research interrupted: the server restarted before the job finished.',
    })),
  });
  console.log(`[recovery] marked ${ids.length} interrupted research project(s) as failed`);
}

async function markStaleIfNeeded(project: ResearchProject): Promise<ResearchProject> {
  if (!isActiveStatus(project.status) || activeRuns.has(project.id)) return project;
  const message = 'Research was interrupted before it finished. Start a new research project to try again.';
  const updated = await prisma.researchProject.update({
    where: { id: project.id },
    data: { status: 'FAILED', error: message, completedAt: new Date() },
  });
  await prisma.researchActivity
    .create({ data: { projectId: project.id, type: 'ERROR', message: 'Research interrupted: the server stopped before the job finished.' } })
    .catch(() => undefined);
  researchBus.publish(project.id, {
    type: 'done',
    status: 'FAILED',
    error: message,
    stats: await computeStats(project.id),
  });
  return updated;
}

async function getOwnedProject(userId: string, projectId: string): Promise<ResearchProject> {
  const project = await prisma.researchProject.findFirst({ where: { id: projectId, userId } });
  if (!project) throw new NotFoundError('Research project not found.');
  return project;
}

async function computeStats(projectId: string): Promise<ResearchStats> {
  const [sourcesDiscovered, sourcesRead, queriesRun, queriesFailed, findings] = await Promise.all([
    prisma.researchSource.count({ where: { projectId } }),
    prisma.researchSource.count({ where: { projectId, status: 'FETCHED' } }),
    prisma.researchQuery.count({ where: { projectId, status: 'COMPLETED' } }),
    prisma.researchQuery.count({ where: { projectId, status: 'FAILED' } }),
    prisma.researchFinding.count({ where: { projectId } }),
  ]);
  return { sourcesDiscovered, sourcesRead, queriesRun, queriesFailed, findings };
}

function reportReferences(report: ResearchReport): ReferenceEntry[] {
  return Array.isArray(report.references) ? (report.references as unknown as ReferenceEntry[]) : [];
}

function serializeReport(report: ResearchReport) {
  return {
    id: report.id,
    title: report.title,
    contentMarkdown: report.contentMarkdown,
    wordCount: report.wordCount,
    citationCount: report.citationCount,
    references: reportReferences(report),
    analysis: report.analysis ?? null,
    verification: report.verification ?? null,
    model: report.model,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
}

// ── Commands ─────────────────────────────────────────────────────────────────

export async function createResearch(userId: string, input: CreateResearchInput) {
  const running = await prisma.researchProject.count({
    where: { userId, status: { in: ACTIVE_STATUSES } },
  });
  if (running >= env.research.maxConcurrentPerUser) {
    throw new ConflictError(
      `You already have ${running} research project${running === 1 ? '' : 's'} running. Wait for one to finish or delete it before starting another.`,
      'TOO_MANY_ACTIVE',
    );
  }

  const question = input.question.replace(/\s+/g, ' ').trim();
  const customTitle = input.title?.replace(/\s+/g, ' ').trim();

  const project = await prisma.researchProject.create({
    data: {
      userId,
      title: customTitle || deriveTitle(question),
      titleIsCustom: Boolean(customTitle),
      question,
      description: input.description?.trim() || null,
      depth: input.depth ?? 'STANDARD',
      geographicScope: input.geographicScope?.trim() || null,
      timePeriod: input.timePeriod?.trim() || null,
      sourceTypes: (input.sourceTypes ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 12),
      instructions: input.instructions?.trim() || null,
    },
  });

  startResearch(project.id);
  return project;
}

export async function renameProject(userId: string, projectId: string, title: string) {
  const result = await prisma.researchProject.updateMany({
    where: { id: projectId, userId },
    data: { title: title.replace(/\s+/g, ' ').trim().slice(0, 140), titleIsCustom: true },
  });
  if (result.count === 0) throw new NotFoundError('Research project not found.');
  return prisma.researchProject.findUniqueOrThrow({ where: { id: projectId }, select: { id: true, title: true } });
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  const result = await prisma.researchProject.deleteMany({ where: { id: projectId, userId } });
  if (result.count === 0) throw new NotFoundError('Research project not found.');
  activeRuns.delete(projectId);
}

export async function setSaved(userId: string, projectId: string, saved: boolean): Promise<{ isSaved: boolean }> {
  const project = await prisma.researchProject.findFirst({
    where: { id: projectId, userId },
    select: { id: true, report: { select: { id: true } } },
  });
  if (!project) throw new NotFoundError('Research project not found.');
  if (!project.report) throw new ConflictError('This research project has no report yet.', 'NO_REPORT');

  if (saved) {
    await prisma.savedReport.upsert({
      where: { userId_reportId: { userId, reportId: project.report.id } },
      create: { userId, reportId: project.report.id },
      update: {},
    });
  } else {
    await prisma.savedReport.deleteMany({ where: { userId, reportId: project.report.id } });
  }
  return { isSaved: saved };
}

// ── Queries ──────────────────────────────────────────────────────────────────

export async function listProjects(userId: string, opts: ListResearchOptions = {}) {
  const where: Prisma.ResearchProjectWhereInput = { userId };
  if (opts.search) {
    where.OR = [
      { title: { contains: opts.search, mode: 'insensitive' } },
      { question: { contains: opts.search, mode: 'insensitive' } },
    ];
  }
  if (opts.savedOnly) {
    where.report = { is: { savedBy: { some: { userId } } } };
  }

  const rows = await prisma.researchProject.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    take: Math.min(Math.max(opts.limit ?? 50, 1), 100),
    include: {
      report: {
        select: { id: true, title: true, wordCount: true, citationCount: true, savedBy: { where: { userId }, select: { id: true } } },
      },
      _count: { select: { sources: true, findings: true, queries: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    question: row.question,
    depth: row.depth,
    status: row.status,
    stage: row.stage,
    stageIndex: row.stageIndex,
    stageTotal: row.stageTotal,
    error: row.error,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    completedAt: row.completedAt,
    counts: { sources: row._count.sources, findings: row._count.findings, queries: row._count.queries },
    report: row.report ? { id: row.report.id, title: row.report.title, wordCount: row.report.wordCount, citationCount: row.report.citationCount } : null,
    isSaved: Boolean(row.report && row.report.savedBy.length > 0),
  }));
}

export async function getOverview(userId: string) {
  const [total, running, completed, failed, sources, findings, saved, tokenAgg] = await Promise.all([
    prisma.researchProject.count({ where: { userId } }),
    prisma.researchProject.count({ where: { userId, status: { in: ACTIVE_STATUSES } } }),
    prisma.researchProject.count({ where: { userId, status: 'COMPLETED' } }),
    prisma.researchProject.count({ where: { userId, status: 'FAILED' } }),
    prisma.researchSource.count({ where: { project: { userId } } }),
    prisma.researchFinding.count({ where: { project: { userId } } }),
    prisma.savedReport.count({ where: { userId } }),
    prisma.researchProject.aggregate({ where: { userId }, _sum: { tokensUsed: true } }),
  ]);
  return { total, running, completed, failed, sources, findings, saved, tokensUsed: tokenAgg._sum.tokensUsed ?? 0 };
}

export async function getProjectDetail(userId: string, projectId: string) {
  const owned = await getOwnedProject(userId, projectId);
  const project = await markStaleIfNeeded(owned);

  const [plan, queries, sources, findings, report, activities] = await Promise.all([
    prisma.researchPlan.findUnique({ where: { projectId } }),
    prisma.researchQuery.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' }, take: 200 }),
    prisma.researchSource.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        url: true,
        title: true,
        domain: true,
        description: true,
        publishedAt: true,
        provider: true,
        relevanceScore: true,
        query: true,
        round: true,
        status: true,
        isPdf: true,
        contentChars: true,
        error: true,
        fetchedAt: true,
        createdAt: true,
        _count: { select: { findings: true } },
      },
    }),
    prisma.researchFinding.findMany({
      where: { projectId },
      orderBy: [{ importance: 'desc' }, { createdAt: 'asc' }],
      include: { source: { select: { id: true, title: true, url: true, domain: true } } },
    }),
    prisma.researchReport.findUnique({ where: { projectId } }),
    prisma.researchActivity.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' }, take: 500 }),
  ]);

  const isSaved = report
    ? Boolean(await prisma.savedReport.findUnique({ where: { userId_reportId: { userId, reportId: report.id } }, select: { id: true } }))
    : false;

  const stats = await computeStats(projectId);

  return {
    project: {
      id: project.id,
      title: project.title,
      titleIsCustom: project.titleIsCustom,
      question: project.question,
      description: project.description,
      depth: project.depth,
      geographicScope: project.geographicScope,
      timePeriod: project.timePeriod,
      sourceTypes: project.sourceTypes,
      instructions: project.instructions,
      status: project.status,
      stage: project.stage,
      stageIndex: project.stageIndex,
      stageTotal: project.stageTotal,
      error: project.error,
      llmCalls: project.llmCalls,
      tokensUsed: project.tokensUsed,
      startedAt: project.startedAt,
      completedAt: project.completedAt,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    },
    plan: plan
      ? {
          objectives: plan.objectives,
          subtopics: plan.subtopics,
          researchQuestions: plan.researchQuestions,
          searchQueries: plan.searchQueries,
          expectedInformation: plan.expectedInformation,
          priorities: plan.priorities,
          createdAt: plan.createdAt,
        }
      : null,
    queries,
    sources: sources.map((s) => ({ ...s, findingsCount: s._count.findings, _count: undefined })),
    findings,
    report: report ? serializeReport(report) : null,
    activities,
    stats,
    isSaved,
    isLive: activeRuns.has(projectId),
  };
}

export async function getStreamSnapshot(userId: string, projectId: string) {
  const owned = await getOwnedProject(userId, projectId);
  const project = await markStaleIfNeeded(owned);
  const stats = await computeStats(projectId);
  return {
    status: project.status as string,
    stage: project.stage,
    stageIndex: project.stageIndex,
    stageTotal: project.stageTotal,
    error: project.error,
    stats,
  };
}

export async function getStatus(userId: string, projectId: string) {
  const snapshot = await getStreamSnapshot(userId, projectId);
  const project = await prisma.researchProject.findUniqueOrThrow({
    where: { id: projectId },
    select: { id: true, completedAt: true, updatedAt: true, title: true },
  });
  return { id: project.id, ...snapshot, completedAt: project.completedAt, updatedAt: project.updatedAt };
}

export async function getActivityLog(userId: string, projectId: string) {
  const owned = await getOwnedProject(userId, projectId);
  await markStaleIfNeeded(owned);
  const [activities, stats] = await Promise.all([
    prisma.researchActivity.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' }, take: 500 }),
    computeStats(projectId),
  ]);
  return { activities, stats };
}

export async function getReportBundle(userId: string, projectId: string) {
  const owned = await getOwnedProject(userId, projectId);
  const project = await markStaleIfNeeded(owned);
  const report = await prisma.researchReport.findUnique({ where: { projectId } });

  if (!report) {
    if (isActiveStatus(project.status)) {
      throw new ConflictError('The report is not ready yet. Research is still running.', 'REPORT_NOT_READY');
    }
    throw new NotFoundError(
      project.status === 'FAILED' ? 'This research project failed before a report was written.' : 'This research project has no report.',
    );
  }

  const refs = reportReferences(report);
  const sourceIds = Array.from(new Set(refs.map((r) => r.sourceId)));
  const imageSources = await prisma.researchSource.findMany({
    where: { projectId, id: { in: sourceIds } },
    select: { id: true, imageUrl: true },
  });
  const imageBySource = new Map(imageSources.map((s) => [s.id, s.imageUrl]));
  const sourceFindings = await prisma.researchFinding.findMany({
    where: { projectId, sourceId: { in: sourceIds } },
    orderBy: { importance: 'desc' },
    select: { sourceId: true, claim: true, verificationStatus: true },
  });
  const claimsBySource = new Map<string, { claim: string; status: string }[]>();
  for (const f of sourceFindings) {
    if (!f.sourceId) continue;
    const list = claimsBySource.get(f.sourceId) ?? [];
    if (list.length < 4) list.push({ claim: f.claim, status: f.verificationStatus });
    claimsBySource.set(f.sourceId, list);
  }

  const isSaved = Boolean(
    await prisma.savedReport.findUnique({ where: { userId_reportId: { userId, reportId: report.id } }, select: { id: true } }),
  );

  return {
    report: {
      ...serializeReport(report),
      references: refs.map((r) => ({
        ...r,
        imageUrl: r.imageUrl ?? imageBySource.get(r.sourceId) ?? null,
        claims: claimsBySource.get(r.sourceId) ?? [],
      })),
    },
    project: {
      id: project.id,
      title: project.title,
      question: project.question,
      description: project.description,
      depth: project.depth,
      geographicScope: project.geographicScope,
      timePeriod: project.timePeriod,
      status: project.status,
      createdAt: project.createdAt,
      completedAt: project.completedAt,
    },
    isSaved,
  };
}

export async function exportResearch(userId: string, projectId: string, format: string) {
  const bundle = await getReportBundle(userId, projectId);

  if (format === 'markdown' || format === 'md') {
    const content = buildExportMarkdown(
      {
        title: bundle.project.title,
        question: bundle.project.question,
        depth: bundle.project.depth,
        geographicScope: bundle.project.geographicScope,
        timePeriod: bundle.project.timePeriod,
        createdAt: bundle.project.createdAt,
        completedAt: bundle.project.completedAt,
      },
      {
        contentMarkdown: bundle.report.contentMarkdown,
        wordCount: bundle.report.wordCount,
        citationCount: bundle.report.citationCount,
        model: bundle.report.model,
      },
    );
    return { filename: exportFileName(bundle.project.title, 'md'), contentType: 'text/markdown; charset=utf-8', content };
  }

  if (format === 'json') {
    return {
      filename: exportFileName(bundle.project.title, 'json'),
      contentType: 'application/json; charset=utf-8',
      content: JSON.stringify({ project: bundle.project, report: bundle.report }, null, 2),
    };
  }

  throw new BadRequestError('Unsupported export format. Use "markdown" or "json". For PDF, use the print dialog in the report viewer.');
}

export async function getAdminOverview() {
  const [users, projects, running, completed, failed, tokens, recent] = await Promise.all([
    prisma.user.count(),
    prisma.researchProject.count(),
    prisma.researchProject.count({ where: { status: { in: ACTIVE_STATUSES } } }),
    prisma.researchProject.count({ where: { status: 'COMPLETED' } }),
    prisma.researchProject.count({ where: { status: 'FAILED' } }),
    prisma.researchProject.aggregate({ _sum: { tokensUsed: true, llmCalls: true } }),
    prisma.researchProject.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, title: true, status: true, depth: true, createdAt: true, user: { select: { email: true } } },
    }),
  ]);
  return {
    users,
    projects,
    running,
    completed,
    failed,
    tokensUsed: tokens._sum.tokensUsed ?? 0,
    llmCalls: tokens._sum.llmCalls ?? 0,
    recent,
  };
}
