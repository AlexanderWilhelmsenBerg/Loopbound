import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// One web build serves all three platforms:
//  - web:      `vite build` -> dist/ (deploy anywhere)
//  - desktop:  Tauri loads dist/ (see src-tauri/tauri.conf.json)
//  - mobile:   Capacitor wraps dist/ (see capacitor.config.ts)
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    target: "es2020",
    outDir: "dist",
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  // Tauri expects a fixed port in dev; Capacitor uses the built bundle.
  clearScreen: false,
});
