// Compute the path of the inspection camera independently from the exported motion.
// Missing observations contribute no points. A cut starts a separate framing window.
const axis=[0,1,2];
const norm=v=>{const d=Math.hypot(...v);return v.map(x=>x/d)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>axis.map(i=>a[(i+1)%3]*b[(i+2)%3]-b[(i+1)%3]*a[(i+2)%3]);
export function framing(frames,rate,cuts){
 let shot=0;
 const samples=frames.map((f,i)=>{
   const prev=frames[i-1];
   if(prev&&(cuts.some(t=>prev.t<t&&t<=f.t)||!f.people.some(a=>prev.people.some(b=>a.id===b.id))))shot++;
   const points=[];
   for(const actor of f.people){
     const p=actor.xyz;
     for(const j of [0,11,12,13,14,15,16,23,24,25,26,27,28,31,32]){
       if(j!==0&&p[j][3]<.19)continue;
       points.push(p[j].slice(0,3));
     }
     points.push([p[0][0],p[0][1]+.15,p[0][2]]);
   }
   const center=points.length?axis.map(k=>{
      const q=points.map(v=>v[k]);
      return .5*(Math.min(...q)+Math.max(...q));
   }):null;
   return {points,center,shot};
 });
 const span=Math.ceil(rate*.45);
 for(const [i,sample] of samples.entries()){
   const sum=[0,0,0];let weights=0;
   for(let j=Math.max(0,i-span);j<=Math.min(i+span,samples.length-1);j++){
     const s=samples[j];
     if(!s.center||s.shot!==sample.shot)continue;
     const w=Math.exp(-.5*((i-j)/(.17*rate))**2);
     for(const k of axis)sum[k]+=s.center[k]*w;
     weights+=w;
   }
   sample.target=weights?sum.map(v=>v/weights):null;
 }
 function at(t){
    const i=Math.max(0,Math.min(t*rate,samples.length-1));
    const a=samples[Math.floor(i)],b=samples[Math.ceil(i)];
    if(!a.target||!b.target||a.shot!==b.shot)return i%1<.5?a.target:b.target;
    const u=i%1;
    return axis.map(k=>a.target[k]*(1-u)+b.target[k]*u);
 }
 // Use a fixed lens and distance for a preset. No scale jumps when a track drops out.
 function fit(direction,aspect,fov){
    const forward=norm(direction),right=norm(cross([0,1,0],forward)),up=cross(forward,right);
    const slope=Math.tan(fov*Math.PI/360);
    let distance=0;
    for(const {points,target} of samples){
      if(!target)continue;
      for(const v of points){
        const q=axis.map(i=>v[i]-target[i]),near=dot(q,forward);
        const reach=Math.max((Math.abs(dot(q,up))+.092)/.87,(Math.abs(dot(q,right))+.115)/(.9*aspect));
        distance=Math.max(distance,near+reach/slope);
      }
    }
    return distance;
 }
 return {at,fit};
}
