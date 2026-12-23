/* Content extras: radio history, size guide and the Femmes page. Everything here comes from data files in content/
   or from the live channel feed. When the data is missing or unclear, nothing is shown: no guesses.
   Contract:
     BRX.radioDays()          -> [{date:'YYYY-MM-DD',name,id}] newest first. Fills up later; window gets a 'radio' event.
     BRX.sizeGuide(el[,id])   -> promise of true/false. Draws the table in el, or leaves it empty without real measurements.
     BRX.pages                -> extra pages for the router. Has .femmes only when content/femmes.json is enabled.
     BRX.ready                -> promise, resolved when BRX.pages is final. Await it before saying "page not found". */
{
const live=window.BR_LIVE!==false,FULL='UULFi__qHBfHLlYg0fu86BUA8g',DAY=864e5;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const J=u=>fetch(u).then(r=>{if(!r.ok)throw r.status;return r.json()});
const dec=s=>String(s??'').replace(/&(?:#(\d+)|(amp|lt|gt|quot|apos));/g,(m,n,k)=>n?String.fromCodePoint(+n):{amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k]);

/* ---- radio history: the recording date written in each video title ----
   How each format was settled (scripts/nuevo/content-radio.mjs checks it against every real title):
   MON DD-YY     "JULY-31-25", "NOV 28-25", "OCT 27-2025": the month is a word and days go above 26, so the last number is the year.
   MM/DD/YY      "07/26/24", "02-29-24": days above 12 always come second. Miami and Los Angeles.
   DD/MM/YYYY    "26/10/2026": days above 12 always come first. Argentina only; anywhere else it must prove itself with a day above 12. */
const MON={JAN:1,JANUARY:1,FEB:2,FEBRUARY:2,MAR:3,MARCH:3,APR:4,APRIL:4,MAY:5,JUN:6,JUNE:6,JUL:7,JULY:7,AUG:8,AUGUST:8,SEP:9,SEPT:9,SEPTEMBER:9,OCT:10,OCTOBER:10,NOV:11,NOVEMBER:11,DEC:12,DECEMBER:12};
const GENRE=/techno|trance|schranz|bounce|groove|industrial|hypnotic|hipnotico|electro|\bdub\b|house/i;
const djName=t=>{t=dec(t).replace(/\s+/g,' ').trim();let m=t.match(/\bDJ Set by ([^|]+)/i);if(m)return m[1].trim();
 m=t.match(/^(.+?)\s*\|/);if(m&&!/\b(DJ|Hybrid) Set\b/i.test(m[1])&&!/black ?room/i.test(m[1]))return m[1].trim();
 m=t.match(/^(.+?)(?:\bTraktor )?\b(?:DJ|Hybrid) Set\b/i);if(m){const p=m[1].split(/\s+-\s*/).map(s=>s.trim()).filter(Boolean),n=p.filter((s,i)=>!i||!GENRE.test(s)).join(' - ');return n||null}
 m=t.match(/^(.+?)\s+BLACK ROOM RADIO/i);return m&&!/\bMix\b/i.test(m[1])?m[1].trim():null};
const parse=(title,published,now=Date.now())=>{const t=dec(title),no=why=>({skip:why});
 if(!/radio/i.test(t))return no('not a radio session');
 const found=[],W=[...t.matchAll(/\b([A-Z]{3,9})[ -]{1,3}(\d{1,2})\s*-\s*(\d{4}|\d{2})(?!\d)/gi)].filter(m=>MON[m[1].toUpperCase()]);
 for(const m of W)found.push([+m[3],MON[m[1].toUpperCase()],+m[2]]);
 for(const m of t.matchAll(/(?<![\d/-])(\d{1,2})([/-])(\d{1,2})\s*\2\s*(\d{4}|\d{2})(?![\d/])/g)){const a=+m[1],b=+m[3],arg=/argentina|buenos aires/i.test(t),long=m[4].length===4;
  if(a>12&&b>12)return no('not a date');
  if(long?!arg&&a<=12&&b<=12&&a!==b:arg&&a<=12&&b<=12&&a!==b)return no('day and month could be swapped');
  if(long?b>12&&arg:a>12&&!arg)return no('order does not match this format');
  const dayFirst=long?arg||a>12:arg&&a>12;found.push(dayFirst?[+m[4],b,a]:[+m[4],a,b])}
 if(!found.length)return no(/\d{1,2}[/-]\d{1,2}(?!\d)/.test(t)?'incomplete or malformed date':'no date in title');
 if(found.length>1)return no('more than one date');
 let[y,mo,d]=found[0];if(y<100)y+=2000;const ms=Date.UTC(y,mo-1,d),x=new Date(ms);
 if(x.getUTCMonth()!==mo-1||x.getUTCDate()!==d)return no('not a real day');
 if(y<2022)return no('before Black Room existed');
 const pub=Date.parse(published||'');
 if(ms>(pub||now)+DAY)return no('dated after it was published');
 if(pub&&pub-ms>300*DAY)return no('published more than 300 days later, the year looks wrong');
 const name=djName(t);return name?{date:x.toISOString().slice(0,10),name}:no('no artist name')};
let days=[];
const merge=L=>{const m=new Map(days.map(r=>[r.id,r]));for(const r of L)if(r&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.name&&r.id)m.set(r.id,{date:r.date,name:String(r.name),id:String(r.id)});
 days=[...m.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name));dispatchEvent(new Event('radio'))};
const radioDays=()=>days.map(r=>({...r}));

/* ---- size guide ---- */
const PARTS=[['chest','Chest width'],['length','Length'],['shoulder','Shoulder'],['sleeve','Sleeve']],ok=n=>typeof n==='number'&&isFinite(n)&&n>0;
/* one row per size; a table is only real if every size has at least chest and length */
const garment=(d,id)=>{const G=(d&&(d.unit==='in'||d.unit==='cm')&&Array.isArray(d.garments)?d.garments:[]).filter(g=>Array.isArray(g.sizes)&&g.sizes.length&&g.sizes.every(s=>s.size&&ok(s.chest)&&ok(s.length)));
 return id?G.find(g=>(g.products||[]).includes(id)):G[0]};
let css=0,sizes,uid=0;
const sizeGuide=async(el,id)=>{if(!el)return false;const run=el._sg=(el._sg||0)+1;let d;try{d=await(sizes??=J('content/sizes.json'))}catch{sizes=undefined}if(el._sg!==run)return false;
 const g=garment(d,id);el.replaceChildren();if(!g)return false;
 if(!css){css=1;const s=document.createElement('style');s.textContent='.sg{max-width:560px}.sg-h{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}.sg-h h3{font-size:22px}.sg-u{display:flex;gap:6px}.sg-u button{min-width:52px;min-height:44px;border:2px solid currentColor;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}.sg-u [aria-pressed=true]{background:#f3eeea;color:#050404}.sg table{width:100%;border-collapse:collapse;margin-top:14px;font-variant-numeric:tabular-nums}.sg caption{text-align:left;padding-bottom:8px}.sg th,.sg td{text-align:left;padding:10px 6px 10px 0;border-bottom:1px solid #fff3;font-size:clamp(14px,3.8vw,17px);vertical-align:bottom}';document.head.append(s)}
 const cols=PARTS.filter(([k])=>g.sizes.every(s=>ok(s[k]))),h='sg'+ ++uid;let unit='in';
 const val=n=>{const v=unit===d.unit?n:unit==='cm'?n*2.54:n/2.54;return String(unit==='cm'?Math.round(v):Math.round(v*4)/4)};
 el.innerHTML=`<section class="sg" aria-labelledby="${h}"><div class="sg-h"><h3 id="${h}">Size guide</h3><div class="sg-u" role="group" aria-label="Units"><button type="button" data-u="in">in</button><button type="button" data-u="cm">cm</button></div></div><table><caption></caption><thead><tr><th scope="col">Size</th>${cols.map(c=>`<th scope="col">${c[1]}</th>`).join('')}</tr></thead><tbody></tbody></table></section>`;
 const draw=()=>{el.querySelectorAll('.sg-u button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===unit));el.querySelector('caption').textContent=`${g.name?g.name+'. ':''}Garment laid flat, in ${unit==='in'?'inches':'centimeters'}.${g.note?' '+g.note:''}`;
  el.querySelector('tbody').innerHTML=g.sizes.map(s=>`<tr><th scope="row">${esc(s.size)}</th>${cols.map(([k])=>`<td>${val(s[k])}</td>`).join('')}</tr>`).join('')};
 el.querySelector('.sg-u').onclick=e=>{const b=e.target.closest('button');if(b){unit=b.dataset.u;draw()}};draw();return true};

/* ---- Black Room Femmes ----
   Off until content/femmes.json says enabled:true and has at least one complete product. "Add" sends a 'femmes-add' event
   with {id,name,price,size,image}; the cart owner listens to it. */
const img=u=>/^(?:\/images\/|content\/)[\w./-]+$/.test(u||'')&&!u.includes('..');
const goods=d=>d&&d.enabled===true&&Array.isArray(d.products)?d.products.filter(p=>p&&p.id&&p.name&&ok(p.price)&&img(p.image)&&Array.isArray(p.sizes)&&p.sizes.length):[];
const femmes=L=>()=>['Femmes','Black Room Femmes.',`<section class="bandp"><div class="in"><ul class="grid" style="--ar:4/5;margin:0">${L.map((p,i)=>`<li><div class="gc"><span class="im"><img src="${esc(p.image)}" alt="${esc(p.alt||p.name)}" loading="lazy"></span><strong>${esc(p.name)}</strong><small>$${p.price.toFixed(2)}</small></div><label style="display:block;margin-top:12px">Size <select class="fld" data-fs="${i}">${p.sizes.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><button type="button" class="btn" data-fa="${i}" style="margin-top:12px">Add to cart</button></li>`).join('')}</ul></div></section>`,()=>{document.querySelectorAll('[data-fa]').forEach(b=>b.onclick=()=>{const p=L[b.dataset.fa];dispatchEvent(new CustomEvent('femmes-add',{detail:{id:p.id,name:p.name,price:p.price,image:p.image,size:document.querySelector(`[data-fs="${b.dataset.fa}"]`).value}}))})}];

const pages={},X=window.BRX={radioDays,sizeGuide,pages,parseRadio:parse,djName,_garment:garment,_goods:goods,_femmes:femmes};
X.ready=J('content/femmes.json').then(d=>{const L=goods(d);if(L.length)pages.femmes=femmes(L)}).catch(()=>{});
J('content/radio-history.json').then(d=>merge(d.sessions||[])).catch(()=>{});
if(live)J(`/api/youtube/playlistItems?playlistId=${FULL}&maxResults=50`).then(d=>merge((d.items||[]).map(({snippet:s})=>({...parse(s.title,s.publishedAt),id:s.resourceId?.videoId})))).catch(e=>console.warn('Radio',e));
}
