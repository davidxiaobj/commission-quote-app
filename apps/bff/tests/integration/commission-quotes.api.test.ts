import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { ErrorCode } from "@commission-quote-app/shared";
import type { VendorCallResult } from "../../src/clients/vendor.client";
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
    expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(res.body.error.fields.loanAmount).toBe("Loan amount must be positive");
    expect(requestVendorQuote).not.toHaveBeenCalled();
  });

  it("returns 200 with the vendor's quote on success", async () => {
    const quote = { quoteId: "abc", commissionRate: 0.0225, totalCommission: 5625 };
    const requestVendorQuote = vi.fn().mockResolvedValue({ status: "ok", quote });

    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(quote);
  });

  it("returns 502 VENDOR_ERROR when the vendor is unavailable", async () => {
    const requestVendorQuote = vi.fn().mockResolvedValue({ status: "vendor_unavailable" });
    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send(VALID_BODY);

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe(ErrorCode.VENDOR_ERROR);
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
    expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(JSON.stringify(res.body)).not.toContain("SyntaxError");
    expect(requestVendorQuote).not.toHaveBeenCalled();
  });

  // Our own faults answer 500, not 502: a 502 would blame the vendor for a
  // misconfiguration on our side, and would tell the client a retry is worth
  // trying when it provably is not.
  const OUR_FAULT_CASES: Array<[VendorCallResult["status"], string]> = [
    ["vendor_rejected_credentials", "[VendorRejectedCredentials]"],
    ["vendor_rejected_request", "[VendorRejectedRequest]"],
  ];

  it.each(OUR_FAULT_CASES)(
    "returns 500 INTERNAL_ERROR and logs loudly on %s",
    async (status, logPrefix) => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      const requestVendorQuote = vi.fn().mockResolvedValue({ status });

      const res = await request(buildApp(requestVendorQuote))
        .post("/api/commission-quotes")
        .send(VALID_BODY);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe(ErrorCode.INTERNAL_ERROR);
      // Never leak which of our own faults it was: a staff member cannot act
      // on it, and the detail belongs in the logs.
      expect(JSON.stringify(res.body)).not.toMatch(/api-key|payload/i);
      expect(consoleError).toHaveBeenCalledWith(expect.stringContaining(logPrefix));

      consoleError.mockRestore();
    }
  );

  it("returns 504 VENDOR_TIMEOUT when the vendor times out", async () => {
    const requestVendorQuote = vi.fn().mockResolvedValue({ status: "vendor_timeout" });
    const res = await request(buildApp(requestVendorQuote))
      .post("/api/commission-quotes")
      .send(VALID_BODY);

    expect(res.status).toBe(504);
    expect(res.body.error.code).toBe(ErrorCode.VENDOR_TIMEOUT);
  });
});
