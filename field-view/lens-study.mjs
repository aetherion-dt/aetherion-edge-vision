import {coverage} from './analysis.mjs'
import {rad} from './sight.mjs'

// Reuse B's mount and bearing. The fitted focal lengths are measured on
// the 1920 px reference images. Only offer settings within the zoom limits.
export function lensStudy(fit,model,conf,at){
  const {focal}=fit,base=model.scene.cameras[1].fov
  return focal.map(f=>{
    const angle=2*Math.atan(960/f)/rad,zoom=f*Math.tan(base*rad/2)/960
    if(!Number.isFinite(zoom)||zoom<1||zoom>4)return null
    const options={...conf[1],zoom}
    const cameras=model.at(at,{...conf,1:options}).cameras
    const area=coverage(model.grid,cameras)
    return {angle,options,visible:area.both,total:area.n,enabled:cameras[1]!=null}
  })
}
