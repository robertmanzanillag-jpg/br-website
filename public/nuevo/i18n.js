/* EN/ES switch. The site is written in English; this file swaps what is on screen for Spanish and back.
   Words live in es.json (English text -> Spanish text), downloaded only when someone wants Spanish. Phrases with a number,
   a date or a name are in `rules` below. New content is picked up by itself, before it is painted.
   Not translated: artist, event, album, venue and T-shirt names, and Kong's own event descriptions.
   Mark anything else with translate="no". Other scripts can use BRL.lang, BRL.set('es'|'en') and BRL.add({english:spanish}),
   and listen for the 'lang' event on window. */
{
const $=i=>document.getElementById(i),KEY='br-lang',FILE=new URL('es.json',document.currentScript?.src||location.href).href;
const ATTR=['placeholder','aria-label','title','alt'],SKIP='#eq,script,style,textarea,[translate=no],.gc strong,.ev h3,.ev .tx>p,.nof,.cal a,.cal .rd,.ci b,#flow strong,#vn,#tn';
let lang='en',dict=null,extra={},wait=null,memo=new Map();

/* ---- words ---- */
const WD={Sun:'Dom',Mon:'Lun',Tue:'Mar',Wed:'Mié',Thu:'Jue',Fri:'Vie',Sat:'Sáb'};
const MO='January February March April May June July August September October November December'.split(' '),ME='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const mes=m=>ME[MO.findIndex(x=>x.startsWith(m))],cap=s=>s[0].toUpperCase()+s.slice(1),mm=MO.map(m=>m.slice(0,3)).join('|'),ml=MO.join('|');
const rules=[
 [new RegExp(`^(${Object.keys(WD).join('|')}), (${mm}) (\\d+)(?:, (\\d{4}))?([^]*)$`),(a,w,m,d,y,r)=>`${WD[w]}, ${d} ${mes(m).slice(0,3)}${y?' '+y:''}${r.startsWith('. ')?'. '+tr(r.slice(2)):r}`],
 [new RegExp(`^(${ml}) (\\d{4})$`),(a,m,y)=>cap(mes(m))+' '+y],
 /* Robert decides whether this courtesy note stays */
 [new RegExp(`^Last updated: (${ml}) (\\d+), (\\d{4})$`),(a,m,d,y)=>`Última actualización: ${d} de ${mes(m)} de ${y}. Traducción de cortesía: la versión en inglés es la de referencia.`],
 [/^(\d+) days to go$/,'Faltan $1 días'],
 [/^([\d.,]+) photos?(?:\. This preview holds (\d+))?$/,(a,n,p)=>`${n} foto${n==='1'?'':'s'}${p?`. Esta vista previa trae ${p}`:''}`],
 [/^([\d,]+) of ([\d,]+)$/,'$1 de $2'],
 [/^(.+), (\d+) sets$/,(a,p,n)=>`${tr(p)}, ${n} sets`],
 [/^Get tickets, from (.+)$/,'Comprar entradas, desde $1'],
 [/^(\$[\d.,]+) to (\$[\d.,]+)$/,'$1 a $2'],
 [/^Size (\S+), (\d+ × .+)$/,'Talla $1, $2'],
 [/^Next: (.+)$/,'Siguiente: $1'],
 [/^Flyer for (.+)$/,'Flyer de $1'],
 [/^Play (.+)$/,'Reproducir $1'],
 [/^(?:(.+), )?([\d.,]+[KMB]?) views?(, \d+ min)?$/,(a,p,n,r)=>`${p?tr(p)+', ':''}${n} vistas${r||''}`],
 [/^(.+), (\d+ min)$/,(a,p,r)=>tr(p)+', '+r],
 [/^(.*?)(Garment laid flat, in (?:inches|centimeters)\.)(.*)$/,(a,n,g,r)=>n+tr(g)+r],
 [/^(.+) photos \| Black Room$/,(a,t)=>word(t+' photos')?word(t+' photos')+' | Black Room':`Fotos de ${t} | Black Room`],
 [new RegExp(`^(.+), (${mm}) (\\d+), (\\d{4}) \\| Black Room$`),(a,t,m,d,y)=>`${t}, ${d} ${mes(m).slice(0,3)} ${y} | Black Room`],
 [/^([^:|]+): (.+) \| Black Room$/,(a,n,t)=>`${n}: ${tr(t)} | Black Room`],
 [/^(.+) \| Black Room$/,(a,t)=>tr(t)+' | Black Room']
];
const word=s=>Object.hasOwn(extra,s)?extra[s]:Object.hasOwn(dict,s)?dict[s]:undefined;
const tr=s=>{let o=memo.get(s);if(o!==undefined)return o;o=word(s);
 if(o===undefined){const[,a,c,z]=s.match(/^(\s*)([^]*?)(\s*)$/),k=c.replace(/\s+/g,' ');let r=k&&word(k);
  if(r===undefined)for(const[x,f]of rules)if(x.test(k)){r=k.replace(x,f);break}
  o=r&&r!==k?a+r+z:s}
 if(memo.size>4000)memo.clear();memo.set(s,o);return o};

/* ---- page: every change remembers the English it replaced, so going back is exact ---- */
const texts=new WeakMap(),attrs=new WeakMap(),titles=new Map();
const swap=(now,rec,put)=>{ // returns the record to keep
 if(rec&&now===rec.es){if(lang==='en')put(rec.en);return rec}
 if(lang==='en')return;const es=tr(now);if(es===now)return;put(es);return{en:now,es}};
const text=n=>{const r=swap(n.data,texts.get(n),v=>n.data=v);r?texts.set(n,r):texts.delete(n)};
const attr=(e,a)=>{const v=e.getAttribute(a),m=attrs.get(e);if(!v)return;const r=swap(v,m?.[a],x=>e.setAttribute(a,x));if(r)attrs.set(e,{...m,[a]:r});else if(m)delete m[a]};
/* the owner's words on an event page stay as written */
const kong=e=>e.matches('.prose>p:not([style]):not([class])')&&!!e.parentNode.querySelector('.facts');
const skip=e=>e.matches(SKIP)||kong(e),within=e=>{for(;e&&e!==document.body;e=e.parentElement)if(skip(e))return true;return false};
const walk=root=>{if(root.nodeType===3){text(root);return}if(root.nodeType!==1||skip(root))return;
 const w=document.createTreeWalker(root,5,n=>n.nodeType===1&&skip(n)?2:1);for(let n=root;n;n=w.nextNode())if(n.nodeType===3)text(n);else for(const a of ATTR)if(n.hasAttribute(a))attr(n,a)};
/* the tab title is also saved and restored by the page itself, so it is matched by its words */
const tab=()=>{const now=document.title,en=titles.get(now)??now;const to=lang==='es'?tr(en):en;if(to!==now){if(lang==='es')titles.set(to,en);document.title=to}};

/* ---- hero title: one <i> per letter, animated by scenes.js, which looks the letters up again on 'title' ---- */
const eq=$('eq');let big=null,busy=false;
const spell=(t,size)=>{const i=eq.firstElementChild?.cloneNode(false)||document.createElement('i');i.removeAttribute('style');i.setAttribute('aria-hidden','true');
 eq.replaceChildren(...[...t].map(c=>{const x=i.cloneNode(false);x.textContent=c;return x}));eq.setAttribute('aria-label',t);eq.style.fontSize=size;
 busy=true;try{dispatchEvent(new Event('title'))}finally{busy=false}};
const size=t=>t.length>10?`min(${(innerWidth<1000?200:150)/t.length}vw,${innerWidth<1000?20:26}vh)`:'';
const hero=()=>{if(!eq||busy)return;const now=eq.getAttribute('aria-label')||'';if(!big||now!==big.es)big={en:now,es:null,fs:eq.style.fontSize};
 if(lang==='es'){if(big.es)return;const es=tr(big.en);if(es!==big.en){big.es=es;spell(es,size(es))}}else if(big.es){const b=big;big=null;spell(b.en,b.fs)}};
addEventListener('title',hero);

const watch=new MutationObserver(L=>{const done=new Set();for(const m of L){const t=m.target;if(document.head.contains(t)){tab();continue}
 if(m.type==='childList')for(const n of m.addedNodes){if(done.has(n)||!n.isConnected||(n.parentElement&&within(n.parentElement)))continue;done.add(n);walk(n)}
 else if(m.type==='characterData'){if(t.isConnected&&!within(t.parentElement))text(t)}
 else if(!within(t))attr(t,m.attributeName)}});
let on=false;const all=()=>{memo.clear();walk(document.body);tab();hero()};
const listen=()=>{if(on)return;on=true;watch.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});watch.observe(document.head,{subtree:true,childList:true,characterData:true})};

