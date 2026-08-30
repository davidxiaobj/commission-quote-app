import type { Request, RequestHandler, Response } from "express";
import { ErrorCode, type ErrorResponse } from "@commission-quote-app/shared";
import {
  generateCommissionQuote,
  type CommissionQuoteServiceConfig,
} from "../services/commission-quote.service";

const VENDOR_UNAVAILABLE_MESSAGE = "Unable to reach the vendor right now";
const INTERNAL_ERROR_MESSAGE = "Something went wrong on our side";

function assertNever(value: never): never {
  throw new Error(`Unhandled service result: ${JSON.stringify(value)}`);
}

export function createCommissionQuoteController(
  config: CommissionQuoteServiceConfig
): RequestHandler {
  return async function handleCommissionQuote(req: Request, res: Response) {
    const result = await generateCommissionQuote(req.body, config);

    switch (result.status) {
      case "ok":
        res.status(200).json(result.quote);
        return;

      case "invalid_request": {
        const body: ErrorResponse = {
          error: {
            code: ErrorCode.VALIDATION_ERROR,
            message: "Invalid request payload",
            fields: result.fields,
          },
        };
        res.status(400).json(body);
        return;
      }

      case "vendor_rejected_credentials": {
        console.error("[VendorRejectedCredentials] the vendor rejected the BFF's api-key");
        const body: ErrorResponse = {
          error: { code: ErrorCode.INTERNAL_ERROR, message: INTERNAL_ERROR_MESSAGE },
        };
        res.status(500).json(body);
        return;
      }

      case "vendor_rejected_request": {
        console.error("[VendorRejectedRequest] the vendor rejected the BFF's payload as invalid");
        const body: ErrorResponse = {
          error: { code: ErrorCode.INTERNAL_ERROR, message: INTERNAL_ERROR_MESSAGE },
        };
        res.status(500).json(body);
        return;
      }

      // The next two are the vendor having a bad moment — expected background
      // noise, logged at warn level, and worth retrying.
      case "vendor_unavailable": {
        console.warn("[VendorUnavailable] vendor returned an error");
        const body: ErrorResponse = {
          error: { code: ErrorCode.VENDOR_ERROR, message: VENDOR_UNAVAILABLE_MESSAGE },
        };
        res.status(502).json(body);
        return;
      }

      case "vendor_timeout": {
        console.warn("[VendorUnavailable] vendor timed out");
        const body: ErrorResponse = {
          error: { code: ErrorCode.VENDOR_TIMEOUT, message: "The vendor took too long to respond" },
        };
        res.status(504).json(body);
        return;
      }

      default:
        assertNever(result);
    }
  };
}
