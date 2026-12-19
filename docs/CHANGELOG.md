# Changelog

## Unreleased — release/production-readiness (2026-12-19)

### Fixed

- Resumed overnight runs can finish: the clean-checkout identity check permits the
  run's own exported `runs/<id>.jsonl` (and `.tmp`) as untracked while still
  rejecting any other untracked or modified file. Resumed logs remain ineligible as
  uninterrupted evidence (`checkWindow` unchanged).
- Cold local model startups no longer fail only after a fixed 120 s timeout:
  `SHIFT_TIRION_TIMEOUT_MS` configures the Tirion request timeout (default 120 s,
  floor 1 s), and overnight preflight probes the model server before the Sonar gate
  (`modelReady`, `SHIFT_LOCAL_URL` override).
- Steel no longer throws on a valid uninterrupted log when asked to check recovery
  or verify everything; it reports "No restart was recorded" instead of claiming a
  recovery.
- Public server closes cleanly on `SIGTERM`/`SIGINT`.

### Changed

- The dashboard no longer reads one hard-coded log. `loadReport` validates every
  `runs/*.jsonl`, prefers a completed overnight run, then a resumed overnight log,
  then the newest sample, and exposes a `source` block (file, mode, resumed, start,
  finish, duration, label) used by the stamp, duration, resume note, Steel answers
  and the raw-log footer link.
- README documents dynamic evidence selection, CI, and the new environment
  variables.

### Added

- `.github/workflows/ci.yml`: Node 22/24 build+test matrix and a browser+MCP
  integration job using pinned Playwright Chromium and both Account Desk checkouts.
- `test/dashboard.test.mjs`: Playwright regression coverage for the dashboard at
  375/390/768/1280/1440 px.
- `test/evidence.test.mjs`, plus new cases in `test/identity.test.mjs`,
  `test/model.test.mjs`, `test/io.test.mjs`.
- `docs/` (architecture, audit, plan, test report, production readiness,
  deployment, recovery, limitations) and `submission/` package.

## Prior history

See `git log` — latest before this branch: `fc5c3d1` (test rejection of resumed
overnight evidence), `c55c8c7`, `b419532`, `f9e07df`, `8dd9ea7`.
