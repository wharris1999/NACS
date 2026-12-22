// NACS display mode — personal, browser-local preference.
(()=>{
 const root=document.documentElement,buttons=[...document.querySelectorAll('[data-theme-choice]')],meta=document.querySelector('meta[name="theme-color"]');
 function apply(mode,save=false){
  const theme=mode==='light'?'light':'dark';root.dataset.theme=theme;
  buttons.forEach(button=>{const active=button.dataset.themeChoice===theme;button.setAttribute('aria-pressed',String(active));});
  if(meta)meta.content=theme==='light'?'#f0f2f4':'#121518';
  if(save)try{localStorage.setItem('nacs.theme.v1',theme)}catch{}
 }
 buttons.forEach(b=>b.addEventListener('click',()=>apply(b.dataset.themeChoice,true)));
 window.addEventListener('storage',e=>{if(e.key==='nacs.theme.v1')apply(e.newValue)});
 apply(root.dataset.theme);
})();