import {verifyReport} from './facts.mjs';
import {readFileSync} from 'node:fs';
import {candidate,baseline} from './pins.mjs';
import {outcome} from './triage.mjs';

const repo = 'https://github.com/RafalW3bCraft/account-desk';
const escape = value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const findings = rows=>rows.flatMap(row=>row.findings);

function source(href,live) {
  if (!href) return 'None';
  if (!href.startsWith(repo+'/')) throw new Error('Unexpected source');
  const path=href.slice(repo.length+1);
  if (/^issues\/[0-9]+$/.test(path)) {
    const issue='#'+path.slice(7);
    return live ? `<a href="${href}">${issue}</a>` : issue;
  }
  if (/^commit\/[a-f0-9]{40}$/.test(path) && live) return `<a href="${href}">${path.slice(7,14)}</a>`;
  throw new Error('Unknown evidence link');
}

function table(rows,title,live=false) {
  return `<table><caption>${title}</caption>
    <thead><tr><th scope="col">Width</th><th scope="col">Browser</th><th scope="col">MCP</th></tr></thead>
    <tbody>${rows.map(row=>`<tr><th scope="row">${Number(row.width)} px</th>
    <td>${source(row.page.href,live)}</td><td>${source(row.mcp.href,live)}</td></tr>`).join('')}</tbody></table>`;
}

function status(before,after) {
  const text = outcome(before,after);
  const warn = after.length || text==='Incomplete';
  return `<p class="status ${warn?'warn':''}">${text}</p>`+
    (after.length ? `<p>Check ${escape([...new Set(after)].join(', '))}</p>`:'');
}

export function render(result,events) {
  verifyReport(result);
  const {at,live,before,controlled} = result;
  const reused=new Set(events.filter(e=>e.event==='reuse').map(e=>e.key));
  const failures=events.filter(e=>e.event==='error').length;
  const link=sha=>`<a href="${repo}/commit/${sha}">${sha.slice(0,7)}</a>`;
  const styles=readFileSync(new URL('../public/report.css',import.meta.url),'utf8');
  const captured=new Date(at).toISOString().replace('T',' ').slice(0,19);
  const aligned=outcome(findings(before),findings(controlled))==='Drift resolved';
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Morning report · Account Desk Night Shift</title><style>${styles}</style>
    </head><body><header><div class="wrap"><div class="brand"><i aria-hidden="true"></i> ACCOUNT DESK &nbsp; / &nbsp; NIGHT SHIFT</div>
    <h1>Morning report</h1><p>Snapshot taken ${captured} UTC</p></div></header>
    <main><section class="summary">
    ${result.gate?.status==='OK' ? `<p>Runner gate checked on ${escape(result.gate.revision)} · <a href="https://sonarcloud.io/summary/overall?id=RafalW3bCraft_account-desk-nightshift&amp;branch=main">SonarQube Cloud</a></p>` : ''}<h2>Review the assignment rule</h2>
    <p>${aligned?'The change resolved a ranking difference in the controlled replay.':'Review the measured results before accepting the change.'}
    Missing assignment data gives no evidence that an issue needs an owner.</p>
    <a href="${repo}/compare/${baseline}...${candidate}">Inspect the change on GitHub →</a></section>
    <div class="grid"><article><h2>Public snapshot</h2>${status([],findings(live))}
    <p>Both interfaces read the same public data. Links open the sources they recommended.</p>
    ${table(live,'Candidate · '+candidate.slice(0,7),true)}
    <h3>Checks</h3><p>Compared issue order, top source, pull request filtering and stale exports.</p>
    <p>${result.regression?.passed ? 'Tirion’s additional ordering passed on both screens.' : 'Tirion’s additional test needs review.'}</p></article>
    <article><h2>Controlled replay</h2>${status(findings(before),findings(controlled))}
    <p>Test issue #41 has unknown ownership. #42 has an owner and #43 is unassigned.</p>
    ${table(before,'Before · '+baseline.slice(0,7))}${table(controlled,'After · '+candidate.slice(0,7))}</article></div>
    <article class="review"><h2>Awaiting human review</h2><p>${result.gate?.status==='OK' ? 'SonarQube main gate passed for the runner revision. No merge or deployment.' : 'SonarQube gate unverified. No merge or deployment.'}</p>
    <p>Baseline ${link(baseline)} · Candidate ${link(candidate)}</p>
    <details><summary>Run evidence and recovery</summary>
    <p>Reused ${reused.size} completed stages. Recorded ${failures} errors.</p>
    <p>Independent check · <code>${escape(result.proof.scoredHandoff.verificationCommand)}</code> · ${escape(result.proof.scoredHandoff.observedOutput)}</p>
    <p>Omega analyst · ${escape(result.analysis.analyst.trace)}<br>Omega reviewer · ${escape(result.analysis.reviewer.trace)}</p>
    <p>Input and code digest · ${escape(result.hash)}</p>
    <ol>${events.map(e=>`<li>${escape(e.at)} · ${escape(e.key)} · ${escape(e.event)}</li>`).join('')}</ol>
    </details></article></main></body></html>`;
}
