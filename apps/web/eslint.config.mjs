import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { sharedRules } from "@commission-quote-app/eslint-config";

// The only package that does not take the shared config wholesale.
// `eslint-config-next` already brings the TypeScript parser and its own
// recommended set, so spreading ours on top would register typescript-eslint
// twice; the shared *rules* are applied instead, which is the part that is
// actually about this repo rather than about Next.js.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.mts"],
    languageOptions: { parserOptions: { projectService: true } },
    rules: sharedRules,
  },
]);

export default eslintConfig;
