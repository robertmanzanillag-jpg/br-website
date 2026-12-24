/* Pages, cart, tickets and photo viewer. Everything opens inside the site: one document, one tab, and a set keeps playing
   while you move around. Live, each page has a real address under <base href> (residents/dadrev/); in the offline preview it is a #name. */
{
const $=i=>document.getElementById(i),live=window.BR_LIVE!==false,{esc,iso,nice,left,today}=BRE,calm=matchMedia('(prefers-reduced-motion:reduce)');
const J=(u,o)=>fetch(u,o).then(r=>{if(!r.ok)throw r.status;return r.json()}),main=document.querySelector('main'),pg=$('pg');
const arrow=(l,d)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="${d}"/></svg>`;
/* pictures: the site's own files when live, a saved sample in this preview */
const packed={},pack=f=>packed[f]??=J(f).then(o=>{for(const k in o)o[k]=URL.createObjectURL(new Blob([Uint8Array.from(atob(o[k]),c=>c.charCodeAt(0))],{type:f.startsWith('ph/')?'image/avif':'image/jpeg'}));return o});
const src=async(kind,k,url)=>live?url:kind==='g:'?(await pack(packOf(k)))[k]||'':(await pack('pics.json'))[kind+k]||'';
/* the offline preview keeps its photos in packs of 60 per album */
const where=new Map(),packOf=k=>where.get(k)||'ph/covers.json';
const seen=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;seen.unobserve(e.target);const m=e.target,u=await src(m.dataset.k,m.dataset.v,m.dataset.u);if(!u){m.closest('button,li')?.remove();return}if(live&&m.dataset.k==='g:'){const n=[];m.onerror=()=>{const x=n.length<4&&BRM.fallback?.(m.dataset.v,800,m.src);if(x&&!n.includes(x)&&x!==m.src){n.push(x);m.src=x}else{m.onerror=null;(m.closest('[data-lb]')||m).remove()}}}m.src=u}),{rootMargin:'500px'});
const pic=(kind,k,url,alt='')=>`<img data-k="${kind}" data-v="${esc(k)}" data-u="${esc(url)}" alt="${esc(alt)}">`;
const wake=r=>r.querySelectorAll('img[data-k]').forEach(i=>seen.observe(i));

/* ---- side panel ---- */
const sheet=$('sheet'),open=(t,h)=>{$('st').textContent=t;$('sb').innerHTML=h;if(!sheet.open)sheet.showModal()};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.x'))d.close()}));sheet.onclose=()=>$('sb').innerHTML='';
const copyBtn=t=>`<button class="btn" data-copy="${esc(t)}">Copy</button>`;
$('sb').addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copied'}catch{b.textContent=b.dataset.copy}});
const tickets=(u,n)=>open('Tickets',live?`<iframe src="${esc(u)}" title="Tickets on KONG" allow="payment; clipboard-write"></iframe>`:`<div class="bd"><p style="font-size:22px;font-weight:700">${esc(n||'')}</p><p>On blackroomus.com the KONG ticket page opens right here, in this panel, so people buy without leaving the site.</p><p style="color:var(--mute)">This preview can't load other sites.</p></div>`);
const social=u=>{const h=new URL(u).hostname.replace(/^www\.|^on\./,''),n=/insta/.test(h)?'Instagram':/tiktok/.test(h)?'TikTok':/soundcloud/.test(h)?'SoundCloud':/youtu/.test(h)?'YouTube':/bandcamp/.test(h)?'Bandcamp':h;const at=/bandcamp/.test(h)?h:/on\.sound/.test(u)?'':'@'+new URL(u).pathname.split('/').filter(Boolean)[0]?.replace(/^@/,'');
 open(n,`<div class="bd">${at?`<p class="big" style="font-size:44px;overflow-wrap:anywhere">${esc(at)}</p>`:''}<p>Copy the link and open it in your app. This page stays where it is.</p><p style="color:var(--mute);overflow-wrap:anywhere">${esc(u)}</p>${copyBtn(u)}</div>`)};

/* ---- pages ---- */
/* shared:start  Words and page bodies used both here and by scripts/nuevo/build-pages.mjs and server/nuevo-routes.js,
   which run this block on its own. Keep it free of window, document and anything declared outside it. */
const SH=(()=>{
const R={zamurai:{n:'Zamurai',t:'Argentine DJ and producer, Miami',p:['zamurai-1','zam-1','zam-3','zam-5','zam-7','zamurai-3'],h:'zamurai.jpg',v:['zamurai/zam-clip-1','zamurai/zam-clip-2','zamurai/zam-clip-3'],l:['https://www.instagram.com/zamuraii','https://on.soundcloud.com/JPmQOLtt6QLGVBI7xV'],b:['Zamurai is an Argentine DJ and producer who has crafted a sound as precise and versatile as it is visceral. She channels raw emotion through hypnotic rhythms and deep grooves that come alive on the dance floor. Over the past few years she has left her mark on clubs, basements, and warehouses across Argentina and the United States.','With Latin roots and a lifelong passion for movement and music, her sets balance tension and release: rooted in techno, always flirting with trance, tribal sounds, and bass-heavy textures.','Creator of Digital Funk, a radio and podcast space that celebrates musical expansion and real connection between artists from around the world.']},
proletar:{n:'Proletar',t:'Romanian-born, Miami-based',p:['proletar-1','proletar-2','proletar-3'],h:'proletar.jpg',v:[],l:['https://www.instagram.com/proletar.ro','https://on.soundcloud.com/8dMiv4b9vgLbVuyzC4'],b:["24 year old Romanian-born, Miami-based PROLETAR is Black Room's second ever resident and a force to be reckoned with in South Florida's underground. With nearly half a decade of experience playing clubs, bars, warehouses, festivals and everything in between, they boast a sizable resume spanning two continents, with gigs like Space's The Ground and Floyd, iiiPoints, iiiJoints, Fetichista in Romania, and SAGEWERK in Germany.","They've provided support for artists like Henry Brooks, Francois X, Cera Khin, MCMLXXXV, and more."]},
dadrev:{n:'Dadrev',t:'Colombian-born DJ and producer, Miami',p:['dadrev-1','dadrev-2','dadrev-4','dadrev-5','dadrev-7','dadrev-9'],h:'dadrev.jpg',v:['dadrev/dadrev-promo-1','dadrev/dadrev-promo-2','dadrev/dadrev-clip-3'],l:['https://www.instagram.com/dadrev_','https://dadrev1.bandcamp.com'],b:['Born in Bogotá, Colombia, Dadrev developed a love for music from an early age, especially electronic music. Having been producing for over 8 years, he made the switch to techno after stumbling into an underground rave in Miami. He has shared the stage with Gravedgr, Neon Graveyard, Tanja Miju, Pisapia, Gianni Di Bernardo, Niotech, and many more.','He has played at notable clubs across Miami, New York, Philadelphia, and Tampa, as well as Mexico, Colombia, Chile, and beyond. His music has been supported by Charlie Sparks, Caravel, Vendex, Lee Ann Roberts, and many others.','Specializing in Schranz, Hard Techno, and Hypnotic Groovy Techno, Dadrev makes it his mission to keep the dance floor energetic and leave ravers begging for more.']},
domnrob:{n:'Domnrob',t:'Venezuelan duo, founders of Black Room',p:['domnrob-1','dom-1','dom-3','dom-5','dom-8','domnrob-2'],h:'domnrob.jpg',v:['domnrob/dom-m2miami','domnrob/dom-clubspace','domnrob/dom-cadzow'],l:['https://www.instagram.com/domnrob','https://on.soundcloud.com/mcKbmAryXFUUYEcUHu','https://youtube.com/@domnrob.'],b:['Meet DOMNROB, the dynamic duo from Venezuela now taking the Miami scene by storm. Their sets blend hyper, psy, and industrial sounds into an immersive experience that hits different every time. Beyond the decks, these 24 and 23-year-olds are dedicated event promoters and the founders of Black Room, the techno radio and collective.','They have shared the stage with ALIGNMENT, FATIMA HAJJI, BLK, PISAPIA, KANDER, DON WOEZIK, NEON GRAVEYARD, and many others, building a reputation for infectious energy and pulsating beats that leave crowds craving more.']}};
const T={home:['Black Room','Independent underground techno from Miami. Live events, radio and residents since 2023.'],events:['Events','Every date we have coming up, the calendar, and the nights behind us.'],videos:['Videos','Radio sessions and live sets, all playing right here.'],residents:['Residents','They carry our sound across radio, our nights and guest dates.'],gallery:['Gallery','Photos from the floor, one album per night.'],shop:['Shop','The four Black Room T-shirts. Turn them, pick a size, take one home.'],academy:['Academy','Learn to DJ with the people who run the room.'],about:['About','Miami, since 2023.'],faq:['FAQ','Tickets, radio and shop.'],privacy:['Privacy','How we handle your information.'],terms:['Terms','The rules of using this site.'],cookies:['Cookies','What we store in your browser.'],calendar:['Calendar','Black Room nights and radio days, month by month.']};
/* longer names for the browser tab and for Google */
const DT={home:'Black Room | Miami Underground Techno',events:'Techno events in Miami | Black Room',calendar:'Event and radio calendar | Black Room',videos:'Techno sets and radio sessions | Black Room',residents:'Resident DJs | Black Room',gallery:'Event photos | Black Room',shop:'T-shirts | Black Room',academy:'DJ academy | Black Room'};
const FAQ=[['What is the age requirement?','Live events are 18+ with a valid photo ID unless the event listing says otherwise. Black Room Radio sessions may be open to all ages.'],['Are tickets refundable or transferable?','Refund and transfer rules depend on the event and are shown on its ticket page on KONG. Tickets are generally non-refundable unless an event is cancelled; check the specific listing before purchase.'],['Is there a dress code?','Come as you are. There are no sportswear restrictions unless an event listing says otherwise. The venue may refuse entry under its own admission policy.'],['Where is the event?','The location and venue details are announced on each event page. For events with a location released later, follow the instructions on the ticket listing.'],['How do I buy tickets?','Choose a night on our <a href="events/">Events page</a> and use its ticket button. Black Room tickets are sold through KONG; KONG’s terms and the event-specific refund rules apply.'],['How does merchandise shipping and returns work?','Shipping options, delivery estimates, and any applicable return or refund conditions are shown during merchandise checkout. Payments are processed by Stripe. Contact us promptly if an order arrives damaged or incorrect.'],['How can I contact Black Room?','Email <a href="mailto:info@blackroom.miami">info@blackroom.miami</a> for general questions about the community, events, or merchandise. DJs, artist representatives, and press can use the same address.']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),iso=e=>(String(e.date||e.parsedDate||'').match(/\d{4}-\d{2}-\d{2}/)||[''])[0];
const day=(d,o)=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',...o}):'',nice=d=>day(d,{weekday:'short',month:'short',day:'numeric'}),full=d=>day(d,{month:'short',day:'numeric',year:'numeric'});
const slug=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f'’]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60).replace(/^-+|-+$/g,'');
/* events/<name>-<first 8 of the Kong id>/ : the id finds the event, so a renamed event keeps its address working */
const eslug=e=>(slug(e.title)||'event')+'-'+String(e.id).slice(0,8),aslugs=A=>{const n={};return A.map(a=>{const s=slug(a.t)||'album';n[s]=(n[s]||0)+1;return n[s]>1?s+'-'+n[s]:s})};
const place=e=>String(e.venue||'').replace(/ - Event Space$/,''),price=e=>{const f=n=>'$'+String(n).replace('.00','');return e.minPrice&&+e.minPrice?f(e.minPrice)+(e.maxPrice&&+e.maxPrice>+e.minPrice?' to '+f(e.maxPrice):''):e.price||''};
const back=(h,t)=>`<a class="back lnk" href="${h}">Back to ${t}</a>`,num=n=>n.toLocaleString('en-US');
/* img: ready <img> markup. x.left: countdown words, x.old: already happened */
const V={
 evCard:(e,img)=>`<li><a class="gc" href="events/${eslug(e)}/"><span class="im">${img}</span><strong>${esc(e.title)}</strong><small>${nice(iso(e))}, ${iso(e).slice(0,4)}${e.venue?', '+esc(place(e)):''}</small></a></li>`,
 event:(e,img,x)=>`<section class="bandp"><div class="in">${back('events/','all events')}<div class="two"><div class="tilt" style="--k:0"><div class="slab"><b></b><i class="sh"></i><i></i><i style="transform:translateZ(6px)"></i><i style="transform:translateZ(12px)"></i>${img}<u></u></div></div>
  <div class="prose"><dl class="facts">${e.time?`<div><dt>Starts</dt><dd>${esc(e.time.replace(':00',''))}</dd></div>`:''}<div><dt>Venue</dt><dd>${esc(place(e)||'Miami')}</dd></div>${e.minAge?`<div><dt>Ages</dt><dd>${esc(e.minAge)}+</dd></div>`:''}${price(e)&&!x.old?`<div><dt>Tickets</dt><dd>${esc(price(e))}</dd></div>`:''}</dl>${e.address?`<p style="margin-top:18px;color:#d8d0cc">${esc(e.address)}</p>`:''}
  <div class="go" style="margin-block:28px">${x.old?'<span>This night has passed.</span>':`<a class="btn" href="${esc(/^https:\/\//.test(e.ticketUrl||'')?e.ticketUrl:'https://kongnightlife.com/event/'+encodeURIComponent(e.id))}" data-n="${esc(e.title)}">Get tickets</a><span>${x.left||''}</span>`}</div>${String(e.description||'').split(/\n+/).filter(t=>t.trim()).map(t=>`<p>${esc(t.trim())}</p>`).join('')}</div></div></div></section>`,
 bio:(id,r)=>`<section class="bandp"><div class="in">${back('residents/','residents')}<div class="two"><img src="${r.h}" alt="${r.n}" style="width:100%;aspect-ratio:4/5;object-fit:cover"><div class="prose">${r.b.map((x,i)=>`<p${i?'':' class="lead"'}>${esc(x)}</p>`).join('')}<div class="links">${r.l.map(u=>`<a class="btn o" href="${u}">${/insta/.test(u)?'Instagram':/sound/.test(u)?'SoundCloud':/youtu/.test(u)?'YouTube':'Bandcamp'}</a>`).join('')}</div></div></div></div></section>`,
 albums:(A,img)=>{const s=aslugs(A);return`<section class="bandp"><div class="in"><ul class="grid" style="--ar:4/3;margin:0;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))">${A.map((a,i)=>`<li><a class="gc" href="gallery/${s[i]}/"><span class="im">${img(a)}</span><strong class="big">${esc(a.t)}</strong><small>${num(a.p.length)} photos</small></a></li>`).join('')}</ul></div></section>`},
 academy:()=>`<section class="bandp"><div class="in two"><div><h2>DJ training program</h2><p class="big price2" style="margin-top:28px;color:var(--hot)">$400</p><p style="font-size:22px">Basic course: fundamentals of DJing.</p></div>
  <form class="f" id="af"><h3 style="font-size:24px">Join the academy</h3><label>Full name<input class="fld" id="a-name" required autocomplete="name"></label><label>Email address<input class="fld" id="a-email" type="email" required autocomplete="email"></label><label>Phone number<input class="fld" id="a-phone" type="tel" required autocomplete="tel"></label><button class="btn">Enroll, $400</button><p id="am" role="status"></p></form></div></section>
  <section style="padding-bottom:clamp(56px,8vw,120px)"><div class="in"><h2 style="margin-bottom:40px">How it works</h2><ol class="steps"><li><b class="big">Register</b><span>Fill out the form with your information.</span></li><li><b class="big">Confirmation</b><span>Receive a comprehensive course guide by email.</span></li><li><b class="big">Waitlist</b><span>Get placed on the waiting list for the next available course.</span></li><li><b class="big">Learn</b><span>Start your journey to becoming a professional DJ.</span></li></ol></div></section>`,
 about:()=>`<section class="bandp"><div class="in two"><h2>A community, first</h2><div class="prose"><p class="lead">Black Room is an independent underground techno community in Miami, built around sound, shared nights, and the artists who make the scene move.</p><p>Since 2023, we have brought people together through live events, Black Room Radio, and a growing network of residents and collaborators. Our focus is the music and the community around it: local roots, open exchange, and a dance floor that welcomes people who care about underground culture.</p><p>Black Room Radio shares DJ sessions and sounds from Miami and beyond. Our live events bring those sounds into the room, while our resident artists help shape the community and its musical direction.</p><h3>Booking and press</h3><p>For DJ bookings, artist submissions, interviews, and press requests, contact <a href="mailto:info@blackroom.miami">info@blackroom.miami</a>.</p><div class="links"><a class="btn" href="residents/">Meet the residents</a><a class="btn o" href="gallery/">See the gallery</a></div></div></div></section>`,
 faq:()=>`<section class="bandp"><div class="in">${FAQ.map(([q,a],i)=>`<details${i?'':' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`,
 legal:L=>{let u=0;return`<section class="bandp"><div class="in prose">${L.map(([t,x])=>{const o=t==='li'&&!u?(u=1,'<ul>'):t!=='li'&&u?(u=0,'</ul>'):'';return o+`<${t==='h2'?'h3':t}>${esc(x)}</${t==='h2'?'h3':t}>`}).join('')}${u?'</ul>':''}</div></section>`},
 nf:()=>`<section class="bandp"><div class="in"><a class="btn" href="./">Back to the start</a></div></section>`};
const letters=t=>[...t].map(c=>`<i aria-hidden="true">${c===' '?' ':esc(c)}</i>`).join('');
const when=e=>`${nice(iso(e))}, ${iso(e).slice(0,4)}`,title={event:e=>`${e.title}, ${full(iso(e))} | Black Room`,resident:r=>`${r.n}: ${r.t} | Black Room`,album:a=>`${a.t} photos | Black Room`};
return{R,T,DT,FAQ,V,esc,iso,nice,full,when,slug,eslug,aslugs,place,price,back,num,letters,title}})();
/* shared:end */
const {R,T,DT,V,eslug,aslugs,num,back,letters,title}=SH;
let past=[],gal=null,legal=null;const gal$=()=>gal??=J('gallery.json').then(g=>{if(!live)g.albums.forEach((a,i)=>a.p.forEach((k,n)=>n&&where.set(k,`ph/${i}-${Math.floor(n/60)}.json`)));return g});
/* the server's list when it has one, else the saved file. An unknown address on the live server answers 200 with a web page, so look at the type */
const json=u=>fetch(u).then(r=>{if(!r.ok||!/json/.test(r.headers.get('content-type')||''))throw u;return r.json()}).then(d=>{if(!Array.isArray(d.events))throw u;return d.events});
const pastP=(live?json('/api/past-events').catch(()=>json('past-events.json')):J('past-events.json').then(d=>d.events)).then(d=>{past=d}).catch(()=>{});
/* the feed is the fresher of the two, the list has the longer text */
const all=()=>{const m=new Map(past.map(e=>[e.id,e]));BRE.now.forEach(e=>{const p=m.get(e.id)||{};m.set(e.id,{...e,...p,title:e.title||p.title,date:e.date||p.date,time:e.time||p.time,venue:e.venue||p.venue,image:e.image||p.image,ticketUrl:e.ticketUrl||e.kongUrl||p.ticketUrl,price:e.price})});return[...m.values()].sort((a,b)=>iso(b).localeCompare(iso(a)))};
const evOf=id=>/^[\w-]{8,}$/.test(id||'')&&all().find(x=>x.id===id||x.id.startsWith(id));
const evCard=e=>V.evCard(e,pic('e:',e.id,e.image,''));
const gpic=(k,alt='')=>pic('g:',k,BRM.photo(k,800),alt);
const P={
 async event(id){await pastP;if(!evOf(id)&&!BRE.now.length)await new Promise(r=>{addEventListener('kong',r,{once:true});setTimeout(r,5000)});const e=evOf(id);if(!e)return['Events','That event is no longer listed.',`<section class="bandp"><div class="in">${back('events/','events')}</div></section>`,,DT.events];const old=iso(e)<today();
  const im=!live&&BRE.now.some(x=>x.id===e.id)?'<img src="poster.jpg" alt="">':pic('e:',e.id,e.image,'Flyer for '+e.title);
  return[e.title,`${SH.when(e)}${old?'':'. '+left(iso(e))}`,V.event(e,im,{old,left:left(iso(e))}),,title.event(e),e.id]},
 async resident(id){const r=Object.hasOwn(R,id)&&R[id];if(!r)return P.nf();const ks=Object.keys(R),nx=ks[(ks.indexOf(id)+1)%ks.length],clips=live?r.v.map(v=>[BRM.clip(v),BRM.poster(v)]):r.v.slice(0,1).map(v=>[`clip-${v.split('/')[1]}.mp4`]),sets=BRV.ALL.filter(v=>BRV.name(v.title).toLowerCase().includes(id));
  return[r.n,r.t,`${V.bio(id,r)}
  <div id="rs">${setsOf(sets)}</div>
  ${clips.length?`<section class="in" style="margin-top:clamp(56px,7vw,110px)"><h2>On the floor</h2><div class="clips">${clips.map(([c,p])=>`<video src="${esc(c)}"${p?` poster="${esc(p)}"`:''} controls muted loop playsinline preload="${p?'none':'metadata'}"></video>`).join('')}</div></section>`:''}
  <section class="bandp"><div class="in"><h2>Photos</h2><div class="mas" style="margin-top:32px">${r.p.map(k=>`<button data-lb>${pic('r:',k,`/images/residents/${k}.jpg`,r.n)}</button>`).join('')}</div><div class="more"><a class="btn" href="residents/${nx}/">Next: ${R[nx].n}</a></div></div></section>`,
  ()=>{if(!sets.length&&!BRV.ALL.length)addEventListener('sets',()=>{const b=$('rs');if(b&&at==='resident-'+id){b.innerHTML=setsOf(BRV.ALL.filter(v=>BRV.name(v.title).toLowerCase().includes(id)));wakeSets(b)}},{once:true})},title.resident(r)]},
 async gallery(){const g=await gal$();return[...T.gallery,V.albums(g.albums,a=>gpic(a.p[0])),,DT.gallery]},
 async album(id){const g=await gal$(),sl=aslugs(g.albums),i=/^\d+$/.test(id)&&g.albums[id]?+id:sl.indexOf(id),a=g.albums[i];if(!a)return P.nf();const vd=a.vd||[];cur={a:a.p,r:a.r||[],n:0};return[a.t,`${num(a.p.length)} photos`,`<section class="bandp"><div class="in">${back('gallery/','all albums')}<div class="mas" id="mas"></div><div class="more"><button class="btn" id="mm">Show more photos</button></div>${live&&vd.length?`<h2 style="margin:clamp(56px,7vw,110px) 0 28px">Videos</h2><div class="mas">${vd.map(v=>`<button data-gv="${esc(v)}" aria-label="Play video">${pic('g:','d:'+v,BRM.photo('d:'+v,640))}</button>`).join('')}</div>`:''}</div></section>`,n=>{$('mm').onclick=moreP;do moreP();while(cur.n<n&&cur.n<cur.a.length);moreIO.disconnect();moreIO.observe($('mm'))},title.album(a),sl[i]]},
 academy:()=>[...T.academy,V.academy(),()=>{$('af').onsubmit=async e=>{e.preventDefault();const m=$('am');if(!live){m.textContent='This is a preview, so nothing was sent. On blackroomus.com this goes to the course checkout.';return}m.textContent='One moment…';try{const d=await J('/api/course-checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('a-name').value,email:$('a-email').value,phone:$('a-phone').value,course:'basic'})});location.href=d.url}catch{m.textContent='That did not go through. Please try again, or write to info@blackroom.miami.'}}},DT.academy],
 about:()=>[...T.about,V.about()],
 faq:()=>[...T.faq,V.faq()],
 nf:()=>['Lost?','That page is not here.',V.nf()]};
for(const k of['privacy','terms','cookies'])P[k]=async()=>{legal??=await J('legal.json');return[...T[k],V.legal(legal[k])]};
const setsOf=L=>L.length?`<section class="in"><h2>Sets</h2><ul class="grid" style="--ar:16/9">${L.map(setCard).join('')}</ul></section>`:'';
const setCard=v=>`<li><button class="gc" data-set="${esc(v.id)}"><span class="im"><img data-set-img="${esc(v.id)}" alt=""></span><strong>${esc(BRV.name(v.title))}</strong><small>${esc([BRV.place(v),v.views&&v.views+' views',BRV.mins(BRV.D[v.id])].filter(Boolean).join(', '))}</small></button></li>`;
const setIO=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;setIO.unobserve(e.target);const f=await BRV.ready(BRV.ALL.find(v=>v.id===e.target.dataset.setImg));if(f.length)e.target.src=f[1]||f[0]}),{rootMargin:'400px'});
const wakeSets=r=>r.querySelectorAll('[data-set-img]:not([src])').forEach(i=>setIO.observe(i));
document.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(b)playId(b.dataset.set,b.dataset.t)});
const playId=(id,t)=>{const v=BRV.ALL.find(v=>v.id===id)||(/^[\w-]{11}$/.test(id)&&{id,title:t||'Black Room set'});if(v)BRV.play(v)};

/* every set */
const plain=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/ł/g,'l').replace(/đ/g,'d');
const ES={usa:'Estados Unidos',spain:'España'};
let nV=16;const grid=()=>{const q=plain($('vq').value.trim()),L=BRV.ALL.filter(v=>!q||plain(v.title+' '+BRV.place(v)+' '+(BRV.CN[BRV.country(v)]||'')+' '+(ES[BRV.country(v)]||'')).includes(q));$('vg').innerHTML=L.slice(0,nV).map(setCard).join('')||'<li>No set matches that. Try another name.</li>';$('vmore').hidden=L.length<=nV;wakeSets($('vg'))};
$('vq').oninput=()=>{nV=16;grid()};$('vmore').onclick=()=>{nV+=16;grid()};addEventListener('sets',grid);if(BRV.ALL.length)grid();

/* calendar and past nights */
let cy,cm,radio=[];
/* radio of one day: the schedule plus BRX.radioDays(), each DJ once, keeping the one that can be played */
const days=k=>{let X=[];try{X=window.BRX?.radioDays?.()||[]}catch(e){console.warn(e)}const m=new Map();for(const x of[...radio.filter(r=>r.date===k).flatMap(r=>r.djs||[]),...(Array.isArray(X)?X:[]).filter(r=>r.date===k)]){const n=SH.slug(x.name);if(n&&(!m.has(n)||!m.get(n).id&&x.id))m.set(n,x)}return[...m.values()]};
const cal=()=>{const L=all();if(cy===undefined){const n=L.filter(e=>iso(e)>=today()).pop(),d=(n?iso(n):today()).split('-');cy=+d[0];cm=d[1]-1}const f=new Date(cy,cm,1),n=new Date(cy,cm+1,0).getDate();$('cm').textContent=f.toLocaleDateString('en-US',{month:'long',year:'numeric'});let h=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<span class="dn">${x}</span>`).join('')+'<span class="no"></span>'.repeat(f.getDay()),any=0;
 for(let i=1;i<=n;i++){const k=`${cy}-${String(cm+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`,E=L.filter(e=>iso(e)===k),D=days(k);any+=E.length+D.length;h+=`<div class="${E.length||D.length?'':'e0'}${k===today()?' tdy':''}">${i}${E.map(e=>`<a href="events/${eslug(e)}/">${esc(e.title)}</a>`).join('')}${D.map(x=>x.id?`<button class="rd" data-set="${esc(x.id)}" data-t="${esc(x.name)}" style="width:100%;min-height:44px;padding:0;border:0;background:none;font:inherit;font-size:13px;text-align:left;cursor:pointer;text-decoration:underline;overflow-wrap:anywhere">Radio: ${esc(x.name)}</button>`:`<span class="rd">Radio: ${esc(x.name)}</span>`).join('')}</div>`}
 $('cal').innerHTML=h+(any?'':'<p style="grid-column:1/-1;min-height:0">Nothing on the calendar this month.</p>')};
const mv=n=>{if(cy===undefined)cal();const d=new Date(cy,cm+n,1);cy=d.getFullYear();cm=d.getMonth();cal()};$('cp').onclick=()=>mv(-1);$('cx').onclick=()=>mv(1);
const nights=()=>{$('pn').innerHTML=all().filter(e=>iso(e)<today()).map(evCard).join('');wake($('pn'));cal()};pastP.then(nights);addEventListener('kong',nights);addEventListener('sets',cal);if(live)J('/api/radio-schedule').then(d=>{radio=d.schedule||[];cal()}).catch(()=>{});

/* photo viewer */
pg.addEventListener('click',e=>{const b=e.target.closest('[data-gv]');if(b)open('Video',`<iframe src="https://drive.google.com/file/d/${encodeURIComponent(b.dataset.gv)}/preview" title="Video" allow="autoplay; fullscreen" allowfullscreen></iframe>`)});
let cur=null,lbL=[],lbI=0;
/* rows of photos at their real shape: --r is width over height, so nothing jumps while they load */
const moreP=()=>{const i=cur.n,L=cur.a.slice(i,i+40);$('mas').insertAdjacentHTML('beforeend',L.map((k,n)=>`<button data-lb="${i+n}" style="--r:${(cur.r[i+n]||150)/100}" aria-label="Open photo">${gpic(k)}</button>`).join(''));cur.n+=40;$('mm').hidden=cur.n>=cur.a.length;wake($('mas'))};
/* the next photos arrive before the reader gets to the end; the button stays for keyboards */
const moreIO=new IntersectionObserver(e=>{if(!e[e.length-1].isIntersecting||!cur||$('mm')?.hidden)return;moreP();moreIO.unobserve($('mm'));moreIO.observe($('mm'))},{rootMargin:'1400px'});
/* the viewer goes through the whole album, not only the photos already on the page. An entry is [kind,key,small picture] */
const lbs=async i=>{lbI=(i+lbL.length)%lbL.length;const n=lbI,[kind,k,small]=lbL[n],here=()=>n===lbI&&$('lb').open,g=kind==='g:';$('lc').textContent=`${num(n+1)} of ${num(lbL.length)}`;
 const u=small||await src(kind,k,BRM.photo(k,800)).catch(()=>'');if(!here())return;$('li').src=u;
 if(live&&g){let big=BRM.photo(k,1600),t=0;const f=new Image();f.onload=()=>{if(here())$('li').src=big};f.onerror=()=>{const x=t++<4&&BRM.fallback?.(k,1600,f.src);if(x&&x!==f.src){big=x;f.src=x}};f.src=big;
  const nx=lbL[(n+1)%lbL.length];setTimeout(()=>{if(here())new Image().src=BRM.photo(nx[1],1600)},500)}};
pg.addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(!b)return;const im=b.firstChild;$('li').removeAttribute('src');$('lb').showModal();
 if(b.closest('#mas')){lbL=cur.a.map(k=>['g:',k]);lbL[+b.dataset.lb][2]=im.src;lbs(+b.dataset.lb)}
 else{const I=[...b.parentNode.querySelectorAll('[data-lb] img')].filter(i=>i.src);lbL=I.map(i=>[i.dataset.k,i.dataset.v,i.src]);lbs(I.indexOf(im))}});
$('lp').onclick=()=>lbs(lbI-1);$('ln').onclick=()=>lbs(lbI+1);$('lb').onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k)lbs(lbI+k)};

/* ---- shop and cart ---- */
const S=[['Red Room T-shirt','red','prod_TVEAUv7IdS540l','red-room-front.jpg'],['Electric T-shirt','electric','prod_TVEAbSZr7xnaGk','electric-front.jpg'],['Phoenix T-shirt','phoenix','prod_TVE9grPn2t4oZC','phoenix-front.jpg'],['Time Less T-shirt','timeless','prod_TVE7NMyBFB7RnH','timeless-front.jpg']];
let tee=0,size='',bag=[];try{bag=JSON.parse(localStorage.getItem('cart')||'[]').filter(x=>x&&x.id&&+x.price>0).map(x=>({...x,price:+x.price,qty:Math.min(20,Math.max(1,Math.round(+x.qty)||1))}))}catch{}
$('tg').innerHTML=S.map((s,i)=>`<li><button class="gc" data-tee="${i}"><span class="im"><img src="${s[1]}-back.jpg" alt=""></span><strong>${s[0]}</strong><small>$55.00</small></button></li>`).join('');
$('tg').onclick=e=>{const b=e.target.closest('[data-tee]');if(b){$('pick').children[b.dataset.tee].click();$('shop').scrollIntoView({behavior:calm.matches?'instant':'smooth'})}};
addEventListener('tee',e=>tee=e.detail);
{const c=document.createElement('div');c.id='sg';$('sizes').after(c);try{window.BRX?.sizeGuide?.(c)}catch(e){console.warn(e)}}
$('sizes').onclick=e=>{const b=e.target.closest('button');if(!b)return;size=b.textContent;[...$('sizes').children].forEach(x=>x.setAttribute('aria-pressed',x===b));$('ac').textContent='Add to cart, $55'};
const keep=()=>{try{localStorage.setItem('cart',JSON.stringify(bag))}catch{}const n=bag.reduce((a,x)=>a+(x.qty||1),0);$('cn').textContent=n;$('cn').hidden=!n;$('ct').textContent='$'+bag.reduce((a,x)=>a+x.price*(x.qty||1),0).toFixed(2);$('co').disabled=!n;$('co').style.opacity=n?1:.4;
 $('cl').innerHTML=bag.map((x,i)=>{const s=S.find(s=>s[2]===x.id);return`<div class="ci"><img src="${s?s[1]+'-back.jpg':'logo.png'}" alt=""><div><b>${esc(x.name)}</b><span>Size ${esc(x.size||'M')}, ${+x.qty||1} × $${(+x.price||0).toFixed(2)}</span><div class="qy"><button data-q="-1" data-i="${i}" aria-label="One less"${(+x.qty||1)<2?' disabled':''}>−</button><button data-q="1" data-i="${i}" aria-label="One more"${(+x.qty||1)>19?' disabled':''}>+</button></div></div><button class="x" data-rm="${i}">Remove</button></div>`}).join('')||'<p>Nothing here yet. Pick a T-shirt and a size.</p>'};
$('cl').addEventListener('click',e=>{const b=e.target.closest('[data-rm]'),q=e.target.closest('[data-q]');
 if(b){e.stopPropagation();const i=+b.dataset.rm;bag.splice(i,1);keep();($('cl').querySelectorAll('[data-rm]')[Math.min(i,bag.length-1)]||$('cart').querySelector('button')).focus()}
 else if(q){e.stopPropagation();const x=bag[+q.dataset.i];x.qty=Math.min(20,Math.max(1,(x.qty||1)+ +q.dataset.q));keep();const n=$('cl').querySelector(`[data-i="${q.dataset.i}"][data-q="${q.dataset.q}"]`);(n.disabled?$('cl').querySelector(`[data-i="${q.dataset.i}"]:not(:disabled)`):n).focus()}},true);
$('ac').onclick=()=>{if(!size){$('ac').textContent='Pick a size first';$('sizes').firstElementChild.focus();return}const s=S[tee],o=bag.find(x=>x.id===s[2]&&x.size===size);o?o.qty=(o.qty||1)+1:bag.push({id:s[2],name:s[0].toUpperCase(),price:55,size,qty:1,image:'/images/products/'+s[3]});keep();$('cmsg').textContent='';$('cart').showModal()};
$('cb').onclick=()=>{$('cmsg').textContent='';$('cart').showModal()};
let paying=false;$('co').onclick=async()=>{if(!live){$('cmsg').textContent='This is a preview. On blackroomus.com this continues to the secure Stripe payment in the same tab.';return}if(paying)return;paying=true;$('cmsg').textContent='One moment…';try{location.href=(await J('/api/create-checkout-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cart:bag.map(({id,name,price,qty,size,image})=>({id,name,price,qty:qty||1,size,image}))})})).url;setTimeout(()=>paying=false,8000)}catch{paying=false;$('cmsg').textContent='Checkout did not start. Please try again.'}};
addEventListener('pageshow',()=>{paying=false;$('cmsg').textContent=''});
keep();

/* ---- router ----
   A route is {k,id}: event+uuid (or its first 8), resident+name, album+slug, or just a page name.
   Live it is a real address under the page's <base href>, the only place that says where the site lives.
   In the preview (BR_LIVE===false) it is a #name. Old #names and links written as #names work in both. */
if(!live)document.querySelector('base')?.remove();
const root=live?new URL(document.baseURI):new URL('https://preview.invalid/'),names={events:'events',calendar:'events',videos:'videos',residents:'residents',resident:'residents',event:'events',gallery:'gallery',album:'gallery',shop:'shop',academy:'academy'},dir={event:'events',resident:'residents',album:'gallery'};
let at=null,run=0,busy=true;
const extra=k=>{const p=window.BRX?.pages;return p&&Object.hasOwn(p,k)?p[k]:null},known=k=>Object.hasOwn(T,k)||!!extra(k)||[...main.querySelectorAll('[data-p]')].some(s=>s.dataset.p.split(' ').includes(k)&&!dir[k]);
const word=s=>{try{return decodeURIComponent(s)}catch{return s}};
const fromHash=h=>{h=word(h.replace(/^#/,''))||'home';const m=h.match(/^(event|resident|album)-(.+)$/);return m?{k:m[1],id:m[2]}:known(h)?{k:h}:extra(h.split('-')[0])?{k:h.split('-')[0],id:h.slice(h.indexOf('-')+1)}:null};
const fromPath=u=>{if(u.origin!==root.origin||!(u.pathname+'/').startsWith(root.pathname))return null;const[a,b,c]=u.pathname.slice(root.pathname.length).replace(/index\.html$/,'').split('/').filter(Boolean).map(word);
 if(!a)return{k:'home'};if(c)return null;if(b){const k=Object.keys(dir).find(k=>dir[k]===a);return k?{k,id:k==='event'?(b.match(/[0-9a-f]{8}-[0-9a-f-]{27}$/i)||b.match(/[^-]+$/)||[b])[0]:b}:extra(a)?{k:a,id:b}:null}
 return known(a)?{k:a}:null};
const route=h=>{if(h[0]==='#')return fromHash(h);try{return fromPath(new URL(h,root))}catch{return null}};
const key=r=>r.id?r.k+'-'+r.id:r.k;
/* where a route lives. null when the event's or album's name is not known yet */
let albums=null;const addr=r=>{if(!live)return'#'+key(r);let p=r.k+'/';
 if(r.k==='home')p='';else if(r.k==='event'){const e=evOf(r.id);if(!e)return null;p=`events/${eslug(e)}/`}
 else if(r.k==='album'){const s=/^\d+$/.test(r.id)?albums?.[r.id]:r.id;if(!s)return null;p=`gallery/${s}/`}
 else if(r.id)p=`${dir[r.k]||r.k}/${encodeURIComponent(r.id)}/`;return root.pathname+p};
/* links written as #names become real addresses, so copying, middle click and crawlers get the right thing */
const real=n=>{if(live&&n.querySelectorAll)for(const a of[...(n.matches('a[href^="#"]')?[n]:[]),...n.querySelectorAll('a[href^="#"]')]){const h=a.getAttribute('href'),r=h!=='#sf'&&fromHash(h),u=r&&addr(r);if(u)a.setAttribute('href',u)}};
if(live){real(document.body);new MutationObserver(L=>L.forEach(m=>m.addedNodes.forEach(real))).observe(document.body,{childList:true,subtree:true});pastP.then(()=>real(document.body));addEventListener('kong',()=>real(document.body))}
const heading=(t,l)=>{$('eq').innerHTML=letters(t);$('eq').setAttribute('aria-label',t);$('eq').style.fontSize=t.length>10?`min(${(innerWidth<1000?200:150)/t.length}vw,${innerWidth<1000?20:26}vh)`:'';$('lead').textContent=l;dispatchEvent(new Event('title'))};
const here=()=>{const h=location.hash.slice(1),r=h&&h!=='sf'&&fromHash(h);return r||(live?fromPath(location):h&&h!=='sf'?null:{k:'home'})};
/* the place is kept as a section and a distance into it, so content that arrives above does not move the reader */
const parts=()=>[...main.children,document.querySelector('footer')],mark=()=>{const L=parts();for(let i=L.length-1;i>=0;i--){const r=L[i].getBoundingClientRect();if(r.height&&r.top<=80)return[i,Math.round(-r.top)]}return null};
const keepAt=()=>{if(!busy)try{history.replaceState({...history.state,y:Math.round(scrollY),a:mark(),n:cur?.n||0},'')}catch{}};
let kt=0;addEventListener('scroll',()=>{clearTimeout(kt);kt=setTimeout(keepAt,200)},{passive:true});addEventListener('pagehide',keepAt);
/* put the reader back where they were, holding on while late content makes the page grow */
let letGo=()=>{};const settle=(y,a)=>{letGo();const spot=()=>{const e=typeof a==='function'?null:a&&parts()[a[0]];return typeof a==='function'?a():e&&e.offsetHeight?Math.round(e.getBoundingClientRect().top+scrollY+a[1]):y},put=()=>{const t=spot();if(Math.abs(scrollY-t)>1)scrollTo({top:t,behavior:'instant'})};
 if(!y&&!a){scrollTo({top:0,behavior:'instant'});busy=false;return}put();
 const ro=new ResizeObserver(put),ev=['wheel','touchstart','keydown','pointerdown'];
 const t=setTimeout(()=>letGo(),6000);letGo=()=>{ro.disconnect();clearTimeout(t);ev.forEach(e=>removeEventListener(e,letGo));letGo=()=>{};busy=false};ev.forEach(e=>addEventListener(e,letGo,{passive:true}));for(const e of parts())ro.observe(e)};
const meta=(first,r,t,l)=>{document.title=t;if(!first)document.querySelector('meta[name=description]')?.setAttribute('content',l);const c=document.querySelector('link[rel=canonical]'),u=r&&addr(r);if(c&&u&&live)c.href=c.dataset.root+u.slice(root.pathname.length)};
const go=async(s={})=>{const me=++run,first=at===null,sf=location.hash==='#sf';busy=true;letGo();clearTimeout(kt);busy=true;
 if(sf&&!first&&(!live||at===(here()&&key(here())))){busy=false;go2sf();return}
 let R0=here();const lost={k:'nf'};let q=R0||lost;
 if($('lb').open)$('lb').close();sheet.close();$('cart').close();
 if(!first){document.body.classList.add('out');await new Promise(r=>setTimeout(r,calm.matches?0:170))}
 if(q.k==='album'&&live)try{albums=aslugs((await gal$()).albums)}catch{}
 const page=q.k==='calendar'?'events':q.k,X=extra(page),stat=[...main.querySelectorAll('[data-p]')].some(s=>s!==pg&&s.dataset.p.split(' ').includes(page));let r=null;
 try{r=Object.hasOwn(P,page)?await P[page](q.id):X?await(typeof X==='function'?X(q.id):X):stat||page==='home'?null:P.nf()}catch(e){console.warn(e);r=P.nf()}
 if(me!==run)return;const home=page==='home';if(r?.[5])q={k:q.k,id:r[5]};
 document.body.classList.toggle('inner',!home);
 main.querySelectorAll('[data-p]').forEach(s=>s.hidden=s===pg?!r:!s.dataset.p.split(' ').includes(page));$('sa').hidden=page==='shop';document.querySelectorAll('.dup').forEach(d=>d.hidden=!home);
 pg.innerHTML=r?r[2]:'';if(r){wake(pg);wakeSets(pg);r[3]?.(s.n)}if(page==='about')main.insertBefore(pg,$('net'));
 const t=r||T[q.k]||T.home;heading(t[0],t[1]);meta(first,q===lost?null:q,r?.[4]||DT[q.k]||t[0]+' | Black Room',t[1]);
 /* old #names, a missing slash or a renamed event: show the right address */
 if(live&&q!==lost){const u=addr(q);if(u&&(location.pathname!==u||location.hash&&!sf))try{history.replaceState(history.state,'',u+location.search+(sf?'#sf':''))}catch{}}
 document.querySelectorAll('#nav a').forEach(a=>{const n=route(a.getAttribute('href'));n&&n.k===names[q.k]?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 if(BR)BR.warp=performance.now()/1000;at=key(q);document.body.classList.remove('out');dispatchEvent(new Event('resize'));
 const form=()=>{const b=$('sf').getBoundingClientRect();return Math.round(b.top+scrollY-(innerHeight-b.height)/2)},month=()=>Math.round($('calendar-s').getBoundingClientRect().top+scrollY-60);
 settle(s.y??0,s.y!=null?s.y&&s.a:sf?form:q.k==='calendar'?month:null);dispatchEvent(new Event('scroll'));
 if(!first)$('eq').focus({preventScroll:true});if(sf)first?$('em')?.focus({preventScroll:true}):go2sf();
 dispatchEvent(new CustomEvent('page',{detail:{route:q.k,id:q.id??null}}));
 /* videos/?v=ID plays that set, shop/?id=PRODUCT turns to that shirt */
 const w=new URLSearchParams(location.search);
 if(q.k==='videos'&&w.get('v')&&(first||s.fresh)){const f=()=>playId(w.get('v'));BRV.ALL.length?f():addEventListener('sets',f,{once:true})}
 if(q.k==='shop'&&w.get('id')){const i=S.findIndex(x=>x[2]===w.get('id')||w.get('id').startsWith(x[1]));if(i>=0)$('pick').children[i]?.click()}};
const visit=(r,h='')=>{sheet.close();$('cart').close();const u=addr(r)||root.pathname+(r.k==='event'?`events/event-${r.id.slice(0,8)}/`:'gallery/');
 const qs=live&&h[0]!=='#'?new URL(h,root).search:'';
 if((at===key(r)||live&&location.pathname===u)&&!qs){scrollTo({top:0,behavior:calm.matches?'instant':'smooth'});return}
 keepAt();try{history.pushState({},'',u+qs)}catch{location.hash='#'+key(r);return}go({fresh:1})};
const go2sf=()=>{$('sf').scrollIntoView({block:'center',behavior:calm.matches?'instant':'smooth'});$('em')?.focus({preventScroll:true})};
addEventListener('popstate',e=>go(e.state||{}));if('scrollRestoration'in history)history.scrollRestoration='manual';
/* nothing leaves the tab. Ctrl, Cmd and Shift clicks are the reader's own choice, so the browser handles them */
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented)return;const h=a.getAttribute('href');
 if(h.startsWith('mailto:')){e.preventDefault();open('Contact',`<div class="bd"><p style="font-size:24px;font-weight:700;overflow-wrap:anywhere">${esc(h.slice(7))}</p><p>Bookings, press, events and merch.</p>${copyBtn(h.slice(7))}</div>`);return}
 const r=route(h);
 if(r||h[0]==='#'){if(live&&h[0]!=='#'&&(e.ctrlKey||e.metaKey||e.shiftKey))return;e.preventDefault();$('nav').classList.remove('open');$('mb').setAttribute('aria-expanded',false);
  if(r)visit(r,h);else if(h==='#sf'){sheet.close();$('cart').close();go2sf()}else document.getElementById(h.slice(1))?.scrollIntoView({behavior:calm.matches?'instant':'smooth'});return}
 if(/^https:\/\/(www\.)?kongnightlife\.com(\/|$)/.test(h)){e.preventDefault();tickets(h,a.dataset.n);return}
 if(/^https?:/.test(h)&&new URL(h).origin!==location.origin){e.preventDefault();social(h);return}
 if(!live){e.preventDefault();open(a.textContent.trim(),'<div class="bd"><p>This page needs a real account, so it stays as it is on blackroomus.com for now. There it opens in the same tab.</p></div>')}});
go(history.state||{});
}
