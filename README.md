# Ledger — AI Receipt Parser

> **TP Malaysia · AI Intern Assessment**
> Upload a receipt → Claude extracts the fields → you review, edit, and submit.

A small but production-grade web app that turns a photo of a paper receipt
into clean, structured data using the [Claude Opus 4.7](https://www.anthropic.com/news/claude-opus-4-7)
vision API. Built with Next.js 14, TypeScript, and Tailwind.

---

## ✦ Live demo

If a live URL is included in the submission email, that's the Vercel
deployment. Otherwise run it locally — it takes about 90 seconds (see below).

A 1-2 minute video walkthrough is included separately in the submission email.

---

## ✦ Features

- **Drag & drop, browse, or paste** an image of any receipt (JPEG / PNG / GIF / WebP, up to 10 MB).
- **Claude Opus 4.7 vision** reads the image and returns a strict JSON
  payload — merchant, date (ISO), total, and ISO 4217 currency.
- **Editable form** with per-field validation, inferred-vs-manual markers, and
  a confidence pill from the model.
- **Submission flow** persists records to an in-memory store on the server (per
  the spec) and to a session-scoped list on the client so the user sees what
  they've submitted.
- **Graceful failure**: bad image, wrong file type, network error, model
  hiccup — every path has a real UI state with a retry button.
- **Server-side API key**: the Anthropic key never reaches the browser. It
  lives in `ANTHROPIC_API_KEY` and is only used inside the `/api/extract`
  route handler.
- **Production polish**: tabular figures, paper-grain texture, reduced-motion
  support, focus rings, keyboard accessible end-to-end.

---

## ✦ Run it locally

**Prerequisites**: Node.js 18.17+ and an Anthropic API key.

```bash
# 1. Install
npm install

# 2. Add your API key
cp .env.example .env.local
# then edit .env.local and paste your key

# 3. Run
npm run dev
```

Open <http://localhost:3000>.

---

## ✦ Deploy on Vercel

```bash
# Option A — via the Vercel CLI
npm i -g vercel
vercel

# Option B — push to a GitHub repo and import it at vercel.com/new
```

Set `ANTHROPIC_API_KEY` in the Vercel project's
**Settings → Environment Variables** before the first deploy. No other config
is required — the `/api/extract` route runs on the Node.js runtime and uses
the default 60s timeout.

---

## ✦ Architecture

```
┌─────────────────────────┐         ┌──────────────────────────┐
│  Browser (Next.js page) │         │  /api/extract (Node)     │
│  • drag & drop          │ ──POST──▶  • validates upload      │
│  • image preview        │  multi- │  • base64 encodes        │
│  • editable form        │  part   │  • calls Claude vision   │
│  • submission log       │         │  • parses + coerces JSON │
└─────────────────────────┘         └──────────┬───────────────┘
                                               │
                                               ▼
                                    ┌──────────────────────┐
                                    │  Anthropic Messages  │
                                    │  API · Opus 4.7      │
                                    └──────────────────────┘
```

| Path                     | Purpose                                                              |
| ------------------------ | -------------------------------------------------------------------- |
| `app/page.tsx`           | The single page UI — orchestrates state and components.              |
| `app/api/extract/route.ts` | Receives the multipart upload, validates, calls Claude, returns JSON. |
| `app/api/submit/route.ts`  | Validates submitted fields and stores them in an in-memory log.       |
| `lib/extract.ts`         | The Claude vision call + a defensive JSON parser.                     |
| `lib/types.ts`           | Shared TypeScript contracts between client and server.                |
| `components/`            | Uploader, ReceiptForm, ExtractingState, SubmissionsLog, Icons.        |

---

## ✦ The prompt

The full prompt is in [`lib/extract.ts`](./lib/extract.ts). The short version:

- A **system prompt** that gives Claude an explicit JSON schema, hard rules
  ("never fabricate values", "return ONLY the JSON object"), and field-level
  guidance (ISO 8601 dates, ISO 4217 currency, total = final amount).
- A **user message** with the image first, then a short text instruction.
  (Anthropic's vision guide recommends `image → text` ordering for best
  results.)
- The model also returns a `confidence` rating and an optional one-line
  `notes` field, both surfaced in the UI.

After the model returns, the JSON is parsed defensively — if it ever wraps
output in markdown fences or adds stray prose, a fallback brace-balancer
recovers the object. Every field is then type-checked and coerced; anything
that fails validation becomes `null` rather than a hallucinated value.

---

## ✦ Model

`claude-opus-4-7` — Anthropic's most capable model as of April 2026, and the
first Claude with high-resolution image support (up to 2576 px on the long
edge, ~3.75 MP). That extra resolution matters for receipts: thermal paper,
crumples, small print, and odd angles all benefit from finer detail.

Override via the `ANTHROPIC_MODEL` env var if you want to test against
`claude-sonnet-4-6` or `claude-haiku-4-5-20251001`.

---

## ✦ Design notes

The aesthetic is intentionally **not** the typical SaaS-purple-gradient look.
I went for an editorial / paper-ledger feel — warm cream background with a
subtle grain texture, Fraunces (a beautiful variable serif) for the display
type, DM Sans for body, JetBrains Mono for the metadata. The single accent
color is a warm orange (`#d94f2e`), used sparingly. The goal: feel like a
quiet, well-made tool, not an AI demo.

---

## ✦ Trade-offs and what I'd add with more time

- **In-memory submission store** resets on serverless cold starts. The spec
  explicitly allows this; for production I'd swap it for Vercel KV or
  Postgres in ~30 lines.
- **No image compression on the client.** For a 10 MB receipt this means a
  bigger upload than necessary. Worth adding a canvas-based downscale to
  ~2000 px on the long edge before posting.
- **No queue / rate limiting.** If this were public-facing I'd put the
  extract route behind a per-IP rate limit and a simple job queue so a
  burst of uploads doesn't fan out into N concurrent Claude calls.
- **No user accounts.** Out of scope per the spec.
- **Tests.** A few Vitest unit tests around `safeParseJson` and the field
  validators would be quick wins.

---

## ✦ License

Built as a job-application deliverable for Teleperformance Malaysia. Code is
mine; feel free to read it.
