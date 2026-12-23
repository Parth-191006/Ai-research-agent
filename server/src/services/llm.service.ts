import type { ZodType, ZodTypeDef } from 'zod';
import { env } from '../config/env';
import { ConfigurationError, ExternalServiceError, errorMessage } from '../utils/errors';
import { sleep } from '../utils/async';
import { extractJson } from '../utils/json';

export interface LLMUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export function emptyUsage(): LLMUsage {
  return { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
}

export function addUsage(target: LLMUsage, usage: Partial<LLMUsage> | null | undefined): LLMUsage {
  if (!usage) return target;
  const prompt = usage.promptTokens ?? 0;
  const completion = usage.completionTokens ?? 0;
  target.promptTokens += prompt;
  target.completionTokens += completion;
  target.totalTokens += usage.totalTokens ?? prompt + completion;
  return target;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface ToolDefinition {
  type: 'function';
  function: { name: string; description: string; parameters: Record<string, unknown> };
}

interface ProviderMessage {
  role?: string;
  content?: string | null;
  tool_calls?: ToolCall[];
}

interface CompletionResult {
  message: ProviderMessage;
  usage: LLMUsage;
  finishReason: string | null;
}

export interface ToolLoopResult {
  final: string | null;
  toolCalls: { name: string; args: Record<string, unknown>; result: unknown }[];
  usage: LLMUsage;
  stopped: boolean;
}

function extractProviderError(text: string): string {
  try {
    const data = JSON.parse(text) as { error?: { message?: string } | string; message?: string; detail?: string };
    if (typeof data?.error === 'string') return data.error;
    if (data?.error?.message) return data.error.message;
    if (data?.message) return data.message;
    if (data?.detail) return data.detail;
  } catch {
    // fall through to raw text
  }
  return (text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
}

function parseToolArgs(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * Thin client for OpenAI-compatible chat completion APIs.
 * Supports plain chat, validated JSON output and a bounded tool-calling loop.
 */
export class LLMService {
  get isConfigured(): boolean {
    return Boolean(env.llm.apiKey);
  }

  get model(): string {
    return env.llm.model;
  }

  assertConfigured(): void {
    if (!this.isConfigured) {
      throw new ConfigurationError(
        'The AI provider is not configured. Set LLM_API_KEY (and LLM_BASE_URL / LLM_MODEL if needed) on the server.',
      );
    }
  }

  private buildBody(messages: ChatMessage[], opts: { json?: boolean; tools?: ToolDefinition[] }): Record<string, unknown> {
    const body: Record<string, unknown> = { model: env.llm.model, messages };
    if (opts.json) body.response_format = { type: 'json_object' };
    if (opts.tools && opts.tools.length > 0) {
      body.tools = opts.tools;
      body.tool_choice = 'auto';
    }
    if (env.llm.temperature !== undefined) body.temperature = env.llm.temperature;
    if (env.llm.maxTokens !== undefined) body.max_tokens = env.llm.maxTokens;
    return body;
  }

  private async request(body: Record<string, unknown>): Promise<CompletionResult> {
    if (!this.isConfigured) {
      throw new ConfigurationError('The AI provider is not configured. Set LLM_API_KEY on the server.');
    }

    const url = `${env.llm.baseUrl}/chat/completions`;
    let payload: Record<string, unknown> = { ...body };
    let lastNetworkError = '';
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.llm.apiKey}`,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(env.llm.timeoutMs),
        });
      } catch (err) {
        lastNetworkError = errorMessage(err);
        if (attempt < maxAttempts) {
          await sleep(800 * attempt);
          continue;
        }
        break;
      }

      const text = await res.text().catch(() => '');

      if (res.ok) {
        let data: {
          choices?: { message?: ProviderMessage; finish_reason?: string | null }[];
          usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        };
        try {
          data = JSON.parse(text);
        } catch {
          throw new ExternalServiceError('The AI provider returned a response that is not JSON.', 502, 'LLM_BAD_RESPONSE');
        }
        const choice = data?.choices?.[0];
        if (!choice?.message) {
          throw new ExternalServiceError('The AI provider returned an empty response.', 502, 'LLM_BAD_RESPONSE');
        }
        return {
          message: {
            role: choice.message.role,
            content: typeof choice.message.content === 'string' ? choice.message.content : null,
            tool_calls: Array.isArray(choice.message.tool_calls) ? choice.message.tool_calls : undefined,
          },
          usage: {
            promptTokens: Number(data.usage?.prompt_tokens ?? 0),
            completionTokens: Number(data.usage?.completion_tokens ?? 0),
            totalTokens: Number(data.usage?.total_tokens ?? 0),
          },
          finishReason: choice.finish_reason ?? null,
        };
      }

      const providerMessage = extractProviderError(text) || `HTTP ${res.status}`;
      const retryable = [408, 409, 429, 500, 502, 503, 504, 529].includes(res.status);

      // Some compatible providers do not support JSON mode. Retry once without it.
      if (res.status === 400 && payload.response_format) {
        const next = { ...payload };
        delete next.response_format;
        payload = next;
        attempt -= 1;
        continue;
      }
      if (res.status === 400 && Array.isArray(payload.tools)) {
        throw new ExternalServiceError(`The AI provider rejected tool calling: ${providerMessage}`, 502, 'TOOLS_UNSUPPORTED');
      }
      if (res.status === 401 || res.status === 403) {
        throw new ConfigurationError(`The AI provider rejected the API key: ${providerMessage}`);
      }
      if (retryable && attempt < maxAttempts) {
        await sleep(800 * attempt * attempt);
        continue;
      }
      throw new ExternalServiceError(`AI provider error: ${providerMessage}`, 502, 'LLM_ERROR');
    }

    throw new ExternalServiceError(`Could not reach the AI provider: ${lastNetworkError || 'network error'}`, 502, 'LLM_UNREACHABLE');
  }

  async chat(messages: ChatMessage[], opts: { json?: boolean } = {}): Promise<{ content: string; usage: LLMUsage }> {
    const result = await this.request(this.buildBody(messages, opts));
    return { content: result.message.content ?? '', usage: result.usage };
  }

  /**
   * Request JSON, parse it, validate it with Zod, and ask the model to repair
   * the answer once if parsing or validation fails.
   */
  async chatJSON<T>(
    messages: ChatMessage[],
    schema: ZodType<T, ZodTypeDef, unknown>,
    opts: { maxAttempts?: number } = {},
  ): Promise<{ data: T; usage: LLMUsage }> {
    const maxAttempts = Math.max(1, opts.maxAttempts ?? 2);
    const transcript: ChatMessage[] = [...messages];
    const usage = emptyUsage();
    let lastError = '';

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const { content, usage: callUsage } = await this.chat(transcript, { json: true });
      addUsage(usage, callUsage);
      const parsed = extractJson(content);
      if (parsed.ok) {
        const result = schema.safeParse(parsed.value);
        if (result.success) return { data: result.data, usage };
        lastError = result.error.issues
          .slice(0, 6)
          .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
          .join('; ');
      } else {
        lastError = parsed.error;
      }
      transcript.push({ role: 'assistant', content: content.slice(0, 6000) });
      transcript.push({
        role: 'user',
        content: `Your previous response could not be used: ${lastError}. Return ONLY a corrected JSON object that matches the requested shape. No markdown fences and no commentary.`,
      });
    }

    throw new ExternalServiceError(
      `The AI returned an invalid response after ${maxAttempts} attempts (${lastError}).`,
      502,
      'LLM_INVALID_OUTPUT',
    );
  }

  /**
   * Bounded tool/function-calling loop. The model may call tools and receives
   * their JSON results until it answers without a tool call or the limits are hit.
   */
  async chatWithTools(params: {
    messages: ChatMessage[];
    tools: ToolDefinition[];
    executeTool: (name: string, args: Record<string, unknown>) => Promise<unknown>;
    maxIterations?: number;
    maxToolCalls?: number;
  }): Promise<ToolLoopResult> {
    const transcript: ChatMessage[] = [...params.messages];
    const recorded: ToolLoopResult['toolCalls'] = [];
    const usage = emptyUsage();
    const maxIterations = Math.max(1, params.maxIterations ?? 6);
    const maxToolCalls = Math.max(1, params.maxToolCalls ?? 4);

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      const res = await this.request(this.buildBody(transcript, { tools: params.tools }));
      addUsage(usage, res.usage);
      const toolCalls = res.message.tool_calls ?? [];

      if (toolCalls.length === 0) {
        return { final: res.message.content ?? '', toolCalls: recorded, usage, stopped: false };
      }

      transcript.push({ role: 'assistant', content: res.message.content ?? null, tool_calls: toolCalls });

      for (const call of toolCalls) {
        const name = call.function?.name ?? '';
        const args = parseToolArgs(call.function?.arguments);
        if (recorded.length >= maxToolCalls) {
          transcript.push({
            role: 'tool',
            tool_call_id: call.id,
            content: JSON.stringify({ error: 'Tool budget reached. Stop calling tools and give your final answer.' }),
          });
          continue;
        }
        let result: unknown;
        try {
          result = await params.executeTool(name, args);
        } catch (err) {
          result = { error: errorMessage(err) };
        }
        recorded.push({ name, args, result });
        transcript.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(result ?? null).slice(0, 16000),
        });
      }
    }

    return { final: null, toolCalls: recorded, usage, stopped: true };
  }
}
