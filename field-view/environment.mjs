import {atriumModel} from './atrium-model.mjs'
import {crosswalkModel} from './crosswalk-model.mjs'
import {terminal} from './terminal.mjs'
import {streetPlan} from './street-plan.mjs'
import * as T from 'three'
import {V,Parts,Surfaces} from './primitives.mjs'
import {contains,rad,clamp} from './sight.mjs'

const middle=(a,b,k=.5)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
function along(p) {return p.slice(1).map((q,j)=>[p[j],q])}
function outline(p,fn){p.forEach((q,j)=>fn(q,p[(j+1)%p.length],j))}
export function environment(s,group,dark) {
  if(s.lobby)return atriumModel(s,group,dark)
  if(s.crossing)return crosswalkModel(s,group,dark)
  if(s.depot)return terminal(s,group,dark)
  const b=new Parts(group),skin=new Surfaces(),base=new Surfaces()
  const corner=s.id==='corner',office=s.id==='campus',indoor=corner||office
  const urban=s.id==='chicago',parking=s.id==='parking'
  const wall=dark?0x445667:0xcedade,edge=dark?0x829aab:0xf3f7f8
  const floor=dark?0x283a47:0xe0e6e8,trim=dark?0x263544:0x8ea5af,asphalt=dark?0x293743:0x94a4ad
  const steel=dark?0x7593a3:0x566e7e, window=dark?0x296279:0x8cc8d6
  const [l,t,r,bot]=s.bounds
  const d=s.span
  b.box(dark?0x172632:indoor?0xd0dcdf:0xc8d6d4,s.focus[0],-.14-d*.006,s.focus[1],d*7,.18,d*7)
  if(indoor) {
    const ground=corner?[[[.11,-1.24],[11.83,-.46],[11.51,8.03],[.05,8.03]]]:s.base
    for(const ring of ground)skin.extrusion(trim,floor,ring,-.19,.002)
    if(corner) {
      const seam=dark?0x304550:0xcfd9db
      for(let x=1;x<11.4;x+=.9)b.box(seam,x,.004,3.6,.009,.004,8.74)
      for(let z=-.4;z<8;z+=.9)b.box(seam,5.75,.004,z,11.2,.004,.009)
      const line=dark?0xb99a52:0xeab04c
      for(let x=4.56;x<7.1;x+=2.45)for(let z=4;z<7.9;z+=.42)b.box(line,x,.01,z,.058,.009,.24)
      for(let i=0;i<4;i++) {
        const z=2.55
        const x=7.5+i*.64
        b.box(0xd2ab5e,x,.01,z,.32,.012,.048)
      }
    }
    if(office) {
      for(const rm of s.rooms) {
        const c=rm.id===66?dark?0x2b485c:0xc1dbe4:
          [54,59].includes(rm.id)?dark?0x445462:0xe6e9e1:dark?0x2b394a:0xd5dfe3
        base.roof(c,rm.outline,.006)
        outline(rm.outline,(a,p)=>b.bar(trim,a,p,.017,.009,.009))
      }
      for(const [a,p] of s.doors) {
        b.bar(0x89b4b8,a,p,.239,.014,.013)
        for(const [x,z] of [a,p])b.box(steel,x,1.073,z,.079,2.14,.079)
        b.bar(steel,a,p,.092,2.106,.081)
      }
      for(const w of s.windows) {
        const a=middle(w[0],w[1]),c=middle(w[2],w[3])
        const d=Math.hypot(a[0]-c[0],a[1]-c[1])<.35
        b.bar(window,d?middle(w[0],w[3]):a,d?middle(w[1],w[2]):c,.24,3.062,.035)
      }
    }
  }else {
    b.box(dark?0x21333c:0xcdd9d7,...[s.focus[0],-.29,s.focus[1]],d*5,.48,d*5)
    const city=urban?0x9ba7ac:asphalt
    for(const [width,p] of s.roads)for(const [a,q] of along(p)) {
      const w=clamp(width,1.8,35)
      b.bar(dark?0x3a4e5a:0xb4c3c6,a,q,w+1.2,-.06,.065)
      b.bar(dark?asphalt:city,a,q,w,-.032,.058)
      const len=Math.hypot(q[0]-a[0],q[1]-a[1])
      if(w>=7 && len>14&&!urban)for(let f=1;f<len-2.6;f+=5.8)
        b.bar(dark?0x7993a5:0xe1e7dc,middle(a,q,f/len),middle(a,q,(f+2.35)/len),.13,.015,.016)
    }
    if(s.id==='tokyo')crossingLane(b,base,dark)
    if(s.streetPlan)streetPlan(group,s,dark)
    if(s.id==='market')plaza(b,dark)
    if(s.roundabout) {
      const [x,z,r]=s.roundabout
      b.post(asphalt,x,-.09,z,r*5.6,.225)
      b.post(0xc7bfa7,x,.034,z,r*2+.55,.17)
      b.post(dark?0x466757:0x86b696,x,.15,z,r*2,.36)
      b.post(steel,x,1.04,z,.135,1.79)
      for(let i=0;i<10;i++) {
        const a=i*.628
        b.ball(i%2?0x64917b:0x70a188,x+Math.cos(a)*2.8,.43,z+Math.sin(a)*2.8,1.53,.77,1.5)
      }
      for(let i=0;i<32;i++) {
        const a=i*Math.PI/16,p=(t)=>[x+Math.cos(t)*8,z+Math.sin(t)*8]
        b.bar(0xdddfcc,p(a),p(a+.082),.125,.031,.019)
      }
    }
    for(const [w,[a,q]] of s.walks||[]) {
      const len=Math.hypot(q[0]-a[0],q[1]-a[1])
      b.bar(asphalt,a,q,w+.8,.027,.018)
      for(let i=.18;i<len-.34;i+=.94)b.bar(0xf3f3df,middle(a,q,i/len),middle(a,q,(i+.46)/len),w,.053,.015)
    }
    for(const deck of s.decks||[])constructBridge(b,skin,deck,dark)
  }
  for(let i=0;i<s.buildings.length;i++){
    const [h,p,kind,low=0]=s.buildings[i]
    if(kind==='stem'||kind==='canopy')continue
    if(kind==='building'){
      const c=dark?[0x344857,0x3a4d5b,0x39485c][i%3]:[0xc0ccd1,0xd9dedd,0xc9d8d3,0xe3d9cb][i%4]
      const sliced=s.section&&h===s.section
      const roof=sliced?(dark?0x475c68:0xc7d5d8):dark?0x516877:0xe1e7e7
      skin.extrusion(c,roof,p,low,h)
      const lines=urban?Math.min(12,Math.floor((h-low)/4)):Math.min(17,Math.floor((h-low)/3.26))
      const cx=p.reduce((a,q)=>a+q[0],0)/p.length,cz=p.reduce((a,q)=>a+q[1],0)/p.length
      if(Math.hypot(cx-s.focus[0],cz-s.focus[1])>d*1.45)continue
      outline(p,(a,q,k)=>{
        const len=Math.hypot(q[0]-a[0],q[1]-a[1])
        if(len<2.55)return
        b.bar(edge,a,q,.23,h+.135,.331)
        for(let j=0;j<lines;j++) {
          const y=low+2.1+(h-low-1)/Math.max(lines,1)*j
          if(y+.85>h)continue
          b.bar(dark?0x304459:0x7996a3,middle(a,q,.07),middle(a,q,.93),.104,y,1.12)
        }
        if(len>5 && !urban)for(let j=3.32;j<len-.9;j+=4.29) {
          const [x,z]=middle(a,q,j/len)
          b.box(c,x,(low+h)*.5,z,.21,h-low,.215)
        }
      })
      if(!sliced&&contains(p,cx,cz)&&Math.hypot(cx-p[0][0],cz-p[0][1])>5) {
        b.box(trim,cx,h+.38,cz,3.83,.85,2.25)
        b.box(edge,cx,h+.84,cz,3.95,.17,2.37)
        for(const i of [-1,1])b.post(steel,cx+i,h+.96,cz,1.18,.17)
      }
    }else if(kind==='windows'){
      const a=middle(p[0],p[3]),q=middle(p[1],p[2])
      skin.extrusion(wall,edge,p,0,1.02)
      b.bar(steel,a,q,.2,1.05,.087)
      b.bar(edge,a,q,.234,h-.132,.247)
      for(let i=0;i<=9;i++){
        const [x,z]=middle(a,q,i/9)
        b.box(steel,x,h*.58,z,.072,h*.8,.09)
      }
      for(let i=0;i<9;i++) {
        b.bar(window,middle(a,q,i/9+.004),middle(a,q,(i+1)/9-.004),.052,2.52,1.307)
        const [x,z]=middle(a,q,(i+.5)/9)
        b.box(trim,x,.65,z+.16,.89,.49,.134)
        for(let j=0;j<8;j++)b.box(edge,x-.355+j*.101,.65,z+.235,.056,.413,.042)
      }
    }else if(kind==='gate'){
      skin.extrusion(steel,edge,p,0,h)
      for(const dz of [.38,1.9]) {
        b.box(0x899eac,11.53-.05*dz,1.32,dz,.108,2.63,1.46)
        b.box(window,11.47-.05*dz,2.1,dz,.078,.687,1.14)
        b.box(edge,11.415-.05*dz,1.183,dz+.4,.085,.035,.282)
      }
    }else if(kind==='pillar'){
      skin.extrusion(trim,edge,p,0,h+.026)
      outline(p,(a,q)=>{
        b.bar(steel,a,q,.04,.15,.275)
        if(corner)b.bar(0xf7be5b,a,q,.028,1.5,.149)
      })
    }else if(kind==='cart'){
      b.soft(0xc1aa61,9.225,.49,4.307,2.59,.606,1.34)
      b.soft(0x365260,9.51,.81,4.307,1.54,.51,1.13)
      b.box(edge,9.41,1.74,4.307,1.751,.092,1.42)
      for(const dx of [-1,1])for(const dz of [-1,1]){
        const x=9.24+.83*dx,z=4.31+.664*dz
        b.link(0x2a3e4a,V(x,.279,z-.103),V(x,.279,z+.103),.554,'tube')
        b.link(trim,V(x,.279,z-.112),V(x,.279,z+.112),.267,'tube')
        b.post(steel,x+.169,1.252,z,.047,.958)
      }
    }else if(kind==='rack'){
      const [x,z]=p[0],w=p[1][0]-x,d=p[2][1]-p[1][1]
      for(const [x1,z1] of p)b.post(steel,x1,h*.5,z1,.061,h)
      for(const f of [.12,.51,.96])skin.extrusion(trim,edge,p,h*f-.085,h*f)
      for(let y=0;y<2;y++)for(let j=0;j<3;j++) {
        const cw=w/3
        b.box((j+y+i)%2?0xb69e7f:0xc1ae92,x+cw*(.5+j),h*(.29+.39*y),z+d*.46,cw*.87,h*.33,d*.703)
        b.box(edge,x+cw*(.5+j),h*(.29+.39*y),z+d*.107,cw*.36,h*.116,.029)
      }
    }else if(kind==='desk'){
      skin.extrusion(trim,edge,p,.82,.93)
      for(const [x,z] of p)b.post(steel,x,.427,z,.079,.904)
      for(let i=0;i<3;i++){
        b.soft(steel,.87+1.032*i,1.12,3.22,.694,.385,.081)
        b.box(0x8ca9b9,.87+1.032*i,1.128,3.27,.645,.337,.014)
      }
    }else{
      skin.extrusion(kind==='lintel'?trim:wall,edge,p,low,h)
      if(!low&&!office)outline(p,(a,q)=>b.bar(trim,a,q,.031,.072,.14))
    }
  }
  if(!indoor&&s.id!=='market'&&!s.streetPlan) {
    for(let i=0;i<198;i++) {
      const x=l+(.5+.5*Math.sin(i*37.2))*(r-l),z=t+(.5+.5*Math.cos(i*17.14))*(bot-t)
      const inRange=Math.hypot((x-s.focus[0])/d,(z-s.focus[1])/d)
      if(inRange<.37||urban||s.id==='parking'||s.id==='tokyo')continue
      if(s.buildings.some(e=>contains(e[1],x,z)))continue
      if(s.roads.some(([w,line])=>along(line).some(([a,q])=>segDist(a,q,[x,z])<w*.52+1.4)))continue
      if(s.tracks.some(tr=>tr.samples.some(v=>Math.hypot(v[1]-x,v[2]-z)<2.5)))continue
      const scale=.65+.44*Math.abs(Math.sin(i*19.55))
      b.post(0x846c54,x,1.3*scale,z,.259,2.58*scale)
      b.ball(i%2?0x608c74:0x67947e,x,2.95*scale,z,scale*2.9,scale*3.66,scale*2.92)
    }
  }
  base.addTo(group,false);skin.addTo(group);b.flush()
}
function segDist(a,b,p) {
  const x=b[0]-a[0],z=b[1]-a[1]
  const f=clamp(((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1))
  return Math.hypot(a[0]+x*f-p[0],a[1]+z*f-p[1])
}
function constructBridge(b,g,deck,dark) {
  const {points,w}=deck,road=deck.rail?0x677781:dark?0x364956:0x85949f
  const strips=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[Math.max(i-1,0)],q=points[Math.min(i+1,points.length-1)]
    const l=Math.hypot(q[0]-a[0],q[1]-a[1])||1
    const nx=(a[1]-q[1])/l,nz=(q[0]-a[0])/l
    const pt=(k,y=0)=>[p[0]+k*nx,p[2]+y,p[1]+k*nz]
    if(deck.pier&&i%4===1&&i<points.length-1&&p[2]>4) {
      b.post(dark?0x405461:0xafbdc3,p[0],(p[2]-1.25)*.5,p[1],1.42,p[2]-1.25)
      b.box(0x94a4ad,p[0],p[2]-1.52,p[1],w*.7,1.01,1.8,Math.atan2(nz,nx))
    }
    if(i){
      const start=strips[i-1]
      g.quad(road,start(-w*.5),pt(-w*.5),pt(w*.5),start(w*.5))
      g.quad(0x65747c,start(-w*.5,-1.34),pt(-w*.5,-1.34),pt(w*.5,-1.34),start(w*.5,-1.34))
      for(const k of [-w/2,w/2]) {
        g.quad(dark?0x63798b:0xb2c1c8,start(k,-1.34),pt(k,-1.34),pt(k,.38),start(k,.38))
        if(!deck.rail)b.link(0xe3e8e8,V(...start(k,.44)),V(...pt(k,.44)),.3,'block')
      }
      if(deck.rail) {
        for(const k of [-1,1])b.link(0xe7efef,V(...start(k,.09)),V(...pt(k,.09)),.11,'block')
      }else if(w>=10) {
        const from=V(...start(0,.064)),to=from.clone().lerp(V(...pt(0,.064)),.48)
        b.link(0xe3e6de,from,to,.155,'block')
      }
    }
    strips.push(pt)
  }
}


