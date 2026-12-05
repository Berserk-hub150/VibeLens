export const RULES = [
  {id:'claude',name:'Claude',emails:['noreply@anthropic.com'],logins:['claude[bot]']},
  {id:'codex',name:'OpenAI Codex',emails:['noreply@openai.com','codex@openai.com'],logins:['chatgpt-codex-connector[bot]']},
  {id:'copilot',name:'GitHub Copilot',emails:['copilot@github.com'],logins:['copilot-swe-agent[bot]','copilot[bot]'],aliases:['copilot']},
  {id:'cursor',name:'Cursor',emails:['cursoragent@cursor.com','agent@cursor.com'],logins:['cursor[bot]']},
  {id:'devin',name:'Devin',emails:[],logins:['devin-ai-integration[bot]']},
  {id:'jules',name:'Google Jules',emails:[],logins:['google-labs-jules[bot]','jules[bot]']},
  {id:'gemini',name:'Gemini',emails:[],logins:['gemini-code-assist[bot]']},
  {id:'opencode',name:'OpenCode',emails:['noreply@opencode.ai'],logins:['opencode[bot]']},
  {id:'aider',name:'Aider',emails:[],logins:[]}
];
const clean=x=>typeof x==='string'?x.trim().toLowerCase():'';
export function identify(email,login,name,role){
  const e=clean(email), l=clean(login), n=clean(name);
  const gh=e.match(/^(?:\d+\+)?([^@]+)@users\.noreply\.github\.com$/)?.[1];
  return RULES.filter(r=>r.emails.includes(e)||r.logins.includes(l)||r.logins.includes(gh)|| (r.aliases||[]).includes(gh)|| (r.id==='aider'&&role==='coauthor'&&n==='aider')).map(r=>r.id);
}
export function classify(item){
  const c=item.commit||{}, evidence=[];
  for(const role of ['author','committer']){
    const identity=c[role]||{};
    for(const agent of identify(identity.email,item[role]?.login,identity.name,role)) evidence.push({agent,role});
  }
  // Only a contiguous Git-style trailer block at the end of the message, not mentions in prose.
  const lines=String(c.message||'').trimEnd().split(/\r?\n/); const trailers=[];
  for(let i=lines.length-1;i>=0;i--){if(/^[A-Za-z][A-Za-z0-9-]*:\s*.+$/.test(lines[i]))trailers.unshift(lines[i]);else break;}
  for(const line of trailers){
    const m=line.match(/^co-authored-by:\s*(.*?)\s*<([^<>\s]+)>\s*$/i);
    if(m)for(const agent of identify(m[2],null,m[1],'coauthor'))evidence.push({agent,role:'coauthor'});
  }
  const unique=[...new Map(evidence.map(e=>[e.agent+':'+e.role,e])).values()];
  return {sha:item.sha, date:c.author?.date||c.committer?.date||null, agents:[...new Set(unique.map(e=>e.agent))].sort(),evidence:unique};
}
export function summarize(commits){
  const unique=[...new Map(commits.filter(c=>typeof c.sha==='string'&&c.sha).map(c=>[c.sha,c])).values()];
  const agents=Object.fromEntries(RULES.map(r=>[r.id,0])), months={};let attributed=0,multiple=0;
  const matches=[];
  for(const item of unique){const c=classify(item);const month=/^\d{4}-\d{2}/.exec(c.date||'')?.[0]||'unknown';const m=months[month]??={total:0,attributed:0};m.total++;
    if(c.agents.length){attributed++;m.attributed++;matches.push(c);if(c.agents.length>1)multiple++;for(const a of c.agents)agents[a]++;}}
  return {total:unique.length,attributed,unknown:unique.length-attributed,multiple,percent:unique.length?100*attributed/unique.length:null,agents:RULES.map(r=>({id:r.id,name:r.name,count:agents[r.id]})).filter(a=>a.count).sort((a,b)=>b.count-a.count),months:Object.entries(months).sort().map(([month,m])=>({month,...m,percent:100*m.attributed/m.total})),matches};
}
export function parseRepo(url){try{const u=new URL(url);if(u.origin!=='https://github.com')return null;const p=u.pathname.split('/').filter(Boolean);if(p.length<2||!/^[-A-Za-z0-9]+$/.test(p[0])||!/^[A-Za-z0-9_.-]+$/.test(p[1])||['.','..'].includes(p[1])||['settings','marketplace','topics','orgs','users','collections','features','sponsors','search','login','about','site','apps','account','explore','notifications','enterprise','codespaces','organizations'].includes(p[0].toLowerCase()))return null;return {owner:p[0],repo:p[1]};}catch{return null;}}
export async function scan({owner,repo,limit=500},request,onProgress=()=>{},signal){
  if(![100,500,1000,5000].includes(limit)||!parseRepo(`https://github.com/${owner}/${repo}`)||!/^[-A-Za-z0-9]+$/.test(owner)||!/^[A-Za-z0-9_.-]+$/.test(repo))throw Error('Invalid repository or scan limit.');
  const base=`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;const commits=[];let head=null,branch=null,complete=false,reason=null,remaining=null;
  try{
    const meta=await request(base,signal);remaining=meta.remaining;branch=meta.data.default_branch;if(meta.data.private)throw Error('Only public repositories are supported.');
    for(let page=1;commits.length<limit;page++){
      const params=new URLSearchParams({sha:head||branch,per_page:'100',page:String(page)});
      let res;
      try{res=await request(`${base}/commits?${params}`,signal);}catch(e){if(e.status===409&&page===1){complete=true;break;}throw e;}
      remaining=res.remaining;if(!Array.isArray(res.data))throw Error('Unexpected GitHub response');
      if(!head&&res.data.length)head=res.data[0].sha;
      commits.push(...res.data);onProgress({scanned:commits.length,limit,remaining});
      if(!res.next){complete=true;break;}
      if(commits.length>=limit){reason='scan_limit';break;}
    }
  }catch(e){if(!commits.length)throw e;reason=signal?.aborted?'cancelled':String(e.message||e);}
  return {schemaVersion:1,repository:`${owner}/${repo}`,branch,head,scannedAt:new Date().toISOString(),limit,complete,reason,remaining,...summarize(commits)};
}
