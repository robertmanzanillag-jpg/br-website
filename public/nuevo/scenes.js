/* Three scenes: the corridor behind the BR logo, the T-shirt (inflated cloth), the globe. Each draws only while on screen. */
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)');
const lerp=(a,b,k)=>a+(b-a)*k,sat=x=>Math.max(0,Math.min(1,x)),ss=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
const scenes=[];window.BR=scenes;
const add=(el,draw)=>{const s={on:false,draw};scenes.push(s);s.io=new IntersectionObserver(e=>s.on=e[0].isIntersecting,{rootMargin:'80px'});s.io.observe(el)};
let last=0;const loop=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;if(!window.BRSTOP)for(const s of scenes)if(s.on)s.draw(t/1000,dt);requestAnimationFrame(loop)};
const tex=(u,cb)=>new THREE.TextureLoader().load(u,cb);
const make=(c,o)=>{const r=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true,powerPreference:'high-performance',...o});return r};
const fit=(r,cam,c,dpr)=>{const w=c.clientWidth,h=c.clientHeight;if(c._w!==w||c._h!==h){c._w=w;c._h=h;r.setPixelRatio(Math.min(devicePixelRatio,dpr));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}};
const guard=(f,c)=>{try{f()}catch(e){console.warn(e);$(c).style.display='none'}};

/* ---------- corridor: the BR logo opens, the camera walks through its frames ---------- */
guard(()=>{
const c=$('gl'),r=make(c,{alpha:false}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,1,.05,60),BG=0x030303;
sc.background=new THREE.Color(BG);sc.fog=new THREE.Fog(BG,9,34);
const W=5.2,H=3.64,N=11,GAP=2.7,B=.18,all=new THREE.Group();sc.add(all);
const white=new THREE.Color(1,.985,.97),red=new THREE.Color(1,.07,.04),tmp=new THREE.Color();
/* studio of light strips, only used for the chrome's reflections */
const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x050505,side:THREE.BackSide})));
for(const[x,y,z,w,h,d,col]of[[0,9,2,12,.3,2.2,9],[-9,1,3,.3,9,1.4,7],[9,2,1,.3,7,1.1,6],[-3,3,9,1.2,8,.3,5],[4,-1,9,.8,7,.3,3.5],[0,0,9.7,17,15,.1,.42],[5,3,9,1.6,9,.3,4],[7,-3,6,3,.8,.3,'r'],[-7,-5,5,4,1,.3,'r'],[0,-9,0,14,.3,3,1.2]]){const m=new THREE.MeshBasicMaterial();col==='r'?m.color.setRGB(9,.5,.25):m.color.setScalar(col);const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);es.add(b)}
const pm=new THREE.PMREMGenerator(r),env=pm.fromScene(es,.015).texture;
/* frames */
const glow=(col)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:col},a:{value:1}},vertexShader:'varying vec2 p;varying float z;void main(){p=position.xy;vec4 w=modelViewMatrix*vec4(position,1.);z=-w.z;gl_Position=projectionMatrix*w;}',
 fragmentShader:`uniform vec3 c;uniform float a;varying vec2 p;varying float z;void main(){vec2 d=abs(p)-vec2(${(W/2-B/2).toFixed(3)},${(H/2-B/2).toFixed(3)});float s=abs(length(max(d,0.))+min(max(d.x,d.y),0.));float g=.34*exp(-s*5.)+.11*exp(-s*1.5);g*=smoothstep(1.25,.5,s)*smoothstep(.2,1.6,z)*(1.-smoothstep(9.,34.,z));gl_FragColor=vec4(c*g*a,1.);}`});
const hb=new THREE.BoxGeometry(W,B,B),vb=new THREE.BoxGeometry(B,H,B),gp=new THREE.PlaneGeometry(W+2.5,H+2.5),F=[];
for(let i=0;i<N;i++){const m=new THREE.MeshBasicMaterial(),g=new THREE.Group(),gm=glow(m.color);[[hb,0,H/2-B/2],[hb,0,-H/2+B/2],[vb,-W/2+B/2,0],[vb,W/2-B/2,0]].forEach(([q,x,y])=>{const b=new THREE.Mesh(q,m);b.position.set(x,y,0);g.add(b)});
 g.add(new THREE.Mesh(gp,gm));g.position.set(0,H/2,-i*GAP);all.add(g);F.push({m,gm,g})}
