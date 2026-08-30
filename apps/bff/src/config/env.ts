import { z } from "zod";

// Same shape as the mock vendor's config/env.ts — deliberately duplicated
// rather than shared, because these are two independently deployable
// services whose configuration will diverge, not one config with two users.
const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4002),
  VENDOR_API_KEY: z
    .string({ error: "VENDOR_API_KEY is required" })
    .min(1, { error: "VENDOR_API_KEY must not be empty" }),
  VENDOR_API_URL: z.url().default("http://localhost:4003/commission-quotes"),
  CORS_ORIGIN: z.url().default("http://localhost:4001"),
  VENDOR_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
});

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(source: NodeJS.ProcessEnv): Env {
  const result = EnvSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return result.data;
}
