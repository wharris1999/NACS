import {getFaceit,safeURL} from './_shared.js';
export async function onRequestGet(context){
 const {request,env}=context;
 if(!env.FACEIT_API_KEY)return Response.json({error:'FACEIT configuration missing'},{status:503});
 const ids=[...new Set((new URL(request.url).searchParams.get('ids')||'').split(',').filter(x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)))].slice(0,10);
 const get=getFaceit(env),items={};
 await Promise.all(ids.map(async id=>{
  const key=new Request(new URL('/api/faceit/leaderboard-avatars?player='+id,request.url));
  try{const hit=await caches.default.match(key);if(hit){const a=(await hit.json()).avatar;if(a){items[id]=a;return}}}catch{}
  try{let p=await get('/players/'+id);if(p.player_id!==id)return;let avatar=safeURL(p.avatar);if(!avatar&&p.nickname){const q=await get('/players?nickname='+encodeURIComponent(p.nickname));if(q.player_id===id)avatar=safeURL(q.avatar)}if(!avatar)return;items[id]=avatar;context.waitUntil(caches.default.put(key,Response.json({avatar},{headers:{'Cache-Control':'public,max-age=21600'}})).catch(()=>{}));}catch{}
 }));
 return Response.json({items},{headers:{'Cache-Control':'no-store'}});
}