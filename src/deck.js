// A single tiled grain texture for the cloth and all foil surfaces.
function grain(){
 const tile=document.createElement('canvas');
 tile.width=tile.height=160;
 const c=tile.getContext('2d');
 const data=c.createImageData(160,160);
 let seed=723;
 for(let i=0;i<data.data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  data.data.set([seed>>>24,seed>>>24,seed>>>24,255],i);
 }
 c.putImageData(data,0,0);
 document.documentElement.style.setProperty('--grain','url('+tile.toDataURL()+')');
}
function icon(name){
 const paths={
  flip:'M8 5H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2M16 5h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2M12 3v3m0 4v4m0 4v3',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  stack:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  expand:'M14 4h6v6m0-6-6.5 6.5M10 20H4v-6m0 6 6.5-6.5',
  rotate:'M19 6v5h-5 M19 11a7.5 7.5 0 1 0-2 6'
 };
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',paths[name]);
 svg.append(path);
 return svg;
}
function block(name){
 const el=node('div','');el.className=name;return el;
}
// A model-space illustration, sampled from the actual posed hand and its lighting.
function stipple(canvas,m){
 const wuji=m.brand==='wuji';
 const q=active(m).map(j=>{
  const curl=/pinky/.test(j.name)?.62:/ring/.test(j.name)?.44:/middle/.test(j.name)?.23:.08;
  const angle=m.brand==='shadow'?(/J[123]$/.test(j.name)&&!j.name.includes('WR')?.17:0):
   /abd|_AA/.test(j.name)?0:/thumb/.test(j.name)?.27:curl;
  return Math.max(j.lower,Math.min(j.upper,angle));
 });
 const size=720,buf=surface(size,size);
 paint(buf,m,q,wuji?.29:.46,-.12,.96);
 const c=canvas.getContext('2d');
 canvas.width=canvas.height=size;
 c.translate(360,360);
 c.rotate(wuji?.48:-.42);
 const ink=blueViolet(c);
 for(let y=0;y<size;y+=11){
  for(let x=y%22?5:0;x<size;x+=11){
   const i=y*size+x;
   if(!buf.labels[i])continue;
   const v=Math.min(1,buf.rgba[i*4+1]/(wuji?142:245));
   const r=1.9+3.2*v;
   c.beginPath();
   c.arc(x-360,y-360,r,0,Math.PI*2);
   const accent=Math.abs(Math.sin(x*.008+y*.012))>.75&&Math.abs(Math.sin(i*27.19))>.89;
   c.fillStyle=accent?ink:'#dde1e8';
   c.globalAlpha=accent?.96:.09+.9*v*v;
   c.fill();
   c.strokeStyle=accent?ink:'#dce2eb';c.globalAlpha=.31;c.lineWidth=.85;c.stroke();
  }
 }
}
function blueViolet(c){
 const ink=c.createLinearGradient(-125,-220,125,220);
 ink.addColorStop(0,'#64baff');ink.addColorStop(.46,'#8681ff');ink.addColorStop(1,'#bf79ff');
 return ink;
}
// These are specification diagrams, not substitutes for product geometry.
// Each machined segment counts one DoF. Hollow segments indicate non-active motion.
function dial(p){
 const scene=block('visual dial');
 const canvas=node('canvas','');
 canvas.width=canvas.height=640;
 canvas.setAttribute('aria-hidden','true');
 const c=canvas.getContext('2d'),n=p.total??p.dof;
 c.translate(320,320);
 const step=Math.PI*2/n;
 const twist={flex2:.5,optimus:-.23,neo:.12,mimic:-.52}[p.id];
 for(let i=0;i<n;i++){
  c.save();c.rotate(i*step);
  const g=c.createLinearGradient(-64,-270,80,-160);
  const grey=35+Math.round(34*(1+Math.cos(2*i*step)));
  g.addColorStop(0,'#f4f7fc');g.addColorStop(.35,'#9ea8b7');
  g.addColorStop(.66,'rgb('+grey+','+(grey+7)+','+(grey+17)+')');g.addColorStop(1,'#202937');
  c.beginPath();
  c.arc(0,0,274,-Math.PI/2,-Math.PI/2+step*.91);
  c.lineTo(Math.sin(twist+step*.87)*176,-Math.cos(twist+step*.87)*176);
  c.arc(0,0,176,-Math.PI/2+twist+step*.87,-Math.PI/2+twist,true);
  c.closePath();
  c.fillStyle=i<p.dof?g:'#ffffff4a';
  c.fill();c.strokeStyle=i<p.dof?'#29354888':'#8894a4';c.lineWidth=1.6;c.stroke();
  c.restore();
 }
 for(let i=0;i<120;i++){
  c.rotate(Math.PI/60);c.fillStyle='#596674';c.fillRect(-1,284,2,i%5===0?14:6);
 }
 const text=block('readout');
 text.append(node('strong',p.dof),node('small',p.measure==='active'?'ACTIVE DOF':'DOF / HAND'));
 scene.append(canvas,text);
 return scene;
}
function dotDiagram(canvas,p){
 canvas.width=canvas.height=720;
 const c=canvas.getContext('2d');
 c.translate(360,360);const ink=blueViolet(c);
 const twist=p.dof*.16;
 for(let i=0;i<p.dof;i++){
  const a=i*Math.PI*2/p.dof;
  for(let j=0;j<=33;j++){
   const u=j/33,phi=a+u*twist,r=65+u*225+40*Math.sin(3*a+u*5);
   const z=Math.sin(a+u*6);
   c.fillStyle=(i*7+j*11)%17<2?ink:'#dfe4ec';
   c.globalAlpha=.57+.4*z;
   c.beginPath();
   c.arc(Math.cos(phi)*r,Math.sin(phi)*r*.82-z*44,2.2+u*2.4,0,Math.PI*2);
   c.fill();
  }
 }
}
function dofLabel(p){
 return p.measure==='active'?t('主动自由度','Active DoF'):t('单手自由度','DoF per hand');
}
// For products without cleared meshes, each disk represents a degree of freedom.
// Project a stack of elliptical slices, sorted back to front, without inventing a hand.
function drawDiagram(c,p,yaw,pitch){
 const n=p.total??p.dof;
 const tx=Math.cos(pitch),sx=Math.sin(pitch),ty=Math.cos(yaw),sy=Math.sin(yaw);
 const slices=[];
 for(let i=0;i<n;i++){
  const a=2*Math.PI*i/n, pts=[];
  for(let j=0;j<64;j++){
   const b=j/64*2*Math.PI, r=139+56*Math.cos(b);
   const x=r*Math.cos(a),y=88*Math.sin(b),z=r*Math.sin(a);
   const depth=z*ty-x*sy;
   pts.push([x*ty+z*sy,y*tx-depth*sx,depth*tx+y*sx]);
  }
  slices.push({pts,i,z:pts[0][2]});
 }
 c.clearRect(0,0,480,480);
 c.save();c.translate(240,240);c.rotate(-.38);
 for(const {pts,z,i} of slices.sort((a,b)=>a.z-b.z)){
  const g=c.createLinearGradient(pts[43][0],pts[43][1],pts[17][0],pts[17][1]);
  g.addColorStop(0,'#edf1fa');g.addColorStop(.3,'#788597');g.addColorStop(.7,'#323d4d');g.addColorStop(1,'#a4afbe');
  c.beginPath();
  for(const [x,y] of pts)c.lineTo(x,y);
  c.closePath();c.globalAlpha=.74+z/850;
  c.fillStyle=i<p.dof?g:'#172330';c.fill();
  c.lineWidth=1.7;c.strokeStyle='#e1e9f8';c.stroke();
 }
 c.restore();
}
function handImage(canvas,m,cover=false){
 const q=active(m).map(j=>{
  const f=j.name.split('_').pop().replace('J','');
  const spread=m.brand==='shadow'?{FF4:-10,MF4:-3,RF4:-4,LF4:-12}:{FF4:9,MF4:2,RF4:-4,LF4:-10};
  const pose=cover?({ ...spread,TH4:16,TH3:8,TH2:10,TH1:12,RF2:14,LF2:24,LF3:11 }[f]??0):0;
  return Math.max(j.lower,Math.min(pose/RAD,j.upper));
 });
 const target=surface(canvas.width,canvas.height);
 const image=new ImageData(target.rgba,target.w,target.h);
 const context=canvas.getContext('2d');
 return (yaw,pitch)=>{
  paint(target,m,q,yaw,pitch,1.01);
  context.putImageData(image,0,0);
 };
}
function frontImage(p,subtitle){
 if(!p.assets)return dial(p);
 const area=block('visual');
 function fallback(){
  if(p.schematic)subtitle.firstChild.textContent=t('曦诺未来 · 关节示意','Xynova · Schematic');
  const canvas=node('canvas','');
  canvas.width=canvas.height=480;
  canvas.setAttribute('aria-label',p.model);
  area.replaceChildren(canvas);
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return;
   observer.disconnect();
   assetData(p,'right').then(({model})=>handImage(canvas,model,true)(p.id==='shadow'?-.32:.38,.08))
    .catch(()=>area.textContent=t('模型未加载','Model unavailable'));
  });
  observer.observe(area);
 }
 if(p.photo){
  const img=node('img','');
  img.alt=p.model+t(' · 官方产品图',' · Official product image');
  img.decoding='async';
  if(p.id==='flex2'||p.id==='shadow')img.loading='lazy';
  img.draggable=false;img.onerror=fallback;img.src=p.photo;
  area.append(img);
 }else fallback();
 return area;
}
function serial(){
 const head=block('serial');
 head.append(node('i',''));
 return head;
}
function imprint(label,number){
 const line=node('span',label);
 line.append(node('small','Nº '+number));
 return line;
}
function reverse(p,number){
 const back=block('face reverse'),base=block('base');
 const image=node('canvas','');
 image.width=image.height=480;
 const format=p.schematic?t('关节示意','Schematic'):p.assets?(p.id==='shadow'?'MJCF':'URDF'):t('自由度示意','DoF diagram');
 image.setAttribute('aria-label',p.model+' · '+format);
 const status=block('load');
 status.setAttribute('role','status');
 const caption=block('backInfo');
 const hint=node('span',t('在此滑动换牌','Swipe here to deal'));
 hint.className='swipeHint';
 caption.append(icon('rotate'),node('span',t('拖动旋转','Drag to rotate')),hint);
 base.append(node('h2',p.name),imprint(format+'   /   '+p.dof+' '+dofLabel(p),number),caption);
 back.append(serial(),image,status,base);
 let yaw=p.assets?-.25:.12,pitch=p.assets?.08:.42,render,loading=false,raf;
 function rotate(dx,dy){
  yaw+=dx*.018;pitch=Math.max(-1.5,Math.min(1.5,pitch+dy*.014));
  cancelAnimationFrame(raf);
  if(render)raf=requestAnimationFrame(()=>render(yaw,pitch));
 }
 return {back,rotate,async load(){
  if(render||loading)return;
  loading=true;
  status.textContent=t('正在加载…','Loading…');
  try{
   if(p.assets)render=handImage(image,(await assetData(p,'right')).model);
   else render=(yaw,pitch)=>drawDiagram(image.getContext('2d'),p,yaw,pitch);
   status.textContent='';
   render(yaw,pitch);
  }catch{
   status.textContent=t('翻面重试','Flip to retry');
  }finally{loading=false}
 }};
}
let stacked=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let focusId='wuji';
function choose(id){
 focusId=id;
 const index=products.findIndex(p=>p.id===id);
 $('picker').value=id;
 products.forEach((p,i)=>{
  const item=$(p.id),active=id===p.id;
  item.classList.toggle('active',active);
  item.classList.toggle('following',i===(index+1)%products.length);
  item.classList.toggle('preceding',i===(index+products.length-1)%products.length);
  item.querySelector('.paper').inert=stacked&&!active;
 });
}
function setLayout(stack){
 stacked=stack;
 $('guide').replaceChildren(icon('flip'),stacked?t('轻点翻面 · 左右滑动换牌','Tap to flip · Swipe to switch cards'):t('轻点翻面 · 拖动旋转模型','Tap to flip · Drag to rotate'));
 document.body.classList.toggle('stacked',stacked);
 $('grid').setAttribute('aria-pressed',!stacked);
 $('stack').setAttribute('aria-pressed',stacked);
 choose(focusId);
}
function layoutControls(){
 for(const [id,label] of [['grid',t('网格','Grid')],['stack',t('叠牌','Deck')]]){
  $(id).replaceChildren(icon(id),label);
  $(id).onclick=()=>setLayout(id==='stack');
 }
 $('picker').replaceChildren(...products.map(p=>new Option(p.model,p.id)));
 $('picker').setAttribute('aria-label',t('选择卡牌','Choose a card'));
 $('picker').onchange=e=>choose(e.target.value);
 for(const [id,dir] of [['prev',-1],['next',1]]){
  $(id).setAttribute('aria-label',dir<0?t('上一张','Previous'):t('下一张','Next'));
  $(id).onclick=()=>stepCard(dir);
 }
}
function foil(surface){
 let frame;
 function move(e){
  if(reducedMotion.matches||surface.querySelector('.paper').inert||surface.querySelector('.flipped')||(stacked&&e.buttons))return;
  const rect=surface.getBoundingClientRect();
  const x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
  const y=Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height));
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   surface.style.setProperty('--x',x*100+'%');
   surface.style.setProperty('--y',y*100+'%');
   surface.style.setProperty('--rx',(0.5-y)*15+'deg');
   surface.style.setProperty('--ry',(x-.5)*18+'deg');
   surface.classList.add('lit');
  });
 }
 const rest=()=>{
  cancelAnimationFrame(frame);
  surface.classList.remove('lit');
  for(const prop of ['--x','--y','--rx','--ry'])surface.style.removeProperty(prop);
 };
 surface.onpointermove=surface.onpointerdown=move;
 surface.onpointerleave=surface.onpointercancel=rest;
 surface.onpointerup=e=>{if(e.pointerType!=='mouse')rest()};
}
// Horizontal drags on the front or the ticket stub deal cards. Only the
// model viewport captures both axes on the back. Vertical page scroll is native.
function cardGestures(space,card,p,rotate,turnOver){
 let drag=null,blockClick=false;
 function finish(e,cancelled=false){
  if(!drag||e.pointerId!==drag.pointer)return;
  const {x,y,mode}=drag;
  const dx=e.clientX-x,dy=e.clientY-y;
  drag=null;
  space.classList.remove('pulling');
  space.style.removeProperty('--pull');
  space.style.removeProperty('--lean');
  if(cancelled||Math.hypot(dx,dy)>6)blockClick=true;
  if(cancelled||mode!=='deal')return;
  if(Math.abs(dx)>Math.min(62,space.offsetWidth*.17)&&Math.abs(dx)>Math.abs(dy)*1.2){
   stepCard(dx<0?1:-1);
  }
 }
 space.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('.show'))return;
  blockClick=false;
  if(stacked&&!card.classList.contains('active'))return;
  const mode=e.target.matches('.reverse canvas')?'spin':stacked?'deal':'tap';
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,mode};
  space.setPointerCapture(e.pointerId);
 });
 space.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointer)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<6&&!blockClick)return;
  blockClick=true;
  if(drag.mode==='spin'){
   rotate(e.clientX-drag.lastX,e.clientY-drag.lastY);
  }else if(drag.mode==='deal'&&Math.abs(dx)>Math.abs(dy)){
   const d=Math.min(125,Math.max(-125,dx));
   space.classList.add('pulling');
   space.style.setProperty('--pull',d*.8+'px');
   space.style.setProperty('--lean',d*.05+'deg');
  }
  drag.lastX=e.clientX;drag.lastY=e.clientY;
 });
 space.addEventListener('pointerup',e=>finish(e));
 space.addEventListener('pointercancel',e=>finish(e,true));
 space.addEventListener('lostpointercapture',e=>finish(e,true));
 space.onclick=e=>{
  if(e.target.closest('.show')||(blockClick&&e.detail!==0))return;
  if(stacked&&p.id!==focusId){choose(p.id);return}
  turnOver();
 };
 const turn=space.querySelector('.turn');
 turn.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){
   e.preventDefault();if(!e.repeat)turnOver();
   return;
  }
  const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];
  if(delta&&turn.classList.contains('flipped')&&!e.shiftKey){
   e.preventDefault();rotate(...delta);
  }else if(stacked&&delta?.[0]){
   e.preventDefault();stepCard(Math.sign(delta[0]));
   $(focusId).querySelector('.turn').focus({preventScroll:true});
  }
 };
}
function stepCard(direction){
 const i=products.findIndex(p=>p.id===focusId);
 choose(products[(i+direction+products.length)%products.length].id);
}
function productCard(p,index,showBack){
 const card=node('article','');
 card.id=p.id;
 card.setAttribute('aria-label',p.model);
 const number=String(index+1).padStart(3,'0');
 const space=block('space'),paper=block('paper'),turn=block('turn');
 const front=block('face front'),{back,load,rotate}=reverse(p,number);
 turn.tabIndex=0;
 turn.setAttribute('role','button');
 turn.setAttribute('aria-describedby','guide');
 turn.setAttribute('aria-pressed','false');
 turn.setAttribute('aria-label',p.model+' · '+t('翻到背面','Show back'));
 const title=node('h2',p.name);
 const meta=block('meta');
 for(const [label,value] of [
  [t('版本','Edition'),t(...p.edition)],
  [dofLabel(p),p.dof+' DOF'],
  p.total?[t('总自由度','Total DoF'),p.total+' DOF']:
  p.specs.speed?[t('开合频率','Cycle rate'),p.id==='wuji'?'≥ 4 Hz':p.specs.speed]:
  p.id==='neo'?[t('防护','Rating'),'IP68']:[t('触觉','Touch'),t('五指','5 digits')]
 ]){
  const field=block('field');
  field.append(node('small',label),node('b',value));
  meta.append(field);
 }
 const base=block('base');
 const subtitle=imprint(p.maker||'DEXTEROUS HAND',number);
 base.append(title,subtitle,meta);
 front.append(serial(),frontImage(p,subtitle),base);
 back.inert=true;
 turn.append(front,back);
 paper.append(turn);
 space.append(paper);
 foil(space);
 function turnOver(){
  focusId=p.id;
  const showingBack=turn.classList.toggle('flipped');
  space.classList.remove('lit');
  if(showingBack)load();
  back.inert=!showingBack;
  front.inert=showingBack;
  turn.setAttribute('aria-pressed',String(showingBack));
  turn.setAttribute('aria-label',p.model+' · '+(showingBack?t('方向键旋转，轻点返回正面','Arrow keys rotate, tap to show front'):t('翻到背面','Show back')));
 }
 if(showBack)turnOver();
 cardGestures(space,card,p,rotate,turnOver);
 const action=node('a','');
 action.className='show';
 action.href='#'+p.id+'/details';
 action.title=t('放大查看详情','Expand details')+' · '+p.model;
 action.setAttribute('aria-label',action.title);
 action.append(icon('expand'));
 action.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();openProduct(p);
 };
 paper.append(action);
 card.append(space);
 cards.append(card);
}
