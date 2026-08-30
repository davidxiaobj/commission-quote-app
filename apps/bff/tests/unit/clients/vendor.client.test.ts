import { describe, expect, it, vi } from "vitest";
import { requestCommissionQuote } from "../../../src/clients/vendor.client";

const REQUEST = { loanAmount: 250000, loanTermInMonths: 360, riskBand: "LOW" as const };
const BASE_CONFIG = {
  vendorUrl: "http://localhost:5000/commission-quotes",
  apiKey: "key",
  timeoutMs: 5000,
};

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  } as Response;
}

function abortableNeverResolves(_url: string, options: RequestInit) {
  return new Promise<Response>((_resolve, reject) => {
    options.signal?.addEventListener("abort", () => {
      const err = new Error("The operation was aborted");
      err.name = "AbortError";
      reject(err);
    });
  });
}

describe("requestCommissionQuote", () => {
  it("sends the api-key header and returns the parsed body on 200", async () => {
    const body = { quoteId: "abc", commissionRate: 0.0225, totalCommission: 5625 };
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(200, body));

    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });

    expect(result).toEqual({ status: "ok", quote: body });

    // The core security property of the whole design: the BFF — and only the
    // BFF — presents the vendor credential.
    expect(fetchImpl).toHaveBeenCalledWith(
      BASE_CONFIG.vendorUrl,
      expect.objectContaining({
        headers: expect.objectContaining({ "api-key": BASE_CONFIG.apiKey }),
      })
    );
  });

  it("returns vendor_unavailable when a 200 body does not match the contract", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(200, { quoteId: "abc" }));

    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });

    expect(result).toEqual({ status: "vendor_unavailable" });
  });

  it("returns vendor_rejected_credentials on 401", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(401, { message: "nope" }));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ status: "vendor_rejected_credentials" });
  });

  it("returns vendor_rejected_request on a 4xx that is not 401", async () => {
    // The vendor understood us and rejected the payload: our bug, not theirs,
    // and retrying the same body cannot fix it.
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(400, { message: "bad payload" }));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ status: "vendor_rejected_request" });
  });

  it("returns vendor_unavailable on 500", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(500, { message: "boom" }));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ status: "vendor_unavailable" });
  });

  it("returns vendor_unavailable when fetch rejects with a network error", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ status: "vendor_unavailable" });
  });

  it("returns vendor_timeout when the vendor does not respond in time", async () => {
    const fetchImpl = vi.fn().mockImplementation(abortableNeverResolves);

    const result = await requestCommissionQuote(REQUEST, {
      ...BASE_CONFIG,
      timeoutMs: 20,
      fetchImpl,
    });

    expect(result).toEqual({ status: "vendor_timeout" });
  });
});
