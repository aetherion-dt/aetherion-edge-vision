import * as T from 'three';
import {OrbitControls} from './assets/vendor/OrbitControls.js';
import {RoundedBoxGeometry} from './assets/vendor/RoundedBoxGeometry.js';
import {Geometry} from './hands-scene.mjs';

const vec=(...args)=>new T.Vector3(...args);
const up=vec(0,1,0);
const material=(color,roughness=.56,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
const plain=color=>new T.MeshBasicMaterial({color});
function shape(host,form,finish,x=0,y=0,z=0) {
 const ob=new T.Mesh(form,finish);ob.position.set(x,y,z);
 ob.castShadow=ob.receiveShadow=!finish.transparent;host.add(ob);return ob;
}
const slab=(g,t,x,y,z,a=0,b=0,c=0,r=.002)=>shape(g,new RoundedBoxGeometry(x,y,z,2,r),t,a,b,c);
const ring=(g,t,r,d=.0015)=>{
 const circle=shape(g,new T.TorusGeometry(r,d,6,56),t);circle.rotation.x=Math.PI*.5;
 circle.castShadow=false;return circle;
};
const group=(parent,...p)=>{
 const child=new T.Group();if(p.length)child.position.set(...p);parent.add(child);return child;
};
const find=(rgb,k=0)=>new T.Color().setRGB(rgb[k]/255,rgb[k+1]/255,rgb[k+2]/255,T.SRGBColorSpace);
const swatches=Float32Array.from({length:256},(_,i)=>find([i,i,i]).r);

class DepthView {
 constructor(parent,video) {
  this.video=video;
  this.cache=new Map();
  const source=document.createElement('canvas');source.width=192;source.height=120;
  this.surface=source.getContext('2d',{willReadFrequently:true,alpha:false});
  const form=new T.BufferGeometry();
  const attribute=key=>{
   const a=new T.BufferAttribute(new Float32Array(192*120*3),3);
   form.setAttribute(key,a);a.setUsage(T.DynamicDrawUsage);return a;
  };
  this.p=attribute('position');this.tint=attribute('color');
  this.cloud=new T.Points(form,new T.PointsMaterial({vertexColors:true,size:.0125,transparent:true,opacity:.84}));
  const hull=new T.BufferGeometry();
  hull.setAttribute('position',this.p);hull.setAttribute('color',this.tint);
  this.index=new T.BufferAttribute(new Uint16Array(6*192*120),1);
  this.index.setUsage(T.DynamicDrawUsage);hull.setIndex(this.index);
  this.skin=new T.Mesh(hull,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  this.skin.frustumCulled=false;
  this.cloud.add(this.skin);
  this.ids=new Int32Array(192*120);
  this.cloud.frustumCulled=false;this.cloud.visible=false;parent.add(this.cloud);
 }
 async load(clip,n) {
  const k=Math.trunc(n/120), id=clip+'-'+k;
  if(!this.cache.has(id)) {
   const img=new Image();img.src='./assets/workbench/'+id+'.png';
   this.cache.set(id,img.decode().then(()=>img));
  }
  return this.cache.get(id);
 }
 show(i,atlas,config,camera,orientation) {
  const g=this.surface,[f,cx,cy]=config;
  g.drawImage(atlas,i%10*192,Math.floor(i%120/10)*120,192,120,0,0,192,120);
  const mask=g.getImageData(0,0,192,120).data;
  g.drawImage(this.video,0,0,192,120);
  const rgb=g.getImageData(0,0,192,120).data;
  let n=0;
  for(let j=0;j<192*120;j++) {
   const v=mask[4*j];this.ids[j]=v?n:-1;
   if(!v)continue;
   const d=.18+v*.004;
   this.p.setXYZ(n,((j%192)*5+2-cx)*d/f,((j/192|0)*5+2-cy)*d/f,d);
   this.tint.setXYZ(n,swatches[rgb[j*4]],swatches[rgb[j*4+1]],swatches[rgb[j*4+2]]);
   n++;
  }
  let count=0;
  const tri=(a,b,c)=>{
    if(this.ids[a]<0||this.ids[b]<0||this.ids[c]<0)return;
    const v=mask[a*4],w=mask[b*4],u=mask[c*4];
    if(Math.max(v,w,u)-Math.min(v,w,u)>6)return;
    this.index.array[count++]=this.ids[a];
    this.index.array[count++]=this.ids[b];
    this.index.array[count++]=this.ids[c];
  };
  for(let j=0;j<192*119;j++){
    if(j%192===191)continue;
    tri(j,j+192,j+1);tri(j+1,j+192,j+193);
  }
  this.index.needsUpdate=true;this.skin.geometry.setDrawRange(0,count);
  this.p.needsUpdate=this.tint.needsUpdate=true;
  this.cloud.geometry.setDrawRange(0,n);
  this.cloud.position.copy(camera);this.cloud.quaternion.copy(orientation);
  this.cloud.visible=true;
 }
}
function createTray(g,x,z,l,w) {
 const surface=group(g,x,0,z), colour=material(0x397d86,.3,.2);
 const wall=new T.MeshStandardMaterial({color:0x88dddf,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
 slab(surface,material(0xbadbd8),l,.006,w,0,.004,0,.002);
 for(const s of [-1,1]){
  slab(surface,wall,l,.060,.003,0,.031,w*.50*s);
  slab(surface,wall,.003,.060,w,l*.5*s,.031,0);
  slab(surface,colour,l+.002,.003,.004,0,.061,w*.5*s);
  slab(surface,colour,.004,.003,w,l*.5*s,.061,0);
  for(const i of [-1,1])slab(surface,colour,.003,.056,.003,l*.5*s,.031,w*.5*i);
 }
 return surface;
}
function createBoard(g,w,d) {
 const board=group(g);
 slab(board,material(0x76a4c4,.54,.01),w,.012,d,0,-.005,0,.0058);
 const edges=material(0x45749a,.48,.02);
 for(const s of [-1,1]){
  slab(board,edges,w-.024,.0018,.0028,0,.001,d*.44*s);
  slab(board,edges,.0028,.0018,d*.88,w*.46*s,.001,0);
 }
 return board;
}
function portion(parent,n) {
 const slices=group(parent);
 const carrot=material(0xea641a,.74),core=material(0xffaa31,.83),rim=material(0xff8620);
 for(let i=0;i<n;i++){
   const disc=group(slices,(i-(n-1)*.5)*.010,0,0);disc.rotation.z=Math.PI/2;
   shape(disc,new T.CylinderGeometry(.017,.016,.009,18),carrot);
   shape(disc,new T.CylinderGeometry(.014,.014,.0098,18),rim);
   shape(disc,new T.CylinderGeometry(.008,.008,.010,16),core);
 }
 return slices;
}
function strokes(scene,color,alpha) {
 const pos=new T.BufferAttribute(new Float32Array(3*2880),3).setUsage(T.DynamicDrawUsage);
 const form=new T.BufferGeometry();form.setAttribute('position',pos);
 const object=new T.LineSegments(form,new T.LineBasicMaterial({color,transparent:true,opacity:alpha}));
 object.frustumCulled=false;scene.add(object);
 return points=>{
   const count=Math.min(points.length,pos.count);
   for(let i=0;i<count;i++)pos.setXYZ(i,points[i].x,points[i].y,points[i].z);
   pos.needsUpdate=true;form.setDrawRange(0,count);
 };
}
export class Workbench {
 constructor(canvas,video,invalidate) {
  this.canvas=canvas;this.video=video;this.invalidate=invalidate;
  this.context=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  this.context.shadowMap.enabled=true;this.context.shadowMap.type=T.PCFShadowMap;
  this.camera=new T.PerspectiveCamera(32,1,.015,9);
  this.orbit=new OrbitControls(this.camera,canvas);
  this.orbit.minDistance=.18;this.orbit.maxDistance=3.4;
  this.orbit.maxPolarAngle=1.52;this.orbit.minPolarAngle=.035;
  this.orbit.addEventListener('change',invalidate);
  this.scene=new T.Scene();
  this.scene.add(new T.HemisphereLight(0xfff9eb,0xc2d5e6,1.92));
  const key=new T.DirectionalLight(0xfff9e8,2.05);
  key.position.set(-.8,1.7,1.1);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-.9,right:.9,top:.86,bottom:-.86,near:.06,far:4.2});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.0018;key.shadow.bias=-.0003;
  const rim=new T.DirectionalLight(0xcbe0ff,1.13);rim.position.set(1,.55,-1);
  this.scene.add(key,rim);
  this.hands=new Geometry(this.scene);
  for(const [name,batch] of Object.entries(this.hands.layers)){
   batch.castShadow=!['light','pointer','reference','dot'].includes(name);
  }
  this.surface=material(0xe2ebea,.86);
  this.edge=material(0x5f7985,.56,.27);
  this.accent=plain(0x007c76);
  this.deck=group(this.scene);
  this.mark=ring(this.scene,plain(0x118779),.045,.0022);
  this.baseMark=ring(this.scene,plain(0x46747c),.043,.0014);
  this.course=strokes(this.scene,0x008778,.95);
  this.stem=strokes(this.scene,0x138778,.95);
  this.ghosts=strokes(this.scene,0x517da6,.51);
  this.cloud=new DepthView(this.scene,video);
  this.ray=Array.from({length:43},()=>shape(this.scene,new T.SphereGeometry(.0032,8,7),this.accent));
  this.registered=new T.PerspectiveCamera(64,1,.06,5);
 }
 resize(){
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
  if(!w||!h)return;
  const k=Math.min(2,devicePixelRatio,1520/Math.max(w,h));
  if(this.canvas.width!==Math.round(w*k)||this.canvas.height!==Math.round(h*k)){
   this.context.setSize(Math.round(w*k),Math.round(h*k),false);
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  }
 }
 theme(dark){
  this.surface.color.set(dark?0x203f4a:0xe3eeef);
  this.edge.color.set(dark?0x3f6875:0x698694);
  this.accent.color.set(dark?0x74fae0:0x006157);
  this.mark.material.color.set(dark?0x76ffdc:0x008672);
  this.baseMark.material.color.set(dark?0x7be4da:0x31787c);
 }
 inSpace(p){
  return vec(...p).multiplyScalar(.001).sub(this.offset).applyQuaternion(this.turn);
 }
 build(name,config,record){
  this.name=name;this.record=record;this.custom=!!config.custom;
  const moving=!this.custom&&name==='return';
  const a=vec(...config.start).multiplyScalar(.001), b=vec(...config.end).multiplyScalar(.001);
  const axis=moving?vec(-.35,0,-.937).normalize():a.clone().sub(b).setY(0).normalize();
  const north=vec(0,-1,0),z=axis.clone().cross(north).normalize();
  this.turn=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,north,z)).invert();
  this.offset=a.clone().lerp(b,.50).setY(this.custom?Math.max(a.y,b.y)+.025:moving?.854:.841);
  const src=this.inSpace(config.start), dst=this.inSpace(config.end);
  this.from=src;this.to=dst;this.high=moving;
  if(this.study){
    this.study.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material && ![this.edge,this.surface].includes(o.material))o.material.dispose();});
    this.deck.remove(this.study);
  }
  const station=this.study=group(this.deck);
  const length=this.custom?Math.max(.74,Math.abs(dst.x-src.x)+.42):moving?.85:1.22,depth=moving?.72:.54;
  this.scale=this.custom?Math.max(.8,length/1.18):moving?.78:.98;
  slab(station,this.surface,length,.029,depth,0,-.016,0,.012);
  slab(station,this.edge,length-.005,.012,depth-.005,0,-.033,0,.005);
  const rules=new T.GridHelper(1.4,28,0x54747e,0x7d959b);
  rules.material.transparent=true;rules.material.opacity=.25;
  rules.scale.z=depth/1.4;rules.scale.x=length/1.4;rules.position.y=.0001;station.add(rules);
  for(const s of [-1,1])for(const z of [-1,1]){
   const x=(length*.5-.036)*s,y=(depth*.5-.036)*z;
   slab(station,this.edge,.026,.001,.003,x,.0006,y);
   slab(station,this.edge,.003,.001,.026,x,.0006,y);
  }
  if(this.custom){
    const location=(pos,color)=>{
      const radius=config.horizontal*.001;
      const base=shape(station,new T.CylinderGeometry(radius,radius,.008,56),material(color),pos.x,pos.y-.023,pos.z);
      ring(base,plain(0xd6fcf6),radius*.85,.0018).position.y=.005;
    };
    location(src,0x487888);location(dst,0x188879);
    this.samples=[];
    this.payload=shape(station,new T.SphereGeometry(.018,24,14),material(0xf59024));
    this.look('free');return;
  }
  this.board=createBoard(station,moving?.251:.262,moving?.187:.195);
  this.board.position.copy(src).setY(.013);
  const tray=createTray(station,dst.x,dst.z,.20,.245);
  if(!moving) {
    for(let k=0;k<3;k++) {
      const item=shape(tray,new T.CylinderGeometry(.018,.026,.159,14),material(0xef8527),-.066+.043*k,.03,-.016);
      item.rotation.x=Math.PI*.5;item.rotation.z=k*.07;
    }
    this.samples=Array.from({length:4},(_,i)=>{
      const p=portion(station,3);
      p.rotation.z=Math.PI/2;p.position.set(src.x+(i%2-.5)*.052,.034,src.z+(Math.floor(i/2)-.5)*.055);return p;
    });
    this.payload=portion(station,4);
  }else{
    this.samples=[];
  }
  this.look('free');
 }
 look(mode) {
  this.resize();
  this.mode=mode;
  this.orbit.enabled=mode!=='sensor';
  const zoom=Math.max(1,1.68/this.camera.aspect);
  const scale=this.scale;
  const offset=mode==='over'?vec(0,1.54,.06):mode==='side'?vec(.06,.12,1.4):this.high?vec(-.37,1.14,.71):vec(.17,.81,1.02);
  const target=vec(0,this.high?.084:.103,0);
  this.orbit.target.copy(target);
  this.camera.position.copy(target).addScaledVector(offset,zoom*scale);
  this.orbit.update();
 }
 zoom(ratio){
  if(!this.orbit.enabled)return;
  const pos=this.camera.position,aim=this.orbit.target;
  pos.sub(aim).multiplyScalar(ratio).add(aim);
  this.orbit.update();
 }
 rotate(x,y) {
  if(!this.orbit.enabled)return;
  const dir=this.camera.position.clone().sub(this.orbit.target);
  const sphere=new T.Spherical().setFromVector3(dir);
  sphere.theta+=x;sphere.phi+=y;
  this.camera.position.setFromSpherical(sphere).add(this.orbit.target);this.orbit.update();
 }
 project(p){
  const q=p.clone().project(this.mode==='sensor'?this.registered:this.camera);
  return [(1+q.x)/2,(1-q.y)/2,q.z];
 }
 sightline(camera,view){
  const [fx,cx,cy]=this.record.cal, sensor=this.registered;
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight, scale=Math.min(w/960,h/600);
  const intrinsics=fx*scale, x=w*.5+(cx-480)*scale,y=h*.5+(cy-300)*scale;
  sensor.position.copy(camera);
  sensor.quaternion.copy(view).multiply(new T.Quaternion(1,0,0,0));
  const n=sensor.near/intrinsics;
  sensor.projectionMatrix.makePerspective(-x*n,(w-x)*n,y*n,(y-h)*n,sensor.near,sensor.far);
  sensor.projectionMatrixInverse.copy(sensor.projectionMatrix).invert();
 }

 draw(report,i,layer,atlas) {
  this.resize();
  const row=report.rows[i],sample=this.record.frames[i];
  const {cycles,rows}=report;
  const pose=sample.head,location=vec(...pose.slice(0,3)).sub(this.offset).applyQuaternion(this.turn);
  const cameraToWorld=this.turn.clone().multiply(new T.Quaternion(...pose.slice(3)).normalize());
  this.sightline(location,cameraToWorld);
  const gritty=layer==='depth' && !!atlas;
  this.deck.visible=!gritty;
  this.cloud.cloud.visible=false;
  if(gritty)this.cloud.show(i,atlas,this.record.cal,location,cameraToWorld);
  this.hands.clear();
  row.hands.forEach((joints,side)=>{
    if(!joints)return;
    const q=joints.map(p=>this.inSpace(p));
    if(row.repaired[side])this.hands.ghost(q,true);
    else this.hands.hand(q,side,false);
  });
  this.hands.flush();
  const locationMm=row.endpoint||row.point;
  const point=locationMm?this.inSpace(locationMm):null;
  const active=cycles[row.cycle];
  if(this.custom){
    this.payload.visible=!!point;
    if(point)this.payload.position.copy(point);
  }else if(this.high){
    this.board.visible=!!point;
    if(point) {
      this.board.position.copy(point);this.board.position.y=Math.max(.013,point.y);
      if(sample.axes) {
        const [a,b]=sample.axes.map(x=>vec(...x).normalize().applyQuaternion(this.turn));
        this.board.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,a.clone().cross(b).normalize()));
      }
    }
  }else{
    this.samples.forEach((s,k)=>{
      s.visible=k>=cycles.filter(c=>c.lift<=i).length;
    });
    this.payload.visible=!!point && !!active && row.mode!=='withdraw';
    if(this.payload.visible){
      this.payload.position.copy(point).setY(Math.max(.028,point.y));
      if(row.hands.every(Boolean)){
        const [a,b]=row.hands.map(h=>this.inSpace(h[4]));
        this.payload.quaternion.setFromUnitVectors(vec(1,0,0),b.sub(a).normalize());
      }
    }
  }
  const highlight=point && (row.endpoint||row.mode!=='withdraw');
  this.mark.visible=this.baseMark.visible=!!highlight;
  const down=[];
  if(highlight){
    this.mark.position.copy(point).setY(Math.max(point.y,.025));
    this.mark.scale.setScalar(this.high?1.4:1);
    this.baseMark.position.copy(point).setY(.006);
    for(let z=.017;z<point.y-.01;z+=.016)down.push(point.clone().setY(z),point.clone().setY(z+.007));
  }
  this.stem(down);
  const trace=[],archive=[],beads=[];
  for(const run of cycles){
    if(run.lift>i)continue;
    const selected=run===active;
    const limit=Math.min(i,run.drop??run.arrival??i);
    const key=selected?trace:archive;
    for(let n=run.grip;n<limit;n++){
      const a=rows[n],b=rows[n+1];
      if(!a?.point||!b?.point||a.mode==='missing'||b.mode==='missing')continue;
      if(a.observed&&b.observed||n%2===0)key.push(this.inSpace(a.point),this.inSpace(b.point));
      if(selected && (n-run.grip)%3===0 && a.observed)beads.push(this.inSpace(a.point));
    }
  }
  this.course(trace);this.ghosts(archive);
  this.ray.forEach((dot,j)=>{dot.visible=!!beads[j];if(dot.visible)dot.position.copy(beads[j]);});
  this.context.render(this.scene,this.mode==='sensor'?this.registered:this.camera);
  return {item:highlight ? this.project(point) : null,
    start:this.project(this.from.clone().add(vec(0,0,.161))),
    end:this.project(this.to.clone().add(vec(0,0,.164)))};
 }
}
