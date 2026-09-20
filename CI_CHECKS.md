# Pull Request Checks

Loopbound treats a green pull request as a merge gate, not a suggestion.

## Authoritative CI

Forgejo Actions is the sole current CI authority for this repository.

The authoritative workflows are:

- `.forgejo/workflows/pull-request.yml` — **Loopbound PR verification**, the required core pull-request gate.
- `.forgejo/workflows/platform.yml` — **Loopbound platform verification**, the conditional desktop/Rust gate when `src-tauri/**` or the platform workflow itself changes.
- `.forgejo/workflows/dependency-audit.yml` — weekly/manual full dependency-health visibility; this is informational and not a pull-request gate.

A missing Forgejo run is **not** a pass. Historical GitHub statuses are not current acceptance evidence. The retained files under `.github/workflows/` are retired migration markers only.

## Required core checks

The core workflow is grouped into four jobs so a multi-worker self-hosted runner can execute useful work in parallel without paying checkout plus `npm ci` nine times:

- **Core / static and content**
  - Content / JSON validation — `npm run validate:content`
  - TypeScript / strict typecheck — `npm run typecheck`
  - Quality / ESLint — `npm run lint`
  - Quality / formatting — `npm run format:check`
  - Build / production web — `npm run build:web`
- **Core / tests**
  - Content / resolved framework — `npm run test:content`
  - Tests / Vitest — `npm test`
- **Browser / Playwright smoke** — `npm run test:e2e`
- **Security / production npm audit** — `npm audit --omit=dev --audit-level=high`

The grouped jobs keep each check as a named step. Later static/test steps use `always()` after the locked dependency install so one failure does not unnecessarily hide other acceptance evidence.

The web build uses `npm run build:web` because strict typecheck already runs as its own required step; running `npm run build` here would compile TypeScript twice.

## Deterministic CI runtimes

JavaScript jobs run in a Node 22.23.2 Bookworm image pinned to an amd64 manifest digest.

The browser job uses Microsoft's Playwright `v1.63.0-noble` image, matching the repository-pinned `@playwright/test` 1.63.0, and pins the container to immutable digest `sha256:1e639776ab90f116a8c3c4a68b959a9f62d396590e3b8d5933573763b8cfe093`. Browser binaries and Linux dependencies therefore come from the image instead of being downloaded and installed on every pull-request run.

The Tauri job uses the same digest-pinned Node 22.23.2 Bookworm image required by Forgejo's JavaScript checkout action. It downloads archived `rustup-init` 1.29.0, verifies fixed amd64 SHA-256 `4acc9acc76d5079515b46346a485974457b5a79893cfb01112423c89aeb5aa10`, and installs the exact Rust 1.98.1 toolchain. This removes the previous `curl | sh` bootstrap while keeping both the installer and compiler deterministic.

Checkout and artifact actions are SHA-pinned. Checkout credentials are not persisted.

Repository-controlled shell commands run with `FORGEJO_TOKEN` and `GITHUB_TOKEN` removed from their environments.

## Browser diagnostics

Playwright runs with one worker under the repository's current Playwright configuration. On failure, `test-results/` and `playwright-report/` are uploaded for seven days.

The E2E suite synchronizes on Content Studio editor state before mutating it. This prevents a test from clicking a content item and then reading the previous textarea value before React applies the selection.

## Platform check

When `src-tauri/**` or `.forgejo/workflows/platform.yml` changes, the platform workflow runs:

- **Desktop / Tauri cargo check** — installs the Linux Tauri system libraries, then runs `cargo check --jobs 2 --manifest-path src-tauri/Cargo.toml` under pinned Rust 1.98.1.

A purpose-built Loopbound Tauri CI image could remove the remaining apt bootstrap if platform validation becomes frequent enough to justify maintaining and publishing another CI image. Until then, this lane is path-conditional; with runner capacity above one it can execute beside the core PR gate instead of serially delaying it.

Android/iOS native projects are not committed yet, so native mobile builds are intentionally not part of the pull-request gate.

## Dependency security

The pull-request security gate is scoped to shipped production dependencies and fails on high/critical findings.

A separate weekly/manual **Loopbound dependency health** workflow captures a full npm audit, including development tooling, and uploads the JSON report for 14 days. Development-tool findings are maintenance visibility rather than a pull-request merge blocker unless this contract is explicitly changed.

## Runner concurrency

The repository workflow layout is designed for up to six concurrent `linux-amd64` jobs. The core pull-request workflow uses four jobs; a simultaneous conditional platform run makes five, leaving one worker of headroom.

The runner is allocated 6 vCPU and 16 GB RAM. Nested job containers may report the M920Q host's larger memory total, so job-visible `/proc/meminfo` is diagnostic only. Runner `capacity` is an infrastructure setting rather than a repository workflow setting. Capacity 6 allows these jobs to overlap. The Tauri lane caps Cargo at two build jobs so it cannot consume all runner CPUs while core/browser/security lanes are active. If concurrent work shows memory pressure, reduce capacity rather than weakening validation.

## Local equivalent

From a clean checkout with Node 22:

```sh
npm ci --no-audit --no-fund
npm run validate:content
npm run test:content
npm test
npm run typecheck
npm run lint
npm run format:check
npm run build:web
npx playwright install chromium
npm run test:e2e
npm audit --omit=dev --audit-level=high
```

On Linux without browser system dependencies, use `npx playwright install --with-deps chromium`.

For a Tauri/platform change:

```sh
cargo check --jobs 2 --manifest-path src-tauri/Cargo.toml
```

A local pass is useful evidence, but it does not replace Forgejo runs for the exact pull-request HEAD.

## Manual reruns

Use Forgejo Actions and select the relevant workflow, choose the pull-request head branch, and run it.

For acceptance, verify that every required run's commit SHA equals the exact pull-request HEAD being reviewed. A successful run for an older commit does not carry forward after the branch changes.

## Repository settings and branch protection

Forgejo Actions must be enabled and a `linux-amd64` runner must be online.

After the grouped statuses have appeared successfully, protect `main` using the exact Forgejo status names:

- `Core / static and content`
- `Core / tests`
- `Browser / Playwright smoke`
- `Security / production npm audit`

The Tauri check is path-conditional, so do not make it an unconditional required status unless Forgejo's skipped-workflow branch-protection behavior has first been verified. A pull request that changes the Tauri/platform paths is not accepted until **Desktop / Tauri cargo check** passes.

Require conversations to be resolved and block force-push/deletion. Keep administrator bypass for repository recovery only.

## Dependency maintenance

Dependency-update automation is separate from pull-request verification. The historical `.github/dependabot.yml` file does not define the current CI gate. Any future dependency-bot migration should be handled separately.
