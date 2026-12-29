import { Prisma, type ActivityType, type ResearchProject, type ResearchSource } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError, BudgetExceededError, ConfigurationError, errorMessage, isUniqueViolation } from '../utils/errors';
import { mapWithConcurrency } from '../utils/async';
import { canonicalizeUrl, hostOf, isHttpUrl, normalizeQuery, sanitizeText, truncate } from '../utils/text';
import { addUsage, emptyUsage, LLMService, type LLMUsage } from '../services/llm.service';
import { SearchService, type SearchResult } from '../services/search.service';
import { ScraperService } from '../services/scraper.service';
import { researchBus, type ResearchStats } from '../services/events';
import { finalizeReport, type RegistryEntry } from '../services/report.service';
import { STAGES, STAGE_TOTAL } from './stages';
import { createResearchPlan, type ResearchDepthValue } from './planner';
import { extractFindings } from './extractor';
import { verifyClaims, type VerificationFindingInput } from './verifier';
import { findResearchGaps } from './gapHunter';
import { analyseResearch, type AnalystFinding } from './analyst';
import { addCitationsToReport, writeResearchReport, type WriterFinding, type WriterInput, type WriterSource } from './reportWriter';
import {
  emptyAnalysis,
  emptyVerification,
  type AnalysisOutput,
  type PlanOutput,
  type VerificationOutput,
} from './schemas';

type FindingWithSource = Prisma.ResearchFindingGetPayload<{
  include: { source: { select: { id: true; title: true; domain: true; url: true } } };
}>;

export interface DepthLimits {
  initialQueries: number;
  maxSourcesRead: number;
  verificationQueries: number;
  followupQueries: number;
  followupRounds: number;
  gapProbes: number;
  maxLlmCalls: number;
  reportWords: [number, number];
  resultsPerQuery: number;
}

/** Hard limits per depth. They bound API cost and prevent endless loops. */
const DEPTH_LIMITS: Record<ResearchDepthValue, DepthLimits> = {
  QUICK: {
    initialQueries: 4,
    maxSourcesRead: 6,
    verificationQueries: 1,
    followupQueries: 0,
    followupRounds: 0,
    gapProbes: 0,
    maxLlmCalls: 12,
    reportWords: [700, 1100],
    resultsPerQuery: 4,
  },
  STANDARD: {
    initialQueries: 6,
    maxSourcesRead: 12,
    verificationQueries: 3,
    followupQueries: 3,
    followupRounds: 1,
    gapProbes: 2,
    maxLlmCalls: 28,
    reportWords: [1500, 2500],
    resultsPerQuery: 5,
  },
  DEEP: {
    initialQueries: 9,
    maxSourcesRead: 20,
    verificationQueries: 5,
    followupQueries: 6,
    followupRounds: 2,
    gapProbes: 3,
    maxLlmCalls: 60,
    reportWords: [2500, 4000],
    resultsPerQuery: 6,
  },
};

export function getDepthLimits(depth: ResearchDepthValue): DepthLimits {
  const base = DEPTH_LIMITS[depth] ?? DEPTH_LIMITS.STANDARD;
  return { ...base, maxLlmCalls: env.research.maxLlmCallsOverride ?? base.maxLlmCalls };
}

interface QueryInput {
  query: string;
  purpose?: string;
  priority?: number;
}

interface RunContext {
  project: ResearchProject;
  depth: ResearchDepthValue;
  limits: DepthLimits;
  llmCalls: number;
  usage: LLMUsage;
  stats: ResearchStats;
  readAttempts: number;
  currentStage: number;
  plan: PlanOutput | null;
  lastVerification: VerificationOutput | null;
  verificationPasses: number;
  verifiedFindingCount: number;
  knownUrls: Set<string>;
}

function pickVerificationQueries(verification: VerificationOutput, max: number, known: Set<string>): string[] {
  if (max <= 0) return [];
  const order: Record<string, number> = {
    UNSUPPORTED: 0,
    CONFLICTING: 1,
    OUTDATED: 2,
    SINGLE_SOURCE: 3,
    POTENTIALLY_BIASED: 4,
    SUPPORTED: 9,
  };
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (raw: string): void => {
    const q = raw.replace(/\s+/g, ' ').trim().slice(0, 240);
    const key = normalizeQuery(q);
    if (q.length < 4 || !key || seen.has(key) || known.has(key) || out.length >= max) return;
    seen.add(key);
    out.push(q);
  };
  const ordered = [...verification.assessments].sort((a, b) => (order[a.status] ?? 5) - (order[b.status] ?? 5));
  for (const assessment of ordered) {
    if (assessment.status === 'SUPPORTED') continue;
    for (const q of assessment.verificationQueries) add(q);
  }
  for (const gap of verification.gaps) {
    for (const q of gap.followupQueries) add(q);
  }
  return out;
}

function jsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

/**
 * Runs the multi-stage research workflow for one project and streams every real
 * event to subscribed clients. One orchestrator instance is shared by the API.
 */
export class ResearchOrchestrator {
  private readonly llm = new LLMService();
  private readonly search = new SearchService();
  private readonly scraper = new ScraperService();

  // ── Event helpers ──────────────────────────────────────────────────────────

  private statsSnapshot(ctx: RunContext): ResearchStats {
    return { ...ctx.stats };
  }

  private trackUsage(ctx: RunContext, usage: LLMUsage | undefined, calls = 1): void {
    addUsage(ctx.usage, usage);
    ctx.llmCalls += calls;
  }

  private canSpend(ctx: RunContext, calls = 1): boolean {
    return ctx.llmCalls + calls <= ctx.limits.maxLlmCalls;
  }

