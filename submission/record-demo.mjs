// Record a captioned screen capture from the real dashboard, the real recovery
// sample and real verifier output. Never stages or edits command output.
// Run from the repository root:
//   CHROMIUM=<chromium> node submission/record-demo.mjs
import {spawn, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {serve} from '../src/console.mjs';
import {buildReport} from '../src/evidence.mjs';

const executable = process.env.CHROMIUM ?? chromium.executablePath();
const port = 3400 + (process.pid % 500);
const url = 'http://127.0.0.1:' + port;
const work = mkdtempSync(join(tmpdir(), 'nightshift-demo-'));
const videos = [];
const segments = [];
const log = 'runs/overnight-2026-12-19.jsonl';
const runnerRevision = 'fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e';

const escapeHtml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const segment = async (browser, name, prepare) => {
  const dir = join(work, name);
  mkdirSync(dir);
  const context = await browser.newContext({
    viewport: {width: 1280, height: 720},
    recordVideo: {dir, size: {width: 1280, height: 720}}
  });
  try {
    const page = await context.newPage();
    await prepare(page);
  } finally {
    await context.close();
  }
  const file = join(dir, readdirSync(dir).find(name => name.endsWith('.webm')));
  const probe = spawnSync('/usr/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1', file], {encoding: 'utf8'});
  const duration = Number(probe.stdout.trim());
  videos.push(file);
  segments.push({name, duration});
};

const server = spawn(process.execPath, ['src/console.mjs'], {
  env: {...process.env, PORT: String(port)},
  stdio: ['ignore', 'pipe', 'inherit']
});
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('dashboard did not start')), 15000);
  server.stdout.on('data', chunk => {
    if (String(chunk).includes('listening')) {
      clearTimeout(timer);
      resolve();
    }
  });
});

