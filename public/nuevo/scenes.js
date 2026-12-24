/* Three scenes: the corridor behind the BR logo, the T-shirt (inflated cloth), the globe.
   Rules that keep a modest phone smooth:
   - three.js loads after the first paint; until then (and forever, if WebGL is missing) a still of the corridor is shown.
   - each scene is built just before it scrolls into view, draws only while on screen, and gives its buffers back when far.
   - quality is one number, `lvl`: guessed from the device, then corrected from real frame times, eased so nothing pops.
   - nothing is drawn in a hidden tab, behind an open dialog, or (reduced motion) when nothing changed. */
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)');
const lerp=(a,b,k)=>a+(b-a)*k,sat=x=>Math.max(0,Math.min(1,x)),ss=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
const base=(document.currentScript?.src||'').replace(/[?#].*$/,'').replace(/[^/]*$/,'');
const el=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p?.append(e);return e};
/* write a style only when it changes */
const put=(e,k,v)=>{const c=e._s??={};if(c[k]!==v){c[k]=v;e.style[k]=v}};
const scenes=[];window.BR=scenes;
if(!document.querySelector('link[href*="perf.css"]')){const l=el('link','',document.head);l.rel='stylesheet';l.href=base+'perf.css'}

/* ---------- quality ---------- */
/* q: canvas pixels per CSS pixel. rt: size of the mirrored picture. n: blur taps each side of the wet floor. dust: specks. */
const LV=[{q:.8,rt:.4,n:1,dust:90,fps:30},{q:1,rt:.4,n:1,dust:130,fps:30},{q:1.25,rt:.45,n:1.5,dust:200,fps:60},{q:1.5,rt:.5,n:2,dust:280,fps:60},{q:1.75,rt:.5,n:3,dust:420,fps:60},{q:2,rt:.5,n:3,dust:420,fps:60}];
const mem=navigator.deviceMemory||0,cores=navigator.hardwareConcurrency||8,save=!!navigator.connection?.saveData,phone=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<700;
/* Safari and Firefox do not tell the memory: a phone there starts in the middle. window.BRTIER=0|1|2 fixes the tier (tests). */
const fixed=window.BRTIER,first=fixed??(save||cores<=2||(mem&&mem<=2)||(phone&&mem&&(mem<=4||cores<=4))?0:phone||cores<=4||(mem&&mem<=4)?1:2);
let lvl=[1,3,5][first],roof=fixed!==undefined||save?lvl:Math.min(5,lvl+2);const Q=()=>LV[lvl],ratio=()=>Math.min(devicePixelRatio,Q().q);
scenes.tier=first;document.documentElement.dataset.tier=first;
Object.defineProperty(scenes,'level',{get:()=>lvl});
const weak=/swiftshader|llvmpipe|software|basic render|mali-(4|t|g3|g5[0-2]|g57)|adreno\D*([2-5]\d\d|6[01]\d)\b|powervr (sgx|rogue g[ex]8)/i;
/* Frame times, judged in windows of about 1.5 s: one slow window goes down a step; three easy ones in a row go up one.
   If going up turned out to be too much, that step is not tried again. */
let sum=0,cnt=0,cpu=0,rawS=0,rawN=0,easy=0,upAt=-1e9,rest=0;
const judge=(t,iv,ms)=>{if(fixed!==undefined)return;if(iv>250||t<rest){sum=cnt=cpu=rawS=rawN=0;return}sum+=iv;cnt++;cpu+=ms;if(sum<1500||cnt<12)return;
 const goal=1000/Q().fps,avg=sum/cnt,raw=rawN?rawS/rawN:avg,c=cpu/cnt;sum=cnt=cpu=rawS=rawN=0;
 if(avg>goal*1.5){easy=0;if(t-upAt<12e3)roof=Math.max(0,lvl-1);if(lvl){lvl--;rest=t+600}}
 else if(raw<18.5&&avg<goal*1.15&&c<goal*.3){if(++easy>=3&&lvl<roof){easy=0;lvl++;upAt=t;rest=t+600}}else easy=0};

/* ---------- loop ---------- */
let raf=0,last=0,prev=0,vy=scrollY,vh=innerHeight,dlg=false,seenY=vy;
const wake=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(loop)};
const poke=s=>{s.dirty=true;wake()};
const loop=t=>{raf=0;if(window.BRSTOP){last=prev=0;raf=requestAnimationFrame(loop);return}
 if(document.hidden){last=prev=0;return}
 vy=scrollY;const moved=vy!==seenY,still=dlg||calm.matches,A=scenes.filter(s=>s.on&&(!still||s.dirty||moved||(!dlg&&s.busy?.())));
 if(!A.length){last=prev=0;return}
 raf=requestAnimationFrame(loop);if(prev){const d=t-prev;if(d<250){rawS+=d;rawN++}}prev=t;
 const iv=last?t-last:16;if(last&&iv<1000/Q().fps-5)return;
 const dt=Math.min(.05,iv/1000),c0=performance.now();last=t;seenY=vy;
 for(const s of A){s.dirty=false;try{s.run(t/1000,dt)}catch(e){console.warn(e);s.fail?.()}}
 judge(t,iv,performance.now()-c0)};
