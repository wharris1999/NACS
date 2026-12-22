const BASE='https://open.faceit.com/data/v4';
const terms=['ESL Challenger League','ESEA','FRAG'];
export async function onRequestGet({env}){
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing.'},{status:503});
 const headers={Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'};
 const get=async path=>{const r=await fetch(BASE+path,{headers});if(!r.ok)throw Error('FACEIT '+r.status);return r.json()};
 try{
  const searches=await Promise.allSettled(terms.flatMap(name=>['upcoming','ongoing','past'].map(type=>get('/search/championships?'+new URLSearchParams({name,game:'cs2',region:'NA',type,limit:'8'})))));
  const successful=searches.filter(x=>x.status==='fulfilled');if(!successful.length)throw Error('FACEIT competition search temporarily unavailable.');
  const competitions=[...new Map(successful.flatMap(x=>x.value.items||[]).filter(x=>x.competition_id&&String(x.region).toUpperCase()==='NA'&&/\b(?:ESL Challenger League|ESEA.*(?:Advanced|Finals)|FRAG)\b/i.test(x.name||'')&&!/\b(?:2v2|1v1|3v3|entry fragger|premium|casual|raffle|trade up)\b/i.test(x.name||'')).map(x=>[x.competition_id,x])).values()];
  const upcoming=competitions.filter(x=>!/FINISHED|CANCELLED|COMPLETED|PAST/i.test(x.status||'')&&(!x.started_at||x.started_at*1000> Date.now()-35*86400000));
  const recent=competitions.filter(x=>/FINISHED|COMPLETED|PAST/i.test(x.status||'')&&(!x.started_at||x.started_at*1000>Date.now()-120*86400000)).sort((a,b)=>(b.started_at||0)-(a.started_at||0));
  const selected=[...upcoming.slice(0,5),...recent.slice(0,3)];
  const result=await Promise.allSettled(selected.map(async c=>{
   const m=await get('/championships/'+encodeURIComponent(c.competition_id)+'/matches?type=all&limit=30');
   return (m.items||[]).filter(x=>!x.region||String(x.region).toUpperCase()==='NA').map(x=>{
    const teams=Object.entries(x.teams||{}).slice(0,2);
    if(teams.length!==2||teams.some(([,t])=>!t.name))return null;
    const status=String(x.status||'').toUpperCase();
    const state=/FINISHED|COMPLETED/.test(status)?'final':/^(ONGOING|LIVE|IN_PROGRESS|PLAYING|STARTED)$/.test(status)?'live':/CANCELLED|ABORTED/.test(status)?'cancelled':x.scheduled_at?'upcoming':'pending';
    if(state==='cancelled'||(state==='upcoming'&&x.scheduled_at*1000<Date.now()-3600000))return null;
    return {id:x.match_id,event:c.name,teams:teams.map(([key,t])=>({name:t.name,id:t.faction_id||t.team_id||null,avatar:typeof t.avatar==='string'&&t.avatar.startsWith('https://')?t.avatar:null,score:x.results?.score?.[key]??null})),state,status,format:x.best_of||null,scheduled:x.scheduled_at||null,finished:x.finished_at||null,url:x.match_id?'https://www.faceit.com/en/cs2/room/'+encodeURIComponent(x.match_id):null};
   }).filter(Boolean);
  }));
  const matches=[...new Map(result.filter(x=>x.status==='fulfilled').flatMap(x=>x.value).filter(x=>x.id).map(x=>[x.id,x])).values()];
  const priority={live:0,upcoming:1,pending:2,final:3};
  matches.sort((a,b)=>priority[a.state]-priority[b.state]||(a.state==='final'?(b.finished||b.scheduled||0)-(a.finished||a.scheduled||0):(a.scheduled||Infinity)-(b.scheduled||Infinity)));
  // FACEIT match results represent maps won, not CS2 rounds. Request per-map stats for
  // live matches and recent finals; unavailable stats are never inferred.
  await Promise.allSettled(matches.filter(m=>m.state==='live'||m.state==='final').slice(0,12).map(async m=>{
   try{
    const stats=await get('/matches/'+encodeURIComponent(m.id)+'/stats');
    const integer=v=>v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=0?Number(v):null;
    m.maps=(stats.rounds||[]).map((round,i)=>{
     const name=String(round.round_stats?.Map||round.round_stats?.map||'').replace(/^de_/,'');
     const teams=m.teams.map(t=>(round.teams||[]).find(s=>t.id&&s.team_id===t.id||String(s.team_stats?.Team||s.team_stats?.['Team Name']||'').toLowerCase()===t.name.toLowerCase()));
     let scores=teams.map(s=>integer(s?.team_stats?.['Final Score']??s?.team_stats?.Score??s?.team_stats?.['Rounds Won']));
     // Use round Score only if its order can be identified with the named teams.
     if(scores.some(s=>s===null)&&teams.every(Boolean)){
      const both=String(round.round_stats?.Score||'').match(/^(\d+)\s*[-:/]\s*(\d+)$/);
      if(both)scores=teams.map(s=>Number(both[(round.teams||[]).indexOf(s)+1]));
     }
     return name&&scores.every(s=>s!==null)?{name,scores,index:i+1}:null;
    }).filter(Boolean);
   }catch{}
  }));
  return Response.json({events:[...upcoming,...recent].slice(0,12).map(c=>({name:c.name,status:c.status||'Unknown',start:c.started_at||null,id:c.competition_id})),matches:matches.slice(0,48),partial:successful.length!==searches.length||result.some(x=>x.status==='rejected'),source:'FACEIT Data API · selected NA events',fetchedAt:new Date().toISOString()},{headers:{'Cache-Control':matches.some(m=>m.state==='live')?'public, max-age=15, s-maxage=30':'public, max-age=60, s-maxage=120'}});
 }catch(e){return Response.json({error:e.message},{status:502});}
}