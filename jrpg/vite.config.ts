import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

import { generateMaps } from "./generate.ts";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [
    react(),
    {
      name: "hollow-maps",
      configResolved(config) {
        if (!config.isPreview) generateMaps(new URL("./generated/", import.meta.url));
      },
    },
  ],
  base: "./",
  server: {
    port: 4190,
    strictPort: true,
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
  },
  build: { target: "es2020" },
});
