import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorCode } from "@commission-quote-app/shared";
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

    expect(result).toEqual({
      outcome: "server_error",
      message: "The server returned an unexpected response.",
      retryable: false,
    });
  });

  it("returns validation_error when the BFF reports VALIDATION_ERROR", async () => {
    const errorBody = {
      error: {
        code: ErrorCode.VALIDATION_ERROR,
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

  // The whole point of the retryable flag: a Retry button must not be offered
  // for a failure that will reproduce itself exactly.
  it.each([
    [ErrorCode.VENDOR_ERROR, 502, true],
    [ErrorCode.VENDOR_TIMEOUT, 504, true],
    [ErrorCode.INTERNAL_ERROR, 500, false],
  ])("marks %s as retryable=%s", async (code, status, retryable) => {
    const errorBody = { error: { code, message: "nope" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(status, errorBody)));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({ outcome: "server_error", message: "nope", retryable });
  });

  it("returns a retryable server_error when the error body is not our contract", async () => {
    // A proxy in front of the BFF answering with HTML, for instance.
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => {
          throw new SyntaxError("Unexpected token <");
        },
      } as unknown as Response)
    );

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({
      outcome: "server_error",
      message: "The server returned an unexpected response.",
      retryable: true,
    });
  });

  it("returns server_error when fetch itself throws (BFF unreachable)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(result).toEqual({
      outcome: "server_error",
      message: "Could not reach the server. Please try again.",
      retryable: true,
    });
  });

  it("bounds the request with a timeout and reports it distinctly", async () => {
    // Without this the UI spins forever when the BFF hangs: the BFF's own
    // timeout only covers its call to the vendor, not this hop.
    const timeoutError = new Error("signal timed out");
    timeoutError.name = "TimeoutError";
    const fetchMock = vi.fn().mockRejectedValue(timeoutError);
    vi.stubGlobal("fetch", fetchMock);

    const result = await requestQuote(PAYLOAD, BFF_URL);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(result).toEqual({
      outcome: "server_error",
      message: "The server took too long to respond. Please try again.",
      retryable: true,
    });
  });
});
