import { describe, expect, it } from "vitest";
import { calculateCommission } from "../../../src/services/quote-calculator.service";

// 36 months sits in the neutral (x1) band, so these isolate the risk band.
const NEUTRAL_TERM = 36;

describe("calculateCommission", () => {
  it("applies the base rate for each risk band", () => {
    const quoteFor = (riskBand: "LOW" | "MEDIUM" | "HIGH") =>
      calculateCommission({ loanAmount: 250000, loanTermInMonths: NEUTRAL_TERM, riskBand });

    expect(quoteFor("LOW")).toEqual({ commissionRate: 0.015, totalCommission: 3750 });
    expect(quoteFor("MEDIUM")).toEqual({ commissionRate: 0.025, totalCommission: 6250 });
    expect(quoteFor("HIGH")).toEqual({ commissionRate: 0.04, totalCommission: 10000 });
  });

  it("scales the rate by loan term", () => {
    const rateFor = (loanTermInMonths: number) =>
      calculateCommission({ loanAmount: 100000, loanTermInMonths, riskBand: "LOW" })
        .commissionRate;

    expect(rateFor(12)).toBe(0.0075); // short: x0.5
    expect(rateFor(13)).toBe(0.015); //  neutral starts here
    expect(rateFor(60)).toBe(0.015); //  ...and ends here
    expect(rateFor(61)).toBe(0.0225); // long: x1.5
  });

  it("rounds totalCommission to 2 decimal places, avoiding floating point noise", () => {
    const result = calculateCommission({
      loanAmount: 100.1,
      loanTermInMonths: NEUTRAL_TERM,
      riskBand: "LOW",
    });
    // 100.1 * 0.015 is 1.5015000000000002 in raw floating point arithmetic
    expect(result.totalCommission).toBe(1.5);
  });
});