  private async emitActivity(
    ctx: RunContext,
    input: { type: ActivityType; message: string; data?: unknown; stage?: string | null; stageIndex?: number | null },
  ): Promise<void> {
    try {
      const stageDef = STAGES[ctx.currentStage - 1];
      const row = await prisma.researchActivity.create({
        data: {
          projectId: ctx.project.id,
          type: input.type,
          stage: input.stage ?? stageDef?.key ?? null,
          stageIndex: input.stageIndex ?? (ctx.currentStage || null),
          message: truncate(input.message, 2000),
          ...(input.data !== undefined ? { data: jsonValue(input.data) } : {}),
        },
      });
      researchBus.publish(ctx.project.id, {
        type: 'activity',
        activity: {
          id: row.id,
          projectId: row.projectId,
          type: row.type,
          stage: row.stage,
          stageIndex: row.stageIndex,
          message: row.message,
          data: row.data ?? null,
          createdAt: row.createdAt.toISOString(),
        },
        stats: this.statsSnapshot(ctx),
      });
    } catch (err) {
      console.error('[research] failed to save activity:', err);
    }
  }

  private publishStatus(ctx: RunContext, status: string, error: string | null = null): void {
    researchBus.publish(ctx.project.id, {
      type: 'status',
      status,
      stage: ctx.project.stage ?? null,
      stageIndex: ctx.currentStage,
      stageTotal: STAGE_TOTAL,
      error,
      stats: this.statsSnapshot(ctx),
    });
  }

  private async enterStage(ctx: RunContext, index: number, message?: string): Promise<void> {
    const stage = STAGES[index - 1];
    if (!stage) return;
    ctx.currentStage = index;
    const updated = await prisma.researchProject.update({
      where: { id: ctx.project.id },
      data: {
        status: stage.status,
        stage: stage.key,
        stageIndex: index,
        ...(ctx.project.startedAt ? {} : { startedAt: new Date() }),
      },
    });
    ctx.project.status = updated.status;
    ctx.project.stage = updated.stage;
    ctx.project.stageIndex = updated.stageIndex;
    ctx.project.startedAt = updated.startedAt;
    this.publishStatus(ctx, stage.status);
    await this.emitActivity(ctx, {
      type: 'STAGE',
      message: message ?? stage.label,
      stage: stage.key,
      stageIndex: index,
      data: { stageIndex: index, stageKey: stage.key, label: stage.label, description: stage.description },
    });
  }

  // ── Main workflow ──────────────────────────────────────────────────────────

