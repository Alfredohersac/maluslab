import { searchPages, pagePaths } from "./pages";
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
      name: "rapier-wasm",
      apply: "build",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/rapier3d-compat/dist/rapier.mjs")) return;
        // Hand Rapier's loader the same WASM as a URL so it can stream and cache it.
        const embedded = /\w+\.toByteArray\("(AGFzbQ[\w+/=]+)"\)\.buffer/;
        const encoded = embedded.exec(code)?.[1];
        if (!encoded) return this.error("Missing embedded Rapier WASM");
        const bytes = Buffer.from(encoded, "base64");
        if (
          !bytes.equals(
            readFileSync(id.replace(/rapier.mjs$/, "rapier_wasm3d_bg.wasm")),
          )
        )
          this.error("Rapier WASM mismatch");
        const ref = this.emitFile({
          type: "asset",
          name: "rapier.wasm",
          source: bytes,
        });
        return code.replace(embedded, "import.meta.ROLLUP_FILE_URL_" + ref);
      },
    },
    searchPages(),
    {
      name: "admin-map",
      apply: "build",
      async generateBundle() {
        const { geoNaturalEarth1, geoPath } = await import("d3-geo");
        const { feature } = await import("topojson-client");
        const iso = (await import("i18n-iso-countries")).default;
        const atlas = JSON.parse(
          readFileSync("node_modules/world-atlas/countries-110m.json", "utf8"),
        );
        const land = feature(atlas, atlas.objects.countries);
        const path = geoPath(
          geoNaturalEarth1().fitSize([900, 440], land),
        ).digits(1);
        const shapes = land.features.map((f) => [
          iso.numericToAlpha2(f.id) || "--",
          path(f),
        ]);
        this.emitFile({
          type: "asset",
          fileName: "admin-map.json",
          source: JSON.stringify(shapes),
        });
      },
    },
    {
      name: "offline",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        const assets = [
          ...pagePaths,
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
