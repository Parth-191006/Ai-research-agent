-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "ResearchDepth" AS ENUM ('QUICK', 'STANDARD', 'DEEP');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('PENDING', 'PLANNING', 'SEARCHING', 'READING', 'EXTRACTING', 'VERIFYING', 'FOLLOW_UP', 'ANALYSING', 'WRITING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "QueryStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "SourceStatus" AS ENUM ('DISCOVERED', 'FETCHED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'SUPPORTED', 'SINGLE_SOURCE', 'CONFLICTING', 'OUTDATED', 'UNSUPPORTED', 'POTENTIALLY_BIASED');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('STAGE', 'PLAN', 'QUERY', 'SOURCE', 'READ', 'EXTRACT', 'VERIFY', 'GAP', 'ANALYSIS', 'INFO', 'WARNING', 'ERROR', 'STATUS');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchProject" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleIsCustom" BOOLEAN NOT NULL DEFAULT false,
    "question" TEXT NOT NULL,
    "description" TEXT,
    "depth" "ResearchDepth" NOT NULL DEFAULT 'STANDARD',
    "geographicScope" TEXT,
    "timePeriod" TEXT,
    "sourceTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "instructions" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'PENDING',
    "stage" TEXT,
    "stageIndex" INTEGER NOT NULL DEFAULT 0,
    "stageTotal" INTEGER NOT NULL DEFAULT 11,
    "error" TEXT,
    "llmCalls" INTEGER NOT NULL DEFAULT 0,
    "tokensUsed" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchProject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchPlan" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "objectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "subtopics" JSONB NOT NULL DEFAULT '[]',
    "researchQuestions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "searchQueries" JSONB NOT NULL DEFAULT '[]',
    "expectedInformation" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "priorities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchQuery" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "purpose" TEXT,
    "round" INTEGER NOT NULL DEFAULT 0,
    "origin" TEXT NOT NULL DEFAULT 'plan',
    "priority" INTEGER NOT NULL DEFAULT 3,
    "status" "QueryStatus" NOT NULL DEFAULT 'PENDING',
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ResearchQuery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchSource" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "canonicalUrl" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "description" TEXT,
    "publishedAt" TEXT,
    "provider" TEXT,
    "relevanceScore" DOUBLE PRECISION,
    "query" TEXT,
    "round" INTEGER NOT NULL DEFAULT 0,
    "status" "SourceStatus" NOT NULL DEFAULT 'DISCOVERED',
    "isPdf" BOOLEAN NOT NULL DEFAULT false,
    "content" TEXT,
    "contentChars" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "fetchedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchFinding" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "sourceId" TEXT,
    "claim" TEXT NOT NULL,
    "detail" TEXT,
    "quote" TEXT,
    "category" TEXT NOT NULL DEFAULT 'FACT',
    "importance" INTEGER NOT NULL DEFAULT 3,
    "confidence" INTEGER NOT NULL DEFAULT 3,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "verificationNote" TEXT,
    "round" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchReport" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "contentMarkdown" TEXT NOT NULL,
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "citationCount" INTEGER NOT NULL DEFAULT 0,
    "references" JSONB NOT NULL DEFAULT '[]',
    "analysis" JSONB,
    "verification" JSONB,
    "model" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchActivity" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL DEFAULT 'INFO',
    "stage" TEXT,
    "stageIndex" INTEGER,
    "message" TEXT NOT NULL,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearchActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "ResearchProject_userId_updatedAt_idx" ON "ResearchProject"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "ResearchProject_userId_status_idx" ON "ResearchProject"("userId", "status");

-- CreateIndex
CREATE INDEX "ResearchProject_status_idx" ON "ResearchProject"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchPlan_projectId_key" ON "ResearchPlan"("projectId");

-- CreateIndex
CREATE INDEX "ResearchQuery_projectId_round_idx" ON "ResearchQuery"("projectId", "round");

-- CreateIndex
CREATE INDEX "ResearchQuery_projectId_createdAt_idx" ON "ResearchQuery"("projectId", "createdAt");

-- CreateIndex
CREATE INDEX "ResearchSource_projectId_status_idx" ON "ResearchSource"("projectId", "status");

-- CreateIndex
CREATE INDEX "ResearchSource_projectId_createdAt_idx" ON "ResearchSource"("projectId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchSource_projectId_canonicalUrl_key" ON "ResearchSource"("projectId", "canonicalUrl");

-- CreateIndex
CREATE INDEX "ResearchFinding_projectId_idx" ON "ResearchFinding"("projectId");

-- CreateIndex
CREATE INDEX "ResearchFinding_sourceId_idx" ON "ResearchFinding"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchReport_projectId_key" ON "ResearchReport"("projectId");

-- CreateIndex
CREATE INDEX "ResearchReport_projectId_idx" ON "ResearchReport"("projectId");

-- CreateIndex
CREATE INDEX "ResearchActivity_projectId_createdAt_idx" ON "ResearchActivity"("projectId", "createdAt");

-- CreateIndex
CREATE INDEX "SavedReport_userId_idx" ON "SavedReport"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedReport_userId_reportId_key" ON "SavedReport"("userId", "reportId");

-- AddForeignKey
ALTER TABLE "ResearchProject" ADD CONSTRAINT "ResearchProject_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchPlan" ADD CONSTRAINT "ResearchPlan_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ResearchProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchQuery" ADD CONSTRAINT "ResearchQuery_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ResearchProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchSource" ADD CONSTRAINT "ResearchSource_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ResearchProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchFinding" ADD CONSTRAINT "ResearchFinding_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ResearchProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchFinding" ADD CONSTRAINT "ResearchFinding_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "ResearchSource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchReport" ADD CONSTRAINT "ResearchReport_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ResearchProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchActivity" ADD CONSTRAINT "ResearchActivity_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ResearchProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedReport" ADD CONSTRAINT "SavedReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedReport" ADD CONSTRAINT "SavedReport_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "ResearchReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

