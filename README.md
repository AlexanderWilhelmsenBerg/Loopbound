# LOOPBOUND

A time-loop incremental/idle game (Terraformental / Increlution lineage) wrapped in a medieval-fantasy
narrative: your best friend is kidnapped, you find an amulet in the woods, the bandits kill you —
and you wake at the exact moment you first put it on. Every death is data.

**One TypeScript/React codebase, three platforms:**

| Platform | Shell | Command |
|---|---|---|
| Browser | static web build | `npm run build` → deploy `dist/` anywhere |
| Desktop (Windows `.exe`, macOS, Linux) | [Tauri 2](https://tauri.app) | `npm run desktop:build` |
| Mobile (Android / iOS) | [Capacitor](https://capacitorjs.com) | `npm run mobile:add:android && npm run mobile:sync` |

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine + story + content-integrity tests (vitest)
npm run validate:content   # structural lint of the JSON content packs
npm run build      # production web build -> dist/
```

### Desktop (.exe)

Requires [Rust](https://rustup.rs) plus Tauri's [platform prerequisites](https://tauri.app/start/prerequisites/).

```bash
npm run desktop:dev     # dev window
npm run desktop:build   # installers/binaries in src-tauri/target/release/bundle/
```

Building **on Windows** produces the `.exe` (NSIS installer + portable binary). Icons are already
generated (`src-tauri/icons/`); to regenerate from the pixel-art source: `npm run icon:gen && npm run desktop:icons`.

### Mobile

Requires Android Studio (Android) / Xcode (iOS).

```bash
npm run mobile:add:android   # once — creates android/
npm run mobile:sync          # web build + copy into the native project
npm run mobile:open:android  # open in Android Studio, then run/archive
```

Same for iOS with `mobile:add:ios` / `mobile:open:ios`.

---

## Architecture (matches GAME_SPEC.md)

```
src/
  engine/     GameClock+orchestrator (Game.ts), LoopManager (reset/carryover),
              EventEngine (generic trigger/condition/effect evaluator),
              modifiers (skill-driven time compression), serialize (saves+migrations)
  model/      GameState types (PersistentProgress vs LoopState) + content-pack schema
  content/    JSON content packs: balance.json, core.json (world/schools/generators/
              muscle-memory tree), act1.json (the entire Act 1 story), manifest.json
  ui/         React views (World, Routes, Schools, Memory, Journal, Settings),
              dialogue + loop-summary overlays, canvas pixel-sprite
  platform/   SaveAdapter interface: IndexedDB (web+Tauri webview),
              Capacitor Preferences (mobile native), localStorage fallback
content-schema/  standalone CLI validator for content packs
src-tauri/       desktop shell (Tauri 2)
capacitor.config.ts  mobile shell
tests/           vitest: loop/reset model, Act 1 story flow, content integrity
```

### The two rules that hold everything together

1. **`LoopState` is wiped and rebuilt from `PersistentProgress` on every reset** —
   `LoopManager.createLoopState()` is the only place a loop is constructed. Muscle Memory,
   Aptitude, Journal, lore, unlocked regions and persistent flags survive; everything else dies
   with you.
2. **Content is data.** Regions, actions (with multi-method resolution + `sourceType` XP rates +
   once-solved puzzle flags), generators, schools/tiers, the muscle-memory tree, NPCs, story
   events, dialogue (with loop-count variants) and journal topics are all JSON evaluated by a
   generic trigger/condition/effect engine. Adding Act 2 = a new pack file + a manifest entry +
   one import line in `src/content/index.ts`. New primitives, if ever needed, are single registry
   additions in `EventEngine.ts` / `conditions.ts`.

### Core systems

- **Doom clock (§6.3):** every loop is the same fixed length (2 in-loop days ≈ 48 real minutes at
  the default 60× time scale). Skill never extends it — it compresses your action/travel time
  (§6.7) so you fit more into the same budget. Always visible in the top bar.
- **Muscle Memory (fast axis):** action reps → points at loop end (sqrt curve per loop, lifetime
  diminishing returns) → permanent efficiency tree.
- **Aptitude (slow axis):** 7 schools, persistent XP/tiers; XP source matters
  (instruction 2.5× > dedicated study 1.5× > applied use 1× > exposure 0.25×).
- **Route graph (§6.6):** regions with travel-time edges drawn from the doom-clock budget;
  different loops take different routes; the **Journal** keeps whatever any route taught, forever.
- **Offline progress (§7.6):** analytic fast-forward for generators/study, capped at 12h.
- **Saves (§12):** versioned JSON with Decimal-safe serialization, migration registry, autosave
  (30s + backgrounding + loop end), manual export/import in Settings.

### Content authoring

See `src/content/act1.json` for the full working example (the kidnapping → amulet → bandit wall →
wizard-ritual climax with two endings). Run `npm run validate:content` after editing; deeper
referential checks run in `npm test` (tests/content.test.ts).

### Deliberately post-MVP

Audio playback (the `musicCue`/stinger plumbing is wired end-to-end; it needs rendered loops),
cloud sync, per-school study minigames beyond the action layer, additional Act 2+ packs.