const LEN=(N-1)*GAP;
/* the red room at the end */
const endZ=-(N-1)*GAP-2.2,end=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length((u-vec2(.5,.42))*vec2(1.2,1.));gl_FragColor=vec4(mix(vec3(1.,.13,.07),vec3(.34,.012,.01),smoothstep(.05,.75,d)),1.);}'}));end.position.set(0,H/2,endZ);all.add(end);
/* Black Room nights on the walls */
const shots=['w1','w2','w3','w4','w5','w6'].map(n=>tex(n+'.jpg',x=>{x.anisotropy=8})),pics=[];
for(let i=0;i<10;i++){const s=i%2?1:-1,m=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.44),new THREE.MeshBasicMaterial({map:shots[i%6],transparent:true,depthWrite:false}));m.position.set(s*(W/2-.28),H/2+.05,0);m.rotation.y=-s*1.12;m.userData={s,z:(i+.5)*GAP,n:i};all.add(m);pics.push(m)}
/* lasers */
const lg=new THREE.PlaneGeometry(.035,16);lg.translate(0,-8,0);const beams=[];
for(const s of[-1,1])for(let i=0;i<5;i++){const m=new THREE.Mesh(lg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(i%2?0xff2a18:0xfff2ec)},a:{value:.5}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float a;varying vec2 u;void main(){float x=1.-abs(u.x-.5)*2.;gl_FragColor=vec4(c*x*a*smoothstep(0.,.75,u.y),1.);}'}));m.position.set(s*2.45,H-.25,-7.5);all.add(m);beams.push({m,s,i})}
/* dust in the light */
const DN=420,dp=new Float32Array(DN*3);for(let i=0;i<DN;i++){dp[i*3]=(Math.random()-.5)*9;dp[i*3+1]=Math.random()*4.6;dp[i*3+2]=-Math.random()*22+5}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));const dust=new THREE.Points(dg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{s:{value:1}},vertexShader:'uniform float s;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);a=smoothstep(.6,2.5,-v.z)*.55;gl_PointSize=clamp(18./-v.z,1.6,5.)*s;gl_Position=projectionMatrix*v;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.92,.88)*a*smoothstep(.5,.1,d),1.);}'}));all.add(dust);
/* chrome logo */
const logo=new THREE.Group();logo.position.set(0,H/2,.1);all.add(logo);const L=[];
const chrome=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.16,envMap:env,envMapIntensity:1.35,fog:false});
fetch('br.json').then(x=>x.json()).then(D=>{const k=W/1724,P=q=>q.map(([x,y])=>new THREE.Vector2((x-1036)*k,(780-y)*k));
 D.sort((a,b)=>a.s[0][0]-b.s[0][0]).forEach(o=>{const s=new THREE.Shape(P(o.s));o.h.forEach(h=>s.holes.push(new THREE.Path(P(h))));const g=new THREE.ExtrudeGeometry(s,{depth:.42,bevelEnabled:true,bevelThickness:.05,bevelSize:.035,bevelOffset:-.035,bevelSegments:4});g.translate(0,0,-.21);g.computeBoundingBox();const cx=(g.boundingBox.min.x+g.boundingBox.max.x)/2;g.translate(-cx,0,0);const m=new THREE.Mesh(g,chrome);m.userData.x=cx;logo.add(m);L.push(m)});L.sort((a,b)=>a.userData.x-b.userData.x)});
/* wet floor: the mirrored scene, rippled */
const rt=new THREE.WebGLRenderTarget(4,4),fm=new THREE.ShaderMaterial({uniforms:{T:{value:rt.texture},R:{value:new THREE.Vector2(1,1)},t:{value:0}},vertexShader:'varying vec3 w;varying float z;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 v=viewMatrix*vec4(w,1.);z=-v.z;gl_Position=projectionMatrix*v;}',
 fragmentShader:`uniform sampler2D T;uniform vec2 R;uniform float t;varying vec3 w;varying float z;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 u=gl_FragCoord.xy/R;float a=n(w.xz*2.2+t*.18),b=n(w.xz*vec2(5.,2.4)-t*.22),q=smoothstep(.25,.75,n(w.xz*.7+7.));
 vec2 o=vec2(a-.5,(b-.5)*1.7)*.05/(1.+z*.22);float s=mix(.004,.02,q);vec3 c=vec3(0.);for(int i=0;i<7;i++){float k=float(i)-3.;c+=texture2D(T,u+o+vec2(k*s*.18,k*s)).rgb;}c/=7.;
 c*=mix(.62,.34,q)*(1.-smoothstep(10.,30.,z)*.5);gl_FragColor=vec4(c+vec3(.0118),1.);}`});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,80),fm);floor.rotation.x=-Math.PI/2;floor.position.set(0,0,-20);sc.add(floor);
