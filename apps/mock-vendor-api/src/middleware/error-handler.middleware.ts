import type { ErrorRequestHandler } from "express";

/**
 * See the BFF's equivalent: `express.json()` throws on a malformed body
 * before any route runs, and Express's default handler would answer with an
 * HTML stack trace rather than the JSON this API promises.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isMalformedBody =
    err instanceof SyntaxError && "body" in err && (err as { status?: number }).status === 400;

  if (isMalformedBody) {
    res.status(400).json({ message: "Request body is not valid JSON" });
    return;
  }

  console.error("[UnexpectedError]", err);
  res.status(500).json({ message: "Internal error" });
};
