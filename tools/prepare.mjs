import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {posix} from 'node:path';
import assert from 'node:assert/strict';

import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;
const root=process.env.MODEL_ROOT||'.cache';
const manifest=JSON.parse(readFileSync('models/manifest.json'));
const pins={
 sharpa:{commit:'8007f8aba499373bf6cae0e5c2d8fd10148cae36',LICENSE:'9f25be800f19b4aee922e2517c918fe8d204f074',NOTICE:'b6a83f58ba4d6719abfa89cde0d981fd54dd40ec'},
 wuji:{commit:'21af8a041ede95e8e8c9993db85a2dd7c4646e72',LICENSE:'c44c4a02271b42bf45f454a127aadca8f0d8214a'}
};
function checked(brand,path,sha){
 const bytes=readFileSync(root+'/'+brand+'/'+path);
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(blob,sha,path);
 return bytes;
}

// Compact binary STL for the offline viewer. Keep the original meshes untouched.
function indexed(bytes){
 const count=bytes.readUInt32LE(80);
 assert.equal(bytes.length,84+50*count);
 const ids=new Map(), points=[], triangles=[];
 for(let i=0;i<count;i++){
  const face=[];
  for(let j=0;j<3;j++){
   const at=96+50*i+12*j;
   const xyz=[0,4,8].map(k=>Math.round(bytes.readFloatLE(at+k)*1e5));
   const key=xyz.join(',');
   if(!ids.has(key)){
    assert(xyz.every(x=>x>=-32768&&x<=32767));
    ids.set(key,ids.size);
    points.push(...xyz);
   }
   face.push(ids.get(key));
  }
  if(new Set(face).size===3) triangles.push(...face);
 }
 const target=3*Math.min(triangles.length/3,Math.max(200,Math.floor(triangles.length/24)));
 const [indices]=MeshoptSimplifier.simplify(Uint32Array.from(triangles),Float32Array.from(points),3,target,.003);
 const [remap,n]=MeshoptSimplifier.compactMesh(indices);
 assert(n<=65536&&indices.length);
 const compact=new Int16Array(n*3);
 for(let i=0;i<remap.length;i++)if(remap[i]<n)compact.set(points.slice(i*3,i*3+3),remap[i]*3);
 return [compact,indices].map(values=>{
  const buf=Buffer.alloc(values.length*2);
  values.forEach((x,i)=>buf.writeUInt16LE(x&65535,i*2));
  return buf.toString('base64');
 });
}

