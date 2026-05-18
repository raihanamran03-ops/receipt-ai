"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReceiptFields, ExtractionMetadata } from "@/lib/types";
import { CheckIcon, SparkleIcon, ArrowRightIcon, AlertIcon } from "./Icons";

interface ReceiptFormProps {
  initial: ReceiptFields;
  meta: ExtractionMetadata | null;
  onSubmitted?: (record: { merchant: string; date: string; total: number; currency: string; submittedAt: string }) => void;
  onReset: () => void;
}

const CURRENCIES = [
  "MYR", "USD", "EUR", "GBP", "JPY", "SGD", "AUD", "CAD",
  "CHF", "CNY", "HKD", "IDR", "INR", "KRW", "NZD", "PHP",
  "SEK", "THB", "TWD", "VND", "ZAR",
];

export function ReceiptForm({ initial, meta, onSubmitted, onReset }: ReceiptFormProps) {
  const [merchant, setMerchant] = useState(initial.merchant ?? "");
  const [date, setDate] = useState(initial.date ?? "");
  const [total, setTotal] = useState<string>(
    initial.total !== null ? String(initial.total) : ""
  );
  const [currency, setCurrency] = useState(initial.currency ?? "MYR");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<null | { submittedAt: string; id?: string }>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // If a new extraction arrives, refresh the fields
  useEffect(() => {
    setMerchant(initial.merchant ?? "");
    setDate(initial.date ?? "");
    setTotal(initial.total !== null ? String(initial.total) : "");
    setCurrency(initial.currency ?? "MYR");
    setSubmitted(null);
    setSubmitError(null);
  }, [initial]);

  const merchantInferred = initial.merchant !== null;
  const dateInferred = initial.date !== null;
  const totalInferred = initial.total !== null;
  const currencyInferred = initial.currency !== null;

  const errors = useMemo(() => {
    const e: Partial<Record<"merchant" | "date" | "total" | "currency", string>> = {};
    if (!merchant.trim()) e.merchant = "Required";
    if (!date) e.date = "Required";
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) e.date = "Use YYYY-MM-DD";
    const t = Number(total);
    if (total === "" || Number.isNaN(t)) e.total = "Enter a number";
    else if (t < 0) e.total = "Must be ≥ 0";
    if (!/^[A-Za-z]{3}$/.test(currency)) e.currency = "3-letter code";
    return e;
  }, [merchant, date, total, currency]);

  const valid = Object.keys(errors).length === 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant: merchant.trim(),
          date,
          total: Number(total),
          currency: currency.toUpperCase(),
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setSubmitError(json.error || "Submission failed.");
      } else {
        const submittedAt = json.submittedAt || new Date().toISOString();
        setSubmitted({ submittedAt, id: json.id });
        onSubmitted?.({
          merchant: merchant.trim(),
          date,
          total: Number(total),
          currency: currency.toUpperCase(),
          submittedAt,
        });
      }
    } catch (err: any) {
      setSubmitError(err?.message || "Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="animate-fade-up">
        <div className="border border-moss/30 bg-moss/5 rounded-sm p-6">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-moss text-paper flex items-center justify-center shrink-0">
              <CheckIcon size={18} strokeWidth={2} />
            </div>
            <div className="flex-1">
              <h3 className="font-display text-xl text-ink mb-1" style={{ fontVariationSettings: '"opsz" 144' }}>
                Submitted
              </h3>
              <p className="text-sm text-ink/65 leading-relaxed">
                Stored in memory. The record is in the recent submissions log below.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <dt className="text-ink/55">Merchant</dt>
                <dd className="text-ink font-medium">{merchant}</dd>
                <dt className="text-ink/55">Date</dt>
                <dd className="text-ink tabular">{date}</dd>
                <dt className="text-ink/55">Total</dt>
                <dd className="text-ink tabular">
                  {currency} {Number(total).toFixed(2)}
                </dd>
                <dt className="text-ink/55">Submitted</dt>
                <dd className="text-ink/70 text-xs font-mono">
                  {new Date(submitted.submittedAt).toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="mt-5 w-full py-3 border border-ink/20 hover:border-ink hover:bg-ink hover:text-paper transition-colors rounded-sm text-sm font-medium"
        >
          Parse another receipt
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="animate-fade-up space-y-5">
      {meta && (
        <div className="flex items-start gap-2.5 px-3 py-2.5 bg-paper border border-ink/10 rounded-sm">
          <SparkleIcon size={14} strokeWidth={1.75} className="text-accent mt-0.5 shrink-0" />
          <div className="flex-1 text-xs">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-mono uppercase tracking-wider text-ink/55">
                Confidence
              </span>
              <ConfidencePill level={meta.confidence} />
            </div>
            {meta.notes && (
              <p className="text-ink/65 leading-relaxed">{meta.notes}</p>
            )}
          </div>
        </div>
      )}

      <Field
        label="Merchant"
        error={errors.merchant}
        inferred={merchantInferred}
        htmlFor="merchant"
      >
        <input
          id="merchant"
          type="text"
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
          placeholder="e.g. Starbucks Mid Valley"
          className="w-full bg-transparent border-0 border-b border-ink/20 focus:border-ink py-2 px-0 text-ink text-base placeholder:text-ink/30 focus:outline-none transition-colors"
        />
      </Field>

      <Field
        label="Date"
        error={errors.date}
        inferred={dateInferred}
        htmlFor="date"
      >
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full bg-transparent border-0 border-b border-ink/20 focus:border-ink py-2 px-0 text-ink text-base tabular placeholder:text-ink/30 focus:outline-none transition-colors"
        />
      </Field>

      <div className="grid grid-cols-[1fr_auto] gap-4">
        <Field
          label="Total"
          error={errors.total}
          inferred={totalInferred}
          htmlFor="total"
        >
          <input
            id="total"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            placeholder="0.00"
            className="w-full bg-transparent border-0 border-b border-ink/20 focus:border-ink py-2 px-0 text-ink text-base tabular placeholder:text-ink/30 focus:outline-none transition-colors"
          />
        </Field>
        <Field
          label="Currency"
          error={errors.currency}
          inferred={currencyInferred}
          htmlFor="currency"
        >
          <select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="bg-transparent border-0 border-b border-ink/20 focus:border-ink py-2 pl-0 pr-6 text-ink text-base tabular focus:outline-none transition-colors cursor-pointer"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {submitError && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-accent/5 border border-accent/30 rounded-sm text-sm text-accent">
          <AlertIcon size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="pt-2 flex gap-3">
        <button
          type="submit"
          disabled={!valid || submitting}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-ink text-paper py-3.5 rounded-sm font-medium hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-ink"
        >
          {submitting ? "Submitting…" : "Submit"}
          {!submitting && <ArrowRightIcon size={16} strokeWidth={2} />}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="px-5 border border-ink/20 hover:border-ink rounded-sm text-sm font-medium transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------

function Field({
  label,
  htmlFor,
  error,
  inferred,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  inferred: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-0.5">
        <label
          htmlFor={htmlFor}
          className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink/55"
        >
          {label}
        </label>
        {inferred && (
          <span className="text-[10px] font-mono uppercase tracking-wider text-accent inline-flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-accent" />
            Inferred
          </span>
        )}
      </div>
      {children}
      {error && (
        <p className="mt-1 text-[11px] text-accent">{error}</p>
      )}
    </div>
  );
}

function ConfidencePill({ level }: { level: "high" | "medium" | "low" }) {
  const styles = {
    high: "bg-moss/15 text-moss",
    medium: "bg-amber-500/15 text-amber-700",
    low: "bg-accent/15 text-accent",
  } as const;
  return (
    <span
      className={`inline-block px-1.5 py-0.5 rounded-sm text-[10px] font-medium uppercase tracking-wider ${styles[level]}`}
    >
      {level}
    </span>
  );
}
