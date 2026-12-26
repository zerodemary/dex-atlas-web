// A single tiled grain texture for the cloth and the two foil surfaces.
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
  photo:'M4 4h16v16H4z M4 16l5-5 4 4 3-3 4 4 M14 8h1',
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
  const angle=/abd|_AA/.test(j.name)?0:/thumb/.test(j.name)?.27:curl;
  return Math.max(j.lower,Math.min(j.upper,angle));
 });
 const size=720,buf=surface(size,size);
 paint(buf,m,q,wuji?.29:.46,-.12,.96);
 const c=canvas.getContext('2d');
 canvas.width=canvas.height=size;
 c.translate(360,360);
 c.rotate(wuji?.48:-.42);
 const colors=['#fdaecd','#ffb679','#e4fb90','#5cf4bb','#66daff','#a199ff','#e890ff'];
 for(let y=0;y<size;y+=8){
  for(let x=y%16?4:0;x<size;x+=8){
   const i=y*size+x;
   if(!buf.labels[i])continue;
   const v=Math.min(1,buf.rgba[i*4+1]/(wuji?142:245));
   const seed=(Math.sin(i*11.4)*54321)%1;
   const shimmer=Math.abs(seed);
   const color=Math.abs(Math.sin(x*.009+y*.013))>.74&&shimmer>.62;
   const r=1.4+2.4*v;
   c.beginPath();
   c.arc(x-360,y-360,r,0,Math.PI*2);
   c.fillStyle=color?colors[Math.floor(shimmer*7)]:'#e2ebf4';
   c.globalAlpha=color?.96:.09+.83*v*v;
   c.fill();
   c.strokeStyle='#fff';c.globalAlpha=.27;c.lineWidth=.85;c.stroke();
  }
 }
}
function reverse(p,number){
 const back=block('face reverse');
 const head=block('serial');
 head.append(node('b',p.model),node('span',number));
 const image=node('canvas','');
 image.setAttribute('role','img');
 image.setAttribute('aria-label',p.model+t(' 右手模型点阵图',' right-hand halftone'));
 const status=node('span','');
 status.className='dotStatus';
 status.setAttribute('role','status');
 const caption=block('caption');
 caption.append(node('strong',p.dof+t(' 个主动自由度',' active DoF')),node('span',t(...p.feature)));
 const mark=block('mark');
 mark.append(node('b','Deft Atlas'),node('span','URDF  /  '+(p.id==='wuji'?'2.3':'W02')));
 back.append(head,image,status,caption,mark);
 let loaded=false;
 return {back,async load(){
  if(loaded)return;
  loaded=true;
  status.textContent=t('正在加载…','Loading…');
  try{
   stipple(image,(await assetData(p,'right')).model);
   status.textContent='';
  }catch{loaded=false;status.textContent=t('翻面重试','Flip to retry')}
 }};
}
const mobileDeck=matchMedia('(max-width:680px)');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let focusId='wuji';
function choose(id){
 focusId=id;
 for(const p of products){
  const item=$(p.id),active=id===p.id;
  item.classList.toggle('active',active);
  item.querySelector('.paper').inert=mobileDeck.matches&&!active;
  item.querySelector('.tools').inert=mobileDeck.matches&&!active;
  $('pick-'+p.id).setAttribute('aria-pressed',active);
 }
}
mobileDeck.addEventListener('change',()=>choose(focusId));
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
 const number='00'+(index+1);
 const pick=node('button',p.model);
 pick.id='pick-'+p.id;
 pick.onclick=()=>choose(p.id);
 $('picker').append(pick);
 const space=block('space'),paper=block('paper'),turn=block('turn');
 const front=block('face front'),{back,load}=reverse(p,number);
 const head=block('serial');
 head.append(node('i',''),node('span','Nº '+number));
 const band=block('band');
 const scene=visual(p,band);
 const title=node('h2',p.name);
 const meta=block('meta');
 for(const [label,value] of [
  [t('版本','Edition'),t(...p.edition)],
  [t('主动自由度','Active DoF'),p.dof+' DOF'],
  [t('开合频率','Open / close'),p.id==='wuji'?'≥ 4 Hz':p.specs.speed]
 ]){
  const field=block('field');
  field.append(node('small',label),node('b',value));
  meta.append(field);
 }
 const base=block('base');
 base.append(title,node('span','DEXTEROUS HAND'),meta);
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
  if(mobileDeck.matches&&p.id!==focusId){choose(p.id);return}
  if(e.target.closest('button')||!start)return;
  if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<7)turnOver();
 };
 const link=node('a','');
 link.append(icon('photo'),t('原图','Photo'));
 link.href=p.photo||p.photoUrl;link.target='_blank';link.rel='noopener noreferrer';
 const action=node('button','');
 action.className='show';
 action.append(icon('cube'),t('3D 模型','3D model'));
 action.setAttribute('aria-label',p.name+' '+action.textContent);
 action.onclick=()=>go(p.id,'right');
 tools.append(flip,link,action);
 card.append(space,tools);
 cards.append(card);
}
