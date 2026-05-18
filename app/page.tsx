"use client";

import { useEffect, useRef, useState } from "react";
import { Uploader } from "@/components/Uploader";
import { ExtractingState } from "@/components/ExtractingState";
import { ReceiptForm } from "@/components/ReceiptForm";
import { SubmissionsLog, type SubmissionRecord } from "@/components/SubmissionsLog";
import { AlertIcon, SparkleIcon } from "@/components/Icons";
import type { ReceiptFields, ExtractionMetadata } from "@/lib/types";

type Status =
  | { kind: "idle" }
  | { kind: "extracting" }
  | { kind: "ready"; fields: ReceiptFields; meta: ExtractionMetadata }
  | { kind: "error"; message: string };

export default function Page() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const lastObjectUrlRef = useRef<string | null>(null);

  // Build preview URL whenever file changes
  useEffect(() => {
    if (lastObjectUrlRef.current) {
      URL.revokeObjectURL(lastObjectUrlRef.current);
      lastObjectUrlRef.current = null;
    }
    if (file) {
      const url = URL.createObjectURL(file);
      lastObjectUrlRef.current = url;
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
    return () => {
      if (lastObjectUrlRef.current) {
        URL.revokeObjectURL(lastObjectUrlRef.current);
        lastObjectUrlRef.current = null;
      }
    };
  }, [file]);

  // Auto-extract as soon as a file is chosen
  useEffect(() => {
    if (!file) {
      setStatus({ kind: "idle" });
      return;
    }
    let cancelled = false;

    async function run() {
      setStatus({ kind: "extracting" });
      try {
        const fd = new FormData();
        fd.append("receipt", file!);
        const res = await fetch("/api/extract", { method: "POST", body: fd });
        const json = await res.json();
        if (cancelled) return;
        if (!json.ok) {
          setStatus({ kind: "error", message: json.error || "Extraction failed." });
          return;
        }
        setStatus({ kind: "ready", fields: json.data, meta: json.meta });
      } catch (err: any) {
        if (cancelled) return;
        setStatus({
          kind: "error",
          message: err?.message || "Network error. Check your connection and try again.",
        });
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [file]);

  function reset() {
    setFile(null);
    setStatus({ kind: "idle" });
  }

  function retry() {
    if (file) {
      // Trigger the effect by toggling
      const f = file;
      setFile(null);
      setTimeout(() => setFile(f), 50);
    }
  }

  return (
    <main className="relative z-10 min-h-screen px-6 sm:px-10 py-12 md:py-20">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="mb-14 md:mb-20">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1.5 h-1.5 rounded-full bg-accent" />
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink/55">
              Ledger · v1.0
            </span>
          </div>
          <h1
            className="font-display text-5xl md:text-7xl text-ink leading-[0.95] tracking-tight max-w-3xl"
            style={{ fontVariationSettings: '"opsz" 144' }}
          >
            From a paper receipt
            <br />
            <span className="italic font-light text-ink/75">to clean data,</span>
            <br />
            <span className="text-accent">in one shot.</span>
          </h1>
          <p className="mt-8 text-ink/65 max-w-xl leading-relaxed text-[15px]">
            Upload any receipt. Claude reads it, returns structured fields, and
            hands you an editable form. Review, correct anything that's off,
            and submit.
          </p>
        </header>

        {/* Main two-column layout */}
        <div className="grid md:grid-cols-[1.05fr_1fr] gap-10 md:gap-16 items-start">
          {/* Left: upload + preview */}
          <section>
            <SectionLabel n="01" title="The receipt" />
            <Uploader
              file={file}
              previewUrl={previewUrl}
              onFile={setFile}
              disabled={status.kind === "extracting"}
            />
          </section>

          {/* Right: extracted fields */}
          <section className="md:sticky md:top-12">
            <SectionLabel n="02" title="The data" />
            <div className="min-h-[280px]">
              {status.kind === "idle" && <IdleState />}
              {status.kind === "extracting" && <ExtractingState />}
              {status.kind === "error" && (
                <ErrorState message={status.message} onRetry={retry} onReset={reset} />
              )}
              {status.kind === "ready" && (
                <ReceiptForm
                  initial={status.fields}
                  meta={status.meta}
                  onSubmitted={(r) => setSubmissions((s) => [r, ...s])}
                  onReset={reset}
                />
              )}
            </div>
          </section>
        </div>

        <SubmissionsLog items={submissions} />

        {/* Footer */}
        <footer className="mt-24 pt-8 border-t border-ink/10 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-ink/50">
          <span>Built for TP Malaysia · AI Intern Assessment</span>
          <span className="flex items-center gap-2">
            Powered by <span className="text-accent">Claude Opus 4.7</span> Vision
          </span>
        </footer>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------

function SectionLabel({ n, title }: { n: string; title: string }) {
  return (
    <div className="mb-5 flex items-baseline gap-3">
      <span className="font-mono text-xs text-accent tracking-widest">{n}</span>
      <span className="font-display italic text-lg text-ink/80">{title}</span>
      <span className="flex-1 border-b border-ink/15 translate-y-[-3px]" />
    </div>
  );
}

function IdleState() {
  return (
    <div className="border border-dashed border-ink/15 rounded-sm py-12 px-6 text-center bg-paper/40">
      <SparkleIcon size={18} strokeWidth={1.5} className="text-ink/35 mx-auto mb-3" />
      <p className="text-sm text-ink/55 leading-relaxed max-w-[18rem] mx-auto">
        Drop a receipt on the left and the extracted fields will appear here for
        review.
      </p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
  onReset,
}: {
  message: string;
  onRetry: () => void;
  onReset: () => void;
}) {
  return (
    <div className="animate-fade-in border border-accent/30 bg-accent/5 rounded-sm p-5">
      <div className="flex items-start gap-3">
        <AlertIcon size={18} strokeWidth={1.5} className="text-accent mt-0.5 shrink-0" />
        <div className="flex-1">
          <h3 className="font-medium text-ink mb-1">Couldn't read this receipt</h3>
          <p className="text-sm text-ink/65 leading-relaxed mb-4">{message}</p>
          <div className="flex gap-2">
            <button
              onClick={onRetry}
              className="px-3.5 py-2 bg-ink text-paper text-sm rounded-sm hover:bg-accent transition-colors"
            >
              Try again
            </button>
            <button
              onClick={onReset}
              className="px-3.5 py-2 border border-ink/20 hover:border-ink text-sm rounded-sm transition-colors"
            >
              Use a different image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
