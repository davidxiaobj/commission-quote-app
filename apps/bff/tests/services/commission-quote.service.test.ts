import { describe, expect, it, vi } from "vitest";
import { generateCommissionQuote } from "../../src/services/commission-quote.service";

const VALID_REQUEST = { loanAmount: 250000, loanTermInMonths: 360, riskBand: "LOW" };
const VENDOR_CLIENT_CONFIG = { vendorUrl: "http://vendor", apiKey: "key", timeoutMs: 5000 };

describe("generateCommissionQuote", () => {
  // Every other outcome (ok / invalid_request / vendor_unavailable /
  // vendor_timeout) is covered end-to-end by the controller's HTTP tests,
  // which run through this service. This case is the exception: it is the one
  // distinction the HTTP layer flattens — a vendor that rejects our
  // credentials and a vendor that is simply down both surface as 502, so only
  // a direct call can show they are modelled as different things.
  it("distinguishes vendor_rejected_credentials from vendor_unavailable", async () => {
    const rejected = await generateCommissionQuote(VALID_REQUEST, {
      vendorClientConfig: VENDOR_CLIENT_CONFIG,
      requestVendorQuote: vi.fn().mockResolvedValue({ outcome: "auth_error" }) as never,
    });
    expect(rejected).toEqual({ status: "vendor_rejected_credentials" });

    const unavailable = await generateCommissionQuote(VALID_REQUEST, {
      vendorClientConfig: VENDOR_CLIENT_CONFIG,
      requestVendorQuote: vi.fn().mockResolvedValue({ outcome: "vendor_error" }) as never,
    });
    expect(unavailable).toEqual({ status: "vendor_unavailable" });
  });
});
