
import {getFaceit,formatMatch,mapResults,divisionOf,cached} from './_shared.js';
const terms=['ESL Challenger League','ESEA Season 60','ESEA Season 59','FRAG'];
export async function onRequestGet(context){
 const {env}=context;if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing.'},{status:503});
 const get=getFaceit(env);
 try{return await cached(context,'?feed=league-v5',d=>d.matches.some(m=>m.state==='live')?30:180,async()=>{
  const searches=await Promise.allSettled(terms.map(name=>get('/search/championships?'+new URLSearchParams({name,game:'cs2',region:'NA',type:'all',limit:'10'}))));
  const successful=searches.filter(x=>x.status==='fulfilled');if(!successful.length)throw Error('FACEIT competition search temporarily unavailable.');
  const competitions=[...new Map(successful.flatMap(x=>x.value.items||[]).filter(x=>x.competition_id&&String(x.region).toUpperCase()==='NA'&&/\b(?:ESL Challenger League|ESEA|FRAG)\b/i.test(x.name||'')&&!/\b(?:2v2|1v1|3v3|entry fragger|premium|casual|raffle|trade up)\b/i.test(x.name||'')).map(x=>[x.competition_id,x])).values()];
  const recent=competitions.filter(x=>!x.started_at||x.started_at*1000>Date.now()-120*86400000).sort((a,b)=>Number(/FINISHED|COMPLETED|PAST/i.test(a.status||''))-Number(/FINISHED|COMPLETED|PAST/i.test(b.status||''))||(b.started_at||0)-(a.started_at||0));
  // Preserve one competition from each league division when exposed, then fill remaining slots.
  const selected=[...new Map(['pro','advanced','main','intermediate','open'].map(d=>recent.find(c=>divisionOf(c.name)===d)).filter(Boolean).concat(recent).map(c=>[c.competition_id,c])).values()].slice(0,6);
  const result=await Promise.allSettled(selected.map(async c=>{
   const page=await get('/championships/'+encodeURIComponent(c.competition_id)+'/matches?type=all&limit=100');
   return (page.items||[]).filter(x=>(!x.region||String(x.region).toUpperCase()==='NA')&&(!(x.finished_at||x.scheduled_at)||(x.finished_at||x.scheduled_at)*1000>Date.now()-120*86400000)).map(x=>formatMatch(x,c.name)).filter(x=>x&&x.state!=='cancelled'&&!(x.state==='upcoming'&&x.scheduled&&x.scheduled*1000<Date.now()-3600000));
  }));
  const priority={live:0,upcoming:1,final:2};const matches=[...new Map(result.filter(x=>x.status==='fulfilled').flatMap(x=>x.value).map(x=>[x.id,x])).values()].sort((a,b)=>priority[a.state]-priority[b.state]||(a.state==='final'?(b.finished||b.scheduled||0)-(a.finished||a.scheduled||0):(a.scheduled||Infinity)-(b.scheduled||Infinity)));
  await Promise.allSettled(matches.filter(m=>m.state==='live'||m.state==='final').slice(0,12).map(async m=>{try{mapResults(await get('/matches/'+m.id+'/stats'),m)}catch{}}));
  return {events:selected.map(c=>({name:c.name,status:c.status||'Unknown',start:c.started_at||null,id:c.competition_id})),matches:matches.slice(0,120).map(({voting,...m})=>m),partial:true,source:'FACEIT Data API · indexed NA events (not an exhaustive league feed)',fetchedAt:new Date().toISOString()};
 })}catch(e){return Response.json({error:e.message},{status:502})}
}
