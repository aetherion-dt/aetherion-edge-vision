import {distantRegions,completeGroup,plausible,describeBody,foreground,windows,regionPass,peopleInView,supported,changedShot,handAreas,handPass} from './regions.mjs';
import {assign,TrackSet,fitHands} from './continuity.mjs';
/**
 * Single-camera body observations. Image points are normalised independently
 * by width and height. World landmarks here are local to the hips.
 */
const bundle=globalThis.edgeModelFiles;
const base=bundle?'':new URL('./assets/vendor/', import.meta.url).href;
const resource=path=>bundle?.[path]??base+path;
const bound=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b,w=1)=>Math.hypot((a[0]-b[0])*w,a[1]-b[1]);
const avg=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2];
const valid=x=>Number.isFinite(x)?x:0;
const compact=v=>Math.round(1e5*valid(v))/1e5;
const coords=p=>[compact(p.x),compact(p.y),compact(p.z)];
const imageJoint=p=>[...coords(p),compact(p.visibility??1)];
const torso=x=>avg(avg(x[11],x[12]),avg(x[23],x[24]));
const size=p=>Math.max(.075,dist(p[11],p[23]),dist(p[12],p[24]));
function tint(ctx,xy) {
  const {width:w,height:h}=ctx.canvas;
  const x=bound(Math.round(xy[0]*w)-3,0,w-7), y=bound(Math.round(xy[1]*h)-3,0,h-7);
  const pixels=ctx.getImageData(x,y,7,7).data;
  const values=[[],[],[]];
  for(let i=0;i<pixels.length;i+=4)for(let c=0;c<3;c++)values[c].push(pixels[i+c]);
  return values.map(x=>x.sort((a,b)=>a-b)[24]);
}
// A small colour palette keeps the figure legible when a hand crosses the sternum.
export function palette(ctx,p){
 const shoulders=avg(p[11],p[12]),hips=avg(p[23],p[24]);
 const aspect=ctx.canvas.width/ctx.canvas.height;
 const v=dist(p[11],p[12],aspect);
 if(v<.04)return tint(ctx,avg(shoulders,torso(p)));
 const tints=[];
 for(const u of [.12,.28,.41])for(const h of [.16,.27,.73,.84]){
  const pos=[0,1].map(c=>(shoulders[c]*(1-u)+hips[c]*u)+(p[12][c]-p[11][c])*(h-.5)*(.96-.3*u));
  if(!pos.every(z=>z>.02&&z<.98))continue;
  if([13,14,15,16].some(k=>p[k][3]>.44&&dist(pos,p[k],aspect)<.15*v))continue;
  tints.push(tint(ctx,pos));
 }
 if(!tints.length)return tint(ctx,avg(shoulders,torso(p)));
 return [0,1,2].map(c=>tints.map(a=>a[c]).sort((a,b)=>a-b)[Math.floor((tints.length-1)*.5)]);
}
function sampleCrown(ctx,landmarks,last){
 const crown=landmarks[10],chin=landmarks[152],height=chin.y-crown.y;
 if(height*ctx.canvas.height<20||crown.y-height*.1<.02)return last;
 const dx=landmarks[454].x-landmarks[234].x;
 if(Math.abs(dx)*ctx.canvas.width<10)return last;
 const row=[-.28,-.12,0,.12,.28].map(k=>tint(ctx,[crown.x+dx*k,crown.y-height*.072]));
 const rgb=[0,1,2].map(j=>row.map(c=>c[j]).sort((x,y)=>x-y)[1]);
 if(Math.min(...rgb)>195)return last;
 return rgb.map((x,j)=>Math.round(last?.[j]!==undefined ? .85*last[j]+.15*x : x));
}

