import {depotCamera,transitCrop,tile} from './transit.mjs'
import {walkTarget,recordingTime,sidewalkFrame,dashboard} from './junction.mjs'
import {recording} from './handoff.mjs'
import {tickAt} from './analysis.mjs'
import {drawJoints,qualifier} from './joints.mjs'
import {clamp} from './sight.mjs'

export const $=id=>document.getElementById(id)
export async function getData(id,signal){
  const local=$('asset-'+id)
  if(local)return JSON.parse(local.textContent)
  const response=await fetch((id.startsWith('aura')?'../street/data/':'data/')+id+'.json',{signal})
  if(!response.ok)throw Error('Data unavailable')
  return response.json()
}
export function canvasPixels(el,w=el.clientWidth,h=el.clientHeight,ratio=Math.min(devicePixelRatio||1,2)){
  if(!w||!h)return
  const a=Math.round(w*ratio),b=Math.round(h*ratio)
  if(el.width!==a||el.height!==b){el.width=a;el.height=b}
  const ctx=el.getContext('2d')
  ctx.setTransform(a/w,0,0,b/h,0,0)
  ctx.clearRect(0,0,w,h)
  return ctx
}
function rectOnFilm(c,x,y,w,h,primary,candidate=false){
  c.save()
  c.lineWidth=primary?2:1.3
  c.strokeStyle=primary?'#ffad46':'#6cf2e4'
  c.shadowColor='#021827aa';c.shadowBlur=3
  c.lineCap='round';c.lineJoin='round'
  if(candidate)c.setLineDash([4,4])
  if(!primary || candidate){
    c.strokeRect(x,y,w,h)
  } else {
    const len=Math.max(3,Math.min(w*.36,h*.36,11))
    c.beginPath()
    for(const a of [0,1])for(const b of [0,1]){
      const u=x+a*w,v=y+b*h
      c.moveTo(u+len*(1-2*a),v);c.lineTo(u,v);c.lineTo(u,v+len*(1-2*b))
    }
    c.stroke()
  }
  c.restore()
}
function circle(c,x,y,r,primary,candidate){
  c.save()
  c.strokeStyle=primary?'#ffad46':'#6cf2e4'
  c.lineWidth=primary?2.25:1.6
  c.shadowColor='#00141f';c.shadowBlur=3
  if(candidate)c.setLineDash([4,3])
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
  c.restore()
}
function caption(c,x,y,id,W,H,primary){
  c.font='bold 11px system-ui'
  const w=Math.ceil(c.measureText(id).width)+10
  x=clamp(x,3,W-w-3);y=clamp(y,3,H-20)
  c.fillStyle=primary?'#ffb658':'#79ebdf';c.beginPath()
  c.roundRect(x,y,w,16,3);c.fill()
  c.fillStyle='#102533';c.textBaseline='middle';c.fillText(id,x+5,y+8.5)
}
export function frameAt(s,eye,k){
  return s.clip?.[eye?'B':'A']?.[k]
}
export class Films{
  constructor(refresh,pick,expand){
    this.refresh=refresh
    this.boxes=[[],[]]
    this.cache=new Map()
    this.ui=['a','b'].map((key,i)=>{
      const main=$('feed'+key.toUpperCase())
      main.addEventListener('click',ev=>{
        if(ev.composedPath().some(node=>node.tagName==='BUTTON') || i&&this.off)return
        const b=main.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top
        const hit=this.boxes[i].map(({x:a,y:b,id,r})=>[Math.hypot(x-a,y-b),id,r])
          .filter(([dist,id,r])=>dist<r).sort((a,b)=>a[0]-b[0])[0]
        if(hit)pick(hit[1])
        else expand(i)
      })
      return {main,film:$(key+'Film'),title:$(key+'Title'),tag:$(key+'Tag'),max:$(key+'Max')}
    })
  }
  set(scene){
    this.abort?.abort()
    this.abort=new AbortController()
    if(this.blobURL)URL.revokeObjectURL(this.blobURL)
    this.blobURL=null
    this.cache.forEach(frame=>frame.close?.())
    this.cache.clear();this.scene=scene;this.targets=new Map(scene.tracks.map(p=>[p.id,p]));this.off=false;this.failed=false
    if(this.movie){
      const v=this.movie
      v.onloadeddata=v.onseeked=v.onerror=null
      v.pause();v.removeAttribute('src');v.load();this.movie=null
    }
    if(scene.movie&&!scene.clip?.A){
      const v=document.createElement('video')
      this.movie=v;this.pending=-1;this.request=-1
      v.muted=true;v.playsInline=true;v.preload='auto'
      v.onloadeddata=()=>this.pump()
      v.onseeked=()=>this.snapshot(v,this.pending)
      v.onerror=()=>{if(v===this.movie){this.failed=true;this.refresh()}}
      this.loadMovie(scene,v)
    }
  }
  async loadMovie(scene,v){
    try{
      // A blob is seekable on a local static server even if HTTP ranges are unavailable.
      const src=scene.video?'data:video/mp4;base64,'+scene.video:$('movie-'+scene.movie)?.textContent||'../media/'+scene.movie+'.mp4'
      const response=await fetch(src,{signal:this.abort.signal})
      if(!response.ok)throw Error('Video unavailable')
      const blob=await response.blob()
      if(this.movie!==v)return
      this.blobURL=URL.createObjectURL(blob)
      v.src=this.blobURL
    }catch{if(this.movie===v){this.failed=true;this.refresh()}}
  }
  async snapshot(v,key){
    if(key<0||v!==this.movie)return
    try{
      if(Math.abs(v.currentTime-this.scene.startTime-.1*key)>.033)throw Error('Sample outside interval')
      const frame=await createImageBitmap(v)
      if(v!==this.movie){frame.close();return}
      if(this.cache.size>=13){
        const stale=[...this.cache.keys()].sort((a,b)=>Math.abs(b-this.request)-Math.abs(a-this.request))[0]
        this.cache.get(stale)?.close?.()
        this.cache.delete(stale)
      }
      this.cache.set(key,frame)
      if(key===this.request)this.refresh()
      this.pending=-1
      this.pump()
    }catch{if(this.movie===v){this.failed=true;this.refresh()}}
  }
  pump(){
    const v=this.movie
    if(!v||v.seeking||v.readyState<2||this.pending>=0||this.request<0||this.failed)return
    const last=tickAt(this.scene,this.scene.duration)
    const key=[0,1,2,3,4,5,6,7,-1].map(d=>this.request+d).find(k=>k>=0&&k<=last&&!this.cache.has(k))
    if(key==null)return
    this.pending=key
    v.currentTime=this.scene.startTime+key*.1+.009
  }
  video(k){
    this.request=k;this.pump()
    return this.cache.get(k)
  }
  photo(i,k){
    if((!i||this.scene.depot)&&this.movie)return this.video(k)
    const source=frameAt(this.scene,i,k)
    if(!source)return
    const key=i+':'+k
    const cached=this.cache.get(key)
    if(cached?.complete&&cached.naturalWidth)return cached
    if(!cached) {
      if(this.cache.size>=26)this.cache.delete(this.cache.keys().next().value)
      const img=new Image()
      this.cache.set(key,img)
      img.onload=()=>{if(this.cache.get(key)===img&&this.focus===k)this.refresh()}
      img.onerror=()=>{if(this.cache.get(key)===img){this.failed=true;this.refresh()}}
      img.src=source
    }
  }
  panels(conf,state){
    this.off=!state.dual
    const s=this.scene
    this.real=this.ui.map((_,i)=>recording(s,i,conf,this.failed))
    return this.ui.map(({main},i)=>i&&this.off || this.real[i]?null:main)
  }
  paint(world,state,view,t,flat){
    if(this.review){this.review();return}
    const s=this.scene,k=clamp(tickAt(s,world.t),0,tickAt(s,s.duration))
    this.focus=k
    const sel=state.selected,p=world.byId.get(sel)
    this.ui.forEach(({main,title,tag,film,max},i)=>{
      const w=main.clientWidth,h=main.clientHeight
      this.boxes[i]=[]
      if(!w||!h)return
      const c=canvasPixels(film,w,h)
      const cam=world.cameras[i],off=!cam||i&&this.off
      title.hidden=tag.hidden=max.hidden=!!off
      if(off){
        c.fillStyle=state.dark?'#1b303d':'#e7eff2';c.fillRect(0,0,w,h)
        return
      }
      const name=t(cam.type==='robot'?'cameraRobot':cam.type)
      const actual=this.real[i]
      title.textContent=i&&world.motor?t('movingB',Math.round(world.motor.motion)):name+' · '+t(actual?'recording':'sim')
      tag.dataset.candidate=p?.candidate?'true':'false'
      const seen=p?p.seen[i]:4
      const result=p?.candidate?'candidate':s.id==='chicago'&&!p?'gap':['out','clear','block','host','missing'][seen]
      let note=t(result)
      if(!actual){
        const mark=view.sources?.[i]
        if(flat){
          c.fillStyle=state.dark?'#1b303d':'#e7eff2';c.fillRect(0,0,w,h)
          note=t('noWebgl')
        } else if(mark && seen===1 && Math.abs(mark[2])<=1 && mark[0]>0&&mark[0]<1&&mark[1]>0&&mark[1]<1) {
          const x=mark[0]*w,y=mark[1]*h
          circle(c,x,y,Math.min(h*.1,15),true,p.candidate)
          if(w>320)caption(c,x+17,y-8,sel,w,h,true)
          this.boxes[i].push({x,y,id:sel,r:26})
        }
        const spot=view.probes?.[i]
        if(spot&&spot[0]>=0&&spot[0]<=1&&spot[1]>=0&&spot[1]<=1&&Math.abs(spot[2])<=1){
          c.save()
          c.translate(spot[0]*w,spot[1]*h)
          c.strokeStyle='#122638';c.lineWidth=5
          c.beginPath();c.arc(0,0,w<245?6:9,0,Math.PI*2);c.stroke()
          c.strokeStyle='white';c.lineWidth=2;c.stroke()
          c.fillStyle='#fff';c.beginPath();c.arc(0,0,2,0,Math.PI*2);c.fill()
          c.restore()
        }
        tag.textContent=(p?.origin==='simulation'?t('sim')+' · ':'')+note
        return
      }
      if(!i&&s.clipTimes){
        const tm=s.clipTimes[k]
        if(tm==null){
          c.fillStyle='#142735';c.fillRect(0,0,w,h)
          tag.textContent=t('emptyFrame')
          c.fillStyle='#bee4e7';c.font='22px system-ui';c.fillText('—',w*.5-10,h*.5+6)
          return
        }
        const delta=Math.round(1000*(tm-world.t))
        const stamp=delta===0?t(['동일 시각','Same time','同時刻']):delta<0?
          t(['{0}ms 전','{0} ms earlier','{0}ms前'],-delta):
          t(['{0}ms 후','{0} ms later','{0}ms後'],delta)
        title.textContent=t(['촬영','RGB','撮影'])+' · '+stamp
      }
      const frame=this.photo(i,k)
      if(!frame){
        c.fillStyle='#263f4e';c.fillRect(0,0,w,h)
        tag.textContent=t('loading')
        return
      }
      if(!this.movie)for(const a of [1,2,3])this.photo(i,k+a)
      const full=main.classList.contains('max')||state.auto&&!s.depot
      const corner=s.id==='corner',chi=s.id==='chicago'
      const [fw,fh]=s.lobby?[1280,1024]:(corner||s.clipTimes)&&!i?[640,480]:corner||chi?[1280,720]:[960,540]
      // Marks stay in native camera coordinates. Only the inline thumbnail is cropped.
      let [ox,oy,sw,sh]=full?[0,0,fw,fh]:corner&&i?[480,125,800,450]:chi?[185,195,850,478]:[0,0,fw,fh]
      if(s.lobby){
        title.textContent=t(['로비 · 촬영','Atrium · filmed','ロビー・実写'])
        if(!full)[ox,oy,sw,sh]=[120,70,1024,836]
      }
      const lens=s.depot?depotCamera(s,i):-1
      if(s.depot){
        if(!full)[ox,oy,sw,sh]=transitCrop(s,lens,k,state.inspect)
        title.textContent=lens===0?
          (full?t(['드론 원본','UAV · full','ドローン全景']):t(['드론 · 추적 확대','UAV · crop','ドローン追尾拡大'])):
          lens===1?t(['길 건너','Across road','道路向かい']):t(['승강장 안','Platform','乗り場'])
      }
      const crossing=s.crossing&&!i
      if(crossing){
        title.textContent=t(['차량 카메라 · 촬영','Dashcam · recording','車載カメラ・実写'])
        if(!full){
          const box=s.marks[k][sel]||(sel==='R01'&&s.crossing.robot[s.crossing.frame[k]-s.crossing.first].slice(0,4).map(n=>n/2))
          const mid=box?(box[0]+box[2])*.5:480
          sw=sel==='R01'?309:596
          sh=sw*9/16
          ox=clamp(mid-sw*.5,0,fw-sw)
          oy=clamp(289-sh*.5,0,fh-sh)
        }
      }
      const junction=!!s.walkCrop&&!i
      const walk=junction&&state.walk
      if(walk)[ox,oy,sw,sh]=s.walkCrop.map(n=>n/4)
      if(junction)title.textContent=(w>280?t(['송도 드론','Songdo','松島'])+' · ':'')+recordingTime(s,k)
      const zoomed=state.inspect&&!full&&(crossing&&state.pose?.count&&s.marks[k][sel]||lens===2||(corner&&i===1)||(s.rangeFrames&&!i&&state.pose?.count&&s.marks[k][sel]))
      if(zoomed&&(s.rangeFrames||crossing)){
        const [x,y,u,v]=s.marks[k][sel]
        sh=Math.min(fh,Math.max(150,(v-y)*1.24))
        sw=Math.min(fw,sh*w/h)
        ox=clamp((x+u-sw)/2,0,fw-sw)
        oy=clamp((y+v-sh)/2,0,fh-sh)
      }else if(zoomed&&!s.depot){
        const [x,y,u,v]=s.timeline[k].fixed[sel]
        sh=Math.max(135,(y-v)*1.68)
        sw=Math.min(fw,sh*w/h)
        ox=clamp((x+u-sw)/2,0,fw-sw)
        oy=clamp((y+v-sh)/2,0,fh-sh)
      }
      const scale=Math.min(w/sw,h/sh)
      const dw=sw*scale,dh=sh*scale,left=(w-dw)/2,top=(h-dh)/2
      const cx=x=>left+(x-ox)*scale,cy=y=>top+(y-oy)*scale
      const nw=frame.naturalWidth||frame.width,nh=frame.naturalHeight||frame.height
      c.fillStyle='#101e27';c.fillRect(0,0,w,h)
      if(s.depot){
        const [x,y]=tile(lens)
        c.drawImage(frame,x+ox,y+oy,sw,sh,left,top,dw,dh)
      }else if(walk)sidewalkFrame(c,frame,s.walkCrop,left,top,dw,dh)
      else if(junction)c.drawImage(frame,0,0,1280,720,left,top,dw,dh)
      else c.drawImage(frame,ox*nw/fw,oy*nh/fh,sw*nw/fw,sh*nh/fh,left,top,dw,dh)
      c.save();c.beginPath();c.rect(left,top,dw,dh);c.clip()
      const marks=[]
      const add=(id,box,type,uncertain=false)=>{
        if(!box)return
        const [x,y,b,r]=box
        const primary=id===sel
        const dx=cx(b==null?x:(x+b)/2),dy=cy(r==null?y:(y+r)/2)
        if(dx<left||dy<top||dx>left+dw||dy>top+dh)return
        const width=b==null?18:Math.max(6,(b-x)*scale),height=r==null?18:Math.max(6,(r-y)*scale)
        marks.push({dx,dy,width,height,box:b!=null,id,primary,uncertain})
        if(primary)note=t(type)
        if(id)this.boxes[i].push({x:dx,y:dy,id,r:Math.max(14,Math.min(60,height*.55))})
      }
      if(s.depot){
        const row=s.depot.marks[lens][k]
        for(const [id,box]of Object.entries(row)){
          if(id==='P01'&&lens===1&&!state.reference&&world.byId.get(id)?.seen[1]!==1)continue
          const why=id==='B01'?t(['지붕 추적','Bus roof','屋根を追跡']):
            lens===1?t(['투영 위치','Projection','投影位置']):t(['자세 추정','Pose','姿勢推定'])
          add(id,box,id==='P01'&&lens===1?'projected':'matched',lens===1&&id==='P01')
          if(id===sel)note=why
        }
      }else if(corner){
        const frame=s.timeline[k]
        if(i){
          const fixed=frame.fixed
          for(const [id,point] of Object.entries(fixed)){
            const det=point[4]
            if(det)add(id,det,'matched')
            else if(id===sel||id==='R01')add(id,point.slice(0,2),'projected')
          }
        }else {
          for(const hit of frame.edge)add('P03',hit,'part')
        }
      }else if(junction){
        for(const [id,box]of Object.entries(s.marks[k]))add(id,box,'projectedPath')
        if(!walk&&walkTarget(sel)){
          const [x,y,w,h]=s.walkCrop.map(n=>n/4)
          c.save()
          c.strokeStyle='#fff7c3';c.lineWidth=2
          c.strokeRect(cx(x),cy(y),scale*w,scale*h)
          c.restore()
        }
      }else if(s.clipTimes){
        for(const [id,box] of Object.entries(s.marks[k])){
          if(world.byId.get(id)?.seen[i]===1)add(id,box,'projectedPath')
        }
      }else if(crossing){
        note=t('noHit')
        for(const [id,box]of Object.entries(s.marks[k]))add(id,box,'matched')
        if(sel==='R01'&&!s.marks[k][sel]&&state.reference){
          const a=s.crossing.robot[s.crossing.frame[k]-s.crossing.first]
          add(sel,a.slice(0,4).map(n=>n/2),'manual',true)
        }
        if(sel==='R01')note=s.marks[k][sel]?t(['로봇 추적','Tracked','追跡中']):t(['추적 끊김','Track lost','追跡中断'])
      }else if(s.lobby){
        note=t(p?.origin==='simulation'?'simulatedOnly':'noHit')
        for(const [id,box]of Object.entries(s.marks[k]))add(id,box,'matched')
      }else if(chi){
        const map=s.marks[k]
        for(const [id,q] of Object.entries(map)) {
          const draft=world.byId.get(id)?.candidate
          add(id,q,draft?'candidate':'manual',draft)
        }
      }else{
        note=t(p?.origin==='simulation'?'simulatedOnly':'noHit')
        for(const [id,box] of Object.entries(s.marks[k]))add(id,box,'modelHit')
      }
      for(const m of marks.sort((a,b)=>Number(a.primary)-Number(b.primary))){
        const {dx,dy,width,height,id,primary,uncertain}=m
        if(!primary&&zoomed)continue
        if(!primary && !walk && !full && !corner && !chi && !s.depot && id!=='B01'){
          c.fillStyle='#70f9de';c.strokeStyle='#122f4196';c.beginPath()
          c.arc(dx,dy+height/2,2,0,Math.PI*2);c.fill();c.stroke()
          continue
        }
        if((crossing||s.rangeFrames||lens===2)&&zoomed&&primary)continue
        if(m.box)rectOnFilm(c,dx-width/2,dy-height/2,width,height,primary,uncertain)
        else circle(c,dx,dy,primary?11:6,primary,uncertain)
        if(!zoomed&&(walk||(primary&&(w>=235||chi))||full&&id==='R01'))
          caption(c,dx+(dx>left+dw-49?-41:Math.min(19,width/2+4)),dy-height/2-17,id+(uncertain&&!s.depot?' ?':''),w,h,primary)
      }
      if((lens===2||crossing||(corner&&i)||(s.rangeFrames&&!i))&&state.pose){
        if(full||zoomed)drawJoints(c,state.pose,cx,cy,zoomed||full)
        if(zoomed)note=qualifier(state.pose.count,t)
      }
      c.restore()
      tag.textContent=junction?dashboard(s,world,t,sel,this.targets,w<365):note
    })
  }
}
