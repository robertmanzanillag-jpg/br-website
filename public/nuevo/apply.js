/* Apply and Partners pages. They hang from BRX.pages, like the ones in extras.js.
   Every form posts to the address its old page already used, with the same field names and the same kind of values,
   so Robert's applications page keeps reading them. The list was taken from the live pages on 24 Dec 2026
   (they are newer than the ones in this repo). If one of those pages changes its fields, change them here too.
   What people type is kept in memory only: it survives moving around the site, not closing it.
   build-pages.mjs runs this file without a browser, so nothing outside `start` may touch the document. */
{
const live=window.BR_LIVE!==false,$=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const MAIL='info@blackroom.miami',GB=2**30,AUDIO='.mp3,.wav,.flac,.aiff,.aif,.ogg,.m4a,.aac,.zip';

/* ---- the forms ----
   field: n name, l label, k kind (text by default), o optional, h hint, max, ac autocomplete, at puts the @ in front,
          when shown only if that yes/no answer is yes (sent empty otherwise, as the old pages do), own kept apart per role */
const name={n:'fullName',l:'Full name',ac:'name'},email={n:'email',l:'Email address',k:'email',ac:'email',max:254},phone={n:'phone',l:'Phone number',k:'tel',ac:'tel'},ig={n:'instagram',l:'Instagram',h:'For example @yourname',at:1};
const deck=[name,{n:'age',l:'Age',k:'number',min:18,top:99,h:'18 or over'},email,phone,{...ig,o:1},{n:'soundcloud',l:'SoundCloud',o:1,h:'For example soundcloud.com/yourprofile'},{n:'genre',l:'Genre you play',h:'For example techno, hard techno, melodic, house'},{n:'playedBefore',l:'Have you played before?',k:'yesno'},{n:'attendedEvent',l:'Have you been to a Black Room event?',k:'yesno'},{n:'whichEvent',l:'Which events?',k:'area',o:1,when:'attendedEvent',h:'Name or date, whatever you remember'}];
const worked=l=>[{n:'experience',l,k:'yesno',own:1},{n:'experienceWhere',l:'Where? Which venues or brands?',k:'area',o:1,own:1,when:'experience'}];
const F={
 dj:{t:'DJ for us',lead:'The general application for the Black Room DJ roster.',d:'Apply to join the Black Room DJ roster in Miami: tell us your sound, your experience and where to hear you.',h:'Join the roster',p:['We’re building our DJ roster for Black Room. Tell us about your sound, experience, and connection to the community.'],to:'/api/dj-for-us-applications',f:deck,b:'Send application',ok:['Application received','Thanks for applying to join Black Room. We’ll review your information and reach out if there’s a fit.']},
 'open-decks':{t:'Open decks',lead:'Every Thursday, before Black Room Radio.',d:'Sign up for the Black Room open deck session: 30 minutes, Thursdays from 5:00 PM to 7:00 PM, before Black Room Radio.',h:'Every Thursday',p:['Open deck session: 30 minutes, 5:00 PM to 7:00 PM, before Black Room Radio. Sign up to secure your slot.','This form is only for the open decks. To join the DJ roster, use <a href="apply/dj/">DJ for us</a>.'],to:'/api/open-deck',f:deck,b:'Sign up',ok:['You’re signed up','We will reach out to you with an available slot. We recommend bringing friends to support.']},
 argentina:{t:'Argentina',lead:'Apply to play with Black Room Radio Argentina.',d:'Apply to play with Black Room Radio Argentina: send your genres and a link to a set.',h:'Play in Argentina',p:['For DJs who want to play with Black Room in Argentina. Send us a public set so we can hear you.'],to:'/api/argentina-applications',f:[{...name,l:'Name',h:'Full name or artist name',max:100},{...ig,max:100},email,{n:'genres',l:'Genres',max:180,h:'List the genres that best represent your sound.'},{n:'setUrl',l:'Set link',k:'url',max:500,h:'A public SoundCloud, Mixcloud, YouTube or similar link.'},{n:'interest',l:'Why do you want to play with us?',k:'area',max:500}],b:'Send application',ok:['Application received','Thank you for sharing your sound. Our team will review your application and contact you if you are selected to play with Black Room in Argentina.']},
 brasil:{t:'Brasil',lead:'Apply to the Black Room DJ Contest Brasil.',d:'Apply to the Black Room DJ Contest Brasil with your genres and your SoundCloud.',h:'DJ Contest Brasil',p:['For DJs who want to enter the Black Room Radio contest in Brasil.'],to:'/api/brasil-dj-contest-applications',f:[{...name,max:100},email,{n:'genres',l:'Genres',max:180},{...ig,at:0,max:100},{n:'soundcloud',l:'SoundCloud',k:'url',max:500,h:'The full link to your profile'}],b:'Send application',ok:['Application received','Thanks for applying to the Black Room DJ Contest Brasil.']},
 label:{t:'Demos',lead:'Send your unreleased music to the Black Room label.',d:'Send a demo to the Black Room label: one unreleased, downloadable track, by SoundCloud link or file.',h:'One track, unreleased',p:['Send us your unreleased music for consideration. Submit one downloadable track.','Public or private SoundCloud links are accepted. The track must be available for download.'],to:'/api/label-applications',multi:1,f:[{n:'firstName',l:'First name',ac:'given-name',max:80},{n:'lastName',l:'Last name',ac:'family-name',max:80},email,{n:'artistName',l:'Artist name',max:120},{...ig,max:120},{n:'soundcloud',l:'SoundCloud profile',k:'url',max:500},{n:'trackUrl',l:'SoundCloud link to the track',k:'url',max:500,h:'Public or private. It must be available for download.'},{n:'demoFiles',l:'Demo files',k:'files',o:1,h:'MP3, WAV, FLAC, AIFF, OGG, M4A, AAC or ZIP. Up to 10 files, 1 GB in total.'}],b:'Send track',ok:['Track submitted','Thank you for sending us your music. The Black Room label team will review your submission and contact you if it is a fit.']},
 team:{t:'Join the team',lead:'Promoters, ambassadors, content creators and hostesses.',d:'Work with Black Room in Miami: apply as a promoter, ambassador, content creator or hostess.',h:'Work with us',p:['Choose what you want to do and tell us about you.'],to:'/api/team-application',roles:{promoter:'Promoter',ambassador:'Ambassador / content creator',hostess:'Hostess'},
  byRole:{promoter:[name,ig,...worked('Have you worked as a promoter before?'),phone,email],ambassador:[name,ig,phone,email,{n:'canRepresent',l:'Can you represent the brand on social media?',k:'yesno'},{n:'canAttendShoots',l:'Can you attend shoots at least once a month?',k:'yesno'}],hostess:[name,ig,...worked('Have you worked as a hostess before?'),phone,email,{n:'availability',l:'Availability',k:'area',h:'Which days and times are you available?'}]},
  b:'Send application',ok:['Application received','Thanks for applying to Black Room. We’ll review your info and get back to you on Instagram.']},
 vendor:{t:'Vendors',lead:'Apply to set up at our events.',d:'Sell or show your work at Black Room events in Miami: clothing, art, jewelry, accessories and more.',h:'Set up your stand',p:['Clothing, art, jewelry, accessories or something else: tell us what you bring and what you need.','We review every application and will reach out if it’s a good fit.'],to:'/api/vendor-applications',f:[{n:'businessName',l:'Business or brand name',ac:'organization'},phone,{...ig,at:0},{n:'website',l:'Website',k:'url',o:1},{n:'businessDescription',l:'What do you sell or showcase?',k:'area'},{n:'hasOwnTable',l:'Do you have your own table or setup?',k:'yesno',yes:'Yes, I bring my own',no:'No, I need one provided'},{n:'needsPower',l:'Do you need a power outlet?',k:'yesno'}],b:'Send application',ok:['Application received','Thanks for applying. We review all submissions and will reach out if it’s a match.']}
};

/* ---- what has been typed, per form ---- */
const kept={},S=id=>kept[id]??={v:{},files:[],role:'promoter',st:'',err:'',pct:0};
const fields=id=>F[id].byRole?F[id].byRole[S(id).role]:F[id].f,slot=(id,f)=>f.own?S(id).role+'.'+f.n:f.n,shown=(id,f)=>!f.when||S(id).v[slot(id,{...f,n:f.when})]==='yes';
/* the values as they are sent */
const link=v=>v&&!/^[a-z][a-z\d+.-]*:/i.test(v)&&/^[^\s/]+\.[^\s/]{2,}/.test(v)?'https://'+v:v;
const value=(id,f)=>{let v=String(S(id).v[slot(id,f)]??'').trim();if(!shown(id,f))return'';if(f.at&&v&&v[0]!=='@'&&!v.includes('instagram.com'))v='@'+v;return f.k==='url'?link(v):v};
const payload=id=>{const o=F[id].roles?{role:S(id).role}:{};for(const f of fields(id))if(f.k!=='files')o[f.n]=value(id,f);return o};
const wrong=(id,f)=>{if(!shown(id,f))return'';
 if(f.k==='files'){const L=S(id).files;return L.some(x=>!AUDIO.split(',').some(e=>x.name.toLowerCase().endsWith(e)))?'One of those files is not a type we accept.':L.length>10?'Choose up to 10 files.':L.reduce((a,x)=>a+x.size,0)>GB?'Together the files must stay under 1 GB.':''}
 const v=value(id,f);if(!v)return f.o?'':f.k==='yesno'?'Choose one.':'Please fill this in.';
 if(f.k==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return'That email does not look complete.';
 if(f.k==='tel'&&v.replace(/\D/g,'').length<7)return'That phone number looks too short.';
 if(f.k==='number'&&!(/^\d+$/.test(v)&&+v>=f.min&&+v<=f.top))return'Enter an age from 18 to 99.';
 if(f.k==='url'){try{const u=new URL(v);if(!/^https?:$/.test(u.protocol)||!u.hostname.includes('.'))throw 0}catch{return'Paste the full link, starting with https://'}}
 return''};

/* ---- drawing ---- */
const css=`<style>.ap h2{font-size:clamp(46px,5.4vw,84px)}.ap .prose p+p{margin-top:16px}.ap form.f{gap:24px}
.ap .q{display:grid;gap:7px;border:0;margin:0;padding:0}.ap form.f .q>label{display:block}.ap .q>label,.ap legend{font-weight:600;padding:0}.ap legend{margin-bottom:7px}.ap .q i{font-style:normal;font-weight:400;color:var(--mute)}
.ap .hi{font-size:16px;color:var(--mute)}.ap .er{font-size:16px;font-weight:600;color:#ff8375}.ap .er:empty{display:none}.ap textarea.fld{min-height:120px;padding:12px 16px;resize:vertical}
.ap [aria-invalid=true]{border-color:var(--hot)}.ap .yn{display:flex;flex-wrap:wrap;gap:8px}.ap .yn label{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 18px;border:1.5px solid #6a615e;font-weight:600;cursor:pointer}
.ap .yn input{width:20px;height:20px;margin:0;accent-color:var(--red)}.ap .yn label:has(:checked){background:var(--ink);color:#0a0605;border-color:var(--ink)}.ap .yn label:has(:focus-visible),.ap .drop:has(:focus-visible){outline:3px solid var(--hot);outline-offset:3px}
.ap .drop{position:relative;display:grid;place-items:center;min-height:96px;border:2px dashed #6a615e;font-weight:600}.ap .drop:hover{border-color:var(--ink)}.ap .drop input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.ap .fl li{display:flex;align-items:center;gap:14px;border-top:1.5px solid #3a302d}.ap .fl span:first-child{flex:1;overflow-wrap:anywhere}.ap .fl button{min-height:44px;background:none;border:0;color:inherit;font:600 16px "Familjen Grotesk",Arial,sans-serif;text-decoration:underline;cursor:pointer}
.ap .bad{padding:16px 18px;border:2px solid var(--hot)}.ap .bad:empty{display:none}.ap .btn[aria-disabled=true]{background:#aaa3a0;cursor:default}.ap .btn span+span:not(:empty){margin-left:8px}
.ap .ok{padding:clamp(26px,4vw,52px);background:var(--ink);color:#0a0605;outline:0}.ap .ok p{margin-top:20px;font-size:19px;max-width:44ch}.ap .ok .btn{margin-top:28px;background:#0a0605;color:var(--ink)}.ap .ok .btn:hover{background:var(--red)}
.way{border-top:2px solid #3a302d;display:grid;grid-template-columns:minmax(0,3fr) minmax(0,9fr);gap:0 clamp(20px,4vw,60px)}.way+.way{margin-top:clamp(28px,4vw,56px)}.way h2{font-size:clamp(44px,5vw,76px);padding-top:22px}
.way li+li{border-top:1.5px solid #3a302d}.way a{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 28px;align-items:center;padding:22px 0;text-decoration:none}.way b{font-size:clamp(30px,3vw,46px)}.way a:hover b{color:var(--hot)}
.ap .steps li{align-items:start}.pn4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}.pn4 div{display:flex;flex-direction:column}.pn4 dd{order:-1;font-size:clamp(60px,8vw,120px)}.pn4 dt{font-size:19px}
.pw{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.pw a{display:block;overflow:hidden}.pw a:first-child{grid-column:span 2;grid-row:span 2}.pw img{width:100%;height:100%;object-fit:cover;aspect-ratio:3/2;transition:opacity .2s}.pw a:hover img{opacity:.75}
.ctry{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px;margin-top:32px}.ctry a{display:flex;justify-content:space-between;align-items:center;min-height:56px;border-top:1.5px solid #3a302d;text-decoration:none;font-weight:600;font-size:19px}.ctry a:hover{color:var(--hot)}.ctry span{color:var(--mute)}
@media(max-width:820px){.way,.way a{grid-template-columns:minmax(0,1fr)}.way h2{padding-bottom:8px}.way a{padding:16px 0}.pn4{grid-template-columns:1fr 1fr}.pw{grid-template-columns:1fr 1fr}.ctry{grid-template-columns:1fr 1fr;gap:0 18px}.ap .btn.go1{width:100%}}</style>`;
const mb=n=>(n/2**20).toFixed(1)+' MB';
const fileList=id=>S(id).files.map((x,i)=>`<li><span translate="no">${esc(x.name)}</span><span>${mb(x.size)}</span><button type="button" data-out="${i}" aria-label="Remove file ${i+1}">Remove</button></li>`).join('');
const draw=(id,f)=>{const i='q-'+f.n,v=S(id).v[slot(id,f)]??'',opt=f.o?' <i>(optional)</i>':'',hint=f.h?`<span class="hi" id="${i}-h">${esc(f.h)}</span>`:'',er=`<span class="er" id="${i}-e"></span>`,by=`aria-describedby="${f.h?i+'-h ':''}${i}-e"${f.o?'':' aria-required="true"'}`,hide=shown(id,f)?'':' hidden';
 if(f.k==='yesno')return`<fieldset class="q" data-q="${f.n}" role="radiogroup" ${by}><legend>${esc(f.l)}</legend><div class="yn">${['yes','no'].map((x,n)=>`<label><input type="radio" name="${f.n}" value="${x}"${n?'':` id="${i}"`}${v===x?' checked':''}><span>${esc(f[x]||(n?'No':'Yes'))}</span></label>`).join('')}</div>${er}</fieldset>`;
 if(f.k==='files')return`<div class="q" data-q="${f.n}"><label for="${i}"><span>${esc(f.l)}</span>${opt}</label><div class="drop"><span>Choose files or drop them here</span><input type="file" id="${i}" multiple accept="${AUDIO}" ${by}></div>${hint}<ul class="fl">${fileList(id)}</ul>${er}</div>`;
 const at=`class="fld" id="${i}" name="${f.n}" ${by}${f.max?` maxlength="${f.max}"`:''}`;
 return`<div class="q" data-q="${f.n}"${hide}><label for="${i}"><span>${esc(f.l)}</span>${opt}</label>${f.k==='area'?`<textarea ${at} rows="4">${esc(v)}</textarea>`:`<input ${at} type="${{email:'email',tel:'tel'}[f.k]||'text'}"${f.k==='url'?' inputmode="url"':f.k==='number'?' inputmode="numeric"':''}${/^(email|url)$/.test(f.k)||f.n==='instagram'||f.n==='soundcloud'?' autocapitalize="none" spellcheck="false"':''} autocomplete="${f.ac||'off'}" value="${esc(v)}">`}${hint}${er}</div>`};
const inside=id=>{const s=S(id),a=F[id];if(s.st==='sent')return`<div class="ok" id="apo" tabindex="-1" role="status"><h2>${esc(a.ok[0])}</h2><p>${esc(a.ok[1])}</p><button type="button" class="btn" id="apn">Send another</button></div>`;
 const busy=s.st==='sending';
 return`<form class="f" id="apf" novalidate onsubmit="return false">${a.roles?`<fieldset class="q"><legend>What do you want to do?</legend><div class="yn">${Object.entries(a.roles).map(([k,l])=>`<label><input type="radio" name="role" value="${k}"${s.role===k?' checked':''}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>`:''}${fields(id).map(f=>draw(id,f)).join('')}
 <div class="bad" id="apb" role="alert"></div><button class="btn go1" id="aps"${busy?' aria-disabled="true"':''}><span>${busy?'Sending…':a.b}</span><span></span></button><p class="hi"><a href="privacy/">How we handle your information</a></p></form>`};
const formPage=id=>{const a=F[id];return[a.t,a.lead,`${css}<section class="bandp ap"><div class="in"><a class="back lnk" href="apply/">Back to all options</a><div class="two"><div class="prose"><h2 style="margin:0 0 24px">${esc(a.h)}</h2>${a.p.map(p=>`<p>${p}</p>`).join('')}</div><div id="apw">${inside(id)}</div></div></div></section>`,()=>start(id),`${id==='brasil'?'DJ Contest Brasil':id==='label'?'Send a demo':id==='argentina'?'DJs in Argentina':a.t} | Black Room`,,a.d]};

/* ---- in the browser ---- */
const start=id=>{const a=F[id],s=S(id);
 if(a.roles){const r=new URLSearchParams(location.search).get('role');if(r&&Object.hasOwn(a.roles,r)&&r!==s.role&&!s.st)s.role=r}
 paint(id)};
const here=id=>$('apw')&&$('apw').dataset.f===id;
const say=(f,t)=>{const q=$('apw').querySelector(`[data-q="${f.n}"]`);if(!q)return;q.querySelector('.er').textContent=t;const i=f.k==='yesno'?q:$('q-'+f.n);t?i.setAttribute('aria-invalid','true'):i.removeAttribute('aria-invalid')};
const trouble=(id)=>{const b=$('apb');if(!b)return;const t=S(id).err;b.innerHTML=t?`<p></p><p>What you wrote is still here. You can try again, or write to <a href="mailto:${MAIL}">${MAIL}</a>.</p>`:'';if(t)b.firstChild.textContent=t};
const paint=(id,focus)=>{const w=$('apw'),s=S(id);w.dataset.f=id;w.innerHTML=inside(id);
 if(s.st==='sent'){$('apn').onclick=()=>{delete kept[id];paint(id);w.querySelector('input').focus({preventScroll:true});w.scrollIntoView({block:'start'})};if(focus){$('apo').focus({preventScroll:true});w.scrollIntoView({block:'center'})}return}
 trouble(id);progress(id);const form=$('apf'),by=n=>fields(id).find(f=>f.n===n);
 form.oninput=e=>{const t=e.target,f=by(t.name);if(!f||t.type==='file')return;s.v[slot(id,f)]=t.value;
  if(f.k==='yesno')for(const x of fields(id))if(x.when===f.n)w.querySelector(`[data-q="${x.n}"]`).hidden=!shown(id,x);
  if(w.querySelector(`[data-q="${f.n}"] .er`).textContent&&!wrong(id,f))say(f,'')};
 form.onchange=e=>{const t=e.target;if(t.name==='role'){s.role=t.value;if(live){const u=new URL(location.href);u.searchParams.set('role',t.value);try{history.replaceState(history.state,'',u)}catch{}}paint(id);w.querySelector('[name=role]:checked').focus({preventScroll:true});return}
  if(t.type==='file'){for(const x of t.files)if(!s.files.some(y=>y.name===x.name&&y.size===x.size&&y.lastModified===x.lastModified))s.files.push(x);t.value='';files(id)}};
 form.onclick=e=>{const b=e.target.closest('[data-out]');if(b&&s.st!=='sending'){s.files.splice(+b.dataset.out,1);files(id);$('q-demoFiles').focus()}};
 /* on leaving a field: show the value as it will be sent, and what is wrong with it if something was typed */
 form.addEventListener('focusout',e=>{const f=by(e.target.name);if(!f||f.k==='yesno'||!e.target.value.trim())return;if(f.at||f.k==='url')s.v[slot(id,f)]=e.target.value=value(id,f);say(f,wrong(id,f))});
 form.onsubmit=e=>{e.preventDefault();send(id)}};
const files=id=>{const f=fields(id).find(f=>f.k==='files');$('apw').querySelector('.fl').innerHTML=fileList(id);say(f,wrong(id,f))};
const progress=id=>{if(!here(id)||!$('aps'))return;const s=S(id);$('aps').lastChild.textContent=s.st==='sending'&&s.files.length&&s.pct?s.pct+'%':''};
const send=id=>{const a=F[id],s=S(id);if(s.st)return; /* one at a time, whatever is pressed */
 let first=null;for(const f of fields(id)){const t=wrong(id,f);say(f,t);if(t)first??=f}
 if(first){const i=$('q-'+first.n);i.focus({preventScroll:true});i.closest('.q').scrollIntoView({block:'center'});return}
 const end=(ok,err)=>{if(s.st!=='sending')return;s.st=ok?'sent':'';s.err=ok?'':err;if(ok)dispatchEvent(new CustomEvent('br:track',{detail:{event:'form_sent',item:id}}));if(ok){s.v={};s.files=[]}s.pct=0;if(!here(id))return;
  if(ok)return paint(id,1);const b=$('aps');b.removeAttribute('aria-disabled');b.firstChild.textContent=a.b;progress(id);trouble(id);$('apb').scrollIntoView({block:'center'})};
 s.st='sending';s.err='';s.pct=0;trouble(id);const b=$('aps');b.setAttribute('aria-disabled','true');b.firstChild.textContent='Sending…';
 if(!live)return end(false,'This is a preview, so nothing was sent.');
 let body,o=payload(id);if(a.multi){body=new FormData();for(const k in o)body.append(k,o[k]);for(const x of s.files)body.append('demoFiles',x,x.name)}else body=JSON.stringify(o);
 const x=new XMLHttpRequest();x.open('POST',a.to);if(!a.multi)x.setRequestHeader('Content-Type','application/json');if(!s.files.length)x.timeout=60000;
 x.upload.onprogress=e=>{if(e.lengthComputable){s.pct=Math.floor(e.loaded/e.total*100);progress(id)}};
 /* a web page instead of an answer means that nobody took the form: never call that a success */
 x.onload=()=>{let d=null;try{d=JSON.parse(x.responseText)}catch{}const good=x.status>=200&&x.status<300&&!/html/i.test(x.getResponseHeader('content-type')||'')&&d?.success!==false&&(id!=='brasil'||d?.success===true);
  end(good,typeof d?.error==='string'&&d.error?d.error.slice(0,300):x.status===413?'Those files are too big for our server.':'That did not go through.')};
 x.onerror=x.ontimeout=()=>end(false,'We got no answer, so we cannot tell whether it arrived.');
 x.send(body)};
addEventListener('beforeunload',e=>{if(Object.values(kept).some(s=>s.st==='sending'))e.preventDefault()});

/* ---- the first page: what do you want to do ---- */
const WAYS=[['Play',[['apply/dj/','DJ for us','The general application for our DJ roster.'],['apply/open-decks/','Open decks','30 minutes, Thursdays from 5:00 PM to 7:00 PM, before Black Room Radio.'],['apply/argentina/','Argentina','For DJs who want to play with Black Room Radio Argentina.'],['apply/brasil/','DJ Contest Brasil','For DJs who want to enter the contest in Brasil.']]],['Release',[['apply/label/','Send a demo','Unreleased music for the Black Room label.']]],['Work',[['apply/team/','Join the team','Promoter, ambassador, content creator or hostess.']]],['Sell',[['apply/vendor/','Vendors','Set up your stand at our events.']]]];
const hub=()=>['Apply','Play, release, work or sell with Black Room.',`${css}<section class="bandp"><div class="in">${WAYS.map(([t,L])=>`<div class="way"><h2>${t}</h2><ul>${L.map(([h,n,p])=>`<li><a href="${h}"><b class="big">${n}</b><span>${p}</span></a></li>`).join('')}</ul></div>`).join('')}<div class="prose" style="margin-top:clamp(48px,6vw,90px)"><p>Black Room Radio in Miami has no separate form: DJ for us is the general one.</p><div class="links"><a class="btn o" href="academy/">Learn to DJ</a><a class="btn o" href="partners/">Brands, venues and sponsors</a></div></div></div></section>`,,'Apply to play, release, work or sell | Black Room',,'Every way to take part in Black Room: join the DJ roster, play open decks, send a demo, join the team or sell at our events in Miami.'];

/* ---- partners: only what is confirmed. No prices, no audience figures, no names of partners ---- */
const PH=[['ii-anniversary-fest','z-cx8mt0a8a888','The stage and screen at the II Anniversary Fest'],['cadzow','z-ubu3cafb8e3d','The crowd under white lights at Cadzow'],['blood-feast','z-45722dd4ba2d','Hands up in front of the Blood Feast stage'],['kx-chr-briela','z-vbsub8adb046','A full floor in blue and red light at KX CHR & Briela'],['yacht-rave','d-1QnuGOHq4Isw','DJs playing on the water at the Yacht Rave']];
const CO={usa:'United States',argentina:'Argentina',spain:'Spain',venezuela:'Venezuela',colombia:'Colombia',chile:'Chile',mexico:'Mexico',bolivia:'Bolivia',peru:'Peru'};
const DO=[['Events','Bring your venue, brand or product into one of our nights.','events/','See our events'],['Radio','Black Room Radio records DJ sessions from Miami and beyond, on video.','videos/','Watch the radio'],['Recorded sets','Full sets from nine countries, all playing on this site.','videos/','Watch the sets'],['Marketplace','Independent sellers set up stands at our events.','apply/vendor/','Apply as a vendor'],['Clothing','We design and sell our own Black Room T-shirts.','shop/','See the shop']];
const mailto=`mailto:${MAIL}?subject=${encodeURIComponent('Partnership with Black Room')}`;
const partners=()=>['Partners','For brands, venues and sponsors.',`${css}<section class="bandp ap"><div class="in two"><h2>Who we are</h2><div class="prose"><p class="lead">Black Room is an independent underground techno community in Miami, built around sound, shared nights, and the artists who make the scene move.</p><p>Since 2023 we have brought people together through live events and Black Room Radio. We also have a label, a DJ academy and resident artists of our own.</p><div class="links"><a class="btn" href="${mailto}">Write to us</a><a class="btn o" href="about/">More about us</a></div></div></div></section>
 <section class="in"><dl class="pn4"><div><dt>artists featured</dt><dd class="big">280+</dd></div><div><dt>full sets</dt><dd class="big">311</dd></div><div><dt>cities</dt><dd class="big">12</dd></div><div><dt>countries</dt><dd class="big">9</dd></div></dl></section>
 <section class="bandp"><div class="pw in">${PH.map(([a,f,t])=>`<a href="gallery/${a}/"><img src="media/photos/640/${f}.webp" alt="${esc(t)}" loading="lazy" decoding="async"></a>`).join('')}</div></section>
 <section class="in ap"><h2 style="margin-bottom:36px">What we can do together</h2><ul class="steps">${DO.map(([t,p,h,l])=>`<li><b class="big">${t}</b><div><p>${p}</p><a class="lnk" href="${h}">${l}</a></div></li>`).join('')}</ul></section>
 <section class="bandp ap"><div class="in"><h2>Hear us by country</h2><ul class="ctry" id="pct">${Object.entries(CO).map(([k,n])=>`<li><a href="videos/?country=${k}">${n} <span></span></a></li>`).join('')}</ul></div></section>
 <section class="in ap" style="padding-bottom:clamp(56px,8vw,120px)"><div class="two"><h2>Talk to us</h2><div class="prose"><p class="lead">Tell us who you are, what you have in mind and when.</p><p><a href="${mailto}" style="font-size:clamp(20px,5.6vw,30px);font-weight:700">${MAIL}</a></p><div class="links"><a class="btn" href="${mailto}">Write to us</a><button type="button" class="btn o" id="pcp">Copy the address</button><a class="btn o" href="https://instagram.com/blackroom.us">Instagram</a></div></div></div></section>`,
 ()=>{const c=$('pcp');c.onclick=async()=>{try{await navigator.clipboard.writeText(MAIL);c.textContent='Copied'}catch{c.textContent=MAIL}};
  const n=()=>{const u=$('pct');if(u)for(const a of u.querySelectorAll('a')){const L=window.BRV?.G['c:'+a.href.split('country=')[1]];if(L?.length)a.lastElementChild.textContent=L.length}};n();addEventListener('sets',n,{once:true})},'Partners: brands, venues and sponsors | Black Room',,'Work with Black Room, the Miami techno collective: events, radio, recorded sets, a marketplace and clothing. 280+ artists, 12 cities and 9 countries since 2023.'];

const lost=()=>['Lost?','That page is not here.','<section class="bandp"><div class="in"><a class="btn" href="apply/">Back to all options</a></div></section>'];
const apply=id=>!id?hub():Object.hasOwn(F,id)?formPage(id):lost();
apply.ids=Object.keys(F); /* build-pages.mjs writes one page for each: apply/dj/, apply/label/ ... */
Object.assign(window.BRX.pages,{apply,partners});
}
