import {clamp,lerp} from './sight.mjs'

// The image and the root-relative 3D estimates use the same joint order.
// No person-specific face or appearance descriptors are used.
export const limbs=[[0,1],[0,2],[1,3],[2,4],[3,5],[0,6],[1,7],[6,7],[6,8],[7,9],[8,10],[9,11],[10,12],[11,13],[12,14],[13,15],[10,14],[11,15]]
export function estimate(track,time){
  const rows=track?.poses
  if(!rows)return
  const tick=clamp(time*10,0,rows.length-1)
  const here=Math.round(tick)
  const frame=rows[here]
  if(!frame)return {count:0,k:here}
  const lo=Math.floor(tick),hi=Math.ceil(tick)
  const a=rows[lo],b=rows[hi]
  // The nearest sample controls visibility. Only interpolate directly observed
  // endpoints. A blank never borrows an estimate from either side of a gap.
  const coords=frame.body.map((p,i)=>p&&a?.body[i]&&b?.body[i]
    ?p.map((_,j)=>lerp(a.body[i][j],b.body[i][j],tick-lo)):p)
  return {count:coords.slice(0,12).filter(Boolean).length,k:here,coords,uv:frame.uv}
}
export function drawJoints(ctx,estimate,cx,cy,large=false){
  if(!estimate?.uv)return
  const points=estimate.uv.map(pt=>pt&&[cx(pt[0]),cy(pt[1])])
  ctx.save()
  ctx.shadowColor='#183342';ctx.shadowBlur=2.4
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.lineWidth=large?2.35:1.3
  for(const [a,b] of limbs){
    if(!points[a]||!points[b])continue
    ctx.strokeStyle=a%2===b%2?(a%2?'#fff5b6':'#79fcdf'):'#ffffff'
    ctx.beginPath();ctx.moveTo(...points[a]);ctx.lineTo(...points[b]);ctx.stroke()
  }
  points.forEach((q,i)=>{
    if(!q||i>=12&&!large)return
    ctx.beginPath();ctx.arc(...q,(large?3:1.65)*(i<12?1:.68),0,Math.PI*2)
    ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#005e55';ctx.lineWidth=large?1.25:.8;ctx.stroke()
  })
  ctx.restore()
}
export function qualifier(n,t){
  return n?t(['관절 {0}/12','Joints {0}/12','関節 {0}/12'],n):t(['자세 미확인','Pose unknown','姿勢不明'])
}
