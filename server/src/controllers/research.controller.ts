import type { Request, Response } from 'express';
import { isActiveStatus } from '../agents/stages';
import { researchBus } from '../services/events';
import * as researchService from '../services/research.service';
import { UnauthorizedError } from '../utils/errors';

function userId(req: Request): string {
  if (!req.user) throw new UnauthorizedError('Sign in to continue.');
  return req.user.id;
}

function idParam(req: Request): string {
  return String(req.params.id);
}

function sendEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export const researchController = {
  async create(req: Request, res: Response): Promise<void> {
    const project = await researchService.createResearch(userId(req), req.body as researchService.CreateResearchInput);
    res.status(201).json({ project });
  },

  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as { search?: string; saved?: 'true' | 'false'; limit?: number };
    const items = await researchService.listProjects(userId(req), {
      search: query.search,
      savedOnly: query.saved === 'true',
      limit: query.limit,
    });
    res.json({ items });
  },

  async overview(req: Request, res: Response): Promise<void> {
    res.json(await researchService.getOverview(userId(req)));
  },

  async detail(req: Request, res: Response): Promise<void> {
    res.json(await researchService.getProjectDetail(userId(req), idParam(req)));
  },

  async rename(req: Request, res: Response): Promise<void> {
    const project = await researchService.renameProject(userId(req), idParam(req), (req.body as { title: string }).title);
    res.json({ project });
  },

  async remove(req: Request, res: Response): Promise<void> {
    await researchService.deleteProject(userId(req), idParam(req));
    res.status(204).end();
  },

  async status(req: Request, res: Response): Promise<void> {
    res.json(await researchService.getStatus(userId(req), idParam(req)));
  },

  async activity(req: Request, res: Response): Promise<void> {
    res.json(await researchService.getActivityLog(userId(req), idParam(req)));
  },

  async report(req: Request, res: Response): Promise<void> {
    res.json(await researchService.getReportBundle(userId(req), idParam(req)));
  },

  async save(req: Request, res: Response): Promise<void> {
    res.json(await researchService.setSaved(userId(req), idParam(req), true));
  },

  async unsave(req: Request, res: Response): Promise<void> {
    res.json(await researchService.setSaved(userId(req), idParam(req), false));
  },

  async export(req: Request, res: Response): Promise<void> {
    const { format } = req.body as { format: string };
    const file = await researchService.exportResearch(userId(req), idParam(req), format);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.content);
  },

  /**
   * Server-Sent Events stream for one research project.
   * Replays a snapshot, then forwards every real backend event until the run ends.
   */
  async stream(req: Request, res: Response): Promise<void> {
    const uid = userId(req);
    const projectId = idParam(req);

    // Ownership check + snapshot (throws before any header is sent).
    const snapshot = await researchService.getStreamSnapshot(uid, projectId);
    let closed = false;

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(': connected\n\n');
    sendEvent(res, 'snapshot', snapshot);

    if (!isActiveStatus(snapshot.status)) {
      sendEvent(res, 'done', { status: snapshot.status, error: snapshot.error ?? undefined, stats: snapshot.stats });
      res.end();
      return;
    }

    const cleanup = (): void => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
    };

    const finish = (payload: { status: string; error?: string; stats: unknown }): void => {
      cleanup();
      sendEvent(res, 'done', payload);
      res.end();
    };

    const unsubscribe = researchBus.subscribe(projectId, (event) => {
      if (closed) return;
      try {
        if (event.type === 'activity') sendEvent(res, 'activity', { activity: event.activity, stats: event.stats });
        else if (event.type === 'status') sendEvent(res, 'status', event);
        else if (event.type === 'done') finish({ status: event.status, error: event.error, stats: event.stats });
      } catch {
        cleanup();
      }
    });

    const heartbeat = setInterval(() => {
      if (closed) return;
      try {
        res.write(': ping\n\n');
      } catch {
        cleanup();
      }
    }, 20000);

    req.on('close', cleanup);

    // Close the race where the run finished between the snapshot and the subscription.
    try {
      const latest = await researchService.getStreamSnapshot(uid, projectId);
      if (!closed && !isActiveStatus(latest.status)) {
        finish({ status: latest.status, error: latest.error ?? undefined, stats: latest.stats });
      }
    } catch {
      cleanup();
      try {
        res.end();
      } catch {
        // ignore
      }
    }
  },
};
