
'use strict';
const $=id=>document.getElementById(id);
const esc=escapeHtml;
const fmt=n=>n!=null&&Number.isFinite(Number(n))?Number(n).toLocaleString('en-US'):'—';
const flags={CA:'Canada',US:'United States',MX:'Mexico'};
const teamLogos={"liquid":"https://cdn.prod.website-files.com/64bf6e8cda9043babe7ca006/65f44cd1a36d0e7ade30289b_Crest-on-dark.svg","m80":"https://cdn.m80.gg/images/icons/og/favicon.svg","wildcard":"https://cdn.prod.website-files.com/66578e9592d6cc144b099a31/665e696210fafe748f5a5b5c_wildcard-logo.svg","nrg":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/NRG_2024_logo.png/330px-NRG_2024_logo.png"};
Object.assign(teamLogos,{marsborne:"https://img-cdn.hltv.org/teamlogo/s1nvkP0GnHTlIHagb0vOOB.png?ixlib=java-2.1.0&s=c1ef7f949e3b96760192f1eae0b0d31a&w=50",voca:"https://img-cdn.hltv.org/teamlogo/1Z_CvAJE9Qb5h9WyIi1PoP.png?ixlib=java-2.1.0&s=fb5cc17a7e784c586e6adb2372583c34&w=50","team voca":"https://img-cdn.hltv.org/teamlogo/1Z_CvAJE9Qb5h9WyIi1PoP.png?ixlib=java-2.1.0&s=fb5cc17a7e784c586e6adb2372583c34&w=50"});
const sourceLogos={"faceit":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Cib-faceit_%28CoreUI_Icons_v1.0.0%29.svg/40px-Cib-faceit_%28CoreUI_Icons_v1.0.0%29.svg.png","hltv":"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/HLTV_logo_2017.svg/330px-HLTV_logo_2017.svg.png","valve":"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Valve_logo.svg/330px-Valve_logo.svg.png"};
const pagePhotos={"home":["home","Team Liquid · IEM Sydney 2019 trophy celebration","Team_Liquid_IMG_1516_(47926460218).jpg"],"rankings":["chicago2","Team Liquid · IEM Chicago 2019","IEM_Chicago_Final_Edits-9879_(48353581586).jpg"],"players":["chicago4","Team Liquid · IEM Chicago 2019","IEM_Chicago_Final_Edits-9925_(48353715577).jpg"],"teams":["sydney1","Team Liquid · IEM Sydney 2019","Team_Liquid_IEM_Sydney_2019_(47926487973).jpg"],"matches":["sydney2","Team Liquid · IEM Sydney 2019","Team_Liquid_IEM_Sydney_2019_(47926488028).jpg"],"tournaments":["chicago5","Team Liquid · IEM Chicago 2019","IEM_Chicago_Final_Edits-9938_(48353658302).jpg"],"community":["sydney4","Team Liquid · IEM Sydney 2019","Team_Liquid_IEM_Sydney_2019_(47926487351).jpg"]};
pagePhotos.matchroom=pagePhotos.matches;pagePhotos.league=pagePhotos.tournaments;pagePhotos["league-stats"]=pagePhotos.players;
function markSourceLinks(root=document){for(const a of root.querySelectorAll('a[href]:not([data-source-mark])')){try{const url=new URL(a.href);let key=url.hostname.includes('faceit.com')?'faceit':url.hostname.includes('hltv.org')?'hltv':url.hostname.includes('liquipedia.net')?'liquipedia':url.href.includes('ValveSoftware/counter-strike_regional_standings')?'valve':'';if(key){a.dataset.sourceMark=key;}}catch{}}}
function countryIcon(code){const c=String(code||'').toUpperCase();return flags[c]?'<span class="country-cell"><img class="flag-image" src="https://flagcdn.com/w40/'+c.toLowerCase()+'.png" alt="'+esc(flags[c])+'" width="22" height="15" onerror="this.remove()">'+esc(c)+'</span>':esc(c);}
function accountAvatar(p){let img=cleanUrl(p.avatar);return '<span class="account-avatar">'+esc(String(p.nickname).slice(0,2).toUpperCase())+(img?'<img src="'+esc(img)+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>';}

const cleanUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return ''}};
const dateText=seconds=>seconds?new Date(Number(seconds)*1000).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):'Time TBD';
const get=async(path)=>{const response=await fetch(path,{headers:{Accept:'application/json'}});const data=await response.json();if(!response.ok)throw Error(data.error||'Service unavailable');return data;};
const message=(el,text)=>{el.innerHTML='<div class="status-empty">'+esc(text)+'</div>';};
const shortName=name=>String(name).split(/\s+/).map(x=>x[0]).join('').slice(0,3).toUpperCase()||String(name).slice(0,2).toUpperCase();
const teamIcon=(name,large=false,avatar=null)=>{const n=String(name||'?'),url=cleanUrl(teamLogos[n.toLowerCase()]||avatar);return '<span class="team-icon'+(large?' large':'')+(url?' has-logo':'')+'">'+esc(n.length<=4?n.toUpperCase():shortName(n))+(url?'<img class="team-mark-img" src="'+esc(url)+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>';};
const wikiSearch=nick=>'https://liquipedia.net/counterstrike/Special:Search?search='+encodeURIComponent(nick);
const external=(url,label)=>'<a href="'+esc(cleanUrl(url)||'#')+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
const teamWiki={Liquid:'Team_Liquid',M80:'M80',Wildcard:'Wildcard',NRG:'NRG',Voca:'Team_Voca',SportsBetExpert:'SportsBetExpert','Without a Roof':'Without_a_Roof',LAG:"Life%27s_A_Game",Marsborne:'Marsborne','Overtake Sector':'Overtake_Sector',NuTorious:'NuTorious','Chicken Coop':'Chicken_Coop'};
let vrsData=null,eloData=null,fixtures=null,matchFilter='all',rankTab='vrs',rankRequest=0;
const champions=[
 {name:"Liquid",opponent:"Wildcard",score:"2–0",event:"iBUYPOWER Masters fl0m's Mythical LAN",date:"Sep 27, 2026",maps:"Inferno 13–4 · Anubis 13–9",url:"https://bo3.gg/matches/liquid-vs-wildcard-gaming-27-09-2026"},
 {name:"Wildcard",opponent:"DENDELE",score:"3–2",event:"FRAG University 2026",date:"Oct 12, 2026",maps:"Grand final · upper bracket advantage",url:"https://www.hltv.org/news/45703/wildcards-major-chances-soar-with-frag-university-title"},
 {name:"M80",opponent:"NRG",score:"2–0",event:"fl0m's Mythical LAN",date:"Jan 12, 2026",maps:"Mirage 13–10 · Dust II 13–1",url:"https://bo3.gg/matches/m80-cs-go-vs-nrg-12-01-2026"},
 {name:"Without a Roof",opponent:"SportsBetExpert",score:"2–1",event:"ESEA Season 58 NA Finals",date:"Sep 28, 2026",maps:"North American regional final",url:"https://liquipedia.net/counterstrike/Without_a_Roof"}
];
champions.push({name:"Marsborne",opponent:"FarmVille",score:"2–0",event:"ESEA Season 59 NA Finals",date:"Dec 20, 2026",prizePool:30500,maps:"Dust2 13–8 · Inferno 13–5",url:"https://www.hltv.org/matches/2401403/marsborne-vs-farmville-esea-season-59-north-america-finals"});
const confirmedEvents=[{name:"fl0m Mythical LAN Las Vegas 2027",when:"Apr 30 – May 2, 2027",place:"Las Vegas, Nevada · $50,000 prize pool",url:"https://bo3.gg/news/fl0m-raises-prize-pool-to-50000-for-mythical-lan-las-vegas-2027-with-a-share-going-to-the-clubs"}];
const spotlights={liquid:{name:"malbsMd",stats:"41 K · 22 D · 107 ADR",event:"iBUYPOWER Masters FML final · Sep 27, 2026",url:champions[0].url},m80:{name:"Swisher",stats:"33 K · 18 D · 111 ADR",event:"Mythical LAN final · Jan 12, 2026",url:"https://bo3.gg/news/m80-won-the-fl0ms-mythical-lan-2026-championship-title"}};
function route(){
 const hash=location.hash.slice(1).split('?')[0]||'home';
 const name=['home','rankings','players','teams','matches','tournaments','community','league','league-stats','matchroom'].includes(hash)?hash:'home';
 document.body.dataset.currentPage=name; const photo=pagePhotos[name]; const credit=$('pagePhotoCredit');if(credit&&photo){credit.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo[2]);credit.textContent='Background: '+photo[1];}

 document.querySelectorAll('[data-page]').forEach(page=>page.hidden=page.dataset.page!==name);
 document.querySelectorAll('[data-nav]').forEach(link=>{const active=link.dataset.nav===(name==='matchroom'?'matches':name);link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
 if(name==='teams')renderTeams();
 if(name==='matchroom')renderMatchroom();if(name==='matches')loadLeagueFixtures();
 if(name==='community')window.dispatchEvent(new Event('nacs:community'));
 if(name==='rankings'&&rankTab==='elo'&&!eloData)loadElo($('countryFilter').value);
 window.scrollTo({top:0,behavior:'instant'});
}
window.addEventListener('hashchange',route);
function setRankTab(tab){
 rankTab=tab;$('vrsView').hidden=tab!=='vrs';$('eloView').hidden=tab!=='elo';
 for(const [id,active] of [['vrsTab',tab==='vrs'],['eloTab',tab==='elo']]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))}
 if(tab==='elo')loadElo($('countryFilter').value);
}
$('vrsTab').onclick=()=>setRankTab('vrs');$('eloTab').onclick=()=>setRankTab('elo');
document.querySelectorAll('[data-open-elo]').forEach(x=>x.onclick=()=>setRankTab('elo'));
function goTeam(name){
 const url=new URL(location.href);url.searchParams.set('team',name);url.hash='teams';history.pushState(null,'',url);route();
}
function goPlayer(name){
 const url=new URL(location.href);url.searchParams.set('player',name);url.searchParams.delete('team');url.hash='players';history.pushState(null,'',url);route();lookupPlayer(name,{updateUrl:false});
}

const photos={
 EliGE:{src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/IEM_Chicago_Final_Edits-0294_%2848353540576%29.jpg/250px-IEM_Chicago_Final_Edits-0294_%2848353540576%29.jpg',credit:'https://commons.wikimedia.org/wiki/File:IEM_Chicago_Final_Edits-0294_(48353540576).jpg'},
 nitr0:{src:"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Nitr0_IEM_Sydney_2019_%2847926457386%29.jpg/250px-Nitr0_IEM_Sydney_2019_%2847926457386%29.jpg",credit:'https://commons.wikimedia.org/wiki/File:Nitr0_IEM_Sydney_2019_(47926457386).jpg'},
 Stewie2K:{src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Team_Liquid_IEM_Sydney_2019_%2847926487903%29_-_Stewie2K.jpg/500px-Team_Liquid_IEM_Sydney_2019_%2847926487903%29_-_Stewie2K.jpg',credit:'https://commons.wikimedia.org/wiki/File:Team_Liquid_IEM_Sydney_2019_(47926487903)_-_Stewie2K.jpg'}
};
const proAccounts={NAF:['NAF-FLY','76561198001151695'],JT:['JT-','76561198021715100'],malbsMd:['malbsMd','76561198080703143'],Jorko:['Jorko','76561198178386506'],Grim:['Grim','76561198191236195'],hallzerk:['hallzerk','76561198060367310'],Jeorge:['jeorge','76561198353869335'],JBa:['JBa','76561198184153575'],Swisher:['Swisher','76561198183003671'],EliGE:['EliGE','76561198066693739']};
let rosterAvatars={};
async function loadRosterAvatars(){try{const data=await get('/api/faceit/roster-avatars');rosterAvatars=data.items||{};if(vrsData){$('fullVrs').querySelector('.roster-rankings').outerHTML=rosterRankings(vrsData.teams);renderTeams();}}catch{}}
function rosterSlots(t){
 return Array.from({length:5},(_,i)=>{const n=t.roster[i],p=photos[n],account=proAccounts[n]?.[0]||n;return '<div class="roster-slot">'+(n?'<button class="roster-player" data-player="'+esc(account)+'" title="Search FACEIT profile for '+esc(account)+'">':'<div class="roster-player vacant">')+'<span class="portrait" aria-hidden="true">'+(p?'<img class="roster-photo" loading="lazy" src="'+esc(p.src)+'" alt="" onerror="this.remove()">':'')+'</span><span>'+esc(n||'Unlisted')+'</span>'+(n?'</button>':'</div>')+(n?'<div class="roster-profile-links">'+external(wikiSearch(n),'Liquipedia')+(p?external(p.credit,p.kind==='faceit'?'FACEIT avatar':'Photo'):'')+'</div>':'')+'</div>';}).join('');
}
function rosterRankings(rows){
 
 return '<div class="roster-rankings">'+rows.map(t=>'<article class="roster-rank-card"><div class="roster-rank-head"><div class="roster-rank-no '+(t.rank<=3?'top':'')+'">#'+t.rank+'</div><button class="text-button roster-team-title" data-team="'+esc(t.id||t.team)+'">'+teamIcon(t.team,true)+'<span><strong>'+esc(t.team==='Voca'?'Team Voca':t.team)+'</strong><small>Americas #'+t.americasRank+' · Global #'+t.globalRank+(t.snapshotTeam&&t.snapshotTeam!==t.team?' · '+esc(t.snapshotTeam)+' core':'')+'</small></span></button><div class="roster-points"><b>'+fmt(t.points)+'</b><small>VRS points</small></div></div><div class="roster-five">'+rosterSlots(t)+'</div><div class="roster-source">'+(t.rosterSource?external(t.rosterSource,'Roster source ↗'):'')+(t.snapshotTeam!==t.team?' · '+esc(t.snapshotTeam)+' snapshot':'')+'</div></article>').join('')+'</div>';
}

function tableVrs(rows,compact){
 return '<table class="rank-table"><thead><tr><th scope="col">NA #</th><th scope="col">Team</th>'+(compact?'':'<th scope="col">Americas #</th><th scope="col">Global #</th>')+'<th scope="col">VRS points</th></tr></thead><tbody>'+rows.map(t=>'<tr><td><span class="rank-num '+(t.rank<=3?'top':'')+'">#'+t.rank+'</span></td><td><button class="text-button team-name" data-team="'+esc(t.id||t.team)+'">'+teamIcon(t.team)+esc(t.team==='Voca'?'Team Voca':t.team)+'</button></td>'+(compact?'':'<td>'+fmt(t.americasRank)+'</td><td>'+fmt(t.globalRank)+'</td>')+'<td class="points-value">'+fmt(t.points)+'</td></tr>').join('')+'</tbody></table>';
}
function tableElo(rows,compact){
 if(!rows.length)return '<div class="status-empty">No eligible account-country results returned for this filter.</div>';
 return '<table class="rank-table"><thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">Country</th>'+(compact?'':'<th scope="col">Level</th>')+'<th scope="col">ELO</th></tr></thead><tbody>'+rows.map(p=>'<tr><td><span class="rank-num '+(p.rank<=3?'top':'')+'">'+p.rank+'</span></td><td><button class="player-button" data-player="'+esc(p.nickname)+'">'+accountAvatar(p)+esc(p.nickname)+'</button></td><td class="country-flag">'+countryIcon(p.country)+'</td>'+(compact?'':'<td><span class="level">'+esc(p.level??'—')+'</span></td>')+'<td class="elo-value">'+fmt(p.elo)+'</td></tr>').join('')+'</tbody></table>';
}
async function loadVrs(){
 try{vrsData=await get('/api/vrs?snapshot=2026-12-07-active');if(!vrsData?.teams)throw Error('Invalid VRS data');}
 catch{try{vrsData=await get('/data/vrs.json?snapshot=2026-12-07-active')}catch{message($('homeVrs'),'VRS snapshot unavailable.');message($('fullVrs'),'VRS snapshot unavailable.');return}}
 const date=vrsData.date;
 $('homeVrsDate').textContent='Valve snapshot · '+date;$('vrsDate').textContent='Valve · '+date+' · '+vrsData.teams.length+' active cores · roster check '+vrsData.activeRosterChecked+' · lowest included points: '+Math.min(...vrsData.teams.map(t=>t.points));$('vrsSource').href=vrsData.source;
 $('homeVrs').innerHTML=tableVrs(vrsData.teams.slice(0,10),true);$('fullVrs').innerHTML=rosterRankings(vrsData.teams.filter(t=>t.points>=1))+(vrsData.review?.length?'<details class="eligibility-review"><summary>Regional eligibility review ('+vrsData.review.length+')</summary>'+vrsData.review.map(t=>'<p><b>'+esc(t.team)+'</b> · '+fmt(t.points)+(t.team==='KODEX'?' HLTV-estimated VRS points · ':' official VRS points · ')+esc(t.reason)+' '+external(t.details,t.team==='KODEX'?'HLTV estimate':'Valve details')+'</p>').join('')+'</details>':'');
 renderTeams();renderMatches();if(roomData&&location.hash.startsWith('#matchroom?'))renderMatchroom();
}
let eloCache=new Map(),eloBusy=false;try{for(const c of ['ALL','CA','US','MX']){const v=JSON.parse(localStorage.getItem('nacs-elo:'+c)||'null');if(v?.items?.length&&Date.now()-Date.parse(v.fetchedAt)<86400000)eloCache.set(c,v)}}catch{}
async function loadElo(country='ALL',silent=false){
 const request=++rankRequest;
 if(!silent&&!eloCache.has(country))message($('fullElo'),'Fetching FACEIT rankings…');
 if(country==='ALL'){if(!eloCache.has(country))message($('homeElo'),'Fetching FACEIT rankings…');else{$('homeElo').innerHTML=tableElo(eloCache.get(country).items.slice(0,10),true);$('homeEloUpdated').textContent='Last received · refreshing'}}
 try{const data=await get('/api/faceit/rankings?country='+encodeURIComponent(country));if(!data.partial){eloCache.set(country,data);try{localStorage.setItem('nacs-elo:'+country,JSON.stringify(data))}catch{}}else if(eloCache.has(country)){const previous=eloCache.get(country);data.items=previous.items;data.fetchedAt=previous.fetchedAt;data.stale=true;}
 if(country==='ALL'){$('homeElo').innerHTML=tableElo(data.items.slice(0,10),true);$('homeEloUpdated').textContent=(data.stale?'Last known · ':data.partial?'Partial feed · ':'Synced · ')+new Date(data.fetchedAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}
 if(request===rankRequest&&$('countryFilter').value===country){eloData=data;$('fullElo').innerHTML=tableElo(data.items||[],false);$('eloUpdated').textContent=(data.stale?'Last known · ':data.partial?'Partial feed · ':'FACEIT · updated ')+new Date(data.fetchedAt).toLocaleString();}
 }catch(e){if(country==='ALL'){$('homeEloUpdated').textContent=eloCache.has(country)?'Last known data · sync delayed':'Temporarily unavailable';if(!eloCache.has(country))message($('homeElo'),'FACEIT leaderboard temporarily unavailable.');}if(request===rankRequest&&$('countryFilter').value===country){if(!eloCache.has(country))message($('fullElo'),'Could not load live leaderboard. '+e.message);else $('fullElo').innerHTML=tableElo(eloCache.get(country).items,false);$('eloUpdated').textContent='FACEIT sync delayed';}}
}
async function syncElo(){if(eloBusy||document.hidden)return;eloBusy=true;try{await loadElo('ALL',true);const c=$('countryFilter').value;if(c!=='ALL')await loadElo(c,true)}finally{eloBusy=false}}
setInterval(syncElo,120000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncElo()});
$('countryFilter').onchange=()=>loadElo($('countryFilter').value);
function renderTeams(){
 if(!vrsData)return;
 const page=$('teamCards'),detail=$('teamDetail'),term=$('teamSearch').value.trim().toLowerCase();
 const selected=new URLSearchParams(location.search).get('team');
 const team=vrsData.teams.find(t=>t.id===selected||t.team===selected);
 if(team&&!term){
  const t=team,sp=spotlights[t.team.toLowerCase()],total=t.matchCount||0,winRate=total?Math.round(t.wins/total*100)+'%':'—';
  detail.hidden=false;page.hidden=true;
  detail.innerHTML='<article class="surface"><div class="surface-header"><button class="btn secondary" data-back-teams>← All teams</button><span class="muted">Valve snapshot '+esc(vrsData.date)+'</span></div><div class="team-detail-inside"><div class="team-header">'+teamIcon(t.team,true)+'<div><h2>'+esc(t.team==='Voca'?'Team Voca':t.team)+'</h2><div class="muted">North American competitive roster · VRS Americas #'+t.americasRank+'</div></div></div><div class="team-kpis">'+[['VRS points',fmt(t.points)],['Recorded matches',fmt(total)],['Wins / losses',t.wins+' / '+t.losses],['Win rate',winRate]].map(([k,v])=>'<div class="stat"><b>'+esc(v)+'</b><small>'+esc(k)+'</small></div>').join('')+'</div><h3>Current roster</h3>'+(t.snapshotTeam&&t.snapshotTeam!==t.team?'<p class="source-note">Official snapshot name: '+esc(t.snapshotTeam)+'</p>':'')+'<div class="roster-five">'+rosterSlots(t)+'</div><p class="roster-detail-note">'+esc(t.rosterNote||'')+'</p><div class="links">'+(t.rosterSource?external(t.rosterSource,'Current roster source ↗'):'')+external('https://liquipedia.net/counterstrike/'+(teamWiki[t.team]||'Special:Search?search='+encodeURIComponent(t.team)),'Liquipedia team ↗')+external(t.details,'Official Valve match history ↗')+external('https://www.hltv.org/search?query='+encodeURIComponent(t.team),'Search HLTV ↗')+'</div>'+(sp?'<div class="profile-match"><b>Professional match spotlight · '+esc(sp.name)+'</b><p>'+esc(sp.stats)+'</p><span class="muted">'+esc(sp.event)+' · '+external(sp.url,'Bo3.gg source ↗')+'</span></div>':'')+'<h3 class="subheading">Recent matches in Valve ranking model</h3><div class="table-scroll"><table class="rank-table"><thead><tr><th>Date</th><th>Opponent</th><th>Result</th></tr></thead><tbody>'+t.recent.map(m=>'<tr><td>'+esc(m.date)+'</td><td>'+esc(m.opponent)+'</td><td class="'+(m.result==='W'?'win':'loss')+'">'+(m.result==='W'?'WIN':'LOSS')+'</td></tr>').join('')+'</tbody></table></div><p class="source-note">Professional/team performance shown only for matches listed in the official Valve ranking model as of '+esc(vrsData.date)+'. It is not a complete career record; FACEIT profiles and individual HLTV ratings remain separate.</p></div></article>';
  return;
 }
 detail.hidden=true;page.hidden=false;const filtered=vrsData.teams.filter(t=>t.team.toLowerCase().includes(term)||t.team==='Voca'&&'team voca'.includes(term));
 page.innerHTML=filtered.map(t=>'<article class="team-card"><div class="team-top">'+teamIcon(t.team,true)+'<div><h3>'+esc(t.team==='Voca'?'Team Voca':t.team)+'</h3><span class="muted">NA #'+t.rank+' · '+fmt(t.points)+' VRS</span></div></div><div class="roster-five team-card-roster">'+rosterSlots(t)+'</div><p><span class="win">'+t.wins+' W</span> / <span class="loss">'+t.losses+' L</span> · Valve-listed matches</p><button class="btn secondary" data-team="'+esc(t.id||t.team)+'">View team profile <span>→</span></button></article>').join('')||'<div class="status-empty">No team matches your search.</div>';
}
$('teamSearch').oninput=renderTeams;
function backTeams(){const url=new URL(location.href);url.searchParams.delete('team');history.pushState(null,'',url);$('teamSearch').value='';renderTeams();}
const statusBadge=state=>'<span class="event-status '+esc(state)+'">'+esc(state==='upcoming'?'UPCOMING':state==='live'?'LIVE':state==='final'?'FINAL':'PENDING')+'</span>';

const mapThemes={mirage:'sand',dust2:'sand','dust ii':'sand','dust 2':'sand',inferno:'brick',anubis:'gold',ancient:'forest',nuke:'steel',vertigo:'steel',train:'steel',overpass:'forest',cache:'forest'};
const mapImages={"ancient":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_ancient_1_png.png","ancient_night":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_ancient_night_1_png.png","anubis":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_anubis_1_png.png","assembly":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_assembly_png.png","basalt":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_basalt_png.png","brewery":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_brewery_png.png","canals":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_canals_png.png","cbble":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_cbble_png.png","dogtown":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_dogtown_png.png","dust":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_dust_png.png","dust2":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_dust2_1_png.png","edin":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_edin_png.png","golden":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_golden_png.png","grail":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_grail_png.png","inferno":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_inferno_1_png.png","jura":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_jura_png.png","lake":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_lake_png.png","memento":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_memento_png.png","mills":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_mills_png.png","mirage":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_mirage_1_png.png","nuke":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_nuke_1_png.png","overpass":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_overpass_1_png.png","palacio":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_palacio_png.png","palais":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_palais_png.png","rooftop":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_rooftop_png.png","sugarcane":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_sugarcane_png.png","thera":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_thera_png.png","train":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_train_1_png.png","transit":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_transit_png.png","vertigo":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_vertigo_1_png.png","whistle":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_whistle_png.png","poseidon":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_poseidon_1_png.png","sanctum":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_sanctum_png.png","stronghold":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_stronghold_png.png","warden":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_warden_png.png","cache":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_cache_1_png.png","boulder":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_boulder_1_png.png","debris":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_debris_1_png.png","eldorado":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_eldorado_1_png.png","fachwerk":"https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/main/images/thumbs/de_fachwerk_1_png.png"};
function mapKey(n){return String(n||'').toLowerCase().replace(/^de_/,'').replace(/dust\s*(ii|2)/,'dust2').replace(/[^a-z0-9_]/g,'')}
function mapPhoto(name){const u=mapImages[mapKey(name)];return u?'<img class="map-photo" src="'+esc(u)+'" alt="" loading="lazy" onerror="this.remove()">':'';}
function mapCards(m,ticker){
 const maps=m.maps||[];
 if(!maps.length)return '<div class="map-pending">'+(m.state==='upcoming'?'Map TBD':m.state==='live'?'Live map / round score not published':'Map round scores not supplied')+'</div>';
 return '<div class="map-strip '+(ticker?'compact':'')+'">'+maps.map(map=>{
  const title=String(map.name).replace(/^de_/i,'').replace(/^./,c=>c.toUpperCase());
  return '<div class="map-tile theme-'+(mapThemes[title.toLowerCase()]||'steel')+'">'+mapPhoto(title)+'<span>'+esc(title)+'</span><b>'+esc(map.scores?.[0]??'–')+'–'+esc(map.scores?.[1]??'–')+'</b><small>'+esc(m.archived||m.state==='final'?'Map final':'Reported map score')+'</small></div>';
 }).join('')+'</div>';
}

function rankOf(name){const key=String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^teamvoca$/,'voca');return (vrsData?.teams||[]).find(t=>t.team.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^teamvoca$/,'voca')===key)?.rank||Infinity;}
function matchImportance(m){
 const event=String(m.event||'');
 // Low-level ESEA divisions never receive importance stars.
 if(['open','intermediate','main'].includes(divisionOf(m)))return {stars:0,reason:'ESEA Open, Intermediate or Main'};
 const ranks=m.teams.map(t=>rankOf(t.name));
 const top10=ranks.filter(n=>n<=10).length;
 const prize=Number(m.prizePool)||0;
 if(top10===2)return {stars:3,reason:'Both teams are top 10 in the NA VRS snapshot'};
 if(prize>=50000||/Mythical LAN/i.test(event))return {stars:3,reason:'Major NA LAN or verified prize pool of at least $50,000'};
 const knownTeams=new Set((fixtures?.matches||[]).filter(x=>x.event===m.event).flatMap(x=>x.teams.map(t=>t.name)).filter(n=>rankOf(n)<=15));
 if(top10===1)return {stars:2,reason:'A top-10 NA VRS team is playing'};
 if(prize>=25000)return {stars:2,reason:'Verified event prize pool of at least $25,000'};
 if(knownTeams.size>=4)return {stars:2,reason:'At least four top-15 NA VRS teams observed in the event feed'};
 if(divisionOf(m)==='advanced'||/\b(?:Advanced|Finals|FRAG|Challenger League|Mythical LAN|Masters)\b/i.test(event))return {stars:1,reason:'Competitive event or ESEA Advanced'};
 return {stars:0,reason:'No qualifying importance signal'};
}
function importanceBadge(m){const x=matchImportance(m);return x.stars?'<span class="match-importance" title="'+esc(x.reason)+'" aria-label="'+x.stars+' of 3 importance stars: '+esc(x.reason)+'">'+('★'.repeat(x.stars))+'</span>':'';}

const leagueFilters=new Set(['pro','advanced','main','intermediate','open']);
try{const saved=JSON.parse(localStorage.getItem('nacs-divisions')||'null');if(Array.isArray(saved)){leagueFilters.clear();saved.filter(x=>['pro','advanced','main','intermediate','open'].includes(x)).forEach(x=>leagueFilters.add(x))}}catch{}
function divisionOf(m){const e=String(m.event||'');if(m.division&&['advanced','main','intermediate','open'].includes(m.division))return m.division;if(!/\b(?:ESEA|S\s*\d{2}|Season\s*\d{2})\b/i.test(e)||/\bFinals\b/i.test(e))return 'pro';return /\bAdvanced\b/i.test(e)?'advanced':/\bMain\b/i.test(e)?'main':/\b(?:Intermediate|IM)\b/i.test(e)?'intermediate':/\bOpen(?:\b|\d)/i.test(e)?'open':'pro'}
function roundsScore(m){const map=m.maps?.find(x=>Array.isArray(x.scores)&&x.scores.every(v=>v!=null));return map?.scores||null}
function scorePair(m){if(Number(m.format)===1)return roundsScore(m)||[null,null];if(!m.format)return roundsScore(m)||[null,null];return m.teams.map(t=>t.score??null)}
function formatLabel(m){return m.format?'BO'+m.format:'Format TBD'}
function matchCard(m,ticker=false){
 const sc=scorePair(m),url=matchRoomUrl(m),format=formatLabel(m),time=m.archived?m.date:m.state==='live'?'In progress':dateText(m.finished||m.scheduled);
 const names=m.teams.map((t,i)=>'<div class="ticker-team">'+teamIcon(t.name,false,t.avatar)+'<span class="ticker-name">'+esc(t.name)+'</span><strong class="ticker-score">'+esc(sc[i]??'–')+'</strong></div>').join('');
 const meta='<span>'+esc(format)+'</span><span>'+esc(/\bLAN\b/i.test(m.event)?'LAN':divisionOf(m)!=='pro'||/ESEA|Challenger League/i.test(m.event)?'Online':'')+'</span>';
 if(ticker)return '<a class="ticker-card" href="'+esc(url)+'"><div class="ticker-card-head"><span class="ticker-event">'+esc(m.event)+'</span>'+importanceBadge(m)+statusBadge(m.state)+'</div><div class="ticker-scoreboard">'+names+'</div>'+mapCards(m,true)+'<div class="ticker-foot">'+meta+'</div></a>';
 return '<a class="match-row" href="'+esc(url)+'"><div class="match-row-status">'+statusBadge(m.state)+'<small>'+esc(time)+'</small></div><div class="match-row-teams">'+names+'</div><div class="match-row-event"><b>'+esc(m.event)+'</b><small>'+meta+importanceBadge(m)+'</small></div><div class="row-maps">'+mapCards(m,false)+'</div><span class="row-arrow">›</span></a>';
}
const proFinals=[{"key":"final","date":"Dec 20, 2026","teams":["Marsborne","FarmVille"],"score":[2,0],"source":"https://www.hltv.org/matches/2401403/marsborne-vs-farmville-esea-season-59-north-america-finals","maps":[["Dust2",13,8],["Inferno",13,5]],"series":[[["Grizz",42,25,109.1,84.6,1.84],["ogwizard",25,19,73.2,74.4,1.39],["WUMBO",25,24,82.3,79.5,1.19],["freshie",32,25,71.2,66.7,1.15],["nicx",21,25,67.8,71.8,1.03]],[["BeaKie",33,29,87.2,76.9,1.01],["calamity",19,32,61.8,71.8,0.9],["Alvin",25,27,65.4,66.7,0.87],["Signal",22,26,64.2,61.5,0.8],["s3rum",18,33,51.8,61.5,0.55]]],"mapStats":[[[["ogwizard",20,11,102.5,81,2.03],["Grizz",20,16,100.6,90.5,1.59],["freshie",18,13,76.5,71.4,1.14],["WUMBO",13,11,70.7,71.4,1.03],["nicx",10,14,62,61.9,0.81]],[["Alvin",17,15,81.1,71.4,1.18],["BeaKie",19,17,90.1,81,1.08],["Signal",12,14,61.2,66.7,0.89],["s3rum",11,17,60.6,66.7,0.68],["calamity",6,18,41.9,71.4,0.64]]],[[["Grizz",22,9,118.9,77.8,2.16],["WUMBO",12,13,95.8,88.9,1.41],["nicx",11,11,74.4,83.3,1.35],["freshie",14,12,65,61.1,1.18],["ogwizard",5,8,39.1,66.7,0.77]],[["calamity",13,14,85,72.2,1.32],["BeaKie",14,12,83.7,72.2,0.98],["Signal",10,12,67.6,55.6,0.73],["Alvin",8,12,47.1,61.1,0.6],["s3rum",7,16,41.6,55.6,0.43]]]],"veto":[["FarmVille","Ban","Nuke"],["Marsborne","Ban","Cache"],["FarmVille","Pick","Dust2"],["Marsborne","Pick","Inferno"],["FarmVille","Ban","Anubis"],["Marsborne","Ban","Mirage"],["","Decider","Ancient"]]},{"key":"semi1","date":"Dec 19, 2026","teams":["Marsborne","feet67"],"score":[2,0],"source":"https://www.hltv.org/stats/matches/134057/marsborne-vs-feet67","maps":[["Nuke",13,5],["Inferno",13,9]],"series":[[["WUMBO",45,23,113,90,1.99],["nicx",39,24,90.7,87.5,1.5],["Grizz",35,24,96.1,90,1.36],["freshie",31,27,77.8,80,1.22],["ogwizard",22,24,71.8,80,0.89]],[["1mprovee",29,33,73.5,55,1.24],["dake",31,34,87.4,70,1.08],["misha",24,34,69.7,47.5,0.73],["Florence",18,33,48.9,60,0.65],["clipzera",18,39,58.3,47.5,0.55]]],"veto":[["feet67","Ban","Ancient"],["Marsborne","Ban","Cache"],["feet67","Pick","Nuke"],["Marsborne","Pick","Inferno"],["feet67","Ban","Mirage"],["Marsborne","Ban","Anubis"],["","Decider","Dust2"]],"vetoSource":"https://www.hltv.org/matches/2401401/marsborne-vs-feet67-esea-season-59-north-america-finals"},{"key":"semi2","date":"Dec 19, 2026","teams":["FarmVille","Kairo"],"score":[2,1],"source":"https://www.hltv.org/stats/matches/134058/farmville-vs-kairo","maps":[["Dust2",13,4],["Ancient",11,13],["Mirage",16,14]],"series":[[["BeaKie",62,40,89.2,83.1,1.41],["calamity",49,48,87.1,73.2,1.23],["Alvin",53,40,75.7,76.1,1.18],["Signal",51,50,77.8,76.1,1.07],["s3rum",54,45,75.6,66.2,1.02]],[["monkfry",52,50,73.2,77.5,1.04],["boxel",44,53,73.2,66.2,1.03],["seph",44,58,76.1,66.2,0.89],["Connie2k",41,56,62.8,59.2,0.83],["monkfish",39,53,60.5,67.6,0.77]]],"veto":[["FarmVille","Ban","Anubis"],["Kairo","Ban","Inferno"],["FarmVille","Pick","Dust2"],["Kairo","Pick","Ancient"],["FarmVille","Ban","Nuke"],["Kairo","Ban","Cache"],["","Decider","Mirage"]],"vetoSource":"https://www.hltv.org/matches/2401402/farmville-vs-kairo-esea-season-59-north-america-finals"},{"key":"quarter1","date":"Dec 18, 2026","teams":["1JIN","feet67"],"score":[1,2],"source":"https://www.hltv.org/stats/matches/134026/1jin-vs-feet67","maps":[["Anubis",13,8],["Mirage",7,13],["Ancient",11,13]],"series":[[["intra",63,49,103.3,69.2,1.42],["Umar",40,42,63.7,73.8,1.01],["LEARSI",30,45,67,66.2,0.88],["jason",42,47,70.3,63.1,0.86],["ayy",35,47,51.6,66.2,0.8]],[["dake",55,42,92.5,75.4,1.31],["clipzera",49,41,78.2,72.3,1.19],["misha",42,43,71.1,73.8,1.04],["Florence",43,44,71.2,69.2,1],["1mprovee",41,40,67.5,70.8,0.96]]],"veto":[["feet67","Ban","Cache"],["1JIN","Ban","Nuke"],["feet67","Pick","Anubis"],["1JIN","Pick","Mirage"],["feet67","Ban","Inferno"],["1JIN","Ban","Dust2"],["","Decider","Ancient"]],"vetoSource":"https://www.hltv.org/matches/2401398/1jin-vs-feet67-esea-season-59-north-america-finals"}];
function professionalMatches(){
 return proFinals.map(p=>({id:p.key==='final'?'archived-esea-season-59-na-finals':'archived-s59-'+p.key,event:'ESEA Season 59 NA Finals',date:p.date,archived:true,state:'final',prizePool:30500,format:3,url:p.source,teams:p.teams.map((name,i)=>({name,score:p.score[i],roster:p.series[i].map(x=>({nickname:x[0]}))})),maps:p.maps.map(([name,a,b],i)=>({name,scores:[a,b],index:i+1})),professional:p}));
}
function archivedMatches(){
 return professionalMatches().concat([...champions].filter(c=>!c.event.includes("Season 59")).sort((a,b)=>new Date(b.date)-new Date(a.date)).map((c,i)=>{const scores=c.score.split('–').map(Number);const maps=(c.maps.match(/([A-Za-z0-9]+(?: II)?) (\d+)–(\d+)/g)||[]).map(s=>{const [,name,a,b]=s.match(/^(.+) (\d+)–(\d+)$/);return {name,scores:[Number(a),Number(b)]}});return {id:'archived-'+c.event.toLowerCase().replace(/[^a-z0-9]+/g,'-'),event:c.event,date:c.date,archived:true,state:'final',prizePool:c.prizePool||null,format:Math.max(...scores)*2-1,url:c.url,teams:[{name:c.name,score:scores[0]},{name:c.opponent,score:scores[1]}],maps};}));
}
function railMatch(m){
 const score=scorePair(m),final=m.state==='final',time=m.state==='live'?'Live':final?(m.archived?m.date:dateText(m.finished||m.scheduled)):dateText(m.scheduled);
 const rows=m.teams.map((t,i)=>'<div class="rail-team">'+teamIcon(t.name,false,t.avatar)+'<span>'+esc(t.name)+'</span><strong class="'+(final&&score[i]!=null&&score[1-i]!=null?(score[i]>score[1-i]?'rail-winner':'rail-loser'):'')+'">'+esc(score[i]??'—')+'</strong></div>').join('');
 const maps=(m.maps||[]).filter(x=>x.scores?.some(v=>v!=null)).map(x=>'<span class="rail-map-tile">'+mapPhoto(x.name)+'<span>'+esc(roomMapName(x.name))+'</span><strong>'+esc(x.scores.map(v=>v??'—').join('–'))+'</strong></span>').join('');
 return '<a class="rail-match" href="'+esc(matchRoomUrl(m))+'"><div class="rail-match-meta"><span title="'+esc(m.event)+'">'+esc(m.event)+'</span>'+importanceBadge(m)+'</div>'+rows+'<div class="rail-match-foot"><span>'+esc(formatLabel(m))+'</span><span>'+esc(time)+'</span>'+(m.state==='live'?statusBadge(m.state):'')+'</div>'+(maps?'<div class="rail-map-grid">'+maps+'</div>':'')+'</a>';
}
function renderMatches(){
 if(location.hash.startsWith('#matchroom?')&&!roomData)renderMatchroom();
 const liveList=[...new Map([...(fixtures?.matches||[]),...sampledLeagueMatches].map(m=>[m.id,m])).values()],priority={live:0,upcoming:1,pending:2,final:3},divRank={pro:0,advanced:1,main:2,intermediate:3,open:4};
 const stamp=m=>m.finished||m.scheduled||(m.date?Date.parse(m.date)/1000:0)||0;
 const list=[...liveList,...archivedMatches()].filter(m=>leagueFilters.has(divisionOf(m))).sort((a,b)=>priority[a.state]-priority[b.state]||(a.state==='final'?stamp(b)-stamp(a):matchImportance(b).stars-matchImportance(a).stars||divRank[divisionOf(a)]-divRank[divisionOf(b)]||stamp(a)-stamp(b)));
 const filtered=matchFilter==='all'?list:list.filter(m=>m.state===matchFilter);
 const today=new Date().toDateString(),sections=[['Live matches',filtered.filter(m=>m.state==='live')],["Today's matches",filtered.filter(m=>['upcoming','pending'].includes(m.state)&&new Date(stamp(m)*1000).toDateString()===today)],['Upcoming matches',filtered.filter(m=>['upcoming','pending'].includes(m.state)&&new Date(stamp(m)*1000).toDateString()!==today)],['Results',filtered.filter(m=>m.state==='final')]];
 $('matchFeed').innerHTML=filtered.length?sections.filter(([,rows])=>rows.length).map(([label,rows])=>'<section class="surface match-section"><div class="surface-header"><h3>'+label+'</h3><span class="muted">'+rows.length+'</span></div>'+rows.map(m=>matchCard(m)).join('')+'</section>').join(''):'<div class="status-empty">No verified matches for these filters.</div>';
 const currentDay=new Date(),dayText=currentDay.toDateString();
 const railToday=list.filter(m=>m.state==='live'||(['upcoming','pending'].includes(m.state)&&m.scheduled&&new Date(m.scheduled*1000).toDateString()===dayText));
 const railRecent=list.filter(m=>m.state==='final').slice(0,8);
 $('railTodayLabel').textContent=currentDay.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})+' · Local time';
 $('railToday').innerHTML=railToday.length?railToday.slice(0,8).map(railMatch).join(''):'<div class="rail-empty">No live or scheduled matches found today in the connected feed.</div>';
 $('railRecent').innerHTML=railRecent.length?railRecent.map(railMatch).join(''):'<div class="rail-empty">No results for these divisions.</div>';
 $('matchSync').textContent=fixtures?.fetchedAt?'Synced '+new Date(fixtures.fetchedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'Waiting for FACEIT';
 $('matchSource').textContent='FACEIT Data API · selected NA events and available league fixtures. '+(fixtures?.partial?'Partial provider coverage. ':'')+'BO1 displays published round scores; BO3/BO5 displays maps won and individual map scores. Current-round updates depend on FACEIT publishing them. Missing scores are not guessed.';
}
document.querySelector('[data-open-results]')?.addEventListener('click',()=>{matchFilter='final';document.querySelectorAll('[data-match-filter]').forEach(b=>b.classList.toggle('active',b.dataset.matchFilter==='final'));renderMatches()});
for(const d of document.querySelectorAll('.league-drop'))for(const input of d.querySelectorAll('input[type=checkbox]')){
 input.checked=leagueFilters.has(input.value);
 input.addEventListener('change',()=>{if(input.checked)leagueFilters.add(input.value);else leagueFilters.delete(input.value);document.querySelectorAll('.league-drop input').forEach(x=>x.checked=leagueFilters.has(x.value));try{localStorage.setItem('nacs-divisions',JSON.stringify([...leagueFilters]))}catch{}renderMatches()});
}
function renderEvents(){
 const upcoming=confirmedEvents.map(e=>'<article class="event-card">'+statusBadge('upcoming')+'<h3>'+esc(e.name)+'</h3><p>'+esc(e.when)+'</p><p>'+esc(e.place)+'</p>'+external(e.url,'Event announcement ↗')+'</article>');
 const feed=(fixtures?.events||[]).filter(e=>!/FINISHED|COMPLETED|CANCELLED|PAST/i.test(e.status||'')).map(e=>'<article class="event-card">'+statusBadge('pending')+'<h3>'+esc(e.name)+'</h3><p>'+esc(e.status)+' · '+(e.start?esc(dateText(e.start)):'Date TBD')+'</p><p>FACEIT NA event</p>'+external('https://www.faceit.com/en/championship/'+encodeURIComponent(e.id),'Competition page ↗')+'</article>');
 $('homeEvents').innerHTML=[...upcoming,...feed].slice(0,3).join('');$('allEvents').innerHTML=[...upcoming,...feed].join('');
 $('champions').innerHTML=[...champions].sort((a,b)=>new Date(b.date)-new Date(a.date)).map(c=>'<article class="event-card champion-card">'+statusBadge('final')+'<h3 class="champion-team">'+teamIcon(c.name,true)+esc(c.name)+'</h3><div class="event-match"><b>vs '+esc(c.opponent)+'</b><span>'+esc(c.score)+'</span></div><p>'+esc(c.event)+'</p><p>'+esc(c.date)+' · '+esc(c.maps)+'</p>'+'<a href="'+esc(matchRoomUrl(archivedMatches().find(m=>m.event===c.event)))+'">NACS matchroom ↗</a> · '+external(c.url,'Original result ↗')+'</article>').join('');
}
let sampledLeagueMatches=[],leagueFeedsAt=0;const divisions=['advanced','main','intermediate','open9','open1'];
async function loadLeagueFixtures(){
 if(document.hidden||document.body.dataset.currentPage!=='matches'||Date.now()-leagueFeedsAt<86400000)return;
 leagueFeedsAt=Date.now();
 const results=[];for(const division of divisions){if(!leagueFilters.has(division.startsWith('open')?'open':division))continue;try{results.push({status:'fulfilled',value:await get('/api/faceit/league-recent?season=59&division='+division)})}catch{}}
 const items=results.filter(x=>x.status==='fulfilled').flatMap(x=>x.value.matches||[]);if(items.length)sampledLeagueMatches=items;
 renderMatches();
}
async function loadFixtures(){
 $('refreshFixtures').disabled=true;try{fixtures=await get('/api/faceit/fixtures?feed=league-v5');renderMatches();renderEvents();}
 catch(e){renderMatches();renderEvents();$('matchSync').textContent='Sync delayed · last known data';}
 finally{$('refreshFixtures').disabled=false}
}
$('refreshFixtures').onclick=loadFixtures;
document.querySelectorAll('[data-match-filter]').forEach(b=>b.onclick=()=>{matchFilter=b.dataset.matchFilter;document.querySelectorAll('[data-match-filter]').forEach(x=>x.classList.toggle('active',x===b));renderMatches();});
document.addEventListener('click',e=>{const t=e.target.closest('[data-team],[data-player],[data-back-teams]');if(!t)return;if(t.hasAttribute('data-back-teams'))backTeams();else if(t.dataset.team)goTeam(t.dataset.team);else if(t.dataset.player)goPlayer(t.dataset.player);});
window.addEventListener('popstate',route);
window.addEventListener('load',()=>{if(!location.search.includes('player='))requestAnimationFrame(()=>window.scrollTo(0,0));});
function matchRoomUrl(m){return '#matchroom?id='+encodeURIComponent(m.id)}
let roomRequest=0,roomId='',roomTab='series',roomData=null,roomBusy=false;
const roomMapName=v=>String(v||'Map').replace(/^de_/i,'').replace(/^dust2$/i,'Dust II').replace(/^./,c=>c.toUpperCase());
const roomNumber=v=>v==null||String(v).trim()===''||!Number.isFinite(Number(v))?null:Number(v);
const roomStat=(s,...keys)=>{for(const k of keys){if(s[k]!=null&&String(s[k]).trim()!=='')return s[k]}return null};
function roomRating(v){
 const n=roomNumber(v);if(n===null)return '—';
 const rounded=Number(n.toFixed(2));return '<span class="rating-'+(rounded>=1.30?'good':rounded>=0.90?'neutral':'poor')+'">'+rounded.toFixed(2)+'</span>';
}
function roomState(raw){const s=String(raw||'').toUpperCase();return /FINISHED|COMPLETED|FINAL/.test(s)?'final':/ONGOING|LIVE|IN_PROGRESS|PLAYING|STARTED/.test(s)?'live':/CANCELLED|ABORTED/.test(s)?'cancelled':/UPCOMING|SCHEDULED|READY|VOTING|CONFIGURING/.test(s)?'upcoming':'pending'}
function roomRankTeam(name){const key=String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^teamvoca$/,'voca');return (vrsData?.teams||[]).find(t=>t.team.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^teamvoca$/,'voca')===key)}
function roomTeamName(t){const ranked=roomRankTeam(t.name);return ranked?'<button class="room-team-name text-button" data-team="'+esc(ranked.id||ranked.team)+'">'+esc(t.name)+'</button>':esc(t.name)}
function roomMapScores(r,teams){
 const rows=Array.isArray(r.teams)?r.teams:[];
 const ordered=teams.map(t=>rows.find(x=>t.id&&x.id===t.id||x.name&&String(x.name).toLowerCase()===String(t.name).toLowerCase()));
 if(ordered.some(t=>!t))return null;
 const scores=ordered.map(t=>roomNumber(roomStat(t.teamStats||{},'Final Score','Score','Rounds Won')));
 if(scores.every(n=>n!==null&&Number.isInteger(n)&&n>=0))return scores;
 const pair=String(r.score||'').match(/^(\d+)\s*[-:/]\s*(\d+)$/);
 return pair&&rows.length===2?ordered.map(t=>Number(pair[rows.indexOf(t)+1])):null;
}
function roomAggregate(rounds,teams){
 // Only aggregate maps with identified teams; missing numbers never become zero.
 return teams.map(t=>{
  const players=new Map();
  rounds.forEach(r=>{
   const rt=(r.teams||[]).find(x=>t.id&&x.id===t.id||x.name&&String(x.name).toLowerCase()===String(t.name).toLowerCase());
   if(!rt)return;
   const scores=roomMapScores(r,teams),totalRounds=scores?scores.reduce((a,b)=>a+b,0):null;
   for(const p of rt.players||[]){
    const key=p.id||String(p.nickname||'').toLowerCase();if(!key)continue;
    let a=players.get(key);if(!a){a={nickname:p.nickname,country:p.country,stats:{},maps:0,totals:{},counts:{},adrSum:0,adrRounds:0,ratingSum:0,ratingCount:0};players.set(key,a)}
    a.maps++;const st=p.stats||{};
    for(const k of ['Kills','Deaths','Assists','Damage','Triple Kills','Quadro Kills','Penta Kills','MVPs']){
     const n=roomNumber(st[k]);if(n!==null){a.totals[k]=(a.totals[k]||0)+n;a.counts[k]=(a.counts[k]||0)+1}
    }
    const rating=roomNumber(roomStat(st,'Rating','FACEIT Rating'));if(rating!==null){a.ratingSum+=rating;a.ratingCount++}
    const adr=roomNumber(st.ADR);
    if(adr!==null&&totalRounds>0){a.adrSum+=adr*totalRounds;a.adrRounds+=totalRounds;a.counts.ADR=(a.counts.ADR||0)+1}
   }
  });
  return {...t,players:[...players.values()].map(a=>{
   for(const k of Object.keys(a.totals))if(a.counts[k]===a.maps)a.stats[k]=a.totals[k];
   if(a.stats.Kills!=null&&a.stats.Deaths>0)a.stats['K/D Ratio']=(a.stats.Kills/a.stats.Deaths).toFixed(2);
   if(a.counts.ADR===a.maps&&a.adrRounds)a.stats.ADR=(a.adrSum/a.adrRounds).toFixed(1);if(a.ratingCount===a.maps&&a.maps)a.stats.Rating=(a.ratingSum/a.maps).toFixed(3);
   return a;
  })};
 });
}
const roomColumns=[['Rating','Rating','FACEIT Rating'],['Kills','Kills'],['Deaths','Deaths'],['Assists','Assists'],['K/D','K/D Ratio'],['ADR','ADR'],['HS%','Headshots %','Headshots Percentage'],['KAST','KAST','KAST %'],['3K','Triple Kills'],['4K','Quadro Kills'],['5K','Penta Kills'],['MVPs','MVPs']];
function roomStatsTable(t,series=false){
 const players=(t.players||[]).slice().sort((a,b)=>(roomNumber(roomStat(b.stats||{},'Rating','FACEIT Rating'))??-1)-(roomNumber(roomStat(a.stats||{},'Rating','FACEIT Rating'))??-1)||(roomNumber(b.stats?.Kills)??-1)-(roomNumber(a.stats?.Kills)??-1));
 return '<article class="surface room-panel"><div class="room-panel-heading"><h3>'+teamIcon(t.name,false,t.avatar)+roomTeamName(t)+'</h3><small class="muted">'+players.length+' recorded players</small></div>'+(players.length?'<div class="table-scroll"><table class="rank-table room-stat-table"><thead><tr><th scope="col">Player</th>'+roomColumns.map(([label])=>'<th scope="col">'+esc(label==='Rating'?(series?'Avg. FACEIT rating':'FACEIT rating'):label)+'</th>'+(series&&label==='Rating'?'<th scope="col">Maps</th>':'')).join('')+'</tr></thead><tbody>'+players.map(p=>'<tr><td>'+roomPlayer(p)+'</td>'+roomColumns.map(([label,...keys])=>{const v=roomStat(p.stats||{},...keys);return '<td>'+(label==='Rating'?roomRating(v):esc(v??'—'))+'</td>'+(series&&label==='Rating'?'<td>'+esc(p.maps)+'</td>':'')}).join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="muted">No player statistics published for this selection.</p>')+'</article>';
}
function roomSelection(voting,rounds){
 const picks=Array.isArray(voting?.pick)?voting.pick.filter(x=>typeof x==='string'):[];
 const bans=Array.isArray(voting?.ban)?voting.ban.filter(x=>typeof x==='string'):[];
 const entities=Array.isArray(voting?.entities)?voting.entities:[];
 const mapEntity=x=>entities.find(e=>e&&typeof e==='object'&&(e.guid===x||e.id===x||e.name===x));
 const mapLabel=x=>roomMapName(mapEntity(x)?.name||x);
 const rows=[...picks.map(x=>({kind:'Selected',name:mapLabel(x)})),...bans.map(x=>({kind:'Banned',name:mapLabel(x)}))];
 return '<article class="surface room-panel"><div class="room-panel-heading"><h3>Map selection</h3><small class="muted">FACEIT voting data</small></div>'+(rows.length?'<div class="room-veto">'+rows.map(r=>'<div><span class="'+(r.kind==='Banned'?'rating-poor':'rating-good')+'">'+esc(r.kind)+'</span><strong>'+esc(r.name)+'</strong></div>').join('')+'</div><p class="source-note">Published selections only. Team attribution and chronological veto order are unavailable unless explicitly supplied.</p>':'<p class="muted">Map veto selections were not published by this source.</p>')+'</article>';
}
const matchCountries={grizz:'US',ogwizard:'US',wumbo:'US',freshie:'CA',nicx:'US',beakie:'CA',calamity:'CA',alvin:'VN',signal:'US',s3rum:'US'};
const finalSwings=[{grizz:7.86,ogwizard:6.09,wumbo:1.07,freshie:1.01,nicx:.75,beakie:-3.65,calamity:-.25,alvin:-2.75,signal:-3.56,s3rum:-7.35},{ogwizard:12.60,grizz:4.67,freshie:-.19,wumbo:-1.27,nicx:-1.81,alvin:.02,beakie:-1.87,signal:-1.59,s3rum:-6.59,calamity:-3.97},{grizz:11.58,wumbo:3.81,nicx:3.73,freshie:2.42,ogwizard:-1.51,calamity:4.09,beakie:-5.74,signal:-5.85,alvin:-5.99,s3rum:-8.24}];
const finalForm={
 Marsborne:[['feet67',3,2,0],['Swole Patrol',3,2,0],['Without a Roof',3,1,2],['LAG',3,0,2],['Iowa Stormboar',3,2,1],['regain',5,3,2],['DETONATE',3,2,1],['Voca',3,0,2],['Overtake Sector',3,2,1],['Without a Roof',3,2,1]],
 FarmVille:[['Kairo',3,2,1],['Villainous',3,1,2],['Marsborne',3,0,2],['Elusive',3,1,2],['Without a Roof',3,0,2],['EMPIRE',3,2,1],['DETONATE',3,0,2],['Wanted Goons',3,1,2],['Villainous',3,2,1],['Marsborne',3,0,2]]
};
const finalMeetings=[['2026-12-04','ESL Challenger League S52 NA Cup 4','Inferno',13,4],['2026-12-04','ESL Challenger League S52 NA Cup 4','Dust2',13,2],['2026-09-28','ESL Challenger League S52 NA Cup 2','Inferno',13,9],['2026-09-28','ESL Challenger League S52 NA Cup 2','Dust2',13,8],['2026-09-04','NSTLGA League Season 2','Dust2',13,6]];
const roomKey=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^teamvoca$/,'voca');
function roomFlag(p){
 const c=String(p?.country||matchCountries[String(p?.nickname||'').toLowerCase()]||'').toUpperCase();
 return /^[A-Z]{2}$/.test(c)?'<img class="room-flag" src="https://flagcdn.com/w40/'+c.toLowerCase()+'.png" alt="'+esc(c)+'" title="'+esc(c)+'" loading="lazy" onerror="this.remove()">':'';
}
const roomPlayer=p=>'<button type="button" class="player-button room-player-link" data-player="'+esc(p.nickname)+'">'+roomFlag(p)+'<span>'+esc(p.nickname)+'</span></button>';
function proStats(p,selected){
 const rows=selected>=0?p.mapStats?.[selected]:p.series;
 if(!rows)return '<div class="room-empty">Player statistics for this map have not been imported yet.</div>';
 const swing=p.key==='final'?finalSwings[selected+1]||{}:{};
 return p.teams.map((team,i)=>'<article class="surface room-stat-card"><header class="room-team-bar">'+teamIcon(team)+ '<b>'+esc(team)+'</b></header><div class="table-scroll"><table class="rank-table room-stat-table room-pro-stats"><thead><tr><th>Player</th><th>Rating 3.0</th><th>K–D</th><th>Swing</th><th>ADR</th><th>KAST</th></tr></thead><tbody>'+[...rows[i]].sort((a,b)=>b[5]-a[5]).map(([n,k,d,adr,kast,r])=>{const v=swing[n.toLowerCase()];return '<tr><td>'+roomPlayer({nickname:n})+'</td><td class="lead-rating">'+roomRating(r)+'</td><td>'+k+'–'+d+'</td><td class="'+(v>0?'rating-good':v<0?'rating-poor':'')+'">'+(v==null?'—':(v>0?'+':'')+v.toFixed(2)+'%')+'</td><td>'+adr.toFixed(1)+'</td><td>'+kast.toFixed(1)+'%</td></tr>'}).join('')+'</tbody></table></div></article>').join('');
}
function roomRankBadges(t){
 const rank=roomRankTeam(t.name);
 return '<div class="room-rank-badges"><span>Americas VRS <b>'+(!rank?.americasRank?'—':'#'+esc(rank.americasRank))+'</b></span><span>World VRS <b>'+(!rank?.globalRank?'—':'#'+esc(rank.globalRank))+'</b></span></div>';
}
function roomLineup(t,pro,rounds){
 const given=Array.isArray(t.roster)?t.roster:[];
 const mapRoster=(rounds||[]).flatMap(r=>(r.teams||[]).filter(x=>t.id&&t.id===x.id||roomKey(x.name)===roomKey(t.name)).flatMap(x=>x.players||[]));
 const roster=[...new Map([...given,...mapRoster.filter(p=>!given.some(x=>roomKey(x.nickname)===roomKey(p.nickname)))].filter(p=>p.nickname).map(p=>[roomKey(p.nickname),p])).values()];
 const slots=roster.length?roster.map(p=>{
  const photo=Object.entries(photos).find(([n,v])=>roomKey(n)===roomKey(p.nickname)&&v.kind!=='faceit')?.[1];
  const img=photo?.src||(!pro?cleanUrl(p.avatar):'');
  return '<div class="room-lineup-slot"><button type="button" class="room-lineup-player" data-player="'+esc(p.nickname)+'" title="View '+esc(p.nickname)+' profile"><span class="portrait room-portrait" aria-hidden="true">'+(img?'<img class="roster-photo" loading="lazy" src="'+esc(img)+'" alt="" onerror="this.remove()">':'')+'</span><span class="room-lineup-name">'+roomFlag(p)+'<b>'+esc(p.nickname)+'</b></span></button>'+(photo?'<a class="room-photo-credit" href="'+esc(photo.credit)+'" target="_blank" rel="noopener">Photo credit</a>':'')+'</div>';
 }).join(''):'<div class="room-empty">Match lineup has not been published.</div>';
 return '<article class="surface room-lineup"><header class="room-team-bar">'+teamIcon(t.name,false,t.avatar)+'<b>'+roomTeamName(t)+'</b>'+roomRankBadges(t)+'</header><div class="room-lineup-grid">'+slots+'</div></article>';
}
function roomTime(m){return m?.archived?Date.parse(m.date):Number(m?.finished||m?.scheduled||0)*1000}
function roomPastMatches(m,teams,d){
 const cutoff=roomTime(m)||Number(d?.finished||d?.scheduled||0)*1000||Date.now(),past=[...new Map([...(fixtures?.matches||[]),...sampledLeagueMatches,...archivedMatches()].map(x=>[x.id,x])).values()].filter(x=>x.id!==roomId&&x.state==='final'&&x.teams?.length===2&&roomTime(x)>0&&roomTime(x)<cutoff);
 return {cutoff,past};
}
function roomForm(m,teams,d){
 const {cutoff,past}=roomPastMatches(m,teams,d);
 return teams.map(t=>{
  const imported=past.filter(x=>roomTime(x)>=cutoff-90*864e5&&x.teams.some(o=>roomKey(o.name)===roomKey(t.name))).sort((a,b)=>roomTime(b)-roomTime(a)).map(x=>{const i=x.teams.findIndex(o=>roomKey(o.name)===roomKey(t.name)),pair=scorePair(x);if(pair.some(n=>n==null))return null;return {name:x.teams[1-i].name,format:x.format,score:[pair[i],pair[1-i]],url:matchRoomUrl(x)}}).filter(Boolean);
  const archived=m?.professional?.key==='final'?finalForm[t.name]:null;
  const entries=archived?archived.map(([name,format,a,b],i)=>({name,format,score:[a,b],url:i===0?imported.find(o=>roomKey(o.name)===roomKey(name))?.url:null})):imported;
  return '<article class="surface room-form"><header class="room-team-bar">'+teamIcon(t.name,false,t.avatar)+'<b>'+roomTeamName(t)+'</b></header><div class="room-form-list">'+(entries.length?entries.slice(0,10).map(x=>{const tag=x.url?'a':'div';return '<'+tag+' class="room-form-row"'+(x.url?' href="'+esc(x.url)+'"':'')+'>'+teamIcon(x.name,false)+'<span>'+esc(x.name)+'</span><small>'+esc(x.format?'BO'+x.format:'—')+'</small><b class="room-result '+(x.score[0]>x.score[1]?'won':x.score[0]<x.score[1]?'lost':'draw')+'">'+esc(x.score.join('–'))+'</b></'+tag+'>'}).join(''):'<p class="room-empty">No prior results in the imported 90-day window.</p>')+'</div></article>';
 }).join('');
}
function roomHeadToHead(m,teams,d){
 const {past}=roomPastMatches(m,teams,d);
 const meetings=past.filter(x=>teams.every(t=>x.teams.some(o=>roomKey(o.name)===roomKey(t.name)))).sort((a,b)=>roomTime(b)-roomTime(a));
 const isFinal=m?.professional?.key==='final';
 const records=isFinal?finalMeetings.map(([date,event,map,a,b])=>({date,event,map,score:[a,b]})):meetings.flatMap(x=>{
  const i=x.teams.findIndex(t=>roomKey(t.name)===roomKey(teams[0].name));
  return (x.maps||[]).filter(map=>map.scores?.length===2&&map.scores.every(n=>n!=null)).map(map=>({date:x.archived?x.date:dateText(x.finished||x.scheduled),event:x.event,map:map.name,score:[map.scores[i],map.scores[1-i]],url:matchRoomUrl(x)}));
 });
 const series=!records.length?meetings.map(x=>{const i=x.teams.findIndex(t=>roomKey(t.name)===roomKey(teams[0].name)),pair=scorePair(x);return {date:x.archived?x.date:dateText(x.finished||x.scheduled),event:x.event,map:formatLabel(x),score:[pair[i],pair[1-i]],url:matchRoomUrl(x)}}).filter(x=>x.score.every(n=>n!=null)):[];
 const rows=records.length?records:series,unit=records.length?'map':'match';
 if(!rows.length)return '<article class="surface room-empty">No previous meetings in the imported match feed.</article>';
 const a=rows.filter(x=>x.score[0]>x.score[1]).length,b=rows.filter(x=>x.score[1]>x.score[0]).length;
 return '<article class="surface room-h2h-card"><div class="room-h2h-summary"><div>'+teamIcon(teams[0].name,false,teams[0].avatar)+'<span>'+esc(teams[0].name)+'</span><strong>'+a+'</strong></div><span>'+rows.length+' imported '+unit+(rows.length===1?'':'s')+'</span><div><strong>'+b+'</strong><span>'+esc(teams[1].name)+'</span>'+teamIcon(teams[1].name,false,teams[1].avatar)+'</div></div><div class="table-scroll"><table class="rank-table room-h2h-table"><thead><tr><th>Date</th><th>Event</th><th>'+(records.length?'Map':'Format')+'</th><th>Score</th></tr></thead><tbody>'+rows.slice(0,16).map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+(x.url?'<a href="'+esc(x.url)+'">'+esc(x.event)+'</a>':esc(x.event))+'</td><td>'+esc(roomMapName(x.map))+'</td><td class="room-h2h-score"><b class="'+(x.score[0]>x.score[1]?'rating-good':'')+'">'+x.score[0]+'</b> – <b class="'+(x.score[1]>x.score[0]?'rating-good':'')+'">'+x.score[1]+'</b></td></tr>').join('')+'</tbody></table></div></article>';
}
function roomPaint(d,m){
 const root=$('matchroomContent'),teams=d?.teams?.length===2?d.teams:m?.teams||[];
 if(teams.length!==2){message(root,'Match details are unavailable. Return to the match center to choose another match.');return}
 const state=roomState(d?.status||m?.state),event=d?.event||m?.event||'CS2 match',format=d?.format||m?.format,rounds=Array.isArray(d?.rounds)?d.rounds:[],pro=m?.professional;
 const maps=d?.maps?.length?d.maps:rounds.length?rounds.map((r,i)=>({name:roomMapName(r.map),scores:roomMapScores(r,teams),index:i+1})):m?.maps||[];
 const pair=scorePair({format,teams,maps}),date=m?.archived?m.date:dateText(d?.finished||d?.scheduled||m?.finished||m?.scheduled);
 const venue=/\bLAN\b/i.test(event)?'LAN':pro||/ESEA|Challenger League/i.test(event)||divisionOf(m||{event})!=='pro'?'Online':'Not published';
 const stage=pro?({final:'Grand final',semi1:'Semifinal',semi2:'Semifinal',quarter1:'Quarter-final'}[pro.key]||'Playoffs'):'';
 const source=pro?.vetoSource||m?.url||(!roomId.startsWith('archived-')?'https://www.faceit.com/en/cs2/room/'+encodeURIComponent(roomId):'');
 const side=(t,i)=>'<div class="room-score-team side-'+i+'">'+teamIcon(t.name,true,t.avatar)+'<div><h2>'+roomTeamName(t)+'</h2><strong class="room-score-value '+(state==='final'&&pair[i]!=null&&pair[1-i]!=null?(pair[i]>pair[1-i]?'rating-good':'rating-poor'):'')+'">'+esc(pair[i]??'—')+'</strong></div></div>';
 const hero='<div class="surface room-hero room-match-header"><div class="room-match-top"><a href="#matches">← Match center</a><span>'+esc(format?'BO'+format:'Format TBD')+' · '+esc(venue)+'</span>'+importanceBadge(m||{event,teams,format})+'</div><div class="room-match-score">'+side(teams[0],0)+'<div class="room-match-event">'+(state==='cancelled'?'<span class="event-status">CANCELLED</span>':statusBadge(state))+'<h1>'+esc(event)+'</h1><p>'+esc(date)+'</p><small>'+esc(stage|| (Number(format)===1?'Round score':'Series score'))+'</small></div>'+side(teams[1],1)+'</div></div>';
 const veto=pro?.veto?'<article class="surface room-detail-panel"><h3 class="room-mini-heading">Map veto</h3><ol class="room-veto-list">'+pro.veto.map(([team,action,map],i)=>'<li><span class="veto-number">'+(i+1)+'</span><span class="veto-team">'+esc(team||'Remaining map')+'</span><span class="veto-tag '+action.toLowerCase()+'">'+esc(action)+'</span><b>'+esc(roomMapName(map))+'</b></li>').join('')+'</ol></article>':roomSelection(d?.voting,rounds);
 const info='<article class="surface room-detail-panel room-info"><h3 class="room-mini-heading">Match information</h3><dl><dt>Format</dt><dd>'+esc(format?'Best of '+format:'Not published')+'</dd><dt>Location</dt><dd>'+esc(venue)+'</dd>'+(stage?'<dt>Stage</dt><dd>'+esc(stage)+'</dd>':'')+'<dt>Event</dt><dd>'+esc(event)+'</dd><dt>Source</dt><dd>'+(source?external(source,pro?'HLTV':'FACEIT'):'Not available')+'</dd></dl>'+(m?.archived?'':'<button class="btn secondary room-refresh" type="button" data-room-refresh>Refresh match data</button>')+'</article>';
 const rewatch='<article class="surface room-detail-panel room-rewatch"><h3 class="room-mini-heading">Rewatch & demos</h3>'+(source?'<a class="room-source-button" href="'+esc(source)+'" target="_blank" rel="noopener">Open original match & replays <span>↗</span></a>':'<p class="room-empty">Replay links unavailable.</p>')+'</article>';
 const decider=pro?.veto?.find(x=>x[1]==='Decider')?.[2],unplayed=state==='final'&&decider&&!maps.some(x=>mapKey(x.name)===mapKey(decider))?[{name:decider,unplayed:true}]:[];
 const allMaps=[...maps,...unplayed];
 let selected=roomTab.startsWith('map')?Number(roomTab.slice(3)):-1;if(!(pro?maps[selected]:rounds[selected])){selected=-1;roomTab='series'}
 const mapnav='<div class="room-map-board">'+(allMaps.length?allMaps.map((map,i)=>{
  const pick=pro?.veto?.find(x=>x[1]==='Pick'&&mapKey(x[2])===mapKey(map.name))?.[0],score=map.scores||[null,null],selectable=!map.unplayed&&(pro||rounds[i]);
  const tag=selectable?'button':'div';
  const half=pro?.key==='final'?['8–4 / 5–4','7–5 / 6–0'][i]:null;
  return '<'+tag+' class="room-map-result'+(map.unplayed?' unplayed':'')+'"'+(selectable?' type="button" data-room-tab="map'+i+'" aria-pressed="'+String(roomTab==='map'+i)+'"':'')+'><div class="room-map-image">'+mapPhoto(map.name)+'<span>MAP '+(i+1)+'</span><b>'+esc(roomMapName(map.name))+'</b><small>'+esc(map.unplayed?'Not played':pick?pick+' pick':decider&&mapKey(decider)===mapKey(map.name)?'Decider':'')+'</small></div><div class="room-map-result-score"><div>'+teamIcon(teams[0].name,false,teams[0].avatar)+'<b class="'+(score[0]!=null&&score[0]>score[1]?'rating-good':'')+'">'+esc(score[0]??'—')+'</b></div><small>'+esc(map.unplayed?'Unplayed':half|| (state==='live'?'Reported score':'Map result'))+'</small><div><b class="'+(score[1]!=null&&score[1]>score[0]?'rating-good':'')+'">'+esc(score[1]??'—')+'</b>'+teamIcon(teams[1].name,false,teams[1].avatar)+'</div></div></'+tag+'>';
 }).join(''):'<div class="room-empty">Maps not yet published.</div>')+'</div>';
 const tabs='<div class="room-tabs" aria-label="Match statistics view">'+['series',...(pro?maps:rounds).map((_,i)=>'map'+i)].map((key,i)=>'<button class="tab '+(roomTab===key?'active':'')+'" data-room-tab="'+key+'" aria-pressed="'+String(roomTab===key)+'">'+(i===0?'All maps':esc(roomMapName(pro?maps[i-1].name:rounds[i-1].map)))+'</button>').join('')+'</div>';
 let stats='';
 if(pro){stats=proStats(pro,selected)}else if(rounds.length){
  if(selected===-1)stats=roomAggregate(rounds,teams).map(t=>roomStatsTable(t,true)).join('')+'<p class="source-note">FACEIT rating is averaged only over published map ratings. ADR is weighted by recorded rounds.</p>';
  else stats=rounds[selected].teams.map(t=>roomStatsTable(t)).join('');
 }else stats='<div class="surface room-empty">No player statistics have been published in the connected source yet.</div>';
 root.innerHTML=hero+'<div class="room-content-grid"><section class="room-map-section"><h2 class="room-section-title">Maps & veto</h2>'+veto+mapnav+'</section><section class="room-information"><h2 class="room-section-title">Details</h2>'+info+rewatch+'</section></div><section class="room-section"><div class="room-section-header"><h2 class="room-section-title">Match statistics</h2><span>'+esc(pro?'HLTV Rating 3.0':'FACEIT statistics')+'</span></div>'+tabs+'<div class="room-stats">'+stats+'</div></section><section class="room-section"><div class="room-section-header"><h2 class="room-section-title">Lineups</h2><span>'+esc(vrsData?.date?'Valve VRS · '+vrsData.date:'Latest imported VRS')+'</span></div>'+teams.map(t=>roomLineup(t,!!m?.archived,rounds)).join('')+'</section><section class="room-section"><div class="room-section-header"><h2 class="room-section-title">Recent team form</h2><span>Previous 3 months</span></div><div class="room-form-grid">'+roomForm(m,teams,d)+'</div></section><section class="room-section"><div class="room-section-header"><h2 class="room-section-title">Head-to-head</h2><span>Previous meetings</span></div>'+roomHeadToHead(m,teams,d)+'</section><footer class="room-coverage"><span>Published match data only. — means unavailable. History is limited to imported records; VRS is the latest imported snapshot, not match-day rankings.</span>'+(source?external(source,'Original match source ↗'):'')+(d?.fetchedAt?'<small>Updated '+esc(new Date(d.fetchedAt).toLocaleString())+'</small>':'')+'</footer>';
}
async function renderMatchroom(force=false){
 const root=$('matchroomContent');if(!root)return;
 const id=new URLSearchParams(location.hash.split('?')[1]||'').get('id')||'';
 if(id!==roomId){roomId=id;roomTab='series';roomData=null;roomBusy=false;roomRequest++}
 const m=[...archivedMatches(),...(fixtures?.matches||[]),...sampledLeagueMatches].find(x=>x.id===id);
 if(roomData&&!force){roomPaint(roomData,m);return}
 if(roomBusy)return;
 if(m&&!roomData)roomPaint(null,m);else if(!roomData)root.innerHTML='<p class="muted">Loading match details…</p>';
 if(!id||id.startsWith('archived-')){if(!m)message(root,'Archived match not found.');return}
 if(!/^[a-zA-Z0-9-]{1,100}$/.test(id)){message(root,'Invalid match ID.');return}
 const request=++roomRequest;roomBusy=true;
 try{
  const d=await get('/api/faceit/match?id='+encodeURIComponent(id));if(request!==roomRequest||!location.hash.startsWith('#matchroom?'))return;
  roomData=d;roomPaint(d,m);
 }catch{if(request===roomRequest&&location.hash.startsWith('#matchroom?')){if(!roomData&&!m)message(root,'Detailed match data currently unavailable.');else root.insertAdjacentHTML('beforeend','<p class="source-note">Detailed match refresh unavailable; any previously published data is retained.</p>')}}
 finally{if(request===roomRequest)roomBusy=false}
}
$('matchroomContent').addEventListener('click',e=>{
 const b=e.target.closest('[data-room-tab],[data-room-refresh]');if(!b)return;
 if(b.hasAttribute('data-room-refresh')){renderMatchroom(true);return}
 roomTab=b.dataset.roomTab;const m=[...archivedMatches(),...(fixtures?.matches||[]),...sampledLeagueMatches].find(x=>x.id===roomId);
 roomPaint(roomData,m);
 $('matchroomContent').querySelector('.room-tabs [data-room-tab="'+roomTab+'"]')?.focus({preventScroll:true});
});
setInterval(()=>{if(!document.hidden&&location.hash.startsWith('#matchroom?')&&['live','upcoming','pending'].includes(roomState(roomData?.status))&&!roomId.startsWith('archived-'))renderMatchroom(true)},30000);
renderEvents();route();loadVrs();loadElo().finally(loadFixtures);

let secondsSinceFixture=0;setInterval(()=>{secondsSinceFixture+=15;const fast=fixtures?.matches?.some(m=>m.state==='live');if(!document.hidden)loadLeagueFixtures();if(!document.hidden&&!$('refreshFixtures').disabled&&secondsSinceFixture>=(fast?30:180)){secondsSinceFixture=0;loadFixtures();}},15000);

markSourceLinks();let sourceFrame=0;new MutationObserver(()=>{if(!sourceFrame)sourceFrame=requestAnimationFrame(()=>{sourceFrame=0;markSourceLinks()})}).observe(document.body,{childList:true,subtree:true});