addEventListener('scroll',wake,{passive:true});addEventListener('resize',()=>{vh=innerHeight;scenes.forEach(s=>s.dirty=true);wake()});
document.addEventListener('visibilitychange',wake);calm.addEventListener?.('change',()=>scenes.forEach(poke));
new MutationObserver(()=>{dlg=!!document.querySelector('dialog[open]');wake()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});

/* ---------- scene life ---------- */
const nap=()=>new Promise(r=>setTimeout(r)),idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:1200}):setTimeout(f,200);
const script=u=>new Promise((ok,no)=>{const s=el('script');s.src=u;s.onload=ok;s.onerror=()=>no('three.js did not load');document.head.append(s)});
let T3;const three=()=>T3??=window.THREE?Promise.resolve():script(base+'three.min.js').catch(()=>script(base+'three.min.js?again'));
/* o.build(s) makes the WebGL part and may return {back}, run when a lost context returns. o.plain() makes the version without WebGL. */
const add=(box,c,o)=>{const s={on:false,near:false,dirty:true,ok:false,run:o.draw,draw(t,dt){vy=scrollY;o.draw(t,dt)},busy:o.busy,w:0,h:0};scenes.push(s);let going=null,plain=false;
 s.fail=()=>{s.ok=false;box.classList.add('nogl');if(!plain){plain=true;o.plain?.()}poke(s)};
 const good=()=>{s.ok=true;box.classList.remove('nogl');poke(s)};
 s.init=()=>going??=(async()=>{await three();
  const r=s.r=new THREE.WebGLRenderer({canvas:c,alpha:!o.solid,antialias:true,powerPreference:'high-performance'});r.debug.checkShaderErrors=false;
  if(fixed===undefined&&lvl>1){const g=r.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');if(x&&weak.test(g.getParameter(x.UNMASKED_RENDERER_WEBGL))){lvl=1;roof=3}}
  let back=null,built=false;c.addEventListener('webglcontextlost',e=>{e.preventDefault();s.fail()});c.addEventListener('webglcontextrestored',()=>{if(built)try{s.w=0;back?.();good()}catch(e){console.warn(e)}});
  back=(await o.build(s))?.back;built=true;if(!r.getContext().isContextLost())good()})().catch(e=>{console.warn('3D off:',e);s.fail()});
 new ResizeObserver(()=>poke(s)).observe(c);
 new IntersectionObserver(e=>{s.on=e[e.length-1].isIntersecting;if(s.on)wake()},{rootMargin:'80px'}).observe(box);
 new IntersectionObserver(e=>{s.near=e[e.length-1].isIntersecting;if(s.near){if(o.lazy)idle(s.init);poke(s)}else if(s.ok){s.r.setSize(2,2,false);s.w=0;s.off?.()}},{rootMargin:'75% 0px'}).observe(box);
 return s};
/* canvas buffers follow the box and the quality; sizes are read only here and only when told that something changed */
const fit=(s,c,cam)=>{const q=ratio();if(s.w&&!s.size&&s.q===q)return false;s.size=false;const w=c.clientWidth,h=c.clientHeight;if(!w||!h||(s.w===w&&s.h===h&&s.q===q))return false;s.w=w;s.h=h;s.q=q;s.r.setPixelRatio(q);s.r.setSize(w,h,false);if(cam){cam.aspect=w/h;cam.updateProjectionMatrix()}return true};
const sized=(s,c)=>new ResizeObserver(()=>{s.size=true;poke(s)}).observe(c);
/* the picture is decoded off the main thread before it goes to the GPU */
const tex=(u,cb,an=8)=>{const x=new THREE.Texture(),i=new Image();x.format=/jpg$/.test(u)?THREE.RGBFormat:THREE.RGBAFormat;x.anisotropy=lvl>1?an:Math.min(an,2);i.src=base+u;x.done=(i.decode?i.decode():new Promise((a,b)=>{i.onload=a;i.onerror=b})).then(()=>{x.image=i;x.needsUpdate=true;cb?.()}).catch(()=>console.warn('No image',u));return x};
/* many small geometries into one draw call */
const weld=G=>{const P=[],U=[],I=[];let k=0;for(const g of G){P.push(...g.attributes.position.array);U.push(...g.attributes.uv.array);for(const i of g.index.array)I.push(i+k);k+=g.attributes.position.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g};

/* ---------- corridor: the BR logo opens, the camera walks through its frames ---------- */
{
const c=$('gl'),home=$('home'),copy=$('copy'),fade=$('fade'),endt=$('endt'),W=5.2,H=3.64,N=11,GAP=2.7,B=.18,LEN=(N-1)*GAP,endZ=-LEN-2.2;
/* the still: first thing on screen, and all there is without WebGL */
const still=el('img');still.id='still';still.alt='';still.decoding='async';still.fetchPriority='high';const glowr=el('div');glowr.id='stillr';c.before(still,glowr);
let sub=null,shown=false;const pickStill=()=>{const i=document.body.classList.contains('inner');if(i===sub)return;sub=i;if(!shown)still.src=base+(i?'hero-in.webp':innerWidth/innerHeight<.8?'hero-p.webp':'hero-l.webp')};
/* layout is read when it changes, never while drawing */
let top=0,span=1,eq=[],mid=[],lift=[];
const measure=()=>{top=home.getBoundingClientRect().top+scrollY;span=Math.max(1,home.offsetHeight-innerHeight);if(eq[0]?.isConnected!==true||eq.length!==$('eq').children.length){eq=[...$('eq').children];lift=eq.map(()=>0)}mid=eq.map(e=>{const r=e.getBoundingClientRect();return r.left+r.width/2})};
let mx=0,my=0,tx=0,ty=0,trav=0,shock=-9,now=0,over=null,G=null;
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){tx=e.clientX/innerWidth*2-1;ty=1-e.clientY/innerHeight*2}},{passive:true});
home.addEventListener('pointerdown',()=>shock=now);home.addEventListener('pointermove',e=>{over=e.pointerType==='touch'?null:e.clientX},{passive:true});home.addEventListener('pointerleave',()=>over=null);

