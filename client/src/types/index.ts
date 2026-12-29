export type ResearchDepth = 'QUICK' | 'STANDARD' | 'DEEP';

export type ProjectStatus =
  | 'PENDING'
  | 'PLANNING'
  | 'SEARCHING'
  | 'READING'
  | 'EXTRACTING'
  | 'VERIFYING'
  | 'FOLLOW_UP'
  | 'ANALYSING'
  | 'WRITING'
  | 'COMPLETED'
  | 'FAILED';

export type VerificationStatus =
  | 'UNVERIFIED'
  | 'SUPPORTED'
  | 'SINGLE_SOURCE'
  | 'CONFLICTING'
  | 'OUTDATED'
  | 'UNSUPPORTED'
  | 'POTENTIALLY_BIASED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ResearchStats {
  sourcesDiscovered: number;
  sourcesRead: number;
  queriesRun: number;
  queriesFailed: number;
  findings: number;
}

export interface Activity {
  id: string;
  projectId?: string;
  type: string;
  stage: string | null;
  stageIndex: number | null;
  message: string;
  data?: unknown;
  createdAt: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  question: string;
  depth: ResearchDepth;
  status: ProjectStatus;
  stage: string | null;
  stageIndex: number;
  stageTotal: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  counts: { sources: number; findings: number; queries: number };
  report: { id: string; title: string; wordCount: number; citationCount: number } | null;
  isSaved: boolean;
}

export interface Overview {
  total: number;
  running: number;
  completed: number;
  failed: number;
  sources: number;
  findings: number;
  saved: number;
  tokensUsed: number;
}

export interface QueryRow {
  id: string;
  query: string;
  purpose: string | null;
  round: number;
  origin: string;
  priority: number;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  resultCount: number;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface SourceRow {
  id: string;
  url: string;
  title: string;
  domain: string;
  description: string | null;
  publishedAt: string | null;
  provider: string | null;
  relevanceScore: number | null;
  query: string | null;
  round: number;
  status: 'DISCOVERED' | 'FETCHED' | 'FAILED' | 'SKIPPED';
  isPdf: boolean;
  contentChars: number;
  error: string | null;
  fetchedAt: string | null;
  createdAt: string;
  findingsCount: number;
}

export interface FindingRow {
  id: string;
  sourceId: string | null;
  claim: string;
  detail: string | null;
  quote: string | null;
  category: string;
  importance: number;
  confidence: number;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  round: number;
  createdAt: string;
  source: { id: string; title: string; url: string; domain: string } | null;
}

export interface Reference {
  index: number;
  sourceId: string;
  title: string;
  url: string;
  domain: string;
  publishedAt: string | null;
  imageUrl?: string | null;
  isPdf: boolean;
  accessedAt: string;
  claims?: { claim: string; status: string }[];
}

export interface VerificationSummary {
  assessments?: {
    findingRefs: number[];
    claim: string;
    status: string;
    rationale: string;
    verificationQueries?: string[];
  }[];
  conflicts?: { description: string; positions: { position: string; sourceRefs: number[] }[] }[];
  gaps?: { gap: string; whyItMatters: string; followupQueries?: string[] }[];
  overallEvidenceQuality?: string;
}

export interface ReportRow {
  id: string;
  title: string;
  contentMarkdown: string;
  wordCount: number;
  citationCount: number;
  references: Reference[];
  analysis: unknown;
  verification: VerificationSummary | null;
  model: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlanSubtopic {
  title: string;
  description: string;
  questions: string[];
}

export interface PlanSearchQuery {
  query: string;
  purpose: string;
  priority: number;
}

export interface ResearchPlan {
  objectives: string[];
  subtopics: PlanSubtopic[];
  researchQuestions: string[];
  searchQueries: PlanSearchQuery[];
  expectedInformation: string[];
  priorities: string[];
  createdAt: string;
}

export interface ProjectDetail {
  project: {
    id: string;
    title: string;
    titleIsCustom: boolean;
    question: string;
    description: string | null;
    depth: ResearchDepth;
    geographicScope: string | null;
    timePeriod: string | null;
    sourceTypes: string[];
    instructions: string | null;
    status: ProjectStatus;
    stage: string | null;
    stageIndex: number;
    stageTotal: number;
    error: string | null;
    llmCalls: number;
    tokensUsed: number;
    startedAt: string | null;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  plan: ResearchPlan | null;
  queries: QueryRow[];
  sources: SourceRow[];
  findings: FindingRow[];
  report: ReportRow | null;
  activities: Activity[];
  stats: ResearchStats;
  isSaved: boolean;
  isLive: boolean;
}

export interface ReportBundle {
  report: ReportRow;
  project: {
    id: string;
    title: string;
    question: string;
    description: string | null;
    depth: ResearchDepth;
    geographicScope: string | null;
    timePeriod: string | null;
    status: ProjectStatus;
    createdAt: string;
    completedAt: string | null;
  };
  isSaved: boolean;
}

/** Stream payloads sent by GET /api/research/:id/stream */
export type StreamEvent =
  | {
      type: 'snapshot' | 'status';
      data: {
        status: ProjectStatus;
        stage: string | null;
        stageIndex: number;
        stageTotal: number;
        error: string | null;
        stats: ResearchStats;
      };
    }
  | { type: 'activity'; data: { activity: Activity; stats: ResearchStats } }
  | { type: 'done'; data: { status: ProjectStatus; error?: string; stats: ResearchStats } };
