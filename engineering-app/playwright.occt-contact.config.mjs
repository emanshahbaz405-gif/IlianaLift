import { defineConfig } from "./tests/occt/node_modules/@playwright/test/index.mjs";

export default defineConfig({
  testDir: "./tests/occt",
  testMatch: "**/occt-interference.smoke.spec.mjs",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: "./test-results-contact",
  use: {
    baseURL: "http://127.0.0.1:4180",
    browserName: "chromium",
    headless: true,
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4180 --strictPort",
    url: "http://127.0.0.1:4180",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
