import type { ErrorRequestHandler } from "express";
import { ErrorCode, type ErrorResponse } from "@commission-quote-app/shared";

/**
 * Last line of defence, and specifically the one `express.json()` needs: a
 * malformed body makes the parser throw before any route runs. Without this,
 * Express's default handler replies with an HTML page containing the stack
 * trace and absolute filesystem paths, which both leaks internals and breaks
 * the JSON error contract every client depends on.
 *
 * Must take four arguments — that arity is how Express recognises an error
 * handler.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isMalformedBody =
    err instanceof SyntaxError && "body" in err && (err as { status?: number }).status === 400;

  if (isMalformedBody) {
    const body: ErrorResponse = {
      error: { code: ErrorCode.VALIDATION_ERROR, message: "Request body is not valid JSON" },
    };
    res.status(400).json(body);
    return;
  }

  console.error("[UnexpectedError]", err);
  // INTERNAL_ERROR, not VENDOR_ERROR: nothing here says the vendor misbehaved,
  // and a client that cannot tell our fault from theirs will retry ours.
  const body: ErrorResponse = {
    error: { code: ErrorCode.INTERNAL_ERROR, message: "Something went wrong on our side" },
  };
  res.status(500).json(body);
};
