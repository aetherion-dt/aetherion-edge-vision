// Coordinates in this module are normalised to the original camera image.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b,r)=>Math.hypot(r*(a[0]-b[0]),a[1]-b[1]);
const mean=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const core=[11,12,23,24];
const score=p=>p[3]??1;

export function describeBody(q,r){
  const shoulder=mean(q.p[11],q.p[12]),hip=mean(q.p[23],q.p[24]);
  const m=mean(shoulder,hip),span=Math.max(dist(hip,shoulder,r),dist(q.p[11],q.p[12],r)*.89,.04);
  const strength=core.reduce((s,k)=>s+score(q.p[k]),0)/core.length;
  return {...q,shoulder,hip,m,span,strength};
}

const different=(a,b,r)=>{
  const h=Math.max(a.span,b.span);
  const centre=dist(a.m,b.m,r)/h;
  const upper=dist(a.shoulder,b.shoulder,r)/h;
  const head=dist(a.p[0],b.p[0],r)/h;
  return centre>.56&&upper>.48&&head>.38;
};
const within=(a,u,l=0,h=1)=>a[u]>=l&&a[u]<=h;
const trust=a=>a.strength+.15*(a.p[0][3]??0)+.06*Math.min(1,a.span/.19);

export function foreground(observations,r,limit){
  const good=observations.filter(a=>within(a.m,0)&&within(a.shoulder,1,-.16,1.09)&&
     a.span>.083&&a.strength>.48&&a.p.filter(j=>score(j)>.55).length>8);
  good.sort((a,b)=>trust(b)-trust(a));
  const result=[];
  for(const a of good){
    if(result.length>=limit)break;
    if(result.every(b=>different(a,b,r)&&a.span>.42*b.span))result.push(a);
  }
  return result;
}

export function windows(main,tracks,t,r,frame){
  const work=[];
  const add=(x,y,h,width)=>{
    if(x<.01||x>.99||y<-.1||y>1.16)return;
    if(work.some(a=>dist(a,[x,y],r)<h*.12))return;
    work.push([x,y,h,width]);
  };
  for(const q of tracks){
    const dt=t-q.t;
    if(dt<0||dt>.59)continue;
    const m=q.m.map((v,j)=>v+Math.min(.25,dt)*q.velocity[j]);
    if(main.some(x=>dist(m,x.m,r)<q.span*.62))continue;
    add(m[0],m[1]+.32*q.span,clamp(q.span*(dt>.22?5.1:4.28),.38,1.42),q.span*(dt>.28?2.55:1.98));
  }
  const a=main[0];
  if(a){
    const span=clamp(a.span,.107,.28);
    const dir=frame%2?1:-1;
    for(const sign of [dir,-dir]){
      const d=sign*span/r;
      add(a.m[0]+d*(frame%3===0?1.49:1.0),a.m[1]+.21*span,clamp(4.9*span,.62,1.35),span*2.04);
    }
  }else{
    const k=frame%3;
    for(const x of [.5,.28,.72])add(x,.52,k===0?1.1:.87,.68);
  }
  return work;
}

export function regionPass(graph,canvas,source,area,extract){
  const w=source.videoWidth||source.width,h=source.videoHeight||source.height;
  const [mx,my,d,extent]=area;
  const size=d*h,left=mx*w-size/2,top=my*h-size/2;
  const strip=Math.min(extent*h,size),margin=(size-strip)/2;
  const side=canvas.width,ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
  ctx.fillStyle='#757677';ctx.fillRect(0,0,side,side);
  ctx.drawImage(source,left+margin,top,strip,size,side*margin/size,0,side*strip/size,side);
  const output=graph.detect(canvas);
  return output.landmarks.map((points,i)=>{
    const p=points.map(k=>({...k,x:(left+k.x*size)/w,y:(top+k.y*size)/h,z:k.z*size/w}));
    return describeBody(extract(p,output.worldLandmarks[i]),w/h);
  }).filter(q=>Math.abs(q.m[0]*w-mx*w)<strip*.44&&Math.abs(q.m[1]-my)<.33*d);
}

// The box detector and the landmark model are independent. A recent pair
// authorises extra searches, never the output of a second skeleton by itself.
export function peopleInView(detections,width,height){
  const rows=[];
  for(const {boundingBox:b,categories} of detections){
    if(!b||!(Math.max(b.width,b.height)>=height*.295))continue;
    // Crops cut by a side wall often contain only furniture or a limb.
    const edge=b.originX<width*.015||b.originX+b.width>width*.985;
    if(!((categories?.[0]?.score??0)>=(edge?.45:.26)))continue;
    const mx=(b.originX+.5*b.width)/width,my=(b.originY+.5*b.height)/height;
    if(mx<=0||mx>=1||my<=0||my>=1)continue;
    const d=Math.max(b.width,b.height)/height;
    const rect=[mx,my,d*1.23,Math.min(d*1.17,b.width/height*1.23)];
    if(rows.some(r=>dist(r,rect,width/height)<.16*Math.min(d,r[2])))continue;
    rows.push(rect);
  }
  return rows;
}

