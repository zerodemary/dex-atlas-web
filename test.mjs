import {readFileSync as read,readdirSync as list} from 'node:fs';
import assert from 'node:assert/strict';
import {GEOMETRY,active,paint,surface} from './src/viewer.js';
const files=list('dist');
const page=read('dist/index.html','utf8');
assert.equal(files.length,8);
for(const ext of ['css','js']){
 const f=files.find(x=>x.endsWith('.'+ext));
 assert(f&&page.includes(f));
 assert(!read('dist/'+f,'utf8').includes('data:image'));
}
const licenses=read('dist/NOTICE.txt','utf8');
for(const id of ['wuji','sharpa'])for(const side of ['left','right']){
 const file=files.find(x=>x.startsWith(id+'-'+side+'-'));
 const {model,geometry}=JSON.parse(read('dist/'+file));
 const product=JSON.parse(read('src/'+id+'.json'));
 assert.equal(model.brand,id);
 assert.equal(model.side,side);
 assert(licenses.includes(model.url));
 assert.equal(model.links.length,id==='wuji'?26:33);
 assert.equal(model.meshCount,id==='wuji'?26:22);
 assert.equal(active(model).length,product.dof);
 for(const link of model.links)for(const [key] of link.visual)assert(geometry[key]);
 Object.assign(GEOMETRY,geometry);
 const q=active(model).map(j=>Math.max(0,j.lower));
 const target=surface(180,160);
 paint(target,model,q);
 assert(target.labels.filter(Boolean).length>1200);
 const before=target.rgba.slice();
 q[0]=active(model)[0].upper;
 paint(target,model,q);
 assert.notDeepEqual(target.rgba,before);
 console.log(id,side,'OK');
}
