const BASE='https://open.faceit.com/data/v4';
const COUNTRIES=['CA','US','MX'];
export async function onRequestGet({request,env}){
 const country=(new URL(request.url).searchParams.get('country')||'ALL').toUpperCase();
 if(country!=='ALL'&&!COUNTRIES.includes(country))return Response.json({error:'Unsupported country.'},{status:400});
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing.'},{status:503});
 const headers={Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'};
 try{
 const targets=country==='ALL'?COUNTRIES:[country];
 const lists=await Promise.all(targets.map(async code=>{
 const u=new URL(BASE+'/rankings/games/cs2/regions/NA');u.searchParams.set('country',code.toLowerCase());u.searchParams.set('limit','100');
 const response=await fetch(u,{headers});
 if(!response.ok)throw Error('FACEIT rankings unavailable ('+response.status+').');
 const json=await response.json();if(!Array.isArray(json.items))throw Error('Unexpected FACEIT rankings response.');
 return json.items.filter(x=>COUNTRIES.includes(String(x.country).toUpperCase())&&String(x.country).toUpperCase()===code&&Number.isFinite(Number(x.faceit_elo))&&x.nickname).map(x=>({nickname:x.nickname,country:String(x.country).toUpperCase(),elo:Number(x.faceit_elo),level:x.game_skill_level,countryRank:x.position,id:x.player_id}));
 }));
 const unique=[...new Map(lists.flat().map(x=>[x.id||x.nickname,x])).values()].sort((a,b)=>b.elo-a.elo||a.nickname.localeCompare(b.nickname)).slice(0,100);
 return Response.json({items:unique.map((x,i)=>({...x,rank:i+1})),country,source:'FACEIT Data API · NA CS2',fetchedAt:new Date().toISOString()},{headers:{'Cache-Control':'public, max-age=120, s-maxage=300'}});
 }catch(e){return Response.json({error:e.message},{status:502});}
}