  async run(projectId: string): Promise<void> {
    const project = await prisma.researchProject.findUnique({ where: { id: projectId } });
    if (!project || project.status === 'COMPLETED') return;

    const ctx = await this.createContext(project);

    try {
      // Fail fast with a clear message when paid integrations are not configured.
      this.llm.assertConfigured();
      this.search.assertConfigured();
      await this.emitActivity(ctx, {
        type: 'INFO',
        message: `Research started (${project.depth.toLowerCase()} depth) with ${this.llm.model}`,
        data: { depth: project.depth, model: this.llm.model, searchProvider: this.search.providerName },
      });

      // ── STAGE 1-3: understand, plan, generate queries ─────────────────────
      await this.enterStage(ctx, 1, 'Analysing the research question');
      await this.enterStage(ctx, 2, 'Creating research plan');
      const planResult = await createResearchPlan(this.llm, {
        question: project.question,
        description: project.description,
        depth: project.depth,
        geographicScope: project.geographicScope,
        timePeriod: project.timePeriod,
        sourceTypes: project.sourceTypes,
        instructions: project.instructions,
        maxQueries: ctx.limits.initialQueries,
      });
      this.trackUsage(ctx, planResult.usage);
      const plan = planResult.plan;
      ctx.plan = plan;

      await prisma.researchPlan.upsert({
        where: { projectId },
        create: {
          projectId,
          objectives: plan.objectives,
          subtopics: jsonValue(plan.subtopics),
          researchQuestions: plan.researchQuestions,
          searchQueries: jsonValue(plan.searchQueries),
          expectedInformation: plan.expectedInformation,
          priorities: plan.priorities,
        },
        update: {
          objectives: plan.objectives,
          subtopics: jsonValue(plan.subtopics),
          researchQuestions: plan.researchQuestions,
          searchQueries: jsonValue(plan.searchQueries),
          expectedInformation: plan.expectedInformation,
          priorities: plan.priorities,
        },
      });

      if (!project.titleIsCustom && plan.title) {
        await prisma.researchProject.update({ where: { id: projectId }, data: { title: plan.title } });
        ctx.project.title = plan.title;
      }

      await this.emitActivity(ctx, {
        type: 'PLAN',
        message: `Plan ready: ${plan.objectives.length} objectives, ${plan.subtopics.length} subtopics, ${plan.researchQuestions.length} research questions`,
        data: {
          title: ctx.project.title,
          objectives: plan.objectives,
          subtopics: plan.subtopics.map((s) => ({ title: s.title, description: s.description })),
          researchQuestions: plan.researchQuestions,
        },
      });

      await this.enterStage(ctx, 3, `Generating ${plan.searchQueries.length} search queries`);
      await this.emitActivity(ctx, {
        type: 'PLAN',
        message: `Queries: ${plan.searchQueries
          .slice(0, 6)
          .map((q) => `"${q.query}"`)
          .join(', ')}${plan.searchQueries.length > 6 ? ', …' : ''}`,
        data: { queries: plan.searchQueries },
      });

      // ── STAGE 4: web search ────────────────────────────────────────────────
      await this.enterStage(ctx, 4, 'Searching the web');
      const initialQueries: QueryInput[] = plan.searchQueries
        .slice()
        .sort((a, b) => a.priority - b.priority)
        .map((q) => ({ query: q.query, purpose: q.purpose, priority: q.priority }));
      let discovered = await this.runQueries(ctx, initialQueries, { round: 0, origin: 'plan' });
      if (discovered.length === 0) {
        discovered = await this.runQueries(
          ctx,
          [{ query: truncate(project.question, 180), purpose: 'Fallback: search the original question', priority: 1 }],
          { round: 0, origin: 'plan' },
        );
      }
      if (discovered.length === 0) {
        const failed = await prisma.researchQuery.count({ where: { projectId, status: 'FAILED' } });
        throw new AppError(
          failed > 0
            ? 'Every search failed. Check the search provider configuration and try again.'
            : 'The web search returned no results for this topic. Try a broader or reworded question.',
          502,
          'NO_SEARCH_RESULTS',
        );
      }

      // ── STAGE 5: read sources ──────────────────────────────────────────────
      await this.enterStage(ctx, 5, 'Reading webpages');
      const initialReadCap = Math.max(3, Math.floor(ctx.limits.maxSourcesRead * 0.65));
      const picks = await this.pickSourcesToRead(ctx, initialReadCap);
      let read = await this.readSources(ctx, picks);
      // If every pick failed (blocked, dead link, too little text), try more of the discovered sources.
      // Failed reads do not use up the readable-source budget, so allow extra attempts while nothing has been read yet.
      const readAttemptCap = ctx.limits.maxSourcesRead * 2;
      while (read.length === 0 && ctx.readAttempts < readAttemptCap) {
        const more = await this.pickSourcesToRead(ctx, Math.min(3, readAttemptCap - ctx.readAttempts));
        if (more.length === 0) break;
        read = await this.readSources(ctx, more);
      }
      if (read.length === 0) {
        throw new AppError(
          'None of the discovered sources could be read. Check the scraping configuration or try again.',
          502,
          'NO_SOURCES_READ',
        );
      }

      // ── STAGE 6: extract findings ──────────────────────────────────────────
      await this.enterStage(ctx, 6, 'Extracting information');
      await this.extractFromSources(ctx, read);
      ctx.stats.findings = await prisma.researchFinding.count({ where: { projectId } });
      if (ctx.stats.findings === 0) {
        throw new AppError(
          'No relevant findings could be extracted from the sources. Try a broader question or a different depth.',
          502,
          'NO_FINDINGS',
        );
      }
      await this.emitActivity(ctx, {
        type: 'EXTRACT',
        message: `Extraction complete: ${ctx.stats.findings} findings from ${ctx.stats.sourcesRead} sources`,
        data: { findings: ctx.stats.findings, sourcesRead: ctx.stats.sourcesRead },
      });

      // ── STAGE 7: verify claims ─────────────────────────────────────────────
      await this.enterStage(ctx, 7, 'Verifying claims against independent sources');
      let verification = await this.runVerification(ctx, 1);
      const knownQueries = await this.knownQuerySet(ctx);

      // ── STAGE 8: verification research ─────────────────────────────────────
      const verificationQueries = pickVerificationQueries(verification, ctx.limits.verificationQueries, knownQueries);
      const readBudgetLeft = ctx.limits.maxSourcesRead - ctx.readAttempts;
      if (verificationQueries.length > 0 && readBudgetLeft > 0 && this.canSpend(ctx, 3)) {
        await this.enterStage(
          ctx,
          8,
          `Running ${verificationQueries.length} verification search${verificationQueries.length === 1 ? '' : 'es'}`,
        );
        const added = await this.researchMore(ctx, verificationQueries.map((q) => ({ query: q })), {
          round: 1,
          origin: 'verification',
          maxRead: Math.min(4, readBudgetLeft),
          minRound: 1,
        });
        if (added.findings > 0 && this.canSpend(ctx, 1)) {
          await this.emitActivity(ctx, {
            type: 'VERIFY',
            message: 'Re-assessing claims with the new evidence',
            data: { stageIndex: 8 },
          });
          verification = await this.runVerification(ctx, 2);
        }
      } else if (verificationQueries.length === 0) {
        await this.emitActivity(ctx, { type: 'INFO', message: 'No additional verification searches were needed.' });
      } else {
        await this.emitActivity(ctx, {
          type: 'INFO',
          message: 'Additional verification research was skipped because the source or AI budget was reached.',
        });
      }

      // ── STAGE 9: research gaps and follow-up research ──────────────────────
      if (ctx.limits.followupRounds > 0) {
        await this.enterStage(ctx, 9, 'Identifying research gaps');
        let followupUsed = 0;
        let round = 2;
        for (let r = 0; r < ctx.limits.followupRounds; r++) {
          const remainingQueries = ctx.limits.followupQueries - followupUsed;
          const budgetLeft = ctx.limits.maxSourcesRead - ctx.readAttempts;
          if (remainingQueries <= 0 || budgetLeft <= 0 || !this.canSpend(ctx, 2)) break;

          const findingsNow = await this.fetchFindings(ctx, projectId);
          const asked = await this.knownQuerySet(ctx);
          const gapResult = await findResearchGaps(
            this.llm,
            {
              question: project.question,
              objectives: plan.objectives,
              researchQuestions: plan.researchQuestions,
              findings: findingsNow.map((f) => ({
                claim: f.claim,
                detail: f.detail ?? '',
                importance: f.importance,
                status: f.verificationStatus,
              })),
              gaps: verification.gaps.map((g) => g.gap),
              conflicts: verification.conflicts.map((c) => c.description),
              alreadyAsked: [...asked],
              maxQueries: remainingQueries,
              maxProbes: ctx.limits.gapProbes,
            },
            { probe: (query) => this.runGapProbe(ctx, query, round) },
          );
          this.trackUsage(ctx, gapResult.usage);

          const freshQueries = gapResult.plan.queries
            .map((q) => ({
              query: q.query.replace(/\s+/g, ' ').trim().slice(0, 280),
              purpose: (q.purpose || 'Follow-up research on a gap').slice(0, 300),
              priority: Math.min(5, Math.max(1, Math.round(q.priority || 3))),
            }))
            .filter((q) => q.query.length >= 4)
            .filter((q, i, arr) => arr.findIndex((x) => normalizeQuery(x.query) === normalizeQuery(q.query)) === i)
            .filter((q) => !asked.has(normalizeQuery(q.query)))
            .slice(0, remainingQueries);

          await this.emitActivity(ctx, {
            type: 'GAP',
            message:
              gapResult.plan.gaps.length > 0
                ? `Found ${gapResult.plan.gaps.length} remaining gap${gapResult.plan.gaps.length === 1 ? '' : 's'}${
                    freshQueries.length
                      ? ` — running ${freshQueries.length} follow-up search${freshQueries.length === 1 ? '' : 'es'}`
                      : ''
                  }`
                : 'No important research gaps remain',
            data: {
              gaps: gapResult.plan.gaps.slice(0, 6).map((g) => ({ gap: g.gap, whyItMatters: g.whyItMatters })),
              queries: freshQueries.map((q) => q.query),
              method: gapResult.method,
              round,
            },
          });

          if (freshQueries.length === 0) break;
          followupUsed += freshQueries.length;

          const added = await this.researchMore(ctx, freshQueries, {
            round,
            origin: 'followup',
            maxRead: Math.min(budgetLeft, ctx.limits.maxSourcesRead - ctx.readAttempts),
            minRound: round,
          });
          round += 1;
          if (added.findings === 0) break;
        }
      } else {
        await this.emitActivity(ctx, {
          type: 'INFO',
          message: 'Quick depth: no separate gap round. Gaps found by the verifier are listed in Research Limitations.',
        });
      }

      // ── STAGE 10: analysis (and verification of follow-up findings) ────────
      await this.enterStage(ctx, 10, 'Analysing findings');
      const findingsAfterFollowup = await prisma.researchFinding.count({ where: { projectId } });
      if (findingsAfterFollowup > ctx.verifiedFindingCount && this.canSpend(ctx, 2)) {
        verification = await this.runVerification(ctx, ctx.verificationPasses + 1);
      }

      const orderedFindings = await this.fetchFindings(ctx, projectId);
      // Keep numbering stable between the analyst and the writer: f1..fN.
      const refOfFinding = new Map(orderedFindings.map((f, i) => [f.id, i + 1]));
      const registry = await this.buildRegistry(ctx);
      const sourceNumberOf = new Map(registry.map((entry, i) => [entry.sourceId, i + 1]));

      const analystFindings: AnalystFinding[] = orderedFindings.map((f, i) => ({
        ref: i + 1,
        sourceRef: f.sourceId ? sourceNumberOf.get(f.sourceId) ?? null : null,
        claim: f.claim,
        detail: f.detail ?? '',
        category: f.category,
        importance: f.importance,
        verified: f.verificationStatus,
        note: f.verificationNote ?? '',
      }));

      let analysis: AnalysisOutput = emptyAnalysis();
      try {
        if (!this.canSpend(ctx, 1)) throw new BudgetExceededError();
        const analysisResult = await analyseResearch(this.llm, {
          question: project.question,
          objectives: plan.objectives,
          researchQuestions: plan.researchQuestions,
          findings: analystFindings,
          verification,
        });
        this.trackUsage(ctx, analysisResult.usage);
        analysis = analysisResult.analysis;
        await this.emitActivity(ctx, {
          type: 'ANALYSIS',
          message: `Analysis complete: ${analysis.patterns.length} patterns, ${analysis.insights.length} insights, ${analysis.contradictions.length} contradictions`,
          data: {
            overview: truncate(analysis.overview, 400),
            insights: analysis.insights.slice(0, 5),
            evidenceQuality: truncate(analysis.evidenceQuality, 300),
          },
        });
      } catch (err) {
        if (err instanceof ConfigurationError) throw err;
        await this.emitActivity(ctx, {
          type: 'WARNING',
          message: `The analysis step could not be completed (${truncate(errorMessage(err), 160)}). The report will be written from the findings directly.`,
        });
      }
      void refOfFinding;

      // ── STAGE 11: report ───────────────────────────────────────────────────
      await this.enterStage(ctx, 11, 'Writing final report');

      const sourcesWithCounts: WriterSource[] = registry.map((entry, i) => ({
        number: i + 1,
        title: entry.title,
        url: entry.url,
        domain: entry.domain,
        publishedAt: entry.publishedAt,
        isPdf: entry.isPdf,
        findingsCount: orderedFindings.filter((f) => f.sourceId === entry.sourceId).length,
      }));

      const writerFindings: WriterFinding[] = orderedFindings.map((f, i) => ({
        ref: i + 1,
        sourceNumber: f.sourceId ? sourceNumberOf.get(f.sourceId) ?? null : null,
        claim: f.claim,
        detail: f.detail ?? '',
        quote: f.quote ?? '',
        category: f.category,
        importance: f.importance,
        verified: f.verificationStatus,
        note: f.verificationNote ?? '',
      }));

      const writerInput: WriterInput = {
        question: project.question,
        description: project.description,
        depth: project.depth,
        geographicScope: project.geographicScope,
        timePeriod: project.timePeriod,
        instructions: project.instructions,
        wordRange: ctx.limits.reportWords,
        plan: {
          title: plan.title || ctx.project.title,
          objectives: plan.objectives,
          subtopics: plan.subtopics.map((s) => ({ title: s.title, description: s.description })),
          researchQuestions: plan.researchQuestions,
        },
        record: {
          queriesRun: ctx.stats.queriesRun,
          sourcesDiscovered: ctx.stats.sourcesDiscovered,
          sourcesRead: ctx.stats.sourcesRead,
          findings: orderedFindings.length,
          verificationPasses: ctx.verificationPasses,
          followupRounds: ctx.limits.followupRounds,
          isDeep: project.depth === 'DEEP',
        },
        sources: sourcesWithCounts,
        findings: writerFindings,
        verification,
        analysis,
      };
      const reportResult = await writeResearchReport(this.llm, writerInput);
      this.trackUsage(ctx, reportResult.usage);

      let finalized = finalizeReport({ raw: reportResult.markdown, registry });
      // A report without any valid citation breaks the core promise. Give the writer one chance to fix it.
      if (finalized.citationCount === 0 && registry.length > 0 && this.canSpend(ctx, 1)) {
        try {
          await this.emitActivity(ctx, { type: 'INFO', message: 'The report draft had no citations. Asking the writer to add them.' });
          const repaired = await addCitationsToReport(this.llm, writerInput, reportResult.markdown);
          this.trackUsage(ctx, repaired.usage);
          const retried = finalizeReport({ raw: repaired.markdown, registry });
          if (retried.citationCount > 0) finalized = retried;
        } catch (err) {
          await this.emitActivity(ctx, {
            type: 'WARNING',
            message: `Could not add citations to the report (${truncate(errorMessage(err), 140)}).`,
          });
        }
      }
      const reportTitle = plan.title || ctx.project.title;
      const reportData = {
        title: reportTitle,
        contentMarkdown: finalized.contentMarkdown,
        wordCount: finalized.wordCount,
        citationCount: finalized.citationCount,
        references: jsonValue(finalized.references),
        analysis: jsonValue(analysis),
        verification: jsonValue(verification),
        model: this.llm.model,
      };
      await prisma.researchReport.upsert({
        where: { projectId },
        create: { projectId, ...reportData },
        update: reportData,
      });

      await this.emitActivity(ctx, {
        type: 'INFO',
        message: `Report written: ${finalized.wordCount} words, ${finalized.citationCount} cited source${finalized.citationCount === 1 ? '' : 's'}`,
        data: { wordCount: finalized.wordCount, citationCount: finalized.citationCount },
      });

      await this.complete(ctx);
    } catch (err) {
      await this.fail(ctx, err);
    }
  }

