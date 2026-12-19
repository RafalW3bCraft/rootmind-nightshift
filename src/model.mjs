import {ChatCompletionsCompatibleProvider} from '@future-agi/omega-core';

export function modelConfig(env){
  const mode=env.SHIFT_MODEL || 'local';
  if(mode==='nim'){
    if(env.SHIFT_FREE_QUOTA!=='confirmed') throw new Error('Confirm a no-billing quota first');
    if(!env.NVIDIA_API_KEY?.trim()) throw new Error('NVIDIA key missing');
    return {
      id:'nim', model:'nvidia/nemotron-3-super-120b-a12b',
      baseUrl:'https://integrate.api.nvidia.com/v1', apiKey:env.NVIDIA_API_KEY
    };
  }
  if(mode!=='local') throw new Error('Unsupported model provider');
  return {
    id:'local',model:'qwen2.5-coder-1.5b-instruct',
    baseUrl:env.SHIFT_LOCAL_URL || (env.SHIFT_SPLIT_MODEL==='1'?'http://127.0.0.1:9932/v1':'http://127.0.0.1:9931/v1')
  };
}

export const model=new ChatCompletionsCompatibleProvider(modelConfig(process.env));

// Fail fast before preflight when the configured model server is unreachable,
// instead of burning the full Tirion timeout on a cold or missing process.
export async function modelReady(env=process.env) {
  const config=modelConfig(env);
  let base=config.baseUrl;
  while(base.endsWith('/'))base=base.slice(0,-1);
  const url=base+'/models';
  const headers=config.apiKey?{authorization:'Bearer '+config.apiKey}:undefined;
  let response;
  try {
    response=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:'error',credentials:'omit',headers});
  } catch {
    throw new Error('Model server not ready at '+config.baseUrl);
  }
  if(!response.ok) throw new Error('Model server not ready at '+config.baseUrl);
  return config.baseUrl;
}
