import { defineConfig, devices } from "@playwright/test";

// Les tests tournent sur la version construite, servie par le serveur Node (comme en production).
export default defineConfig({
  testDir: "e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  // le jury peut utiliser n'importe quel navigateur : Chrome, Firefox, Safari (WebKit), sur ordinateur et mobile
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
    command: "pnpm build && pnpm start",
    url: "http://localhost:4173/api/health",
    env: { PORT: "4173" },
    reuseExistingServer: !process.env.CI,
  },
});
