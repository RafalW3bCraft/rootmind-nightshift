import {respond,intent,auditRows,verifyRecovery} from './steel-core.mjs';
import {gateLabel} from './display.mjs';

const el=id=>document.getElementById(id);
const node=(tag,text,css='')=>{
  const element=document.createElement(tag);
  element.className=css;
  element.textContent=text;
  return element;
};
function metric(key,value) {
  const line=node('div',key,'metric');
  line.append(node('b',value));
  return line;
}
function ranks(row) {
  const ids=list=>list.map(id=>'#'+id).join(' ');
  el('inspector').replaceChildren(node('h3','Case '+row.id+' · '+row.label),
    metric('Original · mobile',ids(row.before.mobile)),metric('Original · desktop',ids(row.before.desktop)),
    metric('Review · mobile',ids(row.after.mobile)),metric('Review · desktop',ids(row.after.desktop)),
    metric('MCP',ids(row.after.mcp)),node('p','Top five issue IDs in a controlled replay. The review branch is unmerged.'));
}
function overview(report,gate) {
  const {total,before,after}=auditRows(report.replay);
  const {unique}=verifyRecovery(report);
  el('inspector').replaceChildren(node('h3','Ranking drift'),
    metric('Original',before+' / '+total),metric('Review branch',after+' / '+total),
    metric(report.stats.resumed?'Resumed run':'Recorded run',unique+' cases'),metric('SonarQube',gate===undefined?'Checking…':gateLabel(gate)),
    node('p',report.source?.qualifying?'Controlled tests at 375 and 1280 px. This log is the recorded overnight run.':
      report.stats.mode==='overnight'?'Controlled tests at 375 and 1280 px. This overnight log does not pass the qualifying checks.':
      'Controlled tests at 375 and 1280 px. The short recovery run is separate from the overnight test.'));
}
function message(body,user=false) {
  const chat=el('conversation');
  el('welcome').hidden=true;
  const card=node('div','',user?'message user':'message');
  card.append(node('strong',user?'You':'✦  Steel'),node('p',body));
  chat.append(card);
  while(chat.childElementCount>31)chat.children[1].remove();
  chat.scrollTop=chat.scrollHeight;
}
function download(report,gate,last) {
  const full=respond('Verify all',report,gate);
  const lines=['# Account Desk review',new Date().toISOString(),full.body,last?.row?last.body:'',
    'Review '+el('compare').href,'Analysis '+el('gate').href,'Repository '+document.querySelector('.source').href];
  const link=node('a','');
  link.download='steel-review.md';
  link.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/markdown'}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
async function track(signal) {
  try{
    const data=await fetch('/api/progress',{signal}).then(r=>r.json());
    if(!signal.aborted&&data.stage)status(data.stage+'…','busy');
  }catch{ /* Progress is optional. The final receipt is required. */ }
}
async function runPrivate(command) {
  const controller=new AbortController();
  const timer=setInterval(()=>track(controller.signal),1500);
  try{return await perform(command);}
  finally{clearInterval(timer);controller.abort();}
}
async function perform(command) {
  const response=await fetch('/api/work',{method:'POST',headers:{'X-Steel':command}});
  const result=await response.json();
  if(!response.ok)return {error:true,body:result.error};
  if(result.suggestion)return {body:'Omega reviewer · case '+result.caseId+' · suggestion only\n'+result.suggestion};
  return {body:[
    'Build complete. '+result.original+' tests passed on the original and '+result.review+' on review.',
    'Browser checks with differences · public snapshot '+result.publicDrift+', controlled original '+result.before+', controlled review '+result.after+'.',
    'Tirion regression passed · '+result.order.join(' → '),
    'Omega reviewer suggestion · '+result.advice,
    'Local report · .state/'+result.id+'/report.html',
    'Human review required. Nothing was pushed.'
  ].join('\n')};
}
function shortcuts(last,submit) {
  const labels=last?.row?['Next case','Check recovery','Check gate']:['Analyze drift','Debug a case','Check recovery','Check gate'];
  if(last?.row&&!el('work').hidden)labels.unshift('Ask Omega');
  el('suggest').replaceChildren(...labels.map(label=>{
    const button=node('button',label);
    button.onclick=()=>submit(label,label==='Ask Omega'?'case-'+last.row.id:null);
    return button;
  }));
}
function status(label,state='ready') {
  el('workStatus').textContent=label;
  el('workStatus').dataset.state=state;
}
function bindForm(submit) {
  const ask=el('ask');
  el('prompt').onsubmit=event=>{
    event.preventDefault();
    const text=ask.value.trim();
    if(text){ ask.value=''; void submit(text); }
  };
  ask.onkeydown=event=>{
    if(event.key==='PageUp'||event.key==='PageDown'){
      event.preventDefault();
      const chat=el('conversation');
      chat.scrollTop+=(event.key==='PageUp'?-1:1)*chat.clientHeight*0.85;
    }
    if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){
      event.preventDefault();
      el('prompt').requestSubmit();
    }
  };
  el('verifyAll').onclick=()=>submit('Verify all');
  el('work').onclick=()=>submit('Run local checks','verify');
  fetch('/api/mode').then(r=>r.json()).then(({local})=>{
    if(local===true){
      el('mode').textContent='Local studio';
      el('work').hidden=false;
    }
  }).catch(()=>{el('work').hidden=true;});
}

