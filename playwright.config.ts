import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:4173",
    // Fixed, so capture times shown "on this device" don't depend on the machine.
    timezoneId: "Europe/Paris",
    trace: "on-first-retry",
    launchOptions: {
      // Lets a pre-installed Chromium be used instead of `playwright install`.
      executablePath: process.env.PW_CHROMIUM_PATH || undefined,
      // Software WebGL so MapLibre can render on CI machines without a GPU.
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build && npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
