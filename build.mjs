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
verified('shadow-manifest.json');
const products=['wuji','sharpa','flex2','shadow','optimus','neo','mimic'].map(id=>{
 const p=JSON.parse(read('src/'+id+'.json'));
 assert(p.id===id&&['active','total'].includes(p.measure)&&p.sources.every(url=>url.startsWith('https://'))&&p.dof>0);
 if(!['wuji','sharpa','shadow'].includes(id))return p;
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
const interactive=products.filter(p=>p.assets);
const covers=products.filter(p=>p.photoUrl);
const credits=['shadow-license.txt','wuji-license.txt','sharpa-license.txt','sharpa-notice.txt','Apache-2.0.txt'];
const notices='Model sources and modifications\n'+interactive.map(p=>p.model+'\n'+Object.values(p.assets).map(a=>a.url).join('\n')).join('\n')+
 '\nShadow Robot E3M5 via Google DeepMind MuJoCo Menagerie (Apache 2.0). MJCF wrist and hand extracted, OBJ meshes rescaled and quantized, forearm omitted.\nWUJI and Sharpa URDF fields extracted for forward kinematics. STL geometry simplified using meshoptimizer, vertices indexed and quantized to 0.01 mm. Viewer colors and highlighting added.\n'+
 credits.map(name=>'\n'+name+'\n'+verified(name)).join('\n');
rmSync('dist',{force:true,recursive:true});
mkdirSync('dist');
let images='';
if(process.argv.includes('--photos')){
 for(const product of covers)publishPhoto(product);
 images='\nOfficial images displayed with permission. Rights remain with the respective manufacturers. The software and model licenses do not cover these images.\n'+
  covers.map(p=>p.model+' · '+p.photo+'\n'+(p.photoCredit?p.photoCredit+' · '+p.photoSource+'\n':'')+p.photoUrl).join('\n')+'\n';
}
const fontRoot='node_modules/@fontsource-variable/inter/';
function asset(key,ext,source){
 const data=read(source);
 const file=key+'-'+hash(data).slice(0,12)+'.'+ext;
 write('dist/'+file,data);
 return file;
}
const fontName=asset('inter','woff2',fontRoot+'files/inter-latin-standard-normal.woff2');
const coverName=asset('pinch','webp','src/pinch.webp');
const meshName=asset('mesh','webp','src/mesh.webp');
const artwork='\nCover illustration and contour study · Posed Sharpa Wave W02 right hand from the model above. Original geometry, custom materials and studio lighting, rendered in Blender with a red sphere.\n';
write('dist/NOTICE.txt',notices+images+artwork+'\nInter\n'+read(fontRoot+'LICENSE')+'\nThree.js\n'+read('node_modules/three/LICENSE')+'\nmeshoptimizer\n'+read('node_modules/meshoptimizer/LICENSE.md'));
for(const name of ['three.core.min.js','three.module.min.js']){
 write('dist/'+name,read('node_modules/three/build/'+name));
}
for(const p of interactive)for(const side of ['left','right'])write('dist/'+p.assets[side].file,verified(p.id+'-'+side+'.json'));
const js=read('src/viewer.js','utf8').replace('export const','const').replace(/export \{.*\};/,'')+
 '\nconst products='+JSON.stringify(products)+';\n'+read('src/gpu.js','utf8')+'\n'+read('src/deck.js','utf8')+'\n'+read('src/profile.js','utf8')+'\n'+read('src/app.js','utf8');
const css=['style','case','profile'].map(f=>read('src/'+f+'.css','utf8')).join('\n').replace('inter.woff2',fontName);
const assets={js,css};
let html=read('src/index.html','utf8').replace('inter.woff2',fontName).replace('pinch.webp',coverName).replace('mesh.webp',meshName);
for(const [ext,data] of Object.entries(assets)){
 const name='atlas-'+hash(data).slice(0,12)+'.'+ext;
 write('dist/'+name,data);
 html=html.replace('atlas.'+ext,name);
}
write('dist/index.html',html);
