// Record a captioned screen capture from the real dashboard and real verifier
// output. Never stages or edits command output. Run from the repository root:
//   CHROMIUM=<chromium> node submission/record-demo.mjs
import {spawn, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';

const executable = process.env.CHROMIUM ?? chromium.executablePath();
const port = 3400 + (process.pid % 500);
const url = 'http://127.0.0.1:' + port;
const work = mkdtempSync(join(tmpdir(), 'nightshift-demo-'));
const outDir = 'submission';
const videos = [];

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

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

const browser = await chromium.launch({executablePath: executable});
try {
  // 1. Real dashboard: evidence label, cases, timeline, Steel, export.
  const dashboardDir = join(work, 'dashboard');
  mkdirSync(dashboardDir);
  const context = await browser.newContext({
    viewport: {width: 1280, height: 720},
    recordVideo: {dir: dashboardDir, size: {width: 1280, height: 720}}
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.locator('#report').waitFor({state: 'visible', timeout: 20000});
  await page.waitForTimeout(4500);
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
  await context.close();
  videos.push(join(dashboardDir, readdirSync(dashboardDir).find(name => name.endsWith('.webm'))));

  // 2. Real verifier output (only once the overnight log is published).
  const log = 'runs/overnight-2026-12-19.jsonl';
  if (existsSync(log)) {
    const result = spawnSync(process.execPath, ['src/check-log.mjs', log, 'fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e'], {encoding: 'utf8'});
    const output = (result.stdout + result.stderr).trim();
    const terminalDir = join(work, 'terminal');
    mkdirSync(terminalDir);
    const terminal = await browser.newContext({
      viewport: {width: 1280, height: 720},
      recordVideo: {dir: terminalDir, size: {width: 1280, height: 720}}
    });
    const view = await terminal.newPage();
    await view.setContent(`<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#0b0812;color:#e9e4f5;font:20px/1.55 ui-monospace,monospace;padding:48px}
      h1{font:600 30px/1.2 system-ui,sans-serif;margin:0 0 8px}
      p{color:#a79fc0;font:16px/1.4 system-ui,sans-serif;margin:0 0 28px}
      pre{white-space:pre-wrap;background:#15101f;border:1px solid #32284a;border-radius:12px;padding:28px}
      code{color:#b8f5d0}
    </style><h1>Overnight log verification</h1>
    <p>Real output of <code>node src/check-log.mjs ${escapeHtml(log)} fc5c3d1...</code> (exit ${result.status})</p>
    <pre>${escapeHtml(output)}</pre>`);
    await view.waitForTimeout(9000);
    await terminal.close();
    videos.push(join(terminalDir, readdirSync(terminalDir).find(name => name.endsWith('.webm'))));
  }
} finally {
  await browser.close();
  server.kill('SIGTERM');
}

const list = join(work, 'concat.txt');
writeFileSync(list, videos.map(file => `file '${file}'`).join('\n') + '\n');
const target = join(outDir, 'demo.mp4');
const ffmpeg = spawnSync('ffmpeg', [
  '-y', '-f', 'concat', '-safe', '0', '-i', list,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart', target
], {stdio: ['ignore', 'inherit', 'inherit']});
if (ffmpeg.status !== 0) throw new Error('ffmpeg failed');
console.log('Wrote', target, 'from', videos.length, 'real capture segment(s)');
rmSync(work, {recursive: true, force: true});
