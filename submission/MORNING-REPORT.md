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

## Qualifying overnight run — VERIFIED

- **Evidence source:** `runs/overnight-2026-12-19.jsonl` — completed, uninterrupted
  overnight run. Dashboard label: "Overnight run".
- **Runner revision:** `fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` (clean `main` ==
  `origin/main` in `~/Desktop/nightshift-runner`).
- **Session window:** 2026-12-19T06:21:36.100Z → 12:28:50.728Z (22,034,628 ms total;
  21,945 s comparison loop; dashboard duration 6 h 7 m 14 s).
- **Batches / cases:** 510 batches of 32 / 16,320 unique cases.
- **Discrepancies:** 0 mismatches.
- **Omega traces:** 1,020 distinct (analyst + reviewer per batch).
- **Continuity:** uninterrupted, no resume events, max gap 145,478 ms (under the
  5-minute safeguard).
- **Tirion:** `tirion: verified`; regression replayed through both interfaces.
- **SonarQube gate receipt:** `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7`, `Sonar way`
  OK on `fc5c3d1`.
- **Verification:** `node src/check-log.mjs runs/overnight-2026-12-19.jsonl
  fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` → exit 0; `node src/check-report.mjs
  .state/shift-overnight-2026-12-19/report.html` → passed at 320/375/768/1280 px.

An earlier attempt (`first-night`) was terminated externally at batch 14 when the
launching session's process group ended; it is not evidence and was not published.
