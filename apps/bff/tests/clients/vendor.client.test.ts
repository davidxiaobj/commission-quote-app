import { describe, expect, it, vi } from "vitest";
import { requestCommissionQuote } from "../../src/clients/vendor.client";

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

    expect(result).toEqual({ outcome: "success", data: body });

    // The core security property of the whole design (spec D1): the BFF —
    // and only the BFF — presents the vendor credential.
    expect(fetchImpl).toHaveBeenCalledWith(
      BASE_CONFIG.vendorUrl,
      expect.objectContaining({
        headers: expect.objectContaining({ "api-key": BASE_CONFIG.apiKey }),
      })
    );
  });

  it("returns auth_error on 401", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(401, { message: "nope" }));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ outcome: "auth_error" });
  });

  it("returns vendor_error on 500", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(500, { message: "boom" }));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ outcome: "vendor_error" });
  });

  it("returns vendor_error when fetch rejects with a network error", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    const result = await requestCommissionQuote(REQUEST, { ...BASE_CONFIG, fetchImpl });
    expect(result).toEqual({ outcome: "vendor_error" });
  });

  it("returns timeout when the vendor does not respond in time", async () => {
    const fetchImpl = vi.fn().mockImplementation(abortableNeverResolves);

    const result = await requestCommissionQuote(REQUEST, {
      ...BASE_CONFIG,
      timeoutMs: 20,
      fetchImpl,
    });

    expect(result).toEqual({ outcome: "timeout" });
  });
});