  // ── Context helpers ────────────────────────────────────────────────────────

  private async createContext(project: ResearchProject): Promise<RunContext> {
    const projectId = project.id;
    const [sourcesDiscovered, sourcesRead, queriesRun, queriesFailed, findings, readAttempts, existingUrls] = await Promise.all([
      prisma.researchSource.count({ where: { projectId } }),
      prisma.researchSource.count({ where: { projectId, status: 'FETCHED' } }),
      prisma.researchQuery.count({ where: { projectId, status: 'COMPLETED' } }),
      prisma.researchQuery.count({ where: { projectId, status: 'FAILED' } }),
      prisma.researchFinding.count({ where: { projectId } }),
      prisma.researchSource.count({ where: { projectId, status: { in: ['FETCHED', 'FAILED'] } } }),
      prisma.researchSource.findMany({ where: { projectId }, select: { canonicalUrl: true } }),
    ]);
    return {
      project,
      depth: project.depth,
      limits: getDepthLimits(project.depth),
      llmCalls: project.llmCalls,
      usage: emptyUsage(),
      stats: { sourcesDiscovered, sourcesRead, queriesRun, queriesFailed, findings },
      readAttempts,
      currentStage: project.stageIndex || 0,
      plan: null,
      lastVerification: null,
      verificationPasses: 0,
      verifiedFindingCount: findings,
      knownUrls: new Set(existingUrls.map((row) => row.canonicalUrl)),
    };
  }

