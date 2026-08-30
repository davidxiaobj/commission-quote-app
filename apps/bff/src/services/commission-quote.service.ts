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
      // A top-level issue (e.g. the body isn't an object at all) has an empty
      // path; keying it "" would ship an unusable field name to the client.
      const field = issue.path.join(".");
      if (field) {
        fields[field] = issue.message;
      }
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
