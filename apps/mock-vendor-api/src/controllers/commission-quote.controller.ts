import { randomUUID } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import { CommissionQuoteRequestSchema } from "@commission-quote-app/shared";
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
      res.status(400).json({ message: "Invalid request payload" });
      return;
    }

    const outcome = simulateVendorBehavior(config.failureSimulator);

    if (outcome.kind === "error") {
      res.status(500).json({ message: "Vendor temporarily unavailable" });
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
