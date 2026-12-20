# Pull Request Checks

Loopbound treats a green pull request as a merge gate, not a suggestion.

## Authoritative CI

GitHub Actions is the current CI authority for pull-request acceptance.

The authoritative core workflow is `.github/workflows/ci.yml` — **Loopbound PR verification**. It runs on normal GitHub pull-request activity and pushes to `main`. A missing GitHub run is **not** a pass, and historical Forgejo results are not acceptance evidence for a GitHub PR.

The retained `.forgejo/workflows/*` files are migration history, not current acceptance authority. The desktop/platform workflow migration is separate from the Hollow gameplay repair; any future `src-tauri/**` change must verify the then-current GitHub platform contract before acceptance.

## Required core checks

The core workflow has four independent jobs:

- **Core / static and content**
  - `npm run validate:content`
  - `npm run typecheck`
  - `npm run lint`
  - `npm run format:check`
  - `npm run build:web`
- **Core / tests**
  - `npm run test:content`
  - `npm test`
- **Browser / Playwright smoke**
  - `npm run test:e2e` for the incremental game
  - `npm run jrpg:test` for the standalone Hollow production bundle
- **Security / production npm audit**
  - `npm audit --omit=dev --audit-level=high`

The static, unit-test and security jobs use the repository's Node 22.23.2 Bookworm runtime contract. The browser job uses the repository-matched Playwright 1.64.0 Noble image. Keep the image tag, reported CLI version and manifest lookup aligned with the exact `@playwright/test` version in `package.json`. Checkout credentials are not persisted, and repository-controlled shell commands run without inherited source-control tokens.

Playwright failure diagnostics are uploaded for seven days.

## Local equivalent

From a clean checkout with Node 22:

```bash
npm ci --no-audit --no-fund
npm run validate:content
npm run typecheck
npm run lint
npm run format:check
npm run test:content
npm test
npm run test:e2e
npm run jrpg:test
npm run build:web
npm audit --omit=dev --audit-level=high
```

A local pass is useful development evidence, but it does not replace the exact-head GitHub Actions result on the pull request.

## Hollow Android playtests

The separate `.github/workflows/hollow-apk.yml` workflow builds the [standalone
Android playtest](docs/gameplay/hollow-jrpg.md) with read-only repository access.
It type-checks, runs the Hollow gameplay tests, builds with `npm run jrpg:apk`,
checks the APK signature, application ID, launcher and embedded game entry point,
then uploads the APK for 30 days. It uses the runner’s debug key and publishes
no release. The four core checks remain the pull request gate.

## BookWave game bundles

Once these workflows are on the default branch, a verified current main commit
gets a stable release (tag bookwave-main-<commit>). A verified open pull request
gets a prerelease (tag bookwave-pr-<number>-<commit>). A PR prerelease never
replaces the latest stable release. A debug build can request packaging of the
current PR head after its main verification workflow passes.

The producer checks out the exact validated revision in a read-only job. The
separate publisher runs no game code, checks the source again, and uploads
loopbound-web.zip to the private repository. It confirms the uploaded SHA-256
before publishing. The archive has the web bundle files at its root and records
the full revision in BOOKWAVE_LOOPBOUND_VERSION. The private Actions artifacts
continue to support BookWave clients that already use that feed.
