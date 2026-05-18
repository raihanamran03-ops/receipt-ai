import { NextRequest, NextResponse } from "next/server";
import { extractReceiptWithClaude } from "@/lib/extract";
import type { ExtractResponse } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60; // seconds — vision calls can take 15-30s

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB hard cap

export async function POST(req: NextRequest): Promise<NextResponse<ExtractResponse>> {
  try {
    const form = await req.formData();
    const file = form.get("receipt");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No file uploaded. Use the field name 'receipt'." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Unsupported file type: ${file.type || "unknown"}. Use JPEG, PNG, GIF, or WebP.`,
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          error: `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is 10 MB.`,
        },
        { status: 400 }
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuf).toString("base64");

    // Normalize the media type (image/jpg is not a real MIME type)
    const mediaType =
      file.type === "image/jpg"
        ? "image/jpeg"
        : (file.type as "image/jpeg" | "image/png" | "image/gif" | "image/webp");

    const { data, meta } = await extractReceiptWithClaude({
      imageBase64: base64,
      mediaType,
    });

    return NextResponse.json({ ok: true, data, meta });
  } catch (err: any) {
    // Surface a useful message but never leak the API key or stack trace.
    console.error("[extract] failed:", err);
    const message =
      err?.error?.message ||
      err?.message ||
      "Extraction failed. Please try again.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 }
    );
  }
}
