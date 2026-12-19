import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildReport} from '../src/evidence.mjs';
import {intent,auditRows,verifyRecovery,respond} from '../public/steel-core.mjs';
import {serve} from '../src/console.mjs';

// Pin the recovery sample so these tests do not change when an overnight log
// is published to runs/.
const sampleRows=readFileSync('runs/recovery-sample-2026-12-17.jsonl','utf8').trim().split('\n').map(JSON.parse);
const report=buildReport(sampleRows,'recovery-sample-2026-12-17.jsonl');
const ask=(q,last)=>respond(q,report,null,last);
test('Steel recomputes both widths and rejects absent evidence',()=>{
  const quick=auditRows(report.replay);
  assert.deepEqual([quick.before,quick.after,quick.total,quick.first.id],[32,0,32,322528]);
  const changed=structuredClone(report.replay);
  changed[7].after.desktop.reverse();
  assert.equal(auditRows(changed).first.id,changed[7].id);
  assert.equal(auditRows(changed).after,1);
  changed[0].before.mobile=[];
  assert.throws(()=>auditRows(changed));
  assert.throws(()=>auditRows([]));
});
test('follow up by case number, label or next within a label',()=>{
  const list=ask('debug bug cases');
  assert.equal(list.ids.length,4);
  assert.equal(ask('next one',list).row.id,322536);
  assert.equal(ask('why?',list).row.id,322528);
  assert.match(ask('show case 322528').body,/rank 4/i);
  assert.match(ask('what about 999999').body,/not in|outside/i);
  assert.match(ask('debug case 17').body,/outside/);
  assert.equal(ask('next case',ask('why?',list)).row.id,322536);
  assert.equal(ask('check p1').ids.length,4);
  assert.equal(intent('debug').label,undefined);
});
test('recovery proof checks continuation, case ids and actual ordered events',()=>{
  const result=verifyRecovery(report);
  assert.equal(result.unique,8);
  assert.equal(result.reused,10);
  assert.equal(result.next,'reviewer');
  const records=structuredClone(report);
  records.events.find(r=>r.caseId===1).caseId=0;
  assert.throws(()=>verifyRecovery(records));
  assert.throws(()=>verifyRecovery({...report,events:report.events.filter(e=>e.name!=='resume')}));
});
test('refuses write operations and unknown claims even in follow-ups',()=>{
  for(const q of ['push main','deploy this','merge review','run shell command','publish now'])assert.equal(intent(q).action,'review');
  assert.match(ask('verify everything').body,/unverified/i);
  assert.match(ask('can we submit?').body,/six hours/i);
  assert.match(ask('my favorite pie').body,/ask|try/i);
  assert.throws(()=>ask('x'.repeat(361)));
});
test('public dashboard never exposes local execution',async t=>{
  const app=serve();
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>app.close());
  const url='http://127.0.0.1:'+app.address().port;
  assert.equal((await fetch(url+'/api/work',{method:'POST'})).status,405);
  assert.equal((await fetch(url+'/api/work')).status,404);
  assert.equal((await fetch(url+'/studio.mjs')).status,404);
});

import {localOnly,findings,sameOrigin} from '../src/studio.mjs';
test('studio accepts one fixed action only from its own local UI',async t=>{
  let calls=0;
  let release;
  const hold=new Promise(resolve=>{release=resolve;});
  let signal;
  const start=new Promise(resolve=>{signal=resolve;});
  const app=serve(undefined,localOnly(async()=>{
    calls++;
    signal();
    await hold;
    return {review:7};
  }));
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>app.close());
  const origin='http://127.0.0.1:'+app.address().port;
  const request=(action,body,source=origin)=>fetch(origin+'/api/work',{
    method:'POST',headers:{'x-steel':action,origin:source},body});
  assert.equal((await request('verify','arbitrary')).status,403);
  assert.equal((await request('push')).status,403);
  assert.equal((await request('verify',undefined,'https://example.org')).status,403);
  assert.equal((await request('case-999999')).status,403);
  const first=request('verify');
  await start;
  assert.equal((await request('verify')).status,409);
  release();
  assert.deepEqual(await (await first).json(),{review:7});
  assert.equal(calls,1);
  assert.throws(()=>findings([]));
  assert.equal(findings([{findings:['ranking']},{findings:[]}]),1);
});
test('local studio verifies a complete origin, including protocol and port',()=>{
  const current='http://127.0.0.1:3030';
  assert.equal(sameOrigin(current,3030),true);
  for(const origin of [undefined,'null','file://','https://127.0.0.1:3030',
    current+'/extra',current+'?query',current+'#extra',current+'0','http://localhost:3030']){
    assert.equal(sameOrigin(origin,3030),false);
  }
});

test('scheduling is distinct from recovery and never claims to start a runner',()=>{
  for(const request of ['schedule automatic checks every 3 hours','auto-check','schedule','pause checks']){
    assert.equal(intent(request).action,'schedule');
    assert.match(ask(request).body,/this tab/);
  }
  assert.equal(intent('show six hours of logs').action,'recovery');
  assert.equal(intent('schedule a push').action,'review');
});
