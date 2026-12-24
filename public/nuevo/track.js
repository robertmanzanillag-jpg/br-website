/* Counts where visitors come from and what they press, in daily totals (server/nuevo-track.js). No cookies, no ids, no
   other companies. What it remembers is one line in sessionStorage, gone when the tab closes. With Do Not Track or Global
   Privacy Control on, or in the offline preview, it keeps and sends nothing.
   Loads before pages.js, to hear its first 'page' event. For other scripts:
     dispatchEvent(new CustomEvent('br:track',{detail:{event:'form_sent',item:'booking'}}))   event: a name in NAMES
     BRT.source()  ->  {source,campaign} of this visit, or null when the visitor asked not to be measured */
{
/* Advertising pixels. Empty means off: nothing is loaded and nobody is asked. With an id, each visitor is asked first,
   and only a yes loads it.   meta: '1234567890'   tiktok: 'C4ABCDEF...'   google: 'G-XXXXXXX' */
const PIXELS={meta:'',tiktok:'',google:''};

const live=window.BR_LIVE!==false,quiet=navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl===true,on=live&&!quiet;
const NAMES=['tickets_open','set_play','map_country','form_sent','contact_saved','checkout_start'],KEY='br-from';
const slug=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f'’]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60).replace(/^-+|-+$/g,'');

/* ---- where the visit came from ---- */
const HOSTS=[[/(^|\.)instagram\.com$|instagram\.android/,'instagram'],[/(^|\.)tiktok\.com$|musically|ugc\.trill/,'tiktok'],[/(^|\.)(youtube\.com|youtu\.be)$|android\.youtube/,'youtube'],[/(^|\.)(facebook\.com|fb\.com|messenger\.com)$|facebook\.katana/,'facebook'],
 [/(^|\.)(whatsapp\.com|wa\.me)$|com\.whatsapp/,'whatsapp'],[/^mail\.|(^|\.)outlook\.|android\.gm$/,'email'],[/(^|\.)google\.[a-z.]{2,6}$|googlequicksearchbox/,'google'],[/(^|\.)kongnightlife\.com$/,'kong'],[/(^|\.)soundcloud\.com$/,'soundcloud'],[/(^|\.)(t\.co|x\.com|twitter\.com)$/,'x'],
 [/(^|\.)bing\.com$/,'bing'],[/(^|\.)(telegram\.org|t\.me)$/,'telegram'],[/(^|\.)spotify\.com$/,'spotify'],[/(^|\.)linktr\.ee$/,'linktree']];
const ALIAS={ig:'instagram',insta:'instagram',fb:'facebook',tt:'tiktok','tik-tok':'tiktok',yt:'youtube',wa:'whatsapp',mail:'email',newsletter:'email',twitter:'x'};
/* null: nothing new, as when moving inside the site or coming back from the payment page */
const arrival=()=>{const q=new URLSearchParams(location.search),utm=slug(q.get('utm_source')),campaign=slug(q.get('utm_campaign')).slice(0,50);
 if(utm)return{source:ALIAS[utm]||utm.slice(0,40),campaign};
 let h='';try{h=new URL(document.referrer).hostname.toLowerCase()}catch{}
 if(h===location.hostname||/(^|\.)stripe\.com$/.test(h))return null;
 const known=HOSTS.find(([x])=>x.test(h))?.[1],click=q.has('ttclid')?'tiktok':q.has('gclid')?'google':q.has('fbclid')?'meta':'';
 const source=known||click||(h?'other':'');return source||campaign?{source:source||'direct',campaign}:null};
let from=null;
const begin=()=>{let kept=null;try{kept=JSON.parse(sessionStorage.getItem(KEY))}catch{}
 const now=arrival(),ok=kept?.first?.source&&kept?.last?.source;
 const old=!ok&&!now&&(()=>{try{return new URL(document.referrer).hostname===location.hostname}catch{return false}})();
 from=ok?kept:{first:now||{source:old?'site':'direct',campaign:''}};
 const last=now||from.last||from.first,fresh=!ok||last.source!==from.last.source||last.campaign!==from.last.campaign;from.last=last;
 try{sessionStorage.setItem(KEY,JSON.stringify(from))}catch{}
 if(fresh)add('visit')};

/* ---- batches ---- */
let line=[],timer=0;
const root=()=>new URL(document.baseURI).pathname,here=()=>location.pathname.slice(root().length).replace(/index\.html$/,'').replace(/\/+$/,'').toLowerCase()||'home';
const send=()=>{clearTimeout(timer);timer=0;if(!line.length)return;const e=line.splice(0,40),text=JSON.stringify({s:from.last.source,c:from.last.campaign,fs:from.first.source,fc:from.first.campaign,e});
 let sent=false;try{sent=navigator.sendBeacon?.('/api/nuevo/track',new Blob([text],{type:'application/json'}))}catch{}
 if(!sent)fetch('/api/nuevo/track',{method:'POST',headers:{'Content-Type':'application/json'},body:text,keepalive:true}).catch(()=>{});if(line.length)send()};
const recent={};
const add=(e,i)=>{if(!on)return;const now=Date.now(),k=e+(i||'');if(e!=='page_view'&&now-(recent[k]||0)<1000)return;recent[k]=now;line.push(i?{e,p:here(),i}:{e,p:here()});if(line.length>=20)send();else timer||=setTimeout(send,4000);ads(e)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});addEventListener('pagehide',send);

