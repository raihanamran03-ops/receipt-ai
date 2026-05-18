// Shared types for receipt extraction

export interface ReceiptFields {
  merchant: string | null;
  date: string | null; // ISO 8601 (YYYY-MM-DD) when possible
  total: number | null;
  currency: string | null; // ISO 4217 code (MYR, USD, EUR, ...)
}

export interface ExtractionMetadata {
  confidence: "high" | "medium" | "low";
  notes: string | null;
  rawModelOutput?: string;
}

export interface ExtractResponse {
  ok: boolean;
  data?: ReceiptFields;
  meta?: ExtractionMetadata;
  error?: string;
}

export interface SubmitPayload {
  merchant: string;
  date: string;
  total: number;
  currency: string;
}

export interface SubmitResponse {
  ok: boolean;
  id?: string;
  submittedAt?: string;
  error?: string;
}
