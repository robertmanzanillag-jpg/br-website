/* Videos: one big LED screen, and under it a curved carousel of sets that drifts by itself.
   Hover a card to see it on the big screen, click to play it there. Nothing opens YouTube.
   The three lists fill themselves from the channel through endpoints the site already has:
   YouTube keeps automatic playlists for every channel, UULP… = most watched, UULF… = newest full videos. */
{
const live=window.BR_LIVE!==false,$=i=>document.getElementById(i),CH='i__qHBfHLlYg0fu86BUA8g',RAVES='PL_Gtss169iDFFD0twK-e_HVvzFFaMnZPX',MAX=20;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),dec=s=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value},calm=matchMedia('(prefers-reduced-motion:reduce)');
const list=async p=>{const d=await(await fetch(`/api/youtube/playlistItems?playlistId=${p}&maxResults=50`)).json();return(d.items||[]).map(({snippet:s})=>({id:s.resourceId.videoId,title:s.title,thumb:(s.thumbnails?.maxres||s.thumbnails?.high||s.thumbnails?.medium)?.url}))};
const isRadio=v=>/radio/i.test(v.title),name=t=>dec(t).replace(/^(?:the )?black room radio(?: miami)?(?: x corruption)?\s*-\s*/i,'').replace(/^.*\bDJ set by ([^|]+).*$/i,'$1').split(/\s+-\s+|\s*\|\s*|\s+BLACK ROOM RADIO/i)[0].trim();
/* where a set was played, read from its title: what to look for, country, city */
const PL=[['Buenos Aires|Argentina','argentina','Buenos Aires'],['Madrid','spain','Madrid'],['Caracas','venezuela','Caracas'],['Santiago','chile','Santiago'],['La Paz','bolivia','La Paz'],['\\bLima\\b','peru','Lima'],['M[eé]xico','mexico','Mexico City'],['Medell[ií]n','colombia','Medellín'],['Bogot[aá]','colombia','Bogotá'],['Los Angeles','usa','Los Angeles'],['New York|\\bNYC\\b','usa','New York'],['Domicile','usa','Domicile, Miami'],['Warehouse','usa','Warehouse rave, Miami'],['Miami','usa','Miami']].map(([r,...x])=>[new RegExp(r,'i'),...x]);
const CN={usa:'United States',argentina:'Argentina',spain:'Spain',venezuela:'Venezuela',colombia:'Colombia',chile:'Chile',mexico:'Mexico',bolivia:'Bolivia',peru:'Peru'};
const spotOf=v=>v.at??=PL.find(([r])=>r.test(v.title))||0,place=v=>spotOf(v)?v.at[2]:isRadio(v)?'Radio session':'Miami',country=v=>v.unsure?'':spotOf(v)?v.at[1]:'usa';
const mins=s=>{const m=/PT(?:(\d+)H)?(?:(\d+)M)?/.exec(s||'');return m?`${(+m[1]||0)*60+(+m[2]||0)} min`:''};
const G={popular:[],radio:[],live:[]},D={},ALL=[];let g='popular',want=null,on=null;
/* Three stills YouTube takes from inside each video keep the screen moving; the thumbnail is the fallback.
   Sizes checked on all 57 videos of the channel: maxres 1280x720 (63 KB), sd 640x480 (32 KB), hq 480x360 (10 KB). sd and hq carry black
   bars above and below, which a 16:9 box with `cover` cuts away. Phones get sd on the big screen; small cards always get hq or sd. */
const save=!!navigator.connection?.saveData,tier=window.BR?.tier??2,lite=innerWidth<=900||tier===0,WALL=save?'hq':lite?'sd':'maxres',CARD=lite||devicePixelRatio<1.5?'hq':'sd';
const blobs={},pack={},small=()=>pack.t??=live?0:fetch('thumbs.json').then(r=>r.json()).then(o=>{for(const i in o)blobs['t:'+i]=[URL.createObjectURL(new Blob([Uint8Array.from(atob(o[i]),c=>c.charCodeAt(0))],{type:'image/avif'}))]}).catch(()=>{}),still=(v,s,n)=>`https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/${s}${n}.jpg`,frames=async v=>{if(live)return(save?[2]:[1,2,3]).map(n=>still(v,WALL,n));await Promise.all(Object.values(pack));if(!blobs[v.id])await small();return blobs[v.id]||blobs['t:'+v.id]||[]};
const load=k=>pack[k]??=fetch(`frames-${k}.json`).then(r=>r.json()).then(o=>{for(const i in o)blobs[i]=o[i].map(b=>URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'image/jpeg'})))});
const cache={},get=u=>cache[u]??=new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>200?u:null);i.onerror=()=>r(null);i.src=u});
/* the big screen's pictures: the first is needed now, the others only once the screen is being watched */
const some=async(f,v)=>{f=(await Promise.all(f.map(get))).filter(Boolean);return f.length?f:[v.thumb].filter(Boolean)};
const shots=async v=>v.a??=some((await frames(v)).slice(0,1),v),rest=async v=>v.f??=some(await frames(v),v);
/* one small picture for a card; it is a list because the other pages ask for one */
const ready=async v=>v.c??=live?some([still(v,CARD,2)],v):small().then(()=>blobs['t:'+v.id]||rest(v).then(f=>[f[1]||f[0]].filter(Boolean)));

