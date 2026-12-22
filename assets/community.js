// Public publishable key only; no secret/server-role credentials in the browser.
const SUPABASE_URL="https://zklirwczqohztdqicekl.supabase.co";const SUPABASE_KEY="sb_publishable_mSqKfz3OcqaYqxy-Xd9F-w_mFZ3aj3f";

(()=>{
 const byId=id=>document.getElementById(id);
 const storageKey='nacs.auth.v1';
 let mode='login',session=null,refreshPromise=null;
 function setSession(s){session=s&&s.access_token?{access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+Number(s.expires_in||3600),user:s.user||null}:null;try{session?localStorage.setItem(storageKey,JSON.stringify(session)):localStorage.removeItem(storageKey)}catch{}}
 try{session=JSON.parse(localStorage.getItem(storageKey)||'null')}catch{}
 async function api(path,{method='GET',body,token,prefer}={}){
   const headers={apikey:SUPABASE_KEY,Accept:'application/json'};
   if(token)headers.Authorization='Bearer '+token;
   if(body!==undefined)headers['Content-Type']='application/json';
   if(prefer)headers.Prefer=prefer;
   const response=await fetch(SUPABASE_URL+path,{method,headers,body:body!==undefined?JSON.stringify(body):undefined});
   const raw=await response.text();let data=null;try{data=raw?JSON.parse(raw):null}catch{}
   if(!response.ok)throw Error(data?.msg||data?.message||data?.error_description||data?.error||'Request failed ('+response.status+').');
   return data;
 }
 async function validToken(){
   if(!session)return null;if(session.expires_at>Date.now()/1000+45)return session.access_token;
   if(!session.refresh_token){setSession(null);return null}
   if(!refreshPromise){refreshPromise=(async()=>{try{setSession(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}));return session?.access_token||null}catch{setSession(null);renderAccount();return null}finally{refreshPromise=null}})()}
   return refreshPromise;
 }
 const alias=()=>{const v=String(session?.user?.user_metadata?.display_name||'').trim();return /^[A-Za-z0-9_.-]{3,24}$/.test(v)?v:'member';};
 function renderAccount(){
   const logged=!!session?.access_token;byId('signedOut').hidden=logged;byId('signedIn').hidden=!logged;byId('commentForm').hidden=!logged;byId('commentPrompt').hidden=logged;
   if(byId('matchCommentForm')){byId('matchCommentForm').hidden=!logged;byId('matchCommentPrompt').hidden=logged;}
   byId('accountNav').textContent=logged?'My account':'Sign in';byId('registerNav').hidden=logged;byId('accountSeparator').hidden=logged;
   if(logged)byId('accountStatus').textContent='Signed in as '+alias()+'. Your email is private.';
 }
 function setMode(next){mode=next;const reg=next==='register';byId('usernameField').hidden=!reg;byId('registerName').required=reg;byId('authPassword').autocomplete=reg?'new-password':'current-password';byId('authSubmit').textContent=reg?'Create account':'Log in';byId('loginTab').classList.toggle('active',!reg);byId('registerTab').classList.toggle('active',reg);byId('authStatus').textContent='';}
 byId('loginTab').onclick=()=>setMode('login');byId('registerTab').onclick=()=>setMode('register');
 byId('accountNav').addEventListener('click',()=>setMode('login'));byId('registerNav').addEventListener('click',()=>setMode('register'));
 byId('authForm').onsubmit=async e=>{
   e.preventDefault();const email=byId('authEmail').value.trim(),password=byId('authPassword').value,button=byId('authSubmit'),reg=mode==='register';
   button.disabled=true;byId('authStatus').textContent=reg?'Creating account…':'Signing in…';
   try{
     let response;
     if(reg){const display_name=byId('registerName').value.trim();if(!/^[A-Za-z0-9_.-]{3,24}$/.test(display_name))throw Error('Choose a 3–24 character display alias.');response=await api('/auth/v1/signup?redirect_to='+encodeURIComponent(location.origin),{method:'POST',body:{email,password,data:{display_name}}});}
     else response=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
     byId('authPassword').value='';
     const s=response?.session||response;
     if(s?.access_token){setSession(s);renderAccount();await loadComments();await loadMatchComments();}
     else if(reg){byId('authStatus').textContent='If this email is eligible, check your inbox for a confirmation email, then log in. The default Supabase mailer may be restricted until custom SMTP is configured.';}
     else throw Error('No login session received. Please try again.');
   }catch(e){byId('authStatus').textContent=e.message||'Authentication failed.';}finally{button.disabled=false;}
 };
 byId('logoutBtn').onclick=async()=>{const token=await validToken();if(token){try{await api('/auth/v1/logout',{method:'POST',token})}catch{}}setSession(null);renderAccount();setMode('login');await loadComments();await loadMatchComments();};
 let commentsRequest=0;
 async function loadComments(){
   const req=++commentsRequest,topic=byId('commentTopic').value;
   try{
    const token=await validToken();const comments=await api('/rest/v1/nacs_comments?select=id,user_id,display_name,body,topic,created_at&topic=eq.'+encodeURIComponent(topic)+'&match_id=is.null&order=created_at.desc&limit=60',{token});
    if(req!==commentsRequest)return;
    byId('comments').innerHTML=comments.length?comments.map(c=>'<article class="comment-item">'+(session?.user?.id===c.user_id?'<button data-remove-comment="'+escapeHtml(c.id)+'" aria-label="Delete own comment">Delete</button>':'')+'<strong>'+escapeHtml(c.display_name)+'<span class="muted">#'+escapeHtml(String(c.user_id||'').slice(0,6))+'</span></strong><span class="muted">'+escapeHtml(new Date(c.created_at).toLocaleString())+'</span><p>'+escapeHtml(c.body)+'</p></article>').join(''):'<div class="status-empty">No comments yet. Start the conversation.</div>';
   }catch(e){if(req===commentsRequest)byId('comments').textContent='Could not load community comments. '+e.message;}
 }
 byId('commentTopic').onchange=loadComments;
 byId('commentForm').onsubmit=async e=>{
   e.preventDefault();const body=byId('commentBody').value.trim(),button=e.target.querySelector('button'),topic=byId('commentTopic').value;
   if(!body||body.length>1000)return;button.disabled=true;byId('commentStatus').textContent='Posting…';
   try{const token=await validToken();if(!token)throw Error('Please log in again.');await api('/rest/v1/nacs_comments',{method:'POST',token,prefer:'return=minimal',body:{display_name:alias(),body,topic}});byId('commentBody').value='';byId('commentStatus').textContent='Comment posted.';await loadComments();}
   catch(e){byId('commentStatus').textContent=e.message;}finally{button.disabled=false;}
 };
 byId('comments').addEventListener('click',async e=>{
   const button=e.target.closest('[data-remove-comment]');if(!button||!confirm('Delete your comment?'))return;
   try{const token=await validToken();if(!token)throw Error('Please log in again.');await api('/rest/v1/nacs_comments?id=eq.'+encodeURIComponent(button.dataset.removeComment),{method:'DELETE',token});await loadComments();}
   catch(e){byId('commentStatus').textContent=e.message;}
 });

 // Match-specific discussions share the same permission-protected comments table.
 const matchId=()=>location.hash.startsWith('#matchroom?')?(new URLSearchParams(location.hash.split('?')[1]||'').get('id')||''):'';
 let matchRequest=0,lastMatchId='';
 async function loadMatchComments(){
   const root=byId('matchDiscussion'),id=matchId();
   if(!root)return;const req=++matchRequest;
   if(!/^[A-Za-z0-9-]{1,100}$/.test(id)){root.hidden=true;return}
   root.hidden=false;
   if(lastMatchId!==id){lastMatchId=id;byId('matchCommentBody').value='';byId('matchCommentStatus').textContent='';byId('matchComments').textContent='Loading discussion…'}
   try{
     const token=await validToken();
     const rows=await api('/rest/v1/nacs_comments?select=id,user_id,display_name,body,created_at&topic=eq.matches&match_id=eq.'+encodeURIComponent(id)+'&order=created_at.desc&limit=60',{token});
     if(req!==matchRequest||matchId()!==id)return;
     byId('matchComments').innerHTML=rows.length?rows.map(c=>'<article class="comment-item">'+(session?.user?.id===c.user_id?'<button type="button" data-remove-match-comment="'+escapeHtml(c.id)+'" aria-label="Delete own match comment">Delete</button>':'')+'<strong>'+escapeHtml(c.display_name)+'</strong><span class="muted">'+escapeHtml(new Date(c.created_at).toLocaleString())+'</span><p>'+escapeHtml(c.body)+'</p></article>').join(''):'<div class="status-empty">No comments on this match yet.</div>';
   }catch(e){if(req===matchRequest&&matchId()===id)byId('matchComments').textContent='Match discussion unavailable. Please try again.';}
 }
 if(byId('matchCommentForm')){
   byId('matchCommentForm').onsubmit=async e=>{
     e.preventDefault();const id=matchId(),body=byId('matchCommentBody').value.trim(),btn=e.target.querySelector('button[type="submit"]');
     if(!/^[A-Za-z0-9-]{1,100}$/.test(id)||!body||body.length>1000)return;
     btn.disabled=true;byId('matchCommentStatus').textContent='Posting…';
     try{
       const token=await validToken();if(!token)throw Error('Please log in again.');
       await api('/rest/v1/nacs_comments',{method:'POST',token,prefer:'return=minimal',body:{display_name:alias(),body,topic:'matches',match_id:id}});
       if(matchId()===id){byId('matchCommentBody').value='';byId('matchCommentStatus').textContent='Comment posted.';await loadMatchComments()}
     }catch(e){if(matchId()===id)byId('matchCommentStatus').textContent=e.message||'Could not post comment.'}finally{btn.disabled=false}
   };
   byId('matchComments').addEventListener('click',async e=>{
     const btn=e.target.closest('[data-remove-match-comment]');if(!btn||!confirm('Delete your comment?'))return;
     try{const token=await validToken();if(!token)throw Error('Please log in again.');await api('/rest/v1/nacs_comments?id=eq.'+encodeURIComponent(btn.dataset.removeMatchComment),{method:'DELETE',token});await loadMatchComments()}
     catch(e){byId('matchCommentStatus').textContent=e.message}
   });
   window.addEventListener('hashchange',loadMatchComments);
   window.addEventListener('popstate',loadMatchComments);
 }

 async function init(){
   const hash=new URLSearchParams(location.hash.slice(1));
   if(hash.get('access_token')){
    const token=hash.get('access_token');history.replaceState(null,'',location.pathname+location.search+'#community');window.dispatchEvent(new HashChangeEvent('hashchange'));
    try{const user=await api('/auth/v1/user',{token});setSession({access_token:token,refresh_token:hash.get('refresh_token'),expires_in:hash.get('expires_in'),user});}
    catch{setSession(null);byId('authStatus').textContent='Confirmation expired. Please log in again.';}
   }
   if(session){const token=await validToken();if(token&&!session.user){try{session.user=await api('/auth/v1/user',{token});setSession(session)}catch{setSession(null)}}}
   renderAccount();loadComments();loadMatchComments();
 }
 window.addEventListener('nacs:community',loadComments);
 init();
})();