import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { VendorErrorResponse } from "@commission-quote-app/shared";

export function createApiKeyAuthMiddleware(expectedApiKey: string): RequestHandler {
  return function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
    const providedKey = req.header("api-key");
    if (!providedKey || providedKey !== expectedApiKey) {
      const body: VendorErrorResponse = { message: "Missing or invalid api-key" };
      res.status(401).json(body);
      return;
    }
    next();
  };
}
