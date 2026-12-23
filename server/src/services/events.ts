import { EventEmitter } from 'node:events';

export interface ResearchStats {
  sourcesDiscovered: number;
  sourcesRead: number;
  queriesRun: number;
  queriesFailed: number;
  findings: number;
}

export interface ActivityPayload {
  id: string;
  projectId: string;
  type: string;
  stage: string | null;
  stageIndex: number | null;
  message: string;
  data: unknown;
  createdAt: string;
}

export type ResearchEvent =
  | {
      type: 'status';
      status: string;
      stage: string | null;
      stageIndex: number;
      stageTotal: number;
      error: string | null;
      stats: ResearchStats;
    }
  | { type: 'activity'; activity: ActivityPayload; stats: ResearchStats }
  | { type: 'done'; status: 'COMPLETED' | 'FAILED'; error?: string; stats: ResearchStats };

class ResearchBus {
  private emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(1000);
  }

  publish(projectId: string, event: ResearchEvent): void {
    this.emitter.emit(this.channel(projectId), event);
  }

  subscribe(projectId: string, listener: (event: ResearchEvent) => void): () => void {
    const channel = this.channel(projectId);
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  private channel(projectId: string): string {
    return `research:${projectId}`;
  }
}

export const researchBus = new ResearchBus();
