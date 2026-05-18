"use client";

import { ReceiptIcon } from "./Icons";

export interface SubmissionRecord {
  merchant: string;
  date: string;
  total: number;
  currency: string;
  submittedAt: string;
}

export function SubmissionsLog({ items }: { items: SubmissionRecord[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-20 pt-10 border-t border-ink/10">
      <div className="flex items-baseline justify-between mb-6">
        <h2
          className="font-display text-2xl text-ink"
          style={{ fontVariationSettings: '"opsz" 144' }}
        >
          Recent submissions
        </h2>
        <span className="text-xs font-mono uppercase tracking-widest text-ink/45">
          {items.length} · this session
        </span>
      </div>

      <ul className="divide-y divide-ink/10 border-y border-ink/10">
        {items.map((r, i) => (
          <li
            key={`${r.submittedAt}-${i}`}
            className="py-3.5 flex items-center gap-4 group"
          >
            <ReceiptIcon size={16} strokeWidth={1.5} className="text-ink/40 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm text-ink truncate">{r.merchant}</div>
              <div className="text-xs text-ink/50 font-mono tabular mt-0.5">
                {r.date} · {new Date(r.submittedAt).toLocaleTimeString()}
              </div>
            </div>
            <div className="text-sm tabular text-ink font-medium shrink-0">
              {r.currency} {r.total.toFixed(2)}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
