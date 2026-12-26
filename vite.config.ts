import { newtonCloud } from "./newtonCloud";
import { readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  server: {
    watch: {
      ignored: ["**/MALUS-*.png", "**/*.zip", "**/test-results/**"],
    },
    port: Number(loadEnv(mode, process.cwd()).VITE_PORT) || 5175,
  },
  plugins: [
    newtonCloud(),
    react(),
    tailwind(),
    {
      name: "offline",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        const assets = [
          "/",
          "/index.html",
          "/home.html",
          "/lab.html",
          "/mahammad.jpg",
          "/malus.svg",
          "/malus-word.svg",
          "/icon192.png",
          "/icon512.png",
          "/manifest.webmanifest",

          ...Object.keys(bundle)
            .filter((x) => x.startsWith("assets/"))
            .map((x) => "/" + x),
        ];
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source:
            "const VERSION=" +
            Date.now() +
            ", ASSETS=" +
            JSON.stringify(assets) +
            ";\n" +
            readFileSync("worker.js", "utf8"),
        });
      },
    },
  ],
  build: {
    target: "es2022",
    rollupOptions: { input: ["index.html", "home.html", "lab.html"] },
  },
}));
