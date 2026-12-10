import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// The same suite against the production address (or E2E_BASE_URL).
export default defineConfig({
  ...base,
  use: { ...base.use, baseURL: process.env.E2E_BASE_URL ?? "https://loom-thread-sarees.vercel.app" },
  globalSetup: undefined,
  webServer: undefined,
});
