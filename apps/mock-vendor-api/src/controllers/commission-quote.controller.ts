import { randomUUID } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import {
  CommissionQuoteRequestSchema,
  type VendorErrorResponse,
} from "@commission-quote-app/shared";
import { calculateCommission } from "../services/quote-calculator.service";
import {
  simulateVendorBehavior,
  type FailureSimulatorConfig,
} from "../services/failure-simulator.service";

export interface ControllerConfig {
  failureSimulator: FailureSimulatorConfig;
}

export function createCommissionQuoteController(config: ControllerConfig): RequestHandler {
  return async function handleCommissionQuote(req: Request, res: Response) {
    const parseResult = CommissionQuoteRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      const body: VendorErrorResponse = { message: "Invalid request payload" };
      res.status(400).json(body);
      return;
    }

    const outcome = simulateVendorBehavior(config.failureSimulator);

    if (outcome.kind === "error") {
      const body: VendorErrorResponse = { message: "Vendor temporarily unavailable" };
      res.status(500).json(body);
      return;
    }

    if (outcome.kind === "delay") {
      await new Promise((resolve) => setTimeout(resolve, outcome.delayMs));
    }

    const { loanAmount, loanTermInMonths, riskBand } = parseResult.data;
    const { commissionRate, totalCommission } = calculateCommission({
      loanAmount,
      loanTermInMonths,
      riskBand,
    });

    res.status(200).json({
      quoteId: randomUUID(),
      commissionRate,
      totalCommission,
    });
  };
}