  private async complete(ctx: RunContext): Promise<void> {
    const projectId = ctx.project.id;
    await prisma.researchProject.update({
      where: { id: projectId },
      data: {
        status: 'COMPLETED',
        stage: 'completed',
        stageIndex: STAGE_TOTAL,
        completedAt: new Date(),
        error: null,
        llmCalls: ctx.llmCalls,
        tokensUsed: ctx.usage.totalTokens,
      },
    });
    ctx.project.status = 'COMPLETED';
    ctx.project.stage = 'completed';
    await this.emitActivity(ctx, {
      type: 'STATUS',
      message: `Research complete — ${ctx.stats.sourcesRead} sources analysed, ${ctx.stats.findings} findings, ${ctx.stats.queriesRun} searches`,
      data: { llmCalls: ctx.llmCalls, tokensUsed: ctx.usage.totalTokens },
    });
    this.publishStatus(ctx, 'COMPLETED');
    researchBus.publish(projectId, { type: 'done', status: 'COMPLETED', stats: this.statsSnapshot(ctx) });
  }

  private async fail(ctx: RunContext, err: unknown): Promise<void> {
    const projectId = ctx.project.id;
    const message = truncate(errorMessage(err), 1500);
    if (!(err instanceof AppError)) console.error(`[research ${projectId}] failed:`, err);

    try {
      await prisma.researchProject.update({
        where: { id: projectId },
        data: {
          status: 'FAILED',
          error: message,
          completedAt: new Date(),
          llmCalls: ctx.llmCalls,
          tokensUsed: ctx.usage.totalTokens,
        },
      });
    } catch (updateErr) {
      console.error('[research] failed to mark project as failed:', updateErr);
    }

    try {
      await prisma.researchActivity.create({
        data: {
          projectId,
          type: 'ERROR',
          stage: ctx.project.stage ?? null,
          stageIndex: ctx.currentStage || null,
          message: `Research stopped: ${truncate(message, 600)}`,
        },
      });
    } catch {
      // ignore logging failures
    }

    this.publishStatus(ctx, 'FAILED', message);
    researchBus.publish(projectId, { type: 'done', status: 'FAILED', error: truncate(message, 600), stats: this.statsSnapshot(ctx) });
  }

