import { afterEach, describe, expect, it, vi } from "vitest";
import { requestQuote } from "@/lib/api-client";

const BFF_URL = "http://localhost:4000";
const PAYLOAD = { loanAmount: 250000, loanTermInMonths: 360, riskBand: "LOW" as const };

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestQuote", () => {
  it("returns success with the quote on 200", async () => {
    const quote = { quoteId: "abc", commissionRate: 0.0225, totalCommission: 5625 };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, quote)));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({ outcome: "success", data: quote });
  });

  it("returns server_error when a 200 body does not match the contract", async () => {
    // Otherwise the malformed values reach QuoteResult and render as "NaN%".
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { nope: true })));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result.outcome).toBe("server_error");
  });

  it("returns validation_error when the BFF reports VALIDATION_ERROR", async () => {
    const errorBody = {
      error: {
        code: "VALIDATION_ERROR",
        message: "bad input",
        fields: { loanAmount: "must be positive" },
      },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(400, errorBody)));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({
      outcome: "validation_error",
      fields: { loanAmount: "must be positive" },
      message: "bad input",
    });
  });

  it("returns server_error when the BFF reports VENDOR_ERROR", async () => {
    const errorBody = { error: { code: "VENDOR_ERROR", message: "vendor down" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(502, errorBody)));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({ outcome: "server_error", message: "vendor down" });
  });

  it("returns server_error when fetch itself throws (BFF unreachable)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({
      outcome: "server_error",
      message: "Could not reach the server. Please try again.",
    });
  });
});
