import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { Game } from "./engine/Game";
import { loadContent } from "./content";
import { detectSaveAdapter } from "./platform/saveAdapter";
import { setGame } from "./ui/gameInstance";
import "./ui/styles.css";

async function boot() {
  const content = loadContent();
  const game = new Game(content);
  setGame(game);

  const adapter = await detectSaveAdapter();
  await game.init(adapter);
  game.start();

  // Autosave on backgrounding/close — mobile OSes kill backgrounded webviews
  // without warning (spec §12.1).
  window.addEventListener("pagehide", () => void game.save());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      // Browsers throttle setInterval in hidden tabs to ~1Hz and then ~1/min,
      // so leaving the clock running there silently discarded most of the
      // elapsed time. Stop it and let the offline path account for the gap.
      void game.save();
      game.stop();
    } else {
      game.applyOfflineProgress();
      game.start();
    }
  });

  const root = createRoot(document.getElementById("root")!);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

void boot();
