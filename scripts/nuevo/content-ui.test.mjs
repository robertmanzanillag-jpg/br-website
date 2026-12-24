// Size guide and Femmes rules that need no browser. Run: node scripts/nuevo/content-ui.test.mjs
import assert from 'node:assert/strict';import {brx,json,site} from './content-lib.mjs';
const X=brx(),S=json(site('content/sizes.json')),F=json(site('content/femmes.json'));
const s=(o={})=>({unit:'in',garments:[{products:['a'],sizes:[{size:'S',chest:1,length:2,...o}]}]});
assert.equal(X._garment(S),undefined);assert.ok(X._garment(s()));assert.ok(X._garment(s(),'a'));assert.equal(X._garment(s(),'b'),undefined);
for(const bad of [{chest:null},{length:'2'},{length:0}])assert.equal(X._garment(s(bad)),undefined);
const p={id:'x',name:'<b>',price:1,image:'/images/x.jpg',sizes:['S']};
assert.equal(X._goods(F).length,0);assert.equal(X._goods({enabled:false,products:[p]}).length,0);assert.equal(X._goods({enabled:true,products:[p]}).length,1);
for(const bad of [{price:null},{image:'https://x.com/a.jpg'},{image:'/images/../a'},{sizes:[]},{name:''}])assert.equal(X._goods({enabled:true,products:[{...p,...bad}]}).length,0);
const r=X._femmes([p])();assert.equal(r.length,4);assert.ok(!r[2].includes('<b>'));assert.equal(X.pages.femmes,undefined);console.log('ui rules ok');
