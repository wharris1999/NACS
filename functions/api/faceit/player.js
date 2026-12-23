const FACEIT_BASE = 'https://open.faceit.com/data/v4';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const nickname = (url.searchParams.get('nickname') || '').trim();
  if (!nickname || nickname.length > 32) {
    return Response.json({ error: 'Provide a valid FACEIT nickname.' }, { status: 400 });
  }
  if (!env.FACEIT_API_KEY) {
    return Response.json({ error: 'FACEIT integration is not configured. Add FACEIT_API_KEY as a server-side secret.' }, { status: 503 });
  }
  const headers = { Authorization: `Bearer ${env.FACEIT_API_KEY}`, Accept: 'application/json' };
  let playerResponse = await fetch(`${FACEIT_BASE}/players?nickname=${encodeURIComponent(nickname)}`, { headers });
  let player = await playerResponse.json();
  let suggestions=[];
  if(playerResponse.status===404){
    const search=await fetch(`${FACEIT_BASE}/search/players?`+new URLSearchParams({nickname:nickname.toLowerCase(),game:'cs2',limit:'20'}),{headers});
    if(search.ok){const items=(await search.json()).items||[];const exact=items.find(p=>String(p.nickname).toLowerCase()===nickname.toLowerCase()&&p.player_id);suggestions=items.map(p=>p.nickname).filter(Boolean).slice(0,5);if(exact){playerResponse=await fetch(`${FACEIT_BASE}/players/${encodeURIComponent(exact.player_id)}`,{headers});player=await playerResponse.json();}}
  }
  if (!playerResponse.ok) {
    return Response.json({ error: player?.message || 'FACEIT player lookup failed.', suggestions }, { status: playerResponse.status });
  }
  const requests=await Promise.allSettled([
    fetch(FACEIT_BASE+'/players/'+encodeURIComponent(player.player_id)+'/stats/cs2',{headers}),
    fetch(FACEIT_BASE+'/players/'+encodeURIComponent(player.player_id)+'/games/cs2/stats?limit=40&offset=0',{headers}),
    fetch(FACEIT_BASE+'/players/'+encodeURIComponent(player.player_id)+'/history?game=cs2&limit=40&offset=0',{headers})
  ]);
  const parse=async r=>r.status==='fulfilled'&&r.value.ok?r.value.json().catch(()=>null):null;
  const [stats,recentStats,history]=await Promise.all(requests.map(parse));
  return Response.json({ player, stats, recentStats:recentStats?.items||[],history:(history?.items||[]).filter(x=>x.match_id&&x.region==='NA'), source: 'FACEIT Data API', fetched_at: new Date().toISOString() }, {
    headers: { 'Cache-Control': 'public, max-age=120, s-maxage=300' }
  });
}
