import { expect, it } from "vitest";
import type { SaveAdapter } from "../src/platform/saveAdapter";
import { newTestGame } from "./helpers";

it("drains existing writes and suppresses background saves during restart", async () => {
  let stored: string | null = null;
  let settleWrite!: () => void;
  const writeDeferred = new Promise<void>((resolve) => { settleWrite = resolve; });
  let count = 0;
  const adapter: SaveAdapter = {
    name: "delayed",
    load: async () => stored,
    save: async (_key, data) => { count++; await writeDeferred; stored = data; },
    clear: async () => { stored = null; },
  };
  const game = newTestGame();
  await game.init(adapter);
  game.selectGender("girl");
  const restart = game.wipeSave();
  void game.save();
  settleWrite();
  await restart;
  expect(count).toBe(1);
  expect(stored).toBeNull();
  expect(game.state.meta.protagonistGender).toBeNull();
});

it("keeps the current game and resumes saving if clearing storage fails", async () => {
  let stored: string | null = null;
  const adapter: SaveAdapter = {
    name: "failed-clear",
    load: async () => stored,
    save: async (_key, data) => { stored = data; },
    clear: async () => { throw new Error("Storage error"); },
  };
  const game = newTestGame();
  await game.init(adapter);
  game.selectGender("girl");
  await expect(game.wipeSave()).rejects.toThrow("Storage error");
  expect(game.state.meta.protagonistGender).toBe("girl");
  await game.save();
  expect(stored).toContain('"protagonistGender":"girl"');
});
