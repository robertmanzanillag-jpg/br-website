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
/* The glow behind a panel is its own poster, blurred. Blurring a full-screen picture on every frame is the dearest thing a
   phone can be asked to do, so it is done once, on a canvas of a few pixels, and stretched. */
const glow=(c,im)=>{const W=160,H=Math.max(90,Math.min(320,Math.round(W*c.clientHeight/Math.max(1,c.clientWidth)))),x=c.getContext('2d'),t=document.createElement('canvas'),k=Math.max(3,Math.round(W*48/Math.max(400,c.clientWidth)*1.25)),a=im.naturalWidth/im.naturalHeight,b=W/H,sw=a>b?im.naturalHeight*b:im.naturalWidth,sh=a>b?im.naturalHeight:im.naturalWidth/b;
 const y=t.getContext('2d');
 /* down to a handful of pixels, then back up in steps, which rounds the squares off */
 let w=Math.max(4,Math.round(W/k)),h=Math.max(4,Math.round(H/k));c.width=W;c.height=H;t.width=Math.max(W,w*8);t.height=Math.max(H,h*8);for(const q of[x,y])q.imageSmoothingQuality='high';if('filter'in y)y.filter='saturate(1.25)';y.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,0,0,w*8,h*8);if('filter'in y)y.filter='none';
 x.drawImage(t,0,0,w*8,h*8,0,0,w,h);y.drawImage(c,0,0,w,h,0,0,w,h);for(;;){const w2=Math.min(W,w*2),h2=Math.min(H,h*2);x.drawImage(t,0,0,w,h,0,0,w2,h2);if(w2===W&&h2===H)break;y.drawImage(c,0,0,w2,h2,0,0,w2,h2);w=w2;h=h2}
 c.style.filter='none'};
/* Unpacking a 6 MB poster for that takes the page a moment, so it waits until nobody is scrolling */
let rolled=0;addEventListener('scroll',()=>rolled=Date.now(),{passive:true});
const calmly=f=>{const n=400-(Date.now()-rolled);n>0?setTimeout(calmly,n,f):window.requestIdleCallback?requestIdleCallback(f,{timeout:600}):setTimeout(f,60)};
/* First sentences of Kong's description, minus the shouted title it usually opens with */
const blurb=s=>{s=String(s||'').replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').replace(/\s+/g,' ').trim().replace(/^(?:[A-Z0-9@&|:,.\-–—\[\]]+ )+(?=[A-Z][a-z])/,'');const m=s.match(/[^.!?]+[.!?]+(?=\s|$)/g)||[];let o='';for(const x of m){if((o+x).length>230)break;o+=x}return o.trim()||(s.length>200?s.slice(0,200).replace(/\s\S*$/,'')+'…':s)};
const card=(e,i)=>{const d=iso(e),own=window.BRANNI?.(e)||'',to=own||'#event-'+esc(e.id),im=pic(e.image||e.imageUrl),t=String(e.title||'Black Room').trim(),free=!e.price||/^\$?0(\.0+)?$/.test(e.price),u=esc(url(e.ticketUrl||e.kongUrl)),v=e.venue||e.location||'Miami';
return `<article class="ev">${im?'<canvas class="amb" aria-hidden="true"></canvas>':''}<div class="in">
<a class="tilt" href="${to}" tabindex="-1" aria-hidden="true"><div class="slab"><b></b><i class="sh"></i><i></i><i style="transform:translateZ(6px)"></i><i style="transform:translateZ(12px)"></i>${im?`<img class="ph" data-src="${esc(im)}" alt="" width="800" height="1000" decoding="async">`:`<div class="nof"><img src="logo.png" alt=""><span class="big">${esc(t)}</span></div>`}<u></u></div></a>
<div class="tx"><h3 class="big" style="--n:${Math.min(1,Math.max(.7,20/Math.max(20,t.length)))}"><a href="${to}">${esc(t)}</a></h3>
<dl class="facts"><div><dt>Date</dt><dd>${d?nice(d):esc(e.dateText)}</dd></div>${e.time?`<div><dt>Starts</dt><dd>${esc(e.time.replace(':00',''))}</dd></div>`:''}<div><dt>Venue</dt><dd>${esc(v.replace(/ - Event Space$/,''))}</dd></div></dl>
<p>${esc(blurb(e.description))}</p><div class="go">${d&&d<today()?`<a class="btn" href="${to}">See the night</a>`:`<a class="btn" href="${u}" data-n="${esc(t)}">Get tickets${free?'':', from '+esc(e.price)}</a>`}${own?`<a class="btn o" href="${own}">See the full night</a>`:''}<span>${d&&d>=today()?left(d):''}</span></div></div></div></article>`};
const none=`<div class="in soon"><p class="big">New dates coming soon</p><a class="btn" href="#sf">Tell me first</a></div>`;
/* Kong's posters are full-size PNGs (the current one is 6 MB), so one is asked for only when its panel is a screen and a half away */
const soon=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){soon.unobserve(e.target);e.target.src=e.target.dataset.src}}),{rootMargin:'150% 0px'});
let sig='',cards=[];
const show=L=>{const s=JSON.stringify(L);if(s===sig)return;sig=s;soon.disconnect();box.innerHTML=L.length?L.map(card).join(''):none;
 cards=[...box.querySelectorAll('.ev')].map(c=>{const T=c.querySelector('.tilt'),A=c.querySelector('.amb'),P=c.querySelector('.ph'),o={c,T,I:c.querySelector('.in'),top:0,at:0,k:'',o:''};
  if(P&&A){A.style.cssText='opacity:0;transition:opacity .8s';const f=()=>calmly(()=>{try{glow(A,P);A.style.opacity=1}catch{A.remove()}});P.addEventListener('load',f,{once:true})}if(P)soon.observe(P)
  c.onpointermove=e=>{if(e.pointerType==='touch'||calm.matches)return;const r=T.getBoundingClientRect();T.style.setProperty('--mx',Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/r.width)));T.style.setProperty('--my',Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/r.height)))};c.onpointerleave=()=>{T.style.setProperty('--mx',0);T.style.setProperty('--my',0)};return o});measure()};
