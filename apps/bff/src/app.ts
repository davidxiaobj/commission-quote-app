import express from "express";
import cors from "cors";
import { createCommissionQuoteController } from "./controllers/commission-quote.controller";
import { errorHandler } from "./middleware/error-handler.middleware";
import type { requestCommissionQuote, VendorClientConfig } from "./clients/vendor.client";

export interface CreateAppConfig {
  vendorClientConfig: VendorClientConfig;
  corsOrigin: string;
  requestVendorQuote?: typeof requestCommissionQuote;
}

export function createApp(config: CreateAppConfig) {
  const app = express();
  // CORS first: preflight OPTIONS requests carry no body and should be
  // answered before the JSON body parser runs.
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.post(
    "/api/commission-quotes",
    createCommissionQuoteController({
      vendorClientConfig: config.vendorClientConfig,
      requestVendorQuote: config.requestVendorQuote,
    })
  );

  // Registered last: Express only routes to an error handler after everything
  // before it has had its chance.
  app.use(errorHandler);

  return app;
}
