import { describe, expect, it } from "vitest";
import { CommissionQuoteRequestSchema, RiskBandSchema } from "../src/index";

describe("RiskBandSchema", () => {
  it("accepts LOW, MEDIUM, HIGH", () => {
    expect(RiskBandSchema.safeParse("LOW").success).toBe(true);
    expect(RiskBandSchema.safeParse("MEDIUM").success).toBe(true);
    expect(RiskBandSchema.safeParse("HIGH").success).toBe(true);
  });

  it("rejects anything else", () => {
    expect(RiskBandSchema.safeParse("EXTREME").success).toBe(false);
    expect(RiskBandSchema.safeParse("low").success).toBe(false);
  });
});

describe("CommissionQuoteRequestSchema", () => {
  const validRequest = {
    loanAmount: 250000,
    loanTermInMonths: 360,
    riskBand: "LOW",
  };

  it("accepts a valid request", () => {
    expect(CommissionQuoteRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it("rejects a non-positive loanAmount", () => {
    expect(CommissionQuoteRequestSchema.safeParse({ ...validRequest, loanAmount: 0 }).success).toBe(
      false
    );
    expect(
      CommissionQuoteRequestSchema.safeParse({ ...validRequest, loanAmount: -100 }).success
    ).toBe(false);
  });

  it("rejects a non-integer loanTermInMonths", () => {
    const result = CommissionQuoteRequestSchema.safeParse({
      ...validRequest,
      loanTermInMonths: 12.5,
    });
    expect(result.success).toBe(false);
  });

  it("rejects loanTermInMonths below 1", () => {
    const result = CommissionQuoteRequestSchema.safeParse({ ...validRequest, loanTermInMonths: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects loanTermInMonths above 480", () => {
    const result = CommissionQuoteRequestSchema.safeParse({
      ...validRequest,
      loanTermInMonths: 481,
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid riskBand", () => {
    const result = CommissionQuoteRequestSchema.safeParse({ ...validRequest, riskBand: "EXTREME" });
    expect(result.success).toBe(false);
  });
});
