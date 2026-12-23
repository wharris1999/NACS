#!/usr/bin/env python3
"""Bounded shared NA ESEA-CS2 archive. Uses the deployed NACS FACEIT Data API proxy.
Never infers matches, results or ratings. Each run stops immediately on upstream 429.
"""
import json, os, time, urllib.parse, urllib.request, urllib.error
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
DATA=ROOT/'data'/'league-archive'
STATE=ROOT/'scripts'/'league-import-state.json'
SNAP=json.loads((ROOT/'data/league-snapshots.json').read_text())
API=os.getenv('NACS_ARCHIVE_API','https://nacs-2m5.pages.dev/api/faceit/league-archive')
LEGACY=['kmzbn','learsi','roca','freakazoid','JASONR','Caruso9','Pol0','a1mb4d-_-','mina67','TONY99999','5LAZY','sh1tlord5','-sml_','Shhiiiiii','JOSCH','shewba','walker']
PLAYOFFS=['1-f3844638-d025-4219-a722-3b3ba7c99f54','1-8910c099-6cea-470d-9379-cc95bbb03f6c','1-8332dd62-0869-4251-9ceb-19799c905315','1-6ecb02e4-2cb6-4920-b561-95eeaed20878','1-0e362652-3e3c-46c0-9a9e-607804a8e4c3','1-e4ce3b47-e8cb-4589-aa7d-09c55a66854f']
class Pause(Exception): pass
def read(path,default):
    return json.loads(path.read_text()) if path.exists() else default
def save(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    value=json.dumps(data,ensure_ascii=False,separators=(',',':'),sort_keys=True)+'\n'
    if not path.exists() or path.read_text()!=value: path.write_text(value)
def api(s,d,p,**kwargs):
    url=API+'?'+urllib.parse.urlencode(dict(season=s,division=d,phase=p,**kwargs))
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'NACS shared match archive'}),timeout=35) as resp:
            data=json.load(resp)
    except urllib.error.HTTPError as e:
        detail=e.read(1024).decode(errors='replace')
        if e.code==429 or '429' in detail: raise Pause('FACEIT rate limited; stop this run')
        if 'FACEIT 404' in detail or 'nickname not verified' in detail: return None
        raise Pause('HTTP '+str(e.code))
    except (urllib.error.URLError,TimeoutError,ValueError) as e: raise Pause(str(e))
    time.sleep(2.5)
    return data
def seeds(d):
    st=SNAP['statistics']
    rows=(st.get('open9',{}).get('rows',[])+st.get('open1',{}).get('rows',[])) if d=='openall' else st.get(d,{}).get('rows',[])
    names=[r[0] for r in rows]+LEGACY+[r[0] for v in st.values() for r in v.get('rows',[])]
    return [{'nickname':n,'offset':0,'period':0} for n in dict.fromkeys(names) if n]
def entry(s,d,p):
    return {'queue':seeds(d),'seen':[], 'pending':PLAYOFFS.copy() if (s,d,p)==(59,'advanced','playoffs') else [],'rejected':[],'historyPages':0,'scanned':0}
def identity(q): return 'p:'+q['player'] if q.get('player') else 'n:'+q.get('nickname','').casefold()
def enqueue(q,players):
    seen=set(q['seen']); queued={identity(x) for x in q['queue']}; names={x.get('nickname','').casefold() for x in q['queue']}
    for pl in players:
        pid=pl.get('id'); nickname=pl.get('nickname')
        if pid and nickname and 'p:'+pid not in seen|queued and nickname.casefold() not in names:
            q['queue'].append({'player':pid,'nickname':nickname,'offset':0,'period':0});queued.add('p:'+pid);names.add(nickname.casefold())
def participants(m):
    return [p for t in m.get('teams',[]) for p in t.get('roster',[])]+[p for r in m.get('rounds',[]) for t in r.get('teams',[]) for p in t.get('players',[])]
def group(s,d,p): return DATA/f'{s}-{d}-{p}'
def load_group(folder):
    manifest=read(folder/'manifest.json',{'chunks':[],'matchCount':0,'statsCount':0,'players':{}})
    chunks={name:read(folder/name,{}) for name in manifest['chunks']}
    by_id={mid:name for name,records in chunks.items() for mid in records}
    return manifest,chunks,by_id
