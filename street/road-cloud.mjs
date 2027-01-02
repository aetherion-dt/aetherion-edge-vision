import * as T from 'three'
import {V,disposeGroup} from './primitives.mjs'
import {buffer64,decodeCloud,maskSection,sectionBits,world} from './road-motion.mjs'
import {three,terrain} from './road-section.mjs'

function surface(data){
  const {w,h}=data
  const coords=new Int16Array(buffer64(data.vertices,w*h*6).buffer)
  const g=new T.BufferGeometry(),uv=[],tri=[]
  g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(coords,x=>x*.01),3))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const index=j*w+i
    uv.push(i/(w-1),j/(h-1))
    if(j<h-1&&i<w-1)tri.push(index,index+1,index+w,index+w,index+1,index+w+1)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(tri)
  const m=new T.MeshBasicMaterial({color:0xffffff,alphaTest:.12,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=new T.Mesh(g,m)
  mesh.name=data.id
  mesh.visible=false
  return mesh
}
async function texture(data){
  const img=new Image()
  img.src='data:image/webp;base64,'+data.texture
  await img.decode()
  const tex=new T.Texture(img)
  tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true
  return tex
}

// Finite discs oriented with the measured surface normals. No learned or
// synthesised views are inserted where there are no observations.
function discs(data,dark){
  const n=data.count
  const buf=buffer64(data.buffer,n*12),v=new Int16Array(buf.buffer),s=new Int8Array(buf.buffer)
  const xyz=new Float32Array(3*n),rgb=new Uint8Array(3*n),normal=new Float32Array(3*n)
  const radius=new Float32Array(n)
  for(let i=0;i<n;i++){
    const id=i*12,j=i*3,p=i*6
    xyz[j]=-v[p+1]*.01;xyz[j+1]=v[p+2]*.01;xyz[j+2]=-v[p]*.01
    rgb[j]=buf[id+6];rgb[j+1]=buf[id+7];rgb[j+2]=buf[id+8]
    const a=s[id+10]/126,b=s[id+11]/126
    normal[j]=-b;normal[j+1]=Math.sqrt(Math.max(0,1-a*a-b*b));normal[j+2]=-a
    radius[i]=buf[id+9]*.001
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('tint',new T.BufferAttribute(rgb,3,true))
  g.setAttribute('axis',new T.BufferAttribute(normal,3))
  g.setAttribute('extent',new T.BufferAttribute(radius,1))
  const uniforms={linear:{value:0},range:{value:new T.Vector2(26,58)},focus:{value:new T.Vector3()},reveal:{value:0},pixels:{value:500},mist:{value:new T.Vector3(...(dark?[.071,.113,.145]:[.86,.91,.94]))}}
  const mat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute vec3 axis;
      attribute vec3 tint;
      attribute float extent;
      varying vec3 pointColor;
      varying vec2 across;
      varying float compression;
      uniform vec2 range;
      uniform float pixels;
      uniform float reveal;
      uniform vec3 focus;
      uniform vec3 mist;
      void main(){
        vec4 v = modelViewMatrix * vec4(position,1.0);
        vec3 norm = normalize(normalMatrix*axis);
        float d = max(-v.z,0.01);
        float facing = abs(dot(normalize(-v.xyz),norm));
        float pixelsWide = extent * pixels * projectionMatrix[1][1] / d;
        across = length(norm.xy)<.001 ? vec2(1,0) : normalize(norm.xy);
        compression = mix(.44,1.,facing);
        gl_PointSize = clamp(pixelsWide,1.45,16.);
        gl_Position = projectionMatrix*v;
        if(reveal>.5){
          vec3 target=(modelViewMatrix*vec4(focus,1.0)).xyz;
          vec3 axisToSubject=normalize(target);
          float a=dot(v.xyz,axisToSubject);
          float side=length(v.xyz-a*axisToSubject);
          if(reveal>1.5){
            // A tapered clearance in the presentation camera. The captured
            // views, visibility tests and detector inputs do not use it.
            float rangeToCar=length(target);
            float spread=clamp(a/rangeToCar,.135,1.);
            float front=smoothstep(.65,1.9,rangeToCar-a);
            float feather=1.-smoothstep(1.96*spread,3.06*spread,side);
            float keep=1.-front*feather;
            gl_PointSize*=keep;
            if(keep<.035)gl_Position=vec4(2.,2.,2.,1.);
          }else if(a<length(target)-.83){
            gl_PointSize*=smoothstep(.46,1.27,side);
            if(side<.49)gl_Position=vec4(2.,2.,2.,1.);
          }
        }
        pointColor = mix(tint,mist,smoothstep(range.x,range.y,d));
      }`,
    fragmentShader:`
      varying vec3 pointColor;
      varying vec2 across;
      varying float compression;
      uniform float linear;
      void main(){
        vec2 q = (gl_PointCoord-.5)*vec2(2.,-2.);
        float x = dot(q,across)/compression;
        float y = dot(q,vec2(-across.y,across.x));
        float r2=x*x+y*y;
        if (r2>1.) discard;
        gl_FragColor=vec4(pointColor,1.-smoothstep(.08,1.,r2));
        if(linear>.5)gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      }`,
    alphaToCoverage:true
  })
  return new T.Points(g,mat)
}
export function reconstructed(parent,data,dark,notify){
  const faces=data.surfaces.map(surface)
  const base=data.surfaces.find(row=>row.id==='road')
  const patches=base?.patch?surface(base):null
  if(patches){
    patches.name='coverage'
    patches.position.y=.032
    patches.material.depthWrite=false
    patches.renderOrder=2
    parent.add(patches)
  }
  const points=discs(data.foreground,dark)
  let dead=false
  parent.add(...faces,points)
  const layers=patches?[...faces,patches]:faces
  const ready=Promise.all(layers.map(async(mesh,k)=>{
    const map=await texture(mesh===patches?{texture:base.patch}:data.surfaces[k])
    if(dead){map.dispose();return}
    mesh.material.map=map;mesh.material.needsUpdate=true
    mesh.visible=mesh!==patches;notify()
  }))
  return {ready,
    arrange(cam,height,focus,survey=false,fog,linear=false,vehicle=false){
      points.material.uniforms.linear.value=linear?1:0
      if(fog){
        points.material.uniforms.range.value.set(fog.near,fog.far)
        const tint=fog.color.clone().convertLinearToSRGB()
        points.material.uniforms.mist.value.set(tint.r,tint.g,tint.b)
      }
      if(patches)patches.visible=survey&&!!patches.material.map
      points.material.uniforms.reveal.value=vehicle?2:focus?1:0
      if(focus)points.material.uniforms.focus.value.copy(focus)
      points.material.uniforms.pixels.value=height
      for(const mesh of faces){
        mesh.visible=!!mesh.material.map
        if(mesh.name==='right'&&cam.position.x>9.4)mesh.visible=false
        if(mesh.name==='left'&&cam.position.x< -23.4)mesh.visible=false
      }
    },
    dispose(){dead=true;disposeGroup(parent)}}
}

export function sliceLayer(parent,data){
  const s=data.section
  const maps=new Map()
  const w=s.w,h=s.h
  const array=new Uint8Array(w*h*4)
  const texture=new T.DataTexture(array,w,h,T.RGBAFormat,T.UnsignedByteType)
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=texture.minFilter=T.NearestFilter
  const material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,fog:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false,forceSinglePass:true})
  const g=new T.BufferGeometry(),verts=new Float32Array((w+1)*(h+1)*3),uv=[],tri=[]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const q=j*(w+1)+i
    uv.push(i/w,j/h)
    if(i<w&&j<h)tri.push(q,q+1,q+w+1,q+w+1,q+1,q+w+2)
  }
  g.setAttribute('position',new T.BufferAttribute(verts,3));g.setIndex(tri)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mat=new T.Mesh(g,material);mat.renderOrder=4;mat.frustumCulled=false;parent.add(mat)
  let last=null,current
  return (frame,indices)=>{
    const key=frame.k+':'+indices.join('.')
    if(key===last)return current
    last=key
    if(!maps.has(frame.k))maps.set(frame.k,sectionBits(s,frame.k))
    current=maskSection(s,maps.get(frame.k),indices)
    const {grid}=current
    const rig=frame.row.rig
    const colors=[[65,81,109,36],[250,109,44,149],[138,145,165,91],[10,197,176,69],[255,255,255,0]]
    for(let j=0,k=0;j<=h;j++)for(let i=0;i<=w;i++,k++){
      const x=s.x0+i*s.step,y=s.y0-j*s.step
      const px=rig.r[0][0]*x+rig.r[0][1]*y+rig.x
      const py=rig.r[1][0]*x+rig.r[1][1]*y+rig.y
      verts[k*3]=-py;verts[k*3+1]=terrain(px,py)+.036;verts[k*3+2]=-px
      if(i>=w||j>=h)continue
      const t=j*w+i
      const zone=grid[t],color=colors[zone],pos=t*4
      array.set(color,pos)
      if(zone===1&&(i+j)%6<2)array[pos+3]=211
      if(zone===0&&(i+j)%8<2)array[pos+3]=70
      if(zone===2&&((i+j)%3))array[pos+3]=35
    }
    texture.needsUpdate=true;g.attributes.position.needsUpdate=true
    return current
  }
}
export function laserSample(parent,model,dark){
  let prior=-1,cloud,last='',key
  const material=new T.PointsMaterial({size:.086,sizeAttenuation:true,vertexColors:true})
  const g=new T.BufferGeometry()
  const mesh=new T.Points(g,material)
  mesh.frustumCulled=false;parent.add(mesh)
  const signal=new T.Color(),accent=new T.Color(0xffae4c),body=new T.Color(0x28ccb4)
  const pos=new Float32Array(3*Math.max(...model.source.frames.map(f=>f.sample)))
  const colors=new Float32Array(pos.length)
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(colors,3))
  return function update(frame,indices){
    if(frame.k!==prior){
      prior=frame.k
      cloud=decodeCloud(model.source.frames[frame.k])
      const {xyz}=cloud
      const rig=frame.row.rig
      for(let i=0;i<xyz.length;i+=3){
        const p=world(rig,xyz.subarray(i,i+3))
        pos[i]=-p[1];pos[i+1]=p[2];pos[i+2]=-p[0]
      }
      g.attributes.position.needsUpdate=true
      g.setDrawRange(0,xyz.length/3)
      last=''
    }
    const bits=indices.reduce((n,i)=>n|(1<<i),0)
    key=bits+':'+frame.target.key
    if(last===key)return cloud
    last=key
    const {owners,intensity,masks}=cloud
    for(let n=0;n<owners.length;n++){
      const active=!!(masks[n]&bits)
      const high=owners[n]===frame.target.key+1
      if(high)signal.copy(accent)
      else if(owners[n])signal.copy(body).multiplyScalar(active?1.3:.51)
      else{
        const amount=Math.min(1,intensity[n]*.012)
        signal.setRGB(.23+.34*amount,.41+.31*amount,.54+.30*amount)
        if(!active)signal.multiplyScalar(.48)
      }
      signal.toArray(colors,3*n)
    }
    g.attributes.color.needsUpdate=true
    return cloud
  }
}
