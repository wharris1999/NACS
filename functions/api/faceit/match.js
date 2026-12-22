const BASE='https://open.faceit.com/data/v4';
export async function onRequestGet({env,request}){
 const id=new URL(request.url).searchParams.get('id')||'';
 if(!/^[a-zA-Z0-9-]{1,100}$/.test(id))return Response.json({error:'Invalid match ID'},{status:400});
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing'},{status:503});
 const get=async suffix=>{const r=await fetch(BASE+'/matches/'+encodeURIComponent(id)+suffix,{headers:{Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'}});if(!r.ok)throw Error('FACEIT '+r.status);return r.json()};
 try{
 const match=await get('');
 if(match.game!=='cs2'||String(match.region).toUpperCase()!=='NA')return Response.json({error:'Match outside NA CS2 coverage'},{status:404});
 let stats=null;try{stats=await get('/stats')}catch{}
 const teams=Object.entries(match.teams||{}).map(([key,t])=>({key,id:t.faction_id||t.team_id,name:t.name,avatar:t.avatar,score:match.results?.score?.[key]??null,roster:(t.roster||[]).map(p=>({id:p.player_id,nickname:p.nickname,avatar:p.avatar,level:p.game_skill_level}))}));
 const rounds=(stats?.rounds||[]).map(r=>({map:r.round_stats?.Map,score:r.round_stats?.Score,roundStats:r.round_stats||{},teams:(r.teams||[]).map(t=>({id:t.team_id,name:t.team_stats?.Team||t.team_stats?.['Team Name'],teamStats:t.team_stats||{},players:(t.players||[]).map(p=>({id:p.player_id,nickname:p.nickname,stats:p.player_stats||{}}))}))}));
 return Response.json({id,event:match.competition_name,status:match.status,format:match.best_of,scheduled:match.scheduled_at,started:match.started_at,finished:match.finished_at,competitionId:match.competition_id,teams,rounds,voting:match.voting?.map||null,fetchedAt:new Date().toISOString()},{headers:{'Cache-Control':'public, max-age=20, s-maxage=30'}});
 }catch{return Response.json({error:'Match details temporarily unavailable'},{status:502})}
}
