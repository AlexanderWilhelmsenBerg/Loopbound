import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { PlayerAnimationProvider } from "./ui/Sprite";
import { LoopboundGame } from "./engine/LoopboundGame";
import { loadContent } from "./content";
import { prepareEditableContent } from "./content/editableContent";
import { detectSaveAdapter } from "./platform/saveAdapter";
import { setGame } from "./ui/gameInstance";
import "./ui/styles.css";
import "./ui/admin.css";
import "./ui/slice5.css";
import "./ui/menuTheme.css";
import { applyMenuTheme } from "./ui/menuTheme";

async function boot() {
  applyMenuTheme(document.documentElement);
  const content = prepareEditableContent(loadContent());
  const game = new LoopboundGame(content);
  setGame(game);

  const adapter = await detectSaveAdapter();
  await game.init(adapter);
  game.start();

  window.addEventListener("pagehide", () => void game.save());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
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
      <PlayerAnimationProvider>
        <App />
      </PlayerAnimationProvider>
    </React.StrictMode>
  );
}

void boot();
