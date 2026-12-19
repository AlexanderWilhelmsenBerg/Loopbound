import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

const baseURL = "http://127.0.0.1:4192";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.pw.mjs",
  workers: process.env.CI ? 1 : 2,
  fullyParallel: true,
  timeout: 60000,
  use: {
    baseURL,
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    screenshot: "only-on-failure",
  },
  webServer: {
    command:
      "npm run jrpg:build && vite preview --config jrpg/vite.config.ts --host 127.0.0.1 --port 4192 --strictPort",
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    url: baseURL,
  },
});
