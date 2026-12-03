import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "4173";

// Les tests tournent sur la version construite, servie par le serveur Node (comme en production).
export default defineConfig({
  testDir: "e2e",
  // le décor 3D est lourd : trop de navigateurs à la fois, et les tests dépassent leur délai
  workers: 4,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  // le jury peut utiliser n'importe quel navigateur : Chrome, Firefox, Safari (WebKit), sur ordinateur et mobile
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    // le Firefox de Playwright plante parfois pendant le contrôle axe : un second essai, signalé « flaky »
    { name: "firefox", retries: 1, use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
    command: "pnpm build && pnpm start",
    url: `http://localhost:${port}/api/health`,
    env: { PORT: port },
    reuseExistingServer: !process.env.CI,
  },
});
