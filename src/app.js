const $=id=>document.getElementById(id);
let en=false;
const t=(zh,english)=>en?english:zh;
function node(tag,text){
 const el=document.createElement(tag);
 el.textContent=text;
 return el;
}
// Shared labels keep profile and comparison measurements aligned.
function specLabels(){
 return {
  dimensions:t('整手尺寸','Dimensions'),mass:t('厂商标重','Listed mass'),
  force:t('指尖力','Fingertip force'),repeatability:t('重复定位精度','Repeatability'),
  interface:t('通信接口','Interface'),grip:t('握力','Grip force'),
  static:t('整手抓握最大静载','Max. static grasp load'),vertical:t('竖抓最大静载','Max. vertical static load'),
  diameterMax:t('最大抓握直径','Max. grasp diameter'),diameterMin:t('最小抓取直径','Min. grasp diameter'),
  tactile:t('触觉分辨率与帧率','Tactile resolution and rate')
 };
}
function specValue(p,key){
 const value=p.specs?.[key];
 return Array.isArray(value)?t(...value):value??'—';
}
const cards=$('cards'),canvas=$('hand'),ctx=canvas.getContext('2d');
const yaw=$('yaw'),pitch=$('pitch'),angle=$('angle'),joint=$('joint');
const cache=new Map();
let current,side,model,joints,pose,version=0,pending=0;
const format=x=>(x*RAD).toFixed(1)+'°';
function go(id,hand){
 const hash='#'+id+'/'+hand;
 if(location.hash===hash)showRoute();
 else location.hash=hash;
}
function diagram(p){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','-77 -217 221 232');
 svg.setAttribute('role','img');
 svg.setAttribute('aria-label',t('右手关节投影','Right-hand joint projection'));
 function shape(tag,attrs){
  const part=document.createElementNS(svg.namespaceURI,tag);
  for(const [k,v] of Object.entries(attrs))part.setAttribute(k,v);
  svg.append(part);
 }
 const points=p.skeleton;
 const ends=new Set(points.map(a=>a[2]));
 const branch=points.filter(a=>a[2]===0);
 const path=points.slice(1).map(([x,y,i])=>'M'+points[i][0]+' '+points[i][1]+'L'+x+' '+y).join(' ');
 shape('polygon',{points:[[0,0],...branch].map(([x,y])=>x+','+y).join(' '),fill:'#e3e8ed',stroke:'#92a2b0','stroke-width':2});
 shape('path',{d:path,stroke:'#536273','stroke-width':5,'stroke-linecap':'round'});
 points.forEach(([cx,cy],i)=>{
  shape('circle',{cx,cy,r:i===0?8:5.8,fill:ends.has(i)?'#fff':'#f6652d',stroke:ends.has(i)?'#354455':'#f6652d','stroke-width':2.6});
 });
 return svg;
}
function catalog(){
 document.documentElement.lang=en?'en':'zh-CN';
 $('lang').textContent=t('EN','中文');
 $('heading').textContent=t('五指灵巧手','Five-finger hands');
 $('license').textContent=t('模型许可与署名','Model licenses & credits');
 $('specTitle').textContent=t('厂商规格对比','Manufacturer specifications');
 $('note').textContent=t('数据来自厂商，指尖力测试条件可能不同。横线表示没有同口径数据。本站未进行实机或仿真测试。','Manufacturer figures. Test conditions may differ. Dashes mean comparable data is unavailable. No independent physical or simulation tests.');
 cards.replaceChildren();
 for(const p of products){
  const card=node('article','');
  card.id=p.id;
  const action=node('button',t('3D 模型','3D model'));
  action.className='show';
  action.setAttribute('aria-label',p.name+' '+action.textContent);
  action.onclick=()=>go(p.id,'right');
  const top=node('div','');
  top.className='line';
  top.append(node('small',t(...p.edition)),node('span',t('关节投影','Joint map')));
  card.append(top,diagram(p),node('h2',p.name),node('span',p.dof+t(' 主动自由度',' active DoF')),action);
  cards.append(card);
 }
 const table=node('table','');
 const head=table.createTHead().insertRow();
 head.append(node('th',t('型号','Model')),...products.map(p=>{
  const th=node('th',p.name);
  th.append(node('br',''),t(...p.edition));
  return th;
 }));
 const body=table.createTBody();
 function row(label,values){
  const tr=body.insertRow();
  tr.append(node('th',label));
  for(const value of values){
   const td=tr.insertCell();
   td.append(value);
  }
 }
 row(t('设计','Design'),products.map(p=>t(...p.feature)));
 for(const [key,label] of Object.entries(specLabels())){
  row(label,products.map(p=>specValue(p,key)));
 }
 row(t('资料','Sources'),products.map(p=>{
  const link=node('a',t('厂商官网','Product page'));
  link.href=p.sources[0];link.target='_blank';link.rel='noopener noreferrer';
  return link;
 }));
 $('table').replaceChildren(table);
}
const full=surface(canvas.width,canvas.height),quick=surface(canvas.width/2,canvas.height/2);
function draw(fast=false){
 if(!model)return;
 const i=joint.selectedIndex;
 $('az').value=yaw.value+'°';$('el').value=pitch.value+'°';
 $('degrees').value=format(pose[i]);
 if(pending)cancelAnimationFrame(pending);
 pending=requestAnimationFrame(()=>{
  pending=0;
  const target=fast?quick:full;
  if(canvas.width!==target.w){canvas.width=target.w;canvas.height=target.h}
  paint(target,model,pose,yaw.value/RAD,pitch.value/RAD,.92,joints[i].child,!fast);
  ctx.putImageData(new ImageData(target.rgba,target.w,target.h),0,0);
 });
}
function selectJoint(){
 const i=joint.selectedIndex,j=joints[i];
 angle.min=j.lower;angle.max=j.upper;angle.value=pose[i];
 $('limits').textContent=t('URDF 限位','URDF limits')+' · '+format(j.lower)+' … '+format(j.upper);
 draw();
}
function reset(){
 if(!model)return;
 pose=joints.map(j=>Math.max(j.lower,Math.min(j.upper,0)));
 yaw.value=pitch.value=joint.selectedIndex=0;
 selectJoint();
}
function labels(){
 $('modelTitle').textContent=current.name+' · '+t(...current.edition);
 $('right').textContent=t('右手','Right');
 $('left').textContent=t('左手','Left');
 $('reset').textContent=t('复位','Reset');
 $('retry').textContent=t('重新加载','Retry');
 $('close').setAttribute('aria-label',t('关闭模型','Close model'));
 $('rotateLabel').textContent=t('旋转','Rotate');
 $('tiltLabel').textContent=t('俯仰','Tilt');
 $('angleLabel').textContent=t('关节角','Angle');
 joint.setAttribute('aria-label',t('关节','Joint'));
 canvas.setAttribute('aria-label',t('拖动旋转三维模型','Drag to rotate the 3D model'));
 for(const s of ['left','right'])$(s).setAttribute('aria-pressed',s===side);
 const asset=current.assets[side];
 $('urdf').href=asset.url;
 $('urdf').textContent=t('官方 URDF','Official URDF')+' · '+asset.url.split('/blob/')[1].slice(0,8);
 if(!model)return;
 const mass=+(model.links.reduce((sum,l)=>sum+l.mass,0)*1000).toFixed(3);
 $('stats').textContent=t('模型质量 '+mass+' g（连杆之和） · 橙色为所选关节的子连杆。仅展示运动学，未检查碰撞。','Model mass '+mass+' g (link sum). Orange marks the selected child link. Kinematics only, no collision checks.');
 selectJoint();
}
async function showRoute(){
 const v=++version;
 const [id,hand]=location.hash.slice(1).split('/');
 current=products.find(p=>p.id===id);
 side=hand==='left'?'left':'right';
 cancelAnimationFrame(pending);
 model=null;
 for(const p of products)$(p.id).classList.toggle('selected',p===current);
 $('viewer').hidden=!current;
 if(!current)return;
 $('stage').hidden=$('retry').hidden=$('reset').disabled=true;
 $('stats').textContent='';
 $('status').textContent=t('正在加载模型…','Loading model…');
 labels();
 $('viewer').scrollIntoView({block:'start'});
 const file=current.assets[side].file;
 try{
  if(!cache.has(file)){
   const res=await fetch('./'+file);
   if(!res.ok)throw Error(String(res.status));
   const data=await res.json();
   if(data.model.brand!==id||data.model.side!==side)throw Error('Model mismatch');
   cache.set(file,data);
  }
  if(v!==version)return;
  const data=cache.get(file);
  Object.assign(GEOMETRY,data.geometry);
  model=data.model;
  joints=active(model);
  joint.replaceChildren(...joints.map((j,i)=>new Option(j.name.replace(/^(left|right)_/,''),i)));
  $('status').textContent='';
  $('stage').hidden=$('reset').disabled=false;
  reset();labels();
 }catch(err){
  if(v!==version)return;
  $('status').textContent=t('模型暂时无法加载，仍可查看规格。','Model unavailable. Specifications remain available.');
  $('retry').hidden=false;
  console.error(err);
 }
}
let pointer;
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);
 pointer=[e.clientX,e.clientY,e.pointerId];
};
canvas.onpointermove=e=>{
 if(!pointer||pointer[2]!==e.pointerId)return;
 yaw.value=(Number(yaw.value)+e.clientX-pointer[0]+540)%360-180;
 pitch.value=Number(pitch.value)+e.clientY-pointer[1];
 pointer=[e.clientX,e.clientY,e.pointerId];
 draw(true);
};
canvas.onlostpointercapture=()=>{pointer=null;draw()};
yaw.oninput=pitch.oninput=()=>draw(true);
angle.oninput=()=>{pose[joint.selectedIndex]=Number(angle.value);draw(true)};
angle.onchange=yaw.onchange=pitch.onchange=()=>draw();
joint.onchange=selectJoint;
$('retry').onclick=showRoute;
$('reset').onclick=reset;
// Some touch browsers suppress the first synthesized click after dragging the canvas.
$('reset').onpointerup=e=>{
 if(e.isPrimary&&e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===e.currentTarget)reset();
};
$('left').onclick=()=>go(current.id,'left');
$('right').onclick=()=>go(current.id,'right');
$('close').onclick=()=>{location.hash='';window.scrollTo(0,0)};
$('lang').onclick=()=>{
 en=!en;catalog();
 if(current){
  $(current.id).classList.add('selected');
  if(model)labels();else showRoute();
 }
};
window.addEventListener('hashchange',showRoute);
catalog();showRoute();