const draw=(t,dt)=>{pickStill();const m=!calm.matches,T=m?t:2,pr=sub?0:sat((vy-top)/span),p=sat(pr/.80),wp=m?Math.exp(-Math.max(0,t-(scenes.warp??-9))*3.4):0;
 if(m){mx+=(tx-mx)*(1-Math.pow(.95,dt*60));my+=(ty-my)*(1-Math.pow(.95,dt*60))}
 /* 124 bpm: everything breathes on the kick, softly */
 now=T;const kick=m?Math.exp(-((T*124/60)%1)*4.5):0,go=m?(trav+=dt*(1.15+30*wp)):0,sh=T-shock,pop=sh<1.2?Math.exp(-sh*4)*.5:0;
 if(S.ok&&S.r)G?.(t,dt,{m,T,pr,p,wp,kick,go,sh,pop});
 else{put(still,'transform',`scale(${(1+Math.pow(p,1.6)*2.2+.03*wp).toFixed(4)})`);put(glowr,'opacity',sub?0:+ss(.42,.78,p).toFixed(3))}
 if(p<.22&&m)eq.forEach((e,i)=>{const near=over===null||mid[i]===undefined?0:Math.exp(-Math.pow((over-mid[i])/150,2)),a=.5+.5*Math.sin(T*(3.1+i*.37)+i*2.1),want=.16*a*(.45+.55*kick)+.34*near+pop*.5;lift[i]+=(want-lift[i])*Math.min(1,dt*14);put(e,'transform',`scaleY(${(1+lift[i]).toFixed(3)})`)});
 put(copy,'opacity',+(1-ss(.03,.2,p)).toFixed(3));put(copy,'transform',`translateY(${(-p*220).toFixed(1)}px)`);put(copy,'visibility',p>.21?'hidden':'');put(fade,'opacity',+ss(.955,1,pr).toFixed(3));
 const et=ss(.80,.87,pr);put(endt,'opacity',+et.toFixed(3));put(endt,'visibility',et>.01?'visible':'hidden');put(endt,'transform',`scale(${(.86+.14*et+.06*ss(.87,1,pr)).toFixed(4)})`)};

const build=async s=>{const r=s.r,sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,1,.05,60),BG=0x030303;
sc.background=new THREE.Color(BG);sc.fog=new THREE.Fog(BG,9,34);const all=new THREE.Group();sc.add(all);
const white=new THREE.Color(1,.985,.97),red=new THREE.Color(1,.07,.04);
/* studio of light strips, only used for the chrome's reflections */
const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x050505,side:THREE.BackSide})));
for(const[x,y,z,w,h,d,col]of[[0,9,2,12,.3,2.2,9],[-9,1,3,.3,9,1.4,7],[9,2,1,.3,7,1.1,6],[-3,3,9,1.2,8,.3,5],[4,-1,9,.8,7,.3,3.5],[0,0,9.7,17,15,.1,.42],[5,3,9,1.6,9,.3,4],[7,-3,6,3,.8,.3,'r'],[-7,-5,5,4,1,.3,'r'],[0,-9,0,14,.3,3,1.2]]){const m=new THREE.MeshBasicMaterial();col==='r'?m.color.setRGB(9,.5,.25):m.color.setScalar(col);const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);es.add(b)}
let pm;const shine=()=>{pm?.dispose();pm=new THREE.PMREMGenerator(r);return pm.fromScene(es,.015).texture};
await nap();const env=shine();await nap();
/* frames */
const glow=(col)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:col},a:{value:1}},vertexShader:'varying vec2 p;varying float z;void main(){p=position.xy;vec4 w=modelViewMatrix*vec4(position,1.);z=-w.z;gl_Position=projectionMatrix*w;}',
 fragmentShader:`uniform vec3 c;uniform float a;varying vec2 p;varying float z;void main(){vec2 d=abs(p)-vec2(${(W/2-B/2).toFixed(3)},${(H/2-B/2).toFixed(3)});float s=abs(length(max(d,0.))+min(max(d.x,d.y),0.));float g=.34*exp(-s*5.)+.11*exp(-s*1.5);g*=smoothstep(1.25,.5,s)*smoothstep(.2,1.6,z)*(1.-smoothstep(9.,34.,z));gl_FragColor=vec4(c*g*a,1.);}`});
