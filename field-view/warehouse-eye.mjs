import * as T from 'three'
import {rad} from './sight.mjs'
import {disposeGroup} from './primitives.mjs'

// First render an oversize pinhole image, then invert the fitted lens model.
// Use sensor coordinates with the origin at the upper left, also for the
// measured RGB images. Digital zoom crops this model instead of moving the rig.
export function eyePass(renderer,dark) {
  const screen=new T.Scene()
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const camera=new T.PerspectiveCamera(70,1,.064,65)
  const target=new T.WebGLRenderTarget(1200,900,{depthBuffer:true})
  const u={
    src:{value:target.texture},
    crop:{value:new T.Vector2(1,1)},
    center:{value:new T.Vector2(.5,.5)},
    focal:{value:new T.Vector2(1,1)},
    radial:{value:new T.Vector2()},
    edge:{value:new T.Vector2()},
    tint:{value:new T.Color(dark?0x17282f:0xdbe4e7)},
    shift:{value:new T.Vector2()}
  }
  const mat=new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 loc;
      void main(){
        loc=vec2(uv.x,1.0-uv.y);
        gl_Position=vec4(position.xy,0.0,1.0);
      }`,
    fragmentShader:`varying vec2 loc;
      uniform sampler2D src;
      uniform vec2 crop,center,focal,radial,edge,shift;
      uniform vec3 tint;
      void main(){
        vec2 st=(loc-0.5)*crop+0.5;
        vec2 q=(st+shift-center)/focal;
        vec2 p=q;
        for(int i=0;i<9;i++){
          float d=dot(p,p);
          p=q/(1.0+d*(radial.x+d*radial.y));
        }
        vec2 tx=0.5+vec2(p.x,-p.y)*0.5/edge;
        vec3 underlying=texture2D(src,clamp(tx,vec2(0.0),vec2(1.0))).rgb;
        vec2 outside=max(abs(tx-0.5),abs(st+shift-0.5));
        gl_FragColor=vec4(max(outside.x,outside.y)>0.5?tint:underlying,1.0);
        #include <colorspace_fragment>
      }`
  })
  const board=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  board.frustumCulled=false
  screen.add(board)
  function draw(scene,s,lensAspect,scale,focus){
    const aspect=s.aspect||16/9
    const a=Math.max(1,lensAspect/aspect),b=Math.max(1,aspect/lensAspect)
    camera.position.set(s.x,s.h,s.z)
    camera.rotation.set(-s.tilt*rad,-s.yaw*rad,(s.roll||0)*rad,'YXZ')
    const x=s.tx*(s.intrinsics?1.3:1.002),y=s.ty*(s.intrinsics?1.3:1.002)
    camera.aspect=x/y;camera.fov=2*Math.atan(y)/rad
    camera.updateProjectionMatrix()
    u.edge.value.set(x,y)
    u.crop.value.set(a/scale,b/scale)
    const max=.5*(1-1/scale)
    const offset=k=>focus?Math.max(-max,Math.min(max,focus[k]-.5)):0
    u.shift.value.set(offset(0),offset(1))
    const K=s.intrinsics
    if(K) {
      u.focal.value.set(K[2]/K[0],K[3]/K[1])
      u.center.value.set(K[4]/K[0],K[5]/K[1])
      u.radial.value.set(K[6],K[7])
    }else{
      u.focal.value.set(.5/s.tx,.5/s.ty)
      u.center.value.set(.5,.5)
      u.radial.value.set(0,0)
    }
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(screen,ortho)
  }
  function dispose(){
    target.dispose();disposeGroup(screen)
  }
  return {draw,dispose}
}
