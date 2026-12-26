// Hash routes also work when the site is deployed under a GitHub Pages subpath.
function openProduct(p){
 if(current===p)return;
 choose(p.id);
 history.replaceState({catalogY:scrollY,card:p.id},'');
 history.pushState({fromCatalog:true},'','#'+p.id+'/details');
 showRoute();
}
function backToCatalog(){
 if(history.state?.fromCatalog)history.back();
 else{
  history.replaceState(null,'',location.pathname+location.search);
  showRoute();
 }
}
function changeSide(next){
 if(side===next)return;
 history.replaceState(history.state,'','#'+current.id+'/'+next);
 showRoute();
}
function describeProduct(p){
 const index=products.indexOf(p);
 const no=String(index+1).padStart(3,'0');
 const maker=p.maker??(p.id==='wuji'?'WUJI':'Sharpa');
 document.title=p.model+' · Dex Atlas';
 $('close').textContent=t('← 返回图鉴','← Catalog');
 $('catalogNo').textContent='Nº '+no+'   /   '+maker;
 $('productTitle').textContent=p.model;
 $('summary').textContent=t(...p.feature);
 $('jumpParams').textContent=t('详细参数 ↓','Specifications ↓');
 $('jumpModel').hidden=!p.assets;
 $('jumpModel').textContent=t('交互模型 ↓','3D model ↓');
 $('paramTitle').textContent=t('产品参数','Specifications');
 const info=[
  [t('厂商','Manufacturer'),maker],
  [t('产品版本','Version'),t(...p.edition)],
  [t('主动自由度','Active DoF'),p.measure==='active'?p.dof:null],
  [t('总自由度','Total DoF'),p.total??(p.measure==='total'?p.dof:null)],
  ...Object.entries(specLabels()).filter(([key])=>key in p.specs).map(([key,title])=>[title,specValue(p,key)]),
  ...p.details.map(([cn,eng,value,translation])=>[t(cn,eng),t(value,translation??value)])
 ];
 $('facts').replaceChildren(...info.filter(([,v])=>v!=null).map(([title,value])=>{
  const row=block('fact');
  row.append(node('dt',title),node('dd',value));
  return row;
 }));
 $('scope').textContent=p.scope?t(...p.scope):t('以上为厂商公布的参数，未经过本站独立测试。','Manufacturer figures. No independent tests by Dex Atlas.');
 if(!p.assets)$('scope').textContent+=t(' 本页图形表示自由度，暂未收录手部模型。',' Graphics show degrees of freedom. No hand model is available yet.');
 $('creditsTitle').textContent=t('资料来源','Sources');
 const links=p.sources.map((url,i)=>{
  const a=node('a','');
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  const secondary={
   flex2:t('Flex 2 用户手册 V2.8','Flex 2 user manual V2.8'),
   shadow:'MuJoCo Menagerie · E3M5',
   optimus:t('Optimus 第二代发布视频','Optimus Gen 2 launch video')
  };
  a.append(node('span',i?secondary[p.id]:maker+' · '+p.model),node('small',new URL(url).hostname+' ↗'));
  return a;
 });
 $('credits').replaceChildren(...links);
 $('dots').setAttribute('aria-label',p.model+(p.assets?t(' · 手部模型点阵图',' · Hand halftone'):t(' · 自由度示意',' · DoF diagram')));
}
function jumpTo(id){
 $(id).scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
}
async function showRoute(){
 const v=++version,previous=current;
 const [id,hand]=location.hash.slice(1).split('/');
 current=products.find(p=>p.id===id);
 side=hand==='left'?'left':'right';
 cancelAnimationFrame(pending);
 model=null;
 $('catalog').hidden=!!current;
 $('compare').hidden=!!current;
 $('product').hidden=$('close').hidden=!current;
 $('viewer').hidden=!current?.assets;
 if(!current){
  document.title=t('Dex Atlas · 五指灵巧手图鉴','Dex Atlas · Dexterous hands');
  if(location.hash==='#specs')$('specs').scrollIntoView({block:'start'});
  else if(previous){
   const state=history.state;
   if(state?.card){
    choose(state.card);
    $(state.card).querySelector('.space').focus({preventScroll:true});
   }
   window.scrollTo(0,state?.catalogY??0);
  }
  return;
 }
 const p=current;
 choose(p.id);
 describeProduct(p);
 const dots=$('dots');
 if(previous!==p){
  dots.width=720;
  if(!p.assets)dotDiagram(dots,p);
  $('productTitle').focus({preventScroll:true});
  window.scrollTo(0,0);
 }
 if(!p.assets)return;
 $('stage').hidden=$('retry').hidden=$('reset').disabled=true;
 $('stats').textContent='';
 delete canvas.dataset.renderer;
 $('status').textContent=t('正在加载模型…','Loading model…');
 labels();
 // Preserve old per-hand links as direct links to the joint controls.
 if(previous!==p&&['left','right'].includes(hand))$('viewer').scrollIntoView({block:'start'});
 try{
  gpuReady??=createRenderer().catch(()=>null);
  const data=await assetData(p,side);
  if(v!==version)return;
  gpuReady.then(render=>{gpu=render;if(v===version&&gpu)draw()});
  model=data.model;
  joints=active(model);
  joint.replaceChildren(...joints.map((j,i)=>new Option(j.name.replace(/^(left|right|l|r|lh|rh)_/,''),i)));
  $('status').textContent='';
  $('stage').hidden=$('reset').disabled=false;
  reset();labels();
  stipple(dots,model);
 }catch(err){
  if(v!==version)return;
  $('status').textContent=t('模型暂时无法加载，仍可查看规格。','Model unavailable. Specifications remain available.');
  $('retry').hidden=false;
  dotDiagram(dots,p);
  dots.setAttribute('aria-label',t('自由度示意','DoF diagram'));
  console.error(err);
 }
}