const box=(w,h,x,y)=>new THREE.BoxGeometry(w,h,B).translate(x,y,0),fg=weld([box(W,B,0,H/2-B/2),box(W,B,0,-H/2+B/2),box(B,H,-W/2+B/2,0),box(B,H,W/2-B/2,0)]),gp=new THREE.PlaneGeometry(W+2.5,H+2.5),F=[];
for(let i=0;i<N;i++){const m=new THREE.MeshBasicMaterial(),g=new THREE.Group();g.add(new THREE.Mesh(fg,m),new THREE.Mesh(gp,glow(m.color)));g.position.set(0,H/2,-i*GAP);all.add(g);F.push({m,g})}
/* the red room at the end */
const end=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length((u-vec2(.5,.42))*vec2(1.2,1.));gl_FragColor=vec4(mix(vec3(1.,.13,.07),vec3(.34,.012,.01),smoothstep(.05,.75,d)),1.);}'}));end.position.set(0,H/2,endZ);all.add(end);
/* Black Room nights on the walls */
const shots=['w1','w2','w3','w4','w5','w6'].map(n=>tex(n+'.jpg',()=>poke(s))),pics=[];
for(let i=0;i<10;i++){const s=i%2?1:-1,m=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.44),new THREE.MeshBasicMaterial({map:shots[i%6],transparent:true,depthWrite:false}));m.position.set(s*(W/2-.28),H/2+.05,0);m.rotation.y=-s*1.12;m.userData={s,z:(i+.5)*GAP,n:i};all.add(m);pics.push(m)}
/* lasers */
const lg=new THREE.PlaneGeometry(.035,16);lg.translate(0,-8,0);const beams=[];
for(const s of[-1,1])for(let i=0;i<5;i++){const m=new THREE.Mesh(lg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(i%2?0xff2a18:0xfff2ec)},a:{value:.5}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float a;varying vec2 u;void main(){float x=1.-abs(u.x-.5)*2.;gl_FragColor=vec4(c*x*a*smoothstep(0.,.75,u.y),1.);}'}));m.position.set(s*2.45,H-.25,-7.5);all.add(m);beams.push({m,s,i})}
/* dust in the light: the graphics chip moves it. `go` is how far it has drifted, `n` how many specks are lit. */
const DN=420,dp=new Float32Array(DN*3),di=new Float32Array(DN);for(let i=0;i<DN;i++){di[i]=i;dp[i*3]=(Math.random()-.5)*9;dp[i*3+1]=Math.random()*4.6;dp[i*3+2]=-Math.random()*22+5}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('i',new THREE.BufferAttribute(di,1));const du={s:{value:1},go:{value:0},T:{value:0},n:{value:Q().dust}},dust=new THREE.Points(dg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:du,vertexShader:'uniform float s,go,T,n;attribute float i;varying float a;void main(){vec3 q=position;q.z=mod(q.z+go+19.,26.)-19.;q.x-=.0833*(cos(T*.6+i)-cos(i));vec4 v=modelViewMatrix*vec4(q,1.);a=smoothstep(.6,2.5,-v.z)*.55*clamp((n-i)/20.+1.,0.,1.);gl_PointSize=clamp(18./-v.z,1.6,5.)*s;gl_Position=projectionMatrix*v;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.92,.88)*a*smoothstep(.5,.1,d),1.);}'}));dust.frustumCulled=false;all.add(dust);
/* chrome logo */
const logo=new THREE.Group();logo.position.set(0,H/2,.1);all.add(logo);const L=[];
const chrome=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.16,envMap:env,envMapIntensity:1.35,fog:false});
const D=await(await fetch(base+'br.json')).json(),k=W/1724,P=q=>q.map(([x,y])=>new THREE.Vector2((x-1036)*k,(780-y)*k));
for(const o of D.sort((a,b)=>a.s[0][0]-b.s[0][0])){await nap();const s=new THREE.Shape(P(o.s));o.h.forEach(h=>s.holes.push(new THREE.Path(P(h))));const g=new THREE.ExtrudeGeometry(s,{depth:.42,bevelEnabled:true,bevelThickness:.05,bevelSize:.035,bevelOffset:-.035,bevelSegments:lvl>1?4:2});g.translate(0,0,-.21);g.computeBoundingBox();const cx=(g.boundingBox.min.x+g.boundingBox.max.x)/2;g.translate(-cx,0,0);const m=new THREE.Mesh(g,chrome);m.userData.x=cx;logo.add(m);L.push(m)}L.sort((a,b)=>a.userData.x-b.userData.x);
/* wet floor: the mirrored scene, rippled. n: taps each side; the outer ones fade in and out with the quality. */
const rt=new THREE.WebGLRenderTarget(4,4),fu={T:{value:rt.texture},R:{value:new THREE.Vector2(1,1)},t:{value:0},n:{value:Q().n}},fm=new THREE.ShaderMaterial({uniforms:fu,vertexShader:'varying vec3 w;varying float z;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 v=viewMatrix*vec4(w,1.);z=-v.z;gl_Position=projectionMatrix*v;}',
 fragmentShader:`uniform sampler2D T;uniform vec2 R;uniform float t,n;varying vec3 w;varying float z;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float m(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 u=gl_FragCoord.xy/R;float a=m(w.xz*2.2+t*.18),b=m(w.xz*vec2(5.,2.4)-t*.22),q=smoothstep(.25,.75,m(w.xz*.7+7.));
 vec2 o=vec2(a-.5,(b-.5)*1.7)*.05/(1.+z*.22);float s=mix(.004,.02,q)*(1.+(3.-n)*.45);vec3 c=vec3(0.);float W=0.;for(int i=0;i<7;i++){float k=float(i)-3.,e=clamp(n+1.-abs(k),0.,1.);if(e>0.){c+=e*texture2D(T,u+o+vec2(k*s*.18,k*s)).rgb;W+=e;}}c/=W;
 c*=mix(.62,.34,q)*(1.-smoothstep(10.,30.,z)*.5);gl_FragColor=vec4(c+vec3(.0118),1.);}`});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,80),fm);floor.rotation.x=-Math.PI/2;floor.position.set(0,0,-20);sc.add(floor);
