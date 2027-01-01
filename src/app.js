const $=id=>document.getElementById(id);
let en=false;
const t=(zh,english)=>en?english:zh;
function node(tag,text){
 const el=document.createElement(tag);
 el.textContent=text;
 return el;
}
// Bilingual profile measurements.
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
let gpu,gpuReady,studio=false,showBall=false;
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
function catalog(flipped=[]){
 document.documentElement.lang=en?'en':'zh-CN';
 if(!current)document.title=t('Dex Atlas · 五指灵巧手图鉴','Dex Atlas · Dexterous hands');
 $('lang').textContent=t('EN','中文');
 $('heading').textContent=t('全部卡带','Cartridges');
 $('total').textContent=String(products.length).padStart(2,'0');
 $('descriptor').textContent=t('灵巧手图鉴','Dexterous Hands');
 $('lang').setAttribute('aria-label',t('Switch to English','切换到中文'));
 $('topLink').textContent=t('回到顶部 ↑','Back to top ↑');
 $('exhibit').setAttribute('aria-label',t('打开 Sharpa Wave W02 的捏球姿势。按住空格查看线框。','Open the Sharpa Wave W02 pinch in 3D. Hold Space to see the contour drawing.'));
 $('license').textContent=t('许可与署名','Licenses & credits');
 cards.replaceChildren();
 layoutControls();
 // Four cartridges on each half of a hinged case.
 for(let i=0;i<Math.ceil(products.length/4)*4;i++){
  if(i%8===4){
   const hinge=block('hinge');
   hinge.setAttribute('aria-hidden','true');
   cards.append(hinge);
  }
  const p=products[i];
  if(p)productCard(p,flipped.includes(p.id));
  else{
   const empty=block('slot empty');
   empty.setAttribute('aria-hidden','true');
   empty.append(block('well'));
   cards.append(empty);
  }
 }
 setLayout(stacked);
}
const full=surface(canvas.width,canvas.height),quick=surface(canvas.width/2,canvas.height/2);
function draw(fast=false){
 if(!model)return;
 const i=joint.selectedIndex,selected=showBall?-1:joints[i].child;
 $('az').value=yaw.value+'°';$('el').value=pitch.value+'°';
 $('degrees').value=format(pose[i]);
 if(pending)cancelAnimationFrame(pending);
 pending=requestAnimationFrame(()=>{
  pending=0;
  if(gpu){
   if(canvas.width!==full.w){canvas.width=full.w;canvas.height=full.h}
   if(gpu(ctx,model,pose,yaw.value/RAD,pitch.value/RAD,selected,studio,showBall)){
    canvas.dataset.renderer='three';return;
   }
  }
  canvas.dataset.renderer='canvas';
  const target=fast?quick:full;
  if(canvas.width!==target.w){canvas.width=target.w;canvas.height=target.h}
  paint(target,model,pose,yaw.value/RAD,pitch.value/RAD,showBall?1.06:.92,selected,!fast,studio,showBall);
  ctx.putImageData(new ImageData(target.rgba,target.w,target.h),0,0);
 });
}
function selectJoint(){
 const i=joint.selectedIndex,j=joints[i];
 angle.min=j.lower;angle.max=j.upper;angle.value=pose[i];
 $('limits').textContent=t('关节限位','Joint limits')+' · '+format(j.lower)+' … '+format(j.upper);
 draw();
}
function setPose(pinch){
 if(!model)return;
 studio=showBall=pinch&&current.id==='sharpa'&&side==='right';
 $('pinch').setAttribute('aria-pressed',showBall);
 pose=showBall?pinchAngles.slice():joints.map(j=>Math.max(j.lower,Math.min(j.upper,0)));
 yaw.value=pitch.value=joint.selectedIndex=0;
 selectJoint();
}
// Keep the manufacturer's ID visible when identifying individual digits.
function jointLabel(j){
 const id=j.name.replace(/^(left|right|l|r|lh|rh)_/,'');
 const match=/^(FF|MF|RF|LF|TH|WR)J?([1-5])$/.exec(id);
 if(!match)return id;
 const [,part,n]=match;
 const digit={
  FF:t('食指','Index'),MF:t('中指','Middle'),RF:t('无名指','Ring'),
  LF:t('小指','Little'),TH:t('拇指','Thumb'),WR:t('腕部','Wrist')
 }[part];
 let motion='';
 if(!['TH','WR'].includes(part))motion=['',' DIP',' PIP',' MCP',t('侧摆',' spread'),t('掌骨旋转',' metacarpal')][n];
 return id+' · '+digit+motion;
}
function labels(){
 $('modelTitle').textContent=t('交互模型','Interactive model');
 $('variant').textContent=t(...current.variant);
 $('right').textContent=t('右手','Right');
 $('left').textContent=t('左手','Left');
 $('reset').textContent=t('复位','Reset');
 $('pinch').hidden=current.id!=='sharpa'||side!=='right';
 $('pinch').disabled=!model;
 $('pinch').textContent=t('封面姿势','Cover pose');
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
 joints.forEach((j,i)=>joint.options[i].text=jointLabel(j));
 const mass=+(model.links.reduce((sum,l)=>sum+l.mass,0)*1000).toFixed(3);
 $('stats').textContent=current.id==='shadow'?t('模型含 24 个可调关节，对应 20 个驱动器。仅展示单关节运动，未模拟腱绳耦合或碰撞。','24 joints and 20 actuators. Independent joint preview without tendon coupling or collision checks.'):t('URDF 已标注质量之和 '+mass+' g · 橙色为所选关节的子连杆。仅展示运动学，未检查碰撞。','URDF mass total '+mass+' g. Orange marks the selected child link. Kinematics only, no collision checks.');
 if(!$('pinch').hidden)$('stats').textContent+=t(' 封面捏球姿势为示意，未模拟抓握受力。',' The cover pose is illustrative. Grasp forces are not simulated.');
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
angle.oninput=()=>{
 showBall=false;
 $('pinch').setAttribute('aria-pressed',false);
 pose[joint.selectedIndex]=Number(angle.value);draw(true);
};
angle.onchange=yaw.onchange=pitch.onchange=()=>draw();
joint.onchange=selectJoint;
$('retry').onclick=showRoute;
function reset(){setPose(false)}
$('pinch').onclick=()=>setPose(!showBall);
$('reset').onclick=reset;
// Some touch browsers suppress the first synthesized click after dragging the canvas.
$('reset').onpointerup=e=>{
 if(e.isPrimary&&e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===e.currentTarget)reset();
};
$('left').onclick=()=>changeSide('left');
$('right').onclick=()=>changeSide('right');
$('close').onclick=backToCatalog;
$('topLink').onclick=e=>{
 e.preventDefault();
 window.scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});
 document.querySelector('.brand').focus({preventScroll:true});
};
// Horizontal touch motion inspects the contour plate. A single tap enters 3D.
function setupCover(link){
 const plate=link.querySelector('.scan img');
 let start,dragged=false;
 function inspect(e){
  if(!plate.naturalWidth)return;
  const b=link.getBoundingClientRect();
  const r=Math.max(55,Math.min(90,b.width*.17));
  link.style.setProperty('--r',r+'px');
  const x=e.clientX-b.left,y=e.clientY-b.top;
  const touch=e.pointerType==='touch';
  if(!touch&&(x<r*.5||x>b.width-r*.55||y<r*.5||y>b.height-r*.5)){
   link.classList.remove('inspecting');return;
  }
  link.style.setProperty('--x',Math.min(b.width-r,Math.max(r,x))+'px');
  link.style.setProperty('--y',Math.min(b.height-r,Math.max(r,y-(touch?24:0)))+'px');
  link.classList.add('inspecting');
 }
 function clear(){
  start=null;link.classList.remove('inspecting');
 }
 link.onpointerdown=e=>{
  if(e.isPrimary&&e.button===0){
   start=[e.clientX,e.clientY];dragged=false;
  }
 };
 link.onpointermove=e=>{
  if(!e.isPrimary)return;
  if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>7)dragged=true;
  if(e.pointerType==='mouse'||(dragged&&start))inspect(e);
 };
 link.onpointerup=link.onpointercancel=link.onpointerleave=link.onblur=clear;
 link.onkeydown=e=>{
  if(e.key===' '){
   e.preventDefault();
   link.style.removeProperty('--x');link.style.removeProperty('--y');
   link.classList.add('inspecting');
  }
 };
 link.onkeyup=e=>{if(e.key===' ')clear()};
 link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(dragged&&e.detail)return;
  history.replaceState({catalogY:scrollY,cover:focusId},'');
  history.pushState({fromCatalog:true},'',link.hash);
  showRoute();
 };
}
setupCover($('exhibit'));
$('jumpParams').onclick=()=>jumpTo('parameters');
$('jumpModel').onclick=()=>jumpTo('viewer');
$('lang').onclick=()=>{
 en=!en;
 const focused=focusId;
 const flipped=[...document.querySelectorAll('.turn.flipped')].map(item=>item.closest('article').id);
 catalog(flipped);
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
