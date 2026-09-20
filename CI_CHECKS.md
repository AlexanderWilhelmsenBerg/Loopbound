# Pull Request Checks

Loopbound treats a green pull request as a merge gate, not a suggestion.

## Authoritative CI

Forgejo Actions is the sole current CI authority for this repository.

The authoritative workflows are:

- `.forgejo/workflows/pull-request.yml` — **Loopbound PR verification**, the required core pull-request gate.
- `.forgejo/workflows/platform.yml` — **Loopbound platform verification**, the conditional desktop/Rust gate when `src-tauri/**` or the platform workflow itself changes.

The core workflow runs for pull requests, pushes to `main`, and manual `workflow_dispatch` runs. The platform workflow has the same push/manual support but only runs automatically for PRs and main pushes that touch its Tauri/platform paths.

A missing Forgejo run is **not** a pass. If repository Actions is disabled or no compatible runner can acquire a job, treat that as an infrastructure blocker and do not substitute historical GitHub status.

The retained files under `.github/workflows/` are retired migration markers only. They are deliberately non-authoritative and must not be used as merge gates.

## Required core checks

The Forgejo core pull-request workflow keeps the acceptance areas independent so one failure does not hide problems in another area:

- **Content / JSON validation** — `npm run validate:content`; validates authored content, action semantics and cross references.
- **Content / resolved framework** — `npm run test:content`; tests content after framework composition/patching.
- **Tests / Vitest** — `npm test`; engine, story, save/recovery and progression regression suite.
- **TypeScript / strict typecheck** — `npm run typecheck`.
- **Quality / ESLint** — `npm run lint`.
- **Quality / formatting** — `npm run format:check`.
- **Build / production web** — `npm run build`; includes strict typecheck and the production Vite bundle.
- **Browser / Playwright smoke** — `npm run test:e2e`; installs Chromium plus its Linux dependencies inside the CI job and exercises the real browser app.
- **Security / production npm audit** — `npm audit --omit=dev --audit-level=high`; high/critical production dependency findings fail the gate.

All JavaScript CI tooling is installed from the committed lockfile with `npm ci`. Forgejo jobs target the self-hosted `linux-amd64` runner. JavaScript jobs use a Node 22 Debian container so the gate does not depend on a GitHub-hosted image or the runner host's preinstalled Node version.

The migration intentionally does not introduce an npm cache. Correctness and runner portability are the baseline; caching can be added later without changing validation semantics.

## Browser diagnostics

When Playwright fails, the Forgejo workflow uploads `test-results/` and `playwright-report/` as a seven-day diagnostic artifact.

The browser lane must not be removed merely because a runner image lacks Chromium. The workflow installs Chromium and required Debian packages explicitly with the repository-pinned Playwright CLI.

## Platform check

When `src-tauri/**` or `.forgejo/workflows/platform.yml` changes, the platform workflow runs:

- **Desktop / Tauri cargo check** — installs the Linux Tauri libraries in the job container, installs the stable Rust toolchain, then runs `cargo +stable check --manifest-path src-tauri/Cargo.toml`.

This is a conditional platform gate in addition to the nine always-required core checks. Android/iOS native projects are not committed yet, so native mobile builds are intentionally not part of the PR gate. Add those checks when those projects become source-controlled.

## Local equivalent

From a clean checkout with the repository's supported Node 22 environment:

```sh
npm ci
npm run validate:content
npm run test:content
npm test
npm run typecheck
npm run lint
npm run format:check
npm run build
npx playwright install chromium
npm run test:e2e
npm audit --omit=dev --audit-level=high
```

On Linux, use `npx playwright install --with-deps chromium` when browser system dependencies are not already present.

For a Tauri/platform change, also install the Linux Tauri prerequisites for your distribution and run:

```sh
cargo +stable check --manifest-path src-tauri/Cargo.toml
```

A local pass is useful evidence, but it does not replace the Forgejo run for the exact PR HEAD.

## Manual reruns

Use Forgejo Actions and select **Loopbound PR verification** or **Loopbound platform verification**, then choose the PR head branch and run the workflow.

For acceptance, verify the run's commit SHA equals the exact PR HEAD being reviewed. A successful run for an older commit does not carry forward after the branch changes.

Automatic pull-request runs use the PR head selected by Forgejo. Concurrency cancels an older in-progress run for the same workflow/ref when a newer run starts.

## Repository settings and branch protection

Forgejo Actions must be enabled for `alexander/Loopbound`, and a `linux-amd64` runner must be available.

After the nine core statuses have appeared successfully, protect `main` so pull requests require those exact core check names before merge, require conversations to be resolved, and block force-push/deletion. Keep administrator bypass for repository recovery only.

The Tauri check is path-conditional, so do not configure it as an unconditional required status unless Forgejo's branch-protection behavior for skipped path-filtered workflows has first been verified. A PR that changes the Tauri/platform paths is not accepted until its platform workflow passes.

Do not configure required status names before Forgejo has emitted them at least once; use the exact Forgejo check names shown by successful workflow runs.

## Dependency maintenance

Dependency-update automation is separate from pull-request verification. The historical `.github/dependabot.yml` file does not define the current CI gate. Any future dependency-bot migration should be handled separately and must not make GitHub-hosted status or security settings authoritative.
