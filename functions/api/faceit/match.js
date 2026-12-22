
import {getFaceit,formatMatch,mapResults,matchId,cached} from './_shared.js';
export async function onRequestGet(context){
 const {request,env}=context,id=new URL(request.url).searchParams.get('id')||'';
 if(!matchId(id))return Response.json({error:'Invalid match ID'},{status:400});
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing'},{status:503});
 const get=getFaceit(env);
 try{return await cached(context,'?id='+encodeURIComponent(id),20,async()=>{
 const raw=await get('/matches/'+id),m=formatMatch(raw);
 if(!m||raw.game!=='cs2'||String(raw.region).toUpperCase()!=='NA')throw Error('Match outside NA CS2 coverage');
 let stats;try{stats=await get('/matches/'+id+'/stats');mapResults(stats,m)}catch{}
 const rounds=(stats?.rounds||[]).map(r=>({map:r.round_stats?.Map,score:r.round_stats?.Score,roundStats:r.round_stats||{},teams:(r.teams||[]).map(t=>({id:t.team_id,name:t.team_stats?.Team||t.team_stats?.['Team Name'],teamStats:t.team_stats||{},players:(t.players||[]).map(p=>({id:p.player_id,nickname:p.nickname,stats:p.player_stats||{}}))}))}));
 return {...m,started:raw.started_at,competitionId:raw.competition_id,rounds,fetchedAt:new Date().toISOString()};
 })}catch(e){return Response.json({error:e.message},{status:502})}
}
