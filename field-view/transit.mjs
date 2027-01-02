import {clamp} from './sight.mjs'

// Internally four simultaneous tiles share one frame request. The fourth is
// G341 at the relative time implied by the two filenames (before alignment).
export const tile=id=>[(id%2)*960,(id>>1)*540]
export const depotCamera=(scene,eye)=>!eye?0:scene.platform?2:1
export function stationView(scene,platform){
  const b=scene.depot.angles[platform?1:0]
  return {...scene,platform,cameras:[scene.cameras[0],b]}
}
export function transitCrop(scene,id,k,zoom=false){
  if(id===2)return zoom?[0,102,294,165.375]:[0,65,446,250.875]
  if(id!==0)return [0,0,960,540]
  const row=scene.depot.marks[0][k].B01
  if(!row)return [0,0,960,540]
  const [a,b,u,v]=row
  const span=zoom?290:416,h=span*9/16
  return [clamp(.5*(a+u)-.58*span,0,960-span),clamp(.5*(b+v)-.6*h,0,540-h),span,h]
}
export function pairDistance(depot,k){
  const {first,drone,station}=depot.timing
  const a=drone[k],b=station[k-first]
  return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):null
}
export function clockReport(depot){
  const {first,split,drone}=depot.timing
  const errors=drone.map((_,k)=>pairDistance(depot,k))
  const later=errors.slice(split).filter(Number.isFinite).sort((a,b)=>a-b)
  const percentile=f=>{
    if(!later.length)return null
    const i=f*(later.length-1),a=Math.floor(i)
    return later[a]+(i-a)*(later[Math.ceil(i)]-later[a])
  }
  return {errors,fit:split-first,later:later.length,median:percentile(.5),p90:percentile(.9),
    seconds:Math.round((depot.clock[1]-depot.clock[3])*10)/10}
}
