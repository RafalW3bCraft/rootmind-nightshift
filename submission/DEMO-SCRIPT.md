# Demo script (≤ 3 minutes)

All footage must come from real runs. Do not stage outputs or present the recovery
sample as the six-hour run. The overnight run completed and was verified on
2026-12-19; `submission/record-demo.mjs` records a real-capture screen demo to
`submission/demo.mp4` (silent; narration optional).

## 0:00–0:20 — Problem

"Maintainers trust two interfaces over the same GitHub data: the web UI and the
MCP tool their agent calls. When they disagree about which issue comes first, both
lose trust. Night Shift measures that disagreement continuously and turns it into
evidence a maintainer can review."

Show: `https://rootmind.cv/` or the local dashboard loading the Morning report;
point at the source label ("Overnight run · 19 Dec 2026 · 06:21:36–12:28:50 UTC",
duration 6 h 7 m 14 s, raw log `overnight-2026-12-19.jsonl`).

## 0:20–0:50 — The finding

Show the Controlled replay hero: "Original 32 / Review branch 0", the 32-case
chart, and the code change link. Say: "In all 32 controlled cases the original
browser ranked an issue with unknown ownership above an explicitly unassigned one.
MCP did not. The review branch matches MCP in all 32."

Expand case 322528: Original 375/1280 px vs Review vs MCP reference.
Say: "These are test IDs. The top choice happened to stay the same in this example —
the evidence shows the exact ordering."

## 0:50–1:20 — Steel, the public assistant

Type `compare bug`, then `next one`, then `why?`, then `verify all`.
Show: it recomputes rankings from published evidence, says SonarQube passed for the
checked revision (or "unverified" honestly), and states the sample cannot establish
six hours.
Say: "Steel is deterministic and evidence-backed — it never calls a model and never
claims more than the published log shows." Click Save brief → download.

## 1:20–1:55 — Tirion and Omega in the runner

[Real terminal capture from a sample run with Tirion + llama.cpp; verified live 2026-12-19.]
Show the runner console: preflight Sonar receipt, Tirion regression request and its
validated permutation, the native Omega workflow (`measure` → `analyst` →
`reviewer` → `final`), checkpoints, batch record with two distinct traces.
Say: "Tirion designs the regression test; Rootmind accepts only a permutation and
re-measures it through both interfaces. Omega orchestrates the tool and both agents,
checkpointing after every node and committing every case to SQLite."

## 1:55–2:25 — Crash recovery

Show `runs/recovery-sample-2026-12-17.jsonl` in the Event log, filter "Recovery":
the SIGKILL gap, `resume`, checkpoint `next: final`, reused stages, then the finish.
Say: "The process was killed after the analyst. After restart, Omega resumed at the
reviewer: all eight cases ran once, no measurement or analysis repeated. This is
the short recovery sample — it is labelled as such and is never presented as the
six-hour run."

[Verified live 2026-12-19] Live reproduction: `SHIFT_SPLIT_MODEL=1 node src/shift-recovery.mjs` (60 s) and `node src/recovery.mjs` (37 s).

## 2:25–2:50 — Six-hour evidence and gate

[Verified 2026-12-19] Show `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` output:
exit 0, uninterrupted, 16,320 cases, 510 batches, 0 mismatches, 1,020 traces,
22,034,628 ms duration, max gap 145,478 ms, `tirion: verified`, Sonar receipt for
the runner revision. Show the dashboard labelled "Overnight run" with duration
6 h 7 m 14 s. Show the SonarQube badge "✓ Main fc5c3d1".

## 2:50–3:00 — Trust and close

"Read-only public dashboard, local-only studio, no auto-merge, human approval for
every change. Repository and evidence links are on screen."
