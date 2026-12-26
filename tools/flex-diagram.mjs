// Original schematic, built entirely from primitives. The right-hand software
// limits, joint IDs and 1:1 couplings are from Flex 2 manual V2.8, fig. 1-4.
// Link lengths, axes, appearance and left-hand reflection are illustrative.
import {CylinderGeometry,SphereGeometry} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function flexDiagram(side){
 const links=[{name:'base',mass:0,visual:[]}],joints=[],geometry={};
 const s=side==='right'?1:-1,rad=Math.PI/180;
 const xyz=a=>a.map(x=>x/1000);
 const frame=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>[...xyz([x,s*y,z]),rx*s,ry,rz*s];
 const flex=[0,1,0],spread=[-s,0,0],twist=[0,0,s];
 let controls=0;
 function joint(parent,name,origin,axis,min,max,passive=false){
  const child=links.push({name,visual:[],mass:0})-1;
  const j={name,type:'revolute',parent,child,origin,axis,lower:min*rad,upper:max*rad};
  if(passive)j.follows=controls-1;
  else controls++;
  joints.push(j);
  return child;
 }
 function shape(link,material,at,kind,dims,build){
  const key='diagram-'+kind+'-'+dims.join('-');
  if(!geometry[key]){
   const mesh=build(),points=mesh.attributes.position;
   const pos=[],idx=[],ids=new Map();
   const order=mesh.index?.array??Array.from({length:points.count},(_,i)=>i);
   for(const i of order){
    const vertex=[points.getX(i),points.getY(i),points.getZ(i)].map(x=>Math.round(x*100));
    const id=vertex.join(',');
    if(!ids.has(id)){ids.set(id,pos.length/3);pos.push(...vertex)}
    idx.push(ids.get(id));
   }
   const encode=a=>Buffer.from(a.buffer).toString('base64');
   geometry[key]=[encode(new Int16Array(pos)),encode(new Uint16Array(idx))];
  }
  links[link].visual.push([key,at,[1,1,1],material]);
 }
 function box(link,mat,at,x,y,z,bevel=2){
  shape(link,mat,at,'box',[x,y,z,bevel],()=>new RoundedBoxGeometry(x,y,z,1,bevel));
 }
 function axle(link,mat,at,r,h){
  shape(link,mat,at,'pin',[r,h],()=>new CylinderGeometry(r,r,h,24));
 }
 function bearing(link,r){
  axle(link,'graphite',frame(),r,2*r+1);
  axle(link,'silver',frame(),r*.68,2*r+2);
  axle(link,'graphite',frame(),r*.28,2*r+2.5);
 }
 function segment(link,len,width,tip=false){
  const r=width*.43;
  bearing(link,r);
  box(link,'silver',frame(0,0,len*.5),width,width*.93,len-r*.45,3);
  box(link,'graphite',frame(width*.41,0,len*.56),width*.3,width*.66,len*.52,1.6);
  if(tip)shape(link,'graphite',frame(0,0,len-2),'cap',[width],()=>new SphereGeometry(width*.48,16,10));
 }
 axle(0,'graphite',frame(0,0,-11,Math.PI/2),18,9);
 axle(0,'silver',frame(0,0,-15,Math.PI/2),18.5,2);
 const wrist=joint(0,'WR1',frame(),flex,-65,45);
 bearing(wrist,10);
 const palm=joint(wrist,'WR2',frame(0,0,8),spread,-35,35);
 axle(palm,'graphite',frame(0,0,8,0,0,Math.PI/2),10,28);
 box(palm,'graphite',frame(0,1,37),23,60,55,6);
 box(palm,'silver',frame(0,6,60),23,60,27,5);
 for(const sign of [-1,1]){
  box(palm,'silver',frame(sign*11,1,36),4,51,47,2);
  box(palm,'graphite',frame(sign*13,2,37),3,38,34,1.4);
  for(const y of [-13,-4,5,14])box(palm,'silver',frame(sign*15,y,37),1.4,2,22,.5);
 }
 // PIP drives the corresponding distal joint. No DIP control is exposed.
 for(const [finger,y,z,a,b,c] of [['FF',28,76,37,23,18],['MF',9,80,40,26,19],['RF',-10,76,38,24,18],['LF',-29,66,31,19,16]]){
  let root=palm;
  if(finger==='LF'){
   root=joint(palm,'LF5',frame(0,-26,29),twist,2,25);
   box(root,'graphite',frame(0,-3,18),20,17,37,4);
  }
  const lateral=joint(root,finger+4,root===palm?frame(0,y,z):frame(0,-3,37),spread,-18,18);
  axle(lateral,'graphite',frame(0,0,-2,0,0,Math.PI/2),7,18);
  const mcp=joint(lateral,finger+3,frame(0,0,5),flex,0,90);
  segment(mcp,a,15);
  const pip=joint(mcp,finger+2,frame(0,0,a),flex,0,90);
  segment(pip,b,14);
  const dip=joint(pip,finger+1,frame(0,0,b),flex,0,90,true);
  segment(dip,c,13,true);
 }
 const opp=joint(palm,'TH4',frame(3,26,22),[0,0,-s],2,95);
 axle(opp,'graphite',frame(0,2,0,Math.PI/2),11,14);
 const cmc=joint(opp,'TH3',frame(0,5,4,-.97),flex,0,60);
 segment(cmc,27,18);
 const thumb=joint(cmc,'TH2',frame(0,0,27),flex,0,80);
 segment(thumb,23,16);
 segment(joint(thumb,'TH1',frame(0,0,23),flex,0,80),18,15,true);
 return {model:{brand:'flex2',side,links,joints,schematic:true},geometry};
}
