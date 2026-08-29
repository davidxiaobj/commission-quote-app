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
    vendorClientConfig: {
      vendorUrl: env.VENDOR_API_URL,
      apiKey: env.VENDOR_API_KEY,
      timeoutMs: env.VENDOR_TIMEOUT_MS,
    },
    corsOrigin: env.CORS_ORIGIN,
  });

  app.listen(env.PORT, () => {
    console.log(`BFF listening on port ${env.PORT}`);
  });
}

main();
