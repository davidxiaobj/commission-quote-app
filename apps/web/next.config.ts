import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // packages/shared is published as raw TypeScript (main points at src/index.ts),
  // so Next has to compile it rather than treat it as a prebuilt dependency.
  transpilePackages: ["@commission-quote-app/shared"],
};

export default nextConfig;
