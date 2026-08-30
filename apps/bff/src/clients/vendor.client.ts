import {
  CommissionQuoteResponseSchema,
  type CommissionQuoteRequest,
  type CommissionQuoteResponse,
} from "@commission-quote-app/shared";

export type VendorCallResult =
  | { outcome: "success"; data: CommissionQuoteResponse }
  | { outcome: "auth_error" }
  | { outcome: "vendor_error" }
  | { outcome: "timeout" };

export interface VendorClientConfig {
  vendorUrl: string;
  apiKey: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

export async function requestCommissionQuote(
  request: CommissionQuoteRequest,
  config: VendorClientConfig
): Promise<VendorCallResult> {
  const fetchFn = config.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetchFn(config.vendorUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": config.apiKey,
      },
      body: JSON.stringify(request),
      signal: controller.signal,
    });

    if (response.status === 401 || !response.ok) {
      // Discard the unread body so undici releases the socket rather than
      // holding it until GC — this path runs on ~15% of requests.
      await response.body?.cancel();
      return response.status === 401
        ? { outcome: "auth_error" }
        : { outcome: "vendor_error" };
    }

    // A 200 carrying a body that doesn't match the contract is a vendor
    // problem, not a crash: parse throws, the catch below maps it.
    const json = await response.json();
    const parsed = CommissionQuoteResponseSchema.parse(json);
    return { outcome: "success", data: parsed };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return { outcome: "timeout" };
    }
    return { outcome: "vendor_error" };
  } finally {
    clearTimeout(timer);
  }
}
