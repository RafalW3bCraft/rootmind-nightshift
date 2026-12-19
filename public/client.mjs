import {makeAssistant} from './steel-ui.mjs';
import {gateLabel} from './display.mjs';
const el=id=>document.getElementById(id);
const text=(id,value)=>{el(id).textContent=value;};
const create=(tag,value,className)=>{
  const node=document.createElement(tag);
  node.textContent=value??'';
  if(className)node.className=className;
  return node;
};
let report;
let timeline=false;

function showChart(key,target,number){
  const bars=report.replay.map(item=>create('span','',item[key].findings.length?'diff':''));
  el(target).replaceChildren(...bars);
  const total=bars.filter(bar=>bar.className==='diff').length;
  text(number,total);
  return total;
}

function heading(){
  const original=showChart('before','original','before');
  const current=showChart('after','candidate','after');
  const total=report.replay.length;
  text('total',total+' cases');
  text('outcome',current?'Ranking needs review':'Rankings now match');
  text('summary','The original browser disagreed with MCP in '+original+' of '+total+
    ' cases. The review branch has '+current+' differences across mobile and desktop. The change awaits approval.');
  el('compare').href='https://github.com/RafalW3bCraft/account-desk/compare/'+report.baseline+'...'+report.candidate;
}

function longDuration(seconds){
  const hours=Math.floor(seconds/3600);
  const minutes=Math.floor(seconds%3600/60);
  const rest=Math.floor(seconds%60);
  return (hours?hours+' h ':'')+(minutes?minutes+' m ':'')+rest+' s';
}

function activity(){
  const {stats,events,handoffs,source}=report;
  const day=value=>new Date(value).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
  const startDay=day(events[0].at), endDay=day(events.at(-1).at);
  const startTime=events[0].at.slice(11,19), endTime=events.at(-1).at.slice(11,19);
  const seconds=stats.duration/1000;
  text('duration',seconds>=3600?longDuration(seconds):seconds.toFixed(3)+' s');
  text('stamp',startDay===endDay
    ? source.label+' · '+startDay+' · '+startTime+'–'+endTime+' UTC'
    : source.label+' · '+startDay+' '+startTime+' UTC – '+endDay+' '+endTime+' UTC');
  if(stats.resumed){
    const next=events.slice(0,events.findIndex(row=>row.name==='resume')).filter(row=>row.name==='checkpoint').at(-1)?.next;
    text('resume','Omega resumed at the '+next+' checkpoint after a forced stop. All '+stats.cases+
      ' cases ran once. This sample does not prove six hours of unattended work.');
  }else if(stats.mode==='overnight'){
    text('resume','No restart was recorded. All '+stats.cases+' cases ran once in this overnight log. Check the event window and quality gate separately.');
  }else{
    text('resume','No restart was recorded. All '+stats.cases+' cases ran once. This sample does not prove six hours of unattended work.');
  }
  const raw=el('rawLog');
  if(raw && source.file){
    raw.href='https://github.com/RafalW3bCraft/rootmind-nightshift/blob/main/runs/'+source.file;
    raw.textContent='Raw log: '+source.file+' ↗';
  }
  el('traces').replaceChildren(...handoffs.flatMap(row=>[
    create('code','Analyst · '+row.analyst),create('code','Reviewer · '+row.reviewer)
  ]));
}

function caseItem(item){
  const details=create('details','','item');
  const summary=create('summary','Case '+item.id+' · '+item.label);
  summary.append(create('span',item.after.findings.length?'Review':'Matches MCP'));
  details.append(summary);
  const ranks=[
    ['Original · 375 px',item.before.mobile],['Original · 1280 px',item.before.desktop],
    ['Review · 375 px',item.after.mobile],['Review · 1280 px',item.after.desktop],
    ['MCP reference',item.after.mcp]
  ];
  for(const [label,ids] of ranks){
    const line=create('div','','ranking');
    line.append(create('span',label),create('b',ids.map(n=>'#'+n).join('  ')));
    details.append(line);
  }
  return details;
}

