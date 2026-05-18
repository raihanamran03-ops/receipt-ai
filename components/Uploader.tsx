"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { UploadIcon, XIcon, RefreshIcon } from "./Icons";

interface UploaderProps {
  file: File | null;
  previewUrl: string | null;
  onFile: (file: File | null) => void;
  disabled?: boolean;
}

const ACCEPTED = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export function Uploader({ file, previewUrl, onFile, disabled }: UploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (f: File | null) => {
      setError(null);
      if (!f) {
        onFile(null);
        return;
      }
      if (!ACCEPTED.includes(f.type)) {
        setError("Please upload a JPEG, PNG, GIF, or WebP image.");
        return;
      }
      if (f.size > 10 * 1024 * 1024) {
        setError("Image is too large. Max 10 MB.");
        return;
      }
      onFile(f);
    },
    [onFile]
  );

  // Paste an image from clipboard
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      if (disabled || file) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            handleFile(blob);
            e.preventDefault();
            return;
          }
        }
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [disabled, file, handleFile]);

  if (file && previewUrl) {
    return (
      <div className="relative group">
        <div className="relative overflow-hidden border border-ink/15 bg-cream/60 rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={file.name}
            className="w-full h-auto max-h-[480px] object-contain"
          />
          {/* Filename strip at the bottom */}
          <div className="absolute bottom-0 left-0 right-0 bg-ink/85 text-paper px-4 py-2 flex items-center justify-between text-xs font-mono backdrop-blur-sm">
            <span className="truncate pr-3">{file.name}</span>
            <span className="tabular shrink-0 opacity-70">
              {(file.size / 1024).toFixed(1)} KB
            </span>
          </div>
        </div>
        {!disabled && (
          <div className="mt-3 flex items-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-ink/70 hover:text-ink transition-colors"
            >
              <RefreshIcon size={14} strokeWidth={1.75} />
              Replace
            </button>
            <span className="text-ink/30">·</span>
            <button
              type="button"
              onClick={() => handleFile(null)}
              className="inline-flex items-center gap-1.5 text-ink/70 hover:text-accent transition-colors"
            >
              <XIcon size={14} strokeWidth={1.75} />
              Remove
            </button>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </div>
    );
  }

  return (
    <div>
      <label
        htmlFor="receipt-input"
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (disabled) return;
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={[
          "relative block cursor-pointer rounded-sm border border-dashed transition-all",
          "px-8 py-16 text-center",
          dragOver
            ? "border-accent bg-accent/5 scale-[1.01]"
            : "border-ink/25 bg-cream/40 hover:border-ink/45 hover:bg-cream/60",
          disabled ? "cursor-not-allowed opacity-50" : "",
        ].join(" ")}
      >
        <input
          id="receipt-input"
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          disabled={disabled}
        />
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-full border border-ink/15 bg-paper flex items-center justify-center mb-5 shadow-sm">
            <UploadIcon size={22} strokeWidth={1.5} className="text-ink/70" />
          </div>
          <p className="font-display text-2xl text-ink mb-1.5" style={{ fontVariationSettings: '"opsz" 144' }}>
            Drop your receipt here
          </p>
          <p className="text-sm text-ink/55 max-w-xs mx-auto leading-relaxed">
            or click to browse · paste from clipboard works too
          </p>
          <p className="mt-5 text-xs font-mono text-ink/40 uppercase tracking-widest">
            JPEG · PNG · GIF · WebP · up to 10 MB
          </p>
        </div>
      </label>
      {error && (
        <p className="mt-3 text-sm text-accent flex items-center gap-2">
          <span className="w-1 h-1 rounded-full bg-accent" />
          {error}
        </p>
      )}
    </div>
  );
}
