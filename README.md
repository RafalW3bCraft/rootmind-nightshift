# Rootmind Night Shift

[Open Steel](https://rootmind.cv/) · [Recovery sample](runs/recovery-sample-2026-12-17.jsonl)

Use **Auto-check** to verify the report and SonarQube immediately and repeat every three or four hours while this tab stays open. Pausing stops future checks. Sleeping browsers catch up when the tab becomes active. Closing or reloading the page ends the schedule. These read-only verifications are independent of the private Omega runner.

Which issue needs a maintainer first? Night Shift checks whether Account Desk's public browser and MCP handoffs recommend the same next step when they see the same GitHub data.

## First finding

The [target baseline](https://github.com/RafalW3bCraft/account-desk/tree/40e94ec2fbd2dcd39885288163adee6bb3c470c7) returned five commits and zero open items in a December 16, 2026 UTC snapshot. Both interfaces recommended checking release scope for 40e94ec.

A separate controlled replay supplied three ordinary issues. Issue 41 omitted assignment information, 42 had an owner and 43 explicitly had none. In Chromium at 375 and 1280 pixels, the browser suggested assigning 41. MCP selected 43. The distinction matters because missing information gives no evidence that an issue needs an owner. This discrepancy was observed with test data only.

The original target build succeeded. Its suite recorded 135 passes, 7 skips and 0 failures. Three skipped tests involved browser tooling and four needed user namespaces.

## Scope

This new MIT project uses [Account Desk](https://github.com/RafalW3bCraft/account-desk) as a separate test target. Its code remains under its own terms. Any candidate changes stay on [the review branch](https://github.com/RafalW3bCraft/account-desk/tree/hackathon/nightshift-2026). No production deployment, account actions or automatic merges.

Development tools include Tirion with local Qwen2.5-Coder via llama.cpp and Codex for planning, integration, review, testing and documentation. Live sample, SIGKILL recovery and Kane browser QA have been verified locally, and the six-hour overnight run (`runs/overnight-2026-12-19.jsonl`, 16,320 cases, 510 batches, 6 h 7 m, uninterrupted) passed `check-log.mjs` against the original runner revision. Check the gate against the exact main revision.

## Project layout

- `src/` contains the Node.js application, command-line tools and server.
- `test/` contains the Node.js test suite.
- `public/` contains browser assets served by the dashboard.
- `runs/` contains published run evidence. Private state and generated reports stay under `.state/`.

Run commands from the repository root so evidence paths and runner state resolve consistently.

## Rootmind dashboard

Run these commands with Node 22.18+ (tested on Node 22 and 24) in the Night Shift repository.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Open http://127.0.0.1:3000. Expand a case to review both browser widths alongside MCP. Choose Event log and filter by Recovery to see where the sample resumed. The dashboard loads the newest validated log in `runs/`, prefers a completed overnight run over the recovery sample, and labels which evidence it is showing, including its source file, start and finish times and total duration. It also presents the 32 separate controlled comparisons. It never starts a job or merges code. A missing report returns HTTP 503. The signed-out dashboard needs no account or API key.

For Render, use a Node web service with the build command `npm ci --ignore-scripts && npm run build`, start command `npm start`, and health check `/healthz`. The public process serves only the UI and read-only endpoints. Keep model credentials and the long-running job off that service. An idle, ephemeral service cannot guarantee an uninterrupted shift.

## Work with Steel

Steel is an interactive assistant for the Account Desk review. [Open Rootmind](https://rootmind.cv/) or run the dashboard locally. Start with **Analyze drift**, type `compare bug`, then try `next case`, `why?` and **Inspect cases**. **Verify all** recomputes the recorded rankings and recovery sequence and requests the Sonar result. **Save brief** downloads a Markdown summary with links for review. Press Enter to send or Shift+Enter to insert a line break.

The public assistant recognizes a limited set of questions in the browser. It uses the published evidence, keeps the conversation in memory and does not call a model. A refresh clears the conversation. The main badge on localhost refers to GitHub main. A deployed badge refers to the Render revision. Neither certifies local changes.

### Private studio

After setting up both target checkouts, Chromium, Tirion and the two local model servers described below, run `SHIFT_SPLIT_MODEL=1 npm run studio` in a dedicated development checkout. Visit http://127.0.0.1:3030 on that machine. Keep this port private. Never run the studio alongside an unattended job on the same runner.

- Pick a case and choose **Ask Omega**. The analyst and reviewer receive the measured comparison for the selected ID. The reviewer gives a suggestion for human review. The model never sets a test outcome.
- Choose **Run local checks** to verify the target files, build Night Shift, run its test suite against each checkout, collect a fresh public snapshot, exercise the two interfaces, replay a Tirion-designed regression and obtain an Omega review. Watch the status below the composer. Each click starts a fresh run and reports its local HTML path on success. An unavailable dependency or missing evidence stops verification.
- Use the CLI for resumable jobs. The public server has no studio worker. Neither mode accepts shell commands or pushes code. Review and publish independently.

## Verify the runner

[SonarQube Cloud on main](https://sonarcloud.io/summary/overall?id=RafalW3bCraft_account-desk-nightshift&branch=main) analyzes Night Shift automatically after a push. [GitHub Actions](.github/workflows/ci.yml) runs the build and test suite on Node 22 and 24 plus a browser and MCP integration job against both Account Desk checkouts. Account Desk is a separate project. Locally, the dashboard checks the current GitHub main revision. On Render it checks the deployed commit from `RENDER_GIT_COMMIT`. The badge says which revision it checked. Both paths require the same revision on SonarQube main. A deployment behind the latest analysis displays “Check unavailable”. Positive results are cached for up to one minute. After a failed lookup, wait ten seconds and select Refresh to try again. Verify the exact checked-out revision after analysis finishes.

```sh
node src/sonar.mjs "$(git rev-parse HEAD)"
```

The verifier reads public API data without credentials. It requires a matching revision, the default Sonar way gate and OK on that analysis ID. Overnight preflight passes the receipt to the Omega analyst and reviewer and logs the analysis ID. The verifier reads the analysis history before and after requesting the branch status, checks that the analysis ID stayed the same and matches the branch timestamp and commit to that analysis. The first scan flagged Git lookup. Tirion proposed the fixed path. The runner now requires Git at `/usr/bin/git` on Linux. Its tests cover empty PATH, branch selection and pending files.

The optional NVIDIA NIM adapter uses `nvidia/nemotron-3-super-120b-a12b` for Omega. Leave `SHIFT_MODEL=local` unless a no-billing allowance is confirmed. To opt in on the private runner only, set `SHIFT_MODEL=nim`, `SHIFT_FREE_QUOTA=confirmed` and supply `NVIDIA_API_KEY` in protected environment settings. That flag records operator confirmation and cannot enforce a provider spending limit. NIM receives comparison summaries and agent review context. The Tirion test designer continues to use the local server. NIM has not been verified live.

Development used ECC guidance for test-first design, API boundaries, browser verification and regression review. Tirion drafted changes with local Qwen. Codex corrected drafts, implemented the dashboard, integrated the runner and verified real API responses. The public gate reader operates separately from Tirion Vortex.

## Reproduce the check

Use Linux, Node 22.18+ (tested on Node 22 and 24), npm, curl and a trusted local Chromium executable. Check out this project, then run these commands in its root with fresh sibling paths.

```sh
npm ci --ignore-scripts
git clone https://github.com/RafalW3bCraft/account-desk.git ../desk-before
git -C ../desk-before checkout --detach 40e94ec2fbd2dcd39885288163adee6bb3c470c7
git -C ../desk-before worktree add --detach ../desk-review 57f25a183a1adad593ea41ba8c5a98701628577d
export DESK_BEFORE=../desk-before DESK_ROOT=../desk-review
export CHROMIUM="$(command -v chromium)"
DESK_ROOT="$DESK_BEFORE" DESK_BASELINE=1 npm test
npm test
(cd "$DESK_ROOT" && npm test && npm run build)
```

The browser suite skips when DESK_ROOT is missing. Inspect skips before interpreting any result. With the review branch, a missing assignees field now ranks below explicitly assigned or unassigned issues. The [one-file change](https://github.com/RafalW3bCraft/account-desk/commit/57f25a183a1adad593ea41ba8c5a98701628577d) is available for review. Neither the test nor the report merges it.

## Run the agents

Use a local llama.cpp server with the official [Qwen2.5-Coder 1.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF). Start this in another terminal with MODEL pointing to the Q4_K_M file.

```sh
llama-server -m "$MODEL" -a qwen2.5-coder-1.5b-instruct --host 127.0.0.1 --port 9931 --ctx-size 12288 --parallel 1 --jinja
```

Install [Tirion](https://www.tirioncode.com/docs/) and configure its build role for the same local model. Use a private workspace. Model output can be wrong. Only measured results drive the comparisons.

```sh
node src/cli.mjs morning-1
node src/check-report.mjs .state/morning-1/report.html
node src/recovery.mjs
```

A run name identifies a single snapshot. Repeat the first command after a failure. Use a new name to collect fresh data. The separate recovery command uses a unique run, kills its own process when the reviewer starts and verifies the journal after restarting. Never run this during a qualifying unattended job on the same workspace.

The CLI checks six relevant source files in each checkout, acquires an exclusive local lock, reads the public GitHub endpoints and persists only ranking fields. It uses Chromium and Account Desk's actual project_handoff RPC implementation on the same snapshot. Each completed stage writes an atomic journal checkpoint under .state/. A changed input digest stops reuse. Keep journals, prompts and raw agent output private.

The Omega analyst receives discrepancy categories and an Omega verification record. The reviewer receives the evidence and analyst output. The report uses measured links and ranks, with separate labels for public data and the synthetic case. A short replay cannot establish overnight autonomy or a passing SonarQube quality gate.

When the controlled fixture exposes ranking drift, Tirion is asked for a different order of the same assignment states. The CLI accepts only an exact permutation and replays it through both interfaces. Unsupported output is referred for review. The CLI gives Tirion no tool permissions and sets offline mode. It independently runs the browser regression suite, rejects missing or skipped evidence and passes the verification record to the Omega agents. A model suggestion is never executed or merged.

### Limits and disclosure

The basic CLI is a single-snapshot diagnostic. Run names are local to a workspace. Use trusted, unmodified target checkouts. The fingerprints cover the six relevant source files, not an entire Git history. The analyst and reviewer use Omega Core with separate traced calls and a journaled handoff. The local model sometimes mistakes identifiers for scores, so narrative output stays private. Tirion generated module and test drafts. Codex corrected invalid output, integrated the code, built the test harness and reviewed the measurements. Playwright, Chromium and FFmpeg support verification and recording. The public dashboard labels its evidence source: a historical recovery sample, a resumed run or a completed overnight run, each with its own file, timestamps and duration.

## Run a longer shift

Use the same environment and local model as above. The shift runner combines the live snapshot and Tirion regression check with Omega's native workflow runner. Run these from the repository root in a separate test checkout.

```sh
node src/shift.mjs example sample
node src/check-report.mjs .state/shift-example/report.html
node src/shift-recovery.mjs
```

The sample tests eight controlled inputs. Each includes a pull request and seven issues competing for five places. Labels, assignment state and source order affect the result. For every case the measure tool calls the real MCP implementation and replays the same input in Chromium at 375 and 1280 pixels. It compares top-five order and source links, checks membership and tries to export stale data. Only the initial public snapshot comes from GitHub.

Omega runs a measure tool, an analyst and a reviewer in sequence. The analyst sees counts. The reviewer sees those counts and the analyst's response. Neither agent can edit files or merge changes. The runner records a trace for each agent, checkpoints after each workflow step and journals tool calls. SQLite commits each completed comparison and its event together. A retry fetches only unfinished cases. The recovery command kills a fresh sample process after the analyst checkpoint and asserts that the restarted reviewer finishes without a second measurement or analysis.

A separate continuous run needs a dedicated, persistent Linux machine with a local model and a fresh, clean main checkout at origin/main. Run the command below only when the machine can stay awake for the entire job. The runner targets 365 minutes of continuous comparison after preflight, in batches of 32. It never sleeps to extend the run. It stops early with an error if it exhausts the finite input set. A failed preflight requires review. Do not use a resumed run as uninterrupted evidence: a resumed overnight run can finish its remaining work, but `check-log.mjs` with a revision still rejects any log containing a resume event.

```sh
node src/shift.mjs first-night overnight
```

Keep the private database and agent output in .state/. The verified run is published at runs/overnight-2026-12-19.jsonl (private report in .state/shift-overnight-2026-12-19/report.html). Inspect the log before publication. Each case ID is reproducible with scenario(id) from src/matrix.mjs. The input space has 322,560 distinct combinations. This is a capacity bound. Only rows in the actual log count as tested. Checkpoint records identify the next node and batch records contain both agent trace IDs. GitHub credentials, raw API responses and model prose are excluded from the exported log.

### Inspect the evidence

```sh
node src/check-log.mjs runs/example.jsonl
node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e
node src/compare.mjs 322528 32
```

Without a revision, the log reader checks chronology, case identities, per-batch counts and distinct agent traces. Supply the original runner commit to also require the event window, six hours, an uninterrupted overnight run, a verified Tirion proposal and no unexplained gap over five minutes. The gap threshold is a project safeguard. A consistent log alone cannot prove absence of human intervention. It never certifies SonarQube.

The last command replays a bounded set of 32 controlled inputs on the baseline and the review branch. On December 17 UTC the baseline differed from MCP in the top-five ordering in all 32 cases. The candidate matched MCP in all 32. For example, case 322528 showed 6, 4, 7, 1, 3 in the original browser. The candidate and MCP both showed 6, 4, 7, 3, 2. These are test identifiers. The top choice stayed the same in this example.

### Keep local model output bounded

The small local model can respond with unrelated prose. For reproducible runs use two local llama.cpp processes with the same model file. Replace the single server above with these commands in separate terminals. Reserve port 9931 for the test-design request only. Stop that constrained server before returning to general Tirion coding.

```sh
llama-server -m "$MODEL" -a qwen2.5-coder-1.5b-instruct --host 127.0.0.1 --port 9931 --ctx-size 12288 --parallel 1 --jinja --grammar-file orders.gbnf
llama-server -m "$MODEL" -a qwen2.5-coder-1.5b-instruct --host 127.0.0.1 --port 9932 --ctx-size 12288 --parallel 1 --jinja
```

Export `SHIFT_SPLIT_MODEL=1` in the test terminal. Tirion chooses among four input orders with known ownership first. The grammar constrains the test input only. Both the browser and MCP must compute their own results. The Omega analyst and reviewer use the unrestricted local model on port 9932. Sample mode records an invalid proposal for review so that crash recovery can still be tested. Overnight mode requires a valid proposal and a passing replay.

### Before starting an unattended run

Keep Tirion's home and configuration in an owner-only directory. On a shared mount, check the actual permissions after creating the directory. If the mount grants write access to other users, put the private configuration under your own home directory instead.

On a cold two-core runner the first local prompt took about 125 seconds. Rootmind allows 120 seconds for the regression request by default; export `SHIFT_TIRION_TIMEOUT_MS=300000` when the first prompt may be slower. Overnight preflight also probes the model server and stops early when it is unreachable. Set `SHIFT_LOCAL_URL` to override the default local endpoint. With the local servers running and Tirion configured for port 9931, try a separate recommendation prompt from the clean checkout before launching the shift.

```sh
TIRION_OFFLINE=1 tirion --mode build --instructions-file regression.md \
  --deny-tool '*' --prompt-permission-mode fail-on-ask --max-output-tokens 360 \
  --prompt 'Generate a new recommendation test. Return only a JSON array with three elements in your preferred order, each of "assigned", "unknown", "unassigned" exactly once. No code or commentary.'
git status --porcelain
node --test test/overnight.test.mjs
```

The status command should print nothing. The test reads the included recovery log and checks that the overnight verifier rejects it. The warm-up and this test are separate from the timed run. The shift makes its own ranking request and validates the result in Chromium. Leave the runner alone until it exits.
