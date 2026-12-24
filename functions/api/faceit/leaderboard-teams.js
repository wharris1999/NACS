import {getFaceit,safeURL} from './_shared.js';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function currentTeams(items,id){
 return items.filter(t=>UUID.test(t.team_id||'')&&typeof t.name==='string'&&t.name.trim()&&/^(cs2|csgo)$/i.test(t.game||'')&&(!Array.isArray(t.members)||!t.members.length||t.members.some(m=>String(m.user_id||m.player_id).toLowerCase()===id.toLowerCase()))).map(t=>({id:t.team_id,name:t.name.trim(),nickname:t.nickname||null,game:t.game,teamType:typeof t.team_type==='string'?t.team_type:null,avatar:safeURL(t.avatar),url:'https://www.faceit.com/en/teams/'+t.team_id}));
}
export function leagueMatches(items,id,teams){
 const found=[];
 for(const m of items){
  const event=String(m.competition_name||'');
  if(m.region!=='NA'||!/\b(?:ESEA|ESL Challenger League)\b/i.test(event))continue;
  const div=/\b(?:Challenger League|ECL)\b/i.test(event)?'ECL':/\bAdvanced\b/i.test(event)?'Advanced':/\bIntermediate\b/i.test(event)?'Intermediate':/\bMain\b/i.test(event)?'Main':event.match(/\bOpen(?:\s*[1-9]\d*)?\b/i)?.[0];
  const season=event.match(/\b(?:S|Season\s*)(\d{2})\b/i)?.[1]||null;
  if(!div)continue;
  const side=Object.values(m.teams||{}).find(t=>[...(t.players||[]),...(t.roster||[])].some(p=>String(p.player_id||p.user_id).toLowerCase()===id.toLowerCase()));
  if(!side)continue;
  const team=teams.find(t=>[side.team_id,side.faction_id].includes(t.id));
  if(!team)continue; // Never promote a past team or same-name roster to current membership.
  const at=Number(m.finished_at||m.started_at||m.scheduled_at)||0;
  if(!at)continue;
  found.push({teamId:team.id,division:div,season,event,at,matchId:typeof m.match_id==='string'?m.match_id:null});
 }
 return found.sort((a,b)=>b.at-a.at);
}
export async function onRequestGet(context){
 const {request,env}=context;
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing'},{status:503});
 const ids=[...new Set((new URL(request.url).searchParams.get('ids')||'').split(',').filter(x=>UUID.test(x)))].slice(0,5);
 if(!ids.length)return Response.json({error:'Provide up to five FACEIT player IDs'},{status:400});
 const get=getFaceit(env),items={},errors={};
 let rateLimited=false;
 await Promise.all(ids.map(async id=>{
  const key=new Request(new URL('/api/faceit/leaderboard-teams?player='+id+'&version=2',request.url));
  try{const hit=await caches.default.match(key);if(hit){items[id]=await hit.json();return}}catch{}
  try{
   const all=[];let complete=false;
   for(let offset=0;offset<300;offset+=100){
    const page=await get('/players/'+id+'/teams?limit=100&offset='+offset);
    if(!Array.isArray(page.items))throw Error('Unexpected membership response');
    all.push(...page.items);if(page.items.length<100){complete=true;break}
   }
   const teams=[...new Map(currentTeams(all,id).map(t=>[t.id,t])).values()];
   let history=[],historyChecked=false;
   if(teams.length){
    try{const h=await get('/players/'+id+'/history?game=cs2&limit=100&offset=0');if(Array.isArray(h.items)){history=leagueMatches(h.items,id,teams);historyChecked=true}}catch(e){if(/429/.test(e.message))rateLimited=true}
   }
   const record={teams,history,historyChecked,complete,checkedAt:new Date().toISOString()};
   items[id]=record;
   // Retry history-only failures sooner; do not turn failed requests into teamless records.
   const ttl=complete&&(!teams.length||historyChecked)?3600:300;
   try{context.waitUntil(caches.default.put(key,Response.json(record,{headers:{'Cache-Control':'public,max-age='+ttl}})))}catch{}
  }catch(e){errors[id]=/429/.test(e.message)?'rate-limited':'unavailable';if(/429/.test(e.message))rateLimited=true}
 }));
 return Response.json({items,errors,rateLimited,source:'FACEIT Data API player teams and match history'},{headers:{'Cache-Control':'no-store'}});
}
