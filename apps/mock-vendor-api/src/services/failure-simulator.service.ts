export interface FailureSimulatorConfig {
  errorProbability: number;
  delayProbability: number;
  delayMs: number;
  random?: () => number;
}

export type SimulatedOutcome =
  | { kind: "success" }
  | { kind: "error" }
  | { kind: "delay"; delayMs: number };

export function simulateVendorBehavior(config: FailureSimulatorConfig): SimulatedOutcome {
  const random = config.random ?? Math.random;
  const roll = random();

  if (roll < config.errorProbability) {
    return { kind: "error" };
  }
  if (roll < config.errorProbability + config.delayProbability) {
    return { kind: "delay", delayMs: config.delayMs };
  }
  return { kind: "success" };
}
