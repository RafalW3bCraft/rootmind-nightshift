# Morning report — status

## Current published evidence (2026-12-19)

- **Evidence source:** `runs/recovery-sample-2026-12-17.jsonl` — a short recovery
  sample, not an overnight run. Dashboard label: "Recovery sample".
- **Session window:** 2026-12-17T02:40:38.882Z → 02:41:44.606Z (65.724 s).
- **Cases:** 8 controlled cases, 1 batch, 0 mismatches; each case ID recorded once.
- **Recovery:** intentional SIGKILL after the analyst checkpoint; restart resumed
  at the reviewer; 10 stage results reused; final batch has distinct analyst and
  reviewer traces.
- **Tirion:** proposal verified and replayed through both interfaces.
- **Controlled replay (separate 32-case set):** original browser differed from MCP
  in 32/32; review branch `57f25a1` matched MCP in 32/32.
- **SonarQube main:** `Sonar way` passed on `fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e`,
  analysis `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7` (2026-12-18T18:09:12Z).
- **Human decision pending:** review the one-file candidate change
  `57f25a1` (unknown ownership ranks below explicitly unassigned). Nothing merged.

## Qualifying overnight run

In progress. A detached run `overnight-2026-12-19` started at 2026-12-19T06:21:36Z
on the clean runner checkout `~/Desktop/nightshift-runner` at `fc5c3d1`
(`main` == `origin/main`). Preflight passed with `tirion: verified` and the Sonar
gate receipt. An earlier attempt (`first-night`) was terminated externally at batch
14 when the launching session's process group ended; it is not evidence. After the
detached run completes:

```sh
node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e
```

This file will be replaced with the verified overnight totals (start, finish,
duration, batches, cases, discrepancies, traces, gate receipt, revision) only after
`check-log.mjs` passes with the original runner commit SHA. No values are
pre-filled or estimated.