let trav=0,w=0,h=0,oq=0,q=Math.min(devicePixelRatio,2),mx=0,my=0,tx=0,ty=0,avg=16,n=0;
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){tx=e.clientX/innerWidth*2-1;ty=1-e.clientY/innerHeight*2}},{passive:true});
const home=$('home'),copy=$('copy'),fade=$('fade'),endt=$('endt');let eq=[...$('eq').children],lift=eq.map(()=>0);addEventListener('title',()=>{eq=[...$('eq').children];lift=eq.map(()=>0)});let shock=-9,now=0,over=null;
home.addEventListener('pointerdown',()=>shock=now);home.addEventListener('pointermove',e=>{over=e.pointerType==='touch'?null:e.clientX},{passive:true});home.addEventListener('pointerleave',()=>over=null);
add(home,(t,dt)=>{
 const cw=c.clientWidth,ch=c.clientHeight;if(cw!==w||ch!==h||q!==oq){w=cw;h=ch;oq=q;r.setPixelRatio(q);r.setSize(w,h,false);const a=r.getDrawingBufferSize(new THREE.Vector2());fm.uniforms.R.value.copy(a);rt.setSize(a.x>>1,a.y>>1);dust.material.uniforms.s.value=q}
 const T=calm.matches?2:t,sub=document.body.classList.contains('inner'),pr=sub?0:sat(-home.getBoundingClientRect().top/(home.offsetHeight-innerHeight)),p=sat(pr/.80),asp=w/h,wp=calm.matches?0:Math.exp(-Math.max(0,t-(scenes.warp??-9))*3.4);
 const d=sub?Math.max(2.5,5.2/(.828*asp)):Math.max(7.9,5.75/(.828*asp)),e=p<.5?2*p*p*.9+p*.1:lerp(.5,1,1-Math.pow(1-(p-.5)*2,1.35));
 if(!calm.matches){mx+=(tx-mx)*.05;my+=(ty-my)*.05}
 cam.aspect=asp;cam.fov=45+34*wp;const up=sub?.06:lerp(asp<.8?.17:.085,0,ss(.05,.4,p));cam.setViewOffset(w,h,0,h*up,w,h);
 cam.position.set(mx*.55,H/2-.1+my*.25,lerp(d,endZ+1.1,e));cam.rotation.set(my*.02,-mx*.05,Math.sin(p*9)*.018*ss(.2,.4,p));cam.updateProjectionMatrix();
 /* 124 bpm: everything breathes on the kick, softly */
 now=T;const mv=!calm.matches,bt=(T*124/60)%1,kick=mv?Math.exp(-bt*4.5):0,go=mv?(trav+=dt*(1.15+30*wp)):0,sh=T-shock;
 F.forEach((f,i)=>{const z=i?((((i*GAP-go)%LEN)+LEN)%LEN):0,wv=.5+.5*Math.cos((z/GAP-T*2.07)*Math.PI*2/5),hit=Math.exp(-Math.pow((z-sh*16)/2.2,2))*(sh<3?1:0);f.g.position.z=-z;
  f.m.color.copy(white).lerp(red,ss(.12,.72,z/LEN)).multiplyScalar(Math.min(1.15,(i?.26+.62*wv*wv*wv+.12*kick:.9+.1*kick)+hit)*(i?ss(LEN,LEN-3,z):1))});
 const PL=pics.length*GAP;for(const m of pics){const u=m.userData,z=(((u.z-go)%PL)+PL)%PL;if(u.l!==undefined&&z>u.l+5){u.n=(u.n+1)%6;m.material.map=shots[u.n]}u.l=z;m.position.z=-z;m.material.opacity=ss(.25,1.6,z)*ss(PL,PL-3,z)}
 for(const b of beams){b.m.rotation.set(-.35+.25*Math.sin(T*.5+b.i),0,b.s*(-.15-.27*b.i+.32*Math.sin(T*(.55+b.i*.07)+b.i*1.3)));b.m.material.uniforms.a.value=(mv?.20+.34*kick:.2)*(1-ss(.5,.7,p))}
 if(mv){for(let i=0;i<DN;i++){let z=dp[i*3+2]+dt*1.15;if(z>7)z-=26;dp[i*3+2]=z;dp[i*3]+=Math.sin(T*.6+i)*dt*.05}dg.attributes.position.needsUpdate=true}
 logo.visible=!sub;const op=ss(.03,.30,p),pop=(sh<1.2?Math.exp(-sh*4)*.5:0);logo.rotation.set(-my*.12,(mv?Math.sin(T*.6)*.34:-.28)*(1-op)+mx*.45*(1-op),0);logo.scale.setScalar(1+.035*kick*(1-op)+pop*.12);
 L.forEach((m,i)=>{const s=i?1:-1,c8=((T+7-i*.28)%8)/1.5,sp=mv&&c8<1?c8*c8*(3-2*c8)*Math.PI*2:0;m.position.set(m.userData.x+s*(op*1.75+kick*.035+pop*.5),0,op*.7);m.rotation.y=s*op*-1.45+sp*s});
 if(p<.22&&mv)eq.forEach((e,i)=>{const r=over===null?null:e.offsetLeft+e.offsetWidth/2,near=r===null?0:Math.exp(-Math.pow((over-r-copy.offsetLeft-parseFloat(getComputedStyle(copy).paddingLeft))/150,2)),a=.5+.5*Math.sin(T*(3.1+i*.37)+i*2.1),want=.16*a*(.45+.55*kick)+.34*near+pop*.5;lift[i]+=(want-lift[i])*Math.min(1,dt*14);e.style.transform=`scaleY(${(1+lift[i]).toFixed(3)})`});
 floor.visible=false;all.scale.y=-1;r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(null);all.scale.y=1;floor.visible=true;fm.uniforms.t.value=T;r.render(sc,cam);
 copy.style.opacity=1-ss(.03,.2,p);copy.style.transform=`translateY(${-p*220}px)`;copy.style.visibility=p>.21?'hidden':'';fade.style.opacity=ss(.955,1,pr);const et=ss(.80,.87,pr);endt.style.opacity=et;endt.style.visibility=et>.01?'visible':'hidden';endt.style.transform=`scale(${.86+.14*et+.06*ss(.87,1,pr)})`;
 if(dt){avg=lerp(avg,dt*1000,.08);if(++n>60&&avg>26&&q>1){q=Math.max(1,q*.8);n=0;avg=16}}
})},'gl');