G=(t,dt,{m:mv,T,pr,p,wp,kick,go,sh,pop})=>{const q=Q();if(fit(s,c)||s.rtk!==q.rt){s.rtk=q.rt;const a=r.getDrawingBufferSize(new THREE.Vector2());fu.R.value.copy(a);rt.setSize(Math.max(2,Math.round(a.x*q.rt)),Math.max(2,Math.round(a.y*q.rt)));du.s.value=s.q}
 const ez=Math.min(1,dt*1.5);fu.n.value+=(q.n-fu.n.value)*ez;du.n.value+=(q.dust-du.n.value)*ez;
 const w=s.w,h=s.h,asp=w/h,d=sub?Math.max(2.5,5.2/(.828*asp)):Math.max(7.9,5.75/(.828*asp)),e=p<.5?2*p*p*.9+p*.1:lerp(.5,1,1-Math.pow(1-(p-.5)*2,1.35));
 cam.aspect=asp;cam.fov=45+34*wp;const up=sub?.06:lerp(asp<.8?.17:.085,0,ss(.05,.4,p));cam.setViewOffset(w,h,0,h*up,w,h);
 cam.position.set(mx*.55,H/2-.1+my*.25,lerp(d,endZ+1.1,e));cam.rotation.set(my*.02,-mx*.05,Math.sin(p*9)*.018*ss(.2,.4,p));cam.updateProjectionMatrix();
 F.forEach((f,i)=>{const z=i?((((i*GAP-go)%LEN)+LEN)%LEN):0,wv=.5+.5*Math.cos((z/GAP-T*2.07)*Math.PI*2/5),hit=Math.exp(-Math.pow((z-sh*16)/2.2,2))*(sh<3?1:0);f.g.position.z=-z;
  f.m.color.copy(white).lerp(red,ss(.12,.72,z/LEN)).multiplyScalar(Math.min(1.15,(i?.26+.62*wv*wv*wv+.12*kick:.9+.1*kick)+hit)*(i?ss(LEN,LEN-3,z):1))});
 const PL=pics.length*GAP;for(const m of pics){const u=m.userData,z=(((u.z-go)%PL)+PL)%PL;if(u.l!==undefined&&z>u.l+5){u.n=(u.n+1)%6;m.material.map=shots[u.n]}u.l=z;m.position.z=-z;m.material.opacity=ss(.25,1.6,z)*ss(PL,PL-3,z)}
 for(const b of beams){b.m.rotation.set(-.35+.25*Math.sin(T*.5+b.i),0,b.s*(-.15-.27*b.i+.32*Math.sin(T*(.55+b.i*.07)+b.i*1.3)));b.m.material.uniforms.a.value=(mv?.20+.34*kick:.2)*(1-ss(.5,.7,p))}
 du.go.value=mv?(du.go.value+dt*1.15)%26:0;du.T.value=T;
 logo.visible=!sub;const op=ss(.03,.30,p);logo.rotation.set(-my*.12,(mv?Math.sin(T*.6)*.34:-.28)*(1-op)+mx*.45*(1-op),0);logo.scale.setScalar(1+.035*kick*(1-op)+pop*.12);
 L.forEach((m,i)=>{const s=i?1:-1,c8=((T+7-i*.28)%8)/1.5,sp=mv&&c8<1?c8*c8*(3-2*c8)*Math.PI*2:0;m.position.set(m.userData.x+s*(op*1.75+kick*.035+pop*.5),0,op*.7);m.rotation.y=s*op*-1.45+sp*s});
 floor.visible=false;all.scale.y=-1;dust.visible=lvl>3;r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(null);all.scale.y=1;dust.visible=true;floor.visible=true;fu.t.value=T;r.render(sc,cam);
 if(!shown){shown=true;c.classList.add('in');setTimeout(()=>{if(S.ok)still.style.display=glowr.style.display='none'},700)}};
/* first use of every material, a few at a time, into a tiny picture: no long freeze when the corridor appears */
const parts=[...all.children,floor];sc.add(floor);for(const x of parts)x.visible=false;fu.T.value=shots[0];r.setRenderTarget(rt);for(const part of[[F[0].g],[pics[0],end],[beams[0].m,dust],[logo],[floor]]){part.forEach(x=>x.visible=true);cam.position.set(0,H/2,8);r.render(sc,cam);part.forEach(x=>x.visible=false);await nap()}r.setRenderTarget(null);fu.T.value=rt.texture;for(const x of parts)x.visible=true;
await Promise.race([Promise.all(shots.map(x=>x.done)),new Promise(f=>setTimeout(f,1500))]);
s.off=()=>{rt.setSize(2,2);s.rtk=0};
return{back(){chrome.envMap=shine();chrome.needsUpdate=true;s.rtk=0}}};

