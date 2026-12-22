
'use strict';
const $=id=>document.getElementById(id);
const esc=escapeHtml;
const fmt=n=>n!=null&&Number.isFinite(Number(n))?Number(n).toLocaleString('en-US'):'—';
const flag={CA:'🇨🇦 CA',US:'🇺🇸 US',MX:'🇲🇽 MX'};
const cleanUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return ''}};
const dateText=seconds=>seconds?new Date(Number(seconds)*1000).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Time TBD';
const get=async(path)=>{const response=await fetch(path,{headers:{Accept:'application/json'}});const data=await response.json();if(!response.ok)throw Error(data.error||'Service unavailable');return data;};
const message=(el,text)=>{el.innerHTML='<div class="status-empty">'+esc(text)+'</div>';};
const shortName=name=>String(name).split(/\s+/).map(x=>x[0]).join('').slice(0,3).toUpperCase()||String(name).slice(0,2).toUpperCase();
const teamIcon=(name,large=false)=>'<span class="team-icon'+(large?' large':'')+'">'+esc(name.length<=4?name.toUpperCase():shortName(name))+'</span>';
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
champions.push({name:"Marsborne",opponent:"FarmVille",score:"2–0",event:"ESEA Season 59 NA Finals",date:"Dec 20, 2026",maps:"Dust2 13–8 · Inferno 13–5",url:"https://www.hltv.org/matches/2401403/marsborne-vs-farmville-esea-season-59-north-america-finals"});
const confirmedEvents=[{name:"fl0m Mythical LAN Las Vegas 2027",when:"Apr 30 – May 2, 2027",place:"Las Vegas, Nevada · $50,000 prize pool",url:"https://bo3.gg/news/fl0m-raises-prize-pool-to-50000-for-mythical-lan-las-vegas-2027-with-a-share-going-to-the-clubs"}];
const spotlights={liquid:{name:"malbsMd",stats:"41 K · 22 D · 107 ADR",event:"iBUYPOWER Masters FML final · Sep 27, 2026",url:champions[0].url},m80:{name:"Swisher",stats:"33 K · 18 D · 111 ADR",event:"Mythical LAN final · Jan 12, 2026",url:"https://bo3.gg/news/m80-won-the-fl0ms-mythical-lan-2026-championship-title"}};
function route(){
 const hash=location.hash.slice(1).split('?')[0]||'home';
 const name=['home','rankings','players','teams','matches','tournaments','community'].includes(hash)?hash:'home';
 document.querySelectorAll('[data-page]').forEach(page=>page.hidden=page.dataset.page!==name);
 document.querySelectorAll('[data-nav]').forEach(link=>{const active=link.dataset.nav===name;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
 if(name==='teams')renderTeams();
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
 Stewie2K:{src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Team_Liquid_IEM_Sydney_2019_%2847926487903%29_-_Stewie2K.jpg/500px-Team_Liquid_IEM_Sydney_2019_%2847926487903%29_-_Stewie2K.jpg',credit:'https://commons.wikimedia.org/wiki/File:Team_Liquid_IEM_Sydney_2019_(47926487903)_-_Stewie2K.jpg'}
};
function rosterSlots(t){
 return Array.from({length:5},(_,i)=>{const n=t.roster[i],p=photos[n];return '<div class="roster-slot">'+(n?'<button class="roster-player" data-player="'+esc(n)+'" title="Search FACEIT profile for '+esc(n)+'">':'<div class="roster-player vacant">')+'<span class="portrait" aria-hidden="true">'+(p?'<img class="roster-photo" loading="lazy" src="'+esc(p.src)+'" alt="" onerror="this.remove()">':'')+'</span><span>'+esc(n||'Unlisted')+'</span>'+(n?'</button>':'</div>')+(n?'<div class="roster-profile-links">'+external(wikiSearch(n),'Liquipedia')+(p?external(p.credit,'Photo'):'')+'</div>':'')+'</div>';}).join('');
}
function rosterRankings(rows){
 const counts=Object.fromEntries(rows.map(t=>[t.team,rows.filter(x=>x.team===t.team).length]));
 return '<div class="roster-rankings">'+rows.map(t=>'<article class="roster-rank-card"><div class="roster-rank-head"><div class="roster-rank-no '+(t.rank<=3?'top':'')+'">#'+t.rank+'</div><button class="text-button roster-team-title" data-team="'+esc(t.id||t.team)+'">'+teamIcon(t.team,true)+'<span><strong>'+esc(t.team==='Voca'?'Team Voca':t.team)+'</strong><small>Americas #'+t.americasRank+' · Global #'+t.globalRank+(counts[t.team]>1?' · Distinct Valve roster':'')+'</small></span></button><div class="roster-points"><b>'+fmt(t.points)+'</b><small>VRS points</small></div></div><div class="roster-five">'+rosterSlots(t)+'</div></article>').join('')+'</div>';
}

function tableVrs(rows,compact){
 return '<table class="rank-table"><thead><tr><th scope="col">NA #</th><th scope="col">Team</th>'+(compact?'':'<th scope="col">Americas #</th><th scope="col">Global #</th>')+'<th scope="col">VRS points</th></tr></thead><tbody>'+rows.map(t=>'<tr><td><span class="rank-num '+(t.rank<=3?'top':'')+'">#'+t.rank+'</span></td><td><button class="text-button team-name" data-team="'+esc(t.id||t.team)+'">'+teamIcon(t.team)+esc(t.team==='Voca'?'Team Voca':t.team)+'</button></td>'+(compact?'':'<td>'+fmt(t.americasRank)+'</td><td>'+fmt(t.globalRank)+'</td>')+'<td class="points-value">'+fmt(t.points)+'</td></tr>').join('')+'</tbody></table>';
}
function tableElo(rows,compact){
 if(!rows.length)return '<div class="status-empty">No eligible account-country results returned for this filter.</div>';
 return '<table class="rank-table"><thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">Country</th>'+(compact?'':'<th scope="col">Level</th>')+'<th scope="col">ELO</th></tr></thead><tbody>'+rows.map(p=>'<tr><td><span class="rank-num '+(p.rank<=3?'top':'')+'">'+p.rank+'</span></td><td><button class="player-button" data-player="'+esc(p.nickname)+'">'+esc(p.nickname)+'</button></td><td class="country-flag">'+esc(flag[p.country]||p.country)+'</td>'+(compact?'':'<td><span class="level">'+esc(p.level??'—')+'</span></td>')+'<td class="elo-value">'+fmt(p.elo)+'</td></tr>').join('')+'</tbody></table>';
}
async function loadVrs(){
 try{vrsData=await get('/api/vrs?snapshot=2026-12-07-expanded');if(!vrsData?.teams)throw Error('Invalid VRS data');}
 catch{try{vrsData=await get('/data/vrs.json?snapshot=2026-12-07-expanded')}catch{message($('homeVrs'),'VRS snapshot unavailable.');message($('fullVrs'),'VRS snapshot unavailable.');return}}
 const date=vrsData.date;
 $('homeVrsDate').textContent='Valve snapshot · '+date;$('vrsDate').textContent='Valve · '+date+' · '+vrsData.teams.length+' eligible rosters · lowest published NA points: '+Math.min(...vrsData.teams.map(t=>t.points));$('vrsSource').href=vrsData.source;
 $('homeVrs').innerHTML=tableVrs(vrsData.teams.slice(0,6),true);$('fullVrs').innerHTML=rosterRankings(vrsData.teams.filter(t=>t.points>=1))+(vrsData.review?.length?'<details class="eligibility-review"><summary>Regional eligibility review ('+vrsData.review.length+')</summary>'+vrsData.review.map(t=>'<p><b>'+esc(t.team)+'</b> · '+fmt(t.points)+' official VRS points · '+esc(t.reason)+' '+external(t.details,'Valve details')+'</p>').join('')+'</details>':'');
 renderTeams();
}
async function loadElo(country='ALL'){
 const request=++rankRequest;message($('fullElo'),'Fetching FACEIT rankings…');
 if(country==='ALL')message($('homeElo'),'Fetching FACEIT rankings…');
 try{const data=await get('/api/faceit/rankings?country='+encodeURIComponent(country));if(request!==rankRequest)return;eloData=data;$('fullElo').innerHTML=tableElo(data.items||[],false);
 $('eloUpdated').textContent='FACEIT Data API · '+new Date(data.fetchedAt).toLocaleString();
 if(country==='ALL')$('homeElo').innerHTML=tableElo(data.items.slice(0,7),true);
 }catch(e){if(request!==rankRequest)return;message($('fullElo'),'Could not load live leaderboard. '+e.message);if(country==='ALL')message($('homeElo'),'FACEIT leaderboard temporarily unavailable.')}
}
$('countryFilter').onchange=()=>loadElo($('countryFilter').value);
function renderTeams(){
 if(!vrsData)return;
 const page=$('teamCards'),detail=$('teamDetail'),term=$('teamSearch').value.trim().toLowerCase();
 const selected=new URLSearchParams(location.search).get('team');
 const team=vrsData.teams.find(t=>t.id===selected||t.team===selected);
 if(team&&!term){
  const t=team,sp=spotlights[t.team.toLowerCase()],total=t.matchCount||0,winRate=total?Math.round(t.wins/total*100)+'%':'—';
  detail.hidden=false;page.hidden=true;
  detail.innerHTML='<article class="surface"><div class="surface-header"><button class="btn secondary" data-back-teams>← All teams</button><span class="muted">Valve snapshot '+esc(vrsData.date)+'</span></div><div class="team-detail-inside"><div class="team-header">'+teamIcon(t.team,true)+'<div><h2>'+esc(t.team==='Voca'?'Team Voca':t.team)+'</h2><div class="muted">North American competitive roster · VRS Americas #'+t.americasRank+'</div></div></div><div class="team-kpis">'+[['VRS points',fmt(t.points)],['Recorded matches',fmt(total)],['Wins / losses',t.wins+' / '+t.losses],['Win rate',winRate]].map(([k,v])=>'<div class="stat"><b>'+esc(v)+'</b><small>'+esc(k)+'</small></div>').join('')+'</div><h3>Snapshot roster</h3><div class="roster-five">'+rosterSlots(t)+'</div><div class="links">'+external('https://liquipedia.net/counterstrike/'+(teamWiki[t.team]||'Special:Search?search='+encodeURIComponent(t.team)),'Liquipedia team ↗')+external(t.details,'Official Valve match history ↗')+external('https://www.hltv.org/search?query='+encodeURIComponent(t.team),'Search HLTV ↗')+'</div>'+(sp?'<div class="profile-match"><b>Professional match spotlight · '+esc(sp.name)+'</b><p>'+esc(sp.stats)+'</p><span class="muted">'+esc(sp.event)+' · '+external(sp.url,'Bo3.gg source ↗')+'</span></div>':'')+'<h3 class="subheading">Recent matches in Valve ranking model</h3><div class="table-scroll"><table class="rank-table"><thead><tr><th>Date</th><th>Opponent</th><th>Result</th></tr></thead><tbody>'+t.recent.map(m=>'<tr><td>'+esc(m.date)+'</td><td>'+esc(m.opponent)+'</td><td class="'+(m.result==='W'?'win':'loss')+'">'+(m.result==='W'?'WIN':'LOSS')+'</td></tr>').join('')+'</tbody></table></div><p class="source-note">Professional/team performance shown only for matches listed in the official Valve ranking model as of '+esc(vrsData.date)+'. It is not a complete career record; FACEIT profiles and individual HLTV ratings remain separate.</p></div></article>';
  return;
 }
 detail.hidden=true;page.hidden=false;const filtered=vrsData.teams.filter(t=>t.team.toLowerCase().includes(term)||t.team==='Voca'&&'team voca'.includes(term));
 page.innerHTML=filtered.map(t=>'<article class="team-card"><div class="team-top">'+teamIcon(t.team,true)+'<div><h3>'+esc(t.team==='Voca'?'Team Voca':t.team)+'</h3><span class="muted">NA #'+t.rank+' · '+fmt(t.points)+' VRS</span></div></div><div class="roster-five team-card-roster">'+rosterSlots(t)+'</div><p><span class="win">'+t.wins+' W</span> / <span class="loss">'+t.losses+' L</span> · Valve-listed matches</p><button class="btn secondary" data-team="'+esc(t.id||t.team)+'">View team profile <span>→</span></button></article>').join('')||'<div class="status-empty">No team matches your search.</div>';
}
$('teamSearch').oninput=renderTeams;
function backTeams(){const url=new URL(location.href);url.searchParams.delete('team');history.pushState(null,'',url);$('teamSearch').value='';renderTeams();}
const statusBadge=state=>'<span class="event-status '+esc(state)+'">'+esc(state==='upcoming'?'UPCOMING':state==='live'?'LIVE':state==='final'?'FINAL':'PENDING')+'</span>';

const mapThemes={mirage:'sand',dust2:'sand','dust ii':'sand','dust 2':'sand',inferno:'brick',anubis:'gold',ancient:'forest',nuke:'steel',vertigo:'steel',train:'steel',overpass:'forest',cache:'forest'};
function mapCards(m,ticker){
 const maps=m.maps||[];
 if(!maps.length)return '<div class="map-pending">'+(m.state==='upcoming'?'Map TBD':m.state==='live'?'Live map / round score not published':'Map round scores not supplied')+'</div>';
 return '<div class="map-strip '+(ticker?'compact':'')+'">'+maps.map(map=>{
  const title=String(map.name).replace(/^de_/i,'').replace(/^./,c=>c.toUpperCase());
  return '<div class="map-tile theme-'+(mapThemes[title.toLowerCase()]||'steel')+'"><span>'+esc(title)+'</span><b>'+esc(map.scores[0])+'–'+esc(map.scores[1])+'</b><small>'+esc(m.archived||m.state==='final'?'Map final':'Reported map score')+'</small></div>';
 }).join('')+'</div>';
}
function matchCard(m,ticker=false){
 const url=cleanUrl(m.url),tag=url?'a':'div',attributes=url?' href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"':'';
 const time=m.archived?'Archived · '+m.date:m.state==='final'?'Completed':m.state==='live'?'In progress':dateText(m.scheduled);
 if(ticker)return '<'+tag+' class="ticker-card"'+attributes+'><div class="ticker-event">'+esc(m.event)+'</div><div class="match-line"><span>'+esc(m.teams[0].name)+'</span><span>'+esc(m.teams[0].score??'–')+' : '+esc(m.teams[1].score??'–')+'</span><span>'+esc(m.teams[1].name)+'</span></div><small>'+statusBadge(m.state)+' · '+esc(time)+'</small>'+mapCards(m,true)+'</'+tag+'>';
 return '<article class="event-card">'+statusBadge(m.state)+'<h3>'+esc(m.event)+'</h3>'+m.teams.map(t=>'<div class="event-match"><b>'+esc(t.name)+'</b><span>'+esc(t.score??'—')+'</span></div>').join('')+'<small class="muted">Series score · maps won</small>'+mapCards(m,false)+'<p>'+esc(time)+(m.format?' · BO'+esc(m.format):'')+'</p>'+(url?external(url,m.archived?'Verified result ↗':'Match room ↗'):'')+'</article>';
}
function archivedMatches(){
 return [...champions].sort((a,b)=>new Date(b.date)-new Date(a.date)).map((c,i)=>{const scores=c.score.split('–').map(Number);const maps=(c.maps.match(/([A-Za-z0-9]+(?: II)?) (\d+)–(\d+)/g)||[]).map(s=>{const [,name,a,b]=s.match(/^(.+) (\d+)–(\d+)$/);return {name,scores:[Number(a),Number(b)]}});return {id:'archived-'+i,event:c.event,date:c.date,archived:true,state:'final',url:c.url,teams:[{name:c.name,score:scores[0]},{name:c.opponent,score:scores[1]}],maps};});
}
function renderMatches(){
 const liveList=fixtures?.matches||[],list=[...liveList.filter(m=>m.state!=='final'),...archivedMatches(),...liveList.filter(m=>m.state==='final')];
 const filtered=matchFilter==='all'?list:list.filter(m=>m.state===matchFilter);
 $('matchFeed').innerHTML=filtered.length?filtered.map(m=>matchCard(m)).join(''):'<div class="status-empty">No '+(matchFilter==='all'?'verified':matchFilter)+' matches returned by the selected FACEIT event feed.</div>';
 const upcoming=liveList.filter(m=>m.state==='live'||m.state==='upcoming');
 $('tickerCards').innerHTML=(upcoming.length?upcoming.slice(0,12):list.filter(m=>m.state==='final').slice(0,8)).map(m=>matchCard(m,true)).join('');
 $('matchSource').textContent='FACEIT Data API · selected competitive NA events · '+(fixtures?.fetchedAt?new Date(fixtures.fetchedAt).toLocaleString():'Live feed unavailable')+'. '+(fixtures?.partial?'Some event requests failed; coverage is partial. ':'')+(upcoming.length?'Live and upcoming fixtures refresh automatically. ':'No live/upcoming fixtures in this feed; ticker shows completed results. ')+'Series scores are maps won; separate map cards show reported MR12 round totals when available. In-map score availability depends on the provider.';
}
function renderEvents(){
 const upcoming=confirmedEvents.map(e=>'<article class="event-card">'+statusBadge('upcoming')+'<h3>'+esc(e.name)+'</h3><p>'+esc(e.when)+'</p><p>'+esc(e.place)+'</p>'+external(e.url,'Event announcement ↗')+'</article>');
 const feed=(fixtures?.events||[]).filter(e=>!/FINISHED|COMPLETED|CANCELLED|PAST/i.test(e.status||'')).map(e=>'<article class="event-card">'+statusBadge('pending')+'<h3>'+esc(e.name)+'</h3><p>'+esc(e.status)+' · '+(e.start?esc(dateText(e.start)):'Date TBD')+'</p><p>FACEIT NA event</p>'+external('https://www.faceit.com/en/championship/'+encodeURIComponent(e.id),'Competition page ↗')+'</article>');
 $('homeEvents').innerHTML=[...upcoming,...feed].slice(0,3).join('');$('allEvents').innerHTML=[...upcoming,...feed].join('');
 $('champions').innerHTML=[...champions].sort((a,b)=>new Date(b.date)-new Date(a.date)).map(c=>'<article class="event-card champion-card">'+statusBadge('final')+'<h3>🏆 '+esc(c.name)+'</h3><div class="event-match"><b>vs '+esc(c.opponent)+'</b><span>'+esc(c.score)+'</span></div><p>'+esc(c.event)+'</p><p>'+esc(c.date)+' · '+esc(c.maps)+'</p>'+external(c.url,'Verified result ↗')+'</article>').join('');
}
async function loadFixtures(){
 $('refreshFixtures').disabled=true;try{fixtures=await get('/api/faceit/fixtures?feed=competitive-v2');renderMatches();renderEvents();}
 catch(e){fixtures=null;renderMatches();renderEvents();}
 finally{$('refreshFixtures').disabled=false}
}
$('refreshFixtures').onclick=loadFixtures;
$('tickerPrev').onclick=()=> $('tickerCards').scrollBy({left:-460,behavior:'smooth'});
$('tickerNext').onclick=()=> $('tickerCards').scrollBy({left:460,behavior:'smooth'});
document.querySelectorAll('[data-match-filter]').forEach(b=>b.onclick=()=>{matchFilter=b.dataset.matchFilter;document.querySelectorAll('[data-match-filter]').forEach(x=>x.classList.toggle('active',x===b));renderMatches();});
document.addEventListener('click',e=>{const t=e.target.closest('[data-team],[data-player],[data-back-teams]');if(!t)return;if(t.hasAttribute('data-back-teams'))backTeams();else if(t.dataset.team)goTeam(t.dataset.team);else if(t.dataset.player)goPlayer(t.dataset.player);});
window.addEventListener('popstate',route);
renderEvents();route();loadVrs();loadElo();loadFixtures();

let secondsSinceFixture=0;setInterval(()=>{secondsSinceFixture+=15;const fast=fixtures?.matches?.some(m=>m.state==='live');if(!document.hidden&&!$('refreshFixtures').disabled&&secondsSinceFixture>=(fast?30:180)){secondsSinceFixture=0;loadFixtures();}},15000);
