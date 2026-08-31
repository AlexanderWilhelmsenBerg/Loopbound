# Pull Request Checks

Loopbound treats a green pull request as a merge gate, not a suggestion.

## Required core checks

The main PR workflow runs these as independent jobs so one failure does not hide problems in another area:

- **Content / JSON validation** — validates authoring JSON and cross references.
- **Content / resolved framework** — tests the content after framework composition/patching.
- **Tests / Vitest** — engine, story, save/recovery and progression regression suite.
- **TypeScript / strict typecheck** — `tsc --noEmit` under the repository's strict TypeScript configuration.
- **Build / production web** — verifies Vite can create the production web bundle.
- **Quality / ESLint** — catches unsafe/basic code-quality regressions and React hook misuse.
- **Quality / formatting** — checks the repository configuration files that should stay mechanically formatted.
- **Browser / Playwright smoke** — boots the real browser app, selects a character, navigates screens and exercises Content Studio live apply.
- **Security / production npm audit** — fails for high/critical vulnerabilities in production npm dependencies.

All JavaScript CI tooling is pinned in `devDependencies` and installed by `npm ci`. Workflows should not install a second ad-hoc ESLint, Prettier, Playwright or test toolchain on top of the lockfile.

## Platform checks

The Tauri workflow runs when desktop/Rust or build dependency files change. It installs the Linux Tauri prerequisites and runs `cargo check` against `src-tauri/Cargo.toml`.

Android/iOS native projects are not committed yet, so native mobile builds are intentionally not part of the PR gate. Add those checks when those projects become source-controlled.

## Dependency maintenance

Dependabot checks npm, Cargo and GitHub Actions weekly. Npm updates are grouped by compatibility ecosystem so major updates do not arrive as broken half-migrations:

- `@capacitor/*` upgrades together;
- React, ReactDOM and both React type packages upgrade together;
- Vite and `@vitejs/plugin-react` upgrade together;
- Vitest and Playwright are grouped as test tooling;
- ESLint, typescript-eslint, React Hooks linting and Prettier are grouped as lint/format tooling;
- GitHub Actions updates are grouped into one maintenance PR.

TypeScript major-version updates are intentionally ignored by Dependabot for now. TypeScript 7 changes compiler behavior and requires a deliberate migration of CSS side-effect import typings plus a compatible typescript-eslint release. Minor/patch TypeScript updates remain eligible.

GitHub security-update settings can additionally be enabled in repository settings.

## Branch rules

After these checks have appeared at least once on the default branch, configure the `main` ruleset to:

- require pull requests;
- require the core status checks above;
- require conversations to be resolved;
- block force pushes and branch deletion;
- keep administrator bypass available for repository recovery only.

A review approval is intentionally not required for a solo/agent-maintained repository; automated verification is the useful gate here.
