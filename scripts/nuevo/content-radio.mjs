// Tests the date parser on every real title, then writes public/nuevo/content/radio-history.json.
// Run: node scripts/nuevo/content-radio.mjs   (add --list to print every skipped title)
import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';import {brx,here,json,site} from './content-lib.mjs';
const X=brx(),T=json(here('content-titles.json')),now=Date.parse('2026-12-23');
const p=(t,pub)=>{const r=X.parseRadio(t,pub,now);return r.date||r.skip};
// 1. fixed cases
const eq=(t,pub,want)=>assert.equal(p(t,pub),want,t);
eq('NOZZ | BLACK ROOM RADIO ARGENTINA | 02/11/2026','2026-12-09','2026-11-02');
eq('DEINA | BLACK ROOM RADIO ARGENTINA | 12/10/2026','2026-11-18','2026-10-12');
eq('XANA - DJ Set at The Black Room Radio Miami [Guaracha, Raptor House Mix] 03/14/24','2024-03-18','2024-03-14');
eq('RONNIE KNOX - DJ Set at The Black Room Radio [Techno Mix] 07/11/24','2024-07-14','2024-07-11');
eq('PERT - DJ Set at Black Room Radio Argentina | DEC 01-25','2026-03-05','2025-12-01');
eq('KRYZ - DJ Set at Black Room Radio | JULY-31-25','2025-08-16','2025-07-31');
eq('LULITH - DJ Set at Black Room Radio Buenos Aires | OCT 27-2025','2025-11-10','2025-10-27');
eq('Izzlo - DJ Set | The Black Room Radio [Hard Techno Mix] 01-10 -24',null,'2024-01-10');
eq('X - DJ Set at Black Room Radio | 05/06/2026','2026-08-01','day and month could be swapped');
eq('X | BLACK ROOM RADIO ARGENTINA | 05/06/26','2026-08-01','day and month could be swapped');
eq('X - DJ Set at Black Room Radio | FEB 30-25','2025-06-01','not a real day');
eq('1-800-305 - DJ Set at Black Room Radio | JAN 29-26','2026-04-26','2026-01-29');
eq('DOMNROB - DJ Set at Domicile Miami | The Black Room Miami 04/26/24','2024-05-13','not a radio session');
for(const [t,n] of [['DEMEN - TEK - DJ Set at Black Room Radio | OCT 24-24','DEMEN - TEK'],['MILI PRIOLO - Techno electro y trance -DJ Set at Black Room Radio | NOV 03-25','MILI PRIOLO'],['Techno , Latin Club &amp; Hardgroove Mix at The Black Room Radio Miami | DJ Set by KUJO | 02-01-24','KUJO'],['CASJ - Traktor DJ Set at The Black Room Radio [Industrial Hard Techno Mix] 05/09/24','CASJ'],['ANGEL MORA BLACK ROOM RADIO X YOUTH, CARACAS VENEZUELA','ANGEL MORA']])assert.equal(X.djName(t),n);
// 2. evidence for the order of each format, from the real titles themselves
const ev={arg:[0,0,0],us:[0,0,0]};for(const {title:t} of T)if(/radio/i.test(t))for(const m of t.matchAll(/(?<!\d)(\d\d)[/-](\d\d) ?[/-](\d{4}|\d\d)(?!\d)/g)){const e=ev[m[3].length===4?'arg':'us'];e[+m[1]>12?0:+m[2]>12?1:2]++}
assert.equal(ev.arg[1],0);assert.equal(ev.us[0],0);console.log('4-digit year: day first proven %d, month first proven %d, unclear alone %d',...ev.arg);console.log('2-digit year: day first proven %d, month first proven %d, unclear alone %d',...ev.us);
// 3. all titles
const L=[],skip={};for(const v of T){const r=X.parseRadio(v.title,v.pub,now);if(r.date)L.push({date:r.date,name:r.name,id:v.id});else(skip[r.skip]??=[]).push(v)}
L.sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name));
const wd=new Intl.DateTimeFormat('en',{weekday:'short',timeZone:'UTC'}),days={};for(const r of L){const v=T.find(v=>v.id===r.id),k=/\/\d{4}/.test(v.title)?'DD/MM/YYYY':/argentina|buenos/i.test(v.title)?'MON DD-YY Argentina':'Miami and tour',d=wd.format(new Date(r.date));(days[k]??={})[d]=(days[k][d]||0)+1}
console.log('weekdays',days);console.log(L.length,'dated sessions on',new Set(L.map(r=>r.date)).size,'days,',L.at(-1).date,'to',L[0].date);
for(const k in skip){console.log(`skipped, ${k}: ${skip[k].length}`);if(process.argv.includes('--list')||!/no date|not a radio/.test(k))for(const v of skip[k])console.log('   ',v.pub,v.id,v.title)}
writeFileSync(site('content/radio-history.json'),'{"about":"Recording dates read from public Black Room Radio video titles. Made by scripts/nuevo/content-radio.mjs","sessions":[\n'+L.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n');
