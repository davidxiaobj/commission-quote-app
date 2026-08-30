import "dotenv/config";
import { loadEnv } from "./config/env";
import { createApp } from "./app";

function main() {
  let env;
  try {
    env = loadEnv(process.env);
  } catch (err) {
    console.error(`FATAL: ${(err as Error).message}`);
    process.exit(1);
  }

  const app = createApp({
    apiKey: env.VENDOR_API_KEY,
    failureSimulator: {
      errorProbability: 0.15,
      delayProbability: 0.10,
      delayMs: 8000,
    },
  });

  app.listen(env.PORT, () => {
    console.log(`Mock Vendor API listening on port ${env.PORT}`);
  });
}

main();