export function changedShot(data,last){
  if(!last || last.length!==data.length)return false;
  let active=0,l1=0;
  for(let k=0;k<data.length;k+=4){
    const delta=(Math.abs(data[k]-last[k])+Math.abs(data[k+1]-last[k+1])+Math.abs(data[k+2]-last[k+2]))/3;
    if(delta>32)active++;
    l1+=delta;
  }
  return active>data.length*.094&&l1>data.length*7.5;
}

export function supported(candidate,boxes,r){
  return boxes.some(([x,y,d,w])=>Math.abs(x-candidate.m[0])*r<w*.56&&
     Math.abs(y-candidate.m[1])<d*.39&&candidate.span>d*.137);
}

// A smaller figure can warrant a second pass even if it is too far away
// for the full-frame landmark detector. Retain the original boxes for pairs.
export function distantRegions(rows,width,height){
  const areas=[];
  for(const {boundingBox:b,categories} of rows){
    if(!b||b.height<height*.2||b.height>=height*.295||b.width>b.height*.88)continue;
    if((categories?.[0]?.score??0)<.38||b.originX<=0||b.originX+b.width>=width)continue;
    const d=b.height/height, w=b.width/height;
    const area=[(b.originX+b.width*.5)/width,(b.originY+b.height*.5)/height,d*1.31,Math.max(.45*d,w*1.28)];
    if(!areas.some(a=>dist(a,area,width/height)<.17*d))areas.push(area);
  }
  return areas;
}

export function plausible(a,boxes,r){
  // Upright and prone poses can be proposed by either model. An inverted
  // torso over scene structure needs independent evidence of a person.
  const inverted=a.hip[1]<a.shoulder[1]-.4*a.span;
  return !inverted||supported(a,boxes,r);
}

function fits(a,area,r){
  const [x,y,d,w]=area;
  return Math.abs(x-a.m[0])*r<=.46*w&&Math.abs(y-a.m[1])<d*.27&&
    a.span>d*.147&&a.span<d*.47&&Math.abs(a.p[0][0]-x)*r<=.6*w;
}

// Require an injective match. An overlapping crop may refine a person
// already in view, but two detections of that person cannot support a third.
export function distinctSupport(people,areas,r){
  function match(i,taken){
    if(i===people.length)return true;
    return areas.some((box,j)=>!taken.includes(j)&&fits(people[i],box,r)&&match(i+1,[...taken,j]));
  }
  return match(0,[]);
}

export function completeGroup(primary,areas,r,read){
  const pool=primary.slice();
  if(pool.length>=3||areas.length<=pool.length)return pool;
  const free=areas.filter(box=>!pool.some(a=>fits(a,box,r)));
  for(const box of free.slice(0,2)){
    if(pool.length===3)break;
    const found=read(box).filter(a=>a.strength>.78&&a.span>.052&&a.p[0][3]>.52&&
      a.p.filter(j=>score(j)>.55).length>=12&&a.hip[1]>a.shoulder[1]+a.span*.33&&
      fits(a,box,r)&&pool.every(q=>different(a,q,r))&&distinctSupport([...pool,a],areas,r));
    found.sort((a,b)=>trust(b)-trust(a));
    if(found.length)pool.push(found[0]);
  }
  return pool;
}

// A visible wrist gives a small search area, not evidence of finger pose.
// Fail closed if the hand is too small or another wrist lies in that area.
export function handAreas(poses,existing,r,height){
  const slots=poses.flatMap(({p,span})=>[0,1].map(k=>({p,k,span,w:p[15+k]})));
  return slots.flatMap(slot=>{
    const {p,k,span,w}=slot;
    if(score(w)<.56||!within(w,0)||!within(w,1)||span*height<55)return [];
    if(existing.some(h=>dist(h[0],w,r)<span*.34))return [];
    if(slots.some(q=>slot!==q&&score(q.w)>.35&&dist(w,q.w,r)<.34*span))return [];
    const hints=[p[17+k],p[19+k],p[21+k]].filter(x=>score(x)>.45&&dist(w,x,r)<span*.62);
    if(!hints.length)return [];
    const centre=[0,1].map(i=>w[i]*.3+.7*hints.reduce((s,q)=>s+q[i],0)/hints.length);
    const side=clamp(Math.max(span*.77,3.6*dist(w,centre,r)),.115,1.08);
    return [{centre,side,w,span}];
  });
}

export function handPass(graph,canvas,frame,area){
  const w=frame.videoWidth||frame.width,h=frame.videoHeight||frame.height,r=w/h;
  const side=area.side*h,left=w*area.centre[0]-side*.5,top=h*area.centre[1]-side*.5;
  const g=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
  g.fillStyle='#777';g.fillRect(0,0,canvas.width,canvas.height);
  g.drawImage(frame,left,top,side,side,0,0,canvas.width,canvas.height);
  const result=graph.detect(canvas);
  for(const points of result.landmarks){
    const pose=points.map(p=>[(left+p.x*side)/w,(top+p.y*side)/h,p.z*side/w]);
    if(pose.length!==21)continue;
    const palm=dist(pose[0],pose[9],r)/area.span;
    if(palm>.063&&palm<.365&&dist(pose[0],area.w,r)<area.span*.25)return pose;
  }
  return null;
}
