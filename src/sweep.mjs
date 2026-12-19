import {performance} from 'node:perf_hooks';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
import {readGate} from './sonar.mjs';
import {modelReady} from './model.mjs';
import {identity} from './identity.mjs';
import {preflight} from './receipt.mjs';
import {run} from './workflow.mjs';
import {render} from './report.mjs';
import {round} from './round.mjs';
import {event,persist,saved} from './ledger.mjs';
import {exportLog} from './exportlog.mjs';
import {limit} from './matrix.mjs';
import {baseline,candidate,checkPin} from './pins.mjs';

const duration=365*60*1000;
const deadline=Date.parse('2026-12-23T18:29:00Z');

function report(dir,result,stats) {
  const events=readFileSync(dir+'/events.jsonl','utf8').trim().split('\n').map(JSON.parse);
  const note=stats ? `<article class="review"><h2>Controlled coverage</h2>
    <p>${stats.completed} unique cases · ${stats.mismatches} discrepancies · ${stats.batches} Omega handoffs</p>
    <p>${stats.uninterrupted?'Single process':'Resumed after interruption'} · ${stats.mode} · ${stats.seconds} seconds in this process</p>
    <p>Review the event log before drawing conclusions about autonomy.</p></article>`:'';
  const html=render(result,events).replace('<main>','<main>'+note);
  writeFileSync(dir+'/report.tmp',html,{flush:true,mode:0o600});
  renameSync(dir+'/report.tmp',dir+'/report.html');
}

function initialize(db,mode,file) {
  const current=identity(mode,[file,file+'.tmp']);
  const prior=saved(db,'identity');
  if (!prior) {
    if(existsSync(file)) throw new Error('Log already exists. Choose a different name.');
    if(mode==='overnight' && (Date.now()+duration>=deadline || Date.now()<Date.parse('2026-12-16T18:31:00Z'))) {
      throw new Error('No time for an event run.');
    }
    persist(db,'identity',current,'start',current);
  } else {
    if(JSON.stringify(prior)!==JSON.stringify(current)) throw new Error('Inputs changed. Use a new name.');
    if(!saved(db,'done')) event(db,'resume',{mode});
  }
  return !prior;
}

export async function runShift({db,browser,id,mode,dir}) {
  const file='runs/'+id+'.jsonl';
  const uninterrupted=initialize(db,mode,file);
  mkdirSync('runs',{recursive:true});
  if(saved(db,'done')){
    exportLog(db,file);
    console.log('Already complete. See '+file);
    return;
  }
  try {
    let gate=null;
    if(mode==='overnight'){
      await modelReady(process.env);
      const revision=saved(db,'identity').revision;
      gate=await readGate(revision);
      event(db,'sonar',gate);
    }
    const result=await run(dir,browser,process.env.DESK_ROOT,process.env.DESK_BEFORE,stage=>event(db,'stage',stage),gate);
    report(dir,result);
    if(!saved(db,'verified')){
      const verified=preflight(result,mode);
      persist(db,'verified',verified,'preflight',verified);
    }
    const size=mode==='sample'?8:32;
    const start=performance.now();
    let i=saved(db,'progress')?.index??0;
    while(mode==='sample'?i<1:performance.now()-start<duration){
      if((i+1)*size>limit || (mode==='overnight' && Date.now()>=deadline)) throw new Error('Work or event window exhausted');
      await round(db,browser,i,size);
      i++;
    }
    checkPin(process.env.DESK_ROOT,candidate);
    checkPin(process.env.DESK_BEFORE,baseline);
    if(JSON.stringify(identity(mode,[file,file+'.tmp']))!==JSON.stringify(saved(db,'identity'))) throw new Error('Code changed during shift');
    const stats={mode,batches:i,completed:i*size,mismatches:saved(db,'progress').mismatches,
      uninterrupted,seconds:Math.floor((performance.now()-start)/1000)};
    report(dir,result,stats);
    persist(db,'done',stats,'finish',stats);
    console.log('Morning report saved to '+dir+'/report.html');
  } catch(error){
    event(db,'error',{mode,batch:saved(db,'progress')?.index??0});
    throw error;
  } finally {
    exportLog(db,file);
  }
}
