import {getFaceit,cached,matchId,num,formatMatch,mapResults,safeURL} from './_shared.js';
const divisions=['advanced','main','intermediate','openall','open9','open1'];
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const same=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
const safeInt=(n,max=20000)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
const fail=(error,status=400)=>Response.json({error},{status});
const country=c=>/^[a-z]{2}$/i.test(c||'')?c.toUpperCase():null;
const urlPart=s=>encodeURIComponent(s);
function windowFor(season){
 // Broad quarter-based search windows include qualifiers/postponements. Explicit season/division/region tags determine membership.
 const year=2024+Math.floor((season-48)/4),q=((season-48)%4+4)%4;
 return {from:Math.floor(Date.UTC(year,q*3,1)/1000)-14*86400,to:Math.min(Math.floor(Date.now()/1000),Math.floor(Date.UTC(year,q*3+3,1)/1000)+14*86400)};
}
function category(name){
 const v=String(name||'');
 if(/\badvanced\b/i.test(v))return 'advanced';
 if(/\bmain\b/i.test(v))return 'main';
 if(/\b(?:intermediate|IM)\b/i.test(v))return 'intermediate';
 if(/\bopen(?:\b|\d)/i.test(v))return /open\s*(?:9|10)(?:\b|[-–])/i.test(v)?'open9':/open\s*1\s*[-–]\s*8|\bopen\s*[1-8]\b/i.test(v)?'open1':'openall';
 return null;
}
export function leagueMatchBelongs(m,season,division,phase){
 const name=String(m?.competition_name||m?.event||'');
 if(String(m?.region||'').toUpperCase()!=='NA'||(m?.game&&m.game!=='cs2'))return false;
 if(!new RegExp('(?:\\bS\\s*|\\bSeason\\s*)'+season+'\\b','i').test(name))return false;
 // FACEIT's team league often uses "S59 NA Advanced Central - Playoffs" without the ESEA prefix.
 if(!/\bESEA\b/i.test(name)&&!/\b(?:NA|North America)\b/i.test(name))return false;
 if(/\b(?:qualifier|relegation|showmatch|cup|finals|elite)\b/i.test(name))return false;
 const div=category(name);if(div!==division&&!(division==='openall'&&div?.startsWith('open')))return false;
 const stage=/play.?offs?|bracket/i.test(name)?'playoffs':'regular';
 return stage===phase;
}
function cleanPlayer(p){return {id:p.id||p.player_id,nickname:String(p.nickname||''),avatar:safeURL(p.avatar)||null,country:country(p.country),level:num(p.level??p.game_skill_level??p.skill_level)}}
function numericStats(s){const out={};for(const [k,v] of Object.entries(s||{})){if(typeof k!=='string'||k.length>100||['__proto__','constructor','prototype'].includes(k))continue;const n=num(typeof v==='string'?v.replace(/%$/,''):v);if(n!==null&&typeof v!=='boolean')out[k]=n;}return out}
function compactMatch(m,raw,stats){
 const teams=m.teams.map(t=>({...t,roster:t.roster.map(cleanPlayer).filter(p=>uuid(p.id)&&p.nickname)}));
 const records=(stats?.rounds||[]).map((r,i)=>{
  const rounds=num(r.round_stats?.Rounds),score=String(r.round_stats?.Score||'');
  return {map:String(r.round_stats?.Map||'Map '+(i+1)),rounds:rounds>0?rounds:null,score,teams:(r.teams||[]).map(t=>{const id=t.team_id||null,name=t.team_stats?.Team||t.team_stats?.['Team Name']||null;return {id,name,stats:numericStats(t.team_stats),players:(t.players||[]).filter(p=>uuid(p.player_id)&&p.nickname).map(p=>({id:p.player_id,nickname:p.nickname,stats:numericStats(p.player_stats)}))}})};
 });
 return {id:m.id,event:m.event,teams,format:m.format,state:m.state,finished:m.finished,scheduled:m.scheduled,maps:m.maps,winner:raw.results?.winner||null,rounds:records,statsAvailable:records.length>0};
}
export async function onRequestGet(context){
 const {request,env}=context,p=new URL(request.url).searchParams,mode=p.get('mode')||'history',season=Number(p.get('season')||59),division=p.get('division')||'advanced',phase=p.get('phase')||'regular';
 if(!env.FACEIT_API_KEY)return fail('FACEIT integration is not configured.',503);
 // Cache provider requests individually so visiting another league or overlapping batch does not repeat the same upstream calls.
 const upstream=getFaceit(env),get=async path=>{
  const kind=path.includes('/history?')?'history':path.startsWith('/matches/')?'match':'identity';
  const response=await cached(context,'?internal-source=v2&path='+encodeURIComponent(path),data=>kind==='history'?21600:kind==='match'?(data.status&&/FINISHED|COMPLETED/i.test(data.status)?86400:path.endsWith('/stats')?180:45):3600,()=>upstream(path));
  return response.json();
 },limited=e=>/FACEIT 429/.test(String(e?.message||e)),temporary=e=>limited(e)||!/FACEIT 40[04]/.test(String(e?.message||e));
 if(mode==='team'){
  const name=(p.get('name')||'').trim(),id=p.get('id')||'';
  if(name.length>100||(!name&&!uuid(id))||(id&&!uuid(id)))return fail('Invalid team.');
  try{return await cached(context,'?mode=team&'+new URLSearchParams({name,id}),3600,async()=>{
   let team;
   if(uuid(id)){try{const t=await get('/teams/'+urlPart(id));if(!name||same(name,t.name))team=t}catch(e){if(limited(e))throw e}}
   if(!team&&name){const results=await get('/search/teams?'+new URLSearchParams({nickname:name,game:'cs2',limit:20}));const exact=(results.items||[]).filter(t=>same(t.name,name)&&uuid(t.team_id)&&(!t.game||t.game==='cs2'));if(exact.length!==1)return {available:false,reason:exact.length?'Multiple exact-name FACEIT teams; match ID required.':'No exact CS2 team returned by FACEIT.'};team=await get('/teams/'+urlPart(exact[0].team_id))}
   if(!team||!uuid(team.team_id)||team.game&&team.game!=='cs2'||name&&!same(name,team.name))return {available:false,reason:'The team identity could not be verified.'};
   let stats=null;try{stats=await get('/teams/'+urlPart(team.team_id)+'/stats/cs2')}catch(e){if(limited(e))throw e}
   return {available:true,team:{id:team.team_id,name:team.name,avatar:safeURL(team.avatar),country:country(team.country),roster:(team.members||[]).map(cleanPlayer).filter(x=>x.nickname)},stats:stats?{lifetime:stats.lifetime||{},segments:stats.segments||[]}:null,source:'FACEIT current team profile (not a historical roster)',fetchedAt:new Date().toISOString()};
  })}catch(e){return fail(e.message,502)}
 }
 if(!Number.isInteger(season)||season<47||season>60||!divisions.includes(division)||!['regular','playoffs'].includes(phase))return fail('Invalid season, division or stage.');
 const date=windowFor(season),keyParams=new URLSearchParams({mode,season,division,phase});
 try{
  if(mode==='history'){
   const nick=(p.get('nickname')||'').trim(),id=p.get('player')||'',offset=safeInt(p.get('offset'),1000),period=safeInt(p.get('period'),6);
   if((!uuid(id)&&(!nick||nick.length>32))||(id&&!uuid(id)))return fail('Invalid FACEIT player.');
   const month=30*86400,from=phase==='regular'?date.from+period*month:Math.max(date.from,date.to-(period+1)*month),to=phase==='regular'?Math.min(date.to,from+month):date.to-period*month;if(to<=from)return Response.json({items:[],next:null,nextPeriod:null,upcoming:true});
   return await cached(context,'?'+keyParams+'&'+new URLSearchParams({nickname:nick,player:id,offset,period}),season<60?86400:300,async()=>{
    let playerId=id,player=null;if(!uuid(playerId)){
     player=await get('/players?nickname='+urlPart(nick));if(!uuid(player.player_id)||!same(player.nickname,nick))throw Error('FACEIT nickname not verified');playerId=player.player_id;
    }else if(offset===0&&period===0){try{player=await get('/players/'+urlPart(playerId))}catch(e){if(limited(e))throw e}}
    const page=await get('/players/'+urlPart(playerId)+'/history?'+new URLSearchParams({game:'cs2',from,to,offset,limit:100}));
    const items=(page.items||[]).filter(m=>matchId(m.match_id)&&leagueMatchBelongs(m,season,division,phase)&&!(/CANCELLED|ABORTED/i.test(m.status||''))).map(m=>({id:m.match_id,event:m.competition_name,time:m.finished_at||m.started_at||m.scheduled_at||null,teams:formatMatch(m)?.teams||[]}));
    const hasNext=page.items?.length===100&&offset<1000,nextPeriod=hasNext?period:phase==='regular'?(to<date.to?period+1:null):(from>date.from?period+1:null);return {items,next:hasNext?offset+100:nextPeriod!=null?0:null,nextPeriod,scanned:(page.items||[]).length,player:{id:playerId,nickname:player?.nickname||nick,country:country(player?.country),avatar:safeURL(player?.avatar)},source:'FACEIT Data API player match history',fetchedAt:new Date().toISOString()};
   })
  }
  if(mode==='matches'){
   const ids=[...new Set((p.get('ids')||'').split(',').filter(Boolean))].sort();
   if(!ids.length||ids.length>2||ids.some(id=>!matchId(id)))return fail('Provide one or two valid match IDs.');
   return await cached(context,'?archive=v2&'+keyParams+'&ids='+ids.join(','),d=>d.rateLimited||d.retry.length||d.failed.length?10:season<60?86400:180,async()=>{
    const items=[],rejected=[],failed=[],retry=[];let rateLimited=false;
    for(const id of ids){
     if(rateLimited){failed.push(id);continue}
     try{
      const raw=await get('/matches/'+urlPart(id));if(!leagueMatchBelongs(raw,season,division,phase)){rejected.push(id);continue}
      const m=formatMatch(raw);if(!m||m.state==='cancelled'){rejected.push(id);continue}
      let stats=null,statsPending=false;
      if(m.state==='final'||m.state==='live'){
       try{stats=await get('/matches/'+urlPart(id)+'/stats');mapResults(stats,m)}catch(e){if(temporary(e)){statsPending=true;retry.push(id);rateLimited=limited(e)}}
      }
      items.push({...compactMatch(m,raw,stats),statsPending});
     }catch(e){if(/FACEIT 404/.test(String(e.message)))rejected.push(id);else failed.push(id);rateLimited=limited(e)}
    }
    return {items,rejected,failed,retry,rateLimited,source:'FACEIT Data API matchrooms and map statistics',fetchedAt:new Date().toISOString()};
   })
  }
  return fail('Unknown archive mode.');
 }catch(e){return fail(e.message,502)}
}
