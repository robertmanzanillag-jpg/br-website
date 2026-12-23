/* Upcoming events, straight from Kong.
   This reads /api/kong-events (the feed the site already has), so an event published on Kong
   shows up here with the same 3D treatment and no hand editing. */
{
const live=window.BR_LIVE!==false,FEED=live?'/api/kong-events':'kong-snapshot.json',EVERY=5*60e3;
const box=document.getElementById('evs'),pv=document.getElementById('pv0'),calm=matchMedia('(prefers-reduced-motion:reduce)');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),url=u=>/^https:\/\//.test(u||'')?u:'https://kongnightlife.com';
const pic=u=>/^https:\/\//.test(u||'')||(!live&&/^[\w-]+\.jpg$/.test(u||''))?u:'';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());
const iso=e=>(String(e.date||e.parsedDate||'').match(/\d{4}-\d{2}-\d{2}/)||[''])[0];
const nice=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const left=d=>{const n=Math.round((Date.parse(d)-Date.parse(today()))/864e5);return n>1?`${n} days to go`:n===1?'Tomorrow':n===0?'Tonight':''};
/* First sentences of Kong's description, minus the shouted title it usually opens with */
const blurb=s=>{s=String(s||'').replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').replace(/\s+/g,' ').trim().replace(/^(?:[A-Z0-9@&|:,.\-–—\[\]]+ )+(?=[A-Z][a-z])/,'');const m=s.match(/[^.!?]+[.!?]+(?=\s|$)/g)||[];let o='';for(const x of m){if((o+x).length>230)break;o+=x}return o.trim()||(s.length>200?s.slice(0,200).replace(/\s\S*$/,'')+'…':s)};
const card=(e,i)=>{const d=iso(e),im=pic(e.image||e.imageUrl),t=String(e.title||'Black Room').trim(),free=!e.price||/^\$?0(\.0+)?$/.test(e.price),u=esc(url(e.ticketUrl||e.kongUrl)),v=e.venue||e.location||'Miami';
return `<article class="ev">${im?`<img class="amb" src="${esc(im)}" alt="" loading="lazy">`:''}<div class="in">
<a class="tilt" href="#event-${esc(e.id)}" tabindex="-1" aria-hidden="true"><div class="slab"><b></b><i class="sh"></i><i></i><i style="transform:translateZ(6px)"></i><i style="transform:translateZ(12px)"></i>${im?`<img src="${esc(im)}" alt="">`:`<div class="nof"><img src="logo.png" alt=""><span class="big">${esc(t)}</span></div>`}<u></u></div></a>
<div class="tx"><h3 class="big" style="--n:${Math.min(1,Math.max(.7,20/Math.max(20,t.length)))}"><a href="#event-${esc(e.id)}">${esc(t)}</a></h3>
<dl class="facts"><div><dt>Date</dt><dd>${d?nice(d):esc(e.dateText)}</dd></div>${e.time?`<div><dt>Starts</dt><dd>${esc(e.time.replace(':00',''))}</dd></div>`:''}<div><dt>Venue</dt><dd>${esc(v.replace(/ - Event Space$/,''))}</dd></div></dl>
<p>${esc(blurb(e.description))}</p><div class="go">${d&&d<today()?`<a class="btn" href="#event-${esc(e.id)}">See the night</a>`:`<a class="btn" href="${u}" data-n="${esc(t)}">Get tickets${free?'':', from '+esc(e.price)}</a>`}<span>${d&&d>=today()?left(d):''}</span></div></div></div></article>`};
const none=`<div class="in soon"><p class="big">New dates coming soon</p><a class="btn" href="#sf">Tell me first</a></div>`;
let sig='',cards=[];
const show=L=>{const s=JSON.stringify(L);if(s===sig)return;sig=s;box.innerHTML=L.length?L.map(card).join(''):none;cards=[...box.querySelectorAll('.ev')];pose();
 cards.forEach(c=>{const T=c.querySelector('.tilt');c.onpointermove=e=>{if(e.pointerType==='touch'||calm.matches)return;const r=T.getBoundingClientRect();T.style.setProperty('--mx',Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/r.width)));T.style.setProperty('--my',Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/r.height)))};c.onpointerleave=()=>{T.style.setProperty('--mx',0);T.style.setProperty('--my',0)}})};
/* k: 1 = panel entering from below, 0 = in place. o: how far the next panel has covered this one. */
const pose=()=>{const H=innerHeight;cards.forEach((c,i)=>{const T=c.querySelector('.tilt'),r=T.getBoundingClientRect(),stuck=getComputedStyle(c).position==='sticky';
 const k=calm.matches?0:stuck?Math.max(0,Math.min(1,c.getBoundingClientRect().top/H)):Math.max(0,Math.min(1,(r.top-H*.25)/(H*.75)));
 const n=cards[i+1],o=stuck&&n&&!calm.matches?1-Math.max(0,Math.min(1,n.getBoundingClientRect().top/H)):0;c.style.setProperty('--k',k.toFixed(3));c.style.setProperty('--o',o.toFixed(3))})};
let q=0;const ask=()=>{if(!q){q=1;requestAnimationFrame(()=>{q=0;pose()})}};addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
let data=null,mode='now';
const pick=()=>{const now=(data.events||[]).filter(e=>!iso(e)||iso(e)>=today()).sort((a,b)=>iso(a).localeCompare(iso(b)));show(mode==='none'?[]:mode==='many'?[...now,...(data.pastSamples||[])]:now)};
const B=window.BRE={now:[],past:[],today,iso,nice,left,esc,live};
const load=async()=>{try{const r=await fetch(FEED+(live?'?_='+Date.now():''),{cache:'no-store'});if(!r.ok)throw r.status;const d=await r.json();if(!d.success)throw 'feed';data=d;B.now=(d.events||[]).filter(e=>!iso(e)||iso(e)>=today());pick();dispatchEvent(new Event('kong'))}catch(e){console.warn('Kong feed',e);if(!data)show([])}};
load();if(live){setInterval(load,EVERY);document.addEventListener('visibilitychange',()=>document.hidden||load())}
else{pv.hidden=false;pv.onclick=e=>{const b=e.target.closest('button');if(!b||!data)return;mode=b.dataset.m;[...pv.querySelectorAll('button')].forEach(x=>x.setAttribute('aria-pressed',x===b));pick()}}
}
