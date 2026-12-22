const BASE='https://open.faceit.com/data/v4';
const terms=['ESL Challenger League','ESEA','FRAG'];
export async function onRequestGet({env}){
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing.'},{status:503});
 const headers={Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'};
 const get=async path=>{const r=await fetch(BASE+path,{headers});if(!r.ok)throw Error('FACEIT '+r.status);return r.json()};
 try{
  const searches=await Promise.allSettled(terms.flatMap(name=>['upcoming','ongoing','past'].map(type=>get('/search/championships?'+new URLSearchParams({name,game:'cs2',region:'NA',type,limit:'8'})))));
  const successful=searches.filter(x=>x.status==='fulfilled');if(!successful.length)throw Error('FACEIT competition search temporarily unavailable.');
  const competitions=[...new Map(successful.flatMap(x=>x.value.items||[]).filter(x=>x.competition_id&&String(x.region).toUpperCase()==='NA'&&/ESL Challenger League|ESEA|FRAG/i.test(x.name||'')).map(x=>[x.competition_id,x])).values()];
  const upcoming=competitions.filter(x=>!/FINISHED|CANCELLED|COMPLETED|PAST/i.test(x.status||'')&&(!x.started_at||x.started_at*1000> Date.now()-35*86400000));
  const recent=competitions.filter(x=>/FINISHED|COMPLETED|PAST/i.test(x.status||'')).sort((a,b)=>(b.started_at||0)-(a.started_at||0));
  const selected=[...upcoming.slice(0,5),...recent.slice(0,3)];
  const result=await Promise.allSettled(selected.map(async c=>{
   const m=await get('/championships/'+encodeURIComponent(c.competition_id)+'/matches?type=all&limit=30');
   return (m.items||[]).filter(x=>!x.region||String(x.region).toUpperCase()==='NA').map(x=>{
    const teams=Object.entries(x.teams||{}).slice(0,2);
    if(teams.length!==2||teams.some(([,t])=>!t.name))return null;
    const status=String(x.status||'').toUpperCase();
    const state=/FINISHED|COMPLETED/.test(status)?'final':/^(ONGOING|LIVE|IN_PROGRESS|PLAYING|STARTED)$/.test(status)?'live':/CANCELLED|ABORTED/.test(status)?'cancelled':x.scheduled_at?'upcoming':'pending';
    if(state==='cancelled'||(state==='upcoming'&&x.scheduled_at*1000<Date.now()-3600000))return null;
    return {id:x.match_id,event:c.name,teams:teams.map(([key,t])=>({name:t.name,score:x.results?.score?.[key]??null})),state,status,format:x.best_of||null,scheduled:x.scheduled_at||null,finished:x.finished_at||null,url:x.match_id?'https://www.faceit.com/en/cs2/room/'+encodeURIComponent(x.match_id):null};
   }).filter(Boolean);
  }));
  const matches=[...new Map(result.filter(x=>x.status==='fulfilled').flatMap(x=>x.value).filter(x=>x.id).map(x=>[x.id,x])).values()];
  const priority={live:0,upcoming:1,pending:2,final:3};
  matches.sort((a,b)=>priority[a.state]-priority[b.state]||(a.state==='final'?(b.finished||b.scheduled||0)-(a.finished||a.scheduled||0):(a.scheduled||Infinity)-(b.scheduled||Infinity)));
  return Response.json({events:[...upcoming,...recent].slice(0,12).map(c=>({name:c.name,status:c.status||'Unknown',start:c.started_at||null,id:c.competition_id})),matches:matches.slice(0,48),partial:successful.length!==searches.length||result.some(x=>x.status==='rejected'),source:'FACEIT Data API · selected NA events',fetchedAt:new Date().toISOString()},{headers:{'Cache-Control':'public, max-age=90, s-maxage=180'}});
 }catch(e){return Response.json({error:e.message},{status:502});}
}