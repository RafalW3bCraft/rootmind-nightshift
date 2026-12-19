import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {lock} from '../src/bind.mjs';
import {project} from '../src/collect.mjs';

test('only ranking fields survive projection',()=>{
  const privateText='DO NOT STORE';
  const row = {number:1,title:privateText,user:privateText,labels:[{name:'P1'},{name:privateText}]};
  const value=project([{sha:'1'.repeat(40),commit:{message:privateText}}],[row,
    {...row,number:2,assignees:[]},{...row,number:3,assignees:[privateText],pull_request:{url:privateText}}]);
  assert(!JSON.stringify(value).includes(privateText));
  assert.deepEqual(value.issues.map(i=>i.assignees),[undefined,[],[{}]]);
  assert.deepEqual(value.issues[0].labels,['p1']);
  assert.deepEqual(value.issues[2].pull_request,{});
  assert.throws(()=>project(null,[]));
  assert.throws(()=>project([],[{number:-1}]));
});
test('reject overlapping runs and release on close',t=>{
  const dir=mkdtempSync(join(tmpdir(),'lock-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const unlock=lock(dir);
  assert.throws(()=>lock(dir),/locked/);
  unlock();
  lock(dir)();
});

import {validateOrder,tirionTimeout} from '../src/action.mjs';
test('a Tirion proposal must be a novel, bounded issue permutation',()=>{
  assert.equal(validateOrder('arbitrary output'),null);
  assert.equal(validateOrder('["assigned","assigned","unknown"]'),null);
  assert.equal(validateOrder('["unknown","assigned","unassigned"]'),null);
  const valid=['assigned','unassigned','unknown'];
  assert.deepEqual(validateOrder(JSON.stringify(valid)),valid);
});
test('the Tirion timeout stays bounded but can cover a cold local model',()=>{
  assert.equal(tirionTimeout({}),120000);
  assert.equal(tirionTimeout({SHIFT_TIRION_TIMEOUT_MS:'300000'}),300000);
  assert.equal(tirionTimeout({SHIFT_TIRION_TIMEOUT_MS:'2147483648'}),2147483647);
  assert.equal(tirionTimeout({SHIFT_TIRION_TIMEOUT_MS:'1e30'}),2147483647);
  assert.equal(tirionTimeout({SHIFT_TIRION_TIMEOUT_MS:'900'}),120000);
  assert.equal(tirionTimeout({SHIFT_TIRION_TIMEOUT_MS:'nope'}),120000);
  assert.equal(tirionTimeout({SHIFT_TIRION_TIMEOUT_MS:'-5'}),120000);
});