/* big screen */
const X=lite?6:10,Y=lite?4:5,wall=$('wall'),T=[];
/* h: height of the picture over the 16:9 part of it that is shown (4/3 for the barred sizes) */
const size=h=>`${X*100}% ${Y*100*h}%`,spot=(x,y,h)=>`${x*100/(X-1)}% ${((h-1)/2*Y+y)*100/(Y*h-1)}%`;
for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const t=document.createElement('i'),a=(x-(X-1)/2)/(X/2);t.style.cssText=`left:${x*100/X}%;top:${y*100/Y}%;width:${100/X}%;height:${100/Y}%;--z:${(a*a*90).toFixed(1)}px;--c:${(-a*14).toFixed(1)}deg`;t.innerHTML='<s><u></u><u></u></s>';wall.append(t);
 const f=[...t.querySelectorAll('u')];f.forEach(e=>{e.style.backgroundPosition=spot(x,y,1);e.style.backgroundSize=size(1)});t.firstChild.style.transitionDelay=calm.matches?'':x*26*10/X+y*16*5/Y+'ms';T.push({x,y,s:t.firstChild,f,b:[1,1]})}
const barred=u=>/\/(sd|hq)(\d|default)\.jpg/.test(u)?4/3:1;
const paint=(t,n,u)=>{const e=t.f[n],h=barred(u);if(t.b[n]!==h){t.b[n]=h;e.style.backgroundSize=size(h);e.style.backgroundPosition=spot(t.x,t.y,h)}e.style.backgroundImage=`url("${u.replace(/["\\]/g,'')}")`};
let timer=0,seen=false,near=false,touched=0,turn=0,run=0,shownBy=null;const face=()=>turn/180&1;
/* a flip is one style change: the stagger lives in each tile's transition-delay */
const flip=u=>{run++;const back=1-face();turn+=180;for(const t of T){paint(t,back,u);t.s.style.transform=`rotateY(${turn}deg)`}};
/* a sweep repaints the tiles in 17 small groups, one group per frame or so, from a single clock */
const order=[...Array(17)].map((_,k)=>T.filter(t=>(t.x*7+t.y*13)%17===k));
const sweep=u=>{const me=++run,n=face();let k=0,t0=0;const f=t=>{if(me!==run)return;t0||=t;for(;k<17&&k*13<=t-t0;k++)for(const t of order[k])paint(t,n,u);if(k<17)requestAnimationFrame(f)};requestAnimationFrame(f)};
const meta=v=>[place(v),v.views&&v.views+' views',mins(D[v.id])].filter(Boolean).join(', ');
const show=async(v,move)=>{if(!v||v===want)return;want=v;const L=G[g],i=L.indexOf(v);$('vn').textContent=name(v.title);$('vm').textContent=meta(v);$('vc').textContent=i<0?'':`${i+1} of ${L.length}`;
 [...F.children].forEach((e,j)=>e.classList.toggle('on',j===i));if(move)reveal(i);label();
 screen()};
const busy=()=>on||!seen||document.hidden||!!document.querySelector('dialog[open]');
/* nothing is downloaded for the big screen until it is close to the window */
const screen=async()=>{const v=want;if(!v||!near||shownBy===v)return;shownBy=v;clearInterval(timer);const a=await shots(v);if(want!==v||!a.length)return;flip(a[0]);if(seen&&!save){const L=G[g];shots(L[(L.indexOf(v)+1)%L.length])}if(calm.matches||save)return;let k=0,f=null;timer=setInterval(async()=>{if(busy())return;f??=await rest(v);if(want===v&&f.length>1&&!busy())sweep(f[++k%f.length])},1500)};

