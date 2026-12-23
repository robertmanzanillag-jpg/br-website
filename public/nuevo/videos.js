/* Videos: one big LED screen, and under it a curved carousel of sets that drifts by itself.
   Hover a card to see it on the big screen, click to play it there. Nothing opens YouTube.
   The three lists fill themselves from the channel through endpoints the site already has:
   YouTube keeps automatic playlists for every channel, UULP… = most watched, UULF… = newest full videos. */
{
const live=window.BR_LIVE!==false,$=i=>document.getElementById(i),CH='i__qHBfHLlYg0fu86BUA8g',RAVES='PL_Gtss169iDFFD0twK-e_HVvzFFaMnZPX',MAX=20;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),dec=s=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value},calm=matchMedia('(prefers-reduced-motion:reduce)');
const list=async p=>{const d=await(await fetch(`/api/youtube/playlistItems?playlistId=${p}&maxResults=50`)).json();return(d.items||[]).map(({snippet:s})=>({id:s.resourceId.videoId,title:s.title,thumb:(s.thumbnails?.maxres||s.thumbnails?.high||s.thumbnails?.medium)?.url}))};
const isRadio=v=>/radio/i.test(v.title),name=t=>dec(t).split(/\s+-\s+|\s*\|\s*|\s+BLACK ROOM RADIO/i)[0].trim();
const PL=[['Buenos Aires|Argentina','Argentina'],['Madrid','Madrid'],['Caracas','Caracas'],['Santiago','Santiago'],['La Paz','La Paz'],['Lima','Lima'],['M[eé]xico','Mexico'],['Domicile','Domicile, Miami'],['Warehouse','Warehouse rave, Miami'],['Miami','Miami']];
const place=v=>{const p=PL.find(([r])=>new RegExp(r,'i').test(v.title));return p?p[1]:isRadio(v)?'Radio session':'Miami'};
const mins=s=>{const m=/PT(?:(\d+)H)?(?:(\d+)M)?/.exec(s||'');return m?`${(+m[1]||0)*60+(+m[2]||0)} min`:''};
const G={popular:[],radio:[],live:[]},D={},ALL=[];let g='popular',want=null,on=null;
/* three stills YouTube takes from inside each video keep the screen moving; the thumbnail is the fallback */
const blobs={},pack={},frames=async v=>{if(live)return[1,2,3].map(n=>`https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/maxres${n}.jpg`);await Promise.all(Object.values(pack));return blobs[v.id]||[]};
const load=k=>pack[k]??=fetch(`frames-${k}.json`).then(r=>r.json()).then(o=>{for(const i in o)blobs[i]=o[i].map(b=>URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'image/jpeg'})))});
const cache={},get=u=>cache[u]??=new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>200?u:null);i.onerror=()=>r(null);i.src=u});
const ready=v=>v.f??=frames(v).then(f=>Promise.all(f.map(get))).then(f=>{f=f.filter(Boolean);return f.length?f:[v.thumb].filter(Boolean)});

/* big screen */
const X=10,Y=5,wall=$('wall'),T=[];
for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const t=document.createElement('i'),a=(x-(X-1)/2)/(X/2);t.style.cssText=`left:${x*100/X}%;top:${y*100/Y}%;--z:${(a*a*90).toFixed(1)}px;--c:${(-a*14).toFixed(1)}deg`;t.innerHTML='<s><u></u><u></u></s>';wall.append(t);
 const f=[...t.querySelectorAll('u')];f.forEach(e=>e.style.backgroundPosition=`${x*100/(X-1)}% ${y*100/(Y-1)}%`);T.push({x,y,s:t.firstChild,f,r:0,q:0})}
const paint=(e,u)=>e.style.backgroundImage=`url("${u.replace(/["\\]/g,'')}")`;
let timer=0,seen=false,touched=0;
const flip=u=>{for(const t of T){clearTimeout(t.q);const back=t.f[(t.r/180&1)?0:1];t.q=setTimeout(()=>{paint(back,u);t.r+=180;t.s.style.transform=`rotateY(${t.r}deg)`},calm.matches?0:t.x*26+t.y*16)}};
const sweep=u=>{for(const t of T)setTimeout(()=>paint(t.f[(t.r/180&1)?1:0],u),((t.x*7+t.y*13)%17)*13)};
const meta=v=>[place(v),v.views&&v.views+' views',mins(D[v.id])].filter(Boolean).join(', ');
const show=async(v,move)=>{if(!v||v===want)return;want=v;const L=G[g],i=L.indexOf(v);$('vn').textContent=name(v.title);$('vm').textContent=meta(v);$('vc').textContent=`${i+1} of ${L.length}`;
 [...F.children].forEach((e,j)=>e.classList.toggle('on',j===i));if(move)reveal(i);label();
 const f=await ready(v);if(want!==v||!f.length)return;let k=0;flip(f[0]);clearInterval(timer);if(!calm.matches&&f.length>1)timer=setInterval(()=>{if(seen&&!on&&!document.hidden)sweep(f[++k%f.length])},1500)};

