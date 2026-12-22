const BASE='https://open.faceit.com/data/v4';
const LEAGUE='a14b8616-45b9-4581-8637-4dfd0b5f6af8';
const seasonIds={60:'647831c0-c6b0-40c4-ba08-f1b2f6d5a107',59:'71f19bf6-4032-4b65-8b4a-6f98a6d271d3',58:'ec187700-30e2-4245-b5e2-daa762db12fc',57:'a4ec16e0-348c-455c-aaf3-96711737c397',56:'dc22221d-90d7-41c3-a397-74048ef10c9a',55:'10474798-c048-43ff-b662-fe27250a29d6',54:'3de05c27-da01-4ede-9319-f5b3f16dfb1f',53:'18dc2875-1b17-45e0-9e9b-a336ed0aecbb',52:'2f203265-fc76-4ce5-98a3-6fd1f4717c14',51:'e60308e0-fa19-4266-a509-aa68fcd512d9',50:'c689888b-fa4a-4110-ba5f-ba5c5242c584',49:'0547523f-c660-4e12-b7b7-85ac6a68651c',48:'b090ee8f-f4b7-4125-92ce-db6d23b839be',47:'ddc31c1e-7392-4859-a509-dd98fdbb824e'};
const divs={open:/\bopen(?:\s*\d|-)?/i,intermediate:/\b(?:intermediate|im)\b/i,main:/\bmain\b/i,advanced:/\badvanced\b/i};
import {matchId} from './_shared.js';
const uuid=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/i.test(x);
const phasePattern=/play.?offs?|bracket/i;
const safe=x=>typeof x==='string'&&x.startsWith('https://')?x:null;
const number=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))?Number(x):null;
const stamp=()=>new Date().toISOString();
const response=(x,seconds=300)=>Response.json(x,{headers:{'Cache-Control':'public, max-age='+seconds+', s-maxage='+seconds}});
function matchTeams(m){return Object.entries(m.teams||{}).filter(([,t])=>t?.name).slice(0,2).map(([k,t])=>({key:k,name:t.name,id:t.faction_id||t.team_id||t.team_id||null,avatar:safe(t.avatar),score:number(m.results?.score?.[k]),country:t.country||null,roster:t.roster||[]}))}
function parseMatch(m){return {id:m.match_id,event:m.competition_name,group:m.group??null,round:m.round??null,teams:matchTeams(m),winner:m.results?.winner||null,status:m.status,time:m.finished_at||m.scheduled_at||null}}
export async function onRequestGet({request,env}) {
 const p=new URL(request.url).searchParams,season=Number(p.get('season')||59),division=p.get('division')||'advanced',phase=p.get('phase')||'regular',mode=p.get('mode')||'discover',offset=Math.max(0,Math.min(100000,Number(p.get('offset'))||0)),comp=p.get('competition');
 if(!seasonIds[season]||!divs[division]||!['regular','playoffs'].includes(phase))return Response.json({error:'Invalid season, division or phase.'},{status:400});
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT integration is not configured.'},{status:503});
 const headers={Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'};
 const get=async(path)=>{const r=await fetch(BASE+path,{headers});if(!r.ok)throw Error('FACEIT HTTP '+r.status);return r.json()};
 const source='https://www.faceit.com/en/cs2/league/ESEA%20League/'+LEAGUE+'/'+seasonIds[season]+'/standings';
 const qp=(path,q)=>path+'?'+new URLSearchParams(q);
 function belongs(x){const name=String(x.name||x.competition_name||'');return /\bESEA\b/i.test(name)&&new RegExp('(?:season\\s*|s\\s*)'+season+'\\b','i').test(name)&&divs[division].test(name)&&(!x.region||/^(?:NA|North America)$/i.test(x.region))&&!/finals\b|\b(?:showmatch|qualifier|cup)\b/i.test(name)&&(phase==='playoffs'?phasePattern.test(name):!phasePattern.test(name))}
 if(mode==='discover'){
 const words=[`ESEA Season ${season}`,`ESEA S${season}`,`ESEA ${division} Season ${season}`];
 const tries=await Promise.allSettled(words.map(name=>get(qp('/search/championships',{name,game:'cs2',region:'NA',type:'all',limit:'100'}))));
 const all=[...new Map(tries.filter(x=>x.status==='fulfilled').flatMap(x=>x.value.items||[]).filter(x=>uuid(x.competition_id)&&belongs(x)).map(x=>[x.competition_id,x])).values()];
 // The public team-league website uses UUID seasons; the documented API uses matchmaking league numbers.
 const probe=await Promise.allSettled([get('/leagues/'+LEAGUE+'/seasons/'+season),get('/championships/'+seasonIds[season])]);
 const known=probe[1].status==='fulfilled'&&belongs(probe[1].value)?probe[1].value:null;
 if(known)all.push({...known,competition_id:known.id||seasonIds[season]});
 const ids=[...new Map(all.map(x=>[x.competition_id,x])).values()].map(x=>({id:x.competition_id,name:x.name,region:x.region||'NA',status:x.status||null,url:'https://www.faceit.com/en/championship/'+x.competition_id}));
 return response({source,season,division,phase,competitions:ids,checkedAt:stamp(),available:ids.length>0,partial:tries.some(x=>x.status==='rejected'),coverage:ids.length?'FACEIT Data API indexed championships':'No matching competition exposed in FACEIT championship search.',apiLeagueStatus:probe[0].status==='fulfilled'?'available':'not exposed'});
 }
 if(!uuid(comp))return Response.json({error:'Choose a verified league competition.'},{status:400});
 // Validate every public request against the selected league, season, division and stage.
 let details;try{details=await get('/championships/'+comp)}catch(e){return Response.json({error:e.message,source},{status:502})}
 if(!belongs(details))return Response.json({error:'This is not a matching NA ESEA division championship.',source},{status:400});
 if(mode==='matches'){
 try{const page=await get(qp('/championships/'+comp+'/matches',{type:'all',limit:100,offset}));const items=(page.items||[]).filter(m=>matchId(m.match_id)&&(!m.region||m.region==='NA')).map(parseMatch);return response({items,next:page.items?.length===100?offset+100:null,competition:details.name,source,checkedAt:stamp()});}
 catch(e){return Response.json({error:e.message,source},{status:502})}
 }
 if(mode==='stats'){
 // Stats batch resolves only matches belonging to the verified championship; no arbitrary match lookups.
 const page=await get(qp('/championships/'+comp+'/matches',{type:'all',limit:10,offset}));
 const finished=(page.items||[]).filter(m=>/FINISHED|COMPLETED/i.test(m.status||'')&&matchId(m.match_id));
 const calls=await Promise.allSettled(finished.map(async m=>({m,data:await get('/matches/'+m.match_id+'/stats')})));
 const players=[],avatars=new Map();
 for(const {m,data} of calls.filter(x=>x.status==='fulfilled').map(x=>x.value)){
 for(const t of Object.values(m.teams||{}))for(const pl of t.roster||[]){if(pl.player_id)avatars.set(pl.player_id,{avatar:safe(pl.avatar),country:pl.country||null})}
 for(const round of data.rounds||[])for(const team of round.teams||[])for(const pl of team.players||[]){
 const s=pl.player_stats||{},rounds=number(round.round_stats?.Rounds)||number(s.Rounds)||null,k=number(s.Kills),d=number(s.Deaths);
 if(!pl.player_id||k===null||d===null)continue;players.push({id:pl.player_id,nickname:pl.nickname,team:team.team_stats?.Team||team.team_stats?.['Team Name']||null,kills:k,deaths:d,assists:number(s.Assists),adr:number(s.ADR),hs:number(s['Headshots %']),rounds,avatar:avatars.get(pl.player_id)?.avatar||null,country:avatars.get(pl.player_id)?.country||null,map:round.round_stats?.Map||null,match:m.match_id})
 }
 }
 return response({players,processed:finished.length,available:calls.filter(x=>x.status==='fulfilled').length,next:page.items?.length===10?offset+10:null,source,checkedAt:stamp()},season<60?3600:120)
 }
 return Response.json({error:'Unknown league mode.'},{status:400});
}