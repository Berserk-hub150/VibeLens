import {scan,parseRepo} from './core.js';
async function request(path,signal){
  const res=await fetch('https://api.github.com'+path,{signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),credentials:'omit',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
  const remaining=res.headers.get('x-ratelimit-remaining');
  if(!res.ok){const e=new Error(res.status===403||res.status===429?`GitHub API limit/access error (${res.status}). Try later.`:res.status===404?'Public repository not found.':`GitHub API error (${res.status}).`);e.status=res.status;throw e;}
  return {data:await res.json(),remaining:remaining===null?null:Number(remaining),next:/rel="next"/.test(res.headers.get('link')||'')};
}
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='vibelens-scan'||port.sender?.id!==chrome.runtime.id)return;
  let controller=null;let alive=true;
  const send=message=>{if(alive)try{port.postMessage(message);}catch{alive=false;}};
  port.onDisconnect.addListener(()=>{alive=false;controller?.abort();});
  port.onMessage.addListener(async m=>{
    if(m?.type==='cancel'){controller?.abort();return;}
    if(m?.type!=='scan'||controller)return;
    const repo=parseRepo(port.sender?.tab?.url||m.url||'');
    if(!repo){send({type:'error',message:'Open a public GitHub repository first.'});return;}
    controller=new AbortController();
    try{const result=await scan({...repo,limit:m.limit},request,p=>send({type:'progress',...p}),controller.signal);send({type:'result',result});}
    catch(e){send({type:'error',message:controller.signal.aborted?'Scan cancelled.':String(e.message||e)});}
    finally{controller=null;}
  });
});
