import { useEffect, useRef } from 'react';
import { apiUrl, authHeaders } from '../services/api';
import type { StreamEvent } from '../types';

function parseBlock(block: string): { event: string; data: unknown } | null {
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of block.split('\n')) {
    if (line.startsWith(':')) continue;
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
  }
  if (dataLines.length === 0) return null;
  try {
    return { event, data: JSON.parse(dataLines.join('\n')) };
  } catch {
    return null;
  }
}

const KNOWN_EVENTS = ['snapshot', 'status', 'activity', 'done'];

/**
 * Subscribe to the backend Server-Sent Events stream for a research project.
 * Uses fetch + ReadableStream so the JWT can travel in the Authorization header.
 * Reconnects with a short backoff if the stream drops while the run is active.
 */
export function useResearchStream(
  projectId: string | undefined,
  opts: { enabled: boolean; onEvent: (event: StreamEvent) => void },
): void {
  const handlerRef = useRef(opts.onEvent);
  handlerRef.current = opts.onEvent;
  const enabled = opts.enabled && Boolean(projectId);

  useEffect(() => {
    if (!enabled || !projectId) return;

    const controller = new AbortController();
    let stopped = false;
    let attempts = 0;
    let retryTimer: number | undefined;

    const scheduleRetry = () => {
      if (stopped) return;
      attempts += 1;
      retryTimer = window.setTimeout(() => void connect(), Math.min(1000 * attempts, 5000));
    };

    const connect = async (): Promise<void> => {
      try {
        const res = await fetch(apiUrl(`/api/research/${projectId}/stream`), {
          headers: { Accept: 'text/event-stream', ...authHeaders() },
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error(`Stream unavailable (${res.status})`);

        attempts = 0;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          let boundary = buffer.indexOf('\n\n');
          while (boundary !== -1) {
            const block = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            const parsed = parseBlock(block);
            if (parsed && KNOWN_EVENTS.includes(parsed.event)) {
              handlerRef.current({ type: parsed.event, data: parsed.data } as StreamEvent);
            }
            boundary = buffer.indexOf('\n\n');
          }
        }
        // The server closed the stream. If the run is still active, reconnect.
        scheduleRetry();
      } catch {
        if (stopped || controller.signal.aborted) return;
        scheduleRetry();
      }
    };

    void connect();
    return () => {
      stopped = true;
      controller.abort();
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [enabled, projectId]);
}
