// Writes public/nuevo/content/videos.json: every full set of the channel (8 minutes or more) with its country and city, read from the title.
// The page adds newer sets by itself. Run after content-titles.mjs:  node scripts/nuevo/content-videos.mjs   (reads durations from the live site)
import {execFileSync} from 'node:child_process';import {writeFileSync} from 'node:fs';import {here,json,site} from './content-lib.mjs';
const T=json(here('content-titles.json')),D={};
for(let i=0;i<T.length;i+=45)Object.assign(D,JSON.parse(execFileSync('curl',['-s','-m','40','https://blackroomus.com/api/youtube/durations?ids='+T.slice(i,i+45).map(v=>v.id)])).durations);
const min=s=>{const m=/PT(?:(\d+)H)?(?:(\d+)M)?/.exec(s||'');return m?(+m[1]||0)*60+(+m[2]||0):0};
// recorded the same day as a session abroad and with no place in the title: listed, but under no country
const UNSURE=new Set(['20fq6X2kt4Q','TYmfZpsHTjc','6iBtjhKMERs','u4saimdlbdE','fQ9gYLh5dGM']);
const L=T.filter(v=>min(D[v.id])>=8).map(v=>[v.id,v.title.replace(/&amp;/g,'&').replace(/\s+/g,' ').trim(),min(D[v.id]),...(UNSURE.has(v.id)?[1]:[])]);
if(L.length<200)throw 'too few sets, nothing written';
writeFileSync(site('content/videos.json'),'{"about":"id, title, minutes, 1 when the place is not known. Made by scripts/nuevo/content-videos.mjs","sets":[\n'+L.map(x=>JSON.stringify(x)).join(',\n')+'\n]}\n');console.log(L.length,'sets');
