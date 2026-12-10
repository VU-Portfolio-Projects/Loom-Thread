import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Shop copy is full of apostrophes; escaping every one would hurt readability for no gain.
  { rules: { "react/no-unescaped-entities": "off" } },
  globalIgnores([".next/**", ".vercel/**", "out/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);