/* ---- advertising pixels: off unless there is an id and a yes ---- */
const IDS={meta:/^\d{8,20}$/,tiktok:/^[A-Z0-9]{15,30}$/,google:/^(G|AW)-[A-Z0-9]{6,14}$/},want=on?Object.keys(IDS).filter(k=>IDS[k].test(PIXELS[k])):[],YES='br-ads';
let loaded=false;const js=u=>{const s=document.createElement('script');s.async=true;s.src=u;document.head.append(s)};
const load=now=>{if(loaded||!want.length)return;loaded=true;
 if(want.includes('meta')){const f=window.fbq=function(){f.callMethod?f.callMethod(...arguments):f.queue.push(arguments)};window._fbq=f;f.push=f;f.loaded=true;f.version='2.0';f.queue=[];js('https://connect.facebook.net/en_US/fbevents.js');fbq('init',PIXELS.meta)}
 if(want.includes('tiktok')){const q=window.ttq=window.ttq||[];window.TiktokAnalyticsObject='ttq';for(const m of['page','track'])q[m]=(...a)=>q.push([m,...a]);q._i={[PIXELS.tiktok]:[]};q._i[PIXELS.tiktok]._u='https://analytics.tiktok.com/i18n/pixel/events.js';q._t={[PIXELS.tiktok]:Date.now()};q._o={[PIXELS.tiktok]:{}};js(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${PIXELS.tiktok}&lib=ttq`)}
 if(want.includes('google')){window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',PIXELS.google,{send_page_view:false});js('https://www.googletagmanager.com/gtag/js?id='+PIXELS.google)}if(now)ads('page_view')};
const ads=e=>{if(!loaded||e!=='page_view'&&e!=='tickets_open')return;const t=e==='tickets_open';
 window.fbq?.(...(t?['trackCustom','TicketsOpen']:['track','PageView']));t?window.ttq?.track('ClickButton'):window.ttq?.page();window.gtag?.('event',e)};
const ask=()=>{if(!want.length||document.getElementById('ask'))return;const d=document.createElement('section');d.id='ask';d.setAttribute('aria-label','Advertising cookies');
 d.style.cssText='position:fixed;z-index:30;inset:auto 0 0;padding:18px max(5vw,18px);display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;background:#f6f3f0;color:#0a0605';
 d.innerHTML='<p style="flex:1 1 280px;max-width:64ch">May we use advertising cookies to see which posts bring people here? The site works the same if you say no.</p><div style="display:flex;gap:10px"><button type="button" class="btn" data-y="0" style="background:#0a0605;color:#f6f3f0">No</button><button type="button" class="btn" data-y="1" style="background:#0a0605;color:#f6f3f0">Yes</button></div>';
 d.onclick=e=>{const b=e.target.closest('[data-y]');if(!b)return;try{localStorage.setItem(YES,b.dataset.y)}catch{}d.remove();if(b.dataset.y==='1')load(true);else if(loaded)location.reload()};document.body.append(d)};
if(want.length){let v=null;try{v=localStorage.getItem(YES)}catch{}
 if(v==='1')load();else if(v!=='0')ask();
 const s=document.createElement('button');s.type='button';s.className='lnk';s.textContent='Advertising cookies';s.style.cssText='background:none;border:0;color:inherit;font:inherit;font-weight:600;cursor:pointer;text-decoration:underline';s.onclick=ask;document.querySelector('footer .end')?.append(s)}
document.addEventListener('DOMContentLoaded',()=>window.BRL?.add({'Advertising cookies':'Cookies de publicidad','May we use advertising cookies to see which posts bring people here? The site works the same if you say no.':'¿Podemos usar cookies de publicidad para ver qué publicaciones traen gente? El sitio funciona igual si dices que no.','Yes':'Sí'}));

/* ---- what counts ---- */
if(on){begin();
 addEventListener('page',()=>add('page_view'));
 addEventListener('br:track',e=>{const d=e.detail||{};if(NAMES.includes(d.event))add(d.event,slug(d.item))});
 /* listening first, on the way down, so nobody else's handler can hide the click */
 const click=e=>{const t=e.target;if(!t.closest||e.button>1)return;
  const a=t.closest('a[href]');if(a&&/(^|\.)kongnightlife\.com$/.test(a.hostname))add('tickets_open',slug(a.dataset.n||document.getElementById('eq')?.getAttribute('aria-label')));
  const c=t.closest('#worldv [data-c],#world a[href*="country="]');if(c)add('map_country',c.dataset.c||new URL(c.href).searchParams.get('country'));
  if(t.closest('#co')&&!t.closest('#co').disabled)add('checkout_start')};
 document.addEventListener('click',click,true);document.addEventListener('auxclick',click,true);
 document.addEventListener('submit',e=>{if(e.target.id==='af')add('checkout_start')},true);
 /* a new set in the player */
 const fr=document.getElementById('fr');if(fr)new MutationObserver(L=>{if(L.some(m=>[...m.addedNodes].some(n=>n.nodeName==='IFRAME')))add('set_play')}).observe(fr,{childList:true})}

window.BRT={source:()=>from?{...from.last}:null,page:here,ask}}