/* ---------- T-shirt ---------- */
guard(()=>{
const T=[['Red Room T-shirt','red','prod_TVEAUv7IdS540l'],['Electric T-shirt','electric','prod_TVEAbSZr7xnaGk'],['Phoenix T-shirt','phoenix','prod_TVE9grPn2t4oZC'],['Time Less T-shirt','timeless','prod_TVE7NMyBFB7RnH']];
const pick=$('pick');pick.innerHTML=T.map((s,i)=>`<button aria-pressed="${!i}" aria-label="${s[0]}" style="background-image:url(${s[1]}-back.jpg);background-position:50% 46%"></button>`).join('');
const c=$('tee'),r=make(c),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.1,30);cam.position.z=5.1;r.setClearColor(0,0);
const g=new THREE.Group();sc.add(g);const mask=tex('shirt-mask.png'),img=T.map(s=>['front','back'].map(k=>{const x=tex(`${s[1]}-${k}.jpg`);x.anisotropy=8;return x}));
const mat=T0=>new THREE.ShaderMaterial({side:THREE.DoubleSide,alphaToCoverage:true,extensions:{derivatives:true},uniforms:{M:{value:mask},C:{value:T0},t:{value:0}},vertexShader:`uniform float t;varying vec2 u,b;varying vec3 n,v;attribute vec2 b0;
void main(){u=uv;b=b0;vec3 q=position;float hem=smoothstep(.2,-.9,q.y);q.z+=hem*.045*sin(q.x*7.+t*.9)+.02*sin(q.x*3.-t*.7+q.y*2.);q.z-=.16*q.x*q.x;
vec3 N=normal;N.x+=hem*.30*-cos(q.x*7.+t*.9);n=normalMatrix*normalize(N);vec4 w=modelViewMatrix*vec4(q,1.);v=-w.xyz;gl_Position=projectionMatrix*w;}`,
fragmentShader:`uniform sampler2D M,C;varying vec2 u,b;varying vec3 n,v;
float f(vec2 q){return sin(q.x*9.+3.*sin(q.y*5.))*sin(q.y*6.+2.*sin(q.x*7.));}
void main(){float A=texture2D(M,b).r;A=clamp((A-.5)/max(fwidth(A),.001)+.5,0.,1.);if(A<.05)discard;vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 V=normalize(v);
float e=.02;N=normalize(N+.10*vec3(f(b+vec2(e,0.))-f(b-vec2(e,0.)),f(b+vec2(0.,e))-f(b-vec2(0.,e)),0.));
vec3 a=texture2D(C,u).rgb;float k=max(dot(N,normalize(vec3(-.5,.75,.65))),0.),l=max(dot(N,normalize(vec3(.9,.1,.35))),0.),s=pow(1.-max(dot(N,V),0.),3.);
vec3 o=a*(.62+.62*k)+vec3(.075,.07,.068)*k+vec3(.05,.02,.018)*l+vec3(.17,.165,.16)*s;o+=(fract(sin(dot(floor(b*900.),vec2(12.9,78.2)))*43758.)-.5)*.012;gl_FragColor=vec4(o,A);}`});
const mf=mat(img[0][0]),mb=mat(img[0][1]);
fetch('shirt.json').then(x=>x.json()).then(D=>{for(const sgn of[1,-1]){const P=[],UV=[],B=[],I=[],w=D.w,h=D.h;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+.5)/w,y=(j+.5)/h;P.push((x-.5)*2.15,(.5-y)*2.15/D.a,sgn*D.z[j*w+i]/999*.25);UV.push(sgn>0?x:1-x,1-y);B.push(x,1-y);
  if(i<w-1&&j<h-1){const a=j*w+i;sgn>0?I.push(a,a+w,a+1,a+1,a+w,a+w+1):I.push(a,a+1,a+w,a+1,a+w+1,a+w)}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));G.setAttribute('b0',new THREE.Float32BufferAttribute(B,2));G.setIndex(I);G.computeVertexNormals();g.add(new THREE.Mesh(G,sgn>0?mf:mb))}});
