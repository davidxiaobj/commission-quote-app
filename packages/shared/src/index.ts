import { z } from "zod";

// Zod 4 uses `error` for message customisation; `message` is deprecated.
// z.number() already rejects NaN and Infinity, so no .finite() is needed —
// it was removed in v4. With react-hook-form's `valueAsNumber`, an empty
// field arrives as NaN, so the type-level message is what a user sees when
// they submit a blank input.
export const RiskBandSchema = z.enum(["LOW", "MEDIUM", "HIGH"], {
  error: "Please select a risk band",
});
export type RiskBand = z.infer<typeof RiskBandSchema>;

export const CommissionQuoteRequestSchema = z.object({
  loanAmount: z
    .number({ error: "Enter a loan amount" })
    .positive({ error: "Loan amount must be positive" }),
  loanTermInMonths: z
    .number({ error: "Enter a loan term" })
    .int({ error: "Loan term must be a whole number of months" })
    .min(1, { error: "Loan term must be at least 1 month" })
    .max(480, { error: "Loan term must be at most 480 months" }),
  riskBand: RiskBandSchema,
});
export type CommissionQuoteRequest = z.infer<typeof CommissionQuoteRequestSchema>;

export const CommissionQuoteResponseSchema = z.object({
  quoteId: z.string(),
  commissionRate: z.number().positive(),
  totalCommission: z.number(),
});
export type CommissionQuoteResponse = z.infer<typeof CommissionQuoteResponseSchema>;

// VENDOR_ERROR and VENDOR_TIMEOUT say "the vendor did not answer usefully, a
// retry is reasonable". INTERNAL_ERROR says "we are broken" — a bad api-key, a
// payload the vendor rejected as malformed, or an unhandled exception. The
// split exists so the client knows whether retrying can possibly help; the
// user-facing message stays generic either way (spec §2).
export const ErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "VENDOR_ERROR",
  "VENDOR_TIMEOUT",
  "INTERNAL_ERROR",
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

// The same name as a value, so consumers reference the contract instead of
// retyping its strings: `ErrorCode.VENDOR_ERROR` in expression position,
// `Record<ErrorCode, T>` in type position. A type alias and a const occupy
// separate declaration spaces, so one import serves both.
export const ErrorCode = ErrorCodeSchema.enum;

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export type VendorErrorResponse = { message: string };
