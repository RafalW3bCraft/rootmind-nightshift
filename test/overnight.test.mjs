import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLog, checkWindow } from '../src/logreview.mjs';
import { readFileSync } from 'node:fs';
import { scenario } from '../src/matrix.mjs';
import { baseline, candidate } from '../src/pins.mjs';

const filePath = 'runs/recovery-sample-2026-12-17.jsonl';
const logRows = readFileSync(filePath, 'utf-8').trim().split('\n').map(JSON.parse);

function overnightLog({duration=21600000,seconds=21600}={}){
  const revision='a'.repeat(40);
  const base=Date.parse('2026-12-20T00:00:00.000Z');
  const at=offset=>new Date(base+offset).toISOString();
  const rows=[{seq:1,at:at(0),name:'start',payload:{mode:'overnight',revision,baseline,candidate}}];
  rows.push({seq:2,at:at(1000),name:'sonar',payload:{
    project:'RafalW3bCraft_account-desk-nightshift',branch:'main',revision,
    analysisId:'analysis-1',gate:'Sonar way',status:'OK'}});
  rows.push({seq:3,at:at(2000),name:'preflight',payload:{tirion:'verified'}});
  for(let id=0;id<32;id++){
    const input=scenario(id);
    const ranking=input.issues.filter(issue=>!issue.pull_request).map(issue=>issue.number).slice(0,5);
    rows.push({seq:rows.length+1,at:at(3000+id*100),name:'case',payload:{
      id,label:input.label,order:input.issues.map(issue=>issue.number),findings:[],
      mobile:ranking,desktop:ranking,mcp:ranking}});
  }
  rows.push({seq:rows.length+1,at:at(7000),name:'batch',payload:{
    index:0,size:32,drift:0,analyst:'trace-a',reviewer:'trace-r'}});
  // Keep every gap under the five-minute continuity threshold across the run.
  for(let offset=300000;offset<duration;offset+=290000){
    rows.push({seq:rows.length+1,at:at(offset),name:'checkpoint',payload:{
      index:0,phase:'after_superstep',step:0,next:['measure']}});
  }
  rows.push({seq:rows.length+1,at:at(duration),name:'finish',payload:{
    mode:'overnight',batches:1,completed:32,mismatches:0,uninterrupted:true,seconds}});
  return {revision,rows};
}

test('accept a complete uninterrupted six-hour overnight log', () => {
  const {revision,rows}=overnightLog();
  const log=checkWindow(rows,revision);
  assert.equal(log.mode,'overnight');
  assert.equal(log.resumed,false);
  assert.equal(log.cases,32);
  assert.equal(log.tirion,'verified');
});

test('reject overnight proof with errors, gaps, short duration or wrong revision', () => {
  const {revision,rows}=overnightLog();
  assert.throws(()=>checkWindow(rows,revision.replace('a','b')),/revision/);
  const withError=[...rows];
  withError.splice(4,0,{seq:0,at:rows[3].at,name:'error',payload:{}});
  withError.forEach((row,i)=>{row.seq=i+1;});
  assert.throws(()=>checkWindow(withError,revision),/failed stages/);
  const short=overnightLog({duration:20000000,seconds:20000});
  assert.throws(()=>checkWindow(short.rows,short.revision),/duration or unexplained gap/);
  // Keeping only every fourth checkpoint leaves >5 minute gaps.
  const wide=overnightLog();
  let kept=0;
  wide.rows=wide.rows.filter(row=>row.name!=='checkpoint'||kept++%4===0);
  wide.rows.forEach((row,i)=>{row.seq=i+1;});
  assert.throws(()=>checkWindow(wide.rows,wide.revision),/duration or unexplained gap/);
});

test('reject a resumed sample as overnight proof', () => {
  const cases = inspectLog(logRows).cases;
  const resumed = inspectLog(logRows).resumed;

  assert(cases === 8, 'The number of cases should be 8');
  assert(resumed, 'The recovery sample must include a resume event');

  assert.throws(() => checkWindow(logRows, 'c55c8c75317bfe4b6e9fa1715d52001102d2d8d4'), /uninterrupted/);
});