/* ---- the switch: beside the cart, and in the phone menu ---- */
document.head.insertAdjacentHTML('beforeend',`<style>
#lg{flex:none;width:44px;height:44px;margin-left:-10px;padding:0;background:none;border:0;color:inherit;font:700 16px/1 "Familjen Grotesk",Arial,sans-serif;cursor:pointer}#lg:hover{text-decoration:underline;text-underline-offset:4px}
#lgm{display:none}
@media(max-width:820px){.top{gap:12px}.top nav{max-height:calc(100vh - 72px);max-height:calc(100dvh - 72px);overflow-y:auto}#lgm{display:flex;gap:8px;margin-top:18px}#lgm button{min-height:44px;padding:0 18px;border:1.5px solid #5a5250;background:none;color:inherit;font:600 16px "Familjen Grotesk",Arial,sans-serif;cursor:pointer}#lgm [aria-pressed=true]{background:var(--ink);color:#0a0605;border-color:var(--ink)}}
@media(max-width:379px){#lg{display:none}}
/* room for the accents on titles of two or more lines */
:where(html[lang=es]) :is(h2,.big){line-height:.98}
</style>`);
const b=document.createElement('button'),m=document.createElement('div');b.id='lg';b.type='button';b.translate=false;m.id='lgm';m.translate=false;m.setAttribute('role','group');
m.innerHTML='<button type="button" lang="en" data-l="en">English</button><button type="button" lang="es" data-l="es">Español</button>';
const cart=$('cb'),nav=$('nav');cart?cart.before(b):$('top')?.append(b);nav?.append(m);
const paint=()=>{const es=lang==='es';b.textContent=es?'EN':'ES';b.lang=es?'en':'es';b.setAttribute('aria-label',es?'EN, switch to English':'ES, cambiar a español');m.setAttribute('aria-label',es?'Idioma':'Language');for(const x of m.children)x.setAttribute('aria-pressed',x.dataset.l===lang)};
b.onclick=()=>set(lang==='es'?'en':'es',true);m.onclick=e=>{const x=e.target.closest('[data-l]');if(x)set(x.dataset.l,true)};

