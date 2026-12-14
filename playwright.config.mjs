import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3730";
const backend = "http://127.0.0.1:54329";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL, locale: "he-IL", channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: [
    { command: "node e2e/fixtures.mjs", url: backend + "/ready" },
    {
      command: "npm run build && npm start -- -H 127.0.0.1 -p 3730",
      url: baseURL + "/he",
      timeout: 180_000,
      env: {
        NEXT_PUBLIC_API_BASE_URL: backend,
        NEXT_PUBLIC_SUPABASE_URL: backend,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "ci-placeholder",
      },
    },
  ],
});
