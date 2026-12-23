import type { ProjectStatus, ResearchDepth, VerificationStatus } from '../types';

export interface StageInfo {
  index: number;
  key: string;
  label: string;
  short: string;
  description: string;
}

/** Mirrors server/src/agents/stages.ts. Used to render the stepper from real stage events. */
export const STAGES: StageInfo[] = [
  { index: 1, key: 'question', label: 'Analysing the research question', short: 'Question', description: 'Reading the topic, objective and scope.' },
  { index: 2, key: 'plan', label: 'Creating research plan', short: 'Plan', description: 'Setting objectives, subtopics and research questions.' },
  { index: 3, key: 'queries', label: 'Generating search queries', short: 'Queries', description: 'Writing focused web searches for each subtopic.' },
  { index: 4, key: 'search', label: 'Searching the web', short: 'Search', description: 'Running searches through the configured search provider.' },
  { index: 5, key: 'read', label: 'Reading webpages', short: 'Read', description: 'Fetching pages and documents and extracting their text.' },
  { index: 6, key: 'extract', label: 'Extracting information', short: 'Extract', description: 'Pulling out findings, quotes and data with source links.' },
  { index: 7, key: 'verify', label: 'Verifying claims', short: 'Verify', description: 'Checking claims for support, conflicts, bias and missing evidence.' },
  { index: 8, key: 'additional', label: 'Conducting additional research', short: 'Follow-up', description: 'Searching for independent evidence on weak or conflicting claims.' },
  { index: 9, key: 'gaps', label: 'Identifying research gaps', short: 'Gaps', description: 'Finding unanswered questions and filling them with follow-up research.' },
  { index: 10, key: 'analyse', label: 'Analysing findings', short: 'Analysis', description: 'Looking for patterns, trends, contradictions and insights.' },
  { index: 11, key: 'write', label: 'Writing final report', short: 'Report', description: 'Writing the report with inline citations.' },
];

export const STAGE_TOTAL = STAGES.length;

export const ACTIVE_STATUSES: ProjectStatus[] = [
  'PENDING',
  'PLANNING',
  'SEARCHING',
  'READING',
  'EXTRACTING',
  'VERIFYING',
  'FOLLOW_UP',
  'ANALYSING',
  'WRITING',
];

export function isActiveStatus(status: string): boolean {
  return (ACTIVE_STATUSES as string[]).includes(status);
}

export interface DepthInfo {
  value: ResearchDepth;
  label: string;
  tagline: string;
  details: string[];
}

export const DEPTHS: DepthInfo[] = [
  {
    value: 'QUICK',
    label: 'Quick',
    tagline: 'Fast briefing on the core question',
    details: ['Up to 4 search queries', 'Up to 6 sources read', 'One verification pass', 'About 700–1,100 words'],
  },
  {
    value: 'STANDARD',
    label: 'Standard',
    tagline: 'Balanced report with verification',
    details: ['Up to 6 search queries', 'Up to 12 sources read', 'Verification research + 1 follow-up round', 'About 1,500–2,500 words'],
  },
  {
    value: 'DEEP',
    label: 'Deep',
    tagline: 'Comprehensive investigation',
    details: ['Up to 9 search queries', 'Up to 20 sources read', 'Verification research + 2 follow-up rounds', 'About 2,500–4,000 words'],
  },
];

export const DEPTH_LABEL: Record<ResearchDepth, string> = {
  QUICK: 'Quick',
  STANDARD: 'Standard',
  DEEP: 'Deep',
};

export const STATUS_META: Record<ProjectStatus, { label: string; tone: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' }> = {
  PENDING: { label: 'Queued', tone: 'neutral' },
  PLANNING: { label: 'Planning', tone: 'brand' },
  SEARCHING: { label: 'Searching', tone: 'brand' },
  READING: { label: 'Reading', tone: 'brand' },
  EXTRACTING: { label: 'Extracting', tone: 'brand' },
  VERIFYING: { label: 'Verifying', tone: 'info' },
  FOLLOW_UP: { label: 'Follow-up research', tone: 'info' },
  ANALYSING: { label: 'Analysing', tone: 'brand' },
  WRITING: { label: 'Writing report', tone: 'brand' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
};

export const VERIFICATION_META: Record<VerificationStatus, { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand' }> = {
  UNVERIFIED: { label: 'Not verified', tone: 'neutral' },
  SUPPORTED: { label: 'Supported by 2+ sources', tone: 'success' },
  SINGLE_SOURCE: { label: 'Single source', tone: 'warning' },
  CONFLICTING: { label: 'Conflicting evidence', tone: 'danger' },
  OUTDATED: { label: 'Possibly outdated', tone: 'warning' },
  UNSUPPORTED: { label: 'Unsupported', tone: 'danger' },
  POTENTIALLY_BIASED: { label: 'Possibly biased source', tone: 'warning' },
};

export const CATEGORY_LABEL: Record<string, string> = {
  FACT: 'Fact',
  STATISTIC: 'Statistic',
  RESEARCH_FINDING: 'Research finding',
  EXPERT_OPINION: 'Expert opinion',
  ESTIMATE: 'Estimate',
  EXAMPLE: 'Example',
  RISK: 'Risk',
  OPPORTUNITY: 'Opportunity',
  OTHER: 'Other',
};

export const SOURCE_TYPE_OPTIONS = [
  'Academic papers',
  'Government & official data',
  'Industry reports',
  'News & journalism',
  'Company reports',
  'Technical documentation',
  'Expert blogs & analysis',
  'Community discussions',
];

export const TIME_PERIOD_OPTIONS = [
  'Any time',
  'Last 24 hours',
  'Last week',
  'Last month',
  'Last 6 months',
  'Last year',
  'Last 5 years',
];

export const GEOGRAPHY_SUGGESTIONS = [
  'Global',
  'United States',
  'European Union',
  'United Kingdom',
  'India',
  'Canada',
  'Australia',
  'Japan',
  'Southeast Asia',
  'Africa',
];

export const EXAMPLE_QUERIES = [
  'What are the economic and environmental trade-offs of offshore wind farms in the North Sea?',
  'How is AI regulation developing in the EU and the US, and where do the two approaches conflict?',
  'Does a four-day work week improve productivity? What does recent evidence show?',
  'Compare solid-state and sodium-ion batteries for grid-scale energy storage.',
  'How has remote work changed city-centre economies since 2020?',
  'What are the documented risks of GLP-1 weight-loss drugs, and how strong is the evidence?',
];

export const LANDING_STAGES = STAGES;
