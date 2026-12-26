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
  cube:'m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5M12 12v10',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  stack:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  specs:'M4 5h16v14H4z M4 10h16M10 10v9',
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
   c.fillStyle=ink;
   c.globalAlpha=.15+.85*v;
   c.fill();
   c.strokeStyle=ink;c.globalAlpha=.55;c.lineWidth=.85;c.stroke();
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
 c.translate(360,360);c.fillStyle=blueViolet(c);
 const twist=p.dof*.16;
 for(let i=0;i<p.dof;i++){
  const a=i*Math.PI*2/p.dof;
  for(let j=0;j<=33;j++){
   const u=j/33,phi=a+u*twist,r=65+u*225+40*Math.sin(3*a+u*5);
   const z=Math.sin(a+u*6);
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
function reverse(p,number){
 const back=block('face reverse');
 const head=block('serial');
 head.append(node('b',p.model),node('span',number));
 const image=node('canvas','');
 image.setAttribute('role','img');
 image.setAttribute('aria-label',p.model+(p.assets?t(' 右手模型点阵图',' right-hand halftone'):t(' 自由度点阵示意',' DoF diagram')));
 const status=node('span','');
 status.className='dotStatus';
 status.setAttribute('role','status');
 const caption=block('caption');
 caption.append(node('strong',p.dof+' '+dofLabel(p)),node('span',t(...p.feature)));
 const mark=block('mark');
 mark.append(node('b','Dex Atlas'),node('span',p.assets?({wuji:'URDF / 2.3',sharpa:'URDF / W02',shadow:'MJCF / E3M5'})[p.id]:t('自由度示意','DOF DIAGRAM')));
 back.append(head,image,status,caption,mark);
 let loaded=false;
 return {back,async load(){
  if(loaded)return;
  loaded=true;
  status.textContent=t('正在加载…','Loading…');
  try{
   if(p.assets)stipple(image,(await assetData(p,'right')).model);
   else dotDiagram(image,p);
   status.textContent='';
  }catch{loaded=false;status.textContent=t('翻面重试','Flip to retry')}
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
  item.querySelector('.tools').inert=stacked&&!active;
 });
}
function setLayout(stack){
 stacked=stack;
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
  $(id).onclick=()=>choose(products[(products.findIndex(p=>p.id===focusId)+dir+products.length)%products.length].id);
 }
}
function foil(surface){
 let frame;
 function move(e){
  if(reducedMotion.matches||surface.querySelector('.paper').inert)return;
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
function productCard(p,index){
 const card=node('article','');
 card.id=p.id;
 card.setAttribute('aria-label',p.model);
 const number=String(index+1).padStart(3,'0');
 const space=block('space'),paper=block('paper'),turn=block('turn');
 const front=block('face front'),{back,load}=reverse(p,number);
 const head=block('serial');
 head.append(node('i',''),node('span','Nº '+number));
 const band=block('band');
 const scene=p.assets?visual(p,band):dial(p);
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
 base.append(title,node('span',p.maker||'DEXTEROUS HAND'),meta);
 front.append(head,block('engraving'),scene,band,base);
 back.inert=true;
 turn.append(front,back);
 paper.append(turn);
 space.append(paper);
 foil(space);
 const tools=block('tools');
 const flip=node('button','');
 flip.className='flip';
 const flipLabel=node('span',t('翻面','Flip'));
 flip.append(icon('flip'),flipLabel);
 flip.setAttribute('aria-pressed','false');
 function turnOver(){
  focusId=p.id;
  const showingBack=turn.classList.toggle('flipped');
  if(showingBack)load();
  back.inert=!showingBack;
  front.inert=showingBack;
  flip.setAttribute('aria-pressed',String(showingBack));
  flipLabel.textContent=showingBack?t('正面','Front'):t('翻面','Flip');
 }
 flip.onclick=turnOver;
 let start;
 space.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
 space.onclick=e=>{
  if(stacked&&p.id!==focusId){choose(p.id);return}
  if(e.target.closest('button')||!start)return;
  focusId=p.id;
  if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<7)turnOver();
 };
 const action=node('button','');
 action.className='show';
 if(p.assets){
  action.append(icon('cube'),t('3D 模型','3D model'));
  action.onclick=()=>go(p.id,'right');
 }else{
  action.append(icon('specs'),t('规格','Specs'));
  action.onclick=()=>{
   choose(p.id);
   const table=$('table'),th=table.querySelectorAll('thead th')[index+1];
   table.scrollLeft=th.offsetLeft-table.querySelector('th').offsetWidth;
   table.querySelectorAll('tr').forEach(row=>Array.from(row.cells).forEach((cell,i)=>cell.classList.toggle('highlight',i===index+1)));
   $('specs').scrollIntoView({block:'start'});
  };
 }
 action.setAttribute('aria-label',p.name+' '+action.textContent);
 tools.append(flip,action);
 card.append(space,tools);
 cards.append(card);
}
