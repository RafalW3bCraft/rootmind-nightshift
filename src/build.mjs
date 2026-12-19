import {execFileSync} from 'node:child_process';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadReport} from './evidence.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
for(const directory of ['src','test','public']){
  const path=join(root,directory);
  for(const name of readdirSync(path).filter(name=>name.endsWith('.mjs'))){
    execFileSync(process.execPath,['--check',join(path,name)]);
  }
}
for(const name of ['index.html','console.css','steel.css']){
  if(!readFileSync(join(root,'public',name),'utf8').trim())throw new Error('Missing '+name);
}
const report=loadReport();
console.log('Checked client, server and evidence for',report.cases.length,'cases and',report.replay.length,'comparisons.');
