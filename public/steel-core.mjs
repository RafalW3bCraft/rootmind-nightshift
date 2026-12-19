import {gateLabel} from './display.mjs';

function intact(ids) {
  return Array.isArray(ids) && ids.length===5 && new Set(ids).size===5 &&
    ids.every(id=>Number.isSafeInteger(id) && id>0);
}
function differs(result) {
  const {mobile,desktop,mcp}=result;
  if (![mobile,desktop,mcp].every(intact)) throw new Error('Incomplete rankings');
  return mcp.some((id,index)=>mobile[index]!==id || desktop[index]!==id);
}

export function auditRows(rows) {
  if(!rows?.length || new Set(rows.map(r=>r.id)).size!==rows.length) throw new Error('Missing or repeated case');
  const before=rows.filter(r=>differs(r.before));
  const after=rows.filter(r=>differs(r.after));
  return {total:rows.length,before:before.length,after:after.length,first:after[0]??before[0]??rows[0]};
}

const actions=[
 ['review',/\b(push|merge|deploy|publish|shell|delete|commit|write|force|execute)\b/],
 ['schedule',/\b(schedule|scheduled|scheduling|auto[ -]?check[s]?|automatic checks|pause checks|stop checks|every [0-9]+ hours?)\b/],
 ['verify',/\b(submit|submission|ready|verify all|verify everything|audit|all checks|full check|autopilot)\b/],
 ['recovery',/\b(resume|recovery|restart|recovered|crash|kill|sigkill|handoff|logs?|traces?|omega|timeline|hours?)\b/],
 ['gate',/\b(sonar|sonarqube|gate|quality)\b/],
 ['next',/\b(next case|next one|another|next)\b/],
 ['debug',/\b(debug|why|fix|reproduce|explain|case|details|diagnose|example)\b/],
 ['analyze',/\b(compare|analyse|analyze|drift|results?|findings|check|report|changes?|rankings?|summarize|cases|review|test|verify)\b/]
];
export function intent(text) {
  if(typeof text!=='string' || !text.trim() || text.length>360)throw new Error('Invalid request');
  const input=text.trim().toLowerCase();
  const label=input.match(/\b(bug|p0|urgent|blocker|priority: high|critical|p1|normal)\b/)?.[1];
  const match=input.match(/\bcase\s+#?(\d+)\b/)?.[1]??input.match(/\b\d{5,}\b/)?.[0];
  const id=match?Number(match):undefined;
  const fallback=id===undefined && !label?'help':'debug';
  const action=actions.find(([,pattern])=>pattern.test(input))?.[0]??fallback;
  return {action,label,id};
}

export function verifyRecovery({events,stats,handoffs}) {
  if(events.some((e,i)=>e.seq!==i+1) || events.at(-1)?.name!=='finish')throw new Error('Recovery record incomplete');
  const ids=events.filter(e=>e.name==='case').map(e=>e.caseId);
  const unique=new Set(ids).size;
  if(!unique||unique!==stats.cases||ids.length!==unique)throw new Error('Recovery sequence changed');
  const trace=handoffs[0];
  if(!trace?.analyst || !trace.reviewer || trace.analyst===trace.reviewer)throw new Error('No distinct traces');
  if(!stats.resumed){
    if(events.some(e=>e.name==='resume'))throw new Error('Recovery record incomplete');
    return {unique,next:null,reused:0};
  }
  if(events.filter(e=>e.name==='resume').length!==1)throw new Error('Recovery record incomplete');
  const pause=events.findIndex(e=>e.name==='resume');
  const next=events[pause-1]?.next;
  const rest=events.slice(pause+1);
  const resumed=rest.find(e=>e.name==='checkpoint');
  if(next!=='reviewer'||resumed?.next!=='final'||rest.some(e=>e.name==='case'))throw new Error('Recovery sequence changed');
  return {unique,next,reused:rest.filter(e=>e.action==='reuse').length};
}

function select(rows,query,previous) {
  if(query.id!==undefined)return rows.filter(row=>query.id===row.id);
  if(query.label)return rows.filter(row=>row.label===query.label);
  if(query.action==='next'&&previous?.ids?.length>1)return rows.filter(row=>previous.ids.includes(row.id));
  if(query.action==='debug' && previous?.row)return [previous.row];
  return rows;
}

function diagnose(row) {
  const remaining=differs(row.after);
  const result=remaining?row.after:row.before;
  const i=result.mcp.findIndex((id,j)=>id!==result.mobile[j]||id!==result.desktop[j]);
  if(i===-1)return 'Both widths and the MCP tool agree on the top five.';
  const width=result.mobile[i]!==result.mcp[i]?'mobile':'desktop';
  const label=remaining?'Review branch':'Original';
  const outcome=remaining?'This discrepancy still needs review.':'The review branch matches MCP at both widths.';
  const reason=result[width][i]===1?' Issue #1 has no assignment field. Missing data cannot establish that nobody owns the issue.':'';
  return label+' '+width+' rank '+(i+1)+' shows #'+result[width][i]+'. MCP shows #'+result.mcp[i]+'.'+reason+' '+outcome;
}

function comparison(report,query,previous) {
  const rows=select(report.replay,query,previous);
  if(!rows.length)return {action:'help',body:'That case is outside the published set. Try case '+report.replay[0].id+'.'};
  const audit=auditRows(rows);
  const index=rows.findIndex(r=>r.id===previous?.row?.id);
  const row=query.action==='next'?rows[(index+1)%rows.length]:audit.first;
  const counts=audit.before+' of '+audit.total+' controlled rankings differed from MCP. '+audit.after+' still differ on the review branch.';
  const body='Case '+row.id+' · '+row.label+'\n'+diagnose(row);
  const follow=query.action==='debug' && !query.label && query.id===undefined && previous?.row;
  const ids=follow?previous.ids:rows.map(r=>r.id);
  return {action:'debug',audit,row,ids,body:query.action==='analyze'?counts+'\n'+body:body};
}

const gateMessage=gate=>gateLabel(gate).startsWith('✓')?
  'Sonar way passed for Night Shift. '+gateLabel(gate)+'. The target repository has a separate review.':
  'SonarQube is unverified. Check the main analysis and try again.';

export function respond(text,report,gate,previous) {
  const query=intent(text);
  const {action}=query;
  if(action==='review')return {action,body:'I can inspect the proposed change and prepare a review brief. Publishing, merging and deployment require a maintainer. No repository changes made.'};
  if(action==='schedule')return {action,body:'In Evidence, choose an interval and select Start auto-check. I check the published report and SonarQube in this tab until you pause or reload. This does not start the private Omega runner.'};
  if(action==='help')return {action,body:'Try “debug case 322528”, “compare p1”, “check recovery” or “verify all”. I use the evidence in this report.'};
  if(action==='gate')return {action,body:gateMessage(gate)};
  if(action==='recovery'||action==='verify'){
    const proof=verifyRecovery(report);
    const audit=auditRows(report.replay);
    const recovery=proof.next?
      'Omega resumed at the '+proof.next+' checkpoint. '+proof.unique+' unique cases ran once and '+proof.reused+' stage results were reused.':
      'No restart was recorded in this log. '+proof.unique+' unique cases ran once in '+report.stats.mode+' mode.';
    const reason=report.stats.mode==='overnight'?
      'Check the event window, six-hour duration and SonarQube separately before treating this as qualifying evidence.':
      'This recovery sample cannot establish six hours of uninterrupted work.';
    const counts='I compared '+audit.total+' controlled cases at two browser widths. '+audit.after+' still differ from MCP.';
    return {action,proof,audit,body:action==='verify'?[counts,recovery,gateMessage(gate),reason].join('\n'):recovery+' '+reason};
  }
  return comparison(report,query,previous);
}
