import type { ProjectStatus } from '@prisma/client';

export const STAGE_TOTAL = 11;

export interface StageDefinition {
  index: number;
  key: string;
  label: string;
  short: string;
  description: string;
  status: ProjectStatus;
}

/** The real stages of the research engine. The client mirrors this list for the stepper. */
export const STAGES: StageDefinition[] = [
  {
    index: 1,
    key: 'question',
    label: 'Analysing the research question',
    short: 'Question',
    description: 'Reading the topic, objective and scope.',
    status: 'PLANNING',
  },
  {
    index: 2,
    key: 'plan',
    label: 'Creating research plan',
    short: 'Plan',
    description: 'Setting objectives, subtopics and research questions.',
    status: 'PLANNING',
  },
  {
    index: 3,
    key: 'queries',
    label: 'Generating search queries',
    short: 'Queries',
    description: 'Writing focused web searches for each subtopic.',
    status: 'PLANNING',
  },
  {
    index: 4,
    key: 'search',
    label: 'Searching the web',
    short: 'Search',
    description: 'Running searches through the configured search provider.',
    status: 'SEARCHING',
  },
  {
    index: 5,
    key: 'read',
    label: 'Reading webpages',
    short: 'Read',
    description: 'Fetching pages and documents and extracting their text.',
    status: 'READING',
  },
  {
    index: 6,
    key: 'extract',
    label: 'Extracting information',
    short: 'Extract',
    description: 'Pulling out findings, quotes and data with source links.',
    status: 'EXTRACTING',
  },
  {
    index: 7,
    key: 'verify',
    label: 'Verifying claims',
    short: 'Verify',
    description: 'Checking claims for support, conflicts, bias and missing evidence.',
    status: 'VERIFYING',
  },
  {
    index: 8,
    key: 'additional',
    label: 'Conducting additional research',
    short: 'Follow-up',
    description: 'Searching for independent evidence on weak or conflicting claims.',
    status: 'VERIFYING',
  },
  {
    index: 9,
    key: 'gaps',
    label: 'Identifying research gaps',
    short: 'Gaps',
    description: 'Finding unanswered questions and filling them with follow-up research.',
    status: 'FOLLOW_UP',
  },
  {
    index: 10,
    key: 'analyse',
    label: 'Analysing findings',
    short: 'Analysis',
    description: 'Looking for patterns, trends, contradictions and insights.',
    status: 'ANALYSING',
  },
  {
    index: 11,
    key: 'write',
    label: 'Writing final report',
    short: 'Report',
    description: 'Writing the report with inline citations.',
    status: 'WRITING',
  },
];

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

export function isActiveStatus(status: ProjectStatus | string): boolean {
  return (ACTIVE_STATUSES as string[]).includes(status);
}
