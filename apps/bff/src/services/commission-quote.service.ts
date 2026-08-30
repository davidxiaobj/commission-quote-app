import { CommissionQuoteRequestSchema } from "@commission-quote-app/shared";
import {
  requestCommissionQuote,
  type VendorCallResult,
  type VendorClientConfig,
} from "../clients/vendor.client";

/** Whatever the vendor call produced, plus the one failure this layer owns. */
export type QuoteServiceResult =
  | VendorCallResult
  | { status: "invalid_request"; fields: Record<string, string> };

export interface CommissionQuoteServiceConfig {
  vendorClientConfig: VendorClientConfig;
  requestVendorQuote?: typeof requestCommissionQuote;
}

/**
 * Validates, then delegates. Everything speaks the domain's language, not
 * HTTP's — mapping these onto status codes is the controller's job. The
 * failure modes stay apart because they answer different questions:
 * vendor_rejected_credentials and vendor_rejected_request mean *we* are broken
 * and a retry cannot help; vendor_unavailable and vendor_timeout mean the
 * vendor is having a bad moment and a retry is reasonable.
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
  return requestQuote(parseResult.data, config.vendorClientConfig);
}