/* Places are measured when the layout changes; scrolling only does sums, and writes only what moved.
   A sticky panel reports where it is stuck, so its real place is the end of the panel before it. */
let H=innerHeight,stuck=false;
const measure=()=>{H=innerHeight;if(!cards.length)return;stuck=getComputedStyle(cards[0].c).position==='sticky';let y=box.getBoundingClientRect().top+scrollY;for(const o of cards){const r=o.c.getBoundingClientRect();o.top=y;o.at=y+o.T.getBoundingClientRect().top-r.top;y+=o.c.offsetHeight}pose()};
/* k: 1 = panel entering from below, 0 = in place. o: how far the next panel has covered this one. */
const sat=x=>Math.max(0,Math.min(1,x)),pose=()=>{const y=scrollY;cards.forEach((c,i)=>{const n=cards[i+1],off=calm.matches,k=(off?0:stuck?sat((c.top-y)/H):sat((c.at-y-H*.25)/(H*.75))).toFixed(3),o=(stuck&&n&&!off?1-sat((n.top-y)/H):0).toFixed(3);
 if(k!==c.k)c.T.style.setProperty('--k',c.k=k);if(o!==c.o)c.I.style.setProperty('--o',c.o=o)})};
let q=0,near=true;const ask=()=>{if(!q&&near)q=requestAnimationFrame(()=>{q=0;pose()})};addEventListener('scroll',ask,{passive:true});addEventListener('resize',measure);
new ResizeObserver(measure).observe(box);new ResizeObserver(measure).observe(document.querySelector('main'));
new IntersectionObserver(e=>{near=e[e.length-1].isIntersecting;pose()},{rootMargin:'50% 0px'}).observe(box);
let data=null,mode='now';
const pick=()=>{const now=(data.events||[]).filter(e=>!iso(e)||iso(e)>=today()).sort((a,b)=>iso(a).localeCompare(iso(b)));show(mode==='none'?[]:mode==='many'?[...now,...(data.pastSamples||[])]:now)};
const B=window.BRE={now:[],past:[],today,iso,nice,left,esc,live};
const load=async()=>{try{const r=await fetch(FEED+(live?'?_='+Date.now():''),{cache:'no-store'});if(!r.ok)throw r.status;const d=await r.json();if(!d.success)throw 'feed';for(const e of d.events||[])if(e.time!=null)e.time=String(e.time);data=d;B.now=(d.events||[]).filter(e=>!iso(e)||iso(e)>=today());pick();dispatchEvent(new Event('kong'))}catch(e){console.warn('Kong feed',e);if(!data)await spare()}};
/* Kong or the feed is down: the server's copy, then the saved file, before saying there is nothing */
const spare=async()=>{for(const u of live?['/api/past-events','past-events.json']:['past-events.json'])try{const r=await fetch(u);if(!r.ok)continue;const d=await r.json();if(!Array.isArray(d.events))continue;B.now=d.events.filter(e=>iso(e)>=today()).sort((a,b)=>iso(a).localeCompare(iso(b)));show(B.now);dispatchEvent(new Event('kong'));return}catch{}show([])};
load();if(live){setInterval(load,EVERY);document.addEventListener('visibilitychange',()=>document.hidden||load())}
else{pv.hidden=false;pv.onclick=e=>{const b=e.target.closest('button');if(!b||!data)return;mode=b.dataset.m;[...pv.querySelectorAll('button')].forEach(x=>x.setAttribute('aria-pressed',x===b));pick()}}
}
