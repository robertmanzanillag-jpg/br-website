// Downloads every public video title we can reach (read-only) into content-titles.json. Run: node scripts/nuevo/content-titles.mjs
import {execFileSync} from 'node:child_process';import {writeFileSync} from 'node:fs';import {here} from './content-lib.mjs';
const get=p=>JSON.parse(execFileSync('curl',['-sf','-m','60','https://blackroomus.com'+p],{maxBuffer:5e7}));
const CH='i__qHBfHLlYg0fu86BUA8g',m=new Map(),add=(id,title,pub)=>{const o=m.get(id);if(!o)m.set(id,{id,title,pub});else{o.title=title;o.pub??=pub}};
for(const v of get('/api/videos?limit=1000'))add(v.id,v.title,v.publishedAt);
// UULP (most watched) and PL_ (raves) carry the date the video entered the list, not when it was published, so it is dropped.
for(const [p,real] of [['UULF'+CH,1],['UU'+CH,1],['UULV'+CH,1],['UUSH'+CH,1],['UULP'+CH,0],['PL_Gtss169iDFFD0twK-e_HVvzFFaMnZPX',0]])for(const {snippet:s} of get('/api/youtube/playlistItems?playlistId='+p).items||[])add(s.resourceId.videoId,s.title,real?s.publishedAt:null);
const L=[...m.values()].map(v=>({...v,pub:v.pub?.slice(0,10)||null})).sort((a,b)=>(b.pub||'').localeCompare(a.pub||'')||a.id.localeCompare(b.id));
writeFileSync(here('content-titles.json'),'[\n'+L.map(v=>JSON.stringify(v)).join(',\n')+'\n]\n');console.log(L.length,'titles');
