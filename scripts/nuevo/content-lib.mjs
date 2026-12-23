// Loads the browser file extras.js in a sandbox so the scripts test the very same parser the site runs.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
export const here=p=>new URL(p,import.meta.url);
export const site=p=>here('../../public/nuevo/'+p);
export const json=u=>JSON.parse(readFileSync(u,'utf8'));
export const brx=()=>{const w={BR_LIVE:false,fetch:()=>Promise.reject(0),dispatchEvent(){},Event:class{},console,Date};w.window=w;vm.runInNewContext(readFileSync(site('extras.js'),'utf8'),w);return w.BRX};
