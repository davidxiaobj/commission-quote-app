import {
  CommissionQuoteResponseSchema,
  type CommissionQuoteRequest,
  type CommissionQuoteResponse,
} from "@commission-quote-app/shared";

export type VendorCallResult =
  | { status: "ok"; quote: CommissionQuoteResponse }
  | { status: "vendor_rejected_credentials" }
  | { status: "vendor_rejected_request" }
  | { status: "vendor_unavailable" }
  | { status: "vendor_timeout" };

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

    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 401) return { status: "vendor_rejected_credentials" };
      if (response.status < 500) return { status: "vendor_rejected_request" };
      return { status: "vendor_unavailable" };
    }

    const json = await response.json();
    const parsed = CommissionQuoteResponseSchema.parse(json);
    return { status: "ok", quote: parsed };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return { status: "vendor_timeout" };
    }
    return { status: "vendor_unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
