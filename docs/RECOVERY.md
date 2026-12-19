# Recovery

## What is verified today

The published `runs/recovery-sample-2026-12-17.jsonl` is a genuine sample-mode run
in which the process was killed with SIGKILL after the Omega analyst checkpoint and
restarted. `node src/check-log.mjs runs/recovery-sample-2026-12-17.jsonl` verifies:
65.724 s total, exactly one `resume` event, 8 unique cases each recorded once, the
restart resuming at the reviewer node, distinct analyst/reviewer traces, and a
verified Tirion proposal. `test/overnight.test.mjs` proves the overnight verifier
rejects this resumed log as qualifying evidence.

A defect found in this iteration is fixed: an overnight run interrupted by an
exception (not SIGKILL) exported its public log on the way out; on restart the final
clean-checkout identity check then rejected that file, so a resumed overnight run
could never finish. `identity('overnight')` now permits exactly the run's own
`runs/<id>.jsonl` (and its `.tmp` sibling) as untracked; anything else still fails.
See `test/identity.test.mjs`.

## Reproducing the interruption (requires Tirion + local model)

In a dedicated test checkout (never alongside a qualifying run), with
`DESK_BEFORE`/`DESK_ROOT`, `CHROMIUM`, the two llama.cpp servers (9931 with
`orders.gbnf`, 9932 unrestricted) and Tirion configured:

```sh
SHIFT_SPLIT_MODEL=1 node src/recovery.mjs        # CLI workflow: kill at reviewer start
SHIFT_SPLIT_MODEL=1 node src/shift-recovery.mjs  # native Omega batch: kill after analyst
```

Both scripts spawn a fresh run, SIGKILL it at the documented point, restart the same
run ID, and assert that completed stages were reused (no repeated measurement or
agent call), the remaining work finished, and the log records the interruption.
`src/shift-recovery.mjs` asserts one checkpoint per stage
(measure/analyst/reviewer), 8 cases, exactly one `resume`, and
`uninterrupted: false`.

## State and durability model

- Each completed case is inserted into SQLite together with its event in one
  transaction (`PRAGMA synchronous=FULL`).
- Omega checkpoints after every workflow node are persisted in the `saved` table;
  a retry fetches only unfinished cases.
- CLI stage results are journaled atomically (`.tmp` + rename) and reused on restart.
- The exclusive `.state/lock.sqlite` transaction serializes runs; the OS releases
  it on process death, including SIGKILL.
- The public log is exported atomically in `finally` — except under SIGKILL, where
  it is written by the restarted process at completion.
- A changed input digest (code, pins, model provider, regression doc, snapshot)
  stops reuse: "Inputs changed. Use a new name."

## Backups

Everything needed to reproduce is in the repository: source, pins, matrix, replay
and published `runs/*.jsonl`. Private state (`.state/`, ledgers, journals, prompts,
raw model output) is intentionally not published; treat a runner machine's `.state/`
as operational state to keep until the run's log is exported and verified.
