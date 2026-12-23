import { z } from 'zod';

// ── Research plan ────────────────────────────────────────────────────────────
export const planSchema = z.object({
  title: z.string().catch('Research report'),
  objectives: z.array(z.string()).catch([]),
  subtopics: z
    .array(
      z.object({
        title: z.string().catch('Subtopic'),
        description: z.string().catch(''),
        questions: z.array(z.string()).catch([]),
      }),
    )
    .catch([]),
  researchQuestions: z.array(z.string()).catch([]),
  searchQueries: z
    .array(
      z.object({
        query: z.string().catch(''),
        purpose: z.string().catch(''),
        priority: z.coerce.number().catch(3),
      }),
    )
    .catch([]),
  expectedInformation: z.array(z.string()).catch([]),
  priorities: z.array(z.string()).catch([]),
});
export type PlanOutput = z.infer<typeof planSchema>;

// ── Extraction ───────────────────────────────────────────────────────────────
export const FINDING_CATEGORIES = [
  'FACT',
  'STATISTIC',
  'RESEARCH_FINDING',
  'EXPERT_OPINION',
  'ESTIMATE',
  'EXAMPLE',
  'RISK',
  'OPPORTUNITY',
  'OTHER',
] as const;

export const extractionSchema = z.object({
  summary: z.string().catch(''),
  findings: z
    .array(
      z.object({
        claim: z.string().catch(''),
        detail: z.string().catch(''),
        quote: z.string().catch(''),
        category: z.enum(FINDING_CATEGORIES).catch('OTHER'),
        importance: z.coerce.number().catch(3),
        confidence: z.coerce.number().catch(3),
      }),
    )
    .catch([]),
});
export type ExtractionOutput = z.infer<typeof extractionSchema>;

// ── Verification ─────────────────────────────────────────────────────────────
export const VERIFICATION_STATUSES = [
  'SUPPORTED',
  'SINGLE_SOURCE',
  'CONFLICTING',
  'OUTDATED',
  'UNSUPPORTED',
  'POTENTIALLY_BIASED',
] as const;

export const verificationSchema = z.object({
  assessments: z
    .array(
      z.object({
        findingRefs: z.array(z.coerce.number()).catch([]),
        claim: z.string().catch(''),
        status: z.enum(VERIFICATION_STATUSES).catch('SINGLE_SOURCE'),
        rationale: z.string().catch(''),
        verificationQueries: z.array(z.string()).catch([]),
      }),
    )
    .catch([]),
  conflicts: z
    .array(
      z.object({
        description: z.string().catch(''),
        positions: z
          .array(
            z.object({
              position: z.string().catch(''),
              sourceRefs: z.array(z.coerce.number()).catch([]),
            }),
          )
          .catch([]),
      }),
    )
    .catch([]),
  gaps: z
    .array(
      z.object({
        gap: z.string().catch(''),
        whyItMatters: z.string().catch(''),
        followupQueries: z.array(z.string()).catch([]),
      }),
    )
    .catch([]),
  overallEvidenceQuality: z.string().catch(''),
});
export type VerificationOutput = z.infer<typeof verificationSchema>;
export type VerificationStatusValue = (typeof VERIFICATION_STATUSES)[number];

export function emptyVerification(): VerificationOutput {
  return { assessments: [], conflicts: [], gaps: [], overallEvidenceQuality: '' };
}

// ── Follow-up plan (gap hunter) ──────────────────────────────────────────────
export const followupPlanSchema = z.object({
  gaps: z
    .array(
      z.object({
        gap: z.string().catch(''),
        whyItMatters: z.string().catch(''),
        queries: z.array(z.string()).catch([]),
      }),
    )
    .catch([]),
  queries: z
    .array(
      z.object({
        query: z.string().catch(''),
        purpose: z.string().catch(''),
        priority: z.coerce.number().catch(3),
      }),
    )
    .catch([]),
});
export type FollowupPlan = z.infer<typeof followupPlanSchema>;

// ── Analysis ─────────────────────────────────────────────────────────────────
export const analysisSchema = z.object({
  overview: z.string().catch(''),
  patterns: z.array(z.string()).catch([]),
  trends: z.array(z.string()).catch([]),
  comparisons: z
    .array(
      z.object({
        dimension: z.string().catch(''),
        comparison: z.string().catch(''),
        evidenceRefs: z.array(z.coerce.number()).catch([]),
      }),
    )
    .catch([]),
  opportunities: z.array(z.string()).catch([]),
  risks: z.array(z.string()).catch([]),
  limitations: z.array(z.string()).catch([]),
  contradictions: z
    .array(
      z.object({
        description: z.string().catch(''),
        positions: z.array(z.string()).catch([]),
        evidenceRefs: z.array(z.coerce.number()).catch([]),
      }),
    )
    .catch([]),
  insights: z.array(z.string()).catch([]),
  evidenceQuality: z.string().catch(''),
  futureOutlook: z.array(z.string()).catch([]),
});
export type AnalysisOutput = z.infer<typeof analysisSchema>;

export function emptyAnalysis(): AnalysisOutput {
  return {
    overview: '',
    patterns: [],
    trends: [],
    comparisons: [],
    opportunities: [],
    risks: [],
    limitations: [],
    contradictions: [],
    insights: [],
    evidenceQuality: '',
    futureOutlook: [],
  };
}
