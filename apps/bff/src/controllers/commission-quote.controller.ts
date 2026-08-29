import type { Request, RequestHandler, Response } from "express";
import {
  generateCommissionQuote,
  type CommissionQuoteServiceConfig,
} from "../services/commission-quote.service";

const VENDOR_UNAVAILABLE_MESSAGE = "Unable to reach the vendor right now";

export function createCommissionQuoteController(
  config: CommissionQuoteServiceConfig
): RequestHandler {
  return async function handleCommissionQuote(req: Request, res: Response) {
    const result = await generateCommissionQuote(req.body, config);

    switch (result.status) {
      case "ok":
        res.status(200).json(result.quote);
        return;

      case "invalid_request":
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid request payload",
            fields: result.fields,
          },
        });
        return;

      // The next two deliberately return the same status and message: a staff
      // member can do nothing differently about a misconfigured api-key. They
      // differ only in log level — a rejected credential means *we* are broken
      // and should be noisy, an unavailable vendor is expected background
      // noise. Do not "tidy" these into one branch.
      case "vendor_rejected_credentials":
        console.error("[VendorRejectedCredentials] the vendor rejected the BFF's api-key");
        res.status(502).json({
          error: { code: "VENDOR_ERROR", message: VENDOR_UNAVAILABLE_MESSAGE },
        });
        return;

      case "vendor_unavailable":
        console.warn("[VendorUnavailable] vendor returned an error");
        res.status(502).json({
          error: { code: "VENDOR_ERROR", message: VENDOR_UNAVAILABLE_MESSAGE },
        });
        return;

      case "vendor_timeout":
        console.warn("[VendorUnavailable] vendor timed out");
        res.status(504).json({
          error: { code: "VENDOR_TIMEOUT", message: "The vendor took too long to respond" },
        });
        return;
    }
  };
}
