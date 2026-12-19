// Add neural narrator audio to submission/demo.mp4 using the real segment
// timings written by submission/record-demo.mjs. ElevenLabs has no configured
// API key in this environment, so the narration uses Microsoft Edge's neural
// TTS voice en-US-AndrewMultilingualNeural.
//
// Setup (outside the repo):
//   mkdir -p /tmp/ttsnode && npm install --prefix /tmp/ttsnode @andresaya/edge-tts
// Run from the repository root:
//   node submission/narrate-demo.mjs
import {spawnSync} from 'node:child_process';
import {setDefaultResultOrder} from 'node:dns';
import {mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

setDefaultResultOrder('ipv4first');
const VOICE = 'en-US-AndrewMultilingualNeural';
const modulePath = process.env.EDGE_TTS_MODULE ?? '/tmp/ttsnode/node_modules/@andresaya/edge-tts/dist/index.js';
const {EdgeTTS} = await import(pathToFileURL(modulePath).href);

const narration = {
  title: 'Rootmind Night Shift. Six hours of unattended evidence, verified. Sixteen thousand three hundred twenty cases, zero mismatches.',
  dashboard: 'The dashboard selects the verified overnight run automatically. Its stamp shows the start and finish time, total duration, and source log. Expand a case to compare the original browser, the review branch, and MCP. Steel is deterministic and evidence-backed: compare bug, next one, why, and verify all are answered from the published log, and Save brief exports a Markdown review.',
  recovery: 'The recovery sample records a real SIGKILL after the analyst. Omega resumes at the reviewer without repeating completed work.',
  terminal: 'The offline verifier checks every case, batch, trace, and gap: uninterrupted, at least six hours, zero mismatches, Tirion verified, and the SonarQube gate passing on the runner revision.'
};

const segments = JSON.parse(readFileSync('submission/demo-segments.json', 'utf8'));
const work = mkdtempSync(join(tmpdir(), 'nightshift-narration-'));
const ffmpeg = args => {
  const result = spawnSync('/usr/bin/ffmpeg', ['-y', ...args], {stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8'});
  if (result.status !== 0) throw new Error('ffmpeg failed: ' + result.stderr.slice(-500));
};
const probe = file => Number(spawnSync('/usr/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=nw=1:nk=1', file], {encoding: 'utf8'}).stdout.trim());

const tts = new EdgeTTS({timeout: 60000});
const files = [];
for (const [index, segment] of segments.entries()) {
  const text = narration[segment.name];
  if (!text) throw new Error('Missing narration for ' + segment.name);
  let audio;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      audio = (await tts.generate(text, VOICE)).audio;
      break;
    } catch (error) {
      if (attempt === 5) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }
  }
  const clip = join(work, `${index}-${segment.name}.mp3`);
  writeFileSync(clip, audio);
  const clipSeconds = probe(clip);
  const room = Math.max(1, segment.duration - 0.35);
  const speed = clipSeconds > room ? Math.min(1.5, clipSeconds / room) : 1;
  const padded = join(work, `${index}-${segment.name}.wav`);
  ffmpeg(['-i', clip, ...(speed > 1.001 ? ['-af', `atempo=${speed.toFixed(3)}`] : []),
    '-ar', '48000', '-ac', '2', padded]);
  const fitted = join(work, `${index}-${segment.name}-fit.wav`);
  ffmpeg(['-i', padded, '-af', `apad=whole_dur=${segment.duration},atrim=0:${segment.duration}`,
    '-ar', '48000', '-ac', '2', fitted]);
  files.push(fitted);
  console.log(`${segment.name}: segment ${segment.duration.toFixed(2)}s, speech ${clipSeconds.toFixed(2)}s, speed ${speed.toFixed(2)}x`);
}

const list = join(work, 'concat.txt');
writeFileSync(list, files.map(file => `file '${file}'`).join('\n') + '\n');
const narrationTrack = join(work, 'narration.wav');
ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', narrationTrack]);
const output = join('submission', 'demo-narrated.mp4');
ffmpeg(['-i', 'submission/demo.mp4', '-i', narrationTrack, '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', output]);
renameSync(output, join('submission', 'demo.mp4'));
console.log('Narrated submission/demo.mp4 with', VOICE, 'duration', probe(join('submission', 'demo.mp4')).toFixed(2) + 's');
rmSync(work, {recursive: true, force: true});
