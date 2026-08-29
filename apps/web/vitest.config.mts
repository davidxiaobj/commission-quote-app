import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // .mts so Vite loads this as ESM. tsconfig path aliases (@/*) are resolved
  // natively by Vite, so no vite-tsconfig-paths plugin is needed.
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
  },
});
