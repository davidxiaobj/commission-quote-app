import { describe, expect, it } from "vitest";
import { simulateVendorBehavior } from "../../../src/services/failure-simulator.service";

describe("simulateVendorBehavior", () => {
  const config = { errorProbability: 0.15, delayProbability: 0.05, delayMs: 7000 };

  it("returns an error outcome when the roll falls in the error band", () => {
    expect(simulateVendorBehavior({ ...config, random: () => 0.05 })).toEqual({ kind: "error" });
  });

  it("returns a delay outcome when the roll falls in the delay band", () => {
    expect(simulateVendorBehavior({ ...config, random: () => 0.18 })).toEqual({
      kind: "delay",
      delayMs: 7000,
    });
  });

  it("returns a success outcome when the roll falls outside both bands", () => {
    expect(simulateVendorBehavior({ ...config, random: () => 0.5 })).toEqual({ kind: "success" });
  });

  it("treats the two bands as adjacent with no gap between them", () => {
    // errorProbability + delayProbability = 0.20 exactly
    expect(simulateVendorBehavior({ ...config, random: () => 0.1999 }).kind).toBe("delay");
    expect(simulateVendorBehavior({ ...config, random: () => 0.2 }).kind).toBe("success");
  });
});
