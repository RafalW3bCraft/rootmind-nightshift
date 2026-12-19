import test from 'node:test';
import assert from 'node:assert/strict';
import {modelConfig,modelReady} from '../src/model.mjs';
import {createServer} from 'node:http';

test('local inference by default and explicit validation for NVIDIA',()=>{
  assert.match(modelConfig({}).baseUrl,/9931/);
  assert.match(modelConfig({SHIFT_SPLIT_MODEL:'1'}).baseUrl,/9932/);
  assert.throws(()=>modelConfig({SHIFT_MODEL:'unexpected'}),/Unsupported/);
  assert.throws(()=>modelConfig({SHIFT_MODEL:'nim'}),/quota/);
  assert.throws(()=>modelConfig({SHIFT_MODEL:'nim',SHIFT_FREE_QUOTA:'confirmed'}),/key/);
});

test('model readiness probes the configured local server before preflight',async t=>{
  // Reserve then release a port so the rejection case never depends on
  // whether a real local model server happens to be running on 9931.
  const closed=createServer();
  await new Promise(resolve=>closed.listen(0,'127.0.0.1',resolve));
  const closedUrl='http://127.0.0.1:'+closed.address().port+'/v1';
  await new Promise(resolve=>closed.close(resolve));
  await assert.rejects(modelReady({SHIFT_LOCAL_URL:closedUrl}),/Model server not ready/);
  const server=createServer((req,res)=>{
    res.writeHead(req.url==='/v1/models'?200:404,{'content-type':'application/json'});
    res.end('{"data":[]}');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const baseUrl='http://127.0.0.1:'+server.address().port+'/v1';
  assert.equal(await modelReady({SHIFT_LOCAL_URL:baseUrl}),baseUrl);
  assert.match(modelConfig({SHIFT_LOCAL_URL:baseUrl}).baseUrl,new RegExp(server.address().port));
});
