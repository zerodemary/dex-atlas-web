// Shared camera axes and forward kinematics with the software fallback.
// One lazily loaded WebGL context for all hands, no idle render loop.
async function createRenderer(){
 const target=document.createElement('canvas');
 const context=target.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)return null;
 const T=await import('./three.module.min.js');
 const renderer=new T.WebGLRenderer({canvas:target,context,alpha:true,antialias:true});
 renderer.setSize(720,640,false);
 const scene=new T.Scene();
 const camera=new T.OrthographicCamera(-.135,.135,.12,-.12,.01,2);
 camera.position.z=1;
 const light=(color,intensity,x,y,z)=>{
  const lamp=new T.DirectionalLight(color,intensity);
  lamp.position.set(x,y,z);
  scene.add(lamp);
 };
 scene.add(new T.HemisphereLight(0xf0f5ff,0xc6ccda,1.45));
 light(0xfff8ed,2.35,-3,5,4);
 light(0xc5ddff,2.2,4,2,-2);
 light(0xffffff,.55,1,-2,3);
 const metal=(color,roughness=.37)=>new T.MeshStandardMaterial({color,roughness,metalness:.24});
 const silver=metal(0xc7cdd4),dark=metal(0x414850),pad=metal(0x252a30,.7),highlight=metal(0xff6926);
 const ball=new T.Mesh(new T.SphereGeometry(ballRadius,48,32),metal(0xed3a11,.28));
 scene.add(ball);
 let selectedModel,parts=[];
 function assemble(m){
  for(const part of parts){scene.remove(part.mesh);part.mesh.geometry.dispose()}
  parts=[];
  m.links.forEach((link,i)=>{
   for(const [key,origin,,filename] of link.visual){
    const {pos,idx,n}=unpack(key);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(n,3));
    g.setIndex(new T.BufferAttribute(idx,1));
    const mat=/distal_pst|sensor_frame|pads|elastomer/.test(filename)?pad:
     /cylinder|VL|mount|knuckle/.test(filename)||m.brand==='wuji'?dark:silver;
    const mesh=new T.Mesh(g,mat);
    mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    parts.push({mesh,i,origin:frame(origin),mat});
   }
  });
  selectedModel=m;
 }
 return (ctx,m,q,yaw,pitch,selected,studio,showBall)=>{
  if(context.isContextLost())return false;
  if(selectedModel!==m)assemble(m);
  const poses=fk(m,q);
  camera.zoom=showBall?1.15:m.brand==='shadow'?.85:1;
  camera.updateProjectionMatrix();
  const view=viewTransform(m,yaw,pitch,studio);
  ball.visible=showBall;
  if(showBall)ball.position.set(...ballCenter(view));
  for(const part of parts){
   const matrix=mult(view,mult(poses[part.i],part.origin));
   part.mesh.matrix.set(...matrix,0,0,0,1);
   part.mesh.matrixWorldNeedsUpdate=true;
   part.mesh.material=selected===part.i?highlight:part.mat;
  }
  renderer.render(scene,camera);
  ctx.clearRect(0,0,720,640);
  ctx.drawImage(target,0,0);
  return true;
 };
}
