

const faceitForm=document.getElementById('faceitForm');
const nicknameInput=document.getElementById('nickname');
const searchButton=document.getElementById('searchButton');
const statusBox=document.getElementById('profileStatus');
const resultBox=document.getElementById('faceitResult');
let activeRequest=null;
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function present(value){return value!==null&&value!==undefined&&String(value).trim()!=='';}
function pick(stats,...keys){for(const key of keys){if(present(stats?.[key]))return stats[key];}return null;}
function display(value,kind='number'){
 if(!present(value))return '—';
 const raw=String(value).trim();
 const n=Number(raw.replace(/,/g,'').replace(/%$/,''));
 if(!Number.isFinite(n))return '—';
 const formatted=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
 return kind==='percent'?formatted+'%':formatted;
}
function countryName(code){
 const upper=String(code||'').toUpperCase();
 if(!/^[A-Z]{2}$/.test(upper))return 'Country not listed';
 try{return new Intl.DisplayNames(['en'],{type:'region'}).of(upper)||upper;}catch{return upper;}
}
function safeImage(value){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}
}
function mapSegments(stats){
 return (Array.isArray(stats?.segments)?stats.segments:[]).filter(x=>x&&String(x.type||'').toLowerCase()==='map'&&x.stats&&present(x.label)).map(x=>({label:String(x.label),mode:present(x.mode)?String(x.mode):'Unspecified mode',stats:x.stats}));
}
function mapLabel(label){const cleaned=label.replace(/^de_/i,'').replace(/_/g,' ');return cleaned.charAt(0).toUpperCase()+cleaned.slice(1);}
function countMatches(row){return Number(String(pick(row.stats,'Matches')??'').replace(/,/g,''))||0;}
function renderMaps(segments,mode){
 const rows=segments.filter(x=>x.mode===mode).sort((a,b)=>countMatches(b)-countMatches(a)||a.label.localeCompare(b.label));
 if(!rows.length)return '<p class="muted">No map statistics were returned for this mode.</p>';
 return '<div class="table-scroll" tabindex="0" role="region" aria-label="FACEIT map statistics"><table class="map-table"><thead><tr><th scope="col">Map</th><th scope="col">Matches</th><th scope="col">Win rate</th><th scope="col">Avg K/D</th><th scope="col">Avg ADR</th><th scope="col">Avg HS%</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+escapeHtml(mapLabel(x.label))+'</td><td>'+display(pick(x.stats,'Matches'))+'</td><td>'+display(pick(x.stats,'Win Rate %'),'percent')+'</td><td>'+display(pick(x.stats,'Average K/D Ratio'))+'</td><td>'+display(pick(x.stats,'Average ADR','ADR'))+'</td><td>'+display(pick(x.stats,'Average Headshots %','Headshots %'),'percent')+'</td></tr>').join('')+'</tbody></table></div>';
}
function analyticsFields(stats){
 return Object.entries(stats||{}).filter(([k,v])=>v!=null&&['string','number','boolean'].includes(typeof v)&&String(v).length<=180);
}
function analyticsGrid(stats){
 const rows=analyticsFields(stats);
 return rows.length?'<div class="league-kv">'+rows.map(([k,v])=>'<div><span>'+escapeHtml(k)+'</span><b>'+escapeHtml(String(v))+'</b></div>').join('')+'</div>':'<p class="muted">No additional statistics were returned.</p>';
}
function advancedMaps(segments,mode){
 const rows=segments.filter(x=>x.mode===mode).sort((a,b)=>countMatches(b)-countMatches(a));
 return '<div class="profile-detailed-maps">'+rows.map(x=>'<details class="league-all-details"><summary>'+escapeHtml(mapLabel(x.label))+' · '+countMatches(x)+' matches — all published statistics</summary>'+analyticsGrid(x.stats)+'</details>').join('')+'</div>';
}
function recentProfileAnalytics(data){
 const history=new Map((data.history||[]).map(x=>[x.match_id,x])),rows=(data.recentStats||[]).map(x=>x.stats||{}).filter(s=>present(s['Match Id']||s['Match ID']||s.match_id)).map(s=>({s,id:s['Match Id']||s['Match ID']||s.match_id})).filter(x=>history.has(x.id));
 const columns=[['K-D',s=>display(pick(s,'Kills'))+'–'+display(pick(s,'Deaths'))],['K/D',s=>display(pick(s,'K/D Ratio'))],['ADR',s=>display(pick(s,'ADR'))],['HS%',s=>display(pick(s,'Headshots %'),'percent')],['First kills',s=>display(pick(s,'First Kills'))],['Sniper kills',s=>display(pick(s,'Sniper Kills','AWP Kills'))],['Utility',s=>display(pick(s,'Utility Damage'))],['Rating',s=>display(pick(s,'FACEIT Rating','Rating'))]];
 return '<div class="map-section"><div class="map-heading"><div><h3>Recent FACEIT match statistics</h3><span class="muted">Latest published NA match records matched by FACEIT match ID</span></div></div>'+(rows.length?'<div class="table-scroll"><table class="rank-table profile-history-table"><thead><tr><th>Match / map</th>'+columns.map(([k])=>'<th>'+escapeHtml(k)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(({s,id},i)=>{const m=history.get(id),name=pick(s,'Map')||'Map',valid=/^(?:\d+-)?[0-9a-f-]{36}$/i.test(id),event=m.competition_name||'FACEIT match';return '<tr><td>'+(valid?'<a href="#matchroom?id='+escapeHtml(id)+'">':'<span>')+escapeHtml(mapLabel(String(name)))+' · '+escapeHtml(event)+(valid?'</a>':'</span>')+'</td>'+columns.map(([,fn])=>'<td>'+escapeHtml(fn(s))+'</td>').join('')+'</tr><tr><td colspan="'+(columns.length+1)+'"><details class="league-all-details"><summary>Full match analytics</summary>'+analyticsGrid(s)+'</details></td></tr>'}).join('')+'</tbody></table></div>':'<p class="muted">No recent NA player-stat records could be matched to a verified history match. Lifetime statistics remain available.</p>')+'</div>';
}
async function profileLeagueContext(data,nick,target){
 const history=(data.history||[]).filter(m=>/esea|advanced|intermediate|\bmain\b|\bopen\b/i.test(m.competition_name||'')).sort((a,b)=>(b.finished_at||b.started_at||0)-(a.finished_at||a.started_at||0));
 const id=data.player?.player_id;const records=[];
 for(const m of history){const event=m.competition_name||'';const division=event.match(/\b(advanced|intermediate|main|open(?:\s*[1-9]\d*)?|challenger)\b/i)?.[0];if(!division)continue;const team=Object.values(m.teams||{}).find(t=>(t.players||t.roster||[]).some(p=>p.player_id===id||String(p.nickname||'').toLowerCase()===nick.toLowerCase()));records.push({division,team:team?.nickname||team?.name||null,event});}
 let snapshot=[];try{const response=await fetch('/data/league-snapshots.json');if(response.ok){const j=await response.json();snapshot=Object.entries(j.statistics||{}).filter(([d,v])=>v.rows?.some(a=>String(a[0]).toLowerCase()===nick.toLowerCase())).map(([d])=>({advanced:'Advanced',main:'Main',intermediate:'Intermediate',open9:'Open 9',open1:'Open 1'}[d]||d));}}catch{}
 if(!target.isConnected)return;const recent=records[0];const team=recent?.team;const division=recent?.division||snapshot.join(' / ');target.innerHTML='<div class="stats"><div class="stat"><b>'+escapeHtml(team||'Not verified')+'</b><small>Latest recorded league team</small></div><div class="stat"><b>'+escapeHtml(division||'Not verified')+'</b><small>ESEA division</small></div></div><p class="muted">'+escapeHtml(recent?'Latest matching FACEIT history: '+recent.event+'. Current roster membership is not guaranteed.':snapshot.length?'Season 59 published statistics; current roster and team not verified.':'No matching league participation in available history or published snapshot.')+'</p>';
}
function renderProfile(data,requested){
 const p=data?.player;
 if(!p||!present(p.nickname))throw new Error('FACEIT returned an incomplete player record.');
 const game=p.games?.cs2;
 if(!game)throw new Error('This account does not have a CS2 profile on FACEIT.');
 const nick=String(p.nickname||requested), country=String(p.country||'').toUpperCase();
 const stats=data.stats?.lifetime||{};
 const image=safeImage(p.avatar);
 const segments=mapSegments(data.stats);
 const modes=[...new Set(segments.map(x=>x.mode))].sort((a,b)=>a.localeCompare(b));
 const mode=modes.find(x=>x.toLowerCase()==='5v5')||modes[0];
 const inNA=['CA','US','MX'].includes(country);
 const fields=[
 ['Matches',pick(stats,'Matches')],['Win rate',pick(stats,'Win Rate %'),'percent'],['Average K/D',pick(stats,'Average K/D Ratio')],['Average HS%',pick(stats,'Average Headshots %','Total Headshots %'),'percent'],
 ['Wins',pick(stats,'Wins')],['Average ADR',pick(stats,'Average ADR','ADR')],['Average K/R',pick(stats,'Average K/R Ratio')],['Longest win streak',pick(stats,'Longest Win Streak')]
 ];
 const stamp=new Date(data.fetched_at||'');
 const updated=Number.isFinite(stamp.getTime())?stamp.toLocaleString():'Time not provided';
 const profileLink='https://www.faceit.com/en/players/'+encodeURIComponent(nick);
 const hltvLink='https://www.hltv.org/search?query='+encodeURIComponent(nick); const wikiLink='https://liquipedia.net/counterstrike/Special:Search?search='+encodeURIComponent(nick);
 resultBox.innerHTML='<article class="profile-card"><div class="profile-head"><div class="avatar">'+(image?'<img src="'+escapeHtml(image)+'" alt="" width="76" height="76" referrerpolicy="no-referrer">':escapeHtml(nick.slice(0,2).toUpperCase()))+'</div><div class="profile-identity"><div class="profile-meta"><span class="pill live-pill">FACEIT API</span><span class="pill">CS2 · LEVEL '+display(game.skill_level)+'</span></div><h3>'+escapeHtml(nick)+'</h3><div class="muted">'+(/^[A-Z]{2}$/.test(country)?'<img class="flag-image" src="https://flagcdn.com/w40/'+escapeHtml(country.toLowerCase())+'.png" alt="" onerror="this.remove()"> ':'')+escapeHtml(countryName(country))+(present(game.region)?' · FACEIT region: '+escapeHtml(game.region):'')+'</div></div><div class="elo-block"><b>'+display(game.faceit_elo)+'</b><small>FACEIT ELO</small></div></div><div class="profile-body"><p class="profile-note"><strong>NACS regional eligibility: not verified.</strong> '+(inNA?'FACEIT lists a Canadian, US or Mexican country code.':'FACEIT does not list a Canada, United States or Mexico country code.')+' Residence and active team eligibility require independent verification; a country code alone is not proof. This lookup does not add the player to NA rankings.</p><h3>Lifetime matchmaking statistics</h3><div class="muted">FACEIT CS2 statistics; separate from official professional match ratings.</div>'+(data.stats?'<div class="stats">'+fields.map(([label,value,kind])=>'<div class="stat"><b>'+display(value,kind)+'</b><small>'+escapeHtml(label)+'</small></div>').join('')+'</div><details class="league-all-details"><summary>All published lifetime FACEIT statistics</summary>'+analyticsGrid(stats)+'</details>':'<p class="profile-error">FACEIT returned the player profile, but lifetime statistics are temporarily unavailable.</p>')+'<div class="map-section"><div class="map-heading"><div><h3>Map performance</h3><div class="muted">Lifetime stats by FACEIT mode</div></div>'+(modes.length?'<label class="muted">Mode <select id="mapMode" aria-label="Map statistics mode">'+modes.map(x=>'<option value="'+escapeHtml(x)+'"'+(x===mode?' selected':'')+'>'+escapeHtml(x)+'</option>').join('')+'</select></label>':'')+'</div><div id="mapTable">'+(modes.length?renderMaps(segments,mode)+advancedMaps(segments,mode):'<p class="muted">No map statistics available for this player.</p>')+'</div></div>'+recentProfileAnalytics(data)+'<div class="map-section"><h3>Professional profile</h3><div class="muted">HLTV identity and match statistics have not been verified by NACS. Search using the nickname to find a possible match.</div><div class="links"><a class="btn primary" href="'+escapeHtml(profileLink)+'" target="_blank" rel="noopener noreferrer">Open FACEIT profile ↗</a><a class="btn" href="'+escapeHtml(hltvLink)+'" target="_blank" rel="noopener noreferrer">Search HLTV ↗</a><a class="btn" href="'+escapeHtml(wikiLink)+'" target="_blank" rel="noopener noreferrer">Search Liquipedia ↗</a></div></div><div class="source-line">Source: FACEIT Data API · Retrieved '+escapeHtml(updated)+' · — indicates data not supplied.</div></div></article>';
 const leagueContext=document.createElement('section');leagueContext.className='map-section';leagueContext.innerHTML='<h3>Team &amp; division</h3><div class="profile-league-context">Checking league records…</div>';resultBox.querySelector('.profile-body').prepend(leagueContext);profileLeagueContext(data,nick,leagueContext.querySelector('.profile-league-context'));
 const avatar=resultBox.querySelector('.avatar img');
 if(avatar)avatar.addEventListener('error',()=>{avatar.parentElement.textContent=nick.slice(0,2).toUpperCase();},{once:true});
 const selector=document.getElementById('mapMode');
 if(selector)selector.addEventListener('change',()=>{document.getElementById('mapTable').innerHTML=renderMaps(segments,selector.value)+advancedMaps(segments,selector.value);});
 return nick;
}
async function lookupPlayer(nickname,{updateUrl=true}={}){
 const nick=String(nickname||'').trim();
 if(!nick||nick.length>32){statusBox.textContent='Enter a FACEIT nickname between 1 and 32 characters.';return;}
 if(activeRequest)activeRequest.abort();
 const request=new AbortController();activeRequest=request;
 nicknameInput.value=nick;searchButton.disabled=true;searchButton.textContent='Searching…';statusBox.textContent='Fetching FACEIT data for '+nick+'…';resultBox.innerHTML='';
 try{
  const response=await fetch('/api/faceit/player?nickname='+encodeURIComponent(nick),{signal:request.signal,headers:{Accept:'application/json'}});
  const data=await response.json().catch(()=>null);
  if(activeRequest!==request)return;
  if(response.status===404)throw new Error('Player not found.'+(data?.suggestions?.length?' Similar nicknames: '+data.suggestions.join(', '):' Check the FACEIT nickname. Capitalization is ignored.'));
  if(response.status===429)throw new Error('FACEIT is rate limiting requests. Try again shortly.');
  if(!response.ok||!data)throw new Error('FACEIT is temporarily unavailable. Please try again later.');
  const actualNick=renderProfile(data,nick);
  nicknameInput.value=actualNick;
  statusBox.textContent='Found '+actualNick+'. Statistics retrieved from FACEIT.';
  if(updateUrl){const url=new URL(window.location.href);url.searchParams.set('player',actualNick);url.hash='players';history.replaceState(null,'',url);}
 }catch(error){
  if(error.name==='AbortError'||activeRequest!==request)return;
  statusBox.textContent='Player lookup unsuccessful.';
  resultBox.innerHTML='<div class="profile-error" role="alert">'+escapeHtml(error.message||'Unable to load this player.')+'</div>';
 }finally{if(activeRequest===request){activeRequest=null;searchButton.disabled=false;searchButton.textContent='Find player';}}
}
faceitForm.addEventListener('submit',event=>{event.preventDefault();lookupPlayer(nicknameInput.value);});
const initialPlayer=new URLSearchParams(window.location.search).get('player');
if(initialPlayer){lookupPlayer(initialPlayer,{updateUrl:false});}
