import {readFileSync as read,readdirSync as list} from 'node:fs';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {GEOMETRY,active,paint,surface,fk} from './src/viewer.js';
const files=list('dist');
const page=read('dist/index.html','utf8');
const photos=process.argv.includes('--photos');
assert.equal(files.length,photos?18:14);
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
for(const [id,ext] of [['wuji','webp'],['sharpa','png'],['flex2','png'],['shadow','png']]){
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

// A separate schematic dataset, with four passive joints coupled to their PIP.
assert(licenses.includes('Flex 2: original Dex Atlas joint diagram'));
for(const side of ['left','right']){
 const file=files.find(x=>x.startsWith('flex2-'+side+'-'));
 const {model,geometry}=JSON.parse(read('dist/'+file));
 assert(model.schematic&&model.side===side&&bundle.includes(file));
 Object.assign(GEOMETRY,geometry);
 assert.equal(model.joints.length,23);
 const inputs=active(model);
 assert.equal(inputs.length,19);
 const q=inputs.map(j=>Math.max(0,j.lower));
 const fixed=fk(model,q);
 for(const j of model.joints.filter(j=>j.follows!==undefined)){
  assert.equal(inputs[j.follows].name,j.name.slice(0,2)+'2');
  const moved=q.slice();
  moved[j.follows]=.4;
  const transforms=fk(model,moved);
  const dot=[2,6,10].reduce((sum,k)=>sum+transforms[j.child][k]*fixed[j.child][k],0);
  assert(Math.abs(Math.acos(dot)-.8)<1e-6);
 }
 const target=paint(surface(240,240),model,q);
 assert(target.labels.filter(Boolean).length>2000);
 console.log('flex2',side,'OK');
}
