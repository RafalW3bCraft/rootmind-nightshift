import {inspectLog,checkWindow} from './logreview.mjs';
import {scenario} from './matrix.mjs';
import {readFileSync,readdirSync} from 'node:fs';
import {baseline,candidate} from './pins.mjs';

const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

function validRanking(rank) {
  return Array.isArray(rank) && rank.length===5 && new Set(rank).size===5 &&
    rank.every(id=>Number.isInteger(id)&&id>=1&&id<=8&&id!==5);
}

function validateReplay(row,index) {
  const {id,before,after,scope,label}=row;
  if(id!==322528+index || scope!=='controlled') throw new Error('Unexpected replay ID');
  const expected=scenario(id);
  const order=expected.issues.map(issue=>issue.number);
  for(const result of [before,after]){
    if(!equal(order,result.order) || label!==expected.label || result.label!==label ||
       ![result.mobile,result.desktop,result.mcp].every(validRanking)) throw new Error('Incomplete replay');
    const drift=!equal(result.mobile,result.mcp)||!equal(result.desktop,result.mcp);
    if(!equal(result.findings,drift?['ranking']:[])) throw new Error('Inconsistent replay');
  }
  if(!equal(before.mcp,after.mcp)) throw new Error('Different MCP reference');
  return row;
}

export function verifiedReplay(rows) {
  if(rows.length!==32) throw new Error('Missing comparison');
  return rows.map(validateReplay);
}

export function overnightQualifies(rows) {
  try {
    checkWindow(rows,rows[0]?.payload?.revision);
    return true;
  } catch {
    return false;
  }
}

export function buildReport(rows,file=null) {
  const stats=inspectLog(rows);
  const qualifying=stats.mode==='overnight' && !stats.resumed && overnightQualifies(rows);
  const replay=verifiedReplay(JSON.parse(readFileSync(new URL('../replay.json',import.meta.url),'utf8')));
  const events=rows.map(({name,seq,at,payload})=>({
    name,seq,at,stage:payload.key,action:payload.event,next:payload.next?.[0],caseId:payload.id
  }));
  const cases=rows.filter(row=>row.name==='case').map(row=>row.payload);
  const handoffs=rows.filter(row=>row.name==='batch').map(({payload})=>({
    analyst:payload.analyst,reviewer:payload.reviewer
  }));
  // Describe the actual evidence source so the dashboard never presents a
  // historical sample as a current live result.
  const label=stats.resumed?'Recovery sample':
    (stats.mode==='overnight'?(qualifying?'Overnight run':'Unverified overnight attempt'):'Sample run');
  const source={
    file,
    mode:stats.mode,
    resumed:stats.resumed,
    qualifying,
    startedAt:rows[0].at,
    finishedAt:rows.at(-1).at,
    seconds:Math.round(stats.duration/1000),
    label
  };
  return {stats,replay,events,cases,handoffs,baseline,candidate,source};
}

// Prefer a qualifying uninterrupted overnight run, then a resumed overnight
// log, then a validated sample. An overnight log that fails the qualifying
// checks never displaces valid sample evidence. Newer finishes win ties.
export function selectRun(entries) {
  if(!entries.length)throw new Error('No validated run evidence');
  const rank=e=>{
    if(e.stats.mode!=='overnight')return 1;
    if(e.stats.resumed)return 2;
    return (e.qualifying ?? overnightQualifies(e.rows))?3:0;
  };
  return entries.reduce((best,e)=>
    rank(e)>rank(best)||(rank(e)===rank(best)&&e.rows.at(-1).at>best.rows.at(-1).at)?e:best);
}

export function loadReport(directory=new URL('../runs/',import.meta.url)){
  const entries=[];
  for(const name of readdirSync(directory).filter(name=>name.endsWith('.jsonl')).sort()){
    try{
      const rows=readFileSync(new URL(name,directory),'utf8').trim().split('\n').map(JSON.parse);
      const stats=inspectLog(rows);
      const qualifying=stats.mode==='overnight' && !stats.resumed && overnightQualifies(rows);
      entries.push({file:name,stats,rows,qualifying});
    }catch{/* skip malformed or invalid logs */}
  }
  const best=selectRun(entries);
  return buildReport(best.rows,best.file);
}
