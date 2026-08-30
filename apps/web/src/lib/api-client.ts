import {
  CommissionQuoteResponseSchema,
  type CommissionQuoteRequest,
  type CommissionQuoteResponse,
} from "@commission-quote-app/shared";

export type QuoteApiResult =
  | { outcome: "success"; data: CommissionQuoteResponse }
  | { outcome: "validation_error"; fields?: Record<string, string>; message: string }
  | { outcome: "server_error"; message: string };

/**
 * Calls the BFF. Note there is no credential here by design: the vendor's
 * api-key lives only on the server, so anything this module sends is safe to
 * be visible in the browser's network tab.
 */
export async function requestQuote(
  payload: CommissionQuoteRequest,
  bffUrl: string
): Promise<QuoteApiResult> {
  try {
    const response = await fetch(`${bffUrl}/api/commission-quotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await response.json();

    if (response.ok) {
      // Validate rather than trust: an unparsed body whose shape drifted would
      // reach QuoteResult and render as "NaN%" instead of an error.
      const parsed = CommissionQuoteResponseSchema.safeParse(json);
      if (!parsed.success) {
        return { outcome: "server_error", message: "The server returned an unexpected response." };
      }
      return { outcome: "success", data: parsed.data };
    }

    if (json?.error?.code === "VALIDATION_ERROR") {
      return {
        outcome: "validation_error",
        fields: json.error.fields,
        message: json.error.message,
      };
    }

    return { outcome: "server_error", message: json?.error?.message ?? "Something went wrong" };
  } catch {
    // Covers a BFF that is down and a response body that isn't JSON.
    return { outcome: "server_error", message: "Could not reach the server. Please try again." };
  }
}
