/* Videos page: the map of every country with sets, and one row of sets per country.
   Each country stands as tall as the number of sets recorded there. Touch one and the page takes you to its row.
   The shapes come from content/map.json (scripts/nuevo/map-build.mjs); the sets, from videos.js. */
{
const $=i=>document.getElementById(i),B=window.BRV,{esc}=BRE,calm=matchMedia('(prefers-reduced-motion:reduce)'),ns='http://www.w3.org/2000/svg';
const svg=(t,a,p)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);p?.append(e);return e};
const sets=k=>B.G['c:'+k]||[],order=()=>Object.keys(B.CN).filter(k=>sets(k).length).sort((a,b)=>sets(b).length-sets(a).length);
/* the city, without the room */
const city=v=>{const p=B.place(v);return/, Miami$/.test(p)?'Miami':p};
const cities=k=>{const m=new Map();for(const v of sets(k)){const c=city(v);m.set(c,(m.get(c)||0)+1)}return[...m].sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
/* which side of its spot each name sits, so that neighbours never collide */
const SIDE={usa:0,mexico:-1,colombia:-1,venezuela:1,peru:-1,bolivia:1,chile:-1,argentina:1,spain:0},GAP={mexico:-1.5,colombia:7,venezuela:8,peru:7,bolivia:8,chile:4,argentina:9.5},DOWN={mexico:9.5};
const solid=(g,d,h,n)=>{for(let i=0;i<n;i++)svg('path',{d,class:'sd',style:`--i:${(i/n).toFixed(3)}`},g);svg('path',{d,class:'tp'},g);g.style.setProperty('--d',h)};
const deep=k=>+(1.1+Math.sqrt(sets(k).length)*.36).toFixed(2);

let M=null,wish=null,built=false;
const lift=(k,on)=>{$('mapc').querySelectorAll(`[data-c="${k}"]`).forEach(e=>e.classList.toggle('up',on));const L=on?k:null;
 $('mapn').textContent=L?B.CN[L]:'Pick a country';$('mapt').textContent=L?`${sets(L).length} sets`:'Every set, by the country it was played in.';$('mapw').textContent=L?cities(L).join(', '):''};
const drawMap=()=>{const box=$('mapc'),s=svg('svg',{viewBox:`0 -7 ${M.w} ${M.h+7}`,'aria-hidden':'true'});svg('path',{d:M.dots,class:'dots'},s);
 const O=Object.keys(M.shapes).filter(k=>sets(k).length).sort((a,b)=>M.at[a][1]-M.at[b][1]);
 for(const k of O){const g=svg('g',{class:'c','data-c':k},s);solid(g,M.shapes[k],deep(k),k==='spain'||k==='bolivia'?7:10)}
 box.replaceChildren(s);
 for(const k of O){const a=document.createElement('a'),n=sets(k).length,[x,y]=M.at[k],w=SIDE[k];a.href='videos/?country='+k;a.dataset.c=k;a.className='pin s'+(w<0?'l':w>0?'r':'c');a.style.cssText=`left:${((x+w*(GAP[k]||0))/M.w*100).toFixed(2)}%;top:${((y+7+(DOWN[k]||0)-(w?deep(k)*.6:k==='spain'?deep(k)+6:deep(k)))/(M.h+7)*100).toFixed(2)}%`;a.innerHTML=`<b>${esc(B.CN[k])}</b><span>${n}</span>`;a.setAttribute('aria-label',`${B.CN[k]}, ${n} sets`);box.append(a)}
 const k=e=>e.target.closest('[data-c]')?.dataset.c;let now=null;
 box.onpointerover=e=>{if(e.pointerType==='touch')return;const c=k(e);if(c===now)return;if(now)lift(now,false);now=c;if(c)lift(c,true)};box.onpointerleave=()=>{if(now)lift(now,false);now=null};
 box.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')&&k(e))lift(k(e),true)});box.addEventListener('focusout',e=>k(e)&&lift(k(e),false));
 box.addEventListener('click',e=>{const c=e.target.closest('g[data-c]');if(c)open(c.dataset.c)});
 new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){box.classList.add('in3');o.disconnect()}}),{threshold:.2}).observe(box)};