  // ── Search phase ───────────────────────────────────────────────────────────

  private async knownQuerySet(ctx: RunContext): Promise<Set<string>> {
    const rows = await prisma.researchQuery.findMany({ where: { projectId: ctx.project.id }, select: { query: true } });
    return new Set(rows.map((row) => normalizeQuery(row.query)));
  }

  private async runQueries(
    ctx: RunContext,
    queries: QueryInput[],
    opts: { round: number; origin: string },
  ): Promise<ResearchSource[]> {
    const known = await this.knownQuerySet(ctx);
    const added: ResearchSource[] = [];

    for (const item of queries) {
      const query = item.query.replace(/\s+/g, ' ').trim().slice(0, 400);
      const key = normalizeQuery(query);
      if (query.length < 3 || !key || known.has(key)) continue;
      known.add(key);

      const row = await prisma.researchQuery.create({
        data: {
          projectId: ctx.project.id,
          query,
          purpose: item.purpose ? truncate(item.purpose, 400) : null,
          round: opts.round,
          origin: opts.origin,
          priority: Math.min(5, Math.max(1, Math.round(item.priority ?? 3))),
          status: 'RUNNING',
        },
      });

      try {
        const results = await this.search.search(query, { maxResults: ctx.limits.resultsPerQuery });
        await prisma.researchQuery.update({
          where: { id: row.id },
          data: { status: 'COMPLETED', resultCount: results.length, completedAt: new Date() },
        });
        ctx.stats.queriesRun += 1;
        await this.emitActivity(ctx, {
          type: 'QUERY',
          message: `Searched "${truncate(query, 90)}" — ${results.length} result${results.length === 1 ? '' : 's'}`,
          data: { queryId: row.id, query, resultCount: results.length, round: opts.round, origin: opts.origin },
        });
        const created = await this.addSources(ctx, results, query, opts.round);
        added.push(...created);
      } catch (err) {
        if (err instanceof ConfigurationError) throw err;
        const message = errorMessage(err);
        await prisma.researchQuery
          .update({ where: { id: row.id }, data: { status: 'FAILED', error: truncate(message, 500), completedAt: new Date() } })
          .catch(() => undefined);
        ctx.stats.queriesFailed += 1;
        await this.emitActivity(ctx, {
          type: 'WARNING',
          message: `Search failed for "${truncate(query, 80)}": ${truncate(message, 160)}`,
          data: { queryId: row.id, round: opts.round, origin: opts.origin, error: truncate(message, 300) },
        });
      }
    }

    return added;
  }

  private async addSources(
    ctx: RunContext,
    results: SearchResult[],
    queryText: string,
    round: number,
  ): Promise<ResearchSource[]> {
    const added: ResearchSource[] = [];
    for (const result of results) {
      if (!result.url || !isHttpUrl(result.url)) continue;
      let canonicalUrl: string;
      try {
        canonicalUrl = canonicalizeUrl(result.url);
      } catch {
        continue;
      }
      if (ctx.knownUrls.has(canonicalUrl)) continue;
      ctx.knownUrls.add(canonicalUrl);
      try {
        const created = await prisma.researchSource.create({
          data: {
            projectId: ctx.project.id,
            url: result.url,
            canonicalUrl,
            title: (result.title || result.url).slice(0, 500),
            domain: hostOf(result.url) || 'unknown',
            description: result.description ? truncate(result.description, 1500) : null,
            publishedAt: result.publishedAt ? result.publishedAt.slice(0, 40) : null,
            provider: result.provider,
            relevanceScore: result.score,
            query: queryText.slice(0, 400),
            round,
            status: 'DISCOVERED',
          },
        });
        added.push(created);
        ctx.stats.sourcesDiscovered += 1;
      } catch (err) {
        if (!isUniqueViolation(err)) console.error('[research] failed to save source:', err);
      }
    }

    if (added.length > 0) {
      await this.emitActivity(ctx, {
        type: 'SOURCE',
        message: `Discovered ${added.length} new source${added.length === 1 ? '' : 's'} for "${truncate(queryText, 70)}"`,
        data: {
          count: added.length,
          round,
          sources: added.slice(0, 8).map((s) => ({ id: s.id, title: s.title, url: s.url, domain: s.domain })),
        },
      });
    }
    return added;
  }

  private async runGapProbe(
    ctx: RunContext,
    rawQuery: string,
    round: number,
  ): Promise<{ title: string; url: string; snippet: string }[]> {
    const query = rawQuery.replace(/\s+/g, ' ').trim().slice(0, 300);
    if (query.length < 3) return [];

    const row = await prisma.researchQuery.create({
      data: {
        projectId: ctx.project.id,
        query,
        purpose: 'Gap probe (quick search to check source availability)',
        round,
        origin: 'gap_probe',
        priority: 3,
        status: 'RUNNING',
      },
    });

    try {
      const results = await this.search.search(query, { maxResults: 4 });
      await prisma.researchQuery.update({
        where: { id: row.id },
        data: { status: 'COMPLETED', resultCount: results.length, completedAt: new Date() },
      });
      ctx.stats.queriesRun += 1;
      await this.emitActivity(ctx, {
        type: 'QUERY',
        message: `Probed gap: "${truncate(query, 90)}" — ${results.length} result${results.length === 1 ? '' : 's'}`,
        data: { queryId: row.id, query, resultCount: results.length, round, origin: 'gap_probe' },
      });
      return results.slice(0, 5).map((r) => ({ title: r.title, url: r.url, snippet: truncate(r.description, 280) }));
    } catch (err) {
      if (err instanceof ConfigurationError) throw err;
      const message = errorMessage(err);
      await prisma.researchQuery
        .update({ where: { id: row.id }, data: { status: 'FAILED', error: truncate(message, 500), completedAt: new Date() } })
        .catch(() => undefined);
      ctx.stats.queriesFailed += 1;
      await this.emitActivity(ctx, {
        type: 'WARNING',
        message: `Gap probe failed: ${truncate(message, 160)}`,
        data: { queryId: row.id, round },
      });
      return [];
    }
  }

