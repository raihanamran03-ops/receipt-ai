import Anthropic from "@anthropic-ai/sdk";
import type { ReceiptFields, ExtractionMetadata } from "./types";

/**
 * The prompt asks the model to return a single JSON object.
 *
 * Design notes:
 *  - We give the model an explicit schema with strict rules per field.
 *  - We force ISO formats (date / currency) so the form is consistent regardless
 *    of the receipt's locale.
 *  - We allow null for any field the model can't read confidently — better to
 *    return null than hallucinate. This is enforced again on parse below.
 *  - We ask for a confidence rating + notes so the UI can surface uncertainty.
 *  - The image is placed BEFORE the text per Anthropic's vision best practices.
 */
const SYSTEM_PROMPT = `You are a precise receipt-parsing assistant. Your only job is to look at an uploaded receipt image and return a single JSON object that matches the schema below.

OUTPUT SCHEMA (return EXACTLY this structure, nothing else):
{
  "merchant": string | null,    // Business / store name as printed. Strip legal suffixes like "SDN BHD", "LLC", "Inc." only if they make the name awkward. Otherwise keep as printed.
  "date": string | null,        // ISO 8601 date "YYYY-MM-DD". Convert from any printed format (DD/MM/YYYY, MM-DD-YY, "17 May 2026", etc.). If only month/year is visible, return null.
  "total": number | null,       // Final amount paid by the customer (after tax, after discounts, after tip if shown). Number only, no currency symbol, no thousand separators. Use a decimal point.
  "currency": string | null,    // ISO 4217 three-letter code (MYR, USD, EUR, SGD, GBP, JPY, etc.). Infer from currency symbol or context if not explicitly stated.
  "confidence": "high" | "medium" | "low",  // Your overall confidence in the extraction.
  "notes": string | null        // ONE short sentence (max 20 words) explaining anything ambiguous, blurry, or noteworthy. Null if extraction was clean.
}

CRITICAL RULES:
1. Return ONLY the JSON object. No markdown, no code fences, no preamble, no explanation.
2. Never fabricate values. If a field is unreadable or absent, set it to null.
3. The "total" is the FINAL amount, not subtotal, not tax line.
4. If the image is not a receipt, return all-null fields with confidence "low" and a note saying so.`;

interface ExtractParams {
  imageBase64: string;
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp";
}

interface ExtractResult {
  data: ReceiptFields;
  meta: ExtractionMetadata;
}

export async function extractReceiptWithClaude({
  imageBase64,
  mediaType,
}: ExtractParams): Promise<ExtractResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to your .env.local file."
    );
  }

  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL || "claude-opus-4-7";

  const response = await client.messages.create({
    model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType,
              data: imageBase64,
            },
          },
          {
            type: "text",
            text: "Extract the receipt fields and return the JSON object as specified.",
          },
        ],
      },
    ],
  });

  // Concatenate any text blocks the model returned
  const rawText = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("")
    .trim();

  const parsed = safeParseJson(rawText);

  // Validate + coerce. Anything unexpected becomes null.
  const data: ReceiptFields = {
    merchant: typeof parsed?.merchant === "string" && parsed.merchant.trim()
      ? parsed.merchant.trim()
      : null,
    date: isValidIsoDate(parsed?.date) ? parsed.date : null,
    total: isFiniteNumber(parsed?.total) ? Number(parsed.total) : null,
    currency: isValidCurrency(parsed?.currency)
      ? String(parsed.currency).toUpperCase()
      : null,
  };

  const meta: ExtractionMetadata = {
    confidence:
      parsed?.confidence === "high" ||
      parsed?.confidence === "medium" ||
      parsed?.confidence === "low"
        ? parsed.confidence
        : "low",
    notes:
      typeof parsed?.notes === "string" && parsed.notes.trim()
        ? parsed.notes.trim()
        : null,
    rawModelOutput: rawText,
  };

  return { data, meta };
}

/**
 * The model is instructed to return raw JSON, but if it ever wraps the output
 * in ```json fences or adds stray prose, this helper extracts the JSON object
 * anyway.
 */
function safeParseJson(text: string): any {
  if (!text) return null;

  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch {
    // fall through
  }

  // Strip markdown code fences if present
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced && fenced[1]) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      // fall through
    }
  }

  // Last resort: find the first { ... } block by brace balancing
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) {
        const candidate = text.slice(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function isFiniteNumber(v: unknown): boolean {
  return typeof v === "number" && Number.isFinite(v);
}

function isValidIsoDate(v: unknown): v is string {
  if (typeof v !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime());
}

function isValidCurrency(v: unknown): v is string {
  return typeof v === "string" && /^[A-Za-z]{3}$/.test(v);
}
