// Counts cities, countries and artists from public material and writes scripts/nuevo/numbers.json (a proposal, not used by the page).
// Run: node scripts/nuevo/content-numbers.mjs   (--names prints the artist list and near-duplicates)
import {writeFileSync} from 'node:fs';import {brx,here,json,site} from './content-lib.mjs';
const X=brx(),T=json(here('content-titles.json')),ev=json(site('past-events.json')).events;
const C=[['Miami','United States',25.76,-80.19,/miami/i],['Los Angeles','United States',34.05,-118.24,/los angeles/i],['Mexico City','Mexico',19.43,-99.13,/tour m[eé]xico/i],['Medellín','Colombia',6.24,-75.58,/medell[ií]n/i],['Bogotá','Colombia',4.71,-74.07,/bogot[aá]/i],['Lima','Peru',-12.05,-77.04,/\blima\b/i],['La Paz','Bolivia',-16.49,-68.12,/la paz/i],['Santiago','Chile',-33.45,-70.67,/santiago/i],['Buenos Aires','Argentina',-34.6,-58.38,/buenos aires/i],['Madrid','Spain',40.42,-3.7,/radio\W+(?:\| )?madrid|madrid \| black room radio|en madrid/i],['Caracas','Venezuela',10.48,-66.9,/caracas/i],['Berlin','Germany',52.52,13.4,/berlin/i],['New York','United States',40.71,-74,/new york|\bnyc\b|brooklyn/i]];
const row=([city,country,lat,lng,re])=>{const v=T.filter(v=>re.test(v.title)&&/radio|dj set|rave/i.test(v.title)&&!/kloud/i.test(v.title));return{city,country,lat,lng,videos:v.length,evidence:v.slice(0,5).map(v=>({id:v.id,title:v.title}))}};
const R=C.map(row),get=n=>R.find(r=>r.city===n);
const today='2026-12-23',held=ev.filter(e=>e.date<today);get('Miami').events=held.map(e=>`${e.date} ${e.title}, ${e.venue}`);
const mx=get('Mexico City'),be=get('Berlin'),ny=get('New York');
const proven=R.filter(r=>![mx,be,ny].includes(r));if(proven.some(r=>!r.videos))throw 'a city marked proven has no video';
// ---- artists ----
const PROMO=/spotlight|kloud|debut|egypt room|interview/i;
const who=t=>{t=t.replace(/&amp;/g,'&');if(PROMO.test(t))return null;let m;
 if(m=t.match(/Mix \/\/ (.+?)\s*at The Black Room/i)||t.match(/\/\/ (Near Dark) at/i)||t.match(/^(.+?) at The Black Room/i)&&!/Mix|(DJ|Hybrid) Set/i.test(t.split(' at ')[0])&&t.match(/^(.+?) at The Black Room/i))return m[1];
 if(m=t.match(/^Black Room Radio(?: Miami)?(?: X Corruption)?\s+-\s+(.+)$/i)||t.match(/^BLACKROOM BERLIN RADIO - (.+?)\s*\(/i))return m[1].replace(/ \d$/,'');
 if(m=t.match(/^(.+?) (?:en Madrid )?\| .*#Shorts/i))return m[1].split(' | ')[0];return X.djName(t)};
const key=s=>s.toUpperCase().replace(/Ø/g,'O').normalize('NFD').replace(/[^A-Z0-9!]/g,'');
// spellings of one artist; where it is unclear whether two names are one person they are merged, so the count can only be low
const SAME={DRADEV:'DADREV',FORESSER:'FORESEER',ANASTASYA:'ANASTASIIA',ANASTASIA:'ANASTASIIA'};
const A=new Map(),none=[];for(const v of T){const n=who(v.title);if(!n){none.push(v.title);continue}for(let s of n.split(/\s+B2B\s+/i)){s=s.replace(/\s+LIVE$/,'').replace(/\s+AKA .*/i,'').trim();let k=key(s);k=SAME[k]||k;const a=A.get(k)||{name:s,videos:0,id:v.id};a.videos++;A.set(k,a)}}
const L=[...A.values()].sort((a,b)=>a.name.localeCompare(b.name));
if(process.argv.includes('--names')){console.log(L.map(a=>a.name).join('; '));const K=[...A.keys()],d=(a,b)=>{const m=[...Array(a.length+1)].map((_,i)=>[i]);for(let j=0;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]!==b[j-1]));return m[a.length][b.length]};K.forEach((a,i)=>K.slice(i+1).forEach(b=>{if(a.length>3&&b.length>3&&(d(a,b)<3||a.includes(b)||b.includes(a)))console.log('close:',a,b)}));console.log('no artist:',[...new Set(none)])}
const nC=new Set([...proven,mx].map(r=>r.country)).size;
writeFileSync(new URL('./numbers.json',import.meta.url),JSON.stringify({about:'Proposal for Robert. Not shown on the site. Made by scripts/nuevo/content-numbers.mjs from public video titles and the past events list.',checked:today,
 siteClaimsToday:{artists:'200+',countries:7,cities:10},
 proposed:{artists:`${Math.floor(L.length/10)*10}+`,countries:nC,cities:proven.length,citiesIfMexicoCityIsConfirmed:proven.length+1},
 artistsCounted:L.length,artistsNote:'Distinct names with a published set. Event line-ups without a video are not included, so this is a minimum.',
 provenByPublicMaterial:proven,
 needsConfirmation:[{...mx,why:'The titles say "Tour México" without naming the city. The country is proven, the city is not.'},{...be,why:'One video title only. It does not say whether the session was recorded in Berlin.'}],
 claimedOnMapWithoutPublicEvidence:[{city:'New York',country:'United States',lat:ny.lat,lng:ny.lng,videos:ny.videos,why:'On the current map, but no session or event found in the public videos or event list.'}],
 addToGlobe:proven.filter(r=>['Madrid','Caracas'].includes(r.city)).map(({city,country,lat,lng})=>({city,country,lat,lng})),
 artists:L.map(a=>a.name)},null,1)+'\n');
console.log(R.map(r=>`${r.city} ${r.videos}`).join(', '));console.log('artists',L.length,'countries',nC,'cities',proven.length);
