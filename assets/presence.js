// Anonymous live presence. No email, account ID, name, IP log or persistent visitor history.
// Supabase Realtime Presence automatically removes disconnected connections.
(()=>{
 const label=document.getElementById('onlineCount'),dot=document.getElementById('onlineIndicator');
 if(!label||!dot)return;
 const show=(text,connected=false)=>{label.textContent=text;dot.classList.toggle('connected',connected)};
 if(!globalThis.supabase?.createClient||typeof SUPABASE_URL!=='string'||typeof SUPABASE_KEY!=='string'){show('Online users unavailable');return;}
 // One anonymous key per browser, shared by tabs, expiring after a day. No account identifiers are transmitted.
 const fresh=()=>crypto.randomUUID();
 let key=fresh();
 try{const name='nacs.presence.session.v1',now=Date.now(),saved=JSON.parse(localStorage.getItem(name)||'null');
  if(saved&&typeof saved.key==='string'&&/^[a-f0-9-]{36}$/i.test(saved.key)&&saved.expires>now)key=saved.key;
  else localStorage.setItem(name,JSON.stringify({key,expires:now+86400000}));
 }catch{}
 try{
  const client=globalThis.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const channel=client.channel('nacs-online-presence-v1',{config:{presence:{key}}});
  let subscribed=false;
  function update(){if(!subscribed)return;const count=Object.keys(channel.presenceState()).length;show(count.toLocaleString()+' '+(count===1?'user':'users')+' currently online',true)}
  channel.on('presence',{event:'sync'},update).subscribe(async status=>{
   if(status==='SUBSCRIBED'){subscribed=true;try{const result=await channel.track({online:true});if(result!=='ok'){subscribed=false;show('Online users unavailable');}else update()}catch{show('Online users unavailable');}}
   else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){subscribed=false;show('Online users unavailable');}
  });
 }catch{show('Online users unavailable')}
})();
