export const GEOMETRY={};
/* Offline URDF geometry & FK, all angles in radians. Row-major 3x4 rigid transforms. */
const RAD=180/Math.PI;
const unit=(x,y,z)=>{const q=Math.hypot(x,y,z)||1;return [x/q,y/q,z/q]};
const bytes64=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const I=[1,0,0,0,0,1,0,0,0,0,1,0];
function mult(a,b){
 const m=[];
 for(let i=0;i<=8;i+=4)for(let j=0;j<4;j++)m.push(a[i]*b[j]+a[i+1]*b[4+j]+a[i+2]*b[8+j]+(j===3?a[i+3]:0));
 return m
}
function axisR([x,y,z],q){
 const c=Math.cos(q),s=Math.sin(q),t=1-c;
 return [c+t*x*x,t*x*y-s*z,t*x*z+s*y,0,t*x*y+s*z,c+t*y*y,t*y*z-s*x,0,t*x*z-s*y,t*y*z+s*x,c+t*z*z,0]
}
function frame([x,y,z,r,p,w]){
 const m=mult(mult(axisR([0,0,1],w),axisR([0,1,0],p)),axisR([1,0,0],r));
 m[3]=x;m[7]=y;m[11]=z;return m
}
function fk(m,q){
 const poses=m.links.map(()=>I);
 // Map the WUJI mount frame (-Z longitudinal) to the shared display frame.
 if(m.brand==='wuji'){
  const s=m.side==='right'?1:-1;
  poses[0]=[0,s,0,0,s,0,0,0,0,0,-1,0];
 }
 let n=0;
 for(const j of m.joints){
  const base=mult(poses[j.parent],frame(j.origin));
  poses[j.child]=j.type==='fixed'?base:mult(base,axisR(j.axis,q[n++]))
 }
 return poses
}
const active=m=>m.joints.filter(j=>j.type!=='fixed');
const meshCache=new Map();
function unpack(key){
 if(meshCache.has(key))return meshCache.get(key);
 const [v,t]=GEOMETRY[key],a=new Int16Array(bytes64(v).buffer),idx=new Uint16Array(bytes64(t).buffer);
 const pos=Float32Array.from(a,x=>x*.00001),f=new Float32Array(idx.length),n=new Float32Array(a.length);
 for(let i=0;i<idx.length;i+=3){
  const u=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
  const x=pos[b]-pos[u],y=pos[b+1]-pos[u+1],z=pos[b+2]-pos[u+2],X=pos[c]-pos[u],Y=pos[c+1]-pos[u+1],Z=pos[c+2]-pos[u+2];
  const [nx,ny,nz]=unit(y*Z-z*Y,z*X-x*Z,x*Y-y*X); f[i]=nx;f[i+1]=ny;f[i+2]=nz;
  for(const k of [u,b,c]){n[k]+=nx;n[k+1]+=ny;n[k+2]+=nz}
 }
 for(let i=0;i<n.length;i+=3)n.set(unit(n[i],n[i+1],n[i+2]),i);
 const mesh={idx,pos,f,n,p:new Float32Array(a.length),light:new Float32Array(n.length/3)};
 meshCache.set(key,mesh);return mesh
}
function lighting(x,y,z){
 const shine=Math.max(0,-.29*x-.34*y+.893*z),rim=Math.max(0,1-z);
 return .35+.48*Math.max(0,-.4*x-.52*y+.757*z)+.08*(1-y)+.23*shine**22+.32*rim**3+.26*Math.max(0,.8*x-.5*y+.28*z)**8
}
function surface(w,h){
 const rgba=new Uint8ClampedArray(4*w*h),zBuffer=new Float32Array(w*h),labels=new Uint8Array(w*h);
 return {w,h,rgba,zBuffer,labels}
}
// Sharpa W02 right hand, joint order in the pinned model. Angles in radians.
// The studio view is a Y-up camera aimed at (31, 0, 81) mm in the hand frame.
const pinchAngles=[1.18,.13,.18,.09,.5, -.1,.02,1,.67, .8,.03,1.28,1, 1.05,-.05,1.38,1.07, 1.24,-.12,1.45,1];
const pinchView=mult([
 -.226817,-.212479,-.950477,0,
 -.766038,-.563747,.308829,0,
 -.601448,.798149,-.034899,0
],[1,0,0,-.031,0,1,0,0,0,0,1,-.081]);
const ballRadius=.01835;
function ballCenter(camera){
 const t=mult(camera,[1,0,0,.0565,0,1,0,.035,0,0,1,.128]);
 return [t[3],t[7],t[11]];
}
// Center the neutral pose of each hand. Rotate about that same point in both renderers.
function viewTransform(m,yaw,pitch,studio=false){
 if(studio)return mult(axisR([1,0,0],-pitch),mult(axisR([0,1,0],yaw),pinchView));
 const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
 const z=m.brand==='shadow'?.104:m.brand==='wuji'?.101:.089;
 const offset=(m.side==='right'?1:-1)*(m.brand==='shadow'?.017:.03);
 return [-sa,ca,0,-ca*offset,-st*ca,-st*sa,ct,-ct*z+st*sa*offset,ct*ca,ct*sa,st,-st*z-ct*sa*offset];
}
function paint(target,m,q,yaw=0,pitch=0,mag=1,selected=-1,quality=true,studio=false,ball=false){
 const {w,h,rgba,zBuffer:depth,labels}=target;
 depth.fill(-Infinity);labels.fill(0);rgba.fill(0);
 const poses=fk(m,q);
 const height=m.brand==='shadow'?.238:m.brand==='wuji'?.214:.187;
 const camera=viewTransform(m,yaw,pitch,studio);
 for(let i=4;i<8;i++)camera[i]*=-1;
 const scale=Math.min(h*.855/height,w/.222)*mag;
 for(let li=0;li<m.links.length;li++){
  const obj=m.links[li],hi=selected===li;
  for(const [key,origin,sign,file] of obj.visual){
   const pad=/distal_pst|elastomer|sensor_frame|pads/.test(file);
   const dark=m.brand==='wuji'||/VL|mount|cylinder|knuckle/.test(file);
   const color=hi?[255,119,49]:pad?[62,68,75]:dark?[104,111,121]:[216,223,230];
   const {idx,pos,f,n,p,light}=unpack(key),A=mult(mult(camera,poses[li]),frame(origin));
   for(let i=0;i<12;i++)if(i%4!==3)A[i]*=sign[i%4];
   for(let i=0;i<pos.length;i+=3){
     const x=pos[i],y=pos[i+1],z=pos[i+2];
     p[i]=w*.5+scale*(A[0]*x+A[1]*y+A[2]*z+A[3]);
     p[i+1]=h*.5+scale*(A[4]*x+A[5]*y+A[6]*z+A[7]);
     p[i+2]=scale*(A[8]*x+A[9]*y+A[10]*z+A[11]);
     const a=n[i],b=n[i+1],c=n[i+2];
     light[i/3]=lighting(A[0]*a+A[1]*b+A[2]*c,A[4]*a+A[5]*b+A[6]*c,A[8]*a+A[9]*b+A[10]*c);
   }
   for(let i=0;i<idx.length;i+=3){
     const a=f[i],b=f[i+1],c=f[i+2],nz=A[8]*a+A[9]*b+A[10]*c;
     if(nz<=0)continue;
     const u=idx[i],v=idx[i+1],r=idx[i+2],ia=u*3,ib=v*3,ic=r*3;
     const x=p[ia],y=p[ia+1],z=p[ia+2],x1=p[ib],y1=p[ib+1],x2=p[ic],y2=p[ic+1];
     const xlo=Math.max(0,Math.ceil(Math.min(x,x1,x2))),xhi=Math.min(w-1,Math.floor(Math.max(x,x1,x2)));
     if(xhi<xlo)continue;
     const ylo=Math.max(0,Math.ceil(Math.min(y,y1,y2))),yhi=Math.min(h-1,Math.floor(Math.max(y,y1,y2)));
     if(yhi<ylo)continue;
     const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,uz=p[ib+2]-z,vz=p[ic+2]-z;
     const denom=ux*vy-uy*vx;if(Math.abs(denom)<1e-7)continue;
     const d=1/denom,dx1=vy*d,dy1=-vx*d,dx2=-uy*d,dy2=ux*d;
     const L=lighting(A[0]*a+A[1]*b+A[2]*c,A[4]*a+A[5]*b+A[6]*c,nz);
     const l0=light[u],l1=light[v]-l0,l2=light[r]-l0;
     for(let Y=ylo;Y<=yhi;Y++){
       let j=w*Y+xlo,alpha=(xlo-x)*dx1+(Y-y)*dy1,beta=(xlo-x)*dx2+(Y-y)*dy2;
       for(let X=xlo;X<=xhi;X++,alpha+=dx1,beta+=dx2,j++){
         if(alpha<-.00002||beta<-.00002||alpha+beta>1.00002)continue;
         const Z=z+alpha*uz+beta*vz;if(Z<=depth[j])continue;
         const lum=.38*L+.62*(l0+alpha*l1+beta*l2);
         depth[j]=Z;labels[j]=li+1;
         rgba[j*4]=lum*color[0];rgba[j*4+1]=lum*color[1];rgba[j*4+2]=lum*color[2];rgba[j*4+3]=255
       }
     }
   }
  }
 }
 // Screen-space contact shading, geometry unchanged.
 if(quality){
  const ds=[1,-1,w,-w,w+1,w-1,-w+1,-w-1],far=Math.max(3,Math.round(h/88));
  for(let j=0;j<depth.length;j++)if(labels[j]){
   const z=depth[j];let ao=0;
   for(let k=0;k<8;k++){
    const D=ds[k],d1=depth[j+D]-z,d2=depth[j+D*far]-z;
    if(d1>1.9)ao+=.049;
    if(d2>far*.83&&d2<far*8)ao+=.038;
    if(!labels[j+D])ao+=.07
   }
   const fac=1-Math.min(.55,ao);
   rgba[4*j]*=fac;rgba[4*j+1]*=fac;rgba[4*j+2]*=fac
  }
 }
 if(ball)shadeBall(target,ballCenter(camera),scale);
 return target
}
// Depth-test the illustration prop against the hand in the Canvas renderer.
function shadeBall({w,h,rgba,zBuffer},[cx,cy,cz],scale){
 const x0=w*.5+cx*scale,y0=h*.5+cy*scale,r=ballRadius*scale;
 for(let y=Math.max(0,Math.ceil(y0-r));y<=Math.min(h-1,y0+r);y++){
  for(let x=Math.max(0,Math.ceil(x0-r));x<=Math.min(w-1,x0+r);x++){
   const u=(x-x0)/r,v=(y-y0)/r,z2=1-u*u-v*v;
   if(z2<0)continue;
   const z=Math.sqrt(z2),i=y*w+x;
   if(zBuffer[i]>cz*scale+r*z)continue;
   const light=lighting(u,v,z),shine=Math.max(0,light-1)*235;
   rgba[4*i]=light*228;rgba[4*i+1]=light*58+shine;
   rgba[4*i+2]=light*29+shine;rgba[4*i+3]=255;
  }
 }
}
export {pinchAngles,paint,active,surface,RAD,fk,frame,mult,unpack};