// Only the three pinned URDFs, with no nested same-name elements or scaled meshes.
const blocks=(xml,tag)=>[...xml.matchAll(new RegExp('<'+tag+'\\b[^>]*>[\\s\\S]*?</'+tag+'>','g'))].map(m=>m[0]);
const tagOf=(xml,tag)=>xml.match(new RegExp('<'+tag+'\\b[^>]*>'))?.[0]||'';
const attr=(tag,key)=>tag.match(new RegExp('\\b'+key+'="([^"]+)"'))?.[1];
function vec(tag,key){
 const v=(attr(tag,key)||'0 0 0').trim().split(/\s+/).map(Number);
 assert(v.length===3&&v.every(Number.isFinite));
 return v;
}
function origin(xml){
 const tag=tagOf(xml,'origin');
 return [...vec(tag,'xyz'),...vec(tag,'rpy')];
}
function parse(brand,side,geometry){
 const {files,repo,commit}=manifest[brand];
 const path=brand==='sharpa'?'d01/ha2.0/d01-s-w02/urdf/D01S-W02-T5-WF-FTX-01.urdf':`hand2/hand2_3/body/urdf/${side}.urdf`;
 const xml=checked(brand,path,files[path]).toString().replace(/<!--[\s\S]*?-->/g,'');
 const linkXml=blocks(xml.replace(/<link\s+name="([^"]+)"\s*\/>/g,'<link name="$1"></link>'),'link');
 const rootName=brand==='sharpa'?side+'_hand_C_MC':side[0]+'_mount';
 const included=new Set([rootName]),jointXml=[];
 // Pinned files are parent-first. Stop at the hand root, excluding D01 wrist and arm.
 for(const j of blocks(xml,'joint')){
  if(!included.has(attr(tagOf(j,'parent'),'link')))continue;
  included.add(attr(tagOf(j,'child'),'link'));
  jointXml.push(j);
 }
 const meshes=new Set();
 const links=linkXml.filter(l=>included.has(attr(tagOf(l,'link'),'name'))).map(link=>{
  const name=attr(tagOf(link,'link'),'name');
  const mass=tagOf(link,'mass')?Number(attr(tagOf(link,'mass'),'value')):null;
  assert(name&&(mass===null||Number.isFinite(mass)));
  const visual=[];
  for(const part of blocks(link,'visual')){
   const mesh=tagOf(part,'mesh'), uri=attr(mesh,'filename');
   const file=posix.join(posix.dirname(path),uri);
   const key=files[file]||manifest[brand].lfs?.[file]?.hash;
   assert(key&&!attr(mesh,'scale'),uri);
   meshes.add(file);
   geometry[key]??=indexed(readFileSync(root+'/'+brand+'/'+file));
   visual.push([key,origin(part),[1,1,1],file.split('/').pop()]);
  }
  return {name,mass,visual};
 });
 const names=links.map(l=>l.name);
 const joints=jointXml.map(xml=>{
  const tag=tagOf(xml,'joint'), type=attr(tag,'type');
  const index=k=>names.indexOf(attr(tagOf(xml,k),'link'));
  const j={name:attr(tag,'name'),type,parent:index('parent'),child:index('child'),origin:origin(xml)};
  if(type==='revolute'){
   const limit=tagOf(xml,'limit');
   j.axis=vec(tagOf(xml,'axis'),'xyz');
   j.lower=Number(attr(limit,'lower'));
   j.upper=Number(attr(limit,'upper'));
   assert(j.lower<j.upper&&Math.abs(Math.hypot(...j.axis)-1)<1e-4);
  }else assert.equal(type,'fixed');
  return j;
 });
 const seen=new Set([0]);
 for(const j of joints){
  assert(seen.has(j.parent)&&j.child>=0&&!seen.has(j.child),j.name);
  seen.add(j.child);
 }
 assert.equal(seen.size,links.length);
 assert.equal(joints.filter(j=>j.type==='revolute').length,brand==='wuji'?20:21);
 assert.equal(names[0],rootName);
 assert.equal(links.length,brand==='wuji'?33:32);
 assert.equal(meshes.size,brand==='wuji'?27:37);
 return {side,brand,links,joints,meshCount:meshes.size,url:`https://github.com/${repo}/blob/${commit}/${path}`};
}
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
for(const [brand,pin] of Object.entries(pins)){
 const {commit,files,repo}=manifest[brand];
 assert.equal(commit,pin.commit);
 for(const [file,sha] of Object.entries(files)){
  assert(!file.includes('..')&&!file.startsWith('/'));
  if(!existsSync(root+'/'+brand+'/'+file)){
   const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+file);
   assert(res.ok,file);
   mkdirSync(posix.dirname(root+'/'+brand+'/'+file),{recursive:true});
   writeFileSync(root+'/'+brand+'/'+file,new Uint8Array(await res.arrayBuffer()));
  }
  checked(brand,file,sha);
 }
 for(const [file,{hash,size}] of Object.entries(manifest[brand].lfs||{})){
  assert(!file.includes('..')&&!file.startsWith('/'));
  const local=root+'/'+brand+'/'+file;
  if(!existsSync(local)){
   const res=await fetch('https://media.githubusercontent.com/media/'+repo+'/'+commit+'/'+file);
   assert(res.ok,file);
   mkdirSync(posix.dirname(local),{recursive:true});
   writeFileSync(local,new Uint8Array(await res.arrayBuffer()));
  }
  const bytes=readFileSync(local);
  assert.equal(bytes.length,size);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,file);
 }
 for(const side of ['right','left']){
  const geometry={};
  const model=parse(brand,side,geometry);
  writeFileSync('models/'+brand+'-'+side+'.json',JSON.stringify({model,geometry}));
 }
}
