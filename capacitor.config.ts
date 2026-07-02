import type { CapacitorConfig } from "@capacitor/cli";

// Mobile shell (spec §12): Capacitor wraps the same `dist/` web build.
// Saves use the Capacitor Preferences native store (see src/platform/saveAdapter.ts).
const config: CapacitorConfig = {
  appId: "com.loopbound.game",
  appName: "Loopbound",
  webDir: "dist",
  backgroundColor: "#14121f",
};

export default config;
