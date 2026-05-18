import { NextRequest, NextResponse } from "next/server";
import type { SubmitPayload, SubmitResponse } from "@/lib/types";

export const runtime = "nodejs";

// In-memory store. Per spec: "saving to a database is optional, in-memory or
// local storage is fine". On serverless platforms like Vercel this resets per
// cold start — that's acceptable for the assessment, and the form on the
// frontend also persists submissions in the browser session for the user.
const submissions: Array<SubmitPayload & { id: string; submittedAt: string }> = [];

export async function POST(req: NextRequest): Promise<NextResponse<SubmitResponse>> {
  try {
    const body = (await req.json()) as Partial<SubmitPayload>;

    // Validate
    const errors: string[] = [];
    if (!body.merchant || typeof body.merchant !== "string" || !body.merchant.trim()) {
      errors.push("merchant is required");
    }
    if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      errors.push("date must be in YYYY-MM-DD format");
    }
    if (
      body.total === undefined ||
      body.total === null ||
      typeof body.total !== "number" ||
      !Number.isFinite(body.total) ||
      body.total < 0
    ) {
      errors.push("total must be a non-negative number");
    }
    if (!body.currency || !/^[A-Za-z]{3}$/.test(body.currency)) {
      errors.push("currency must be a 3-letter ISO code");
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { ok: false, error: errors.join("; ") },
        { status: 400 }
      );
    }

    const record = {
      id: cryptoRandomId(),
      submittedAt: new Date().toISOString(),
      merchant: body.merchant!.trim(),
      date: body.date!,
      total: Number(body.total),
      currency: body.currency!.toUpperCase(),
    };

    submissions.push(record);
    // Keep memory bounded
    if (submissions.length > 100) submissions.splice(0, submissions.length - 100);

    return NextResponse.json({
      ok: true,
      id: record.id,
      submittedAt: record.submittedAt,
    });
  } catch (err: any) {
    console.error("[submit] failed:", err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Submission failed." },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Tiny helper for debugging — returns count of in-memory submissions.
  return NextResponse.json({ ok: true, count: submissions.length });
}

function cryptoRandomId(): string {
  // crypto.randomUUID is available in Node 18+
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
