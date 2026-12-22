const accounts={NAF:['NAF-FLY','76561198001151695'],JT:['JT-','76561198021715100'],malbsMd:['malbsMd','76561198080703143'],Jorko:['Jorko','76561198178386506'],Grim:['Grim','76561198191236195'],hallzerk:['hallzerk','76561198060367310'],Jeorge:['jeorge','76561198353869335'],JBa:['JBa','76561198184153575'],Swisher:['Swisher','76561198183003671'],EliGE:['EliGE','76561198066693739']};
// Public pro profile cross-references: https://bo5.gg/cs2/players/ . The Steam ID must match before displaying an account avatar.
export async function onRequestGet({env}) {
 if(!env.FACEIT_API_KEY)return Response.json({items:{}},{status:503});
 const headers={Authorization:'Bearer '+env.FACEIT_API_KEY,Accept:'application/json'},items={};
 await Promise.allSettled(Object.entries(accounts).map(async ([name,[nickname,steam]])=>{
 const r=await fetch('https://open.faceit.com/data/v4/players?nickname='+encodeURIComponent(nickname),{headers});if(!r.ok)return;
 const p=await r.json();if(String(p.games?.cs2?.game_player_id)!==steam||typeof p.avatar!=='string'||!p.avatar.startsWith('https://'))return;
 items[name]={src:p.avatar,credit:'https://www.faceit.com/en/players/'+encodeURIComponent(p.nickname),kind:'faceit'};
 }));
 return Response.json({items,source:'FACEIT Data API; Steam ID matched to public pro profile'},{headers:{'Cache-Control':'public, max-age=1800, s-maxage=3600'}});
}