function scheduleChecks(check,available) {
  const picker=el('interval'), button=el('toggleAuto');
  let next=0, timer, running=false, last='';
  function show() {
    const time=new Date(next).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    el('autoState').textContent=next?last+' · Next '+time+' in this tab':'Off · Checks run in this tab only';
  }
  async function tick(){
    if(!next || running || Date.now()<next)return;
    clearTimeout(timer);
    if(!available()){
      timer=setTimeout(tick,5000);
      return;
    }
    running=true;
    el('autoState').textContent='Checking report and gate…';
    try {
      last=await check();
    } catch {
      last='Check unavailable';
    } finally {
      running=false;
      if(next){
        const delay=Number(picker.value)*3600000;
        next=Date.now()+delay;
        timer=setTimeout(tick,delay);
      }
      show();
    }
  }
  button.onclick=()=>{
    clearTimeout(timer);
    next=next?0:Date.now();
    picker.disabled=Boolean(next);
    button.textContent=next?'Pause auto-check':'Start auto-check';
    show();
    void tick();
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void tick();});
}

export function makeAssistant({inspect,getGate,readReport}) {
  let report,gate,last;
  let busy=false;
  function controls() {
    const disabled=busy||!report;
    for(const item of document.querySelectorAll('.workspace button, #ask'))item.disabled=disabled;
    el('interval').disabled=disabled||el('toggleAuto').textContent==='Pause auto-check';
    el('send').disabled=disabled||!el('ask').value.trim();
    el('reload').disabled=busy;
  }
  function update() {
    if(last?.row)ranks(last.row);
    else if(report)overview(report,gate);
    el('inspect').textContent=last?.proof?'Inspect recovery ↓':'Inspect cases ↓';
    shortcuts(last,submit);
    controls();
  }
  function fresh() {
    last=null;
    el('conversation').replaceChildren(el('welcome'));
    el('welcome').hidden=false;
    el('ask').value='';
    update();
  }
  async function answer(text) {
    const {action}=intent(text);
    if(action==='verify'||action==='gate')gate=await getGate();
    if(/^ask omega$/i.test(text)&&last?.row&&!el('work').hidden)return runPrivate('case-'+last.row.id);
    if(/^run local checks$/i.test(text))return {body:el('work').hidden?
      'Local runs require the private studio. This dashboard can verify the published report.':
      'Choose Run local checks to start the build, test both targets and ask Tirion and Omega to review the results.'};
    return respond(text,report,gate,last);
  }
  async function submit(text,local=false) {
    if(!report||busy)return;
    busy=true;
    controls();
    message(text,true);
    status(local?'Running local checks…':'Checking…','busy');
    try{
      const result=local?await runPrivate(local):await answer(text);
      if(result.action && !['help','schedule'].includes(result.action))last=result;
      message(result.body);
      status(result.error?'Check failed':'Ready',result.error?'error':'ready');
    }catch{
      message('I could not verify this request. Refresh the evidence and try again.');
      status('Check failed','error');
    }finally{
      busy=false;
      update();
      el('ask').focus({preventScroll:true});
    }
  }
  el('ask').oninput=controls;
  el('clear').onclick=()=>{fresh();status('Ready');el('ask').focus();};
  el('inspect').onclick=()=>inspect(last);
  el('export').onclick=()=>download(report,gate,last);
  bindForm(submit);
  scheduleChecks(async()=>{
    const data=await readReport();
    const audit=auditRows(data.replay);
    verifyRecovery(data);
    const receipt=await getGate();
    const label=gateLabel(receipt);
    return audit.after+' of '+audit.total+' differ · '+label;
  },()=>Boolean(report)&&!busy);
  return {
    reset(label){
      report=null;
      gate=undefined;
      fresh();
      el('inspector').replaceChildren(node('p',label));
      status(label,'busy');
    },
    ready(data){
      auditRows(data.replay);
      verifyRecovery(data);
      report=data;
      update();
      status('Ready');
    },
    setGate(data){
      gate=data;
      if(report&&!last?.row)overview(report,gate);
    }
  };
}
