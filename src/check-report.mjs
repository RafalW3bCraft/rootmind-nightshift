import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
 for(const width of [320,375,768,1280]){
  const page=await browser.newPage({viewport:{width,height:840},isMobile:width<600,hasTouch:width<600});
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  assert.equal(await page.locator('h1').textContent(),'Morning report');
  const measure=()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  console.log('width',width,'overflow',await measure());
  assert.equal(await measure(),0);
  await page.keyboard.press('Tab');
  // Overnight reports include the SonarQube gate link before the compare link.
  assert((await page.evaluate(()=>document.activeElement.href)).startsWith('https://'));
  for(let i=0;i<3&&!(await page.evaluate(()=>document.activeElement.href)).includes('/compare/');i++){
    await page.keyboard.press('Tab');
  }
  assert((await page.evaluate(()=>document.activeElement.href)).includes('/compare/'));
  for(let i=0;i<10;i++){
    if(await page.evaluate(()=>document.activeElement.tagName==='SUMMARY'))break;
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');
  assert(await page.locator('details[open]').isVisible());
  assert.equal(await measure(),0);
  console.log('keyboard disclosure and layout passed');
  await page.close();
 }
}finally{await browser.close()}