function expression(o,i) {
  const a=o.faceLandmarks[i],weights=Object.fromEntries(o.faceBlendshapes[i].categories.map(c=>[c.categoryName,c.score]));
  const scale=Math.max(.003,Math.abs(a[454].x-a[234].x));
  const yaw=bound((a[1].x-.5*(a[234].x+a[454].x))/scale*2.4,-1.2,1.2);
  const pitch=bound(((a[1].y-a[10].y)/Math.max(.01,a[152].y-a[10].y)-.54)*3,-.7,.7);
  const roll=Math.atan2(a[263].y-a[33].y,a[263].x-a[33].x);
  return {index:i,center:coords(a[1]).slice(0,2),value:[weights.jawOpen,(weights.mouthSmileLeft+weights.mouthSmileRight)*.5,weights.eyeBlinkLeft,weights.eyeBlinkRight,yaw,pitch,roll,(weights.browInnerUp+weights.browOuterUpLeft+weights.browOuterUpRight)/3].map(compact)};
}
const weights={
  "pair": {
    "url": "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite2/float16/1/efficientdet_lite2.tflite",
    "integrity": "sha256-XU6+wQKbyZB66tuee0rJyx2moZ0BrTdSEKmuGLoXMwI="
  },
  "people": {
    "url": "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite",
    "integrity": "sha256-S1kQACW+oSNahMEDiHmmzMyfbEn15BFE6R502Z54CZM="
  },
  "pose_landmarker_lite": {
    "url": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
    "integrity": "sha256-WZKeHR7pUodzXd2DOxnPSsRtKbx6/du/Z1PEWWkNV0o="
  },
  "pose_landmarker_full": {
    "url": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
    "integrity": "sha256-UTSjqtJ6WLk9oAiNQx82baNitE48z740YrOCeoOQEbE="
  },
  "hand_landmarker": {
    "url": "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
    "integrity": "sha256-+8KjAIDDxVcJO13fwzRpgTLrNBBEzO4yLM+LzzYHzeE="
  },
  "face_landmarker": {
    "url": "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    "integrity": "sha256-ZBhOIpsmMQe8K4BMZiXbE0H/K7cxh0sLzC/mVE4Lyf8="
  }
};
const files={
  wasmLoaderPath:resource('wasm/vision_wasm_internal.js'),
  wasmBinaryPath:resource('wasm/vision_wasm_internal.wasm')
};
async function loadModel(name) {
 if(bundle)return {modelAssetPath:resource(name+'.task')};
 const entry=weights[name];
 if(!entry)throw Error('Unsupported model');
 const res=await fetch(entry.url,{credentials:'omit',referrerPolicy:'no-referrer',integrity:entry.integrity});
 if(!res.ok)throw Error('Model request failed');
 return {modelAssetBuffer:new Uint8Array(await res.arrayBuffer())};
}
export class Detector {
  constructor(){this.tracks=new TrackSet();this.last=-10;}
  async start(quality='lite',maxPeople=2,detail=true){
    const {PoseLandmarker,FaceLandmarker,HandLandmarker,ObjectDetector}=await import(resource('vision_bundle.mjs'));
    this.scan=!bundle&&(quality==='group'||quality==='follow');
    this.group=quality==='group';
    this.mobile=quality==='follow';
    this.limit=maxPeople;this.frame=0;
    if(['group','follow'].includes(quality))quality=this.mobile?'lite':'full';
    const wasm=files;
    const ids=['pose_landmarker_'+quality,...(detail?['face_landmarker','hand_landmarker']:[])];
    const sources=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await loadModel(id)])));
    const options=name=>({runningMode:'VIDEO',baseOptions:{...sources[name],delegate:'CPU'}});
    this.body=await PoseLandmarker.createFromOptions(wasm,{...options('pose_landmarker_'+quality),runningMode:this.scan?'IMAGE':'VIDEO',numPoses:maxPeople,minPoseDetectionConfidence:this.scan?.26:.38,minPosePresenceConfidence:.39,minTrackingConfidence:.45});
    if(detail){
      this.face=await FaceLandmarker.createFromOptions(wasm,{...options('face_landmarker'),numFaces:maxPeople,outputFaceBlendshapes:true,minFaceDetectionConfidence:.40,minFacePresenceConfidence:.42});
      this.hands=await HandLandmarker.createFromOptions(wasm,{...options('hand_landmarker'),runningMode:this.scan?'IMAGE':'VIDEO',numHands:maxPeople*2,minHandDetectionConfidence:.33,minHandPresenceConfidence:.4});
    }
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(256,192):document.createElement('canvas');
    sheet.width=256;sheet.height=192;
    this.ctx=sheet.getContext('2d',{willReadFrequently:true,alpha:false});
    this.quality=quality;
    if(this.scan){
      const surface=(w,h)=>{
        const el=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
        el.width=w;el.height=h;return el;
      };
      this.patch=surface(36,24).getContext('2d',{willReadFrequently:true,alpha:false});
      this.checked=-10;this.pairUntil=-10;this.boxes=[];this.far=[];
      try{
        this.locator=await ObjectDetector.createFromOptions(wasm,{
          baseOptions:await loadModel(this.mobile?'people':'pair'),categoryAllowlist:['person'],scoreThreshold:.22,maxResults:6
        });
      }catch{this.locator=null}
      this.region=surface(336,336);
    }
  }
  close(){for(const k of ['body','face','hands','locator']){this[k]?.close();this[k]=null;}this.tracks.reset();}
  observe(source,t){
    const w=source.videoWidth||source.width,h=source.videoHeight||source.height, aspect=w/h;
    const tick=Math.max(this.last+1,100+Math.round(t*1000));this.last=tick;
    const body=this.scan?this.body.detect(source):this.body.detectForVideo(source,tick);
    this.ctx.drawImage(source,0,0,256,192);
    const extract=(j,world)=>{
      const p=j.map(imageJoint),m=torso(p),span=size(p);
      const shirt=palette(this.ctx,p);
      return {p,local:world.map(coords),m,span,shirt,observed:shirt,face:null,hands:[null,null]};
    };
    let detections=body.landmarks.map((j,i)=>extract(j,body.worldLandmarks[i]))
      .filter(x=>x.p.filter(q=>q[3]>.45).length>=5);
    let cut=false;
    if(this.scan){
      this.patch.drawImage(source,0,0,36,24);
      const rgb=this.patch.getImageData(0,0,36,24).data;
      cut=changedShot(rgb,this.previous);
      this.previous=rgb;
      if(cut){
        this.tracks.reset();this.checked=-10;this.pairUntil=-10;this.boxes=[];this.far=[];
      }
      if(this.locator&&t-this.checked>=(this.mobile?.44:.235)){
        const rows=this.locator.detect(source).detections;
        this.boxes=peopleInView(rows,w,h);
        if(this.group)this.far=distantRegions(rows,w,h);
        this.checked=t;
        if(this.boxes.length>=2)this.pairUntil=t+3;
      }
      const main=detections.map(x=>describeBody(x,aspect));
      let pool=foreground(main,aspect,this.limit);
      if(t<=this.pairUntil&&pool.length<this.limit){
        const areas=windows(pool,this.tracks.active,t,aspect,this.frame++);
        if(t-this.checked<.17){
          for(const box of this.boxes){
            if(pool.some(a=>supported(a,[box],aspect)))continue;
            areas.unshift(box);
          }
        }
        for(const area of areas.slice(0,this.mobile?1:4)){
          const found=regionPass(this.body,this.region,source,area,extract);
          const ok=found.filter(a=>supported(a,this.boxes,aspect)||
            this.tracks.active.some(b=>t-b.t<.39&&dist(a.m,b.m,aspect)<b.span*1.04)||
            (a.span>.102&&a.strength>.84));
          pool=foreground([...pool,...ok],aspect,this.limit);
          if(pool.length===this.limit)break;
        }
      }
      if(this.locator&&t>this.pairUntil)pool=pool.slice(0,1);
      detections=pool.length?pool:main.slice(0,1);
      if(this.group&&this.locator){
        const areas=[...this.boxes,...this.far];
        const prior=detections.filter(p=>plausible(p,areas,aspect));
        detections=completeGroup(prior,areas,aspect,box=>regionPass(this.body,this.region,source,box,extract));
      }
    }
    const poses=this.tracks.update(detections,t,aspect);
    if(poses.length&&this.face){
      const f=this.face.detectForVideo(source,tick);
      assign(f.faceLandmarks.map((_,i)=>expression(f,i)),poses,(a,b)=>dist(a.center,b.p[0],aspect)/b.span,.52,(a,b)=>{b.face=a.value;b.crown=sampleCrown(this.ctx,f.faceLandmarks[a.index],b.crown)});
      const hRes=this.scan?this.hands.detect(source):this.hands.detectForVideo(source,tick);
      const wide=hRes.landmarks.map(x=>x.map(coords));
      const local=[];
      if(this.scan){
        const requests=handAreas(poses,wide,aspect,h);
        for(const area of requests.slice(0,this.mobile?1:4)){
          const hand=handPass(this.hands,this.region,source,area);
          if(hand)local.push(hand);
        }
      }
      fitHands(poses,wide.concat(local),aspect);
      for(const p of poses)p.cropped=p.hands.map(hand=>!!hand&&local.includes(hand));
    }
    this.tracks.finish(poses);
    return {t:compact(t),cut,regions:!!this.locator,people:poses.map(({id,p,local,shirt,observed,face,hands,crown,cropped,inferred,crossing,rejoined})=>
      ({id,p,local,shirt,observed,face,hands,crown,cropped,inferred,crossing,rejoined}))};
  }
}