const S=add(home,c,{solid:true,draw,build,plain(){sub=null;shown=false;c.classList.remove('in');still.style.display=glowr.style.display=''}});
sized(S,c);new ResizeObserver(()=>{measure();poke(S)}).observe(home);new ResizeObserver(measure).observe($('eq'));addEventListener('resize',measure);document.fonts?.ready.then(measure);
addEventListener('title',()=>{measure();poke(S)});measure();pickStill();
/* three.js waits for the first paint */
/* the anniversary page has its own opening, so the corridor waits until the reader leaves it */
const begin=()=>document.body.classList.contains('anni')?addEventListener('page',begin,{once:true}):S.init();requestAnimationFrame(()=>setTimeout(()=>idle(begin)));
}

/* ---------- T-shirt ---------- */
{
const T=[['Red Room T-shirt','red','prod_TVEAUv7IdS540l'],['Electric T-shirt','electric','prod_TVEAbSZr7xnaGk'],['Phoenix T-shirt','phoenix','prod_TVE9grPn2t4oZC'],['Time Less T-shirt','timeless','prod_TVE7NMyBFB7RnH']];
const pick=$('pick'),c=$('tee'),box=$('turn');pick.innerHTML=T.map((s,i)=>`<button aria-pressed="${!i}" aria-label="${s[0]}" style="background-image:url(${base}${s[1]}-back.jpg);background-position:50% 46%"></button>`).join('');
let g=null,mf,mb,cam,sc,cur=0,rot=Math.PI-.45,goal=rot,drag=null,quiet=0,next=null,flat=null;const img=[];
const pair=i=>img[i]??=['front','back'].map(k=>tex(`${T[i][1]}-${k}.jpg`,()=>poke(S))),got=i=>Promise.all(pair(i).map(x=>x.done));
const wear=i=>{mf.uniforms.C.value=pair(i)[0];mb.uniforms.C.value=pair(i)[1]};
pick.onclick=e=>{const i=[...pick.children].indexOf(e.target.closest('button'));if(i<0)return;cur=i;[...pick.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));$('sn').textContent=T[i][0];dispatchEvent(new CustomEvent('tee',{detail:i}));flat?.(i);
 if(g)got(i).then(()=>{if(cur!==i)return;const base=Math.ceil((rot-Math.PI)/(2*Math.PI))*2*Math.PI+Math.PI-.45;goal=base+(base-rot<2?2*Math.PI:0);next={i,at:(rot+goal)/2};quiet=0;poke(S)})};