/* carousel */
const F=$('flow');let bend=0,mids=[],half=1;
/* where every card sits is read once, when the row changes size; scrolling only reads scrollLeft and touches the cards in view */
const lay=()=>{half=F.clientWidth/2;if(!half)return;mids=[...F.children].map(li=>[li.offsetLeft+li.offsetWidth/2,li.offsetWidth/2,li.firstChild,'']);curve()};
const curve=()=>{bend=0;const x=F.scrollLeft+half;for(const m of mids){const d=m[0]-x;if(Math.abs(d)>half+m[1]+240&&m[3])continue;const a=Math.max(-1.25,Math.min(1.25,d/half)),s=calm.matches?'none':`perspective(1100px) translateZ(${(a*a*70).toFixed(1)}px) rotateY(${(-a*26).toFixed(1)}deg)`;if(s!==m[3])m[2].style.transform=m[3]=s}};
const ask=()=>{if(!bend)bend=requestAnimationFrame(curve)};F.addEventListener('scroll',ask,{passive:true});new ResizeObserver(lay).observe(F);
const reveal=i=>{const li=F.children[i];if(li)F.scrollTo({left:li.offsetLeft+li.offsetWidth/2-F.clientWidth/2,behavior:calm.matches?'instant':'smooth'})};
const io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const v=G[g][+e.target.dataset.i];if(!v)return;const f=await ready(v);const im=e.target.querySelector('img');if(im&&f.length)im.src=f[0]}),{root:F,rootMargin:'0px 400px'});
const watch=()=>{if(near)for(const e of F.children)if(!e.w){e.w=1;io.observe(e)}};
const tab=k=>{g=k;document.querySelectorAll('#jump button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===k));
 F.innerHTML=G[k].map((v,i)=>`<li data-i="${i}"><button aria-label="Play ${esc(name(v.title))}"><span class="th"><img alt="" width="480" height="270" decoding="async">${k==='popular'?`<b class="big">${i+1}</b>`:''}<em>${esc(mins(D[v.id]))}</em></span><strong>${esc(name(v.title))}</strong><small>${esc(v.views?v.views+' views':place(v))}</small></button></li>`).join('');
 F.scrollLeft=0;watch();lay();want=null;show(on&&G[k].includes(on)?on:G[k][0])};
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
setInterval(()=>{if(!calm.matches&&!busy()&&Date.now()-touched>9000&&!F.matches(':hover')&&!$('slot').matches(':hover')&&G[g].length)go(1)},4500);
new IntersectionObserver(e=>seen=e[e.length-1].isIntersecting,{threshold:.25}).observe($('slot'));
new IntersectionObserver(e=>{near=e[e.length-1].isIntersecting;watch();screen()},{rootMargin:'75% 0px'}).observe($('slot'));
$('slot').onpointermove=e=>{if(e.pointerType==='touch'||calm.matches)return;const r=$('slot').getBoundingClientRect();wall.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*12+'deg');wall.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*9+'deg')};$('slot').onpointerleave=()=>wall.removeAttribute('style');

/* Player: one frame that never leaves the page. It sits exactly over the big screen, and when that scrolls away it
   docks in the corner and keeps playing. The frame is never moved in the DOM, because that would restart the video. */
const tv=$('tv'),YT='https://www.youtube.com';let docked=null,from='popular';
const label=()=>{$('vt').textContent=on&&on===want?'Playing':'Play set';$('vp').setAttribute('aria-label',want?'Play '+name(want.title):'Play set')};
let spotTv='';
/* Away from the front page's big screen a set opens in a cinema over the page. Minimize, or moving to another page, docks it in the corner */
let cine=false,opener=null;const shade=$('shade');shade.onclick=()=>{cine=false;follow()};$('tm').onclick=()=>{cine=!cine;docked=null;follow()};addEventListener('page',()=>{if(on){cine=false;docked=null;follow()}});
/* moved with a transform, so following the scroll never relays out the page or the video frame */
const follow=()=>{if(!on)return;tv.classList.toggle('cine',cine);shade.hidden=!cine;$('tm').hidden=!!$('slot').offsetWidth&&!cine;$('tm').textContent=cine?'Minimize':'Enlarge';if(cine){docked=null;tv.classList.remove('dock');tv.style.cssText=spotTv='';return}const r=$('slot').getBoundingClientRect(),vis=r.width>0&&r.bottom>innerHeight*.3&&r.top<innerHeight*.75;if(vis!==docked){docked=vis;tv.classList.toggle('dock',!vis)}
 const s=vis?`left:0;top:0;transform:translate(${r.left.toFixed(1)}px,${r.top.toFixed(1)}px);width:${r.width}px;height:${r.height}px`:'';if(s!==spotTv)tv.style.cssText=spotTv=s};