  // ── Reading and extraction phase ───────────────────────────────────────────

  private async pickSourcesToRead(
    ctx: RunContext,
    max: number,
    opts: { minRound?: number } = {},
  ): Promise<ResearchSource[]> {
    if (max <= 0) return [];
    const where: Prisma.ResearchSourceWhereInput = { projectId: ctx.project.id, status: 'DISCOVERED' };
    if (opts.minRound !== undefined) where.round = { gte: opts.minRound };
    const candidates = await prisma.researchSource.findMany({ where, take: 300 });
    return candidates
      .sort(
        (a, b) =>
          (b.relevanceScore ?? -1) - (a.relevanceScore ?? -1) ||
          a.createdAt.getTime() - b.createdAt.getTime() ||
          a.id.localeCompare(b.id),
      )
      .slice(0, max);
  }

  private async readSources(ctx: RunContext, sources: ResearchSource[]): Promise<ResearchSource[]> {
    if (sources.length === 0) return [];
    const results = await mapWithConcurrency(sources, 3, async (source) => {
      ctx.readAttempts += 1;
      try {
        const page = await this.scraper.scrape(source.url);
        const text = sanitizeText(page.text).slice(0, env.research.storeContentChars);
        if (text.replace(/\s/g, '').length < 120) throw new Error('The page contained too little readable text');

        const title = page.title && page.title.trim().length > 3 ? page.title.trim() : source.title;
        const updated = await prisma.researchSource.update({
          where: { id: source.id },
          data: {
            status: 'FETCHED',
            content: text,
            contentChars: text.length,
            title: title.slice(0, 500),
            description: page.description?.slice(0, 1500) ?? source.description,
            publishedAt: page.publishedAt ?? source.publishedAt,
            imageUrl: page.imageUrl ?? source.imageUrl,
            isPdf: page.isPdf,
            fetchedAt: new Date(),
            error: null,
          },
        });
        ctx.stats.sourcesRead += 1;
        await this.emitActivity(ctx, {
          type: 'READ',
          message: `Read ${updated.domain} — ${truncate(updated.title, 80)} (${Math.max(1, Math.round(updated.contentChars / 1000))}k chars)`,
          data: {
            sourceId: updated.id,
            url: updated.url,
            title: updated.title,
            domain: updated.domain,
            provider: page.provider,
            isPdf: page.isPdf,
          },
        });
        return updated;
      } catch (err) {
        const message = errorMessage(err);
        await prisma.researchSource
          .update({ where: { id: source.id }, data: { status: 'FAILED', error: truncate(message, 500), fetchedAt: new Date() } })
          .catch(() => undefined);
        await this.emitActivity(ctx, {
          type: 'WARNING',
          message: `Could not read ${source.domain}: ${truncate(message, 160)}`,
          data: { sourceId: source.id, url: source.url, error: truncate(message, 300) },
        });
        return null;
      }
    });
    return results.filter((source): source is ResearchSource => source !== null);
  }

  private async extractFromSources(ctx: RunContext, sources: ResearchSource[]): Promise<number> {
    let total = 0;
    await mapWithConcurrency(sources, 2, async (source) => {
      if (!source.content) return;
      try {
        if (!this.canSpend(ctx, 1)) {
          await this.emitActivity(ctx, { type: 'WARNING', message: `Skipped extraction for ${source.domain}: AI call budget reached.` });
          return;
        }
        const { findings, usage } = await extractFindings(this.llm, {
          question: ctx.project.question,
          description: ctx.project.description,
          instructions: ctx.project.instructions,
          source: {
            title: source.title,
            url: source.url,
            domain: source.domain,
            publishedAt: source.publishedAt,
            isPdf: source.isPdf,
            content: source.content,
          },
          maxChars: env.research.extractChars,
        });
        this.trackUsage(ctx, usage);

        if (findings.length > 0) {
          await prisma.researchFinding.createMany({
            data: findings.map((f) => ({
              projectId: ctx.project.id,
              sourceId: source.id,
              claim: f.claim,
              detail: f.detail || null,
              quote: f.quote || null,
              category: f.category,
              importance: f.importance,
              confidence: f.confidence,
              round: source.round,
            })),
          });
          ctx.stats.findings += findings.length;
          total += findings.length;
        }

        await this.emitActivity(ctx, {
          type: 'EXTRACT',
          message: `Extracted ${findings.length} finding${findings.length === 1 ? '' : 's'} from ${source.domain}`,
          data: {
            sourceId: source.id,
            domain: source.domain,
            count: findings.length,
            sample: findings.slice(0, 3).map((f) => truncate(f.claim, 160)),
          },
        });
      } catch (err) {
        if (err instanceof ConfigurationError) throw err;
        await this.emitActivity(ctx, {
          type: 'WARNING',
          message: `Could not extract evidence from ${source.domain}: ${truncate(errorMessage(err), 160)}`,
          data: { sourceId: source.id },
        });
      }
    });
    return total;
  }

  private async researchMore(
    ctx: RunContext,
    queries: QueryInput[],
    opts: { round: number; origin: 'verification' | 'followup'; maxRead: number; minRound: number },
  ): Promise<{ sources: number; findings: number }> {
    const created = await this.runQueries(ctx, queries, { round: opts.round, origin: opts.origin });
    if (created.length === 0 || opts.maxRead <= 0) return { sources: 0, findings: 0 };
    const picks = await this.pickSourcesToRead(ctx, opts.maxRead, { minRound: opts.minRound });
    if (picks.length === 0) return { sources: 0, findings: 0 };
    const read = await this.readSources(ctx, picks);
    if (read.length === 0) return { sources: 0, findings: 0 };
    const findings = await this.extractFromSources(ctx, read);
    return { sources: read.length, findings };
  }

