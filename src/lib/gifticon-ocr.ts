export type GifticonOcrResult = {
  brand: string | null;
  title: string | null;
  expiresAt: string | null;
};

const MAX_TEXT_LENGTH = 80;

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (!text || /^(null|none|n\/a|unknown|없음|모름)$/i.test(text)) return null;
  return text.slice(0, MAX_TEXT_LENGTH);
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2099) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Normalizes Korean expiry date text (e.g. "2027.01.15", "2027년 1월 15일", "~2027/1/5") to YYYY-MM-DD. */
export function normalizeExpiryDate(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).normalize("NFKC");

  const korean = /(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(text);
  if (korean) {
    return toIsoDate(Number(korean[1]), Number(korean[2]), Number(korean[3]));
  }

  const separated = /(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})/.exec(text);
  if (separated) {
    return toIsoDate(Number(separated[1]), Number(separated[2]), Number(separated[3]));
  }

  const compact = /(?:^|\D)(\d{4})(\d{2})(\d{2})(?:\D|$)/.exec(text);
  if (compact) {
    return toIsoDate(Number(compact[1]), Number(compact[2]), Number(compact[3]));
  }

  // Two-digit years such as "27.01.15" or "27년 1월 15일".
  const shortYear = /(?:^|\D)(\d{2})\s*(?:년|[.\-/])\s*(\d{1,2})\s*(?:월|[.\-/])\s*(\d{1,2})/.exec(text);
  if (shortYear) {
    return toIsoDate(2000 + Number(shortYear[1]), Number(shortYear[2]), Number(shortYear[3]));
  }

  return null;
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const unfenced = text.replace(/```(?:json)?/gi, "");
  const start = unfenced.indexOf("{");
  if (start === -1) return null;
  const end = unfenced.lastIndexOf("}");
  const candidate = end > start ? unfenced.slice(start, end + 1) : unfenced.slice(start);

  try {
    const parsed: unknown = JSON.parse(candidate);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall through to partial extraction for truncated output.
  }

  const partial: Record<string, unknown> = {};
  for (const key of ["brand", "title", "expiresAt", "expires_at"]) {
    const match = new RegExp(`"${key}"\\s*:\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|null)`).exec(candidate);
    if (match) {
      partial[key] = match[1] !== undefined ? match[1].replace(/\\"/g, '"') : null;
    }
  }
  return Object.keys(partial).length > 0 ? partial : null;
}

function readModelText(output: unknown): { object: Record<string, unknown> | null; text: string } {
  if (typeof output === "string") {
    return { object: extractJsonObject(output), text: output };
  }
  if (!output || typeof output !== "object") {
    return { object: null, text: "" };
  }

  const record = output as Record<string, unknown>;
  if ("brand" in record || "title" in record || "expiresAt" in record || "expires_at" in record) {
    return { object: record, text: "" };
  }
  if (record.response !== undefined && record.response !== null) {
    const inner = readModelText(record.response);
    if (inner.object) return inner;
  }
  const choices = record.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const choice = choices[0] as { message?: { content?: unknown }; text?: unknown };
    const content = choice?.message?.content ?? choice?.text;
    if (typeof content === "string") {
      return { object: extractJsonObject(content), text: content };
    }
  }
  return { object: null, text: "" };
}

/**
 * Parses Workers AI output into gifticon fields. Returns null when nothing usable was found.
 */
export function parseGifticonOcr(output: unknown): GifticonOcrResult | null {
  const { object, text } = readModelText(output);
  if (!object) return null;

  const rawExpiry = object.expiresAt ?? object.expires_at;
  const result: GifticonOcrResult = {
    brand: cleanText(object.brand),
    title: cleanText(object.title),
    expiresAt: normalizeExpiryDate(rawExpiry) ?? (rawExpiry == null ? normalizeExpiryDate(text) : null)
  };

  if (!result.brand && !result.title && !result.expiresAt) return null;
  return result;
}
