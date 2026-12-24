/* The page of the Third Anniversary Fest (address anniversary/) and the ways in to it from the front and events pages.
   Date, time, venue, price, flyer and text come from the Kong feed by the event's id; SAVED is what is shown when nothing answers.
   The body is drawn by the shared block below, here and in server/nuevo-anniversary.js. Loaded after extras.js and before pages.js.
   Room for the notification form: <div data-notify="anniversary"></div>, there until the night is over. */
{
/* shared:start  No window, no document: the server runs this block on its own. */
const AN=(()=>{
const ID='269c7fb0-1809-40b6-b4ef-dae5abb0fea0',HOURS=8,HOUR=36e5;
const SAVED={id:ID,title:'Black Room Third Anniversary Fest',date:'2027-01-22',time:'7:00 PM',venue:'Casa Nube Wynwood',address:'2060 NW 1st Ave, Miami, FL 33127, USA',minPrice:'10.00',maxPrice:'30.00',image:'https://kongnightlife.com/api/objects/public/uploads/1797203097584-567515991.png'};
/* as printed on the flyer, in its order. [name, resident page] */
const LINE=[[['Domnrob','domnrob'],['Fede Barga'],['Felizeta b2b Fiuza'],['Franky de Rey'],['H1MOD [Live]'],['Kujo b2b V1FRO'],['Lucho'],['Spice Crime b2b Violeta'],['Yari'],['Ziur']],
 [['Aneurysm'],['Cûltûs Vîs b2b Dadrev','dadrev'],['Curly'],['Døffy'],['Ez Miel'],['iCKY'],['Instinct b2b Tektroidgrl'],['Nick Nunez'],['Nishikigoi'],['V.Seven b2b Proletar','proletar']]];
const HEAD=['Arweenn','Caravel'],ROOMS=[['red','Red Room','Hard Techno'],['frag','Fragmented','Hardgroove & Groovy Techno'],['zap','Zaperoco','Latin Rhythms & Bounce'],['mew','Mew & Friends','House']];
const OUT=['Independent brands','Local artists','Food vendors','Spaces to recharge between sets'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);

/* ---- Miami's clock, whatever the reader's own says ---- */
const F=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
const wall=ms=>{const p={};for(const x of F.formatToParts(ms))p[x.type]=+x.value;return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)};
const day=ms=>new Date(wall(ms)).toISOString().slice(0,10);
const iso=e=>(String(e.date||e.parsedDate||'').match(/\d{4}-\d{2}-\d{2}/)||[''])[0];
/* the instant it starts, or null when Kong gives no readable time */
const start=e=>{const m=/^\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m/i.exec(e.time||''),d=iso(e).split('-');if(!m||d.length<3)return null;
 const want=Date.UTC(d[0],d[1]-1,d[2],m[1]%12+(/p/i.test(m[3])?12:0),+(m[2]||0));let t=want;for(let i=0;i<3;i++)t=want-(wall(t)-t);return t};
const end=e=>{const s=start(e);return s===null?null:s+HOURS*HOUR};
/* before, tonight, now, over */
const phase=(e,now=Date.now())=>{const s=start(e),d=iso(e),t=day(now);if(s===null)return!d||d>t?'before':d===t?'tonight':'over';return now>=s+HOURS*HOUR?'over':now>=s?'now':d===t?'tonight':'before'};

/* ---- words made from the event ---- */
const nice=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'';
const money=n=>'$'+String(n).replace(/\.00$/,''),place=e=>String(e.venue||e.location||'').replace(/ - Event Space$/,'')||'Miami',hour=e=>String(e.time||'').replace(':00','');
const price=e=>+e.minPrice>0?money(e.minPrice)+(+e.maxPrice>+e.minPrice?' to '+money(e.maxPrice):''):/^\$\d/.test(e.price||'')?'From '+e.price:'';
const url=e=>/^https:\/\/(www\.)?kongnightlife\.com\//.test(e.ticketUrl||'')?e.ticketUrl:'https://kongnightlife.com/event/'+ID;
const pic=e=>{const u=/^https:\/\//.test(e.image||'')?e.image:SAVED.image;return u.split('?')[0]===SAVED.image?'anni-flyer.webp':u};
const addr=e=>String(e.address||SAVED.address).replace(/, USA$/,''),map=(to,from)=>'https://www.google.com/maps?'+(from?`saddr=${encodeURIComponent(from)}&daddr=`:'q=')+encodeURIComponent(to)+'&output=embed';
const where=e=>`${place(e)}, ${addr(e)}`;
const text=e=>String(e.description||'').replace(/[\p{Extended_Pictographic}\uFE0F\u{1F1E6}-\u{1F1FF}]/gu,'').split(/\n+/).map(s=>s.trim()).filter(Boolean).map(s=>`<p>${esc(s)}</p>`).join('');
const words=e=>{const t=String(e.title||SAVED.title).trim(),m=/^(Black Room)\s+(.+)$/i.exec(t),r=(m?m[2]:t).split(/\s+/);return{html:(m?`<span class="an-br">${esc(m[1])} </span>`:'')+r.map(w=>`<span>${esc(w)} </span>`).join(''),n:Math.max(8,...r.map(w=>w.length))}};
const lead=(e,p=phase(e))=>p==='over'?'Our third anniversary at Casa Nube Wynwood. See the photos and the sets.':`${nice(iso(e))}${e.time?', '+hour(e):''}. ${place(e)}, Miami.`;
const said={before:'',tonight:'Tonight',now:'Happening now',over:''};

const btn=(e,c='')=>`<a class="btn ${c}" data-f="buy" href="${esc(url(e))}" data-n="${esc(e.title)}">Get tickets</a>`;
const unit=(k,w)=>`<div data-u="${k}"><b class="big" translate="no">00</b><span>${w}</span></div>`;
const view=(e,p=phase(e))=>{const over=p==='over',T=words(e);return`<div class="an" data-ph="${p}">
<section class="an-top">
 <div class="an-w" aria-hidden="true"><i class="an-sky"></i><div class="an-cam"><i></i><i></i><i></i></div><img class="an-hand" src="anni-hand-1600.webp" srcset="anni-hand-900.webp 900w,anni-hand-1600.webp 1600w" sizes="(max-width:820px) 900px,100vw" width="1600" height="1210" alt="" fetchpriority="high"><i class="an-dark"></i></div>
 <div class="an-tx">
  <h1 tabindex="-1" translate="no" style="--n:${T.n}">${T.html}</h1>
  <div class="an-base">
   <p class="an-when"><b data-f="date">${esc(nice(iso(e)))}</b><span data-f="time"${e.time?'':' hidden'}>${esc(hour(e))}</span><span data-f="venue" translate="no">${esc(place(e))}</span></p>
   ${over?`<p class="big an-said">That was year three</p><div class="go"><a class="btn" href="gallery/">See the gallery</a><a class="btn o" href="videos/">Watch videos</a></div>`
   :`<div class="an-cd"><p class="big an-said" data-f="said"${said[p]?'':' hidden'}>${said[p]}</p><div class="an-clock" role="timer" aria-label="Time left until it starts" hidden>${unit('d','days')}${unit('h','hours')}${unit('m','min')}${unit('s','sec')}</div></div>
   <div class="an-act">${btn(e)}<p class="an-pr"><span data-f="price">${esc(price(e))}</span> <span>One ticket, all four stages.</span></p>
   <div class="an-two"><button class="btn o" type="button" data-a="cal">Add to calendar</button><button class="btn o" type="button" data-a="share">Share</button></div></div>`}
  </div>
 </div>
</section>
<section class="an-line"><div class="in">
 <div class="tilt"><div class="slab"><b></b><i class="sh"></i><i></i><i style="transform:translateZ(6px)"></i><i style="transform:translateZ(12px)"></i><img data-f="flyer" src="${esc(pic(e))}" alt="${esc('Flyer for '+e.title)}" width="800" height="1000" loading="lazy" decoding="async"><u></u></div></div>
 <div><h2 translate="no">${HEAD.map(n=>`<span>${n}</span>`).join(' ')}</h2><p class="an-lead">${over?'They headlined four stages of international and local talent.':'They headline four stages of international and local talent.'}</p>
 ${LINE.map((L,i)=>`<ul class="big an-n${i}" translate="no">${L.map(([n,r])=>`<li>${r?`<a href="residents/${r}/">${esc(n)}</a>`:esc(n)}</li>`).join(' ')}</ul>`).join('')}</div>
</div></section>
<section class="an-rooms"><div class="in"><h2>Four stages</h2></div>
 <ul>${ROOMS.map(([k,n,g])=>`<li class="rm ${k}"><div class="bx" aria-hidden="true"><i class="bk"></i><i class="wl"></i><i class="wr"></i><i class="ce"></i><i class="fl"></i><i class="x1"></i><i class="x2"></i></div><div class="nm"><h3 class="big" translate="no" aria-label="${esc(n)}" data-t="${esc(n)}">${k==='zap'?[...n].map((c,i)=>`<i aria-hidden="true" style="--i:${i}">${c}</i>`).join(''):`<span>${esc(n)}</span>`}</h3><p translate="no">${esc(g)}</p></div></li>`).join('')}</ul></section>
${over?'':`<div class="in" data-notify="anniversary"></div>`}
<section class="an-out"><div class="in"><div><h2>Step outside</h2><p class="an-lead">Beyond the dance floors there is an outdoor marketplace.</p><ul class="an-mk">${OUT.map(o=>`<li>${o}</li>`).join('')}</ul></div>
 <div class="an-ph"><img src="media/photos/640/z-o5k3p32aaa56.webp" alt="The crowd in front of an outdoor stage at night" width="640" height="427" loading="lazy"><img src="media/photos/640/z-cx8mt7fad1e5.webp" alt="Hands up in front of the Black Room screen" width="640" height="427" loading="lazy"><p>Our II Anniversary Fest, in the same place in 2025. <a class="lnk" href="gallery/ii-anniversary-fest/">See the photos</a></p></div></div></section>
${over?'':`<section class="an-ask"><div class="in two"><h2>Before you come</h2><div>
 ${[['When does it start?',`<span data-f="date">${esc(nice(iso(e)))}</span>, <span data-f="at"${e.time?'':' hidden'}>${esc(hour(e))}</span> <span>Miami time. There are eight hours of music.</span>`],
 ['How much is a ticket?',`<span data-f="price">${esc(price(e))}</span>. <span>Tickets are sold by KONG, and its page opens right here.</span>`],
 ['Does one ticket cover every stage?','Yes. One ticket gives you access to all four stages.'],
 ['Is there an age limit?','It is for people 18 and over. Your physical ID is required.'],
 ['Can I get a refund?','No. All ticket sales are final.'],
 ['Will there be food?','Yes. There are food vendors in the outdoor marketplace.'],
 ['What are the house rules?','No racism, sexism, homophobia, transphobia or hate of any kind.'],
 ['Something else?','<span>Write to us on Instagram:</span> <a href="https://instagram.com/blackroom.us">@blackroom.us</a>']].map(([q,a],i)=>`<details${i<2?' open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}
 <details data-f="desc"${e.description?'':' hidden'}><summary>The full event text</summary><div class="an-desc" translate="no">${text(e)}</div></details></div></div></section>
<section class="an-map" id="an-map"><div class="in two"><div><h2 data-f="venue" translate="no">${esc(place(e))}</h2><p class="an-lead" data-f="addr" translate="no">${esc(addr(e))}</p><button class="btn o" type="button" data-a="addr">Copy address</button>
 <form class="an-dir" hidden><label for="an-from">Where are you coming from?</label><div><input class="fld" id="an-from" name="from" autocomplete="off" required><button class="btn">Get directions</button></div><small>Google Maps draws the route here, in this page.</small></form></div>
 <iframe title="Map" src="${esc(map(where(e)))}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms" referrerpolicy="no-referrer-when-downgrade"></iframe></div></section>
<aside class="an-bar" aria-label="Tickets"><p><b data-f="date">${esc(nice(iso(e)))}</b><span data-f="left"></span></p>${btn(e)}</aside>`}
<p class="an-live" role="status"></p></div>`};
return{ID,SAVED,HEAD,LINE,esc,iso,start,end,phase,nice,price,hour,place,addr,where,map,url,pic,text,lead,said,view,doc:e=>`${e.title||SAVED.title}, ${nice(iso(e)).replace(/^\w+, /,'')} | Black Room`}})();
/* shared:end */

const live=window.BR_LIVE!==false,base=document.baseURI,$=(s,r=document)=>r.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)');
let ev={...AN.SAVED},text='',root=null,timer=0,frame=0;
const over=()=>AN.phase(ev)==='over';

/* ---- the event: the feed first, then the server's list, then the saved file ---- */
const flat=s=>String(s||'').replace(/[^\p{L}\p{N}]/gu,'');
const take=e=>{if(!e||e.id!==AN.ID||!AN.iso(e))return;const n={...ev};for(const k of['title','time','venue','address','minPrice','maxPrice','price','ticketUrl'])if(e[k]!=null&&e[k]!=='')n[k]=e[k];
 n.date=AN.iso(e);n.image=e.image||e.imageUrl||n.image;
 /* the feed gives the text in one line; the saved copy keeps the paragraphs, so it is used while it says the same */
 const d=e.description||'';if(d)n.description=text&&!/\n/.test(d)&&flat(d)===flat(text)?text:d;ev=n;draw()};
const fromFeed=()=>{const e=(window.BRE?.now||[]).find(e=>e.id===AN.ID);if(e){take(e);return true}};
let asked=0;const more=async()=>{if(asked)return;asked=1;for(const u of live?['/api/past-events','past-events.json']:['past-events.json'])try{const r=await fetch(new URL(u,base));if(!r.ok||!/json/.test(r.headers.get('content-type')||''))continue;const e=((await r.json()).events||[]).find(e=>e.id===AN.ID);if(!e)continue;
  if(/\n/.test(e.description||''))text=e.description;if(!fromFeed())take(e);return}catch{}};
addEventListener('kong',fromFeed);

/* ---- drawing: fields are changed in place, so nothing the reader opened is lost ---- */
const put=(k,v)=>root.querySelectorAll(`[data-f="${k}"]`).forEach(n=>{if(n.dataset.v===v)return;n.dataset.v=v;n.textContent=v;n.hidden=!v});
const draw=()=>{home();if(!root)return;const p=AN.phase(ev);
 if((p==='over')!==(root.dataset.ph==='over')){show();return}
 root.dataset.ph=p;put('date',AN.nice(AN.iso(ev)));put('time',AN.hour(ev));put('at',AN.hour(ev));put('venue',AN.place(ev));
 const f=$('[data-f=flyer]',root),u=AN.pic(ev);if(f&&f.getAttribute('src')!==u)f.src=u;
 if(p==='over')return;const pr=AN.price(ev);put('price',pr);put('addr',AN.addr(ev));
 root.querySelectorAll('[data-f=buy]').forEach(a=>{a.href=AN.url(ev);a.dataset.n=ev.title});
 const d=$('[data-f=desc]',root),t=AN.text(ev);if(d&&d._t!==t){d._t=t;d.hidden=!t;$('.an-desc',d).innerHTML=t}
 const m=$('iframe',root),q=AN.map(AN.where(ev));if(m&&!m.dataset.route&&m.getAttribute('src')!==q)m.src=q;tick()};
const two=n=>String(n).padStart(2,'0');
const tick=()=>{if(!root||document.hidden)return;const p=AN.phase(ev);if(p!==root.dataset.ph){if(p==='over'){draw();return}root.dataset.ph=p}
 if(p==='over')return;const s=AN.start(ev),ms=s===null?0:Math.max(0,s-Date.now()),n=Math.floor(ms/1e3),c=$('.an-clock',root),v={d:Math.floor(n/86400),h:Math.floor(n/3600)%24,m:Math.floor(n/60)%60,s:n%60};
 put('said',AN.said[p]);c.hidden=!ms;
 for(const k in v){const b=$(`[data-u=${k}]`,c),t=k==='d'?String(v[k]):two(v[k]);if(b.dataset.v!==t){b.dataset.v=t;b.firstChild.innerHTML=[...t].map(x=>`<i>${x}</i>`).join('')}}
 $('[data-u=d]',c).hidden=!v.d;
 const D=Math.round((Date.parse(AN.iso(ev))-Date.parse(BRE.today()))/864e5);put('left',p==='before'?D>1?`${D} days to go`:D===1?'Tomorrow':'':AN.said[p])};
const say=t=>{const s=$('.an-live',root);if(s){s.textContent='';setTimeout(()=>s.textContent=t,30)}};
const flash=(b,t)=>{b._w??=b.textContent;b.textContent=t;say(t);clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent=b._w;b._w=undefined},2600)};
/* when the browser will not copy, the words are shown so they can be picked by hand */
const copy=async(b,t,ok)=>{try{await navigator.clipboard.writeText(t);flash(b,ok)}catch{let o=b.parentNode.querySelector('.an-copy');if(!o){o=document.createElement('input');o.className='fld an-copy';o.readOnly=true;o.setAttribute('aria-label','Copy this');b.parentNode.append(o)}o.value=t;o.focus();o.select()}};

/* ---- calendar file, times in UTC so every calendar shows the right hour ---- */
const ics=()=>{const u=ms=>new Date(ms).toISOString().replace(/[-:]|\.\d+/g,''),x=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n'),s=AN.start(ev),d=AN.iso(ev).replace(/-/g,''),link=new URL('anniversary/',base).href;
 const nx=new Date(Date.parse(AN.iso(ev))+864e5).toISOString().slice(0,10).replace(/-/g,'');
 const fold=l=>{const o=[];let c='',n=0;for(const ch of l){const w=new TextEncoder().encode(ch).length;if(n+w>74){o.push(c);c=' ';n=1}c+=ch;n+=w}o.push(c);return o.join('\r\n')};
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Black Room//Anniversary//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+AN.ID+'@blackroomus.com','DTSTAMP:'+u(Date.now()),
  ...(s===null?['DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+nx]:['DTSTART:'+u(s),'DTEND:'+u(AN.end(ev))]),'SUMMARY:'+x(ev.title),'LOCATION:'+x(AN.where(ev)),'DESCRIPTION:'+x((window.BRL?.lang==='es'?'Mayores de 18. Lleva tu identificación física. ':'18 and over. Bring your physical ID. ')+link),'URL:'+link,'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')};
const act={
 cal(b){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([ics()],{type:'text/calendar;charset=utf-8'}));a.href=u;a.download='black-room-third-anniversary.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4);flash(b,'Calendar file ready')},
 async share(b){const url=new URL('anniversary/',base).href,d={title:ev.title,text:`${ev.title}. ${window.BRL?.lang==='es'?new Date(AN.iso(ev)+'T12:00:00Z').toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}):AN.nice(AN.iso(ev))}, ${AN.hour(ev)}, ${AN.place(ev)}.`,url};
  if(navigator.share)try{await navigator.share(d);return}catch(e){if(e?.name==='AbortError')return}copy(b,url,'Link copied')},
 addr(b){copy(b,AN.where(ev),'Address copied')}};

/* ---- life of the page ---- */
const pose=()=>{frame=0;const t=root&&$('.an-top',root);if(!t||calm.matches)return;const p=Math.min(1,Math.max(0,scrollY/t.offsetHeight));if(t._p!==p){t._p=p;$('.an-w',t).style.setProperty('--p',p.toFixed(4))}
 for(const r of root.querySelectorAll('.rm.on')){const b=r.getBoundingClientRect();r.style.setProperty('--y',((b.top+b.height/2-innerHeight/2)/innerHeight).toFixed(3))}};
addEventListener('scroll',()=>{if(root&&!frame)frame=requestAnimationFrame(pose)},{passive:true});
let io=null;const wire=()=>{root=$('#pg .an');if(!root)return;document.body.classList.add('anni');document.body.classList.toggle('sell',root.dataset.ph!=='over');
 const f=$('.an-dir',root);if(f){f.hidden=false;f.onsubmit=e=>{e.preventDefault();const v=f.from.value.trim(),m=$('iframe',root);if(!v)return;m.dataset.route=1;m.src=AN.map(AN.where(ev),v);m.scrollIntoView({block:'center',behavior:calm.matches?'instant':'smooth'})}}
 root.onclick=e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b)};
 io?.disconnect();io=new IntersectionObserver(L=>{for(const x of L){if(x.target.matches('.rm'))x.target.classList.toggle('on',x.isIntersecting);else $('.an-bar',root)?.classList.toggle('up',!x.isIntersecting)}pose()});
 root.querySelectorAll('.rm').forEach(r=>io.observe(r));const h=$('.an-act .btn',root);if(h)io.observe(h);
 root.querySelectorAll('.rm').forEach(r=>{r.onpointermove=e=>{if(e.pointerType==='touch'||calm.matches)return;const b=r.getBoundingClientRect();r.style.setProperty('--x',((e.clientX-b.left)/b.width-.5).toFixed(3))};r.onpointerleave=()=>r.style.setProperty('--x',0)});
 clearInterval(timer);timer=setInterval(tick,1000);draw();pose()};
const show=()=>{$('#pg').innerHTML=AN.view(ev);wire()};
const css=()=>{let l=$('link[href$="anniversary.css"]');if(l&&(l.sheet||l._ok))return;return new Promise(ok=>{if(!l){l=document.createElement('link');l.rel='stylesheet';l.href=new URL('anniversary.css',base).href;document.head.append(l)}l.addEventListener('load',()=>{l._ok=1;ok()});l.addEventListener('error',ok);setTimeout(ok,4000)})};
if(window.BRX)BRX.pages.anniversary=async()=>{more();fromFeed();await css();return['Third Anniversary Fest',AN.lead(ev),AN.view(ev),wire,AN.doc(ev)]};
let first=true;addEventListener('page',e=>{const{route,id}=e.detail,was=first;first=false;
 if(route==='anniversary'){if(!was)$('.an h1',root)?.focus({preventScroll:true})}
 else if(root||document.body.classList.contains('anni')){root=null;clearInterval(timer);io?.disconnect();document.body.classList.remove('anni','sell');dispatchEvent(new Event('resize'))}
 if(route==='home')home();
 if(route==='event'&&String(id||'').slice(0,8)===AN.ID.slice(0,8)&&!over())$('#pg .go')?.insertAdjacentHTML('beforeend','<a class="btn o" href="anniversary/">See the full night</a>')});
document.addEventListener('visibilitychange',tick);
addEventListener('pageshow',tick);

/* ---- ways in, only until the night is over ---- */
/* events.js asks this for every upcoming event: the address of its special page, or '' */
window.BRANNI=e=>e?.id===AN.ID&&AN.phase({...ev,...e})!=='over'?'anniversary/':'';
const home=()=>{const a=$('#copy .go a');if(!a)return;a._h??=[a.getAttribute('href'),a.textContent];const on=!over(),w=on?['anniversary/','Third Anniversary']:a._h;if(a.dataset.w!==w[1]){a.dataset.w=w[1];a.setAttribute('href',w[0]);a.textContent=w[1]}};
home();
}
