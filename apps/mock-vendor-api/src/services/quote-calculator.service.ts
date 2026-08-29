import type { RiskBand } from "@commission-quote-app/shared";

const BASE_RATE_BY_RISK_BAND: Record<RiskBand, number> = {
  LOW: 0.015,
  MEDIUM: 0.025,
  HIGH: 0.04,
};

// Longer loans earn more commission. The bands are our assumption — the brief
// specifies no formula — but every input the contract accepts must be able to
// affect the quote.
function termMultiplier(loanTermInMonths: number): number {
  if (loanTermInMonths <= 12) return 0.5;
  if (loanTermInMonths <= 60) return 1;
  return 1.5;
}

function round(value: number, decimalPlaces: number): number {
  const factor = 10 ** decimalPlaces;
  return Math.round(value * factor) / factor;
}

export interface QuoteCalculationInput {
  loanAmount: number;
  loanTermInMonths: number;
  riskBand: RiskBand;
}

export interface QuoteCalculationResult {
  commissionRate: number;
  totalCommission: number;
}

export function calculateCommission(input: QuoteCalculationInput): QuoteCalculationResult {
  const baseRate = BASE_RATE_BY_RISK_BAND[input.riskBand];
  const commissionRate = round(baseRate * termMultiplier(input.loanTermInMonths), 4);
  const totalCommission = round(input.loanAmount * commissionRate, 2);
  return { commissionRate, totalCommission };
}
