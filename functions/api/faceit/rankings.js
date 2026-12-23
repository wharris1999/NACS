
import {getFaceit} from './_shared.js';
const COUNTRIES=['CA','US','MX'];
export async function onRequestGet(context){
 const {request,env}=context,country=(new URL(request.url).searchParams.get('country')||'ALL').toUpperCase();
 if(country!=='ALL'&&!COUNTRIES.includes(country))return Response.json({error:'Unsupported country.'},{status:400});
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing.'},{status:503});
 const get=getFaceit(env),base=new URL(request.url);const key=(code,kind)=>{const u=new URL(base);u.search='?country='+code+'&cache='+kind;return new Request(u.href)};
 async function read(k){try{const hit=await caches.default.match(k);return hit?await hit.json():null}catch{return null}}
 function write(k,d,ttl){try{context.waitUntil(caches.default.put(k,Response.json(d,{headers:{'Cache-Control':'public,max-age='+ttl}})))}catch{}}
 try{
 const targets=country==='ALL'?COUNTRIES:[country],records=[];
 for(const code of targets){
  let current=await read(key(code,'fresh'));if(current){records.push(current);continue}
  let old=await read(key(code,'last-good')),blocked=await read(key(code,'backoff'));
  if(blocked){if(old)records.push({...old,stale:true});continue}
  try{const json=await get('/rankings/games/cs2/regions/NA?'+new URLSearchParams({country:code.toLowerCase(),limit:'100'}));
  if(!Array.isArray(json.items))throw Error('Unexpected response');
  const items=json.items.filter(x=>String(x.country).toUpperCase()===code&&Number.isFinite(Number(x.faceit_elo))&&x.nickname).map(x=>({nickname:x.nickname,country:code,elo:Number(x.faceit_elo),level:x.game_skill_level,countryRank:x.position,id:x.player_id,avatar:x.avatar||null}));
  const current={code,items,fetchedAt:new Date().toISOString()};records.push(current);write(key(code,'fresh'),current,120);write(key(code,'last-good'),current,86400);
  }catch(e){write(key(code,'backoff'),{status:e.message},180);if(old)records.push({...old,stale:true});if(/429/.test(e.message)){for(const c of targets)if(!records.some(r=>r.code===c)){const previous=await read(key(c,'last-good'));if(previous)records.push({...previous,stale:true});write(key(c,'backoff'),{status:'rate limit'},180)}break}}
 }
 if(!records.length)return Response.json({error:'FACEIT is rate limiting or temporarily unavailable. Retrying automatically.'},{status:503,headers:{'Cache-Control':'public,max-age=90','Retry-After':'180'}});
 const unique=[...new Map(records.flatMap(r=>r.items).map(x=>[x.id||x.nickname,x])).values()].sort((a,b)=>b.elo-a.elo||a.nickname.localeCompare(b.nickname)).slice(0,100);
 // Ranking responses do not consistently include profile avatars. Resolve missing ones by exact player ID.
 const missing=unique.filter(x=>!x.avatar&&x.id);let budget=30;
 for(let i=0;i<missing.length;i+=8){
  await Promise.all(missing.slice(i,i+8).map(async x=>{
   const u=new URL('/api/faceit/leaderboard-avatars?player='+x.id,request.url),k=new Request(u.href);
   const cached=await read(k);if(cached){x.avatar=cached.avatar;return}
   if(budget<=0)return;budget--;
   try{const p=await get('/players/'+encodeURIComponent(x.id));if(p.player_id!==x.id)return;x.avatar=typeof p.avatar==='string'&&p.avatar.startsWith('https://')?p.avatar:null;write(k,{avatar:x.avatar},21600)}catch{}
  }));
 }
 return Response.json({items:unique.map((x,i)=>({...x,rank:i+1})),country,source:'FACEIT Data API · NA CS2',fetchedAt:records.map(r=>r.fetchedAt).sort()[0],stale:records.some(r=>r.stale),partial:records.length!==targets.length,countries:records.map(r=>r.code)},{headers:{'Cache-Control':'public,max-age=60,s-maxage=90'}});
 }catch(e){return Response.json({error:e.message},{status:502})}
}
