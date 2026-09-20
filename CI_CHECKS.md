# Pull Request Checks

Loopbound treats a green pull request as a merge gate, not a suggestion.

## Authoritative CI

Forgejo Actions is the sole current CI authority for this repository.

The authoritative core pull-request workflow is:

- `.forgejo/workflows/pull-request.yml` — **Loopbound PR verification**

The workflow runs for pull requests, pushes to `main`, and manual `workflow_dispatch` runs.

A missing Forgejo run is **not** a pass. If repository Actions is disabled or no compatible runner can acquire a job, treat that as an infrastructure blocker and do not substitute historical GitHub status.

The retained `.github/workflows/ci.yml` file is a retired migration marker only. It is deliberately non-authoritative and must not be used as a merge gate.

## Required core checks

The Forgejo pull-request workflow keeps the acceptance areas independent so one failure does not hide problems in another area:

- **Content / JSON validation** — `npm run validate:content`; validates authored content, action semantics and cross references.
- **Content / resolved framework** — `npm run test:content`; tests content after framework composition/patching.
- **Tests / Vitest** — `npm test`; engine, story, save/recovery and progression regression suite.
- **TypeScript / strict typecheck** — `npm run typecheck`.
- **Quality / ESLint** — `npm run lint`.
- **Quality / formatting** — `npm run format:check`.
- **Build / production web** — `npm run build`; includes strict typecheck and the production Vite bundle.
- **Browser / Playwright smoke** — `npm run test:e2e`; installs Chromium plus its Linux dependencies inside the CI job and exercises the real browser app.
- **Security / production npm audit** — `npm audit --omit=dev --audit-level=high`; high/critical production dependency findings fail the gate.

All JavaScript CI tooling is installed from the committed lockfile with `npm ci`. The Forgejo jobs use a Node 22 Debian container on the self-hosted `linux-amd64` runner so the gate does not depend on a GitHub-hosted image or the runner host's preinstalled Node version.

The migration intentionally does not introduce a package cache. Correctness and runner portability are the first baseline; caching can be added later without changing validation semantics.

## Browser diagnostics

When Playwright fails, the Forgejo workflow uploads `test-results/` and `playwright-report/` as a seven-day diagnostic artifact.

The browser lane must not be removed merely because a runner image lacks Chromium. The workflow installs Chromium and required Debian packages explicitly with the repository-pinned Playwright CLI.

## Platform checks

The repository still contains the Tauri desktop project under `src-tauri/`. Desktop/Rust validation remains a relevant platform concern, but the current core workflow migration does not pretend a Rust/Tauri runner capability has been proven while Loopbound repository Actions is disabled.

Before a desktop-specific status is made required, establish and exercise a Forgejo workflow that runs `cargo check --manifest-path src-tauri/Cargo.toml` with the required Linux Tauri libraries on the actual runner. Until that workflow has executed successfully, absence of a desktop status must not be described as a successful platform check.

Android/iOS native projects are not committed yet, so native mobile builds are intentionally not part of the PR gate. Add those checks when those projects become source-controlled.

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

A local pass is useful evidence, but it does not replace the Forgejo run for the exact PR HEAD.

## Manual reruns

Use Forgejo Actions → **Loopbound PR verification** → **Run workflow** and select the PR head branch.

For acceptance, verify the run's commit SHA equals the exact PR HEAD being reviewed. A successful run for an older commit does not carry forward after the branch changes.

Automatic pull-request runs use the PR head selected by Forgejo. Concurrency cancels an older in-progress run for the same workflow/ref when a newer run starts.

## Repository settings and branch protection

Forgejo Actions must be enabled for `alexander/Loopbound`, and a `linux-amd64` runner must be available.

After the required statuses have appeared successfully, protect `main` so pull requests require the nine core checks above before merge, require conversations to be resolved, and block force-push/deletion. Keep administrator bypass for repository recovery only.

Do not configure required status names before Forgejo has emitted them at least once; use the exact Forgejo check names shown by the successful workflow.

## Dependency maintenance

Dependency-update automation is separate from the PR verification workflow. Any future dependency bot configuration must target the Forgejo-hosted repository and must not make GitHub-hosted status or security settings authoritative.
