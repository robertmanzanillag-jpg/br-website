// Draws the map of the Videos page: dots for the land, solid shapes for the countries with sets. Writes public/nuevo/content/map.json
// Needs world-atlas and topojson-client (Natural Earth, public domain):  node scripts/nuevo/map-build.mjs <folder that holds node_modules>
import {createRequire} from 'node:module';import {writeFileSync} from 'node:fs';import {resolve} from 'node:path';
const need=createRequire(resolve(process.argv[2]||'.','x.js')),{feature}=need('topojson-client'),A=need('world-atlas/countries-50m.json'),L=need('world-atlas/land-110m.json');
const C={usa:'840',mexico:'484',colombia:'170',venezuela:'862',peru:'604',bolivia:'068',chile:'152',argentina:'032',spain:'724'};
const W0=-129,W1=22,TOP=58,LOW=-56,SQ=.76,R=Math.PI/180,mil=a=>1.25*Math.asinh(Math.tan(.8*a*R))/R,Y0=mil(TOP);
const pt=([lo,la])=>[lo-W0,(Y0-mil(la))*SQ],rings=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const area=r=>Math.abs(r.reduce((a,[x,y],i)=>{const[u,v]=r[(i+1)%r.length];return a+x*v-u*y},0)/2);
const path=r=>{const P=[];for(const q of r.map(pt)){const l=P[P.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>.28)P.push(q)}return 'M'+P.map(p=>p.map(n=>+n.toFixed(2)).join(' ')).join('L')+'Z'};
const out={w:W1-W0,h:+((Y0-mil(LOW))*SQ).toFixed(1),shapes:{}},own=[];
for(const f of feature(A,A.objects.countries).features){const k=Object.keys(C).find(k=>C[k]===f.id);if(!k)continue;
 const P=rings(f.geometry).filter(p=>area(p[0])>(k==='spain'?.2:.9)&&p[0].every(([x,y])=>x>W0&&x<W1&&y>LOW&&y<(k==='usa'?50:TOP))&&!(k==='chile'&&p[0][0][0]<-100));own.push(...P.map(p=>p[0]));out.shapes[k]=P.map(p=>path(p[0])).join('')}
const inside=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[u,v]=r[j];if(b>y!==v>y&&x<(u-a)*(y-b)/(v-b)+a)c=!c}return c};
const land=feature(L,L.objects.land),LP=(land.features||[land]).flatMap(f=>rings(f.geometry));
const S=1.45;let d='';for(let j=0,y=S/2;y<out.h;y+=S*.8,j++){let la=TOP,lo=LOW,hi=TOP;for(let n=0;n<30;n++){la=(lo+hi)/2;(Y0-mil(la))*SQ>y?lo=la:hi=la}
 for(let x=S/2+(j%2)*S/2;x<out.w;x+=S){const X=x+W0;if(LP.some(p=>inside(X,la,p[0])&&!p.slice(1).some(h=>inside(X,la,h)))&&!own.some(r=>inside(X,la,r)))d+=`M${+x.toFixed(1)} ${+y.toFixed(1)}h0`}}
out.dots=d;out.at=Object.fromEntries(Object.entries({usa:[-98,39.5],mexico:[-102.5,23.5],colombia:[-73.2,4.2],venezuela:[-65.5,7.2],peru:[-75.2,-9.5],bolivia:[-64.5,-16.8],chile:[-71,-31],argentina:[-65.5,-34.5],spain:[-3.7,40.2]}).map(([k,v])=>[k,pt(v).map(n=>+n.toFixed(1))]));
writeFileSync(new URL('../../public/nuevo/content/map.json',import.meta.url),JSON.stringify(out));console.log(out.w,out.h,JSON.stringify(out).length,Object.entries(out.shapes).map(([k,s])=>k+':'+s.length).join(' '),out.at);
