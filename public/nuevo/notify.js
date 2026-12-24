/* "Tell me about the next event". Draws the form in every [data-notify] element; the value says which one it is
   (data-notify="anniversary") and is kept with the contact. Looks again on every 'page' event, or call BRN.render().
   Saves through server/nuevo-contacts.js and says so only when the server says so. On success window gets
     br:contact  detail {place}     and     br:track  detail {event:'contact_saved',item:place} */
{
const live=window.BR_LIVE!==false,VERSION='2026-12-24';
/* The words people agree to. Same text and version as CONSENT in server/nuevo-contacts.js; a change needs a new version in both */
const YES={en:{email:'Send me Black Room event news by email: new dates, line-ups and tickets. I can leave at any time.',whatsapp:'Send me Black Room event news by WhatsApp: new dates, line-ups and tickets. I can leave at any time.'},
 es:{email:'Quiero recibir por email noticias de los eventos de Black Room: fechas nuevas, line-ups y entradas. Puedo salirme cuando quiera.',whatsapp:'Quiero recibir por WhatsApp noticias de los eventos de Black Room: fechas nuevas, line-ups y entradas. Puedo salirme cuando quiera.'}};
const ES={'Tell me about the next event':'Avísenme del próximo evento','Email':'Email','WhatsApp':'WhatsApp','How should we reach you?':'¿Por dónde te escribimos?','Your email':'Tu email','Your WhatsApp number, with country code':'Tu número de WhatsApp, con código de país','City (optional)':'Ciudad (opcional)','Keep me posted':'Avísenme',
 'How we handle your information':'Cómo tratamos tus datos','Or follow us on Instagram.':'O síguenos en Instagram.','One moment…':'Un momento…',
 'Check the email. It should look like name@example.com.':'Revisa el email. Debe verse como name@example.com.','Check the number. Start with + and the country code, like +1 305 or +58 412.':'Revisa el número. Empieza con + y el código de país, como +1 305 o +58 412.','Tick the box so we can write to you.':'Marca la casilla para que podamos escribirte.','That city name is too long.':'Ese nombre de ciudad es demasiado largo.',
 'You are on the list. We will write when there is a new date.':'Estás en la lista. Te escribiremos cuando haya una fecha nueva.','Too many tries from your connection. Wait ten minutes, or follow us on Instagram.':'Demasiados intentos desde tu conexión. Espera diez minutos, o síguenos en Instagram.',
 'We could not save it, so you are not on the list yet. Try again later, or follow us on Instagram.':'No pudimos guardarlo, así que todavía no estás en la lista. Prueba más tarde, o síguenos en Instagram.',
 'This is a preview, so nothing was saved. On blackroomus.com this adds you to the list.':'Esto es una vista previa, así que no se guardó nada. En blackroomus.com esto te agrega a la lista.'};
const SAY={email:'Check the email. It should look like name@example.com.',whatsapp:'Check the number. Start with + and the country code, like +1 305 or +58 412.',consent:'Tick the box so we can write to you.',city:'That city name is too long.',slow:'Too many tries from your connection. Wait ten minutes, or follow us on Instagram.',off:'We could not save it, so you are not on the list yet. Try again later, or follow us on Instagram.'};
document.head.insertAdjacentHTML('beforeend',`<style>
.nf{--nb:var(--ink);display:grid;gap:16px;max-width:620px;text-align:left}.sub .nf{max-width:none}
.sub form.nf{display:grid;gap:16px}.nf fieldset{margin:0;padding:0;border:0}.nf legend,.nf .nl{padding:0;font-weight:600;font-size:17px}
.nf .nt{font-size:clamp(20px,1.8vw,24px);font-weight:700;line-height:1.25}
.nf .nk{display:flex;margin-top:8px}.nf .nk label{position:relative;flex:1;min-height:48px;display:grid;place-items:center;border:2px solid var(--nb);font-weight:700;cursor:pointer}.nf .nk label+label{border-left:0}
.nf .nk input{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;opacity:0;cursor:pointer}.nf .nk label:has(:checked){background:var(--ink);color:#0a0605}.nf .nk label:has(:focus-visible){outline:3px solid var(--hot);outline-offset:3px;z-index:1}footer .nf .nk label:has(:focus-visible),footer .nf :focus-visible{outline-color:#fff}
.nf .n2{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:16px}.nf .nl{display:grid;gap:6px;align-content:end}
.nf .nl input{width:100%;min-height:52px;padding:0 14px;border:2px solid var(--nb);border-radius:0;background:#0a060566;color:var(--ink);font:500 17px "Familjen Grotesk",Arial,sans-serif}.nf .nl input::placeholder{color:#e6d6d0;opacity:.85}.nf [aria-invalid=true]{box-shadow:inset 0 0 0 2px var(--nb)}
.nf .nc{display:grid;grid-template-columns:28px 1fr;gap:12px;align-items:start;min-height:44px;font-size:16px;line-height:1.45;cursor:pointer}.nf .nc input{width:28px;height:28px;min-height:0;margin:0;padding:0;color-scheme:light;accent-color:#0a0605}
.nf .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}.nf .nm{font-size:17px;font-weight:600;line-height:1.4}.nf .nm:empty{display:none}
.nf .nx{display:flex;flex-wrap:wrap;gap:4px 24px;align-items:center;font-size:16px}
@media(max-width:560px){.nf .n2{grid-template-columns:minmax(0,1fr)}.nf .btn{width:100%}}
</style>`);
let n=0;const lang=()=>window.BRL?.lang==='es'?'es':'en';
const draw=el=>{if(el.dataset.done)return;el.dataset.done=1;const id='nf'+ ++n,place=el.dataset.notify||'form',first=el.id==='sf'?'em':id+'c';
 el.innerHTML=`<form class="nf" novalidate><p class="nt">Tell me about the next event</p>
 <fieldset><legend>How should we reach you?</legend><div class="nk"><label><input type="radio" name="${id}k" value="email" checked><span>Email</span></label><label><input type="radio" name="${id}k" value="whatsapp"><span>WhatsApp</span></label></div></fieldset>
 <div class="n2"><label class="nl"><span data-l>Your email</span><input id="${first}" data-f="contact" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" required aria-describedby="${id}m"></label><label class="nl"><span>City (optional)</span><input data-f="city" type="text" autocomplete="address-level2" maxlength="80"></label></div>
 <label class="nc"><input type="checkbox" data-f="consent" required aria-describedby="${id}m"><span data-y translate="no"></span></label>
 <div class="hp" aria-hidden="true"><label>Leave this empty<input type="text" data-f="hp" tabindex="-1" autocomplete="off"></label></div>
 <button class="btn">Keep me posted</button><p class="nm" id="${id}m" role="status"></p>
 <p class="nx"><a class="lnk" href="https://instagram.com/blackroom.us">Or follow us on Instagram.</a><a class="lnk" href="privacy/">How we handle your information</a></p></form>`;
 const F=el.querySelector('form'),f=k=>F.querySelector(`[data-f=${k}]`),m=F.querySelector('.nm'),kind=()=>F.querySelector('[type=radio]:checked').value,words=()=>F.querySelector('[data-y]').textContent=YES[lang()][kind()];
 const kept={email:'',whatsapp:''};let was='email',busy=false;words();addEventListener('lang',()=>F.isConnected&&words());
 const say=(t,bad)=>{m.textContent='';m.textContent=t;for(const k of['contact','city','consent'])f(k).toggleAttribute('aria-invalid',false);if(bad){f(bad).setAttribute('aria-invalid','true');f(bad).focus()}};
 F.addEventListener('change',e=>{if(e.target.type!=='radio')return;const k=kind(),c=f('contact');kept[was]=c.value;was=k;c.value=kept[k];c.type=k==='email'?'email':'tel';c.autocomplete=k==='email'?'email':'tel';c.placeholder=k==='email'?'':'+1 305…';F.querySelector('[data-l]').textContent=k==='email'?'Your email':'Your WhatsApp number, with country code';f('consent').checked=false;words();say('')});
 F.onsubmit=async e=>{e.preventDefault();if(busy)return;const k=kind(),v=f('contact').value.trim();
  if(!(k==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/:/^(\+|00)[\d\s().-]{8,}$/).test(v))return say(SAY[k],'contact');
  if(!f('consent').checked)return say(SAY.consent,'consent');
  if(!live)return say('This is a preview, so nothing was saved. On blackroomus.com this adds you to the list.');
  busy=true;say('One moment…');let d=null;const from=window.BRT?.source?.();
  try{const r=await fetch('/api/nuevo/contacts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:k,contact:v,city:f('city').value,consent:true,version:VERSION,lang:lang(),place,page:window.BRT?.page?.()||'',source:from?.source,campaign:from?.campaign,hp:f('hp').value}),signal:AbortSignal.timeout?.(15000)});d=await r.json()}catch{}
  busy=false;
  if(d?.ok===true){const p=document.createElement('p');p.className='nt';p.tabIndex=-1;p.style.outline='0';p.textContent='You are on the list. We will write when there is a new date.';F.replaceChildren(p);p.focus({preventScroll:true});
   dispatchEvent(new CustomEvent('br:contact',{detail:{place}}));dispatchEvent(new CustomEvent('br:track',{detail:{event:'contact_saved',item:place}}));return}
  const x=d?.error;say(SAY[Object.hasOwn(SAY,x)?x:'off'],x==='email'||x==='whatsapp'?'contact':x==='consent'||x==='city'?x:null)}};
const render=(root=document)=>root.querySelectorAll('[data-notify]').forEach(draw);
addEventListener('page',()=>render());document.addEventListener('DOMContentLoaded',()=>{window.BRL?.add(ES);render()});
window.BRN={render,VERSION,YES};render()}
