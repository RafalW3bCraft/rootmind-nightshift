import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildReport,selectRun,loadReport} from '../src/evidence.mjs';
import {inspectLog} from '../src/logreview.mjs';
import {scenario} from '../src/matrix.mjs';
import {baseline,candidate} from '../src/pins.mjs';
import {verifyRecovery,respond} from '../public/steel-core.mjs';

const sampleRows=readFileSync('runs/recovery-sample-2026-12-17.jsonl','utf8').trim().split('\n').map(JSON.parse);

function overnightRows({resumed=false,analyst='trace-a',reviewer='trace-r'}={}){
  const size=32;
  const at=offset=>new Date(Date.parse('2026-12-20T00:00:00.000Z')+offset).toISOString();
  const rows=[{seq:1,at:at(0),name:'start',payload:{
    mode:'overnight',revision:'a'.repeat(40),baseline,candidate}}];
  rows.push({seq:2,at:at(1000),name:'preflight',payload:{tirion:'verified'}});
  if(resumed)rows.push({seq:3,at:at(1500),name:'resume',payload:{mode:'overnight'}});
  for(let id=0;id<size;id++){
    const input=scenario(id);
    const ranking=input.issues.filter(issue=>!issue.pull_request).map(issue=>issue.number).slice(0,5);
    rows.push({seq:rows.length+1,at:at(2000+id*100),name:'case',payload:{
      id,label:input.label,order:input.issues.map(issue=>issue.number),findings:[],
      mobile:ranking,desktop:ranking,mcp:ranking}});
  }
  rows.push({seq:rows.length+1,at:at(21600*1000-500),name:'batch',payload:{
    index:0,size,drift:0,analyst,reviewer}});
  rows.push({seq:rows.length+1,at:at(21600*1000),name:'finish',payload:{
    mode:'overnight',batches:1,completed:size,mismatches:0,uninterrupted:!resumed,seconds:21600}});
  return rows;
}

test('dashboard report records the actual evidence source and duration',()=>{
  const report=buildReport(sampleRows,'recovery-sample-2026-12-17.jsonl');
  assert.equal(report.source.file,'recovery-sample-2026-12-17.jsonl');
  assert.equal(report.source.label,'Recovery sample');
  assert.equal(report.source.mode,'sample');
  assert.equal(report.source.resumed,true);
  assert.equal(report.source.seconds,66);
  assert.equal(report.source.startedAt,sampleRows[0].at);
  assert.equal(report.source.finishedAt,sampleRows.at(-1).at);
});

test('completed overnight evidence outranks samples and older runs',()=>{
  const overnight=overnightRows();
  const resumed=overnightRows({resumed:true,analyst:'trace-b',reviewer:'trace-c'});
  const sample={file:'recovery-sample-2026-12-17.jsonl',rows:sampleRows,stats:inspectLog(sampleRows)};
  const done={file:'first-night.jsonl',rows:overnight,stats:inspectLog(overnight)};
  const interrupted={file:'interrupted.jsonl',rows:resumed,stats:inspectLog(resumed)};
  assert.equal(selectRun([sample]).file,'recovery-sample-2026-12-17.jsonl');
  assert.equal(selectRun([sample,done,interrupted]).file,'first-night.jsonl');
  assert.equal(selectRun([sample,interrupted]).file,'interrupted.jsonl');
  assert.throws(()=>selectRun([]),/No validated/);
});

test('uninterrupted evidence is labelled and described without claiming recovery',()=>{
  const rows=overnightRows();
  const report=buildReport(rows,'first-night.jsonl');
  assert.equal(report.source.label,'Overnight run');
  assert.equal(report.source.mode,'overnight');
  assert.equal(report.source.resumed,false);
  assert.equal(report.source.seconds,21600);
  const proof=verifyRecovery(report);
  assert.equal(proof.next,null);
  assert.equal(proof.unique,32);
  const answer=respond('check recovery',report,null);
  assert.match(answer.body,/No restart was recorded/);
  assert.match(answer.body,/qualifying evidence/);
  const sample=buildReport(sampleRows,'recovery-sample-2026-12-17.jsonl');
  assert.match(respond('can we submit?',sample,null).body,/six hours/i);
});

test('evidence discovery skips malformed logs and still selects a valid run',t=>{
  const dir=mkdtempSync(join(tmpdir(),'runs-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(join(dir,'broken.jsonl'),'{"seq":1}\nnot json\n');
  writeFileSync(join(dir,'empty.jsonl'),'');
  writeFileSync(join(dir,'valid.jsonl'),readFileSync('runs/recovery-sample-2026-12-17.jsonl'));
  const report=loadReport(pathToFileURL(dir+'/'));
  assert.equal(report.source.file,'valid.jsonl');
  assert.equal(report.stats.cases,8);
});
