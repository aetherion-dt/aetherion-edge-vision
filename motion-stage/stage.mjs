import * as THREE from 'three';
import {OrbitControls} from './assets/vendor/OrbitControls.js';
import {buildFigure} from './figure.mjs';
import {clamp,median,chains,project,skeleton,mix,metrics} from './solve.mjs';

function groundLines(){
  const group=new THREE.Group();
  for(const major of [false,true]){
    const a=[];
    for(let n=-18;n<=18;n++){
      const k=n*.25;if((n%4===0)!==major)continue;
      a.push(k,0,-4.5,k,0,4.5,-4.5,0,k,4.5,0,k);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
    const m=new THREE.LineBasicMaterial({color:0x619c9b,transparent:true,opacity:major?.21:.09,depthWrite:false});
    group.add(new THREE.LineSegments(g,m));
  }
  const ring=new THREE.Mesh(new THREE.RingGeometry(.51,.526,100),new THREE.MeshBasicMaterial({color:0x0d9980,transparent:true,opacity:.52,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.002;group.add(ring);
  const inner=new THREE.Mesh(new THREE.RingGeometry(.528,.63,96),new THREE.MeshBasicMaterial({color:0x21ae90,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false}));
  inner.rotation.x=-Math.PI/2;group.add(inner);
  return {group,ring,inner};
}
function shadowTexture(){
  const a=document.createElement('canvas');a.width=a.height=128;const g=a.getContext('2d');
  const grad=g.createRadialGradient(64,64,0,64,64,63);
  grad.addColorStop(0,'rgba(9,38,51,.33)');grad.addColorStop(.46,'rgba(9,45,55,.14)');grad.addColorStop(1,'rgba(9,36,51,0)');
  g.fillStyle=grad;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(a);
}
function slip(tex){
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  sh.rotation.x=-Math.PI/2;return sh;
}
function strokes(g,lists,pts,colour,weight,radius){
  g.lineCap='round';g.lineJoin='round';g.strokeStyle=colour;g.lineWidth=weight;g.fillStyle='#f8ffff';
  const seen=new Set();
  for(const indices of lists){
    let move=true;g.beginPath();
    for(const k of indices){
      const p=pts[k];if(!p||p[2]<.28){move=true;continue}
      if(move)g.moveTo(p[0],p[1]);else g.lineTo(p[0],p[1]);
      seen.add(k);move=false;
    }
    g.stroke();
  }
  if(!radius)return;
  g.lineWidth=weight*.7;
  for(const i of seen){
    const p=pts[i];g.beginPath();g.arc(p[0],p[1],radius,0,Math.PI*2);g.fill();g.stroke();
  }
}
const palette=['#57f4d0','#ffb459','#97bbff','#ff92c1'];
export class VideoStage {
  constructor(screen){
    this.screen=screen;
    this.ctx=screen.getContext('2d');
  }
  configure(clip){this.clip=clip;this.resize()}
  resize(){
    const h=Math.round(this.screen.clientHeight*Math.min(2,devicePixelRatio||1));
    this.screen.height=Math.max(h,4);
    this.screen.width=Math.max(Math.round(h*(this.clip?.aspect||16/9)),4);
  }
  plot(frame,mode,src,fingers){
    const ctx=this.ctx,W=this.screen.width,H=this.screen.height;
    ctx.clearRect(0,0,W,H);if(mode==='clean')return;
    const pointer=p=>[p[0]*W,p[1]*H,p[3]??1];
    ctx.save();ctx.shadowBlur=2;ctx.shadowColor='#002837';
    const s=clamp(W/640,.8,2.7);
    const taken=[];
    for(const a of frame.people){
      const ink=palette[(a.id-1)%palette.length];
      const projected=a.xyz.map(v=>[...project(v,this.clip.focal,this.clip.aspect),0,v[3]]);
      const positions=((src==='gem'||src==='dual')?projected:a.p).map(pointer);
      strokes(ctx,skeleton,positions,ink,1.45*s,2.5*s);
      if(fingers)for(const [index,hand] of a.fingers.entries())if(hand){
        const pts=hand.map(k=>pointer(project(k,this.clip.focal,this.clip.aspect)));
        const held=a.inferred?.[index],rescan=a.cropped?.[index];
        ctx.save();
        if(held)ctx.setLineDash([3*s,2*s]);
        strokes(ctx,chains,pts,held?'#ffb052':rescan?'#7ff7ec':'#ffdfad',s,held?0:.98*s);
        ctx.restore();
      }
      const anchor=positions[0];const label='T'+String(a.id).padStart(2,'0');
      const other=frame.people.find(q=>q!==a);
      const adjacent=other&&((src==='gem'||src==='dual')?
        project(other.xyz[0],this.clip.focal,this.clip.aspect)[0]:other.p[0][0]);
      const leftward=other?anchor[0]<adjacent*W:anchor[0]>W/2;
      const left=clamp(anchor[0]+(leftward?-61:25)*s,1,W-s*39);
      let top=clamp(anchor[1]-s*41,3,H-20*s);
      if(taken.some(([x,y])=>Math.abs(left-x)<39*s&&Math.abs(top-y)<21*s)){
        top+=top+43*s<H?22*s:-22*s;
      }
      taken.push([left,top]);
      ctx.beginPath();ctx.moveTo(anchor[0],anchor[1]-4*s);
      ctx.lineTo(left+18*s,top+9*s);ctx.strokeStyle=ink;ctx.lineWidth=s;ctx.stroke();
      ctx.fillStyle='#072331da';ctx.beginPath();ctx.roundRect(left,top,s*36,s*18,5*s);ctx.fill();
      ctx.fillStyle=ink;ctx.font='bold '+s*10+'px ui-monospace,monospace';ctx.fillText(label,left+7*s,top+12*s);
    }
    ctx.restore();
  }
  draw(frame,opts){
    this.plot(frame,opts.overlay,opts.source,opts.hands);
  }
}

export class Stage extends VideoStage{
  constructor(view,screen,dirty){
    super(screen);this.view=view;
    this.pins=view.parentNode.querySelector('#trackPins');
    this.engine=new THREE.WebGLRenderer({canvas:view,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
    this.engine.setClearColor(0x000000,0);this.engine.outputColorSpace=THREE.SRGBColorSpace;
    this.scene=new THREE.Scene();this.world=new THREE.Group();this.scene.add(this.world);
    const sky=new THREE.HemisphereLight(0xf1fbff,0xb6ccd6,1.76);this.scene.add(sky);
    const ray=(color,p,y,z,k)=>{const a=new THREE.DirectionalLight(color,k);a.position.set(p,y,z);this.scene.add(a)};
    ray(0xffeedb,3,6,4,2.25);ray(0xb5e4ff,-4,1.2,-3,1.51);ray(0xffeff7,-1,2,3,.37);
    const g=groundLines();this.ground=g;this.world.add(g.group);
    this.free=new THREE.PerspectiveCamera(34,1,.015,70);
    this.match=new THREE.PerspectiveCamera(41,1,.02,75);
    this.orbit=new OrbitControls(this.free,view);const c=this.orbit;
    c.enableDamping=true;c.dampingFactor=.16;c.rotateSpeed=.72;c.zoomSpeed=.9;c.panSpeed=.74;c.screenSpacePanning=true;
    c.minPolarAngle=.01;c.maxPolarAngle=Math.PI*.94;
    c.addEventListener('change',dirty);c.addEventListener('start',()=>{if(!this.clip?.inspection)this.follow=false;dirty()});
    const active=new Set();
    view.addEventListener('pointerdown',e=>{
      active.add(e.pointerId);
      if(active.size>1||e.button===2||e.ctrlKey||e.metaKey||e.shiftKey)this.follow=false;
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>active.delete(e.pointerId));
    this.tex=shadowTexture();this.pool=[];this.frame=null;
    this.trace=[];this.curves=[0,1].map((_,i)=>{
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(3*55),3));
      const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:i?0xff823b:0x039980,transparent:true,opacity:.78}));
      line.frustumCulled=false;this.world.add(line);return line;
    });
  }
  configure(clip) {
    this.clip=clip;this.frame=null;this.match.aspect=clip.aspect;
    this.match.fov=THREE.MathUtils.radToDeg(2*Math.atan(.5/clip.focal));
    this.match.updateProjectionMatrix();
    this.world.position.y=0;
    this.ground.group.position.set(clip.origin[0],clip.ground,clip.origin[2]);
    this.resize();this.reset();
  }
  resize(){
    const w=Math.max(2,this.view.clientWidth),h=Math.max(2,this.view.clientHeight),s=Math.min(2,devicePixelRatio||1,1490/w);
    this.W=Math.round(w*s);this.H=Math.round(h*s);
    this.engine.setSize(this.W,this.H,false);
    this.free.aspect=w/h;this.free.updateProjectionMatrix();
    const h2=Math.round(this.screen.clientHeight*s);
    this.screen.width=Math.max(Math.round(h2*(this.clip?.aspect||1.777)),4);this.screen.height=Math.max(h2,4);
  }
  tagActors(frame){
    const surface=this.pins;
    if(!surface)return;
    const enabled=this.clip.paired||frame.people.length>1;
    surface.hidden=!enabled;
    if(!enabled)return;
    const w=this.view.clientWidth,h=this.view.clientHeight;
    if(w<70||h<70)return;
    if(surface.width!==this.W||surface.height!==this.H){
      surface.width=this.W;surface.height=this.H;
    }
    const g=surface.getContext('2d'),taken=[];
    g.setTransform(this.W/w,0,0,this.H/h,0,0);g.clearRect(0,0,w,h);
    g.font='bold 11px ui-monospace,monospace';
    g.textBaseline='middle';g.textAlign='center';
    const heads=frame.people.map(p=>({p,q:new THREE.Vector3(...p.xyz[0]).project(this.free)}))
      .filter(({q})=>Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<=1)
      .sort((a,b)=>a.q.x-b.q.x);
    for(const [index,{p,q}] of heads.entries()){
      const x=(1+q.x)*w*.5,y=(1-q.y)*h*.5;
      const toLeft=heads.length>1?index===0:x>w*.5;
      const offset=toLeft?-41:41;
      let u=clamp(x+offset,20,w-20),v=clamp(y-26,15,h-15);
      if(v<42&&u<155)v=44;
      if(v<48&&u>w-124)v=48;
      if(taken.some(([a,b])=>Math.abs(a-u)<41&&Math.abs(b-v)<22)){
        v+=v+40<h?24:-24;
      }
      taken.push([u,v]);
      g.beginPath();g.moveTo(x+(toLeft?-5:5),y-6);g.lineTo(u,v);
      g.lineWidth=1;g.strokeStyle='#4b717c';g.stroke();
      g.beginPath();g.roundRect(u-17,v-9,34,18,6);
      g.fillStyle='#102937ef';g.fill();
      g.fillStyle=palette[(p.id-1)%palette.length];
      g.fillText('T'+String(p.id).padStart(2,'0'),u,v+.5);
    }
  }
  poseAt(frame){
    if(frame&&this.clip.inspection){
      const focus=this.clip.inspection.at(frame.t);
      if(focus)return new THREE.Vector3(...focus);
    }
    if(!frame?.people.length)return new THREE.Vector3(...this.clip.origin);
    const centers=frame.people.map(p=>{
      const m=metrics(p);
      let focus=this.clip.upper?m.neck:mix(m.base,m.neck,.14);
      if(this.clip.upper)focus=[focus[0],focus[1]-.066,focus[2]];
      return focus;
    });
    return new THREE.Vector3(...[0,1,2].map(k=>median(centers.map(p=>p[k]))));
  }
  reset(axis='orbit'){
    const c=this.orbit,q=this.clip;
    this.focus=null;this.follow=true;this.preset=axis;
    c.enableDamping=false;c.update();c.enableDamping=true;
    c.target.copy(this.poseAt(this.frame));
    if(!q.upper&&!this.frame?.people?.length)c.target.y=q.ground+.87;
    const r=q.upper?.619:q.ids.length>1?Math.min(1.62,Math.max(1.18,q.radius*.88)):1.035;
    const d=(axis==='top'?1.12:1)*r/Math.tan(Math.PI*this.free.fov/360)/Math.min(1,this.free.aspect*1.25);
    const dir=axis==='side'?[1,.075,0]:axis==='top'?[0,1,.015]:axis==='front'?[0,.05,1]:[.88,.39,1.36];
    const distance=q.inspection?Math.max(d,q.inspection.fit(dir,this.free.aspect,this.free.fov)):d;
    this.free.position.set(...dir).normalize().multiplyScalar(distance).add(c.target);
    c.minDistance=q.upper?.19:.33;c.maxDistance=27;c.update();this.lastTarget=c.target.clone();
  }
  focusHand(frame){
    const a=frame.people.find(a=>a.fingers.some(Boolean));if(!a)return false;
    const index=a.fingers.findIndex(Boolean);
    const pivot=new THREE.Vector3(...a.fingers[index][9]);
    const direction=this.free.position.clone().sub(this.orbit.target).normalize();
    if(direction.z<.2)direction.set(.6,.27,1).normalize();
    this.free.position.copy(pivot).addScaledVector(direction,.67);this.orbit.target.copy(pivot);
    this.focus=[a.id,index];this.follow=true;this.orbit.update();return true;
  }
  zoom(factor){
    const c=this.orbit;
    const v=this.free.position.clone().sub(c.target),d=v.length();
    this.free.position.copy(c.target).addScaledVector(v.normalize(),clamp(d*factor,c.minDistance,c.maxDistance));c.update();
  }
  updateCamera(frame) {
    if(!this.follow||(!frame.people.length&&!this.clip.inspection))return;
    let goal=this.poseAt(frame);
    if(this.focus){
      const [k,j]=this.focus,p=frame.people.find(p=>p.id===k);
      if(!p)return;
      goal=new THREE.Vector3().fromArray(p.fingers[j]?.[9]??p.xyz[15+j]);
    }else if(!this.clip.upper&&!this.clip.inspection){
        const figures=frame.people.map(p=>metrics(p));
        const top=median(frame.people.map(p=>Math.max(p.xyz[0][1]+.17,p.xyz[11][1]+.06,p.xyz[23][1]+.10)));
        goal.y=this.preset==='top'?this.clip.ground+.32:clamp((this.clip.ground+top)*.5,this.clip.ground+.24,this.clip.ground+.93);
        if(figures.length===1)goal.x=figures[0].base[0]*.69+frame.people[0].xyz[0][0]*.31;
      }
    const delta=goal.sub(this.orbit.target);
    this.orbit.target.add(delta);this.free.position.add(delta);
  }
  draw(frame,opts){
    this.frame=frame;const c=this.clip;
    while(this.pool.length<frame.people.length){
      const fig=buildFigure(this.pool.length);
      const shadow=slip(this.tex);this.scene.add(fig.root);this.world.add(shadow);
      this.pool.push({...fig,shadow});
    }
    for(const [i,person] of this.pool.entries()){
      const a=frame.people[i];person.root.visible=!!a;person.shadow.visible=!!a&&!c.upper;
      if(!a)continue;
      person.apply(a,c.upper,opts.hands,opts.colour);
      const pos=metrics(a).base;
      person.shadow.scale.set(.96,.74,1);
      person.shadow.position.set(pos[0],c.ground+.004,pos[2]);
      if(i===0){
        for(const mark of [this.ground.ring,this.ground.inner]){
          mark.position.x=pos[0]-c.origin[0];mark.position.z=pos[2]-c.origin[2];mark.visible=!c.upper&&frame.people.length===1;
        }
      }
    }
    this.ground.group.visible=!c.upper&&frame.people.length>0;
    this.curves.forEach((line,i)=>{
      line.visible=!!opts.trail; if(!line.visible)return;
      const a=line.geometry.attributes.position;
      const frames=c.frames??[];
      let last=frames.length-1;
      while(last>0&&frames[last].t>frame.t+.0001)last--;
      let n=0;
      for(let j=last;j>=0&&j>last-40&&frame.t-frames[j].t<=1.3;j--){
        const f=frames[j],actor=f?.people.find(b=>b.id===frame.people[0]?.id);
        if(!actor||actor.xyz[15+i][3]<.29)break;
        const p=actor.xyz[15+i];a.setXYZ(n++,p[0],p[1],p[2]);
      }
      a.needsUpdate=true;line.geometry.setDrawRange(0,n);
    });
    this.updateCamera(frame);this.orbit.update();
    if(opts.overlay==='avatar'){
      this.world.visible=false;
      this.engine.render(this.scene,this.match);
      this.ctx.clearRect(0,0,this.screen.width,this.screen.height);
      this.ctx.drawImage(this.view,0,0,this.screen.width,this.screen.height);
      this.world.visible=true;
    }else super.draw(frame,opts);
    this.engine.render(this.scene,this.free);this.tagActors(frame);
  }
}
