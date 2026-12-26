import {fk,active} from "./src/viewer.js";
import {readFileSync as read,writeFileSync as write,mkdirSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const approved=JSON.parse(read('models/checksums.json'));
const verified=name=>{
 const b=read('models/'+name);
 assert.equal(hash(b),approved[name],name);
 return b;
};
const products=['wuji','sharpa'].map(id=>{
 const p=JSON.parse(read('src/'+id+'.json'));
 assert(p.id===id&&p.measure==='active'&&p.sources[0].startsWith('https://'));
 p.assets={};
 for(const side of ['left','right']){
  const bytes=verified(id+'-'+side+'.json');
  const {model}=JSON.parse(bytes);
  assert(model.brand===id&&model.side===side&&model.url.startsWith('https://github.com/'));
  if(side==='right'){
   const poses=fk(model,active(model).map(j=>Math.max(j.lower,Math.min(j.upper,0))));
   // Project the joint tree onto the palm plane, in millimetres.
   p.skeleton=poses.map((pose,i)=>[
    Math.round(1000*pose[7]),Math.round(-1000*pose[11]),
    model.joints.find(j=>j.child===i)?.parent??-1
   ]);
  }
  const file=id+'-'+side+'-'+hash(bytes).slice(0,12)+'.json';
  p.assets[side]={file,url:model.url};
 }
 return p;
});
const credits=['wuji-license.txt','sharpa-license.txt','sharpa-notice.txt','Apache-2.0.txt'];
const notices='Model sources and modifications\n'+products.map(p=>p.model+'\n'+Object.values(p.assets).map(a=>a.url).join('\n')).join('\n')+
 '\nURDF fields extracted for forward kinematics. STL vertices indexed and quantized to 0.01 mm. Viewer colors and highlighting added.\n'+
 credits.map(name=>'\n'+name+'\n'+verified(name)).join('\n');
rmSync('dist',{force:true,recursive:true});
mkdirSync('dist');
write('dist/NOTICE.txt',notices);
for(const p of products)for(const side of ['left','right'])write('dist/'+p.assets[side].file,verified(p.id+'-'+side+'.json'));
const js=read('src/viewer.js','utf8').replace('export const','const').replace(/export \{.*\};/,'')+
 '\nconst products='+JSON.stringify(products)+';\n'+read('src/app.js','utf8');
const css=read('src/style.css');
const assets={js,css};
let html=read('src/index.html','utf8');
for(const [ext,data] of Object.entries(assets)){
 const name='atlas-'+hash(data).slice(0,12)+'.'+ext;
 write('dist/'+name,data);
 html=html.replace('atlas.'+ext,name);
}
write('dist/index.html',html);