box.onpointerdown=e=>{if(!S.ok)return;drag=e.clientX;box.setPointerCapture(e.pointerId)};box.onpointermove=e=>{if(drag!==null){goal+=(e.clientX-drag)*.011;drag=e.clientX;quiet=0;poke(S)}};box.onpointerup=box.onpointercancel=()=>drag=null;
const build=async s=>{sc=new THREE.Scene();cam=new THREE.PerspectiveCamera(26,1,.1,30);cam.position.z=5.1;s.r.setClearColor(0,0);const grp=new THREE.Group();sc.add(grp);const mask=tex('shirt-mask.png',()=>poke(s),1);
const mat=T0=>new THREE.ShaderMaterial({side:THREE.DoubleSide,alphaToCoverage:true,extensions:{derivatives:true},uniforms:{M:{value:mask},C:{value:T0},t:{value:0}},vertexShader:`uniform float t;varying vec2 u,b;varying vec3 n,v;attribute vec2 b0;
void main(){u=uv;b=b0;vec3 q=position;float hem=smoothstep(.2,-.9,q.y);q.z+=hem*.045*sin(q.x*7.+t*.9)+.02*sin(q.x*3.-t*.7+q.y*2.);q.z-=.16*q.x*q.x;
vec3 N=normal;N.x+=hem*.30*-cos(q.x*7.+t*.9);n=normalMatrix*normalize(N);vec4 w=modelViewMatrix*vec4(q,1.);v=-w.xyz;gl_Position=projectionMatrix*w;}`,
fragmentShader:`uniform sampler2D M,C;varying vec2 u,b;varying vec3 n,v;
float f(vec2 q){return sin(q.x*9.+3.*sin(q.y*5.))*sin(q.y*6.+2.*sin(q.x*7.));}
void main(){float A=texture2D(M,b).r;A=clamp((A-.5)/max(fwidth(A),.001)+.5,0.,1.);if(A<.05)discard;vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 V=normalize(v);
float e=.02;N=normalize(N+.10*vec3(f(b+vec2(e,0.))-f(b-vec2(e,0.)),f(b+vec2(0.,e))-f(b-vec2(0.,e)),0.));
vec3 a=texture2D(C,u).rgb;float k=max(dot(N,normalize(vec3(-.5,.75,.65))),0.),l=max(dot(N,normalize(vec3(.9,.1,.35))),0.),s=pow(1.-max(dot(N,V),0.),3.);
vec3 o=a*(.62+.62*k)+vec3(.075,.07,.068)*k+vec3(.05,.02,.018)*l+vec3(.17,.165,.16)*s;o+=(fract(sin(dot(floor(b*900.),vec2(12.9,78.2)))*43758.)-.5)*.012;gl_FragColor=vec4(o,A);}`});
mf=mat(pair(cur)[0]);mb=mat(pair(cur)[1]);
const D=await(await fetch(base+'shirt.json')).json(),w=D.w,h=D.h,st=lvl>1?1:2,row=n=>{const a=[];for(let i=0;i<n-1;i+=st)a.push(i);a.push(n-1);return a},X=row(w),Y=row(h);
for(const sgn of[1,-1]){await nap();const P=[],UV=[],B=[],I=[],n=X.length;
 Y.forEach((j,b)=>X.forEach((i,a)=>{const x=(i+.5)/w,y=(j+.5)/h;P.push((x-.5)*2.15,(.5-y)*2.15/D.a,sgn*D.z[j*w+i]/999*.25);UV.push(sgn>0?x:1-x,1-y);B.push(x,1-y);
  if(a<n-1&&b<Y.length-1){const k=b*n+a;sgn>0?I.push(k,k+n,k+1,k+1,k+n,k+n+1):I.push(k,k+1,k+n,k+1,k+n+1,k+n)}}));
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));G.setAttribute('b0',new THREE.Float32BufferAttribute(B,2));G.setIndex(I);G.computeVertexNormals();grp.add(new THREE.Mesh(G,sgn>0?mf:mb))}
await Promise.all([mask.done,got(cur)]);g=grp;wear(cur);
/* the other designs come once the shirt is being looked at */
if(!save)idle(()=>T.forEach((_,i)=>pair(i)))};
const draw=(t,dt)=>{if(!S.ok)return;const m=!calm.matches;fit(S,c,cam);quiet+=dt;if(m&&drag===null&&quiet>1.2)goal+=dt*.35;rot+=(goal-rot)*(m?Math.min(1,dt*5):1);
 if(next&&rot>=next.at-.01){wear(next.i);next=null}
 g.rotation.set(.06,rot,0);g.position.y=m?Math.sin(t*.9)*.025:0;mf.uniforms.t.value=mb.uniforms.t.value=m?t:0;S.r.render(sc,cam)};
/* without WebGL: the real photos of back and front, cut out along the shirt */
const plain=async()=>{const f=el('div','flat',box);f.setAttribute('role','img');const C=['back','front'].map(()=>{const k=el('canvas','',f);k.width=800;k.height=652;return k});
 const hint=document.querySelector('#shop .hint');if(hint)hint.textContent=hint.textContent.replace(/^Drag the shirt to turn it\.\s*/,'');
 const pic=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=base+u}),mk=el('canvas');mk.width=800;mk.height=652;const x=mk.getContext('2d'),mi=await pic('shirt-mask.png');
 if(mi)try{x.drawImage(mi,0,0,800,652);const d=x.getImageData(0,0,800,652);for(let i=0;i<d.data.length;i+=4)d.data[i+3]=d.data[i];x.putImageData(d,0,0)}catch{x.fillRect(0,0,800,652)}else x.fillRect(0,0,800,652);
 flat=async i=>{f.setAttribute('aria-label',T[i][0]+', back and front');const P=await Promise.all(['back','front'].map(k=>pic(`${T[i][1]}-${k}.jpg`)));if(i!==cur)return;
  P.forEach((p,n)=>{const x=C[n].getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,800,652);if(p)x.drawImage(p,0,0,800,652);x.globalCompositeOperation='lighter';const l=x.createRadialGradient(250,120,40,400,330,560);l.addColorStop(0,'#2c2826');l.addColorStop(1,'#0a0808');x.fillStyle=l;x.fillRect(0,0,800,652);x.globalCompositeOperation='destination-in';x.drawImage(mk,0,0)})};
 flat(cur)};
const S=add(box,c,{lazy:true,draw,build,plain,busy:()=>next||Math.abs(goal-rot)>1e-4});sized(S,c);
}

