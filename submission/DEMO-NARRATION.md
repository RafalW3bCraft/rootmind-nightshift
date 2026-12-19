# Demo narration

`submission/demo.mp4` is a 62.48 s real-capture screen demo with neural narration.
All visuals come from the real dashboard, the published recovery sample, and the
real `check-log.mjs` output; nothing is staged or edited.

## Voice

- Voice: `en-US-AndrewMultilingualNeural` (Microsoft Edge neural TTS).
- ElevenLabs was not available in this environment (no configured API key), so the
  narration uses the Edge neural narrator voice via `@andresaya/edge-tts`.
- Reproduce: `npm ci --ignore-scripts`, then `node submission/record-demo.mjs`
  (writes `demo.mp4` and `demo-segments.json`), then
  `node submission/narrate-demo.mjs` (adds narration using the
  `@andresaya/edge-tts` dev dependency).

## Script and timing

| Time | Visual | Narration |
| --- | --- | --- |
| 0:00–0:12 | Title card from live `/api/report`: Overnight run · 19 Dec 2026 · 06:21:36–12:28:50 UTC; 16,320 cases; 510 batches; 0 mismatches; 1,020 traces; Tirion verified | "Rootmind Night Shift. Six hours of unattended evidence, verified. Sixteen thousand three hundred twenty cases, zero mismatches." |
| 0:12–0:40 | Dashboard: source stamp, duration 6 h 7 m 14 s, case expansion, Event log, Steel `compare bug` → `next one` → `why?` → `verify all`, Save brief download | "The dashboard selects the verified overnight run automatically. Its stamp shows the start and finish time, total duration, and source log. Expand a case to compare the original browser, the review branch, and MCP. Steel is deterministic and evidence-backed: compare bug, next one, why, and verify all are answered from the published log, and Save brief exports a Markdown review." |
| 0:40–0:49 | Recovery-sample Event log filtered to Recovery: SIGKILL gap, resume at reviewer, reused stages | "The recovery sample records a real SIGKILL after the analyst. Omega resumes at the reviewer without repeating completed work." |
| 0:49–1:02 | Real `check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1...` output (exit 0) and an excerpt of the published log (start, preflight, batch, finish) | "The offline verifier checks every case, batch, trace, and gap: uninterrupted, at least six hours, zero mismatches, Tirion verified, and the SonarQube gate passing on the runner revision." |