/* carousel */
const F=$('flow');let bend=0;
const curve=()=>{bend=0;const W=F.clientWidth;for(const li of F.children){const a=Math.max(-1.25,Math.min(1.25,(li.offsetLeft+li.offsetWidth/2-F.scrollLeft-W/2)/(W/2)));li.firstChild.style.transform=calm.matches?'':`perspective(1100px) translateZ(${(a*a*70).toFixed(1)}px) rotateY(${(-a*26).toFixed(2)}deg)`}};
const ask=()=>{if(!bend)bend=requestAnimationFrame(curve)};F.addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
const reveal=i=>{const li=F.children[i];if(li)F.scrollTo({left:li.offsetLeft+li.offsetWidth/2-F.clientWidth/2,behavior:calm.matches?'instant':'smooth'})};
const io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const v=G[g][+e.target.dataset.i];if(!v)return;const f=await ready(v);const im=e.target.querySelector('img');if(im&&f.length)im.src=f[1]||f[0]}),{root:F,rootMargin:'0px 400px'});
const tab=k=>{g=k;document.querySelectorAll('#jump button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===k));
 F.innerHTML=G[k].map((v,i)=>`<li data-i="${i}"><button aria-label="Play ${esc(name(v.title))}"><span class="th"><img alt="">${k==='popular'?`<b class="big">${i+1}</b>`:''}<em>${esc(mins(D[v.id]))}</em></span><strong>${esc(name(v.title))}</strong><small>${esc(v.views?v.views+' views':place(v))}</small></button></li>`).join('');
 F.scrollLeft=0;[...F.children].forEach(e=>io.observe(e));curve();want=null;show(on&&G[k].includes(on)?on:G[k][0])};
$('jump').onclick=e=>{const b=e.target.closest('button');if(b){touched=Date.now();tab(b.dataset.g)}};
const at=e=>{const li=e.target.closest('#flow li');return li&&G[g][+li.dataset.i]};
let hov=0,drag=null,moved=0;
F.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||on||drag)return;const v=at(e);clearTimeout(hov);if(v)hov=setTimeout(()=>{touched=Date.now();show(v)},140)});
F.addEventListener('pointerleave',()=>clearTimeout(hov));
F.addEventListener('pointerdown',e=>{touched=Date.now();moved=0;if(e.pointerType==='mouse')drag={x:e.clientX,s:F.scrollLeft}});
addEventListener('pointermove',e=>{if(!drag)return;moved=Math.max(moved,Math.abs(e.clientX-drag.x));if(moved>6){F.classList.add('drag');F.scrollLeft=drag.s-(e.clientX-drag.x)*1.4;touched=Date.now()}});
addEventListener('pointerup',()=>{drag=null;setTimeout(()=>F.classList.remove('drag'))});F.addEventListener('dragstart',e=>e.preventDefault());
F.addEventListener('click',e=>{if(moved>6)return;const v=at(e);if(v)play(v)});
const go=n=>{const L=G[g],i=(L.indexOf(want)+n+L.length)%L.length;on?play(L[i]):show(L[i],1)};
$('pv').onclick=()=>{touched=Date.now();go(-1)};$('nx').onclick=()=>{touched=Date.now();go(1)};
setInterval(()=>{if(seen&&!on&&!calm.matches&&!document.hidden&&Date.now()-touched>9000&&!F.matches(':hover')&&!$('slot').matches(':hover')&&G[g].length)go(1)},4500);
new IntersectionObserver(e=>seen=e[0].isIntersecting,{threshold:.25}).observe($('slot'));
$('slot').onpointermove=e=>{if(e.pointerType==='touch'||calm.matches)return;const r=$('slot').getBoundingClientRect();wall.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*12+'deg');wall.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*9+'deg')};$('slot').onpointerleave=()=>wall.removeAttribute('style');