/* ---- rows ---- */
const mins=v=>B.mins(B.D[v.id]);
const card=(v,i,n)=>`<li><button class="vc" data-v="${esc(v.id)}" aria-label="Play ${esc(B.name(v.title))}"><span class="th"><img alt="" width="480" height="270" decoding="async">${n?`<b class="big">${i+1}</b>`:''}<em>${esc(mins(v))}</em></span><strong>${esc(B.name(v.title))}</strong><small>${esc(v.views?v.views+' views':B.place(v))}</small></button></li>`;
const pics=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;pics.unobserve(e.target);const v=B.ALL.find(v=>v.id===e.target.dataset.v),f=v?await B.ready(v):[];const im=e.target.querySelector('img');if(f.length&&im)im.src=f[0]}),{rootMargin:'300px 500px'});
const row=(key,head,L,num)=>{const s=document.createElement('section');s.className='crow';s.id='row-'+key.replace(':','-');s.innerHTML=`<div class="in chead">${head}<div class="cnav"><button aria-label="Previous sets"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 3 6 12l9 9"/></svg></button><button aria-label="Next sets"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 3 9 9-9 9"/></svg></button></div></div><ul class="ctrack"></ul>`;
 const U=s.querySelector('ul'),[p,n]=s.querySelectorAll('.cnav button');let list=L,at=0;
 const arrows=()=>{p.disabled=U.scrollLeft<8;n.disabled=at>=list.length&&U.scrollLeft+U.clientWidth>=U.scrollWidth-8};
 const more=()=>{if(at>=list.length)return;const e=list.slice(at,at+14);U.insertAdjacentHTML('beforeend',e.map((v,i)=>card(v,at+i,num)).join(''));[...U.children].slice(at).forEach(li=>pics.observe(li.firstChild));at+=e.length};
 const fill=l=>{list=l;at=0;U.replaceChildren();U.scrollLeft=0;more();arrows()};
 U.addEventListener('scroll',()=>{if(U.scrollLeft+U.clientWidth*2>U.scrollWidth)more();arrows()},{passive:true});
 const by=d=>{more();U.scrollBy({left:d*U.clientWidth*.8,behavior:calm.matches?'instant':'smooth'})};p.onclick=()=>by(-1);n.onclick=()=>by(1);
 s.addEventListener('click',e=>{const v=e.target.closest('[data-v]'),c=e.target.closest('[data-city]');
  if(v){const x=B.ALL.find(x=>x.id===v.dataset.v);B.G['row']=list;if(x)B.play(x,{list:'row',cine:true})}
  else if(c){s.querySelectorAll('[data-city]').forEach(b=>b.setAttribute('aria-pressed',b===c));fill(c.dataset.city?L.filter(v=>city(v)===c.dataset.city):L)}});
 fill(L);new ResizeObserver(arrows).observe(U);return s};
/* a card shows three moments of its set while the mouse rests on it */
const alive=box=>{let t=0,now=null;box.addEventListener('pointerover',async e=>{const b=e.target.closest('.vc');if(b===now||e.pointerType==='touch'||calm.matches)return;now=b;clearInterval(t);if(!b)return;const im=b.querySelector('img'),v=B.ALL.find(v=>v.id===b.dataset.v),f=B.live?[1,3,2].map(n=>`https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hq${n}.jpg`):await B.frames(v);if(now!==b||f.length<2)return;f.forEach(u=>new Image().src=u);let i=0;t=setInterval(()=>im.src=f[i++%f.length],650)});
 box.addEventListener('pointerleave',()=>{now=null;clearInterval(t)})};
const icon=k=>{const d=M?.shapes[k];if(!d)return'';const n=d.match(/-?[\d.]+/g).map(Number),X=n.filter((_,i)=>i%2===0),Y=n.filter((_,i)=>i%2),x=Math.min(...X),y=Math.min(...Y),w=Math.max(...X)-x,h=Math.max(...Y)-y,m=Math.max(w,h),u=m*.13;
 return`<svg class="cico" viewBox="${(x-(m-w)/2).toFixed(1)} ${(y-(m-h)/2-u).toFixed(1)} ${m.toFixed(1)} ${(m+u*1.2).toFixed(1)}" aria-hidden="true"><g class="c" style="--d:${u.toFixed(2)}">${[...Array(8)].map((_,i)=>`<path d="${d}" class="sd" style="--i:${i/8}"/>`).join('')}<path d="${d}" class="tp"/></g></svg>`};
const build=()=>{if(built)return;const O=order();if(!O.length)return;built=true;if(M)drawMap();else $('mapc').hidden=true;
 $('mapl').innerHTML=O.map(k=>`<li><a href="videos/?country=${k}" data-c="${k}">${esc(B.CN[k])} <span>${sets(k).length}</span></a></li>`).join('');
 const R=$('rows'),pop=B.G.popular,liveL=B.G.live;R.replaceChildren();
 if(pop.length&&!pop.guess)R.append(row('popular','<div><h2>Most watched</h2></div>',pop,true));
 for(const k of O){const C=cities(k),n=sets(k).length;
  R.append(row('c:'+k,`${icon(k)}<div><h2 tabindex="-1">${esc(B.CN[k])}</h2><p>${n} sets</p>${C.length>1?`<div class="chips" role="group" aria-label="City"><button data-city="" aria-pressed="true">All</button>${C.map(c=>`<button data-city="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>`:`<p class="ct">${esc(C[0])}</p>`}</div>`,sets(k)))}
 if(liveL.length)R.append(row('live','<div><h2>Live events</h2></div>',liveL));
 alive(R);go()};
/* ---- arriving ---- */
const go=()=>{if(!built||!wish||$('worldv').hidden)return;const s=$('row-c-'+wish);wish=null;if(!s)return;s.scrollIntoView({behavior:calm.matches?'instant':'smooth',block:'start'});s.classList.remove('hit');void s.offsetWidth;s.classList.add('hit');s.querySelector('h2').focus({preventScroll:true})};
const open=k=>{wish=k;if($('worldv').hidden){const a=document.createElement('a');a.href='videos/?country='+k;document.body.append(a);a.click();a.remove();return}
 if(B.live)try{history.replaceState(history.state,'',location.pathname+'?country='+k)}catch{}go()};
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="?country="]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;const k=a.getAttribute('href').split('country=')[1];if(!$('worldv').hidden){e.preventDefault();e.stopPropagation();open(k)}else wish=k},true);
addEventListener('page',e=>{if(e.detail?.route!=='videos'){wish=null;return}const k=new URLSearchParams(location.search).get('country');if(k&&!history.state?.y)wish??=k;if(wish)requestAnimationFrame(go)});
const start=()=>Promise.resolve(M||fetch('content/map.json').then(r=>r.json()).then(d=>M=d).catch(()=>{})).then(build);
B.ALL.length?start():addEventListener('sets',start,{once:true});
}