const sampleRows = readFileSync('runs/recovery-sample-2026-12-17.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const sampleReport = buildReport(sampleRows, 'recovery-sample-2026-12-17.jsonl');
const sampleServer = serve(() => sampleReport);
await new Promise(resolve => sampleServer.listen(0, '127.0.0.1', resolve));
const sampleUrl = 'http://127.0.0.1:' + sampleServer.address().port;

const browser = await chromium.launch({executablePath: executable});
try {
  const report = await fetch(url + '/api/report').then(response => response.json());
  const {source, stats} = report;
  const start = new Date(source.startedAt);
  const finish = new Date(source.finishedAt);
  const day = value => value.toLocaleDateString('en-GB', {timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'});
  const stamp = `${source.label} · ${day(start)} · ${source.startedAt.slice(11, 19)}–${source.finishedAt.slice(11, 19)} UTC`;

  // 1. Title card built from the live /api/report metadata.
  await segment(browser, 'title', async page => {
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#0b0812;color:#e9e4f5;font:22px/1.55 system-ui,sans-serif;padding:64px}
      h1{font-size:44px;line-height:1.15;margin:0 0 12px;color:#fff}
      h2{font-size:22px;font-weight:500;color:#b9aee0;margin:0 0 36px}
      .card{background:#15101f;border:1px solid #32284a;border-radius:16px;padding:28px 32px;max-width:1040px}
      .card p{margin:8px 0}.big{font-size:30px;font-weight:600;color:#b8f5d0}
      small{display:block;margin-top:32px;color:#a79fc0;font-size:16px}
    </style><h1>Rootmind Night Shift</h1><h2>Six-hour unattended evidence, verified</h2>
    <div class="card"><p class="big">${escapeHtml(stamp)}</p>
    <p>${stats.cases.toLocaleString('en-US')} unique cases · ${stats.batches} Omega batches · ${stats.mismatches} mismatches · ${stats.traces} distinct traces</p>
    <p>Uninterrupted · Tirion ${escapeHtml(stats.tirion)} · SonarQube gate for ${escapeHtml(stats.revision ?? '')} · max gap ${Math.round(stats.maxGap / 1000)} s</p></div>
    <small>Recorded live from the local dashboard and the published log ${escapeHtml(source.file)}.</small>`);
    await page.waitForTimeout(12000);
  });

  // 2. Real dashboard with the published overnight evidence.
  await segment(browser, 'dashboard', async page => {
    await page.goto(url);
    await page.locator('#report').waitFor({state: 'visible', timeout: 20000});
    await page.waitForTimeout(5000);
    await page.locator('#list details summary').first().click();
    await page.waitForTimeout(3000);
    await page.locator('#timeline').click();
    await page.selectOption('#filter', 'all');
    await page.waitForTimeout(3000);
    await page.locator('#cases').click();
    for (const question of ['compare bug', 'next one', 'why?', 'verify all']) {
      await page.fill('#ask', question);
      await page.press('#ask', 'Enter');
      await page.locator('.message:not(.user)').last().waitFor({timeout: 15000});
      await page.waitForTimeout(2500);
    }
    const [download] = await Promise.all([
      page.waitForEvent('download', {timeout: 10000}),
      page.locator('#export').click()
    ]);
    await download.saveAs(join(work, 'steel-review.md'));
    await page.waitForTimeout(1500);
  });

  // 3. Real recovery-sample view (served from the published sample log).
  await segment(browser, 'recovery', async page => {
    await page.goto(sampleUrl);
    await page.locator('#report').waitFor({state: 'visible', timeout: 20000});
    await page.locator('#timeline').click();
    await page.selectOption('#filter', 'recovery');
    await page.waitForTimeout(9000);
  });

  // 4. Real verifier output and published log excerpt.
  if (existsSync(log)) {
    const result = spawnSync(process.execPath, ['src/check-log.mjs', log, runnerRevision], {encoding: 'utf8'});
    const output = (result.stdout + result.stderr).trim();
    const rows = readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse);
    const excerpt = [rows.find(row => row.name === 'start'), rows.find(row => row.name === 'preflight'),
      rows.find(row => row.name === 'batch'), rows.at(-1)].filter(Boolean)
      .map(row => JSON.stringify({seq: row.seq, at: row.at, name: row.name, payload: row.payload})).join('\n');
    await segment(browser, 'terminal', async page => {
      await page.setContent(`<!doctype html><meta charset="utf-8"><style>
        body{margin:0;background:#0b0812;color:#e9e4f5;font:18px/1.5 ui-monospace,monospace;padding:40px}
        h1{font:600 28px/1.2 system-ui,sans-serif;margin:0 0 8px}
        p{color:#a79fc0;font:15px/1.4 system-ui,sans-serif;margin:0 0 20px}
        pre{white-space:pre-wrap;background:#15101f;border:1px solid #32284a;border-radius:12px;padding:22px;margin:0 0 18px}
        code{color:#b8f5d0}
      </style><h1>Overnight log verification</h1>
      <p>Real output of <code>node src/check-log.mjs ${escapeHtml(log)} ${runnerRevision.slice(0, 7)}...</code> (exit ${result.status})</p>
      <pre>${escapeHtml(output)}</pre>
      <p>Excerpt from the published log (start, preflight, one batch, finish):</p>
      <pre>${escapeHtml(excerpt)}</pre>`);
      await page.waitForTimeout(13500);
    });
  }
} finally {
  await browser.close();
  sampleServer.close();
  server.kill('SIGTERM');
}

const list = join(work, 'concat.txt');
writeFileSync(list, videos.map(file => `file '${file}'`).join('\n') + '\n');
const target = join('submission', 'demo.mp4');
const ffmpeg = spawnSync('/usr/bin/ffmpeg', [
  '-y', '-f', 'concat', '-safe', '0', '-i', list,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart', target
], {stdio: ['ignore', 'inherit', 'inherit']});
if (ffmpeg.status !== 0) throw new Error('ffmpeg failed');
writeFileSync(join('submission', 'demo-segments.json'), JSON.stringify(segments, null, 2) + '\n');
console.log('Wrote', target, 'from', videos.length, 'real capture segment(s)');
rmSync(work, {recursive: true, force: true});
