'use strict';
(()=>{
 const names={advanced:'Advanced',main:'Main',intermediate:'Intermediate',open9:'Open 9–10',open1:'Open 1–8'};
 const leagueRoot='https://www.faceit.com/en/cs2/league/ESEA%20League/a14b8616-45b9-4581-8637-4dfd0b5f6af8/';
 const leagueRegions=['CA','US','MX'];
 const pages=[...document.querySelectorAll('[data-league-mode]')];
 const state=new Map(pages.map(el=>[el,{sort:0,desc:false}]));
 let archive=null,loadError=false;
 const ready=fetch('/data/league-snapshots.json?v=20261222i',{headers:{Accept:'application/json'}}).then(r=>{if(!r.ok)throw Error('Could not load league snapshots');return r.json()}).then(d=>{archive=d;pages.forEach(render)}).catch(()=>{loadError=true;pages.forEach(render)});
 const teamHeaders=['#','Team','Country','Matches','Won','Lost','+/−','Points'];
 const playerHeaders=['#','Player','Country','Rating','Kills','Assists','Deaths','K/D','3K','4K','5K','HS%','Rounds','ADR','K/R','Matches'];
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
 function playerRow(a,i){
  let [name,c,w,k,as,ds,k3,k4,k5,hs,r,adr,kr,m,avatar,rawRating]=a, kd=ds?k/ds:null;
  const rating=rawRating==null||rawRating===''?null:Number(rawRating), valid=rating!==null&&Number.isFinite(rating), rounded=valid?Number(rating.toFixed(2)):null;
  const ratingCell=valid?'<span class="rating-'+(rounded>=1.30?'good':rounded>=0.90?'neutral':'poor')+'">'+rounded.toFixed(2)+'</span>':'—';
  return {name,c,values:[i+1,name,c,rounded,k,as,ds,kd,k3,k4,k5,hs,r,adr,kr,m],cells:[i+1,'<button class="player-button league-name" data-player="'+esc(name)+'">'+accountAvatar({nickname:name,avatar})+'<span>'+esc(name)+'</span></button>',flag(c),ratingCell,k,as,ds,numeric(kd,2),k3,k4,k5,hs+'%',r,numeric(adr,1),numeric(kr,2),m]};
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
  if(snapshot?.source&&/^https:\/\/www\.faceit\.com\//.test(snapshot.source))source.href=snapshot.source;
  if(!snapshot){
    meta.textContent='No imported snapshot · Official source available';
    const why=season==='60'?'Season 60 is upcoming; completed standings and player results are not available yet.':'FACEIT’s public Data API does not expose the requested team-league archive. This selection has not yet been imported into NACS. On FACEIT, choose North America and your division / stage.';
    table.innerHTML='<div class="league-status-box"><h3>'+(season==='60'?'Season upcoming':'Archive not imported')+'</h3><p>'+esc(why)+'</p><a class="btn primary" href="'+esc(source.href)+'" rel="noopener noreferrer" target="_blank">View official FACEIT '+(stats?'statistics':'standings')+' ↗</a></div>';
    return;
  }
  const headers=stats?playerHeaders:teamHeaders;
  const current=state.get(el), {sort,desc}=current;
  let rows=snapshot.rows.map(stats?playerRow:teamRow).filter(row=>(!q||row.name.toLowerCase().includes(q))&&(country==='all'||(country==='na'?leagueRegions.includes(row.c):row.c===country)));
  rows.sort((a,b)=>{const x=a.values[sort],y=b.values[sort];if(x==null&&y!=null)return 1;if(y==null&&x!=null)return -1;const v=(typeof x==='number'&&typeof y==='number')?x-y:String(x??'').localeCompare(String(y??''),undefined,{numeric:true,sensitivity:'base'});return (desc?-v:v)||a.values[0]-b.values[0]});
  meta.textContent=rows.length+' of '+snapshot.rows.length+' imported '+(stats?'players':'teams')+' · '+snapshot.scope+' · Checked '+(snapshot.checked||archive.checked||'date unavailable')+'';
  if(!snapshot.complete){
    notice.hidden=false;notice.textContent=stats?'Partial snapshot: these are the first '+snapshot.rows.length+' rows from the published source order, not the full division player rankings. Official ratings are shown only when available in the imported data. Use the official source for all players.':'Partial snapshot: '+snapshot.rows.length+' verified teams are imported; the full table is available on FACEIT.';
  }
  if(stats&&snapshot.rows.every(a=>a[15]==null||a[15]===''||!Number.isFinite(Number(a[15])))){notice.hidden=false;notice.textContent+=(notice.textContent?' ':'')+'FACEIT has not published rating values in this imported table. Ratings remain unavailable rather than inferred from K/D.';}
  const pageSize=50,totalPages=Math.max(1,Math.ceil(rows.length/pageSize));
  const page=Math.min(totalPages-1,Math.max(0,current.page||0));current.page=page;
  const visible=rows.slice(page*pageSize,(page+1)*pageSize);
  table.innerHTML='<table class="league-table'+(stats?' league-stat-table':'')+'"><thead><tr>'+headers.map((name,idx)=>'<th scope="col"'+(sort===idx?' aria-sort="'+(desc?'descending':'ascending')+'"':'')+'><button type="button" data-sort="'+idx+'" title="Sort by '+esc(name)+'">'+esc(name)+(sort===idx?(desc?' ↓':' ↑'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+(
   visible.length?visible.map(row=>'<tr>'+row.cells.map((v,i)=>'<td'+(!stats&&i===7?' class="league-pts"':'')+'>'+v+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'" class="league-empty-row">No matching imported records. Try a different filter.</td></tr>')+'</tbody></table>';
  if(totalPages>1)table.insertAdjacentHTML('beforeend','<div class="league-summary" role="group" aria-label="League table pagination"><button class="btn secondary" data-page-step="-1" '+(page===0?'disabled':'')+'>Previous</button><span role="status">Page '+(page+1)+' of '+totalPages+' · '+(page*pageSize+1)+'–'+Math.min(rows.length,(page+1)*pageSize)+' of '+rows.length+'</span><button class="btn secondary" data-page-step="1" '+(page===totalPages-1?'disabled':'')+'>Next</button></div>');
 }
 for(const el of pages){
  for(const key of ['season','division','open','phase','country'])field(el,key).addEventListener('change',()=>{if(['season','division','open','phase'].includes(key)){state.set(el,{sort:0,desc:false});field(el,'search').value=''}state.get(el).page=0;render(el)});
  field(el,'search').addEventListener('input',()=>{state.get(el).page=0;render(el)});
  field(el,'table').addEventListener('click',e=>{const step=e.target.closest('[data-page-step]');if(step){state.get(el).page+=Number(step.dataset.pageStep);render(el);field(el,'table').querySelector('[data-page-step]:not([disabled])')?.focus({preventScroll:true});return}let b=e.target.closest('[data-sort]');if(!b)return;let col=Number(b.dataset.sort),last=state.get(el);state.set(el,{sort:col,desc:col===last.sort?!last.desc:col>2});render(el);field(el,'table').querySelector('[data-sort="'+col+'"]')?.focus({preventScroll:true})});
 }
})();