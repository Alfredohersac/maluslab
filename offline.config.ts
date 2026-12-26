import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.offline.ts",
  timeout: 410000,
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5186 --strictPort",
    url: "http://127.0.0.1:5186",
    timeout: 60000,
  },
  use: {
    channel: "chrome",
    baseURL: "http://127.0.0.1:5186",
    launchOptions: {
      args: [
        "--enable-unsafe-swiftshader",
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
});