let rot=Math.PI-.45,goal=rot,drag=null,idle=0,next=null;
pick.onclick=e=>{const i=[...pick.children].indexOf(e.target);if(i<0)return;[...pick.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));$('sn').textContent=T[i][0];dispatchEvent(new CustomEvent('tee',{detail:i}));
 const base=Math.ceil((rot-Math.PI)/(2*Math.PI))*2*Math.PI+Math.PI-.45;goal=base+(base-rot<2?2*Math.PI:0);next={i,at:(rot+goal)/2};idle=0};
const el=$('turn');el.onpointerdown=e=>{drag=e.clientX;el.setPointerCapture(e.pointerId)};el.onpointermove=e=>{if(drag!==null){goal+=(e.clientX-drag)*.011;drag=e.clientX;idle=0}};el.onpointerup=el.onpointercancel=()=>drag=null;
add(el,(t,dt)=>{fit(r,cam,c,2);idle+=dt;if(!calm.matches&&drag===null&&idle>1.2)goal+=dt*.35;rot+=(goal-rot)*(calm.matches?1:Math.min(1,dt*5));
 if(next&&rot>=next.at-.01){mf.uniforms.C.value=img[next.i][0];mb.uniforms.C.value=img[next.i][1];next=null}
 g.rotation.set(.06,rot,0);g.position.y=calm.matches?0:Math.sin(t*.9)*.025;mf.uniforms.t.value=mb.uniforms.t.value=calm.matches?0:t;r.render(sc,cam)})},'tee');

