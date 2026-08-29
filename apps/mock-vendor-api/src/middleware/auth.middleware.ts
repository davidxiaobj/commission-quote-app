import type { NextFunction, Request, RequestHandler, Response } from "express";

export function createApiKeyAuthMiddleware(expectedApiKey: string): RequestHandler {
  return function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
    const providedKey = req.header("api-key");
    if (!providedKey || providedKey !== expectedApiKey) {
      res.status(401).json({ message: "Missing or invalid api-key" });
      return;
    }
    next();
  };
}
