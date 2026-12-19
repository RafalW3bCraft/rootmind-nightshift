# Known limitations

## Evidence and eligibility

- **No qualifying six-hour overnight log exists yet.** Published evidence is the
  65.724 s recovery sample (8 cases, 1 batch) and the 32-case controlled replay.
  The overnight runner targets 365 minutes of comparison after preflight and enforces
  the event window (2026-12-16T18:31Z to 2026-12-23T18:29Z). It cannot be run in this
  workspace because `tirion` and `llama-server` are not installed.
- A consistent log alone cannot prove absence of human intervention; the 5-minute
  gap threshold is a project safeguard, and SonarQube is never certified by the log.
- The 365-minute loop is bounded by the 322,560-case input space; it stops with an
  error rather than sleeping to manufacture duration.

## Tooling

- **Kane CLI** is not installed and has not been run. Browser QA here uses Playwright
  (`test/dashboard.test.mjs`, `test/check-report.mjs`), which is committed and
  reproducible. Kane requires a LambdaTest account/credentials.
- **Tirion and the local model** are not present in this environment; model
  integration, live sample runs and the crash-recovery scripts are unverified here.
- **NVIDIA NIM** adapter has not been verified live and requires explicit quota
  confirmation; default remains local.
- **SonarQube** verified for `main` at `fc5c3d1`. Commits on
  `release/production-readiness` are not analyzed until pushed and merged.
- **GitHub Actions CI** is defined but has not executed on GitHub yet.

## Operating model

- The public Render service is stateless, read-only and ephemeral. It never starts a
  job. A long unattended run requires a separate dedicated machine (or worker) that
  stays awake for the full 365 minutes.
- Public Steel is a deterministic, evidence-backed intent assistant — it does not
  call a model. The model-backed analyst/reviewer exist only in the private runner
  and local studio.
- Browser auto-check runs only while the dashboard tab is open.
- There is no external alerting/monitoring integration; failures surface in the
  event log, the report error section, `/api/report` 503 and the dashboard state.

## Model quality

- The small local model (Qwen2.5-Coder 1.5B) can produce unrelated prose or mistake
  identifiers for scores; narrative output stays private and model output is never
  executed or merged. Tirion proposals are validated as exact permutations and
  re-measured by both interfaces.
- Cold model start (~125 s observed on two cores) can exceed the default 120 s
  Tirion timeout; set `SHIFT_TIRION_TIMEOUT_MS` or warm the server first.
