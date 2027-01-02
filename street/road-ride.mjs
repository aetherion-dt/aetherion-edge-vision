import {base,pose,location,cases} from './road-motion.mjs'

const limit=(n,a,b)=>Math.max(a,Math.min(b,n))
export const rideText=w=>({
  ride:w('주행','Ride','走行'),
  title:w('주행 차량과 함께 이동하기','Travel with the camera car','撮影車の動きに合わせて見る'),
  t:w('차량을 따라가며 주변을 살펴보세요','Follow the car through the street','車を追いながら周囲を確認'),
  speed:w('추정 속도','Est. speed','推定速度'),
  distance:w('이동 거리','Travelled','走行距離'),
  forward:w('앞쪽 보기','Look ahead','前方へ'),
  rear:w('뒤쪽 보기','Look back','後方へ'),
  ground:w('노면 출처','Surface data','路面の出典'),
  off:w('색상 복원','Natural colour','元の色'),
  source:w('사진 투영','Projected','写真投影'),
  corrected:w('사진 교차 확인','Multi-view','複数視点'),
  measured:w('라이다만','LiDAR only','LiDARのみ'),
  altitude:w('위치 기록 · 20 m','Recorded · 20 m','記録位置・20 m'),
  hint:w('흰 원을 누르면 그 대상을 따라갑니다.','Tap a ring to select a subject.','白い丸をタップして対象を選択。'),
  map:w('주변 위치','Positions','周辺位置'),
  camera:w('영상','Image','映像'),
  info:w('좌표 기록으로 계산한 속도와 거리입니다.','Speed and distance derived from the pose record.','位置記録から速度と距離を計算しています。'),
  measure:w('근처에 있는 여섯 사례 중에서 고를 수 있습니다.','Choose one of the six cases nearby.','近くにある6件の対象から選べます。')
})

export function traceSpeed(poses){
  const metres=[0]
  for(let i=1;i<poses.length;i++){
    const [x,y]=poses[i-1]
    metres.push(metres.at(-1)+Math.hypot(poses[i][0]-x,poses[i][1]-y))
  }
  const speed=metres.map((_,i)=>{
    const a=Math.max(i-2,0),b=Math.min(i+2,metres.length-1)
    return b===a?0:36*(metres[b]-metres[a])/(b-a)
  })
  const mix=(series,t)=>{
    const i=Math.floor(t),a=series[i]
    return a+(t-i)*((series[i+1]??a)-a)
  }
  return t=>{
    const q=limit(t,0,metres.length-1)
    return {distance:mix(metres,q),kmh:mix(speed,q)}
  }
}

export function rideHUD(root,m,choose,w){
  const q=key=>root.getElementById(key)
  const R=rideText(w)
  const canvas=q('village')
  const road=m.source.poses.map(p=>location(pose(p)))
  const progress=traceSpeed(m.source.poses)
  const tags=new Map(cases.map((t,i)=>[t.id,i]))
  const markers=[]
  function position(p){return [100-p[1]*4.47,100-p[0]*4.47]}
  function trail(c,s,values,range,color,line){
    c.beginPath()
    for(let k=0,a=Math.max(0,s.sample-range);a<=s.sample;a++,k++){
      const p=values(a)
      if(!p)continue
      const [x,y]=position(base(s.rig,p))
      if(k)c.lineTo(x,y)
      else c.moveTo(x,y)
    }
    c.strokeStyle=color;c.lineWidth=line;c.stroke()
  }
  function display(f){
    const {kmh,distance}=progress(f.tick)
    q('velocity').textContent=String(Math.round(kmh))
    q('travel').textContent=distance.toFixed(1)+' m'
    q('pace').style.transform='scaleX('+limit(kmh/50,0,1)+')'
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!(w>0&&h>0))return
    const res=Math.min(2.5,Math.max(1.5,devicePixelRatio||1))
    const v=Math.round(w*res),u=Math.round(h*res)
    if(canvas.width!==v||canvas.height!==u){canvas.width=v;canvas.height=u}
    const c=canvas.getContext('2d')
    c.setTransform(v/200,0,0,u/200,0,0)
    c.clearRect(0,0,200,200)
    markers.length=0
    c.save()
    c.beginPath();c.arc(100,100,96,0,2*Math.PI);c.clip()
    for(const r of [44.7,89.4]){
      c.beginPath();c.arc(100,100,r,0,2*Math.PI);c.strokeStyle='#afdbec54';c.lineWidth=1.1;c.stroke()
    }
    c.beginPath()
    c.moveTo(9,100);c.lineTo(191,100)
    c.moveTo(100,10);c.lineTo(100,190)
    c.strokeStyle='#d1e9ff2c';c.lineWidth=1;c.stroke()
    c.lineCap='round';c.lineJoin='round'
    trail(c,f,k=>road[k],27,'#f6fcff68',2.4)
    if(f.reading){
      const history=f.reading.history
      if(history)trail(c,f,k=>history[k],27,'#55ebcf99',2.3)
    }else{
      const path=m.paths.get(f.target.id)
      trail(c,f,k=>path[Math.floor(k/5)]?.center,27,'#55ebcf99',2.3)
    }
    const visible=f.subjects.filter(a=>a.distance<=20)
    visible.sort((a,b)=>Number(a.id===f.target.id)-Number(b.id===f.target.id))
    for(const t of visible){
      const [x,y]=position(t.position)
      const caseId=f.reading?t.linked:t.id
      const selected=t.id===f.target.id,pick=tags.has(caseId)
      const veh=t.type==='car'
      c.save()
      if(t.age)c.globalAlpha=.55
      c.translate(x,y);c.rotate(f.rig.yaw-t.yaw)
      if(pick){
        const r=selected?10.5:8
        c.beginPath();c.arc(0,0,r,0,Math.PI*2)
        c.strokeStyle=selected?'#62f7db':'#f6fbff'
        c.lineWidth=selected?2.8:1.5;c.stroke()
        markers.push({i:tags.get(caseId),x,y,selected})
      }
      c.fillStyle=selected?'#49f1cd':pick?'#ffffff':veh?'#aacce8':'#d1dce1b8'
      c.beginPath()
      if(veh)c.roundRect(-3.6,-8,7.2,16,2)
      else if(t.type==='bicycle'||t.type==='motorcycle')c.roundRect(-2,-4.5,4,9,1)
      else c.arc(0,0,pick?3.4:2.5,0,Math.PI*2)
      c.fill();c.restore()
    }
    c.restore()
    c.beginPath();c.roundRect(95,-3+87,10,21,3)
    c.fillStyle='#f7fbff';c.fill()
    c.strokeStyle='#b7d6df';c.lineWidth=1;c.stroke()
    c.fillStyle='#163444';c.fillRect(96.5,89,7,5.4)
    c.beginPath();c.moveTo(96,7);c.lineTo(100,1);c.lineTo(104,7)
    c.fillStyle='#92f2e7';c.fill()
    canvas.dataset.near=String(visible.length)
  }
  canvas.title=R.hint
  canvas.addEventListener('click',ev=>{
    const rect=canvas.getBoundingClientRect()
    const x=(ev.clientX-rect.left)*200/rect.width,y=(ev.clientY-rect.top)*200/rect.height
    const options=markers.map(m=>({...m,d:Math.hypot(m.x-x,m.y-y)}))
    const pick=options.filter(m=>m.d<19).sort((a,b)=>a.d-b.d)[0]
    if(pick)choose(pick.i)
  })
  return display
}