// Two synchronised, letterboxed views in one 16:9 file. No shared camera
// calibration is inferred across the cut.
export class SplitRecording {
  async start(quality='full'){
    this.readers=[];
    for(const x of [0,1]){
      const d=new Detector();await d.start(quality,1,true);
      const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(640,360):document.createElement('canvas');
      canvas.width=640;canvas.height=360;
      this.readers.push({d,x,canvas,c:canvas.getContext('2d',{alpha:false,willReadFrequently:true})});
    }
  }
  observe(source,t){
    const width=source.videoWidth||source.width,height=source.videoHeight||source.height;
    const people=[];
    for(const {d,canvas,c,x} of this.readers){
      c.drawImage(source,width*.5*x,height*.25,width*.5,height*.5,0,0,640,360);
      const toFrame=([u,v,z,...conf])=>[compact((x+u)*.5),compact(.25+v*.5),compact(z*.5),...conf];
      for(const person of d.observe(canvas,t).people){
        person.id=1+x;person.p=person.p.map(toFrame);
        person.hands=person.hands.map(h=>h?.map(toFrame)??null);
        people.push(person);
      }
    }
    return {t:compact(t),people};
  }
  close(){this.readers.forEach(r=>r.d.close());}
}


// Box coordinates are full-frame pixels. A missing detection creates a gap.
export class BoxedPose{
  async setup(){
    const {PoseLandmarker}=await import(resource('vision_bundle.mjs'));
    this.graph=await PoseLandmarker.createFromOptions(files,{
      runningMode:'IMAGE',numPoses:1,minPoseDetectionConfidence:.28,minPosePresenceConfidence:.32,
      baseOptions:await loadModel('pose_landmarker_full')
    });
    this.pad=document.createElement('canvas');
    this.pad.width=this.pad.height=448;
    this.ctx=this.pad.getContext('2d',{willReadFrequently:true,alpha:false});
  }
  read(source,t,boxes){
    const ctx=this.ctx,people=[],w=source.width,h=source.height;
    for(const {key,box,p:strength} of boxes){
      const [x,y,right,bottom]=box,d=1.22*Math.max(right-x,bottom-y),u=(x+right-d)*.5,v=(y+bottom-d)*.5;
      ctx.fillStyle='#727876';ctx.fillRect(0,0,448,448);
      const k=448/d,margin=(right-x)*.16;
      ctx.drawImage(source,x-margin,v,right-x+2*margin,d,(x-margin-u)*k,0,(right-x+2*margin)*k,448);
      const detection=this.graph.detect(this.pad);
      if(!detection.landmarks.length)continue;
      const localPicture=detection.landmarks[0].map(imageJoint);
      const p=localPicture.map(([a,b,c,score])=>[compact((u+a*d)/w),compact((v+b*d)/h),compact(c*d/w),score]);
      const [cx,cy]=torso(p);
      if(cx*w<x-margin||cx*w>right+margin||cy*h<y||cy*h>bottom)continue;
      const shirt=palette(ctx,localPicture);
      people.push({id:key+1,p,local:detection.worldLandmarks[0].map(coords),shirt,face:null,hands:[null,null],detector:strength});
    }
    return {t,people};
  }
  close(){this.graph.close();}
}
