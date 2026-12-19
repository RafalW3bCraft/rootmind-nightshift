# Known limitations

## Evidence and eligibility

- **Qualifying six-hour evidence exists:** `runs/overnight-2026-12-19.jsonl`
  completed on 2026-12-19T12:28:50Z from the clean `fc5c3d1` runner checkout
  (`~/Desktop/nightshift-runner`, `main` == `origin/main`): 16,320 cases, 510
  batches, 0 mismatches, 1,020 distinct traces, 6 h 7 m total, max gap 2 m 25 s,
  uninterrupted, `tirion: verified`, Sonar gate for `fc5c3d1`. It passed
  `check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1...`.
- The qualifying run used the original `fc5c3d1` runner SHA, which predates the
  release-branch fixes (configurable Tirion timeout, model-readiness preflight,
  resumed-run allowlist). The cold-start risk was handled with a documented warm-up;
  the branch fixes are covered by tests and the later live sample/recovery pass.
- Published evidence also includes the 65.724 s recovery sample (8 cases, 1 batch)
  and the 32-case controlled replay. The overnight runner enforces the event window
  (2026-12-16T18:31Z to 2026-12-23T18:29Z).
- A consistent log alone cannot prove absence of human intervention; the 5-minute
  gap threshold is a project safeguard, and SonarQube is never certified by the log.
- The 365-minute loop is bounded by the 322,560-case input space; it stops with an
  error rather than sleeping to manufacture duration.

## Tooling

- **Kane CLI** is installed (0.10.20, OAuth/LambdaTest) and run 1 passed against the
  local dashboard (session `347cf74f-...`; transcript in `docs/evidence/`). Browser
  QA also uses committed Playwright coverage (`test/dashboard.test.mjs`,
  `src/check-report.mjs`). Further Kane runs consume LambdaTest credits.
- **Tirion and the local model** are installed and verified live: Tirion 0.5.0.983
  with `local-qwen`, llama.cpp b13494 with Qwen2.5-Coder-1.5B-Instruct Q4_K_M on
  9931 (grammar) and 9932 (unrestricted). Model output still needs the documented
  validation bounds.
- **NVIDIA NIM** adapter has not been verified live and requires explicit quota
  confirmation; default remains local.
- **SonarQube** verified for `main` at `fc5c3d1`. Commits on
  `release/production-readiness` are not analyzed until pushed and merged.
- **GitHub Actions CI** is defined but has not executed on GitHub yet (branch not
  pushed).
- **Render deployment of the release branch** has not been performed; live
  `rootmind.cv` serves the previous main (`fc5c3d1`, sample evidence) and its gate
  badge shows "Check unavailable" until the service deploys `360ddc4`. No Render
  dashboard/API credentials are available in this environment; deploy, then run
  the `/healthz`, `/api/report`, `/api/gate` smoke test.
- **WeMakeDevs portal submission and feedback form** are blocked on authentication:
  the Register/Submit and feedback pages require a signed-in WeMakeDevs account,
  and no browser session or credentials exist in this environment. All submission
  artifacts are ready in `submission/`.
- **Demo capture** is automated and silent (`submission/record-demo.mjs`); human
  narration or approval remains optional.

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
