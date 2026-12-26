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
  linearSpeed:t('手部速度','Hand speed'),opening:t('单次张开','Opening time'),
  sustained:t('指尖稳态力','Steady fingertip force'),host:t('主机控制频率','Host control rate'),
  sensing:t('触觉','Touch'),dimensions:t('尺寸','Dimensions'),mass:t('厂商标重','Listed mass'),
  speed:t('整手开合','Open / close'),diameterMin:t('最小抓握直径','Min. grasp diameter'),
  force:t('指尖峰值力','Peak fingertip force'),control:t('控制频率 × 轴数','Control rate × axes'),
  mode:t('控制模式','Control mode'),interface:t('通信接口','Interface'),
  backlash:t('关节回差','Backlash'),voltage:t('工作电压','Supply'),
  ip:t('防护等级','IP rating'),tipRange:t('指尖感知范围','Tip sensing range'),
  tipResolution:t('指尖力与空间分辨率','Tip force & spatial resolution'),
  skinRange:t('掌部感知范围','Palm sensing range'),skinResolution:t('掌部力与空间分辨率','Palm force & spatial resolution')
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
let gpu,gpuReady;
async function assetData(p,side){
 const file=p.assets[side].file;
 if(!cache.has(file)){
  const promise=fetch('./'+file).then(async res=>{
   if(!res.ok)throw Error(String(res.status));
   const data=await res.json();
   if(data.model.brand!==p.id||data.model.side!==side)throw Error('Model mismatch');
   Object.assign(GEOMETRY,data.geometry);
   return data;
  }).catch(err=>{cache.delete(file);throw err});
  cache.set(file,promise);
 }
 return cache.get(file);
}
function catalog(){
 document.documentElement.lang=en?'en':'zh-CN';
 if(!current)document.title=t('Dex Atlas · 五指灵巧手图鉴','Dex Atlas · Dexterous hands');
 $('lang').textContent=t('EN','中文');
 $('heading').textContent=t('五指灵巧手','Five-finger hands');
 $('license').textContent=t('许可与署名','Licenses & credits');
 $('specTitle').textContent=t('厂商规格对比','Manufacturer specifications');
 $('note').textContent=t('数据来自厂商，指尖输出力与触觉感知范围是不同指标。横线表示没有同口径数据。本站未进行实机或仿真测试。','Manufacturer figures. Force output and tactile sensing range are distinct. Dashes mean comparable data is unavailable. No independent physical or simulation tests.');
 cards.replaceChildren();
 $('compare').textContent=t('规格对比 ↓','Specs ↓');
 layoutControls();
 products.forEach(productCard);
 setLayout(stacked);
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
 row(t('厂商','Maker'),products.map(p=>p.maker??(p.id==='wuji'?'WUJI':'Sharpa')));
 row(t('主动自由度','Active DoF'),products.map(p=>p.measure==='active'?String(p.dof):'—'));
 row(t('总自由度','Total DoF'),products.map(p=>String(p.total??(p.measure==='total'?p.dof:'—'))));
 row(t('设计','Design'),products.map(p=>t(...p.feature)));
 for(const [key,label] of Object.entries(specLabels())){
  row(label,products.map(p=>specValue(p,key)));
 }
 row(t('资料','Sources'),products.map(p=>{
  const references=block('references');
  p.sources.forEach((url,i)=>{
   const link=node('a',i?t('补充资料 ↗','Reference ↗'):t('厂商官网 ↗','Website ↗'));
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';
   references.append(link);
  });
  return references;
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
  if(gpu){
   if(canvas.width!==full.w){canvas.width=full.w;canvas.height=full.h}
   if(gpu(ctx,model,pose,yaw.value/RAD,pitch.value/RAD,joints[i].child)){
    canvas.dataset.renderer='three';return;
   }
  }
  canvas.dataset.renderer='canvas';
  const target=fast?quick:full;
  if(canvas.width!==target.w){canvas.width=target.w;canvas.height=target.h}
  paint(target,model,pose,yaw.value/RAD,pitch.value/RAD,.92,joints[i].child,!fast);
  ctx.putImageData(new ImageData(target.rgba,target.w,target.h),0,0);
 });
}
function selectJoint(){
 const i=joint.selectedIndex,j=joints[i];
 angle.min=j.lower;angle.max=j.upper;angle.value=pose[i];
 $('limits').textContent=t('关节限位','Joint limits')+' · '+format(j.lower)+' … '+format(j.upper);
 draw();
}
function reset(){
 if(!model)return;
 pose=joints.map(j=>Math.max(j.lower,Math.min(j.upper,0)));
 yaw.value=pitch.value=joint.selectedIndex=0;
 selectJoint();
}
function labels(){
 $('modelTitle').textContent=t('交互模型','Interactive model');
 $('variant').textContent=t(...current.variant);
 $('right').textContent=t('右手','Right');
 $('left').textContent=t('左手','Left');
 $('reset').textContent=t('复位','Reset');
 $('retry').textContent=t('重新加载','Retry');

 $('rotateLabel').textContent=t('旋转','Rotate');
 $('tiltLabel').textContent=t('俯仰','Tilt');
 $('angleLabel').textContent=t('关节角','Angle');
 joint.setAttribute('aria-label',t('关节','Joint'));
 canvas.setAttribute('aria-label',t('拖动旋转三维模型','Drag to rotate the 3D model'));
 for(const s of ['left','right'])$(s).setAttribute('aria-pressed',s===side);
 const asset=current.assets[side];
 $('urdf').href=asset.url;
 $('urdf').textContent=(current.id==='shadow'?'Menagerie MJCF':t('官方 URDF','Official URDF'))+' · '+asset.url.split('/blob/')[1].slice(0,8);
 if(!model)return;
 const mass=+(model.links.reduce((sum,l)=>sum+l.mass,0)*1000).toFixed(3);
 $('stats').textContent=current.id==='shadow'?t('模型含 24 个可调关节，对应 20 个驱动器。仅展示单关节运动，未模拟腱绳耦合或碰撞。','24 joints and 20 actuators. Independent joint preview without tendon coupling or collision checks.'):t('URDF 已标注质量之和 '+mass+' g · 橙色为所选关节的子连杆。仅展示运动学，未检查碰撞。','URDF mass total '+mass+' g. Orange marks the selected child link. Kinematics only, no collision checks.');
 selectJoint();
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
$('left').onclick=()=>changeSide('left');
$('right').onclick=()=>changeSide('right');
$('close').onclick=backToCatalog;
$('jumpParams').onclick=()=>jumpTo('parameters');
$('jumpModel').onclick=()=>jumpTo('viewer');
$('lang').onclick=()=>{
 en=!en;
 const focused=focusId;
 const flipped=[...document.querySelectorAll('.turn.flipped')].map(item=>item.closest('article').id);
 catalog();
 for(const id of flipped)$(id).querySelector('.flip').click();
 choose(focused);
 if(current){
  choose(current.id);
  describeProduct(current);
  if(model)labels();
  else if(current.assets)showRoute();
 }
};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&current)backToCatalog();
});
history.scrollRestoration='manual';
window.addEventListener('hashchange',showRoute);
grain();catalog();showRoute();
