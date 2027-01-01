// Render textures once. The background uses soft clouds at two scales.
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
 const root=document.documentElement.style;
 root.setProperty('--grain','url('+tile.toDataURL()+')');
 const mist=document.createElement('canvas');
 mist.width=mist.height=192;
 const m=mist.getContext('2d');
 m.imageSmoothingQuality='high';
 for(const size of [6,16]){
  m.drawImage(tile,0,0,size,size,0,0,192,192);
  m.globalAlpha=.28;
 }
 root.setProperty('--mist','url('+mist.toDataURL()+')');
}
function icon(name){
 const paths={
  flip:'M8 5H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2M16 5h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2M12 3v3m0 4v4m0 4v3',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  stack:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  next:'M5 12h14m-6-6 6 6-6 6'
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
function dofLabel(p){
 return p.measure==='active'?t('主动自由度','Active DoF'):t('单手自由度','DoF per hand');
}
function handImage(canvas,m){
 const q=active(m).map(j=>{
  const f=j.name.split('_').pop().replace('J','');
  const spread={FF4:-10,MF4:-3,RF4:-4,LF4:-12};
  const pose={...spread,TH4:16,TH3:8,TH2:10,TH1:12,RF2:14,LF2:24,LF3:11}[f]??0;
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
function frontImage(p){
 const area=block('visual');
 function fallback(){
  if(!p.assets){area.replaceChildren();return}
  const canvas=node('canvas','');
  canvas.width=canvas.height=480;
  canvas.setAttribute('aria-label',p.model);
  area.replaceChildren(canvas);
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return;
   observer.disconnect();
   assetData(p,'right').then(({model})=>handImage(canvas,model)(p.id==='shadow'?-.32:.38,.08))
    .catch(()=>area.replaceChildren());
  });
  observer.observe(area);
 }
 if(p.photo){
  const img=node('img','');
  img.alt=p.model+t(' · 官方产品图',' · Official product image');
  img.decoding='async';
  if(!['wuji','sharpa'].includes(p.id))img.fetchPriority='low';
  img.draggable=false;img.onerror=fallback;img.src=p.photo;
  area.append(img);
 }else fallback();
 return area;
}
// Keep the maker and model separate so each label reads once.
const labelsById={
 wuji:['WUJI','Hand 2'],
 sharpa:['Sharpa','Wave W02'],
 flex2:['Xynova','Flex 2'],
 shadow:['Shadow Robot','Dexterous Hand'],
 optimus:['Tesla','Optimus Gen\u00a02'],
 neo:['1X','NEO'],
 mimic:['mimic','Hand M1']
};
function highlights(p){
 const rows=[[dofLabel(p),String(p.dof)]];
 if(p.total)rows.push([t('总自由度','Total DoF'),String(p.total)]);
 const add=(label,value)=>rows.push([label,value]);
 if(p.specs.speed)add(t('开合频率','Cycle rate'),specValue(p,'speed').split(/[（(]/)[0].trim());
 if(p.specs.force)add(t('指尖峰值力','Peak force'),p.specs.force);
 if(p.specs.voltage)add(t('电压','Supply'),p.specs.voltage);
 if(p.specs.mass&&!Array.isArray(p.specs.mass))add(t('重量','Mass'),p.specs.mass);
 if(p.specs.host)add(t('主机频率','Host rate'),p.specs.host);
 if(p.specs.interface&&!Array.isArray(p.specs.interface))add(t('通信','Interface'),p.specs.interface);
 if(p.specs.backlash)add(t('关节回差','Backlash'),p.specs.backlash);
 if(p.id==='neo'){
  add(t('手部速度','Hand speed'),p.specs.linearSpeed);
  add(t('手部防护','Protection'),'IP68');
 }
 if(p.id==='optimus'){
  add(t('版本','Version'),p.edition[0]);
  add(t('触觉','Touch'),t('五指','5 digits'));
 }
 return rows.slice(0,4);
}
function reverse(p){
 const back=block('face reverse');
 const specs=block('specLabel');
 const rows=highlights(p);
 specs.append(node('h2',p.name));
 for(const [key,value] of rows){
  const row=block('specRow');
  row.append(node('span',key),node('b',value));
  specs.append(row);
 }
 const contacts=block('contacts');
 contacts.setAttribute('aria-hidden','true');
 for(let i=0;i<10;i++)contacts.append(node('i',''));
 back.append(specs,contacts);
 return {back,summary:rows.map(r=>r.join(' ')).join(', ')};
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
 $('guide').replaceChildren(icon('flip'),stacked?t('轻点翻面 · 左右滑动换卡','Tap to flip · Swipe to switch'):t('轻点卡带，翻看参数','Tap to see specs'));
 document.body.classList.toggle('stacked',stacked);
 $('grid').setAttribute('aria-pressed',!stacked);
 $('stack').setAttribute('aria-pressed',stacked);
 choose(focusId);
}
function layoutControls(){
 for(const [id,label] of [['grid',t('卡槽','Case')],['stack',t('叠放','Stack')]]){
  $(id).replaceChildren(icon(id),label);
  $(id).onclick=()=>setLayout(id==='stack');
 }
 $('picker').replaceChildren(...products.map(p=>new Option(p.model,p.id)));
 $('picker').setAttribute('aria-label',t('选择卡带','Choose a cartridge'));
 $('picker').onchange=e=>choose(e.target.value);
 for(const [id,dir] of [['prev',-1],['next',1]]){
  $(id).setAttribute('aria-label',dir<0?t('上一张','Previous'):t('下一张','Next'));
  $(id).replaceChildren(icon('next'));
  $(id).onclick=()=>stepCard(dir);
 }
}
// Swipes in the stack change the selection. A drag must never also flip.
function cardGestures(space,card,p,turnOver){
 let drag=null,blockClick=false;
 function finish(e,cancelled=false){
  if(!drag||e.pointerId!==drag.pointer)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag=null;
  space.classList.remove('pulling');
  space.style.removeProperty('--pull');
  space.style.removeProperty('--lean');
  if(cancelled||Math.hypot(dx,dy)>6)blockClick=true;
  if(!cancelled&&stacked&&Math.abs(dx)>Math.min(62,space.offsetWidth*.17)&&Math.abs(dx)>Math.abs(dy)*1.2){
   stepCard(dx<0?1:-1);
  }
 }
 space.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('.show'))return;
  blockClick=false;
  if(stacked&&!card.classList.contains('active'))return;
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY};
  space.setPointerCapture(e.pointerId);
 });
 space.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointer)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<6&&!blockClick)return;
  blockClick=true;
  if(stacked&&Math.abs(dx)>Math.abs(dy)){
   const d=Math.min(125,Math.max(-125,dx));
   space.classList.add('pulling');
   space.style.setProperty('--pull',d*.8+'px');
   space.style.setProperty('--lean',d*.05+'deg');
  }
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
  if(stacked&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();stepCard(e.key==='ArrowLeft'?-1:1);
   $(focusId).querySelector('.turn').focus({preventScroll:true});
  }
 };
}
function stepCard(direction){
 const i=products.findIndex(p=>p.id===focusId);
 choose(products[(i+direction+products.length)%products.length].id);
}
function productCard(p,showBack){
 const card=node('article','');
 card.id=p.id;
 card.className='slot';
 card.setAttribute('aria-label',p.model);
 const space=block('space'),paper=block('paper'),turn=block('turn');
 const front=block('face front'),{back,summary}=reverse(p);
 const label=block('sticker');
 const [maker,series]=labelsById[p.id]??[p.maker,p.name];
 label.append(node('span',maker),frontImage(p),node('h2',series));
 front.append(label,block('mark'),block('grip'));
 turn.tabIndex=0;
 turn.setAttribute('role','button');
 turn.setAttribute('aria-describedby','guide');
 turn.append(front,back);
 const action=node('a','');
 action.className='show';
 action.href='#'+p.id+'/details';
 const more=p.assets?t('详情与 3D','Details & 3D'):t('完整参数','All specs');
 action.setAttribute('aria-label',more+' · '+p.model);
 action.append(more,icon('next'));
 action.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();openProduct(p);
 };
 paper.append(turn,action);
 space.append(paper);
 const position=block('position');
 position.setAttribute('aria-hidden','true');
 position.textContent=String(products.indexOf(p)+1).padStart(2,'0');
 card.append(block('well'),position,space);
 cards.append(card);
 let lift;
 function setFace(flipped){
  turn.classList.toggle('flipped',flipped);
  back.inert=!flipped;
  front.inert=flipped;
  action.inert=!flipped;
  turn.setAttribute('aria-pressed',String(flipped));
  const hint=flipped?summary+' · '+t('返回正面','Show front'):t('翻看参数','Show specifications');
  turn.setAttribute('aria-label',p.model+' · '+hint);
 }
 setFace(showBack);
 cardGestures(space,card,p,()=>{
  focusId=p.id;
  if(!reducedMotion.matches){
   lift?.cancel();
   card.classList.add('lifting');
   lift=paper.animate([
    {transform:'translateZ(0)'},
    {transform:'translateY(-5%) translateZ(88px) rotateX(6deg)',offset:.43},
    {transform:'translateZ(0)'}
   ],{duration:570,easing:'ease-in-out'});
   lift.onfinish=()=>card.classList.remove('lifting');
  }
  setFace(!turn.classList.contains('flipped'));
 });
}