  // ── Verification, analysis and report helpers ──────────────────────────────

  private async fetchFindings(ctx: RunContext, projectId: string): Promise<FindingWithSource[]> {
    const rows = await prisma.researchFinding.findMany({
      where: { projectId },
      include: { source: { select: { id: true, title: true, domain: true, url: true } } },
      orderBy: [{ createdAt: 'asc' }],
      take: 200,
    });
    return rows
      .sort((a, b) => b.importance - a.importance || a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id))
      .slice(0, 120);
  }

  private async buildRegistry(ctx: RunContext): Promise<RegistryEntry[]> {
    const sources = await prisma.researchSource.findMany({
      where: { projectId: ctx.project.id, status: 'FETCHED' },
      orderBy: { createdAt: 'asc' },
    });
    return sources
      .slice()
      .sort(
        (a, b) =>
          a.round - b.round ||
          (b.relevanceScore ?? -1) - (a.relevanceScore ?? -1) ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      )
      .map((s) => ({
        sourceId: s.id,
        title: s.title,
        url: s.url,
        domain: s.domain,
        publishedAt: s.publishedAt,
        imageUrl: s.imageUrl,
        isPdf: s.isPdf,
      }));
  }

  private async runVerification(ctx: RunContext, pass: number): Promise<VerificationOutput> {
    try {
      const projectId = ctx.project.id;
      const [findings, sources] = await Promise.all([
        this.fetchFindings(ctx, projectId),
        prisma.researchSource.findMany({ where: { projectId, status: 'FETCHED' }, orderBy: { createdAt: 'asc' } }),
      ]);

      const sourceNumberOf = new Map(sources.map((s, i) => [s.id, i + 1]));
      const verificationFindings: VerificationFindingInput[] = findings.map((f, i) => {
        const sourceNumber = f.sourceId ? sourceNumberOf.get(f.sourceId) ?? null : null;
        return {
          ref: i + 1,
          claim: f.claim,
          detail: f.detail ?? '',
          category: f.category,
          importance: f.importance,
          status: f.verificationStatus,
          sourceRef: sourceNumber,
          sourceTitle: f.source?.title ?? '',
          sourceDomain: f.source?.domain ?? 'unknown',
        };
      });

      const { verification, usage } = await verifyClaims(this.llm, {
        question: ctx.project.question,
        objectives: ctx.plan?.objectives ?? [],
        researchQuestions: ctx.plan?.researchQuestions ?? [],
        pass,
        sourceCount: sources.length,
        registry: sources.map((s, i) => ({ number: i + 1, title: s.title, domain: s.domain })),
        findings: verificationFindings,
        previous: ctx.lastVerification,
      });
      this.trackUsage(ctx, usage);
      ctx.verificationPasses = pass;

      // Persist statuses. A "SUPPORTED" verdict needs two independent sources; enforce that here.
      const counts: Record<string, number> = {};
      for (const assessment of verification.assessments) {
        const items = assessment.findingRefs
          .map((n) => verificationFindings[n - 1])
          .filter((item): item is VerificationFindingInput => Boolean(item));
        if (items.length === 0) continue;

        let status = assessment.status;
        let note = truncate(assessment.rationale || '', 600);
        const distinctSources = new Set(items.map((i) => i.sourceRef).filter((n): n is number => n !== null));
        if (status === 'SUPPORTED' && distinctSources.size < 2) {
          status = 'SINGLE_SOURCE';
          note = truncate(`${note} (Only one independent source supports this claim.)`.trim(), 600);
        }
        counts[status] = (counts[status] ?? 0) + 1;

        const findingIds = items
          .map((item) => findings[item.ref - 1]?.id)
          .filter((id): id is string => Boolean(id));
        if (findingIds.length === 0) continue;
        await prisma.researchFinding.updateMany({
          where: { id: { in: findingIds } },
          data: { verificationStatus: status, verificationNote: note || null },
        });
      }

      const summaryParts = Object.entries(counts).map(([status, count]) => `${count} ${status.replace(/_/g, ' ').toLowerCase()}`);
      await this.emitActivity(ctx, {
        type: 'VERIFY',
        message: `Verification pass ${pass}: ${verification.assessments.length} claim group${verification.assessments.length === 1 ? '' : 's'} assessed${
          summaryParts.length ? ` (${summaryParts.join(', ')})` : ''
        }, ${verification.conflicts.length} conflict${verification.conflicts.length === 1 ? '' : 's'}, ${verification.gaps.length} gap${verification.gaps.length === 1 ? '' : 's'}`,
        data: {
          pass,
          counts,
          conflicts: verification.conflicts.slice(0, 5),
          gaps: verification.gaps.slice(0, 5),
          overallEvidenceQuality: truncate(verification.overallEvidenceQuality, 400),
        },
      });

      ctx.lastVerification = verification;
      ctx.verifiedFindingCount = await prisma.researchFinding.count({ where: { projectId } });
      return verification;
    } catch (err) {
      if (err instanceof ConfigurationError) throw err;
      await this.emitActivity(ctx, {
        type: 'WARNING',
        message: `Verification pass ${pass} could not be completed: ${truncate(errorMessage(err), 180)}`,
      });
      const fallback = ctx.lastVerification ?? emptyVerification();
      ctx.lastVerification = fallback;
      ctx.verifiedFindingCount = await prisma.researchFinding.count({ where: { projectId: ctx.project.id } });
      return fallback;
    }
  }
}

export const orchestrator = new ResearchOrchestrator();