def put(folder,manifest,chunks,by_id,m):
    mid=m['id']; name=by_id.get(mid)
    if name and chunks[name][mid].get('statsAvailable') and not m.get('statsAvailable'): return
    if not name:
        name=manifest['chunks'][-1] if manifest['chunks'] and len(chunks[manifest['chunks'][-1]])<40 else f'matches-{len(manifest["chunks"])+1:05d}.json'
        if name not in chunks: manifest['chunks'].append(name);chunks[name]={}
        by_id[mid]=name
    chunks[name][mid]=m;save(folder/name,chunks[name])
def history(q,folder,manifest,chunks,by_id,s,d,p):
    seed=q['queue'][0]; key=identity(seed)
    if key in q['seen'] and not seed.get('offset') and not seed.get('period'): q['queue'].pop(0);return False
    params={k:seed[k] for k in ['player','offset','period'] if k in seed}
    if not seed.get('player'): params['nickname']=seed['nickname']
    r=api(s,d,p,mode='history',**params);q['queue'].pop(0)
    if key not in q['seen']:q['seen'].append(key)
    if r is None:return True
    q['historyPages']+=1;q['scanned']+=r.get('scanned',0)
    pl=r.get('player') or {};pid=pl.get('id')
    if pid:
        manifest['players'][pid]={**manifest['players'].get(pid,{}),**{k:v for k,v in pl.items() if v not in (None,'')}}
        if 'p:'+pid not in q['seen']:q['seen'].append('p:'+pid)
    if r.get('next') is not None and r.get('nextPeriod') is not None:
        nxt={**seed,'offset':r['next'],'period':r['nextPeriod']}
        if pid:nxt['player']=pid
        q['queue'].insert(min(1,len(q['queue'])),nxt)
    existing=set(q['pending'])|set(q['rejected'])|set(by_id)
    for m in r.get('items',[]):
        if m['id'] not in existing:q['pending'].append(m['id']);existing.add(m['id'])
        enqueue(q,participants(m))
    return True
def matches(q,folder,manifest,chunks,by_id,s,d,p):
    ids=q['pending'][:2];r=api(s,d,p,mode='matches',ids=','.join(ids))
    if not r:raise Pause('Matchroom API unavailable')
    q['pending']=q['pending'][len(ids):]+r.get('failed',[])+r.get('retry',[])
    q['pending']=list(dict.fromkeys(q['pending']));q['rejected']=list(dict.fromkeys(q['rejected']+r.get('rejected',[])))
    for m in r.get('items',[]):
        put(folder,manifest,chunks,by_id,m);enqueue(q,participants(m))
    if r.get('rateLimited'):raise Pause('FACEIT rate limited; stop this run')
    if len(r.get('failed',[]))+len(r.get('retry',[]))>=len(ids):raise Pause('Match data temporarily unavailable')
    return True
def selections():
    # Current season is prioritised on alternate runs; every completed CS2 season and league tier is rotated.
    return [(s,d,p) for s in range(59,46,-1) for d in (['advanced','main','intermediate','openall','open9','open1'] if s>=51 else ['advanced','main','intermediate','openall']) for p in ['regular','playoffs']]
def main():
    DATA.mkdir(parents=True,exist_ok=True);state=read(STATE,{'cursor':0,'currentCursor':0,'runs':0,'groups':{}})
    all_groups=selections();latest=[t for t in all_groups if t[0]==59]
    if state['runs']%2==0:
        selection=latest[state['currentCursor']%len(latest)];state['currentCursor']+=1
    else:
        selection=all_groups[state['cursor']%len(all_groups)];state['cursor']+=1
    s,d,p=selection;ident=f'{s}-{d}-{p}';folder=group(s,d,p);q=state['groups'].setdefault(ident,entry(s,d,p));manifest,chunks,by_id=load_group(folder)
    print('Importing',ident,flush=True)
    limit=12;calls=0
    try:
        while calls<limit and (q['pending'] or q['queue']):
            operation=matches if q['pending'] else history
            if operation(q,folder,manifest,chunks,by_id,s,d,p):calls+=1
    except Pause as e: print('Paused:',e,flush=True)
    finally:
        # Only publish public verified records; no credentials or raw authentication data.
        manifest['matchCount']=len(by_id);manifest['statsCount']=sum(bool(m.get('statsAvailable')) for c in chunks.values() for m in c.values())
        manifest['historyPages']=q['historyPages'];manifest['scanned']=q['scanned'];manifest['source']='FACEIT Data API (partial discovery; not official full-season table)'
        if manifest['matchCount']: save(folder/'manifest.json',manifest)
        state['runs']+=1;save(STATE,state)
        print('Verified matchrooms:',manifest['matchCount'],'with statistics:',manifest['statsCount'],flush=True)
if __name__=='__main__':main()
