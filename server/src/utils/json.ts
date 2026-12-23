/** Parse JSON from a model response that may include code fences or stray text. */
export function extractJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  const tryParse = (value: string): { ok: true; value: unknown } | null => {
    try {
      return { ok: true, value: JSON.parse(value) };
    } catch {
      return null;
    }
  };

  let cleaned = (text || '').trim();
  if (!cleaned) return { ok: false, error: 'Response was empty' };

  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) cleaned = fenced[1].trim();

  const direct = tryParse(cleaned);
  if (direct) return direct;

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    const sliced = tryParse(cleaned.slice(start, end + 1));
    if (sliced) return sliced;
  }
  return { ok: false, error: 'Response is not valid JSON' };
}

/** True when a value is a plain object (not null, not an array). */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