/* ---------- globe ---------- */
guard(()=>{
const c=$('globe'),box=$('world'),r=make(c),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.1,20);cam.position.z=4.7;r.setClearColor(0,0);
const g=new THREE.Group();sc.add(g);const V=(la,lo,R=1)=>{const a=la*Math.PI/180,b=lo*Math.PI/180;return new THREE.Vector3(R*Math.cos(a)*Math.sin(b),R*Math.sin(a),R*Math.cos(a)*Math.cos(b))};
sc.add(new THREE.Mesh(new THREE.SphereGeometry(.985,64,48),new THREE.ShaderMaterial({vertexShader:'varying vec3 n,v;void main(){n=normalMatrix*normal;vec4 w=modelViewMatrix*vec4(position,1.);v=-w.xyz;gl_Position=projectionMatrix*w;}',fragmentShader:'varying vec3 n,v;void main(){vec3 N=normalize(n);float f=pow(1.-max(dot(N,normalize(v)),0.),3.2);gl_FragColor=vec4(vec3(.035,.018,.016)+vec3(1.,.24,.12)*f*(.35+.65*smoothstep(-.6,.9,N.x+N.y*.6)),1.);}'})));
const im=new Image();im.onload=()=>{const k=document.createElement('canvas');k.width=720;k.height=360;const x=k.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,720,360).data,P=[];
 for(let la=-58;la<80;la+=1.25){const n=Math.round(288*Math.cos(la*Math.PI/180));for(let i=0;i<n;i++){const lo=i/n*360-180;if(d[(Math.floor((90-la)*2)*720+Math.floor((lo+180)*2)%720)*4]>120){const p=V(la,lo);P.push(p.x,p.y,p.z)}}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.add(new THREE.Points(G,pm))};im.src='land.png';
const pm=new THREE.ShaderMaterial({transparent:true,uniforms:{s:{value:4}},vertexShader:'uniform float s;varying float a;void main(){vec4 w=modelViewMatrix*vec4(position,1.);a=smoothstep(.22,.6,normalize(normalMatrix*position).z);gl_PointSize=s*(.55+.45*a);gl_Position=projectionMatrix*w;}',fragmentShader:'varying float a;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(.93,.82,.74,.85*a);}'});
const C={LA:['Los Angeles',34.05,-118.24,-1],NY:['New York',40.71,-74,1],MI:['Miami',25.76,-80.19,1],MX:['Mexico City',19.43,-99.13,-1],ME:['Medellín',6.24,-75.58,-1],BO:['Bogotá',4.71,-74.07,1],LI:['Lima',-12.05,-77.04,-1],LP:['La Paz',-16.49,-68.12,1],SA:['Santiago',-33.45,-70.67,-1],BA:['Buenos Aires',-34.6,-58.38,1]};
const am=new THREE.ShaderMaterial({transparent:true,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec2 u;void main(){float k=fract(u.x-t*.35);gl_FragColor=vec4(mix(vec3(.86,.13,.08),vec3(1.,.82,.62),smoothstep(.86,1.,k)),1.);}'});
for(const s of['LA-NY','NY-MI','LA-MX','MX-MI','MX-ME','MI-BO','ME-BO','ME-LI','BO-LP','LI-LP','LI-SA','LP-BA','LP-SA','SA-BA']){const[a,b]=s.split('-').map(k=>V(C[k][1],C[k][2])),L=a.angleTo(b),P=[];for(let i=0;i<=24;i++){const k=i/24;P.push(a.clone().lerp(b,k).normalize().multiplyScalar(1.004+L*.24*4*k*(1-k)))}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),40,.0055,6),am))}
const pin=new THREE.SphereGeometry(.017,12,10),wm=new THREE.MeshBasicMaterial({color:0xfff1e2});
const lab=Object.values(C).map(k=>{const p=V(k[1],k[2],1.006),m=new THREE.Mesh(pin,wm);m.position.copy(p);if(k[0]==='Miami')m.scale.setScalar(1.8);g.add(m);const s=document.createElement('span');s.textContent=k[0];if(k[0]==='Miami')s.style.cssText='font-size:19px;font-weight:800';box.append(s);return{p,s,d:k[3]}});
const v=new THREE.Vector3();
add(box,t=>{fit(r,cam,c,2);const W=c.clientWidth;pm.uniforms.s.value=W*Math.min(devicePixelRatio,2)*.0075;am.uniforms.t.value=calm.matches?0:t;
 g.rotation.set(.04,82*Math.PI/180+(calm.matches?0:Math.sin(t*.25)*.32),0);g.updateMatrixWorld();
 for(const l of lab){v.copy(l.p).applyMatrix4(g.matrixWorld);const o=sat((v.z-.1)*8);v.project(cam);const x=(v.x*.5+.5)*W,y=(.5-v.y*.5)*W;l.s.style.opacity=o;l.s.style.transform=`translate(${x+l.d*11}px,${y}px) translate(${l.d<0?-100:0}%,-50%)`}
 r.render(sc,cam)})},'globe');
requestAnimationFrame(loop);
}
