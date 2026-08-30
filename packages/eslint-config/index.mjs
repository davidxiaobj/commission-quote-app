import tseslint from "typescript-eslint";

/**
 * Ignores every package needs. Build output and dependency trees only — a
 * package that produces something else adds its own alongside these.
 */
export const sharedIgnores = ["**/dist/**", "**/node_modules/**", "**/.next/**"];

/**
 * The rules worth turning on beyond `tseslint.configs.recommended`, kept
 * separate so `apps/web` can apply them on top of `eslint-config-next`
 * without spreading a second copy of the recommended set over it.
 *
 * The first three are type-aware, which is the whole reason this config asks
 * for `projectService`. `tsc --noEmit` already covers what types alone can
 * prove; these cover what needs the type graph *and* flow analysis:
 *
 * - `no-floating-promises` is the one that earns its keep here. Both backends
 *   are Express apps whose handlers are `async`, and a dropped `await` on the
 *   vendor call would compile, pass `tsc`, and then answer the request before
 *   the quote exists. `void` is still allowed as the explicit opt-out, which
 *   is how `page.tsx` fires its retry.
 * - `await-thenable` catches the inverse: awaiting a plain value, usually the
 *   leftover of a function that stopped being async.
 * - `no-misused-promises` stops an async callback being passed where a
 *   sync-returning one is expected — the classic Express middleware bug.
 *
 * The fourth re-states `no-unused-vars` only to teach it the `_` prefix. Both
 * backends' `errorHandler`s must declare four parameters — that arity is how
 * Express recognises an error handler at all — so `_req` and `_next` are
 * deliberately unused and deleting them to satisfy the default rule would
 * stop the handler ever being called. The prefix is the existing convention
 * in this codebase; this makes the linter aware of it rather than making the
 * code apologise for it with inline disables.
 */
export const sharedRules = {
  "@typescript-eslint/no-floating-promises": "error",
  "@typescript-eslint/await-thenable": "error",
  "@typescript-eslint/no-misused-promises": "error",
  "@typescript-eslint/no-unused-vars": [
    "error",
    {
      argsIgnorePattern: "^_",
      varsIgnorePattern: "^_",
      caughtErrorsIgnorePattern: "^_",
    },
  ],
};

/**
 * Deliberately NOT `recommendedTypeChecked`. That set includes the
 * `no-unsafe-*` family, which fires on every `res.body.error.code` in the
 * Supertest integration tests — Supertest types `body` as `any`, so the rules
 * would report the test suite as unsafe rather than reporting anything true.
 * The three rules above are the type-aware checks that pay for themselves at
 * this size; the noisy ones are left out on purpose rather than switched on
 * and then silenced file by file.
 */
export default tseslint.config(
  { ignores: sharedIgnores },
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        // Resolves each file to its nearest tsconfig, so the shared config
        // needs no per-package project path.
        projectService: true,
      },
    },
    rules: sharedRules,
  },
  {
    // Each package's tsconfig includes only `src` and `tests`, so the tool
    // configs sitting at the package root have no type information to lint
    // against. They still get the syntactic rules; only the type-aware ones
    // are switched off, which is exactly what they cannot support.
    files: ["**/*.mjs", "**/*.config.ts", "**/*.config.mts"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // Tests reach for `any` and non-null assertions to build fixtures; that is
    // the point of a fixture, not a defect worth failing the build over.
    files: ["tests/**/*.ts", "tests/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  }
);
