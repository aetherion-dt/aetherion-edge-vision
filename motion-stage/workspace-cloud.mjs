import * as T from 'three';

// Cells are in the original left camera. Zero is an invalid disparity.
// The texture is a depth atlas, 10 columns and 15 rows of 240 x 150 cells.
const W=240,H=150,capacity=W*H;
const canvas=(w,h)=>{
 const el=document.createElement('canvas');el.width=w;el.height=h;
 return el.getContext('2d',{willReadFrequently:true});
};
const linear=Float32Array.from({length:256},(_,j)=>new T.Color().setRGB(j/255,0,0,T.SRGBColorSpace).r);
const flip=new T.Quaternion(1,0,0,0);
export class WorkspaceCloud{
 constructor(scene,video){
  this.video=video;
  this.gray=canvas(W,H);this.rgb=canvas(W,H);
  const geometry=new T.BufferGeometry();
  const attr=(name,size)=>{
   const buffer=new T.BufferAttribute(new Float32Array(capacity*size),size);
   buffer.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,buffer);
   return buffer;
  };
  this.position=attr('position',3);this.color=attr('rgb',3);this.radius=attr('radius',1);
  this.shader=new T.ShaderMaterial({
   transparent:true,depthTest:true,depthWrite:false,
   uniforms:{px:{value:1}},
   vertexShader:`
    attribute vec3 rgb;
    attribute float radius;
    uniform float px;
    varying vec3 tint;
    void main(){
      tint=rgb;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(px*radius/max(.05,-mv.z),1.,16.);
    }`,
   fragmentShader:`
    varying vec3 tint;
    void main(){
      float d=length(gl_PointCoord-.5);
      if(d>.50)discard;
      gl_FragColor=vec4(tint,.79*(1.-smoothstep(.32,.5,d)));
      #include <colorspace_fragment>
    }`
  });
  this.cloud=new T.Points(geometry,this.shader);
  const count=320*200;
  this.mask=canvas(320,200);this.tones=canvas(320,200);
  const shell=new T.BufferGeometry();
  this.locations=new T.BufferAttribute(new Float32Array(count*3),3);
  this.shades=new T.BufferAttribute(new Float32Array(count*3),3);
  this.tri=new T.BufferAttribute(new Uint16Array(count*6),1);
  for(const attr of [this.locations,this.shades,this.tri])attr.setUsage(T.DynamicDrawUsage);
  shell.setAttribute('position',this.locations);shell.setAttribute('color',this.shades);shell.setIndex(this.tri);
  this.surface=new T.Mesh(shell,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.93,depthWrite:true,forceSinglePass:true}));
  this.surface.visible=false;this.surface.frustumCulled=false;scene.add(this.surface);
  this.cloud.visible=false;this.cloud.frustumCulled=false;this.cloud.renderOrder=1;
  scene.add(this.cloud);this.last=-1;
 }
 attach(image,data){
  this.atlas=image;this.data=data;this.last=-1;this.lastSurface=-1;
 }
 object(n){
  if(this.lastSurface===n)return;
  this.lastSurface=n;
  const row=this.data.timeline[n],K=this.data.camera;
  const [a,b,c,...q]=row.pose;
  this.surface.position.set(a,-b,-c);this.surface.quaternion.copy(flip).multiply(new T.Quaternion(...q).normalize());
  this.mask.drawImage(this.atlas.shell,n%10*320,(n/10|0)*200,320,200,0,0,320,200);
  this.tones.drawImage(this.video,0,0,this.video.videoWidth,this.video.videoHeight/2,0,0,320,200);
  const depth=this.mask.getImageData(0,0,320,200).data,clr=this.tones.getImageData(0,0,320,200).data;
  let count=0;
  const face=(i,j,k)=>{
   const x=depth[4*i],y=depth[4*j],z=depth[4*k];
   if(!x||!y||!z||Math.max(x,y,z)-Math.min(x,y,z)>3)return;
   this.tri.array[count++]=i;this.tri.array[count++]=j;this.tri.array[count++]=k;
  };
  for(let k=0;k<64000;k++){
   const value=depth[k*4];if(!value)continue;
   const x=k%320,y=k/320|0,z=.18+.004*value;
   this.locations.setXYZ(k,(x*6+2.5-K[0][2])*z/K[0][0],(y*6+2.5-K[1][2])*z/K[1][1],z);
   this.shades.setXYZ(k,linear[clr[k*4]],linear[clr[k*4+1]],linear[clr[k*4+2]]);
   if(x<319&&y<199){
    if(depth[(k+1)*4]&&depth[(k+320)*4])face(k,k+1,k+320);
    else{face(k,k+1,k+321);face(k,k+321,k+320)}
   }
   if(x>0&&y<199)face(k,k+320,k+319);
  }
  this.locations.needsUpdate=this.shades.needsUpdate=this.tri.needsUpdate=true;
  this.surface.geometry.setDrawRange(0,count);
 }
 update(n,on,view,height){
  const ready=this.atlas&&this.video.readyState>=2;
  this.surface.visible=Boolean(ready&&on==='surface'&&this.atlas.shell);
  if(this.surface.visible)this.object(n);
  const show=ready&&on==='points'&&this.atlas.stereo;
  this.cloud.visible=Boolean(show);if(!show)return;
  this.shader.uniforms.px.value=height*.5*view.projectionMatrix.elements[5];
  if(this.last===n)return;
  this.last=n;
  const frame=this.data.timeline[n];
  const [tx,ty,tz,...q]=frame.pose;
  this.cloud.position.set(tx,-ty,-tz);
  this.cloud.quaternion.copy(flip).multiply(new T.Quaternion(...q).normalize());
  this.gray.drawImage(this.atlas.stereo,(n%10)*W,Math.floor(n/10)*H,W,H,0,0,W,H);
  this.rgb.drawImage(this.video,0,0,this.video.videoWidth,this.video.videoHeight/2,0,0,W,H);
  const pix=this.rgb.getImageData(0,0,W,H).data;
  const levels=this.gray.getImageData(0,0,W,H).data;
  const K=this.data.camera;
  const focus=frame.camera.map(hand=>hand[9]);
  const f=K[0][0];let count=0;
  for(let j=0;j<capacity;j++){
   const val=levels[4*j];if(!val)continue;
   const z=.18+.004*val,x=((j%W)*8+4.5-K[0][2])*z/f,y=((j/W|0)*8+4.5-K[1][2])*z/f;
   const distTo=(p)=>(x-p[0])**2+(y-p[1])**2+(z-p[2])**2;
   const d=Math.min(distTo(focus[0]),distTo(focus[1]));
   if(d>.134)continue;
   const k=4*j;
   this.position.setXYZ(count,x,y,z);
   this.radius.setX(count,8.4*z/f*(1-.58*d/.134));
   this.color.setXYZ(count,linear[pix[k]],linear[pix[k+1]],linear[pix[k+2]]);
   count++;
  }
  this.cloud.geometry.setDrawRange(0,count);
  this.position.needsUpdate=this.radius.needsUpdate=this.color.needsUpdate=true;
 }
}