const frame=()=>$('fr').querySelector('iframe')?.contentWindow;
const play=async(v,o={})=>{if(!v)return;const was=on;if(!was)opener=document.activeElement;from=o.list||(G[g].includes(v)?g:Object.keys(G).find(k=>G[k].includes(v))||g);on=v;docked=null;if(!was)cine=!$('slot').offsetWidth;else if(o.cine)cine=true;$('tn').textContent=name(v.title);tv.hidden=false;follow();if(cine&&!tv.contains(document.activeElement))$('tb').focus({preventScroll:true});show(v,1);label();[...F.children].forEach((e,j)=>e.classList.toggle('on',G[g][j]===v));
 if(live){const f=document.createElement('iframe');f.src=`${YT}/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;f.title=name(v.title);f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  f.onload=()=>{for(const m of[{event:'listening',id:'br'},{event:'command',func:'addEventListener',args:['onStateChange'],id:'br'}])f.contentWindow?.postMessage(JSON.stringify(m),YT)};$('fr').replaceChildren(f)}
 else{const f=await rest(v);if(on===v)$('fr').innerHTML=f.map((u,n)=>`<img src="${esc(u)}" alt="" style="animation-delay:${-n*1.6}s">`).join('')+'<p>Preview stills. On blackroomus.com the full set plays right here.</p>'}};
const stop=()=>{if(tv.contains(document.activeElement))opener?.isConnected&&opener.focus({preventScroll:true});on=null;cine=false;shade.hidden=true;tv.hidden=true;$('fr').replaceChildren();label();touched=Date.now()};
const tabs={popular:1,radio:1,live:1},step=n=>{if(g!==from&&!docked){}const L=G[from],i=(L.indexOf(on)+n+L.length)%L.length;if(g!==from&&F.offsetWidth&&from in tabs)tab(from);play(L[i],{list:from})};
addEventListener('message',e=>{if(e.origin!==YT||e.source!==frame())return;try{const m=JSON.parse(e.data);if(m.event==='onStateChange'&&m.info===0)step(1)}catch{}});
$('tx').onclick=stop;$('tp').onclick=()=>step(-1);$('tq').onclick=()=>step(1);$('tb').onclick=()=>{if($('sets').hidden){cine=!cine;docked=null;follow()}else $('sets').scrollIntoView({behavior:calm.matches?'instant':'smooth'})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&on&&!document.querySelector('dialog[open]')&&!document.querySelector('#nav.open'))stop()});
let pr=0;const f2=()=>{if(!pr&&on)pr=requestAnimationFrame(()=>{pr=0;follow()})};addEventListener('scroll',f2,{passive:true});addEventListener('resize',f2);
$('vp').onclick=$('wall').onclick=()=>{if(on!==want)play(want)};

window.BRV={ALL,D,G,CN,play,name,mins,place,country,ready,frames,live};
const saved=fetch('content/videos.json').then(r=>r.json()).then(d=>d.sets).catch(()=>[]);
(async()=>{let d;if(live){const[a,b,c]=await Promise.all(['UULP'+CH,'UULF'+CH,RAVES].map(p=>list(p).catch(e=>(console.warn('Playlist',p,e),[]))));if(!a.length&&!b.length&&!c.length&&!(await saved).length)throw'no videos';d={popular:a.length?a:b,radio:b.filter(isRadio),live:c}}else{Object.keys(G).forEach(load);d=await(await fetch('videos-snapshot.json')).json()}
 {const m=new Map();for(const k of['radio','live','popular'])d[k].forEach(x=>{const o=m.get(x.id);o?o.views??=x.views:m.set(x.id,x)});
  /* the channel's lists stop at 50 each; the saved list holds every full set, so nothing is left out */
  for(const[id,title,n,u]of await saved){const o=m.get(id);D[id]??=`PT${n}M`;if(o)o.unsure=!!u;else m.set(id,{id,title,unsure:!!u,thumb:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`})}
  ALL.push(...m.values());for(const k in d)if(G[k])d[k]=d[k].map(x=>m.get(x.id))}
 for(const k in G)G[k]=d[k].slice(0,MAX);Object.assign(D,d.durations);if(!G.popular.length){G.popular=ALL.slice(0,MAX);G.popular.guess=true}
 for(const v of ALL)if(!/interview/i.test(v.title)){const k=country(v);if(k)(G['c:'+k]??=[]).push(v)}tab(['popular','radio','live'].find(k=>G[k]?.length)||'popular');dispatchEvent(new Event('sets'));
 if(live){const ids=ALL.filter(v=>!D[v.id]).map(v=>v.id);for(let i=0;i<ids.length;i+=45)Object.assign(D,(await(await fetch('/api/youtube/durations?ids='+ids.slice(i,i+45).join(','))).json()).durations);
  document.querySelectorAll('#flow li').forEach(l=>l.querySelector('em').textContent=mins(D[G[g][+l.dataset.i].id]));if(want)$('vm').textContent=meta(want)}
})().catch(e=>{console.warn('Videos',e);if(!ALL.length){$('vn').textContent='The videos are not loading';$('vm').textContent='Please try again in a few minutes.';$('vp').hidden=true}});
}