let want='en';
const set=async(l,chosen)=>{want=l=l==='es'?'es':'en';
 if(chosen){try{localStorage.setItem(KEY,l)}catch{}
  const u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.delete('lang');try{history.replaceState(history.state,'',u)}catch{}}}
 if(l==='es'&&!dict){try{dict=await(wait??=fetch(FILE).then(r=>{if(!r.ok)throw r.status;return r.json()}))}catch(e){wait=null;console.warn('Spanish',e);return}if(want!==l)return}
 if(l===lang)return;lang=l;document.documentElement.lang=l;paint();if(l==='es')listen();all();dispatchEvent(new CustomEvent('lang',{detail:l}));dispatchEvent(new Event('resize'))};
window.BRL={get lang(){return lang},set:l=>set(l,true),add:o=>{Object.assign(extra,o);if(lang==='es')all()}};
paint();

/* ?lang= wins, then the last choice, then the browser's first language */
const q=(new URLSearchParams(location.search).get('lang')||'').slice(0,2).toLowerCase();let kept='';try{kept=localStorage.getItem(KEY)||''}catch{}
const first=/^(en|es)$/.test(q)?q:/^(en|es)$/.test(kept)?kept:/^es\b/i.test((navigator.languages||[])[0]||navigator.language||'')?'es':'en';
if(q===first)try{localStorage.setItem(KEY,q)}catch{}
if(first==='es')set('es');
}
