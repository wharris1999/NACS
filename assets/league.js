'use strict';
(()=>{
 const names={advanced:'Advanced',main:'Main',intermediate:'Intermediate',open9:'Open 9–10',open1:'Open 1–8'};
 const leagueRoot='https://www.faceit.com/en/cs2/league/ESEA%20League/a14b8616-45b9-4581-8637-4dfd0b5f6af8/';
 const leagueRegions=['CA','US','MX'];
 const pages=[...document.querySelectorAll('[data-league-mode]')];
 const state=new Map(pages.map(el=>[el,el.dataset.leagueMode==='statistics'?{sort:2,desc:true}:{sort:0,desc:false}]));
 let archive=null,loadError=false;const matchSamples=new Map(),samplePending=new Set();
 const ready=fetch('/data/league-snapshots.json?v=20261222i',{headers:{Accept:'application/json'}}).then(r=>{if(!r.ok)throw Error('Could not load league snapshots');return r.json()}).then(d=>{archive=d;pages.forEach(render)}).catch(()=>{loadError=true;pages.forEach(render)});
 const teamHeaders=['#','Team','Country','Matches','Won','Lost','+/−','Points'];
 const playerHeaders=['#','Player','Rating','Country','Kills','Assists','Deaths','K/D','3K','4K','5K','HS%','Rounds','ADR','K/R','Matches'];
 const field=(el,n)=>el.querySelector('[data-league-'+n+']');
 const flag=code=>{let c=String(code||'').toUpperCase();return /^[A-Z]{2}$/.test(c)?'<span class="league-country" title="FACEIT account flag: '+esc(c)+'"><img src="https://flagcdn.com/w40/'+c.toLowerCase()+'.png" alt="" loading="lazy" onerror="this.remove()">'+esc(c)+'</span>':'—'};
 const sourceFor=(season,division,phase,stats)=>{
   let destination=leagueRoot+(archive?.seasons?.[season]||'')+'/'+(stats?'stats':'standings');
   if(!archive?.seasons?.[season])return leagueRoot;
   if(season==='59'&&phase==='regular'&&archive.sources[division]){
    const [div,stage,conference]=archive.sources[division];destination+='?'+new URLSearchParams({conference,division:div,region:'422d07b7-5bd7-4a63-8aec-23d7d9335a36',stage});
   }
   return destination;
 };
 const numeric=(v,dec)=>v==null?'—':Number(v).toFixed(dec);
 function teamRow(a,i){
  let [name,c,w,l,p]=a;
  return {name,c,values:[i+1,name,c,w+l,w,l,w-l,p],cells:[''+(i+1),'<span class="league-name">'+teamIcon(name)+esc(name)+'</span>',flag(c),w+l,'<span class="league-win">'+w+'</span>','<span class="league-loss">'+l+'</span>',(w-l>0?'+':'')+(w-l),p]};
 }
 // NACS rating uses the full imported phase totals instead of sampling recent games.
 // Baselines are explicitly NACS-defined, not FACEIT's or HLTV's proprietary metric.
 function nacsRating(a){const [,,,k,,d,,,,,r,adr]=a;const v=[k,d,r,adr];if(v.some(x=>x==null||x===''||!Number.isFinite(Number(x))))return null;
  const kills=Number(k),deaths=Number(d),rounds=Number(r),damage=Number(adr);if(rounds<=0||kills<0||deaths<0||deaths>rounds||damage<0)return null;
  return .50*(kills/rounds/.70)+.30*(damage/80)+.20*((1-deaths/rounds)/.30);
 }
 function publishedRating(a){const v=a[15];return v==null||v===''||!Number.isFinite(Number(v))?null:Number(v)}
 function ratingFor(a,mode){return mode==='faceit'?publishedRating(a):nacsRating(a)}
 function playerRow(a,i,mode){
  let [name,c,w,k,as,ds,k3,k4,k5,hs,r,adr,kr,m,avatar,rawRating]=a, kd=ds?k/ds:null;
  const rating=ratingFor(a,mode), valid=rating!==null&&Number.isFinite(rating), rounded=valid?Number(rating.toFixed(2)):null;
  const ratingCell=valid?'<span class="rating-'+(rounded>=1.30?'good':rounded>=0.90?'neutral':'poor')+'">'+rounded.toFixed(2)+'</span>':'—';
  return {name,c,values:[i+1,name,rounded,c,k,as,ds,kd,k3,k4,k5,hs,r,adr,kr,m],cells:[i+1,'<button class="player-button league-name" data-player="'+esc(name)+'">'+accountAvatar({nickname:name,avatar})+'<span>'+esc(name)+'</span></button>',ratingCell,flag(c),k,as,ds,numeric(kd,2),k3,k4,k5,hs+'%',r,numeric(adr,1),numeric(kr,2),m]};
 }
 const sampleCategories=[['rating','FACEIT rating',2],['kills','Kills',0],['entry','First kills',0],['sniper','Sniper kills',0],['adr','Avg. map ADR',1],['kd','K/D',2],['multi3','3Ks',0],['multi4','4Ks',0],['multi5','5Ks',0],['assists','Assists',0]];
function sampleKey(season,division){return season+':'+division}
function loadSample(el,season,division){
 if(!['59','60'].includes(season)||document.body.dataset.currentPage!=='league-stats')return;
 const key=sampleKey(season,division);if(matchSamples.has(key)||samplePending.has(key))return;samplePending.add(key);
 get('/api/faceit/league-recent?'+new URLSearchParams({season,division})).then(d=>matchSamples.set(key,d)).catch(()=>matchSamples.set(key,{error:true})).finally(()=>{samplePending.delete(key);if(field(el,'season').value===season)render(el)});
}
function leaderTile(label,row,c,format){
 return '<div class="leader-tile'+(c==='rating'?' leader-rating':'')+'"><small>'+esc(label)+'</small>'+(row?'<button class="player-button league-name" data-player="'+esc(row.name)+'">'+accountAvatar({nickname:row.name,avatar:row.avatar})+'<span>'+esc(row.name)+'</span></button><strong>'+(c==='rating'?roomRating(row[c]):esc(format(row[c])))+'</strong>':'<span class="muted">Not published</span>')+'</div>';
}
function renderLeaders(el,snapshot,season,division,phase,country){
 const root=field(el,'leaders'),sample=field(el,'metrics');if(!root||!sample)return;
 const eligible=c=>country==='all'||(country==='na'?leagueRegions.includes(c):c===country);
 const mode=field(el,'rating')?.value||'nacs';const data=(snapshot?.rows||[]).filter(a=>eligible(a[1])).map(a=>({name:a[0],avatar:a[14],rating:ratingFor(a,mode),kills:a[3],assists:a[4],kd:a[5]?a[3]/a[5]:null,adr:a[11],kr:a[12],hs:a[9]}));
 const cols=[['rating',mode==='faceit'?'FACEIT rating':'NACS season rating',2],['kills','Total kills',0],['adr','ADR',1],['kd','K/D',2],['kr','Kills / round',2]];
 root.innerHTML=data.length?'<div class="leader-heading">Leaders among imported players</div>'+cols.map(([c,label,d])=>leaderTile(label,data.filter(x=>x[c]!=null&&Number.isFinite(Number(x[c]))).sort((a,b)=>b[c]-a[c])[0],c,v=>Number(v).toFixed(d))).join(''):'';
 if(!['59','60'].includes(season)){sample.innerHTML='';return}
 loadSample(el,season,division);const current=matchSamples.get(sampleKey(season,division));
 if(!current){sample.innerHTML='<p class="muted">Syncing available FACEIT matchroom statistics…</p>';return}
 if(current.error){sample.innerHTML='<p class="source-note">Matchroom sync unavailable. Imported standings remain visible.</p>';return}
 const rows=(current.players?.[phase]||[]).filter(r=>eligible(r.country)).map(r=>({...r,name:r.nickname}));
 const chosen=state.get(el).metric||'entry',stat=sampleCategories.find(x=>x[0]===chosen)||sampleCategories[2];
 const sorted=rows.filter(r=>r[stat[0]]!=null).sort((a,b)=>b[stat[0]]-a[stat[0]]);
 sample.innerHTML='<details class="sample-stats"><summary>Matchroom performance <span class="muted">· '+rows.length+' players in sampled records</span></summary><div class="sample-inner"><p class="source-note">Available matchroom records only, not full season totals. '+esc(current.counts?.withStats||0)+' matches returned map statistics. Earlier snapshots and matchroom samples are not merged into potentially incorrect totals.</p><label>Stat category <select data-metric>'+sampleCategories.map(([k,label])=>'<option value="'+k+'" '+(k===chosen?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label><div class="table-scroll">'+(sorted.length?'<table class="league-table"><thead><tr><th>#</th><th>Player</th><th>'+esc(stat[1])+'</th><th>Maps</th><th>Matches</th></tr></thead><tbody>'+sorted.slice(0,50).map((r,i)=>'<tr><td>'+(i+1)+'</td><td><button class="player-button league-name" data-player="'+esc(r.nickname)+'">'+accountAvatar(r)+esc(r.nickname)+'</button></td><td>'+(stat[0]==='rating'?roomRating(r[stat[0]]):Number(r[stat[0]]).toFixed(stat[2]))+'</td><td>'+r.maps+'</td><td>'+r.matches+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">No published values for this category in the connected sample.</p>')+'</div></div></details>';
 sample.querySelector('[data-metric]').onchange=e=>{state.get(el).metric=e.target.value;renderLeaders(el,snapshot,season,division,phase,country)};
}
function render(el){
  const stats=el.dataset.leagueMode==='statistics', season=field(el,'season').value, divisionSelect=field(el,'division').value,
  division=divisionSelect==='open'?field(el,'open').value:divisionSelect,phase=field(el,'phase').value, country=field(el,'country').value,
  q=field(el,'search').value.trim().toLowerCase(),table=field(el,'table'),notice=field(el,'notice'),meta=field(el,'meta'),source=field(el,'source');
  field(el,'open-label').hidden=divisionSelect!=='open';
  const title='Season '+season+' · '+names[division]+' · '+(phase==='regular'?'Regular season':'Playoffs');
  field(el,'title').textContent=title;source.href=sourceFor(season,division,phase,stats);source.dataset.sourceMark='faceit';
  notice.hidden=true;notice.textContent='';
  if(!archive){meta.textContent=loadError?'Data unavailable':'Loading imported FACEIT records…';table.innerHTML=loadError?'<div class="league-status-box"><h3>League archive unavailable</h3><p>Please refresh the page or open official FACEIT using the link above.</p></div>':'';return;}
  const snapshot=archive.snapshots?.[season]?.[phase]?.[el.dataset.leagueMode]?.[division]||(season==='59'&&phase==='regular'?archive[el.dataset.leagueMode]?.[division]:null);
  if(stats)renderLeaders(el,snapshot,season,division,phase,country);
  if(snapshot?.source&&/^https:\/\/www\.faceit\.com\//.test(snapshot.source))source.href=snapshot.source;
  if(!snapshot){
    meta.textContent='No imported snapshot · Official source available';
    const why=season==='60'?'Season 60 is upcoming; completed standings and player results are not available yet.':'FACEIT’s public Data API does not expose the requested team-league archive. This selection has not yet been imported into NACS. On FACEIT, choose North America and your division / stage.';
    table.innerHTML='<div class="league-status-box"><h3>'+(season==='60'?'Season upcoming':'Archive not imported')+'</h3><p>'+esc(why)+'</p><a class="btn primary" href="'+esc(source.href)+'" rel="noopener noreferrer" target="_blank">View official FACEIT '+(stats?'statistics':'standings')+' ↗</a></div>';
    return;
  }
  const mode=stats?field(el,'rating').value:'nacs';const headers=stats?playerHeaders.map((v,i)=>i===2?(mode==='faceit'?'FACEIT rating':'NACS rating'):v):teamHeaders;
  const current=state.get(el), {sort,desc}=current;
  let rows=snapshot.rows.map((a,i)=>stats?playerRow(a,i,mode):teamRow(a,i)).filter(row=>(!q||row.name.toLowerCase().includes(q))&&(country==='all'||(country==='na'?leagueRegions.includes(row.c):row.c===country)));
  rows.sort((a,b)=>{const x=a.values[sort],y=b.values[sort];if(x==null&&y!=null)return 1;if(y==null&&x!=null)return -1;const v=(typeof x==='number'&&typeof y==='number')?x-y:String(x??'').localeCompare(String(y??''),undefined,{numeric:true,sensitivity:'base'});return (desc?-v:v)||a.values[0]-b.values[0]});
  meta.textContent=rows.length+' of '+snapshot.rows.length+' imported '+(stats?'players':'teams')+' · '+snapshot.scope+' · Checked '+(snapshot.checked||archive.checked||'date unavailable')+'';
  if(!snapshot.complete){
    notice.hidden=false;notice.textContent=stats?'Partial snapshot: these are the first '+snapshot.rows.length+' rows from the published source order, not the full division player rankings. Official ratings are shown only when available in the imported data. Use the official source for all players.':'Partial snapshot: '+snapshot.rows.length+' verified teams are imported; the full table is available on FACEIT.';
  }
  if(stats&&mode==='faceit'&&snapshot.rows.every(a=>publishedRating(a)==null)){notice.hidden=false;notice.textContent+=(notice.textContent?' ':'')+'FACEIT has not published rating values in this imported table. Ratings remain unavailable rather than inferred from K/D.';}
  if(stats){
    // Rank reflects the selected metric and current filters, not an official FACEIT placement.
    rows.forEach((r,i)=>{r.cells[0]=i+1});
    if(mode==='nacs'){
      notice.hidden=false;notice.textContent='NACS season rating is calculated from each imported player’s totals for the selected season and stage: 50% kills/round (baseline 0.70), 30% ADR (80), and 20% survival rate (0.30). 1.00 is the defined baseline; this is not FACEIT or HLTV rating. '+(!snapshot.complete?'Player coverage is partial; individual totals are the published stage totals.':'');
    }
  }
  const pageSize=50,totalPages=Math.max(1,Math.ceil(rows.length/pageSize));
  const page=Math.min(totalPages-1,Math.max(0,current.page||0));current.page=page;
  const visible=rows.slice(page*pageSize,(page+1)*pageSize);
  table.innerHTML='<table class="league-table'+(stats?' league-stat-table':'')+'"><thead><tr>'+headers.map((name,idx)=>'<th scope="col"'+(sort===idx?' aria-sort="'+(desc?'descending':'ascending')+'"':'')+'><button type="button" data-sort="'+idx+'" title="Sort by '+esc(name)+'">'+esc(name)+(sort===idx?(desc?' ↓':' ↑'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+(
   visible.length?visible.map(row=>'<tr>'+row.cells.map((v,i)=>'<td'+(!stats&&i===7?' class="league-pts"':stats&&i===2?' class="lead-rating"':'')+'>'+v+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'" class="league-empty-row">No matching imported records. Try a different filter.</td></tr>')+'</tbody></table>';
  if(totalPages>1)table.insertAdjacentHTML('beforeend','<div class="league-summary" role="group" aria-label="League table pagination"><button class="btn secondary" data-page-step="-1" '+(page===0?'disabled':'')+'>Previous</button><span role="status">Page '+(page+1)+' of '+totalPages+' · '+(page*pageSize+1)+'–'+Math.min(rows.length,(page+1)*pageSize)+' of '+rows.length+'</span><button class="btn secondary" data-page-step="1" '+(page===totalPages-1?'disabled':'')+'>Next</button></div>');
 }
 window.addEventListener('hashchange',()=>{if(document.body.dataset.currentPage==='league-stats')pages.forEach(render)});
 for(const el of pages){
  for(const key of ['season','division','open','phase','country'])field(el,key).addEventListener('change',()=>{if(['season','division','open','phase'].includes(key)){state.set(el,el.dataset.leagueMode==='statistics'?{sort:2,desc:true}:{sort:0,desc:false});field(el,'search').value=''}state.get(el).page=0;render(el)});
  if(field(el,'rating'))field(el,'rating').addEventListener('change',()=>{state.set(el,{sort:2,desc:true});render(el)});
  field(el,'search').addEventListener('input',()=>{state.get(el).page=0;render(el)});
  field(el,'table').addEventListener('click',e=>{const step=e.target.closest('[data-page-step]');if(step){state.get(el).page+=Number(step.dataset.pageStep);render(el);field(el,'table').querySelector('[data-page-step]:not([disabled])')?.focus({preventScroll:true});return}let b=e.target.closest('[data-sort]');if(!b)return;let col=Number(b.dataset.sort),last=state.get(el);state.set(el,{sort:col,desc:col===last.sort?!last.desc:col>2});render(el);field(el,'table').querySelector('[data-sort="'+col+'"]')?.focus({preventScroll:true})});
 }
})();