// A host city can use the same deck profiles without duplicating the base map.
export function streetDecks(decks,group,dark) {
  const b=new Parts(group),g=new Surfaces()
  for(const deck of decks)constructBridge(b,g,deck,dark)
  g.addTo(group)
  b.flush()
}

// The market buildings frame the local scan. Keep illustrative street
// furniture outside the observation area and away from recorded paths.
function plaza(b,dark){
  const pavers=dark?[0x384453,0x394556,0x354250]:[0xcfcabd,0xd7d4c7,0xdad5cc]
  const trim=dark?0x536372:0x9aa6a3
  for(let i=-12;i<=20;i++)for(let j=-19;j<17;j++){
    const x=i*.55+(j%2)*.275,z=j*.415
    const col=pavers[((i+14)*37+(j+19)*31+Math.floor(Math.abs(x*z)))%3]
    b.box(col,x,-.035,z,.543,.056,.408)
  }
  for(const x of [-3.68,7.47]){
    b.box(trim,x,-.004,0,.12,.014,12.06)
    for(let j=-48;j<49;j++)b.box(0x46535c,x,.002,j*.124,.088,.014,.019)
  }
  for(const lane of [-1,1]){
    const z=lane*6.27
    for(let j=0;j<3;j++){
      const x=-2.75+j*4.56
      const shade=(j+lane===0)?0xd0a26a:0x336c74
      const wood=dark?0x7f685a:0xc09773
      for(const d of [-1,1])b.box(0x405869,x+1.57*d,1.26,z,.06,2.52,.06)
      for(let k=0;k<12;k++){
        const col=k%2?shade:0xf4e4bf
        const u=x+(k-5.5)*.288
        b.box(col,u,2.46,z,.29,.073,1.35)
        b.box(col,u,2.33,z-lane*.653,.29,.215,.05)
      }
      b.box(wood,x,.428,z,3.02,.856,.84)
      b.box(0xe6c4a0,x,.88,z,3.18,.07,.93)
      for(let k=0;k<5;k++)b.box([0x568560,0xc4763e,0xcb5142][k%3],x+(k-2)*.57,1,z,.49,.16,.67)
    }
  }
  for(let i=-3;i<=3;i++){
    const z=i*1.74
    b.box(dark?0x30434d:0x63808b,8.89,1.3,z,.14,2.5,1.6)
    b.box(0x315b66,8.45,2.84,z,1.12,.16,1.696)
    b.post(0x304557,8.57,1.27,z-.838,.07,2.52)
  }
}


