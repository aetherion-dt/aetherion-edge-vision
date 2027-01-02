import * as T from 'three'
import {artKeys,plate,brush} from './road-brush.mjs'

const shader=`
  varying vec2 st;
  void main(){
    st=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
  }`

export function artRenderer(renderer){
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
  const raw=new T.WebGLRenderTarget(1,1,{depthTexture:depth,samples:4})
  const silhouettes=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const solid=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false})
  const level=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,
    minFilter:T.LinearMipmapLinearFilter})
  const plane=new T.PlaneGeometry(2,2)
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniform=value=>({value})
  const planes=uniform(new T.Vector2())
  const recording=new T.Texture()
  recording.generateMipmaps=false
  recording.minFilter=recording.magFilter=T.LinearFilter
  const params={
    recorded:uniform(null),useImage:uniform(false),crop:uniform(new T.Vector2(1,1)),
    opposite:uniform(new T.Vector2(.5,.5)),
    planes,sceneRGB:uniform(raw.texture),zBuffer:uniform(depth),
    objectZ:uniform(silhouettes.depthTexture),photo:uniform(level.texture),cut:uniform(0),grain:uniform(1),
    firstChoice:uniform(0),secondChoice:uniform(0),size:uniform(new T.Vector2()),
    falloff:uniform(new T.Vector2()),
    eye:uniform(new T.Vector3()),ahead:uniform(new T.Vector3()),
    axisX:uniform(new T.Vector3()),axisY:uniform(new T.Vector3()),car:uniform(new T.Vector3())
  }
  const pass=src=>{
    const mat=new T.ShaderMaterial({uniforms:params,vertexShader:shader,fragmentShader:src,
      depthWrite:false,depthTest:false,transparent:false,blending:T.NoBlending})
    const obj=new T.Mesh(plane,mat)
    obj.frustumCulled=false
    return obj
  }
  const pre=pass(plate),finish=pass(brush)
  function render(scene,cam,width,height,options,frame,mobile){
    const {art,before='clear',cut=0,quality=1}=options
    const w=Math.max(2,Math.round(width*quality))
    const h=Math.max(2,Math.round(height*quality))
    const proj=cam.projectionMatrix.elements
    const im=options.exposure
    params.useImage.value=!!im
    if(im){
      if(recording.image!==im){
        recording.image=im
        recording.needsUpdate=true
      }
      const aspect=w*im.naturalHeight/(h*im.naturalWidth)
      params.crop.value.set(Math.min(1,aspect),Math.min(1,1/aspect))
      const [u,v]=options.pivot||[.5,.5]
      params.opposite.value.set(u,1-v)
      params.recorded.value=recording
    }else params.recorded.value=null
    raw.setSize(w,h);level.setSize(w,h);silhouettes.setSize(w,h)
    planes.value.set(cam.near,cam.far)
    params.firstChoice.value=Math.max(0,artKeys.indexOf(before))
    params.secondChoice.value=Math.max(0,artKeys.indexOf(art))
    params.cut.value=cut
    params.size.value.set(w,h)
    params.falloff.value.set(scene.fog.near,scene.fog.far)
    params.eye.value.copy(cam.position)
    params.axisX.value.setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(1/proj[0])
    params.axisY.value.setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(1/proj[5])
    params.ahead.value.setFromMatrixColumn(cam.matrixWorld,2).multiplyScalar(-1)
      .addScaledVector(params.axisX.value,proj[8]).addScaledVector(params.axisY.value,proj[9])
    params.car.value.set(-frame.rig.y,0,-frame.rig.x)
    const mask=cam.layers.mask
    const previous=scene.overrideMaterial
    try{
      // Draw traffic into a depth-only reference pass. The final brush
      // protects only visible silhouettes, retaining occlusion by the city.
      mobile.traverse(m=>m.layers.enable(3))
      cam.layers.set(3)
      scene.overrideMaterial=solid
      renderer.setRenderTarget(silhouettes)
      renderer.render(scene,cam)
    }finally{
      cam.layers.mask=mask
      scene.overrideMaterial=previous
      renderer.setRenderTarget(null)
    }
    try{
      renderer.setRenderTarget(raw);renderer.render(scene,cam)
      renderer.setRenderTarget(level);renderer.render(pre,camera)
    }finally{
      renderer.setRenderTarget(null)
    }
    renderer.render(finish,camera)
  }
  function dispose(){
    recording.dispose();plane.dispose();solid.dispose();silhouettes.dispose()
    raw.dispose();level.dispose()
    pre.material.dispose();finish.material.dispose()
  }
  return {render,dispose}
}
