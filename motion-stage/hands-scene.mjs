import * as T from 'three';
import {OrbitControls} from './assets/vendor/OrbitControls.js';
import {RoundedBoxGeometry} from './assets/vendor/RoundedBoxGeometry.js';
import {WorkspaceCloud} from './workspace-cloud.mjs';
import {clamp,chains} from './solve.mjs';

const vec=a=>new T.Vector3(...a);
const mean=(a,b,q=.5)=>a.clone().lerp(b,q);
const subtract=(a,b)=>a.clone().sub(b);
const dir=(a,b)=>subtract(a,b).normalize();
const centre=pts=>pts.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(1/pts.length);
const Y=new T.Vector3(0,1,0),identity=new T.Quaternion();
const color=[0x148f82,0xe77539],lit=[0x54ecd2,0xffb378],white=0xfffdf8,base=0x273d4e;
const orientation=direction=>new T.Quaternion().setFromUnitVectors(Y,direction);
const box=new RoundedBoxGeometry(1,1,1,3,.20),orb=new T.SphereGeometry(.5,17,12);
const cylinder=new T.CylinderGeometry(.5,.5,1,16),taper=new T.CylinderGeometry(.44,.5,1,20);
const coat=new T.MeshStandardMaterial({roughness:.47,metalness:.17});
const rubber=new T.MeshStandardMaterial({roughness:.75,metalness:.034});
const neon=new T.MeshBasicMaterial();
const guide=new T.MeshBasicMaterial({depthTest:false,transparent:true,opacity:.85,depthWrite:false});
const styles={
 cap:[orb,rubber],pad:[box,coat],sleeve:[cylinder,rubber],tip:[taper,coat],
 light:[cylinder,neon],pointer:[orb,neon],reference:[cylinder,guide],dot:[orb,guide]
};
const display=(p)=>new T.Vector3(p[0],-p[1],-p[2]);
function toWorld(p,pose,rotation){
 const a=vec(p).applyQuaternion(rotation);
 return new T.Vector3(a.x+pose[0],-a.y-pose[1],-a.z-pose[2]);
}
export function points(row,side,method,align){
 if(method==='raw')return row.world[side].map(display);
 const hand=row[method][side];if(!hand)return null;
 const rotation=new T.Quaternion(...row.pose.slice(3)).normalize();
 const joints=hand.x.map(p=>toWorld(p,row.pose,rotation));
 if(align){const shift=display(row.world[side][0]).sub(joints[0]);for(const p of joints)p.add(shift)}
 return joints;
}
export class Geometry{
 constructor(scene){
  this.layers={};this.transform=new T.Matrix4();this.ink=new T.Color();
  for(const [name,[shape,finish]] of Object.entries(styles)){
   const batch=new T.InstancedMesh(shape,finish,120);
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;
   batch.count=0;scene.add(batch);this.layers[name]=batch;
   if(finish===guide)batch.renderOrder=name==='dot'?11:10;
  }
 }
 clear(){for(const layer of Object.values(this.layers))layer.count=0}
 flush(){
  for(const layer of Object.values(this.layers)){
   layer.instanceMatrix.needsUpdate=true;
   if(layer.instanceColor)layer.instanceColor.needsUpdate=true;
  }
 }
 stamp(style,position,size,turn,c){
  const part=this.layers[style];
  if(part.count>=part.instanceMatrix.count)return;
  part.setMatrixAt(part.count,this.transform.compose(position,turn,vec(size)));
  part.setColorAt(part.count++,this.ink.set(c));
 }
 joint(p,w,c,type='cap'){this.stamp(type,p,[w,w,w],identity,c)}
 bone(a,b,r,c,type='sleeve',k=1){
  const d=subtract(b,a);const length=d.length();if(length<.00001)return;
  this.stamp(type,mean(a,b),[r,length,r*k],orientation(d.normalize()),c);
 }
 ghost(p,high){
  const tint=high?0xffef8f:0x30468e;
  for(const chain of chains)for(let j=1;j<chain.length;j++){
   const q=p[chain[j]];
   this.bone(p[chain[j-1]],q,.0019,tint,'reference');
   this.joint(q,j===chain.length-1?.008:.0045,tint,'dot');
  }
 }
 hand(q,side,showPinch){
  const accent=color[side],shine=lit[side],w=q[0];
  const knuckles=centre([q[5],q[9],q[13],q[17]]);
  const across=dir(q[5],q[17]),axis=dir(knuckles,w);
  const normal=across.clone().cross(axis).normalize();
  const across2=axis.clone().cross(normal).normalize();
  const back=normal.clone().multiplyScalar(side?1:-1);
  const orient=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across2,axis,normal));
  const width=clamp(q[5].distanceTo(q[17])*1.26,.059,.10),height=clamp(w.distanceTo(knuckles),.048,.123);
  const middle=mean(w,knuckles,.49);
  const cuff=w.clone().addScaledVector(axis,-.043);
  this.bone(cuff,w,width*.73,base,'sleeve');
  this.bone(mean(cuff,w,.25),mean(cuff,w,.69),width*.788,accent);
  this.bone(mean(cuff,w,.34),mean(cuff,w,.43),width*.796,shine,'light');
  this.stamp('pad',middle,[width,height*.91,.032],orient,white);
  this.stamp('pad',middle.clone().addScaledVector(back,.015),[width*.75,height*.65,.014],orient,accent);
  for(let k=-1;k<2;k++){
   const at=middle.clone().addScaledVector(back,.022).addScaledVector(across2,k*.014);
   this.stamp('pad',at,[.005,.023,.0025],orient,k===0?shine:base);
  }
  for(const j of [1,5,9,13,17]){
   const p=j===1?w:middle;
   this.bone(p,q[j],j===1?.026:.020,white);
   const size=j===1?.023:j===17?.016:.019;
   for(let k=0;k<3;k++){
    const a=q[j+k],b=q[j+k+1],thick=size*(1-k*.095);
    this.joint(a,thick*1.05,base);
    this.bone(a,b,thick*.70,base);
    this.bone(mean(a,b,.10),mean(a,b,.9),thick,k===2?accent:white,'tip');
    if(k<2)this.bone(mean(a,b,.67),mean(a,b,.75),thick,accent,'sleeve');
   }
   this.joint(q[j+3],size*.72,accent);
  }
  if(showPinch){
   this.joint(q[4],.014,shine,'pointer');this.joint(q[8],.014,shine,'pointer');
   const span=q[4].distanceTo(q[8]),dots=Math.max(2,Math.round(span/.009));
   for(let k=0;k<dots;k++)this.bone(mean(q[4],q[8],k/dots),mean(q[4],q[8],(k+.55)/dots),.0027,accent,'light');
  }
 }
}
function lines(colour){
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*66),3));
 const l=new T.Line(shape,new T.LineBasicMaterial({color:colour,transparent:true,opacity:.78}));
 l.frustumCulled=false;
 return function(scene){
  scene.add(l);
  return pts=>{
   l.visible=pts.length>1;
   if(l.visible){
    shape.setDrawRange(0,pts.length);const a=shape.attributes.position;
    pts.forEach((p,i)=>a.setXYZ(i,p.x,p.y,p.z));a.needsUpdate=true;
   }
  };
 };
}
export class HandView{
 constructor(canvas,redraw,video){
  this.canvas=canvas;
  this.gl=new T.WebGLRenderer({antialias:true,canvas,alpha:true,powerPreference:'low-power'});
  this.gl.setClearColor(0x000000,0);
  this.scene=new T.Scene();
  this.parts=new Geometry(this.scene);
  this.context=new WorkspaceCloud(this.scene,video);
  this.camera=new T.PerspectiveCamera(36,1,.006,33);
  this.orbit=new OrbitControls(this.camera,canvas);
  const c=this.orbit;
  c.enableDamping=false;c.minDistance=.105;c.maxDistance=3.7;
  c.minPolarAngle=.03;c.maxPolarAngle=Math.PI-.03;c.zoomSpeed=1.1;c.rotateSpeed=.65;
  c.addEventListener('start',()=>{this.follow=false});c.addEventListener('change',redraw);
  const lamp=(h,f,x,y,z)=>{const l=new T.DirectionalLight(h,f);l.position.set(x,y,z);this.scene.add(l)};
  lamp(0xfff8ed,1.93,2,3,1);lamp(0xffdfbd,.94,-1,1,-2);lamp(0xcfe3ff,1.24,-3,.4,2);
  this.scene.add(new T.HemisphereLight(0xefebf1,0xa5cad7,1.57));
  const grid=this.grid=new T.GridHelper(1.95,39,0x71a59f,0x8ea7a9);
  grid.material.transparent=true;grid.material.opacity=.24;this.scene.add(grid);
  this.traces=color.map(c=>lines(c)(this.scene));
  this.frustum=new T.Group();this.scene.add(this.frustum);
  const frustumPoints=[];
  const corners=[[-.050,-.031,.053],[.050,-.031,.053],[.05,.031,.053],[-.05,.031,.053]].map(p=>vec(p));
  corners.forEach((a,j)=>{frustumPoints.push(new T.Vector3(),a,a,corners[(j+1)%4])});
  this.frustum.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(frustumPoints),new T.LineBasicMaterial({color:0x497994})));
  const module=new T.Mesh(new RoundedBoxGeometry(.055,.031,.021,2,.005),new T.MeshStandardMaterial({color:0x294453}));
  this.frustum.add(module);
 }
 resize(){
  const el=this.canvas,w=el.clientWidth,h=el.clientHeight,k=Math.min(devicePixelRatio,2,1536/Math.max(1,w));
  if(!w||!h)return;
  if(el.width!==Math.round(w*k)||el.height!==Math.round(h*k)){
   this.gl.setSize(Math.round(w*k),Math.round(h*k),false);
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  }
 }
 begin(clip){
  this.resize();this.clip=clip;
  const mid=clip.timeline[Math.floor(clip.timeline.length/2)];
  const start=clip.timeline[0];
  const horizontal=new T.Vector3(1,0,0).applyQuaternion(new T.Quaternion(...start.pose.slice(3)));
  this.east=horizontal.set(horizontal.x,0,-horizontal.z).normalize();
  this.forward=Y.clone().cross(this.east).normalize();
  const coords=clip.timeline.flatMap(r=>r.world.flat().map(display));
  const area=new T.Box3().setFromPoints(coords),where=area.getCenter(new T.Vector3());
  this.grid.position.set(where.x,area.min.y-.045,where.z);
  this.base=where;
  this.span=area.getSize(new T.Vector3()).length();
  this.home('orbit',mid,{mode:'raw',align:true});
 }
 aim(row,config){
  const sides=[0,1].map(k=>points(row,k,config.mode,config.align));
  const anchor=(j)=>centre(sides[j]??row.world[j].map(display));
  if(this.preset==='left'||this.preset==='right')return anchor(this.preset==='left'?0:1);
  return mean(anchor(0),anchor(1));
 }
 home(preset,row,config){
  this.resize();this.preset=preset;this.follow=preset!=='world';
  const focused=preset==='left'||preset==='right';
  const c=this.orbit,from=this.forward.clone().negate();
  const goal=this.follow?this.aim(row,config):this.base.clone().lerp(display(row.pose),.36);
  const distance=this.follow?(focused?.405:this.clip.episode===1?.93:.65):Math.max(this.span*1.6,1.48);
  const d=preset==='above'?from.multiplyScalar(.009).addScaledVector(Y,1):
     preset==='world'?this.east.clone().multiplyScalar(-1.45).addScaledVector(Y,.50).addScaledVector(from,.52):
     from.addScaledVector(this.east,.45).addScaledVector(Y,1.34);
  this.camera.position.copy(goal).addScaledVector(d.normalize(),distance/Math.min(1,this.camera.aspect*.84));
  c.target.copy(goal);c.update();
 }
 zoom(factor){
  const rel=subtract(this.camera.position,this.orbit.target);
  this.camera.position.copy(this.orbit.target).add(rel.setLength(clamp(rel.length()*factor,.105,3.7)));this.orbit.update();
 }
 move(yaw,tilt){
  const rel=new T.Spherical().setFromVector3(subtract(this.camera.position,this.orbit.target));
  rel.theta+=yaw;rel.phi=clamp(rel.phi+tilt,.03,Math.PI-.03);
  this.follow=false;this.camera.position.setFromSpherical(rel).add(this.orbit.target);this.orbit.update();
 }
 draw(n,config){
  this.resize();
  const {timeline}=this.clip;const row=timeline[n];
  this.parts.clear();
  const guide=config.compare&&config.mode!=='raw',trail=config.trail;
  for(const k of [0,1]){
   const glove=points(row,k,config.mode,config.align);
   if(glove)this.parts.hand(glove,k,true);
   if(guide)this.parts.ghost(points(row,k,'raw',false),config.dark);
   const past=[];
   if(trail)for(let j=n;j>=Math.max(0,n-33);j--){
    const prior=points(timeline[j],k,config.mode,config.align);
    if(!prior)break;
    past.push(prior[8]);
   }
   this.traces[k](past);
  }
  this.parts.flush();
  this.frustum.visible=this.preset==='world';
  const rot=new T.Quaternion(...row.pose.slice(3));
  this.frustum.position.copy(display(row.pose));
  this.frustum.quaternion.set(1,0,0,0).multiply(rot);
  if(this.follow){
   const goal=this.aim(row,config),offset=subtract(goal,this.orbit.target);
   this.orbit.target.copy(goal);this.camera.position.add(offset);this.orbit.update();
  }
  this.context.update(n,config.depth,this.camera,this.canvas.height);
  this.gl.render(this.scene,this.camera);
 }
}
