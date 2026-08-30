import express from "express";
import { createApiKeyAuthMiddleware } from "./middleware/auth.middleware";
import { createCommissionQuoteController } from "./controllers/commission-quote.controller";
import { errorHandler } from "./middleware/error-handler.middleware";
import type { FailureSimulatorConfig } from "./services/failure-simulator.service";

export interface CreateAppConfig {
  apiKey: string;
  failureSimulator: FailureSimulatorConfig;
}

export function createApp(config: CreateAppConfig) {
  const app = express();
  app.use(express.json());

  app.post(
    "/commission-quotes",
    createApiKeyAuthMiddleware(config.apiKey),
    createCommissionQuoteController({ failureSimulator: config.failureSimulator })
  );

  app.use(errorHandler);

  return app;
}
