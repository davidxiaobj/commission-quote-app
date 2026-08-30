import type { ErrorRequestHandler } from "express";
import type { VendorErrorResponse } from "@commission-quote-app/shared";

/**
 * See the BFF's equivalent: `express.json()` throws on a malformed body
 * before any route runs, and Express's default handler would answer with an
 * HTML stack trace rather than the JSON this API promises.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isMalformedBody =
    err instanceof SyntaxError && "body" in err && (err as { status?: number }).status === 400;

  if (isMalformedBody) {
    const body: VendorErrorResponse = { message: "Request body is not valid JSON" };
    res.status(400).json(body);
    return;
  }

  console.error("[UnexpectedError]", err);
  const body: VendorErrorResponse = { message: "Internal error" };
  res.status(500).json(body);
};
