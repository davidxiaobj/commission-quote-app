import {
  CommissionQuoteResponseSchema,
  ErrorCode,
  ErrorResponseSchema,
  type CommissionQuoteRequest,
  type CommissionQuoteResponse,
} from "@commission-quote-app/shared";

const REQUEST_TIMEOUT_MS = 15_000;

const UNEXPECTED_RESPONSE_MESSAGE = "The server returned an unexpected response.";

const RETRYABLE_BY_ERROR_CODE: Record<ErrorCode, boolean> = {
  VALIDATION_ERROR: false, // unreachable below; listed because the Record is total
  VENDOR_ERROR: true,
  VENDOR_TIMEOUT: true,
  INTERNAL_ERROR: false,
};

export type QuoteApiResult =
  | { outcome: "success"; data: CommissionQuoteResponse }
  | { outcome: "validation_error"; fields: Record<string, string>; message: string }
  | { outcome: "server_error"; message: string; retryable: boolean };

/**
 * Calls the BFF. Note there is no credential here by design: the vendor's
 * api-key lives only on the server, so anything this module sends is safe to
 * be visible in the browser's network tab.
 */
export async function requestQuote(
  payload: CommissionQuoteRequest,
  bffUrl: string
): Promise<QuoteApiResult> {
  let response: Response;

  try {
    response = await fetch(`${bffUrl}/api/commission-quotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    // Covers a BFF that is down, a dropped connection, and our own timeout.
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return {
      outcome: "server_error",
      retryable: true,
      message: timedOut
        ? "The server took too long to respond. Please try again."
        : "Could not reach the server. Please try again.",
    };
  }

  // Read the body only after the request itself succeeded, and never assume it
  // is JSON: a proxy in front of the BFF can answer with an HTML error page.
  const json: unknown = await response.json().catch(() => undefined);

  if (response.ok) {
    const parsed = CommissionQuoteResponseSchema.safeParse(json);
    if (!parsed.success) {
      return { outcome: "server_error", message: UNEXPECTED_RESPONSE_MESSAGE, retryable: false };
    }
    return { outcome: "success", data: parsed.data };
  }

  const parsedError = ErrorResponseSchema.safeParse(json);
  if (!parsedError.success) {
    return { outcome: "server_error", message: UNEXPECTED_RESPONSE_MESSAGE, retryable: true };
  }

  const { code, message, fields } = parsedError.data.error;

  if (code === ErrorCode.VALIDATION_ERROR) {
    return { outcome: "validation_error", fields: fields ?? {}, message };
  }

  return { outcome: "server_error", message, retryable: RETRYABLE_BY_ERROR_CODE[code] };
}
