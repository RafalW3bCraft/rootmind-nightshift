import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {identity} from '../src/identity.mjs';

test('overnight verifies a clean main without relying on the caller’s PATH', t => {
  const cwd = process.cwd();
  const path = process.env.PATH;
  const dir = mkdtempSync(join(tmpdir(), 'nightshift-checkout-'));
  t.after(() => {
    process.chdir(cwd);
    if (path === undefined) delete process.env.PATH;
    else process.env.PATH = path;
    rmSync(dir, {recursive:true, force:true});
  });
  process.chdir(dir);
  process.env.PATH = '';
  const git = (...args) => execFileSync('/usr/bin/git', args, {
    env:{PATH:'/usr/bin:/bin'}, encoding:'utf8'
  }).trim();
  git('init','-q','-b','main');
  git('-c','user.name=Night Shift','-c','user.email=test@example.invalid',
    'commit','--allow-empty','-q','-m','initial');
  const sha = git('rev-parse','HEAD');
  git('update-ref','refs/remotes/origin/main',sha);
  assert.equal(identity('overnight').revision,sha);

  const initialSource=identity('sample').source;
  mkdirSync('src');
  writeFileSync('src/application.mjs','export const value = 1;');
  assert.notEqual(identity('sample').source,initialSource);
  mkdirSync('public');
  writeFileSync('public/index.html','<!doctype html>');
  const organizedSource=identity('sample').source;
  assert.notEqual(organizedSource,initialSource);
  mkdirSync('coverage');
  writeFileSync('coverage/coverage-final.json','generated output');
  assert.equal(identity('sample').source,organizedSource);

  git('switch','-q','-c','other');
  assert.throws(() => identity('overnight'), /clean main/);
  git('switch','-q','main');
  writeFileSync('pending.txt','requires review');
  assert.throws(() => identity('overnight'), /clean main/);
});

test('overnight allows only its own exported log, never other untracked files', t => {
  const cwd = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), 'nightshift-resume-'));
  t.after(() => {
    process.chdir(cwd);
    rmSync(dir, {recursive:true, force:true});
  });
  process.chdir(dir);
  const git = (...args) => execFileSync('/usr/bin/git', args, {
    env:{PATH:'/usr/bin:/bin'}, encoding:'utf8'
  }).trim();
  git('init','-q','-b','main');
  git('-c','user.name=Night Shift','-c','user.email=test@example.invalid',
    'commit','--allow-empty','-q','-m','initial');
  const sha = git('rev-parse','HEAD');
  git('update-ref','refs/remotes/origin/main',sha);
  mkdirSync('runs');
  writeFileSync('runs/README.md','published evidence');
  git('add','runs/README.md');
  git('-c','user.name=Night Shift','-c','user.email=test@example.invalid',
    'commit','-q','-m','runs');
  const updated = git('rev-parse','HEAD');
  git('update-ref','refs/remotes/origin/main',updated);

  const file = 'runs/first-night.jsonl';
  writeFileSync(file,'{"seq":1}\n');
  assert.throws(() => identity('overnight'), /clean main/);
  assert.equal(identity('overnight',[file]).revision,updated);
  writeFileSync(file+'.tmp','partial');
  assert.throws(() => identity('overnight',[file]), /clean main/);
  assert.equal(identity('overnight',[file,file+'.tmp']).revision,updated);
  writeFileSync('runs/other.jsonl','{"seq":2}\n');
  assert.throws(() => identity('overnight',[file,file+'.tmp']), /clean main/);
  writeFileSync('pending.txt','requires review');
  assert.throws(() => identity('overnight',[file,file+'.tmp']), /clean main/);
});
