import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";

const API_KEY = "test-api-key";
const VALID_BODY = { loanAmount: 250000, loanTermInMonths: 360, riskBand: "LOW" };

function buildApp(overrides?: { random?: () => number; delayMs?: number }) {
  return createApp({
    apiKey: API_KEY,
    failureSimulator: {
      errorProbability: 0.15,
      delayProbability: 0.05,
      delayMs: overrides?.delayMs ?? 20,
      random: overrides?.random ?? (() => 0.99),
    },
  });
}

describe("POST /commission-quotes", () => {
  it("returns 401 when the api-key header is missing", async () => {
    const res = await request(buildApp()).post("/commission-quotes").send(VALID_BODY);
    expect(res.status).toBe(401);
  });

  it("returns 401 when the api-key header is wrong", async () => {
    const res = await request(buildApp())
      .post("/commission-quotes")
      .set("api-key", "wrong-key")
      .send(VALID_BODY);
    expect(res.status).toBe(401);
  });

  it("returns 400 for an invalid body", async () => {
    const res = await request(buildApp())
      .post("/commission-quotes")
      .set("api-key", API_KEY)
      .send({ loanAmount: -1, loanTermInMonths: 360, riskBand: "LOW" });
    expect(res.status).toBe(400);
  });

  it("returns JSON, not an HTML stack trace, for a malformed body", async () => {
    const res = await request(buildApp())
      .post("/commission-quotes")
      .set("api-key", API_KEY)
      .set("Content-Type", "application/json")
      .send("{bad");

    expect(res.status).toBe(400);
    expect(res.type).toBe("application/json");
    expect(JSON.stringify(res.body)).not.toContain("SyntaxError");
  });

  it("returns 200 with a quote on success", async () => {
    const res = await request(buildApp({ random: () => 0.99 }))
      .post("/commission-quotes")
      .set("api-key", API_KEY)
      .send(VALID_BODY);

    expect(res.status).toBe(200);
    // 360 months falls in the long-term band: 1.5% base x 1.5 = 2.25%.
    expect(res.body).toMatchObject({ commissionRate: 0.0225, totalCommission: 5625 });
    expect(typeof res.body.quoteId).toBe("string");
  });

  it("returns 500 when the failure simulator rolls an error", async () => {
    const res = await request(buildApp({ random: () => 0.05 }))
      .post("/commission-quotes")
      .set("api-key", API_KEY)
      .send(VALID_BODY);
    expect(res.status).toBe(500);
  });

  it("responds after the configured delay when the simulator rolls a delay", async () => {
    const start = Date.now();
    const res = await request(buildApp({ random: () => 0.18, delayMs: 30 }))
      .post("/commission-quotes")
      .set("api-key", API_KEY)
      .send(VALID_BODY);
    const elapsed = Date.now() - start;

    expect(res.status).toBe(200);
    expect(elapsed).toBeGreaterThanOrEqual(30);
  });
});