// Road paint and curb furniture are visual references inferred from the
// fixed crossing image. They do not contribute to line-of-sight tests.
function crossingLane(b,base,dark) {
  const strip=(a,q,w,h,clr)=>b.bar(clr,a,q,w,h,.006)
  const x=(z,l=0)=>2.06-(z-29)*.296+l
  const p=(z,l)=>[x(z,l),z]
  const lane=(u,v,a,c)=>[p(a,u),p(a,v),p(c,v),p(c,u)]
  const line=dark?0x90a7b3:0xf3f3df,street=dark?0x24323d:0x65737d
  const metal=dark?0x8096a4:0x364959
  base.roof(street,lane(-8.18,2.986,21.35,49),.014)
  base.roof(dark?0x553740:0x9e6465,lane(-3.57,-1.75,21.46,49),.017)
  base.roof(dark?0x553740:0x9e6465,lane(-1.76,2.95,21.46,25),.017)
  strip(p(25,-1.76),p(48,-1.76),.092,.022,line)
  strip(p(25,-1.76),p(25,2.88),.09,.023,line)
  for(let z=23;z<48;z+=6.4)strip(p(z,-5.4),p(z+3,-5.4),.139,.025,line)
  base.roof(dark?0x364452:0xbdc8ca,lane(2.966,7.21,21.37,49),.028)
  b.bar(dark?0x586b7c:0xb4bbbe,p(21.4,3.005),p(49,3.005),.185,.064,.126)
  for(let j=0;j<7;j++){
    const z=34.46+j*1.926
    const [u,v]=p(z,3.268)
    b.post(metal,u,.487,v,.066,.931)
    b.post(0xe5b467,u,.851,v,.076,.046)
    if(j===6)continue
    for(const y of [.435,.855])b.bar(metal,p(z,3.268),p(z+1.926,3.268),.034,y,.035)
  }
  for(let j=0;j<82;j++){
    const z=21.56+j*.333
    strip(p(z,4.032),p(z+.31,4.032),.32,.044,0xd4a759)
  }
}
