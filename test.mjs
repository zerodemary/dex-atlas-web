import {readFileSync as read,readdirSync as list} from 'node:fs';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {GEOMETRY,active,paint,surface} from './src/viewer.js';
const files=list('dist');
const page=read('dist/index.html','utf8');
const photos=process.argv.includes('--photos');
assert.equal(files.length,photos?12:10);
for(const ext of ['css','js']){
 const f=files.find(x=>x.startsWith('atlas-')&&x.endsWith('.'+ext));
 assert(f&&page.includes(f));
 assert(!read('dist/'+f,'utf8').includes('data:image'));
}
const licenses=read('dist/NOTICE.txt','utf8');
const bundle=read('dist/'+files.find(f=>/^atlas-.*[.]js$/.test(f)),'utf8');
new Script(bundle,{filename:'atlas.js'});
for(const [id,ext] of [['wuji','webp'],['sharpa','png']]){
 const file=files.find(f=>f.startsWith(id+'-')&&f.endsWith('.'+ext));
 assert.equal(Boolean(file),photos);
 if(photos){
  assert(licenses.includes(file)&&bundle.includes(file));
  assert(licenses.includes(JSON.parse(read('src/'+id+'.json')).photoUrl));
 }
}
for(const name of ['three.core.min.js','three.module.min.js']){
 assert.deepEqual(read('dist/'+name),read('node_modules/three/build/'+name));
}
assert(licenses.includes('Three.js')&&licenses.includes('meshoptimizer'));
for(const id of ['wuji','sharpa'])for(const side of ['left','right']){
 const file=files.find(x=>x.startsWith(id+'-'+side+'-'));
 const {model,geometry}=JSON.parse(read('dist/'+file));
 const product=JSON.parse(read('src/'+id+'.json'));
 assert.equal(model.brand,id);
 assert.equal(model.side,side);
 assert(model.url.includes(id==="wuji"?"/hand2/hand2_3/body/":"/d01-s-w02/"));
 assert.equal(active(model).length,id==="wuji"?20:21);
 assert.equal(model.links[0].name,id==="wuji"?side[0]+"_mount":side+"_hand_C_MC");
 assert(licenses.includes(model.url));
 assert.equal(model.links.length,id==='wuji'?33:32);
 assert.equal(model.meshCount,id==='wuji'?27:37);
 assert.equal(active(model).length,product.dof);
 for(const link of model.links)for(const [key] of link.visual)assert(geometry[key]);
 Object.assign(GEOMETRY,geometry);
 const q=active(model).map(j=>Math.max(0,j.lower));
 const target=surface(180,160);
 paint(target,model,q);
 assert(target.labels.filter(Boolean).length>1200);
 for(const y of [0,target.h-1]){
  assert(!target.labels.slice(y*target.w,(y+1)*target.w).some(Boolean));
 }
 const before=target.rgba.slice();
 q[0]=active(model)[0].upper;
 paint(target,model,q);
 assert.notDeepEqual(target.rgba,before);
 console.log(id,side,'OK');
}
