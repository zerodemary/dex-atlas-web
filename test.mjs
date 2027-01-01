import {readFileSync as read,readdirSync as list} from 'node:fs';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {GEOMETRY,pinchAngles,active,paint,surface} from './src/viewer.js';
const files=list('dist');
const page=read('dist/index.html','utf8');
const photos=process.argv.includes('--photos');
assert.equal(files.length,photos?22:15);
for(const ext of ['css','js']){
 const f=files.find(x=>x.startsWith('atlas-')&&x.endsWith('.'+ext));
 assert(f&&page.includes(f));
 assert(!read('dist/'+f,'utf8').includes('data:image'));
}
const licenses=read('dist/NOTICE.txt','utf8');
const bundle=read('dist/'+files.find(f=>/^atlas-.*[.]js$/.test(f)),'utf8');
assert(page.includes('Dex Atlas')&&!/Deft Atlas/i.test(page+bundle));
assert(!bundle.includes('原图'));
assert(!/id="(specs|compare|table)"|规格对比|Manufacturer specifications/.test(page+bundle));
for(const id of ['catalog','product','dots','facts','viewer','credits'])assert(page.includes('id="'+id+'"'));
assert(bundle.includes('function showRoute(')&&bundle.includes('function openProduct('));
for(const [id,dof,measure] of [['wuji',20,'active'],['sharpa',21,'active'],['flex2',19,'active'],['optimus',11,'total'],['neo',22,'total'],['shadow',20,'active'],['mimic',15,'active']]){
 const p=JSON.parse(read('src/'+id+'.json'));
 assert(p.details.length>0);
 for(const row of p.details){
  assert([3,4].includes(row.length)&&row.every(x=>typeof x==='string'&&x.trim()));
  assert(row.every(x=>bundle.includes(x)));
 }
 assert.equal(p.measure,measure);
 assert.equal(p.dof,dof);
 assert(bundle.includes(p.model)&&p.sources.every(url=>bundle.includes(url)));
}
new Script(bundle,{filename:'atlas.js'});
for(const [id,ext] of [['wuji','webp'],['sharpa','png'],['flex2','png'],['shadow','png'],['optimus','jpg'],['neo','jpg'],['mimic','png']]){
 const file=files.find(f=>f.startsWith(id+'-')&&f.endsWith('.'+ext));
 const p=JSON.parse(read('src/'+id+'.json'));
 assert.equal(Boolean(file),photos);
 if(file){
  assert(licenses.includes(file)&&bundle.includes(file));
  assert(licenses.includes(p.photoUrl));
  if(p.photoSource)assert(licenses.includes(p.photoSource)&&licenses.includes(p.photoCredit));
  const bytes=read('dist/'+file);
  if(ext==='jpg'){
   assert.equal(bytes.readUInt16BE(0),0xffd8);
   assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
  }
 }
}
for(const name of ['three.core.min.js','three.module.min.js']){
 assert.deepEqual(read('dist/'+name),read('node_modules/three/build/'+name));
}
const cover=files.find(f=>/^pinch-.*[.]webp$/.test(f));
const font=files.find(f=>/^inter-.*[.]woff2$/.test(f));
const mesh=files.find(f=>/^mesh-.*[.]webp$/.test(f));
assert(page.includes(cover)&&page.includes(font)&&page.includes(mesh));
assert.deepEqual(read('dist/'+mesh),read('src/mesh.webp'));
assert.deepEqual(read('dist/'+cover),read('src/pinch.webp'));
assert(licenses.includes('Inter Project Authors')&&licenses.includes('Cover illustration'));
assert(licenses.includes('Three.js')&&licenses.includes('meshoptimizer'));
for(const id of ['wuji','sharpa','shadow'])for(const side of ['left','right']){
 const file=files.find(x=>x.startsWith(id+'-'+side+'-'));
 const {model,geometry}=JSON.parse(read('dist/'+file));
 const product=JSON.parse(read('src/'+id+'.json'));
 assert.equal(model.brand,id);
 assert.equal(model.side,side);
 assert(model.url.includes(id==="shadow"?"/shadow_hand/":id==="wuji"?"/hand2/hand2_3/body/":"/d01-s-w02/"));
 assert.equal(active(model).length,id==="shadow"?24:id==="wuji"?20:21);
 assert.equal(model.links[0].name,id==="shadow"?"wrist_origin":id==="wuji"?side[0]+"_mount":side+"_hand_C_MC");
 assert(licenses.includes(model.url));
 assert.equal(model.links.length,id==='shadow'?25:id==='wuji'?33:32);
 assert.equal(model.meshCount,id==='shadow'?10:id==='wuji'?27:37);
 assert.equal(active(model).length,product.total??product.dof);
 for(const link of model.links)for(const [key] of link.visual)assert(geometry[key]);
 Object.assign(GEOMETRY,geometry);
 if(id==='sharpa'&&side==='right'){
  assert.equal(pinchAngles.length,active(model).length);
  active(model).forEach(({lower,upper},i)=>assert(pinchAngles[i]>=lower&&pinchAngles[i]<=upper));
  const cover=paint(surface(240,200),model,pinchAngles,0,0,.92,-1,true,true,true);
  assert(cover.rgba.filter((r,i)=>i%4===0&&r>100&&r>cover.rgba[i+1]*1.6).length>500);
 }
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
assert(page.includes('class="brand" href="#">Dex Atlas</a>'));
assert(!/schematic|drawDiagram|dotDiagram|关节示意|自由度示意/.test(bundle));
assert.deepEqual(files.filter(f=>f.endsWith('.json')).map(f=>f.split('-').slice(0,2).join('-')).sort(),
 ['shadow-left','shadow-right','sharpa-left','sharpa-right','wuji-left','wuji-right']);
