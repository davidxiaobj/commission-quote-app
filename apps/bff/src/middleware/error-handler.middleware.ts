import type { ErrorRequestHandler } from "express";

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
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Request body is not valid JSON" },
    });
    return;
  }

  console.error("[UnexpectedError]", err);
  res.status(500).json({
    error: { code: "VENDOR_ERROR", message: "Something went wrong" },
  });
};
