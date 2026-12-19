import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {chromium} from 'playwright-core';

const executable=process.env.CHROMIUM ?? chromium.executablePath();
const available=existsSync(executable);

test('dashboard, Steel chat, evidence views, export and auto-check',{skip:!available&&'Set CHROMIUM to a trusted Chromium executable'},async t=>{
  const port=3210+(process.pid%1000);
  const server=spawn(process.execPath,['src/console.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
  const started=new Promise(resolve=>{
    server.stdout.on('data',chunk=>{if(String(chunk).includes('listening'))resolve();});
  });
  const url='http://127.0.0.1:'+port;
  await Promise.race([started,new Promise((_,reject)=>setTimeout(()=>reject(new Error('server did not start')),10000))]);
  t.after(()=>server.kill('SIGTERM'));
  const browser=await chromium.launch({executablePath:executable});
  t.after(()=>browser.close());

  for(const {width,mobile} of [{width:375,mobile:true},{width:390,mobile:true},{width:768,mobile:false},{width:1280,mobile:false},{width:1440,mobile:false}]){
    const page=await browser.newPage({viewport:{width,height:840},isMobile:mobile,hasTouch:mobile});
    try{
      await page.goto(url);
      await page.locator('#report').waitFor({state:'visible',timeout:15000});
      // The dashboard states which evidence it is showing, never a fake live result.
      const stamp=await page.locator('#stamp').textContent();
      assert.match(stamp,/(Recovery sample|Sample run|Overnight run|Unverified overnight attempt)/);
      assert.match(stamp,/\d{2}:\d{2}:\d{2}[–-]\d{2}:\d{2}:\d{2} UTC/);
      assert.match(await page.locator('#rawLog').textContent(),/Raw log: [a-z0-9-]+\.jsonl/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),0);
      if(mobile){
        // Steel conversation with follow-up context.
        await page.fill('#ask','compare bug');
        await page.press('#ask','Enter');
        await page.locator('.message:not(.user)').last().waitFor({timeout:10000});
        assert.match(await page.locator('.message:not(.user)').last().textContent(),/Case 3225[0-9]+/);
        await page.fill('#ask','next one');
        await page.press('#ask','Enter');
        await page.locator('.message:not(.user)').nth(-1).waitFor({timeout:10000});
        assert.match(await page.locator('.message:not(.user)').last().textContent(),/rank|Case/);
        // Unsupported requests get an honest answer.
        await page.fill('#ask','push to production');
        await page.press('#ask','Enter');
        await page.locator('.message:not(.user)').last().waitFor({timeout:10000});
        assert.match(await page.locator('.message:not(.user)').last().textContent(),/maintainer|require/);
      }else{
        // Keyboard navigation reaches the workspace through the skip link.
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#main');
        // Case expansion and event timeline with filters.
        await page.locator('#list details summary').first().click();
        assert.ok(await page.locator('#list details[open]').first().isVisible());
        await page.locator('#timeline').click();
        await page.selectOption('#filter','recovery');
        assert.match(await page.locator('#count').textContent(),/[0-9]+ events/);
        // Auto-check starts, reports the tab-only scope and pauses.
        await page.locator('#toggleAuto').click();
        assert.match(await page.locator('#toggleAuto').textContent(),/Pause/);
        assert.match(await page.locator('#autoState').textContent(),/this tab|Checking report and gate/);
        await page.locator('#toggleAuto').click();
        assert.match(await page.locator('#toggleAuto').textContent(),/Start/);
        assert.match(await page.locator('#autoState').textContent(),/this tab/);
        // Downloadable brief is a real file download.
        const [download] = await Promise.all([
          page.waitForEvent('download',{timeout:10000}),
          page.locator('#export').click()
        ]);
        assert.match(await download.suggestedFilename(),/steel-review\.md/);
      }
    }finally{
      await page.close();
    }
  }
});

test('missing evidence keeps the dashboard usable with an honest error',{skip:!available&&'Set CHROMIUM to a trusted Chromium executable'},async t=>{
  const port=4210+(process.pid%1000);
  const server=spawn(process.execPath,['-e',
    'const {pathToFileURL}=require("url");import(pathToFileURL("src/console.mjs").href).then(m=>{const s=m.serve(()=>{throw new Error("missing")});s.listen('+port+',"127.0.0.1");})'
  ],{cwd:process.cwd(),stdio:['ignore','ignore','inherit']});
  const deadline=Date.now()+10000;
  while(Date.now()<deadline){
    try{
      if((await fetch('http://127.0.0.1:'+port+'/healthz')).ok)break;
    }catch{/* server still starting */}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  t.after(()=>server.kill('SIGTERM'));
  const browser=await chromium.launch({executablePath:executable});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1280,height:840}});
  try{
    await page.goto('http://127.0.0.1:'+port);
    await page.locator('#status').waitFor({state:'visible',timeout:15000});
    assert.match(await page.locator('#status').textContent(),/could not be verified|unavailable/i);
    assert.match(await page.locator('#gateText').textContent(),/Check unavailable/);
  }finally{
    await page.close();
  }
});