/* ---------- globe ---------- */
{
const c=$('globe'),box=$('world');
const C={LA:['Los Angeles',34.05,-118.24,-1],MI:['Miami',25.76,-80.19,1],NY:['New York',40.71,-74,1],MX:['Mexico City',19.43,-99.13,-1],MD:['Madrid',40.42,-3.7,1],CA:['Caracas',10.48,-66.9,1],ME:['Medellín',6.24,-75.58,-1],BO:['Bogotá',4.71,-74.07,1],LI:['Lima',-12.05,-77.04,-1],LP:['La Paz',-16.49,-68.12,1],SA:['Santiago',-33.45,-70.67,-1],BA:['Buenos Aires',-34.6,-58.38,1]};
const LAND={'Los Angeles':'usa','New York':'usa',Miami:'usa','Mexico City':'mexico',Madrid:'spain',Caracas:'venezuela','Medellín':'colombia','Bogotá':'colombia',Lima:'peru','La Paz':'bolivia',Santiago:'chile','Buenos Aires':'argentina'};
let g,sc,cam,pm,am,v,lab=[];
const build=async s=>{sc=new THREE.Scene();cam=new THREE.PerspectiveCamera(28,1,.1,20);cam.position.z=4.7;s.r.setClearColor(0,0);v=new THREE.Vector3();
g=new THREE.Group();sc.add(g);const V=(la,lo,R=1)=>{const a=la*Math.PI/180,b=lo*Math.PI/180;return new THREE.Vector3(R*Math.cos(a)*Math.sin(b),R*Math.sin(a),R*Math.cos(a)*Math.cos(b))};
sc.add(new THREE.Mesh(new THREE.SphereGeometry(.985,64,48),new THREE.ShaderMaterial({vertexShader:'varying vec3 n,v;void main(){n=normalMatrix*normal;vec4 w=modelViewMatrix*vec4(position,1.);v=-w.xyz;gl_Position=projectionMatrix*w;}',fragmentShader:'varying vec3 n,v;void main(){vec3 N=normalize(n);float f=pow(1.-max(dot(N,normalize(v)),0.),3.2);gl_FragColor=vec4(vec3(.035,.018,.016)+vec3(1.,.24,.12)*f*(.35+.65*smoothstep(-.6,.9,N.x+N.y*.6)),1.);}'})));
pm=new THREE.ShaderMaterial({transparent:true,uniforms:{s:{value:4}},vertexShader:'uniform float s;varying float a;void main(){vec4 w=modelViewMatrix*vec4(position,1.);a=smoothstep(.22,.6,normalize(normalMatrix*position).z);gl_PointSize=s*(.55+.45*a);gl_Position=projectionMatrix*w;}',fragmentShader:'varying float a;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(.93,.82,.74,.85*a);}'});
await nap();const im=new Image();im.src=base+'land.png';await im.decode();{const k=el('canvas');k.width=720;k.height=360;const x=k.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,720,360).data,P=[];
 for(let la=-58;la<80;la+=1.25){const R=Math.PI/180,n=Math.round(288*Math.cos(la*R)),y=Math.sin(la*R),q=Math.cos(la*R),line=Math.floor((90-la)*2)*720;for(let i=0;i<n;i++){const lo=i/n*360-180;if(d[(line+Math.floor((lo+180)*2)%720)*4]>120)P.push(q*Math.sin(lo*R),y,q*Math.cos(lo*R))}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.add(new THREE.Points(G,pm))}await nap();
am=new THREE.ShaderMaterial({transparent:true,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec2 u;void main(){float k=fract(u.x-t*.35);gl_FragColor=vec4(mix(vec3(.86,.13,.08),vec3(1.,.82,.62),smoothstep(.86,1.,k)),1.);}'});
const arcs=[];for(const s of['LA-MI','NY-MI','LA-MX','MX-MI','NY-MD','CA-MD','MI-CA','MI-ME','CA-BO','ME-BO','ME-LI','BO-LP','LI-LP','LI-SA','LP-BA','LP-SA','SA-BA']){const[a,b]=s.split('-').map(k=>V(C[k][1],C[k][2])),L=a.angleTo(b),P=[];for(let i=0;i<=24;i++){const k=i/24;P.push(a.clone().lerp(b,k).normalize().multiplyScalar(1.004+L*.24*4*k*(1-k)))}arcs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),40,.0055,6))}
g.add(new THREE.Mesh(weld(arcs),am));await nap();
const pins=[];lab=Object.values(C).map(k=>{const p=V(k[1],k[2],1.006),b=k[0]==='Miami'?1.8:1;pins.push(new THREE.SphereGeometry(.017*b,12,10).translate(p.x,p.y,p.z));const s=el('a','',box);s.textContent=k[0];s.href='videos/?country='+LAND[k[0]];if(b>1)s.style.cssText='font-size:19px;font-weight:800';return{p,s,d:k[3]}});
g.add(new THREE.Mesh(weld(pins),new THREE.MeshBasicMaterial({color:0xfff1e2})))};
const draw=t=>{if(!S.ok)return;const m=!calm.matches;fit(S,c,cam);const W=S.w;pm.uniforms.s.value=W*S.q*.0075;am.uniforms.t.value=m?t:0;
 cam.updateMatrixWorld();g.rotation.set(.04,62*Math.PI/180+(m?Math.sin(t*.25)*.32:0),0);g.updateMatrixWorld();
 for(const l of lab){v.copy(l.p).applyMatrix4(g.matrixWorld);const o=sat((v.z-.1)*8);put(l.s,'opacity',+o.toFixed(2));put(l.s,'visibility',o>.3?'visible':'hidden');if(!o)continue;v.project(cam);const x=(v.x*.5+.5)*W,y=(.5-v.y*.5)*W;put(l.s,'transform',`translate(${(x+l.d*11).toFixed(1)}px,${y.toFixed(1)}px) translate(${l.d<0?-100:0}%,-50%)`)}
 S.r.render(sc,cam)};
const S=add(box,c,{lazy:true,draw,build,plain(){const u=el('ul','cities',box);u.setAttribute('aria-label','Cities');Object.values(C).forEach(k=>el('li',k[0]==='Miami'?'big mi':'big',u).textContent=k[0])}});sized(S,c);
}
wake();
}
