import {
  CommissionQuoteRequestSchema,
  type CommissionQuoteResponse,
} from "@commission-quote-app/shared";
import { requestCommissionQuote, type VendorClientConfig } from "../clients/vendor.client";

export type QuoteServiceResult =
  | { status: "ok"; quote: CommissionQuoteResponse }
  | { status: "invalid_request"; fields: Record<string, string> }
  | { status: "vendor_rejected_credentials" }
  | { status: "vendor_unavailable" }
  | { status: "vendor_timeout" };

export interface CommissionQuoteServiceConfig {
  vendorClientConfig: VendorClientConfig;
  requestVendorQuote?: typeof requestCommissionQuote;
}

/**
 * Speaks the domain's language, not HTTP's: mapping these outcomes onto status
 * codes is the controller's job. Note that vendor_rejected_credentials and
 * vendor_unavailable are kept apart here even though the controller collapses
 * both into a 502 — the distinction matters for logging and for anyone
 * reasoning about whether *we* are broken or the vendor is.
 */
export async function generateCommissionQuote(
  rawRequest: unknown,
  config: CommissionQuoteServiceConfig
): Promise<QuoteServiceResult> {
  const parseResult = CommissionQuoteRequestSchema.safeParse(rawRequest);

  if (!parseResult.success) {
    const fields: Record<string, string> = {};
    for (const issue of parseResult.error.issues) {
      fields[issue.path.join(".")] = issue.message;
    }
    return { status: "invalid_request", fields };
  }

  const requestQuote = config.requestVendorQuote ?? requestCommissionQuote;
  const result = await requestQuote(parseResult.data, config.vendorClientConfig);

  switch (result.outcome) {
    case "success":
      return { status: "ok", quote: result.data };
    case "auth_error":
      return { status: "vendor_rejected_credentials" };
    case "vendor_error":
      return { status: "vendor_unavailable" };
    case "timeout":
      return { status: "vendor_timeout" };
  }
}
