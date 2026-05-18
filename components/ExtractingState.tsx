"use client";

import { useEffect, useState } from "react";
import { SparkleIcon } from "./Icons";

const STAGES = [
  "Uploading image",
  "Reading with Claude vision",
  "Parsing fields",
  "Validating",
];

export function ExtractingState() {
  const [stage, setStage] = useState(0);

  // Cycle through stages to communicate progress. The actual API call may
  // complete at any point — these are indicative only, not real progress.
  useEffect(() => {
    const ids: NodeJS.Timeout[] = [];
    ids.push(setTimeout(() => setStage(1), 600));
    ids.push(setTimeout(() => setStage(2), 5000));
    ids.push(setTimeout(() => setStage(3), 14000));
    return () => ids.forEach(clearTimeout);
  }, []);

  return (
    <div className="animate-fade-in py-2">
      <div className="flex items-center gap-2 mb-6">
        <SparkleIcon size={14} strokeWidth={1.75} className="text-accent animate-pulse-soft" />
        <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink/55">
          Working
        </span>
      </div>

      <ul className="space-y-3 mb-7">
        {STAGES.map((label, i) => {
          const status = i < stage ? "done" : i === stage ? "active" : "pending";
          return (
            <li
              key={label}
              className={[
                "flex items-center gap-3 text-sm transition-all duration-300",
                status === "done" ? "text-ink/50" : "",
                status === "active" ? "text-ink" : "",
                status === "pending" ? "text-ink/25" : "",
              ].join(" ")}
            >
              <span
                className={[
                  "w-2 h-2 rounded-full transition-all",
                  status === "done" ? "bg-moss" : "",
                  status === "active" ? "bg-accent animate-pulse-soft" : "",
                  status === "pending" ? "bg-ink/15" : "",
                ].join(" ")}
              />
              <span className={status === "done" ? "line-through decoration-1 decoration-ink/30" : ""}>
                {label}
              </span>
            </li>
          );
        })}
      </ul>

      {/* Skeleton fields */}
      <div className="space-y-5 opacity-60">
        {[
          { w: "w-1/3" },
          { w: "w-2/5" },
          { w: "w-1/4" },
        ].map((s, i) => (
          <div key={i}>
            <div className={`shimmer h-2.5 ${s.w} rounded-sm mb-3`} />
            <div className="shimmer h-4 w-full rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
