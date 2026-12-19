# Deployment

## Render (public read-only dashboard)

- Service type: Node web service.
- Runtime: Node 24 (project supports Node 22.18+; CI covers both 22 and 24).
- Build command: `npm ci --ignore-scripts && npm run build`
- Start command: `npm start`
- Health check path: `/healthz`
- Environment: `RENDER=true`; `RENDER_GIT_COMMIT` is provided by Render and used by
  `/api/gate` to verify the deployed revision against SonarQube Cloud main.
  No secrets are required. Do not set `NVIDIA_API_KEY` or any model credential here.
- The public process serves only the UI, `/api/report`, `/api/gate`, `/api/mode`,
  `/healthz`. It has no studio worker: `src/studio.mjs` refuses to start when
  `RENDER` is set, and `/api/work` answers 405/404 publicly.

The dashboard gate checks the deployed commit (`RENDER_GIT_COMMIT`) on Render and
GitHub `main` locally, requiring the same revision to pass `Sonar way` on main. A
deployment behind the latest analysis shows "Check unavailable" — that is correct
behavior, refresh after the new analysis lands.

## Environment variables

| Variable | Scope | Default | Meaning |
| --- | --- | --- | --- |
| `PORT` | server | `3000` | Listen port. |
| `RENDER` | server | unset | `true` on Render: bind `0.0.0.0`, deployment-scope gate. |
| `RENDER_GIT_COMMIT` | server | provided by Render | Deployed revision for gate verification. |
| `DESK_BEFORE` / `DESK_ROOT` | runner | required | Account Desk baseline / candidate checkouts (pinned by fingerprint). |
| `CHROMIUM` | runner | Playwright resolution | Trusted Chromium executable. |
| `SHIFT_MODEL` | runner | `local` | `local` or `nim` (requires explicit quota confirmation + key). |
| `SHIFT_LOCAL_URL` | runner | `http://127.0.0.1:9931/v1` (9932 when split) | Local model endpoint. |
| `SHIFT_SPLIT_MODEL` | runner | unset | `1` = grammar-constrained test-design server on 9931, unrestricted on 9932. |
| `SHIFT_TIRION_TIMEOUT_MS` | runner | `120000` | Tirion regression-request timeout (min 1000; use ~300000 for cold models). |

## Rollback

1. Render → Environment → Deploy → previous successful deployment (or "Rollback").
2. Because the service is stateless and read-only, no data migration is involved.
   Published evidence lives in the repository under `runs/`.
3. After rollback, confirm `/healthz` returns 200 and the gate badge reports the
   deployed revision (older than latest main analysis is expected and shows
   "Check unavailable" only if analysis moved past the deployed SHA's gate check —
   verify with `node src/sonar.mjs "$(git rev-parse <deployed-sha>)"`).
4. For code rollback on main: `git revert <sha>` on a branch, PR, CI green, merge,
   deploy. Never force-push main.

## Verification after deployment

```sh
curl -fsS https://rootmind.cv/healthz
curl -fsS https://rootmind.cv/api/report | head -c 200
node src/sonar.mjs "$(git rev-parse <deployed-sha>)"
```

Then run the dashboard browser suite against the live URL (set the suite's server
spawn aside and drive `https://rootmind.cv` in a local Playwright run).
