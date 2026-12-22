
import {cached,getFaceit,formatMatch,mapResults,divisionOf,matchId,num} from './_shared.js';
const seeds={"intermediate":["Pol0","JASONR","freakazoid","Caruso9"],"advanced":["kmzbn","learsi","roca"],"main":["a1mb4d-_-","mina67","TONY99999"],"open9":["5LAZY","sh1tlord5","dr_toucher","-sml_"],"open1":["Shhiiiiii","JOSCH","shewba"]};
const root='https://www.faceit.com/en/cs2/league/ESEA%20League/a14b8616-45b9-4581-8637-4dfd0b5f6af8/71f19bf6-4032-4b65-8b4a-6f98a6d271d3';
const expected=d=>d.startsWith('open')?'open':d;
function belongs(name,d,season){name=String(name||'');return new RegExp('(?:\\bS\\s*|\\bSeason\\s*)'+season+'\\b','i').test(name)&&divisionOf(name)===expected(d)&&(d==='open9'?/open\s*9|open\s*10/i.test(name):d==='open1'?/open\s*1\s*[-–]\s*8/i.test(name):true)}
const metrics={kills:['Kills'],deaths:['Deaths'],assists:['Assists'],entry:['First Kills','Entry Kills','First Kill','Opening Kills'],sniper:['Sniper Kills','AWP Kills'],rating:['Rating','FACEIT Rating'],adr:['ADR'],headshots:['Headshots'],multi3:['Triple Kills'],multi4:['Quadro Kills'],multi5:['Penta Kills']};
function read(s,keys){for(const k of keys){const v=num(s[k]);if(v!==null)return v}return null}
export async function onRequestGet(context){
 const {request,env}=context,p=new URL(request.url).searchParams,division=p.get('division')||'advanced',season=Number(p.get('season')||59);
 if(!seeds[division]||![59,60].includes(season))return Response.json({error:'Only the current and previous season are connected for match sampling.'},{status:400});
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT integration is not configured.'},{status:503});
 const get=getFaceit(env),from=Math.floor(Date.parse(season===59?'2026-10-01':'2027-01-01')/1000),to=Math.min(Math.floor(Date.now()/1000),Math.floor(Date.parse(season===59?'2026-12-23':'2027-04-01')/1000));
 try{return await cached(context,'?division='+division+'&season='+season,season===59?1800:180,async()=>{
 const counts={seedPlayers:0,historyPages:0,matchrooms:0,withStats:0};const matches=new Map();
 if(to>from){
 await Promise.allSettled(seeds[division].slice(0,3).map(async nickname=>{
  const player=await get('/players?nickname='+encodeURIComponent(nickname));if(!player.player_id||String(player.nickname).toLowerCase()!==nickname.toLowerCase())return;
  counts.seedPlayers++;
  for(let offset=0;offset<300;offset+=100){
   const data=await get('/players/'+player.player_id+'/history?'+new URLSearchParams({game:'cs2',from,to,offset,limit:100}));counts.historyPages++;
   for(const m of data.items||[])if(matchId(m.match_id)&&m.region==='NA'&&belongs(m.competition_name,division,season))matches.set(m.match_id,m);
   if((data.items||[]).length<100)break;
  }
 }));
 }
 const ids=[...matches.values()].sort((a,b)=>(b.finished_at||b.started_at||0)-(a.finished_at||a.started_at||0)).slice(0,14);
 const players={regular:new Map(),playoffs:new Map()},fixtures=[];
 await Promise.allSettled(ids.map(async history=>{
   const raw=await get('/matches/'+history.match_id);
   if(raw.game!=='cs2'||raw.region!=='NA'||!belongs(raw.competition_name||history.competition_name,division,season))return;
   const m=formatMatch(raw,raw.competition_name||history.competition_name,expected(division));if(!m||m.state==='cancelled')return;
   counts.matchrooms++;fixtures.push(m);if(m.state!=='final'&&m.state!=='live')return;
   const data=await get('/matches/'+m.id+'/stats');mapResults(data,m);if(data.rounds?.length)counts.withStats++;
   const stage=/play.?offs?|bracket/i.test(m.event)?'playoffs':'regular';
   for(const round of data.rounds||[])for(const team of round.teams||[])for(const p of team.players||[]){
    if(!p.player_id||!p.nickname)continue;const roster=m.teams.flatMap(t=>t.roster).find(r=>r.id===p.player_id);
    const map=players[stage];let row=map.get(p.player_id);
    if(!row){row={id:p.player_id,nickname:p.nickname,avatar:roster?.avatar||null,country:roster?.country||null,maps:0,matchIds:new Set(),values:{},coverage:{}};map.set(p.player_id,row);}
    row.maps++;row.matchIds.add(m.id);
    for(const [key,aliases] of Object.entries(metrics)){const v=read(p.player_stats||{},aliases);if(v===null)continue;row.values[key]=(row.values[key]||0)+v;row.coverage[key]=(row.coverage[key]||0)+1}
   }
 }));
 const aggregate=map=>[...map.values()].map(r=>{const out={id:r.id,nickname:r.nickname,avatar:r.avatar,country:r.country,maps:r.maps,matches:r.matchIds.size};for(const key of Object.keys(metrics))out[key]=r.coverage[key]===r.maps?(key==='rating'||key==='adr'?r.values[key]/r.maps:r.values[key]):null;out.kd=out.kills!==null&&out.deaths>0?out.kills/out.deaths:null;return out;});
 return {season,division,coverage:'Matchroom sample discovered from imported NA league player histories. Not full standings or division totals.',source:root,counts,discovered:matches.size,matches:fixtures.map(({voting,...m})=>m),players:{regular:aggregate(players.regular),playoffs:aggregate(players.playoffs)},fetchedAt:new Date().toISOString()};
 })}catch(e){return Response.json({error:e.message},{status:502})}
}