/* Player: one frame that never leaves the page. It sits exactly over the big screen, and when that scrolls away it
   docks in the corner and keeps playing. The frame is never moved in the DOM, because that would restart the video. */
const tv=$('tv'),YT='https://www.youtube.com';let docked=null,from='popular';
const label=()=>{$('vt').textContent=on&&on===want?'Playing':'Play set';$('vp').setAttribute('aria-label',want?'Play '+name(want.title):'Play set')};
const follow=()=>{if(!on)return;const r=$('slot').getBoundingClientRect(),vis=r.width>0&&r.bottom>innerHeight*.3&&r.top<innerHeight*.75;if(vis!==docked){docked=vis;tv.classList.toggle('dock',!vis)}tv.style.cssText=vis?`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`:''};
const frame=()=>$('fr').querySelector('iframe')?.contentWindow;
const play=async v=>{if(!v)return;from=G[g].includes(v)?g:Object.keys(G).find(k=>G[k].includes(v))||g;on=v;docked=null;$('tn').textContent=name(v.title);tv.hidden=false;follow();show(v,1);label();[...F.children].forEach((e,j)=>e.classList.toggle('on',G[g][j]===v));
 if(live){const f=document.createElement('iframe');f.src=`${YT}/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;f.title=name(v.title);f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  f.onload=()=>{for(const m of[{event:'listening',id:'br'},{event:'command',func:'addEventListener',args:['onStateChange'],id:'br'}])f.contentWindow?.postMessage(JSON.stringify(m),YT)};$('fr').replaceChildren(f)}
 else{const f=await ready(v);if(on===v)$('fr').innerHTML=f.map((u,n)=>`<img src="${esc(u)}" alt="" style="animation-delay:${-n*1.6}s">`).join('')+'<p>Preview stills. On blackroomus.com the full set plays right here.</p>'}};
const stop=()=>{on=null;tv.hidden=true;$('fr').replaceChildren();label();touched=Date.now()};
const step=n=>{if(g!==from&&!docked){}const L=G[from],i=(L.indexOf(on)+n+L.length)%L.length;if(g!==from)tab(from);play(L[i])};
addEventListener('message',e=>{if(e.origin!==YT||e.source!==frame())return;try{const m=JSON.parse(e.data);if(m.event==='onStateChange'&&m.info===0)step(1)}catch{}});
$('tx').onclick=stop;$('tp').onclick=()=>step(-1);$('tq').onclick=()=>step(1);$('tb').onclick=()=>{if($('sets').hidden)location.hash='videos';else $('sets').scrollIntoView({behavior:calm.matches?'instant':'smooth'})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&on)stop()});
let pr=0;const f2=()=>{if(!pr&&on)pr=requestAnimationFrame(()=>{pr=0;follow()})};addEventListener('scroll',f2,{passive:true});addEventListener('resize',f2);
$('vp').onclick=$('wall').onclick=()=>{if(on!==want)play(want)};

window.BRV={ALL,D,play,name,mins,place,ready};
(async()=>{let d;if(live){const[a,b,c]=await Promise.all([list('UULP'+CH),list('UULF'+CH),list(RAVES)]);d={popular:a,radio:b.filter(isRadio),live:c}}else{Object.keys(G).forEach(load);d=await(await fetch('videos-snapshot.json')).json()}
 {const m=new Map();for(const k of['radio','live','popular'])d[k].forEach(x=>{const o=m.get(x.id);o?o.views??=x.views:m.set(x.id,x)});ALL.push(...m.values());for(const k in d)if(G[k])d[k]=d[k].map(x=>m.get(x.id))}
 for(const k in G)G[k]=d[k].slice(0,MAX);Object.assign(D,d.durations);tab('popular');dispatchEvent(new Event('sets'));
 if(live){const ids=ALL.map(v=>v.id);for(let i=0;i<ids.length;i+=45)Object.assign(D,(await(await fetch('/api/youtube/durations?ids='+ids.slice(i,i+45).join(','))).json()).durations);
  document.querySelectorAll('#flow li').forEach(l=>l.querySelector('em').textContent=mins(D[G[g][+l.dataset.i].id]));if(want)$('vm').textContent=meta(want)}
})().catch(e=>console.warn('Videos',e));
}
