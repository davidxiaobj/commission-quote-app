import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";

const VALID_BODY = { loanAmount: 250000, loanTermInMonths: 360, riskBand: "LOW" };
const VENDOR_CLIENT_CONFIG = { vendorUrl: "http://vendor", apiKey: "key", timeoutMs: 5000 };

function buildApp(requestVendorQuote: ReturnType<typeof vi.fn>) {
  return createApp({
    vendorClientConfig: VENDOR_CLIENT_CONFIG,
    corsOrigin: "http://localhost:3000",
    requestVendorQuote: requestVendorQuote as never,
  });
}

describe("POST /api/commission-quotes", () => {
  it("returns 400 with field errors for an invalid body and never calls the vendor", async () => {
    const requestVendorQuote = vi.fn();
    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send({ loanAmount: -1, loanTermInMonths: 360, riskBand: "LOW" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.fields.loanAmount).toBe("Loan amount must be positive");
    expect(requestVendorQuote).not.toHaveBeenCalled();
  });

  it("returns 200 with the vendor's quote on success", async () => {
    const quote = { quoteId: "abc", commissionRate: 0.0225, totalCommission: 5625 };
    const requestVendorQuote = vi.fn().mockResolvedValue({ outcome: "success", data: quote });

    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(quote);
  });

  it("returns 502 VENDOR_ERROR when the vendor is unavailable", async () => {
    const requestVendorQuote = vi.fn().mockResolvedValue({ outcome: "vendor_error" });
    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send(VALID_BODY);

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("VENDOR_ERROR");
  });

  it("returns the documented error shape for a malformed JSON body", async () => {
    const requestVendorQuote = vi.fn();
    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .set("Content-Type", "application/json")
      .send("{bad");

    // Without an error handler Express answers with an HTML stack trace that
    // leaks absolute filesystem paths, and the client can't parse it.
    expect(res.status).toBe(400);
    expect(res.type).toBe("application/json");
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(JSON.stringify(res.body)).not.toContain("SyntaxError");
    expect(requestVendorQuote).not.toHaveBeenCalled();
  });

  it("returns 504 VENDOR_TIMEOUT when the vendor times out", async () => {
    const requestVendorQuote = vi.fn().mockResolvedValue({ outcome: "timeout" });
    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send(VALID_BODY);

    expect(res.status).toBe(504);
    expect(res.body.error.code).toBe("VENDOR_TIMEOUT");
  });
});
