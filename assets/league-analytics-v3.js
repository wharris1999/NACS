'use strict';
(()=>{
 const pages=[...document.querySelectorAll('[data-league-mode]')],regions=['CA','US','MX'],names={advanced:'Advanced',main:'Main',intermediate:'Intermediate',openall:'Open · All',open9:'Open 9–10',open1:'Open 1–8'};
 const root='https://www.faceit.com/en/cs2/league/ESEA%20League/a14b8616-45b9-4581-8637-4dfd0b5f6af8/';
 const states=new Map(pages.map(el=>[el,{sort:el.dataset.leagueMode==='statistics'?'rating':'rank',desc:el.dataset.leagueMode==='statistics',page:0,category:'overview',scope:'official',expanded:null}]));
 const cache=new Map(),teamCache=new Map(),syncing=new Set();let archive=null,error=false,retryAt=0,lastRun=0;try{retryAt=Number(localStorage.getItem('nacs-faceit-archive-retry')||0)}catch{} const isLimited=e=>/429|rate limit/i.test(String(e?.message||e)),pause=()=>{retryAt=Date.now()+120000;try{localStorage.setItem('nacs-faceit-archive-retry',String(retryAt))}catch{}},sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const E=v=>esc(v),field=(el,n)=>el.querySelector('[data-league-'+n+']'),key=(s,d,p)=>[s,d,p].join(':'),nk=v=>String(v||'').trim().toLowerCase();
 const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v),fmt=(v,dec=0)=>num(v)==null?'—':new Intl.NumberFormat('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec}).format(v);
 const flag=c=>/^[A-Z]{2}$/.test(c||'')?'<img class="league-flag" src="https://flagcdn.com/w40/'+c.toLowerCase()+'.png" alt="'+E(c)+'" title="'+E(c)+'" loading="lazy" onerror="this.remove()">':'';
 const eligible=(c,v)=>v==='all'||(v==='na'?regions.includes(c):c===v);
 const escLink=s=>E(s);
 const source=(s,d,p,stats)=>{let url=root+(archive?.seasons?.[s]||'')+'/'+(stats?'stats':'standings');if(s==='59'&&p==='regular'&&archive?.sources?.[d]){const [division,stage,conference]=archive.sources[d];url+='?'+new URLSearchParams({conference,division,region:'422d07b7-5bd7-4a63-8aec-23d7d9335a36',stage})}return url};
 const getJSON=async(path)=>{const res=await fetch(path,{headers:{Accept:'application/json'}});const data=await res.json();if(!res.ok)throw Error(data.error||'FACEIT request failed');return data};
 const api=(s,d,p,params)=>getJSON('/api/faceit/league-archive?'+new URLSearchParams({season:s,division:d,phase:p,...params}));
 const current=el=>{const d=field(el,'division').value;return {s:field(el,'season').value,d:d==='open'?field(el,'open').value:d,p:field(el,'phase').value,c:field(el,'country').value,q:nk(field(el,'search').value)}};
 const totals={
  kills:['Kills'],deaths:['Deaths'],assists:['Assists'],damage:['Damage'],headshots:['Headshots'],first:['First Kills','Entry Kills','Opening Kills'],
  entryCount:['Entry Count'],entryWins:['Entry Wins'],sniper:['Sniper Kills','AWP Kills'],pistol:['Pistol Kills'],knife:['Knife Kills'],zeus:['Zeus Kills'],
  double:['Double Kills'],triple:['Triple Kills'],quad:['Quadro Kills','Quad Kills'],penta:['Penta Kills'],mvps:['MVPs'],clutch:['Clutch Kills'],
  oneCount:['1v1Count'],oneWins:['1v1Wins'],twoCount:['1v2Count'],twoWins:['1v2Wins'],flashCount:['Flash Count'],flashSuccess:['Flash Successes'],flashed:['Enemies Flashed'],utilityCount:['Utility Count'],utilityDamage:['Utility Damage'],utilitySuccess:['Utility Successes'],utilityEnemies:['Utility Enemies']
 };
 const cols={
  rank:['#',0],name:['Player',null],rating:['NACS Rating',2],kills:['Kills',0],deaths:['Deaths',0],assists:['Assists',0],kd:['K/D',2],adr:['ADR',1],hs:['HS%',1,'%'],rounds:['Rounds',0],maps:['Maps',0],matches:['Matches',0],kr:['K/R',2],dr:['D/R',2],damage:['Damage',0],headshots:['Headshots',0],first:['First kills',0],entryCount:['Entry attempts',0],entryWins:['Entry wins',0],entryPct:['Entry success',1,'%'],entryPerRound:['Entries / round',2],sniper:['Sniper kills',0],sniperRound:['Sniper K/R',2],pistol:['Pistol kills',0],knife:['Knife kills',0],zeus:['Zeus kills',0],double:['2Ks',0],triple:['3Ks',0],quad:['4Ks',0],penta:['5Ks',0],mvps:['MVPs',0],clutch:['Clutch kills',0],oneCount:['1v1 attempts',0],oneWins:['1v1 wins',0],onePct:['1v1 win %',1,'%'],twoCount:['1v2 attempts',0],twoWins:['1v2 wins',0],twoPct:['1v2 win %',1,'%'],flashCount:['Flashes',0],flashSuccess:['Flash successes',0],flashed:['Enemies flashed',0],flashPct:['Flash success',1,'%'],flashRound:['Flashes / round',2],flashedRound:['Flashed / round',2],utilityCount:['Utility throws',0],utilityDamage:['Utility damage',0],utilitySuccess:['Utility successes',0],utilityEnemies:['Utility enemies',0],utilityPct:['Utility success',1,'%'],utilityRound:['Utility damage / R',2],utilityThrowRound:['Utility throws / R',2],utilityDamageThrow:['Damage / utility',2],kast:['KAST',1,'%'],team:['Team',null],country:['Country',null],won:['Won',0],lost:['Lost',0],diff:['+/−',0],points:['Points',0],winPct:['Win %',1,'%'],roster:['Roster',null]
 };
 const categories={
  overview:['rating','kills','deaths','assists','kd','adr','hs','kr','rounds','matches','maps'],
  aim:['rating','headshots','hs','damage','adr','kd','kr','dr','kast','rounds'],
  entry:['rating','first','entryCount','entryWins','entryPct','entryPerRound','rounds'],
  weapons:['rating','sniper','sniperRound','pistol','knife','zeus','kills','maps'],
  utility:['rating','utilityDamage','utilityCount','utilitySuccess','utilityEnemies','utilityPct','utilityRound','utilityThrowRound','utilityDamageThrow','flashCount','flashSuccess','flashed','flashPct','flashRound','flashedRound'],
  clutch:['rating','clutch','oneCount','oneWins','onePct','twoCount','twoWins','twoPct','rounds'],
  multi:['rating','double','triple','quad','penta','mvps','kills','maps'],
  all:['rating',...Object.keys(cols).filter(k=>!['rating','rank','name','team','country','won','lost','diff','points','winPct','roster'].includes(k))]
 };
 const categoryNames={overview:'Overview',aim:'Aim & damage',entry:'Entry fragging',weapons:'Weapon leaders',utility:'Utility & flashes',clutch:'Clutch performance',multi:'Multikills',all:'All statistics'};
 const snapPlayer=(a,i)=>({id:'snapshot:'+nk(a[0]),name:a[0],country:a[1],avatar:a[14],rank:i+1,rating:num(a[15]),kills:num(a[3]),assists:num(a[4]),deaths:num(a[5]),kd:num(a[5])>0?num(a[3])/a[5]:null,triple:num(a[6]),quad:num(a[7]),penta:num(a[8]),hs:num(a[9]),rounds:num(a[10]),adr:num(a[11]),kr:num(a[12]),matches:num(a[13]),maps:null,team:null});
 const snapTeam=(a,i)=>({id:'snapshot:'+nk(a[0]),name:a[0],team:a[0],country:a[1],rank:i+1,matches:a[2]+a[3],won:a[2],lost:a[3],diff:a[2]-a[3],points:a[4],winPct:(a[2]+a[3])?100*a[2]/(a[2]+a[3]):null,roster:[]});
 const openSnapshot=(s,p,type)=>{const a=snapshot(s,'open9',p,type),b=snapshot(s,'open1',p,type);if(!a&&!b)return null;return {rows:[...(a?.rows||[]),...(b?.rows||[])],complete:false,scope:'Combined Open tiers; source row order, not a joint ranking',checked:a?.checked||b?.checked}};
 function snapshot(s,d,p,type){if(d==='openall')return openSnapshot(s,p,type);return archive?.snapshots?.[s]?.[p]?.[type]?.[d]||(s==='59'&&p==='regular'?archive?.[type]?.[d]:null)}
 // IndexedDB keeps exact deduplicated match records, rather than adding snapshots or storing fake season totals.
 function db(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('Storage unavailable'));const r=indexedDB.open('nacs-league-archive-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('archives');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
 async function readDisk(k){try{const d=await db();return await new Promise((resolve,reject)=>{const t=d.transaction('archives','readonly');const r=t.objectStore('archives').get(k);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);t.oncomplete=()=>d.close()})}catch{return null}}
 async function writeDisk(k,v){try{const d=await db();await new Promise((resolve,reject)=>{const t=d.transaction('archives','readwrite');t.objectStore('archives').put(v,k);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error)})}catch{}}
 function seedList(d){
  const stats=archive?.statistics||{},primary=d==='openall'?[...(stats.open9?.rows||[]),...(stats.open1?.rows||[])]:stats[d]?.rows||[];
  const legacy=['kmzbn','learsi','roca','freakazoid','JASONR','Caruso9','Pol0','a1mb4d-_-','mina67','TONY99999','5LAZY','sh1tlord5','-sml_','Shhiiiiii','JOSCH','shewba','walker'];
  const all=Object.values(stats).flatMap(x=>x.rows||[]);
  return [...new Map([...primary.map(a=>a[0]),...legacy,...all.map(a=>a[0])].filter(n=>n&&n.length<=32).map(n=>[nk(n),{nickname:n,offset:0}])).values()];
 }
 function fresh(d){return {matches:{},pending:[],rejected:[],knownPlayers:{},queue:seedList(d),seen:{},scanned:0,histories:0,errors:0,updated:null,status:'Ready'};}
 function recordRoster(data,m){
  for(const t of m.teams||[])for(const p of t.roster||[])if(p.id&&p.nickname){
   if(p.country||p.avatar)data.knownPlayers[p.id]={...(data.knownPlayers[p.id]||{}),...Object.fromEntries(Object.entries(p).filter(([k,v])=>v!=null&&v!==''))};
   if(!data.seen['p:'+p.id]&&!data.queue.some(q=>q.player===p.id||nk(q.nickname)===nk(p.nickname))){data.queue.push({player:p.id,nickname:p.nickname,offset:0})}
  }
  for(const r of m.rounds||[])for(const t of r.teams||[])for(const p of t.players||[])if(p.id&&p.nickname&&!data.seen['p:'+p.id]&&!data.queue.some(q=>q.player===p.id||nk(q.nickname)===nk(p.nickname)))data.queue.push({player:p.id,nickname:p.nickname,offset:0});
 }
 function active(k){return pages.some(el=>!el.hidden&&key(...Object.values(current(el)).slice(0,3))===k)}
 async function mergeShared(s,d,p,data){
  const path='/data/league-archive/'+s+'-'+d+'-'+p+'/';
  try{
   const m=await getJSON(path+'manifest.json');if(!Array.isArray(m.chunks))return;
   data.sharedMatchCount=m.matchCount||0;data.sharedStatsCount=m.statsCount||0;
   for(const [id,pl] of Object.entries(m.players||{}))data.knownPlayers[id]={...(data.knownPlayers[id]||{}),...Object.fromEntries(Object.entries(pl).filter(([k,v])=>v!=null&&v!==''))};
   for(let offset=0;offset<m.chunks.length;offset+=4){
    const files=await Promise.allSettled(m.chunks.slice(offset,offset+4).filter(n=>/^matches-\d{5}\.json$/.test(n)).map(n=>getJSON(path+n)));
    for(const f of files)if(f.status==='fulfilled')for(const record of Object.values(f.value)){if(!record?.id)continue;if(!data.matches[record.id]?.statsAvailable||record.statsAvailable)data.matches[record.id]=record;recordRoster(data,record)}
   }
   data.pending=data.pending.filter(id=>!data.matches[id]?.statsAvailable);
  }catch{}
 }
 async function ensure(s,d,p){
  const k=key(s,d,p);if(cache.has(k))return cache.get(k);
  const data=await readDisk(k)||fresh(d);
  if(data.archiveVersion!==2){
   data.pending=[...new Set([...data.pending,...Object.values(data.matches).filter(m=>m.state==='final'&&!m.statsAvailable).map(m=>m.id),...(s==='59'&&d==='advanced'&&p==='playoffs'?['1-f3844638-d025-4219-a722-3b3ba7c99f54','1-8910c099-6cea-470d-9379-cc95bbb03f6c','1-8332dd62-0869-4251-9ceb-19799c905315','1-6ecb02e4-2cb6-4920-b561-95eeaed20878','1-0e362652-3e3c-46c0-9a9e-607804a8e4c3','1-e4ce3b47-e8cb-4589-aa7d-09c55a66854f']:[])])];data.archiveVersion=2;
   if(/429/.test(data.status||'')&&data.updated&&Date.now()-Date.parse(data.updated)<120000)pause();
  }
  await mergeShared(s,d,p,data);if(!cache.has(k))cache.set(k,data);return cache.get(k);
 }
 function repaint(s,d,p){pages.forEach(el=>{const v=current(el);if(v.s===s&&v.d===d&&v.p===p)render(el,false)})}
 function addPending(data,ids){const old=new Set([...data.pending,...Object.keys(data.matches),...data.rejected]);for(const id of ids)if(id&&!old.has(id)){data.pending.push(id);old.add(id)}}
 async function sync(s,d,p,{more=false}={}){
  const k=key(s,d,p);if(syncing.size||Date.now()<retryAt||Date.now()-lastRun<15000)return;lastRun=Date.now();syncing.add(k);const data=await ensure(s,d,p);
  data.status='Syncing FACEIT history…';repaint(s,d,p);
  // Limit each run. Cache and resume in subsequent visits; no unbounded background requests on free hosting.
  const limit=more?10:6;let calls=0,historyBurst=0,stopped=false;
  try{
   while(calls<limit){
    if(!active(k))break;
    if(data.pending.length&&(historyBurst>=2||!data.queue.length||calls>2)){
     const ids=data.pending.splice(0,2);
     try{const r=await api(s,d,p,{mode:'matches',ids:ids.join(',')});for(const m of r.items||[]){if(!data.matches[m.id]?.statsAvailable||m.statsAvailable)data.matches[m.id]=m;recordRoster(data,m)}data.rejected.push(...(r.rejected||[]));data.pending=[...new Set([...data.pending,...(r.failed||[]),...(r.retry||[])])];if(r.rateLimited){pause();data.status='FACEIT rate limit · will resume after cooldown';stopped=true;break}if((r.failed?.length||0)+(r.retry?.length||0)===ids.length){data.errors+=ids.length;data.status='Match details temporarily unavailable';stopped=true;break}}catch(e){data.pending.unshift(...ids);throw e}
     historyBurst=0;
    }else if(data.queue.length){
     const seed=data.queue.shift();let idkey=seed.player?'p:'+seed.player:'n:'+nk(seed.nickname);
     if(data.seen[idkey]&&seed.offset===0&&!seed.period)continue;
     const request={mode:'history',offset:seed.offset||0,period:seed.period||0,...(seed.player?{player:seed.player}:{nickname:seed.nickname})};
     try{
      const r=await api(s,d,p,request);data.histories++;data.scanned+=r.scanned||0;
      const pl=r.player;if(pl?.id){data.knownPlayers[pl.id]={...(data.knownPlayers[pl.id]||{}),...Object.fromEntries(Object.entries(pl).filter(([k,v])=>v!=null&&v!==''))};data.seen['p:'+pl.id]=true}
      data.seen[idkey]=true;
      if(r.next!=null&&r.nextPeriod!=null&&r.next<=1000)data.queue.splice(Math.min(1,data.queue.length),0,{player:pl?.id||seed.player,nickname:seed.nickname,offset:r.next,period:r.nextPeriod});
      for(const m of r.items||[]){recordRoster(data,m)}addPending(data,(r.items||[]).map(m=>m.id));historyBurst++;
     }catch(e){
      // Unknown/renamed accounts can be skipped, but upstream outages pause for a later retry.
      if(/404|nickname not verified/i.test(e.message)){data.seen[idkey]=true;data.errors++;}else{data.queue.unshift(seed);throw e}
     }
    }else break;
    calls++;data.updated=new Date().toISOString();if(calls%2===0){await writeDisk(k,data);repaint(s,d,p)}if(calls<limit)await sleep(1500);
   }
   if(!stopped)data.status=data.pending.length||data.queue.length?'Ready to continue sync':'Known discovery queue exhausted';
  }catch(e){if(isLimited(e)){pause();data.status='FACEIT rate limit · will resume after cooldown'}else data.status='Sync paused: '+String(e.message).slice(0,100);data.errors++}
  finally{data.updated=new Date().toISOString();syncing.delete(k);await writeDisk(k,data);repaint(s,d,p)}
 }
 function val(s,keys){for(const k of keys){const v=num(s?.[k]);if(v!=null)return v}return null}
 function aggregates(data){
  const players=new Map(),teams=new Map(),matches=Object.values(data?.matches||{}),mapNames=new Map();
  const teamFor=t=>{const id=t.id||nk(t.name);if(!id)return null;let row=teams.get(id);if(!row){row={id,name:t.name,team:t.name,avatar:t.avatar,roster:new Map(),matches:0,won:0,lost:0,decided:0,points:null,country:null,roundsFor:0,roundsAgainst:0,maps:0,events:new Set(),recent:[]};teams.set(id,row)}if(t.name)row.name=row.team=t.name;if(t.avatar)row.avatar=t.avatar;return row};
  for(const m of matches){const actual=m.teams||[];if(actual.length!==2)continue;let pair=actual.map(teamFor);if(pair.some(t=>!t))continue;
   for(let i=0;i<2;i++){
    const t=actual[i],row=pair[i];row.events.add(m.event);
    for(const p of t.roster||[]){if(!p.nickname)continue;const player={...(data.knownPlayers[p.id]||{}),...p,country:p.country||data.knownPlayers[p.id]?.country||null,avatar:p.avatar||data.knownPlayers[p.id]?.avatar||null};if(!row.roster.has(p.id||nk(p.nickname)))row.roster.set(p.id||nk(p.nickname),{...player,played:0,listed:true})}
    if(m.state==='final'){row.matches++;const a=num(t.score),b=num(actual[1-i].score),winner=m.winner;let won=winner?(winner===t.key||winner===t.id?true:winner===actual[1-i].key||winner===actual[1-i].id?false:null):a!=null&&b!=null&&a!==b?a>b:null;if(won!=null){row.decided++;won?row.won++:row.lost++}row.recent.push({id:m.id,opponent:actual[1-i].name,format:m.format,score: Number(m.format)===1?m.maps?.[0]?.scores?.length===2?[m.maps[0].scores[i],m.maps[0].scores[1-i]]:null:[a,b],won,time:m.finished||m.scheduled})}
    for(const map of m.maps||[])if(map.scores?.every(x=>x!=null)){row.roundsFor+=map.scores[i];row.roundsAgainst+=map.scores[1-i];row.maps++}
   }
   if(m.state!=='final')continue;
   for(const r of m.rounds||[]){for(const rt of r.teams||[]){const ti=actual.findIndex(t=>t.id&&t.id===rt.id||nk(t.name)===nk(rt.name));if(ti<0)continue;const t=pair[ti];const seen=new Set();
    for(const p of rt.players||[]){if(!p.id||seen.has(p.id))continue;seen.add(p.id);const known=data.knownPlayers[p.id]||{},roster=t.roster.get(p.id)||{},identity={...known,...roster,id:p.id,nickname:p.nickname,country:roster.country||known.country||null,avatar:roster.avatar||known.avatar||null};t.roster.set(p.id,{...identity,played:(roster.played||0)+1});
     let row=players.get(p.id);if(!row){row={id:p.id,name:p.nickname,country:identity.country,avatar:identity.avatar,team:t.name,maps:0,matchIds:new Set(),teams:new Set(),mapStats:new Map(),sum:{},coverage:{},rounds:0,roundCoverage:0,ratingSum:0,ratingMaps:0,adrSum:0,adrRounds:0,adrMaps:0,kastSum:0,kastRounds:0,kastMaps:0};players.set(p.id,row)}
     row.name=p.nickname;row.country=row.country||identity.country;row.avatar=row.avatar||identity.avatar;row.team=t.name;row.teams.add(t.name);row.maps++;row.matchIds.add(m.id);
     const s=p.stats||{},n=num(r.rounds),rating=val(s,['FACEIT Rating','Faceit Rating','FACEIT rating','faceit_rating','faceitRating','Rating']),adr=val(s,['ADR']),kast=val(s,['KAST','KAST %']);
     if(n>0){row.rounds+=n;row.roundCoverage++;if(adr!=null){row.adrSum+=adr*n;row.adrRounds+=n;row.adrMaps++}if(kast!=null){row.kastSum+=kast*n;row.kastRounds+=n;row.kastMaps++}}
     if(rating!=null){row.ratingSum+=rating;row.ratingMaps++}
     for(const [k,aliases] of Object.entries(totals)){const v=val(s,aliases);if(v==null)continue;row.sum[k]=(row.sum[k]||0)+v;row.coverage[k]=(row.coverage[k]||0)+1}
     let mp=row.mapStats.get(r.map);if(!mp){mp={name:r.map,maps:0,kills:0,deaths:0,damage:0,rounds:0};row.mapStats.set(r.map,mp)}mp.maps++;for(const k of ['kills','deaths','damage']){const v=val(s,totals[k]);if(v!=null)mp[k]+=v}if(n>0)mp.rounds+=n;
    }
   }}
   for(const map of m.maps||[]){if(!map.name)continue;const mr=mapNames.get(map.name)||{name:map.name,maps:0};mr.maps++;mapNames.set(map.name,mr)}
  }
  const rate=(a,b,m=1)=>a!=null&&b>0?a/b*m:null;
  const outPlayers=[...players.values()].map(r=>{const v={id:r.id,name:r.name,avatar:r.avatar,country:r.country,team:[...r.teams].join(', '),matches:r.matchIds.size,maps:r.maps,rounds:r.roundCoverage===r.maps?r.rounds:null,rating:r.ratingMaps?r.ratingSum/r.ratingMaps:null,ratingMaps:r.ratingMaps,adr:r.adrMaps===r.maps&&r.adrRounds?r.adrSum/r.adrRounds:null,kast:r.kastMaps===r.maps&&r.kastRounds?r.kastSum/r.kastRounds:null,mapStats:[...r.mapStats.values()]};for(const k of Object.keys(totals))v[k]=r.coverage[k]===r.maps?r.sum[k]:null;v.kd=rate(v.kills,v.deaths);v.kr=rate(v.kills,v.rounds);v.dr=rate(v.deaths,v.rounds);v.hs=rate(v.headshots,v.kills,100);v.adr=v.adr??rate(v.damage,v.rounds);v.entryPct=rate(v.entryWins,v.entryCount,100);v.entryPerRound=rate(v.entryCount,v.rounds);v.sniperRound=rate(v.sniper,v.rounds);v.onePct=rate(v.oneWins,v.oneCount,100);v.twoPct=rate(v.twoWins,v.twoCount,100);v.flashPct=rate(v.flashSuccess,v.flashCount,100);v.flashRound=rate(v.flashCount,v.rounds);v.flashedRound=rate(v.flashed,v.rounds);v.utilityPct=rate(v.utilitySuccess,v.utilityCount,100);v.utilityRound=rate(v.utilityDamage,v.rounds);v.utilityThrowRound=rate(v.utilityCount,v.rounds);v.utilityDamageThrow=rate(v.utilityDamage,v.utilityCount);return v});
  const outTeams=[...teams.values()].map(t=>({...t,roster:[...t.roster.values()].sort((a,b)=>b.played-a.played||a.nickname.localeCompare(b.nickname)),events:[...t.events],recent:t.recent.sort((a,b)=>(b.time||0)-(a.time||0)),diff:t.decided?t.won-t.lost:null,winPct:t.decided?t.won/t.decided*100:null})).sort((a,b)=>b.won-a.won||(a.lost-b.lost)||a.name.localeCompare(b.name));
  return {players:outPlayers,teams:outTeams,matches:matches.length,withStats:matches.filter(m=>m.statsAvailable).length,maps:[...mapNames.values()].sort((a,b)=>b.maps-a.maps)};
 }
 function avatar(p){return accountAvatar({nickname:p.name||p.nickname,avatar:p.avatar})}
 function playerLink(p){return '<button class="player-button league-name" type="button" data-player="'+E(p.name||p.nickname)+'">'+avatar(p)+flag(p.country)+'<span>'+E(p.name||p.nickname)+'</span></button>'}
 function teamLink(t,expanded=false){return '<button class="league-team-link" type="button" data-roster="'+E(t.id)+'" aria-expanded="'+expanded+'" aria-label="'+E((expanded?'Collapse ':'Expand ')+t.name+' roster')+'">'+teamIcon(t.name,false,t.avatar)+'<span>'+E(t.name)+'</span><span class="roster-chevron" aria-hidden="true">'+(expanded?'▴':'▾')+'</span></button>'}
 function nacsRating(r){const rate=(a,b)=>num(a)!=null&&num(b)>0?num(a)/num(b):null;const parts=[['Kills / round',r.kr??rate(r.kills,r.rounds),0.70,25],['ADR',r.adr,75,20],['Survival',num(r.rounds)>0&&num(r.deaths)!=null?Math.max(0,1-r.deaths/r.rounds):null,0.35,15],['Opening impact',rate(r.first,r.rounds),0.10,10],['Clutch wins / round',num(r.oneWins)!=null&&num(r.twoWins)!=null?rate(r.oneWins+r.twoWins,r.rounds):null,0.025,10],['Assists / round',rate(r.assists,r.rounds),0.20,10],['Utility damage / round',rate(r.utilityDamage,r.rounds),4,5],['3K+ rounds / round',[r.triple,r.quad,r.penta].every(v=>num(v)!=null)?rate(r.triple+r.quad+r.penta,r.rounds):null,0.04,5]];const used=parts.filter(p=>num(p[1])!=null);const weight=used.reduce((a,p)=>a+p[3],0);const rating=weight>=60?used.reduce((a,p)=>a+p[3]*Math.min(3,Math.max(0,p[1]/p[2])),0)/weight:null;return {...r,officialRating:r.rating,rating,ratingWeight:weight,ratingBreakdown:parts.map(p=>p[0]+': '+(num(p[1])==null?'unavailable':fmt(p[1],2))+' | baseline '+p[2]+' | weight '+p[3]+'%').join('\n')};}
 function ratingTooltip(r){return ['NACS Rating 1.0 — independent performance model','Rating = sum(weight × normalized score) / sum(available weights).','Normalized score = player metric / benchmark, capped between 0 and 3.','1.00 = benchmark performance. Minimum 60% metric coverage required.','Kills per round: kills / rounds (25%; benchmark 0.70)','ADR: damage / rounds (20%; benchmark 75)','Survival: max(0, 1 − deaths / rounds) (15%; benchmark 0.35)','Opening impact: first kills / rounds (10%; benchmark 0.10)','Clutches: (1v1 wins + 1v2 wins) / rounds (10%; benchmark 0.025)','Assists: assists / rounds (10%; benchmark 0.20)','Utility: utility damage / rounds (5%; benchmark 4)','Multikills: (3Ks + 4Ks + 5Ks) / rounds (5%; benchmark 0.04)','Missing metrics are excluded and remaining weights rescaled.','Player coverage: '+r.ratingWeight+'%','Player metrics:',r.ratingBreakdown,'Not the official FACEIT rating.'].join('\n');}
 function ratingHelp(){return '<span class="nacs-rating-help" tabindex="0" aria-label="How NACS Rating is calculated"> ⓘ</span>'}
 function playerValue(k,r){const col=cols[k];if(k==='name')return playerLink(r);if(k==='country')return flag(r.country)+(r.country?' '+E(r.country):'—');if(k==='team')return E(r.team||'—');if(k==='rating')return '<span tabindex="0" title="'+E(ratingTooltip(r))+'">'+roomRating(r.rating)+'</span>';return num(r[k])==null?'—':fmt(r[k],col?.[1]||0)+(col?.[2]||'')}
 function rosterCards(roster){return roster?.length?'<div class="league-roster-grid">'+roster.map(p=>'<button class="league-roster-card" data-player="'+E(p.nickname)+'" type="button"><span class="league-roster-photo">'+(cleanUrl(p.avatar)?'<img src="'+E(cleanUrl(p.avatar))+'" alt="" loading="lazy" onerror="this.remove()">':'<span class="league-silhouette">●</span>')+'</span><span class="league-roster-name">'+flag(p.country)+'<b>'+E(p.nickname)+'</b></span><small>'+E(p.played!=null?p.played>0?p.played+' maps played':'Match-listed':p.level!=null?'Level '+p.level:'FACEIT member')+'</small></button>').join('')+'</div>':'<p class="muted">No players published for this roster.</p>'}
 function rosterDetail(t,recorded){
  const ck=t.id+'|'+nk(t.name),result=teamCache.get(ck),url=t.id&&!t.id.startsWith('snapshot:')?'https://www.faceit.com/en/teams/'+encodeURIComponent(t.id):null;
  return '<div class="league-roster-detail"><div class="league-detail-heading">'+teamIcon(t.name,true,t.avatar)+'<div><h3>'+E(t.name)+'</h3><span class="muted">'+(recorded?.roster?.length?'Imported match participants':'Selected league team')+'</span></div></div>'+(recorded?.roster?.length?'<h4>Season match roster</h4>'+rosterCards(recorded.roster)+(recorded.recent?.length?'<h4>Recorded results</h4><div class="league-team-results">'+recorded.recent.slice(0,10).map(m=>'<a href="#matchroom?id='+E(m.id)+'"><span>'+E(m.opponent)+'</span><small>'+E(m.format?'BO'+m.format:'Format TBD')+'</small><b class="'+(m.won===true?'rating-good':m.won===false?'rating-poor':'')+'">'+E(m.score&&m.score.every(x=>x!=null)?m.score.join('–'):'—')+'</b></a>').join('')+'</div>':''):'<p class="source-note">This team has no historical match roster in the currently imported records. The current FACEIT members below are not proof of the original season lineup.</p>')+(result?.available?'<h4>Current FACEIT team members</h4>'+rosterCards(result.team.roster)+'<small class="muted">Current account roster · '+E(new Date(result.fetchedAt).toLocaleDateString())+'</small>'+teamAnalytics(result.stats)+ '<a class="league-profile-source" href="https://www.faceit.com/en/teams/'+E(result.team.id)+'" target="_blank" rel="noopener">Official FACEIT team ↗</a>':result?.loading?'<p class="muted">Retrieving official FACEIT team profile…</p>':result?'<p class="source-note">'+E(result.reason||'Current team data temporarily unavailable')+'</p>':'<button class="btn secondary" data-load-roster="'+E(t.id)+'">Load FACEIT team profile</button>')+(url?'<a class="league-profile-source" href="'+E(url)+'" target="_blank" rel="noopener">FACEIT team ↗</a>':'')+'</div>';
 }
 function teamAnalytics(stats){if(!stats)return '';const panel=(label,values)=>{const fields=Object.entries(values||{}).filter(([k,v])=>v!=null&&['string','number'].includes(typeof v));return fields.length?'<details class="league-all-details"><summary>'+E(label)+'</summary><div class="league-kv">'+fields.map(([k,v])=>'<div><span>'+E(k)+'</span><b>'+E(v)+'</b></div>').join('')+'</div></details>':''};return panel('All published team lifetime statistics',stats.lifetime)+(Array.isArray(stats.segments)?stats.segments:[]).map(seg=>panel(seg.label||seg.type||'Published segment',seg.stats)).join('')}
 async function getTeam(t,el){const ck=t.id+'|'+nk(t.name);if(teamCache.has(ck)||Date.now()<retryAt)return;teamCache.set(ck,{loading:true});render(el,false);try{const r=await getJSON('/api/faceit/league-archive?'+new URLSearchParams({mode:'team',name:t.name,...(!t.id.startsWith('snapshot:')?{id:t.id}:{})}));teamCache.set(ck,r)}catch(e){if(isLimited(e)){pause();teamCache.delete(ck)}else teamCache.set(ck,{available:false,reason:e.message})}render(el,false)}
 function renderLeaderCards(el,rows,category,mode){
  const box=field(el,'leaders');if(!box)return;
  const metrics=['rating',...((category==='overview'?['kills','adr','kd','kr','first']:categories[category]).filter(k=>k!=='rating'&&rows.some(r=>num(r[k])!=null)))].slice(0,6);
  box.innerHTML=rows.length?'<div class="league-leader-strip">'+metrics.map(k=>{const top=rows.filter(r=>num(r[k])!=null).sort((a,b)=>b[k]-a[k])[0];return '<div class="leader-tile'+(k==='rating'?' leader-rating':'')+'"><small>'+E(cols[k][0])+(k==='rating'?ratingHelp():'')+'</small>'+(top?playerLink(top)+'<strong>'+playerValue(k,top)+'</strong>':'<span class="muted">Not published</span>')+'</div>'}).join('')+'</div>':'';
 }
 function compare(a,b,sort,desc){const x=a[sort],y=b[sort];if(x==null&&y!=null)return 1;if(y==null&&x!=null)return -1;const r=typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),undefined,{numeric:true,sensitivity:'base'});return desc?-r:r}
 function render(el,auto=true){
  const stats=el.dataset.leagueMode==='statistics',v=current(el),{s,d,p,c,q}=v,k=key(s,d,p),st=states.get(el),table=field(el,'table'),meta=field(el,'meta'),notice=field(el,'notice'),sourceLink=field(el,'source');
  field(el,'open-label').hidden=field(el,'division').value!=='open';field(el,'title').textContent='Season '+s+' · '+names[d]+' · '+(p==='regular'?'Regular season':'Playoffs');sourceLink.href=source(s,d,p,stats);
  if(!archive){meta.textContent=error?'Imported snapshot unavailable':'Loading FACEIT league records…';return}
  const ss=snapshot(s,d,p,el.dataset.leagueMode),data=cache.get(k),agg=aggregates(data),byName=new Map(agg.teams.map(t=>[nk(t.name),t]));
  const isOfficial=!!ss&&st.scope==='official',status=syncing.has(k)?'Syncing…':Date.now()<retryAt?'FACEIT cooldown · '+Math.ceil((retryAt-Date.now())/1000)+'s':data?.status||'Preparing archive';
  const coverage=field(el,'coverage');coverage.innerHTML='<div><b>'+agg.matches+'</b><span>Verified matchrooms</span></div><div><b>'+agg.withStats+'</b><span>With map statistics</span></div><div><b>'+agg.teams.length+'</b><span>Recorded teams</span></div><div><b>'+agg.players.length+'</b><span>Recorded players</span></div><div class="league-sync-panel"><span>'+E(status)+'</span><small>'+E(data?.histories||0)+' history pages · '+E(data?.pending?.length||0)+' matches queued</small><button type="button" class="btn secondary" data-sync-more '+(syncing.size||Date.now()<retryAt||s==='60'&&Date.now()<Date.parse('2027-01-11')?'disabled':'')+'>Continue sync</button></div>';
  const scopes=field(el,'scope');scopes.innerHTML=(ss?'<button type="button" data-scope="official" class="'+(isOfficial?'active':'')+'">Published league table</button>':'')+'<button type="button" data-scope="archive" class="'+(!isOfficial?'active':'')+'">Matchroom analytics</button>';
  let rows;
  if(stats){rows=isOfficial?ss.rows.map(snapPlayer):agg.players;rows=rows.map(nacsRating);const minimum=Number(field(el,'minimum')?.value||0);rows=rows.filter(r=>eligible(r.country,c)&&(!q||nk(r.name).includes(q)||nk(r.team).includes(q))&&(!minimum||(num(r.matches)!=null&&num(r.matches)>=minimum)));if(!categories[st.category])st.category='overview';renderLeaderCards(el,rows,st.category,isOfficial?'official':'archive');const metric=field(el,'category');if(metric)metric.value=st.category;}
  else{rows=isOfficial?ss.rows.map(snapTeam).map(t=>{const rec=byName.get(nk(t.name));return rec?{...t,avatar:rec.avatar,roster:rec.roster,recorded:rec,matchedId:rec.id}:t}):agg.teams.map((r,i)=>({...r,rank:i+1}));rows=rows.filter(r=>eligible(r.country,c)&&(!q||nk(r.name).includes(q)));}
  
  const total=rows.length;rows.sort((a,b)=>compare(a,b,st.sort,st.desc)||nk(a.name).localeCompare(nk(b.name)));
  meta.textContent=isOfficial?total+' imported '+(stats?'players':'teams')+' · '+(ss.scope||'FACEIT league snapshot')+(ss.checked?' · '+ss.checked:''):total+' '+(stats?'players':'teams')+' in verified matchroom records';
  notice.hidden=false;notice.textContent=isOfficial?((ss.complete?'Published source table. ':'Partial published snapshot, not all '+(stats?'players':'teams')+'. ')+(stats?'NACS Rating 1.0 is calculated from available statistics, not official FACEIT rating. Matchroom analytics are separate.':'Click any team for its recorded season participants and official current profile.')):'Matchroom-derived records, not official full-season standings. Data is deduplicated by match ID. NACS Rating uses available normalized performance metrics; other metrics require complete recorded-map coverage. Missing data stays —. Continue sync to discover more records. Completeness cannot be guaranteed by player-history discovery.';
  if(stats){coverage.hidden=true;coverage.style.display='none';scopes.hidden=true;scopes.style.display='none';notice.hidden=true;notice.style.display='none';field(el,'leaders').style.display='';field(el,'metrics').style.display='none';meta.textContent=isOfficial?(ss.complete?'Top ':'Showing up to ')+Math.min(100,total)+' players across '+names[d]+' division':total+' recorded players across '+names[d]+' division';}
  const headers=stats?['rank','name','team',...categories[st.category]]:['rank','team','country','matches','won','lost','diff','winPct','points','roster'];
  if(stats&&isOfficial)headers.splice(headers.indexOf('team'),1);
  const pageSize=35,pagesCount=Math.max(1,Math.ceil(rows.length/pageSize));st.page=Math.max(0,Math.min(st.page,pagesCount-1));const visible=rows.slice(st.page*pageSize,(st.page+1)*pageSize);st.visible=visible;
  const th=h=>'<th scope="col"'+(st.sort===h?' aria-sort="'+(st.desc?'descending':'ascending')+'"':'')+'><button type="button" data-sort="'+h+'">'+E(h==='team'&&!stats?'Team':cols[h]?.[0]||h)+(st.sort===h?(st.desc?' ↓':' ↑'):'')+'</button>'+(h==='rating'?ratingHelp():'')+'</th>';
  const td=(r,h,i)=>{if(h==='rank')return String(stats?st.page*pageSize+i+1:r.rank);if(stats)return playerValue(h,r);if(h==='team')return teamLink(r,st.expanded===r.id);if(h==='country')return flag(r.country)+(r.country?' '+E(r.country):'—');if(h==='roster')return '<span class="league-roster-preview">'+(r.roster?.length?r.roster.slice(0,5).map(p=>avatar(p)).join('')+'<small>'+r.roster.length+'</small>':'<span class="muted">View roster</span>')+'</span>';if(h==='won'||h==='lost')return '<span class="'+(h==='won'?'rating-good':'rating-poor')+'">'+fmt(r[h])+'</span>';return fmt(r[h],h==='winPct'?1:0)+(h==='winPct'&&num(r[h])!=null?'%':'')};
  table.innerHTML='<div class="league-table-scroll"><table class="league-table '+(stats?'league-analytics-table':'league-standing-table')+'"><thead><tr>'+headers.map(th).join('')+'</tr></thead><tbody>'+(visible.length?visible.map((r,i)=>'<tr>'+headers.map(h=>'<td'+(h==='rating'?' class="lead-rating"':h==='points'?' class="league-pts"':'')+'>'+td(r,h,i)+'</td>').join('')+'</tr>'+(!stats&&st.expanded===r.id?'<tr class="league-roster-row"><td colspan="'+headers.length+'">'+rosterDetail({...r,id:r.matchedId||r.id},r.recorded||(!isOfficial?r:null))+'</td></tr>':'')).join(''):'<tr><td colspan="'+headers.length+'" class="league-empty-row">'+(syncing.has(k)?'Importing verified FACEIT matchrooms…':s==='60'?'Season 60 results have not been published yet.':'No matching imported records. Continue sync or choose another filter.')+'</td></tr>')+'</tbody></table></div><div class="league-summary league-pagination"><button class="btn secondary" data-page-step="-1" '+(st.page===0?'disabled':'')+'>Previous</button><span>Page '+(st.page+1)+' of '+pagesCount+' · '+total+' results</span><button class="btn secondary" data-page-step="1" '+(st.page>=pagesCount-1?'disabled':'')+'>Next</button></div>';
  if(stats&&!isOfficial&&agg.maps.length){field(el,'metrics').innerHTML='<details class="league-all-details"><summary>Map distribution · '+agg.maps.length+' maps</summary><div class="league-map-distribution">'+agg.maps.map(m=>'<span class="rail-map-tile">'+mapPhoto(m.name)+'<span>'+E(roomMapName(m.name))+'</span><strong>'+m.maps+' maps</strong></span>').join('')+'</div></details>'}else if(stats)field(el,'metrics').innerHTML='';
  if(auto&&!el.hidden){
   if(!data){ensure(s,d,p).then(()=>{render(el,false);if(s!=='60'||Date.now()>=Date.parse('2027-01-11'))sync(s,d,p)})}
   else if(!data.updated&&s!=='60')sync(s,d,p)
  }
 }
 pages.forEach(el=>{
  const st=states.get(el);if(el.dataset.leagueMode==='statistics'&&!field(el,'minimum')){const label=document.createElement('label');label.textContent='Minimum games';const select=document.createElement('select');select.setAttribute('data-league-minimum','');select.setAttribute('aria-label','Minimum games played');for(const n of [0,3,5,10]){const option=document.createElement('option');option.value=String(n);option.textContent=n?'Min '+n+' games':'All games';select.append(option)}label.append(select);field(el,'category').closest('label').before(label);select.addEventListener('change',()=>{st.page=0;render(el)})}field(el,'category')?.addEventListener('change',e=>{st.category=e.target.value;st.sort=({entry:'first',weapons:'sniper',utility:'utilityDamage',clutch:'clutch',multi:'triple',aim:'adr'})[st.category]||'rating';if(['entry','weapons','utility','clutch','all'].includes(st.category))st.scope='archive';st.desc=true;st.page=0;render(el)});
  for(const n of ['season','division','open','phase','country'])field(el,n).addEventListener('change',()=>{if(n!=='country'){st.scope='official';st.expanded=null;st.sort=el.dataset.leagueMode==='statistics'?'rating':'rank';st.desc=el.dataset.leagueMode==='statistics';field(el,'search').value='';if(n==='season'&&Number(field(el,'season').value)<51&&field(el,'division').value==='open')field(el,'open').value='openall'}st.page=0;render(el)});
  field(el,'search').addEventListener('input',()=>{st.page=0;render(el,false)});
  el.addEventListener('click',e=>{
   const v=current(el),b=e.target.closest('[data-sort],[data-scope],[data-page-step],[data-sync-more],[data-roster],[data-load-roster]');if(!b)return;
   if(b.hasAttribute('data-sync-more')){sync(v.s,v.d,v.p,{more:true});return}
   if(b.dataset.scope){st.scope=b.dataset.scope;st.page=0;st.expanded=null;render(el);return}
   if(b.dataset.sort){const col=b.dataset.sort;st.desc=st.sort===col?!st.desc:!['rank','name','team','country'].includes(col);st.sort=col;st.page=0;render(el,false);return}
   if(b.dataset.pageStep){st.page+=Number(b.dataset.pageStep);st.expanded=null;render(el,false);return}
   if(b.dataset.roster||b.dataset.loadRoster){const id=b.dataset.roster||b.dataset.loadRoster;const row=st.visible?.find(t=>t.id===id||t.matchedId===id);if(!row)return;st.expanded=st.expanded===row.id&&b.dataset.roster?null:row.id;render(el,false);if(st.expanded)getTeam({...row,id:row.matchedId||row.id},el)}
  })
 });
 setInterval(()=>{if(document.hidden)return;const el=pages.find(p=>!p.hidden);if(!el||!archive)return;const {s,d,p}=current(el),data=cache.get(key(s,d,p));if(Date.now()<retryAt){const panel=el.querySelector('.league-sync-panel span');if(panel)panel.textContent='FACEIT cooldown · '+Math.ceil((retryAt-Date.now())/1000)+'s';return}if(data&&!syncing.size&&(data.pending.length||data.queue.length)&&Date.now()-lastRun>=120000&&(s!=='60'||Date.now()>=Date.parse('2027-01-11'))){sync(s,d,p)}},30000);
 window.addEventListener('hashchange',()=>setTimeout(()=>pages.forEach(el=>render(el)),0));
 getJSON('/data/league-snapshots.json?v=20261222i').then(d=>{archive=d;pages.forEach(el=>render(el))}).catch(()=>{error=true;pages.forEach(el=>render(el))});
})();
// Fixed-position methodology popover avoids clipping inside the horizontally scrolling table.
(function(){
 const selector='.nacs-rating-help, th:has(.nacs-rating-help), .leader-rating small, .lead-rating';
 let tip=null;
 function show(el){
  if(!tip){tip=document.createElement('div');tip.id='nacs-rating-method-popover';tip.setAttribute('role','tooltip');Object.assign(tip.style,{position:'fixed',zIndex:'99999',width:'min(360px, calc(100vw - 24px))',maxHeight:'75vh',overflow:'auto',background:'#181e29',color:'#eef2f8',border:'1px solid #465064',borderRadius:'8px',padding:'14px',boxShadow:'0 8px 28px #0008',fontSize:'12px',lineHeight:'1.5',pointerEvents:'none'});document.body.append(tip);}
  tip.innerHTML='<strong style="font-size:14px">NACS Rating 1.0</strong><p>Weighted average of normalized performance metrics. 1.00 = benchmark performance.</p><table style="width:100%;text-align:left"><thead><tr><th>Metric</th><th>Weight</th><th>Benchmark</th></tr></thead><tbody>'+[['Kills / round','25%','0.70'],['ADR','20%','75'],['Survival (1 − D/R)','15%','0.35'],['Opening kills / round','10%','0.10'],['1v1 + 1v2 wins / round','10%','0.025'],['Assists / round','10%','0.20'],['Utility damage / round','5%','4'],['3K + 4K + 5K / round','5%','0.04']].map(a=>'<tr>'+a.map(v=>'<td style="padding:3px 4px">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>Rating = Σ(weight × metric / benchmark) ÷ Σ(available weights). Each normalized metric is capped at 0–3. Missing metrics are excluded and weights rescaled; minimum coverage is 60%.</p><small>Independent NACS model, not official FACEIT rating.</small>';
  tip.style.display='block';const r=el.getBoundingClientRect();tip.style.left=Math.max(12,Math.min(r.left,innerWidth-tip.offsetWidth-12))+'px';tip.style.top=(r.bottom+8+tip.offsetHeight<=innerHeight?r.bottom+8:Math.max(8,r.top-tip.offsetHeight-8))+'px';
 }
 function hide(){if(tip)tip.style.display='none'}
 document.addEventListener('mouseover',e=>{const el=e.target.closest(selector);if(el)show(el)});
 document.addEventListener('mouseout',e=>{const el=e.target.closest(selector);if(el&&!el.contains(e.relatedTarget))hide()});
 document.addEventListener('focusin',e=>{const el=e.target.closest(selector);if(el)show(el)});
 document.addEventListener('focusout',hide);document.addEventListener('scroll',hide,true);document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
})();
