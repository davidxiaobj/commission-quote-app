import { z } from "zod";

// Config is validated at the boundary exactly like a request body is — same
// library, same failure mode. z.coerce.number() turns PORT="abc" into a
// startup failure instead of the silent NaN that Number() would produce.
const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  VENDOR_API_KEY: z
    .string({ error: "VENDOR_API_KEY is required" })
    .min(1, { error: "VENDOR_API_KEY must not be empty" }),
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
