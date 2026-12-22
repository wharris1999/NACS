
export const BASE='https://open.faceit.com/data/v4';
export const int=v=>v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=0?Number(v):null;
export const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
export const matchId=v=>typeof v==='string'&&/^(?:\d+-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export const getFaceit=env=>async path=>{const r=await fetch(BASE+path,{headers:{Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'}});if(!r.ok)throw Error('FACEIT '+r.status);return r.json()};
export const stateOf=v=>/FINISHED|COMPLETED|FINAL/i.test(v||'')?'final':/^(ONGOING|LIVE|IN_PROGRESS|PLAYING|STARTED)$/i.test(v||'')?'live':/CANCELLED|ABORTED/i.test(v||'')?'cancelled':'upcoming';
export const safeURL=v=>typeof v==='string'&&v.startsWith('https://')?v:null;
export function divisionOf(name){name=String(name||'');if(!/\b(?:ESEA|S\s*\d{2}|Season\s*\d{2})\b/i.test(name)||/\b(?:Finals|Elite)\b/i.test(name))return 'pro';return /\badvanced\b/i.test(name)?'advanced':/\bmain\b/i.test(name)?'main':/\b(?:intermediate|IM)\b/i.test(name)?'intermediate':/\bopen(?:\b|\d)/i.test(name)?'open':'pro'}
export function formatMatch(x,event=x.competition_name,division=divisionOf(event)){
 const teams=Object.entries(x.teams||{}).slice(0,2).map(([key,t])=>({key,name:t.name||t.nickname,id:t.faction_id||t.team_id||null,avatar:safeURL(t.avatar),score:int(x.results?.score?.[key]),roster:(t.roster||t.players||[]).map(p=>({id:p.player_id,nickname:p.nickname,avatar:safeURL(p.avatar),level:p.game_skill_level??p.skill_level,country:p.country||null}))}));
 if(teams.length!==2||teams.some(t=>!t.name)||!matchId(x.match_id))return null;
 const m={id:x.match_id,teams,event:event||'CS2 match',division,status:x.status,state:stateOf(x.status),format:int(x.best_of)||null,scheduled:x.scheduled_at||x.started_at||null,finished:x.finished_at||null,url:'https://www.faceit.com/en/cs2/room/'+x.match_id,maps:[],voting:x.voting?.map||null};
 // Detailed results are provided in faction-key order; do not infer 1-0 as rounds.
 const entities=x.voting?.map?.entities||[],picks=x.voting?.map?.pick||[];
 const mapName=id=>entities.find(e=>e.guid===id||e.id===id||e.name===id)?.name||(/^(?:de_|[a-z]+$)/i.test(id||'')?id:null);
 (x.detailed_results||[]).forEach((r,i)=>{let scores=teams.map(t=>int(r.factions?.[t.key]?.score));if(scores.every(n=>n!==null)&&Math.max(...scores)>1)m.maps.push({name:mapName(picks[i])||'Map '+(i+1),scores,index:i+1});});
 if(!m.maps.length&&m.format===1&&teams.every(t=>t.score!==null)&&Math.max(...teams.map(t=>t.score))>=13)m.maps.push({name:mapName(picks[0])||'Map 1',scores:teams.map(t=>t.score),index:1});
 // Known selected map, score not yet published.
 if(!m.maps.length&&picks.length===1&&mapName(picks[0]))m.maps=[{name:mapName(picks[0]),scores:[null,null],index:1}];
 return m;
}
export function mapResults(stats,m){
 const result=[];
 for(const [i,r] of (stats?.rounds||[]).entries()){
  const name=r.round_stats?.Map||r.round_stats?.map,ordered=m.teams.map(t=>(r.teams||[]).find(s=>t.id&&s.team_id===t.id||String(s.team_stats?.Team||s.team_stats?.['Team Name']||'').toLowerCase()===String(t.name).toLowerCase()));
  let scores=ordered.map(s=>int(s?.team_stats?.['Final Score']??s?.team_stats?.Score??s?.team_stats?.['Rounds Won']));
  if(scores.some(x=>x===null)&&ordered.every(Boolean)&&r.teams.length===2){const pair=String(r.round_stats?.Score||'').match(/^(\d+)\s*[-:/]\s*(\d+)$/);if(pair)scores=ordered.map(s=>Number(pair[r.teams.indexOf(s)+1]));}
  if(name&&scores.every(x=>x!==null)&&Math.max(...scores)>1)result.push({name,scores,index:i+1});
 }
 if(result.length){
  // Keep any additional detailed maps where the stats endpoint has not yet published them.
  const merged=new Map((m.maps||[]).map(x=>[x.index,x]));for(const map of result)merged.set(map.index,map);m.maps=[...merged.values()].sort((a,b)=>a.index-b.index);
 }
 return m;
}
export async function cached(context,path,ttl,handler){
 const url=new URL(context.request.url);url.search=path;const key=new Request(url.href,{method:'GET'});
 try{const hit=await caches.default.match(key);if(hit)return hit}catch{}
 const data=await handler();if(typeof ttl==='function')ttl=ttl(data);const response=Response.json(data,{headers:{'Cache-Control':'public, max-age='+ttl+', s-maxage='+ttl}});
 try{context.waitUntil(caches.default.put(key,response.clone()))}catch{}
 return response;
}
