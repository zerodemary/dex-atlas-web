import {publishPhoto} from './tools/photos.mjs';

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
  const file=id+'-'+side+'-'+hash(bytes).slice(0,12)+'.json';
  p.assets[side]={file,url:model.url};
 }
 return p;
});
const credits=['wuji-license.txt','sharpa-license.txt','sharpa-notice.txt','Apache-2.0.txt'];
const notices='Model sources and modifications\n'+products.map(p=>p.model+'\n'+Object.values(p.assets).map(a=>a.url).join('\n')).join('\n')+
 '\nURDF fields extracted for forward kinematics. STL geometry simplified using meshoptimizer, vertices indexed and quantized to 0.01 mm. Viewer colors and highlighting added.\n'+
 credits.map(name=>'\n'+name+'\n'+verified(name)).join('\n');
rmSync('dist',{force:true,recursive:true});
mkdirSync('dist');
let images='';
if(process.argv.includes('--photos')){
 for(const product of products)publishPhoto(product);
 images='\nOfficial images displayed with permission. Rights remain with the respective manufacturers. The software and model licenses do not cover these images.\n'+
  products.map(p=>p.model+' · '+p.photo+'\n'+p.photoUrl).join('\n')+'\n';
}
write('dist/NOTICE.txt',notices+images+'\nThree.js\n'+read('node_modules/three/LICENSE')+'\nmeshoptimizer\n'+read('node_modules/meshoptimizer/LICENSE.md'));
for(const name of ['three.core.min.js','three.module.min.js']){
 write('dist/'+name,read('node_modules/three/build/'+name));
}
for(const p of products)for(const side of ['left','right'])write('dist/'+p.assets[side].file,verified(p.id+'-'+side+'.json'));
const js=read('src/viewer.js','utf8').replace('export const','const').replace(/export \{.*\};/,'')+
 '\nconst products='+JSON.stringify(products)+';\n'+read('src/gpu.js','utf8')+'\n'+read('src/deck.js','utf8')+'\n'+read('src/app.js','utf8');
const css=read('src/style.css');
const assets={js,css};
let html=read('src/index.html','utf8');
for(const [ext,data] of Object.entries(assets)){
 const name='atlas-'+hash(data).slice(0,12)+'.'+ext;
 write('dist/'+name,data);
 html=html.replace('atlas.'+ext,name);
}
write('dist/index.html',html);