function eventItem(row){
  const line=create('div','','event');
  const clock=create('time',row.at.slice(11,23));
  clock.dateTime=row.at;
  const label=row.stage??row.name;
  const info=row.next?'Next · '+row.next:row.action;
  line.append(clock,create('div',label),create('span',row.name==='case'?'#'+row.caseId:info));
  return line;
}

function drawList(){
  const value=el('filter').value;
  const items=timeline?report.events.filter(row=>value==='all'||
    (value==='handoffs'&&row.name==='checkpoint')||
    (value==='recovery'&&(row.name==='resume'||row.action==='reuse'))):
    report.replay.filter(row=>value==='all'||row.label===value);
  text('count',items.length+(timeline?' events':' cases'));
  el('list').replaceChildren(...items.map(timeline?eventItem:caseItem));
}

function selectView(isTimeline){
  timeline=isTimeline;
  el('cases').setAttribute('aria-pressed',String(!timeline));
  el('timeline').setAttribute('aria-pressed',String(timeline));
  text('viewTitle',timeline?'Recovery timeline':'Controlled comparisons');
  text('hint',timeline?(report.stats.resumed?
    'Recorded in UTC. The runner restarted between the analyst and reviewer.':
    'Recorded in UTC. No restart was recorded in this run.'):
    'Expand a case to compare the top five issue IDs. These IDs belong to test data.');
  const options=timeline?[['handoffs','Checkpoints'],['recovery','Recovery']]:
    [...new Set(report.replay.map(row=>row.label))].map(label=>[label,label]);
  el('filter').replaceChildren(new Option(timeline?'All events':'All labels','all'),
    ...options.map(([value,label])=>new Option(label,value)));
  drawList();
}

async function read(url,timeout){
  const response=await fetch(url,{signal:AbortSignal.timeout(timeout)});
  if(!response.ok)throw new Error('Unavailable');
  return response.json();
}

let requestNumber=0;
async function showGate(number){
  const gate=await read('/api/gate',40000).catch(()=>null);
  if(number!==requestNumber)return;
  const label=gateLabel(gate);
  el('gateText').classList.toggle('ok',label.startsWith('✓'));
  text('gateText',label);
  assistant.setGate(gate);
  return gate;
}
async function reload(){
  const number=++requestNumber;
  assistant.reset('Loading evidence…');
  el('gateText').classList.remove('ok');
  text('gateText','· Checking');
  el('reload').disabled=true;
  el('report').hidden=true;
  text('status','Checking the published log…');
  el('status').hidden=false;
  try{
    report=await read('/api/report',9000);
    heading();
    activity();
    selectView(timeline);
    assistant.ready(report);
    el('report').hidden=false;
    el('status').hidden=true;
    el('reload').lastChild.textContent='Refresh';
    void showGate(number);
  }catch{
    assistant.reset('Unavailable · retry below');
    text('gateText',gateLabel(null));
    text('status','The report could not be verified. Retry or inspect the raw recovery log below.');
    el('reload').lastChild.textContent='Retry';
  }finally{
    el('reload').disabled=false;
  }
}
el('cases').onclick=()=>selectView(false);
el('timeline').onclick=()=>selectView(true);
el('filter').onchange=drawList;
el('reload').onclick=reload;
function inspect(answer) {
  selectView(Boolean(answer?.proof));
  if(answer?.proof){
    el('filter').value='recovery';
    drawList();
  }
  const selected=answer?.row;
  const filtered=selected && answer.ids?.length>1 && answer.ids.length<report.replay.length;
  if(filtered){
    el('filter').value=selected.label;
    drawList();
  }
  const rows=filtered?report.replay.filter(row=>row.label===selected.label):report.replay;
  const index=rows.findIndex(row=>row.id===selected?.id);
  const item=el('list').children[index];
  if(item){
    item.open=true;
    item.querySelector('summary').focus({preventScroll:true});
    item.scrollIntoView({block:'center'});
  }else{
    el('filter').focus({preventScroll:true});
    document.querySelector('.explorer').scrollIntoView();
  }
}
const assistant=makeAssistant({inspect,readReport:()=>read('/api/report',9000),getGate:()=>showGate(++requestNumber)});
void reload();
