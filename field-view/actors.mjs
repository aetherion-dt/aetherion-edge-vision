import {delivery,articulated} from './crosswalk-actors.mjs'
import {estimate} from './joints.mjs'
import {rigged} from './articulation.mjs'
import * as T from 'three'
import { Parts, V } from './primitives.mjs'
import { bracket, clamp, rad, SIZE } from './sight.mjs'
const wheels=0x21313b, glass=0x153b50
const coats=[0x24507c,0x5297ad,0x1e665f,0x8e6962,0x534782,0xbb7246,0x315473]
const skins=[0xc48965,0xeab595,0x995e43,0xe0a378,0x804738,0xdca17c]
const bodyColors=[0xeaecea,0xa6b6ba,0x495a73,0x274961,0xbd6547,0xf7f8f3,0x49788d,0xf1f6f1]
function person(b,n,cm,phase,fast,detail) {
  const d=fast*Math.sin(phase), lift=fast*.025*(1-Math.cos(2*phase))
  const skin=skins[n%skins.length],trouser=0x293e54
  b.soft(cm,0,1.094+lift,0,.408,.59,.234)
  b.soft(trouser,0,.821+lift,.005,.336,.185,.229)
  b.post(skin,0,1.424+lift,0,.108,.142)
  b.ball(skin,0,1.546+lift,-.01,.212,.285,.234)
  b.ball(0x212f3a,0,1.62+lift,.012,.235,.174,.24)
  if(detail) {
    b.ball(0x212f3a,0,1.54+lift,.069,.211,.181,.138)
    b.box(0x203b4c,0,1.188+lift,.123,.19,.29,.041)
    b.box(0xf0f6f8,.078,1.238+lift,-.122,.066,.04,.008)
  }
  for(const i of [-1,1]) {
    const stride=d*i, leg=V(.088*i,.807+lift,0)
    const knee=V(.096*i,.46+lift+Math.max(0,stride)*.052,-.07+stride*.155)
    const heel=V(.097*i,.103+Math.max(0,Math.cos(phase)*i)*.078*fast,stride*.28)
    b.link(trouser,leg,knee,.146)
    b.link(trouser,knee,heel,.121)
    b.soft(0x273540,heel.x,heel.y-.032,heel.z-.063,.125,.11,.235)
    const shoulder=V(.188*i,1.312+lift,.01), elbow=V(.25*i,1.032+lift,.034-stride*.138)
    const wrist=V(.235*i,.806+lift+Math.abs(stride)*.04,-.079-stride*.252)
    b.link(cm,shoulder,elbow,.116)
    b.link(cm,elbow,wrist,.091)
    if(detail)b.ball(skin,wrist.x,wrist.y,wrist.z,.093,.129,.087)
  }
}
function wheel(b,x,y,z,r,thickness,phase,details) {
  const i=Math.sign(x),a=V(x-thickness/2,y,z),p=V(x+thickness/2,y,z)
  b.link(wheels,a,p,r*2,'tube')
  if(!details)return
  a.x-=.008;p.x+=.008
  b.link(0xa4b5c1,a,p,r*1.21,'tube')
  b.ball(0x42596b,x+i*(thickness/2+.014),y+Math.cos(phase)*r*.31,z+Math.sin(phase)*r*.31,r*.32)
}
export function rover(b,cm,t,details=true) {
  b.soft(0x253b46,0,.164,0,.49,.185,.563)
  b.soft(cm,0,.244,0,.455,.158,.566)
  for(const i of [-1,1])for(const z of [-.179,.179])wheel(b,.248*i,.122,z,.122,.087,t,details)
  b.box(0xe1ebef,0,.342,.016,.399,.031,.505)
  b.soft(0x324956,0,.409,.045,.263,.126,.174)
  b.post(0x213b4d,0,.526,.04,.099,.17)
  b.post(0xc9dbe3,0,.621,.04,.192,.092)
  b.post(0x254658,0,.676,.04,.19,.04)
  b.post(cm,0,.702,.04,.189,.023)
  b.box(0x253b46,0,.463,-.13,.292,.088,.084)
  b.lampAt(0x55fff1,0,.469,-.175,.11,.03,.012)
  b.lampAt(0xffde8b,0,.205,-.291,.31,.04,.024)
  if(details) {
    for(const i of [-1,1]) {
      b.post(0x2f3a42,.152*i,.399,-.114,.021,.119)
      b.lampAt(0xf95e57,.137*i,.249,.284,.091,.03,.022)
      b.box(0xc7d5d7,.066*i,.33,.23,.081,.053,.028)
      b.ball(0x132a35,.105*i,.474,-.173,.046)
    }
    b.lampAt(0x06e3bf,.095*Math.sin(t),.675,.04+.093*Math.cos(t),.028,.034,.02)
  }
}
function car(b,cm,phase,detail) {
  b.soft(0x243747,0,.42,0,1.83,.32,4.36)
  b.soft(cm,0,.692,0,1.859,.654,4.49)
  b.soft(glass,0,1.106,.124,1.666,.67,2.949)
  b.soft(cm,0,1.435,.22,1.51,.158,2.15)
  b.soft(cm,0,.985,-1.735,1.75,.171,.899)
  b.lampAt(0xe1faff,0,.775,-2.245,1.454,.087,.025)
  b.lampAt(0xff7961,0,.753,2.245,1.56,.086,.024)
  for(const i of [-1,1]) {
    for(const z of [-1.42,1.411])wheel(b,i*.867,.316,z,.314,.205,phase,detail)
    b.box(cm,.825*i,1.16,.16,.044,.417,.133)
    if(detail)b.soft(cm,.927*i,1.027,-.759,.196,.105,.204)
  }
}
function large(b,cm,kind,phase,detail,coach=false) {
  const bus=kind==='bus',d=bus?10.8:7.55
  b.soft(wheels,0,.57,0,2.34,.59,d-.13)
  if(bus) {
    b.box(coach?0xecf0ec:cm,0,1.695,0,2.429,2.496,d)
    b.box(glass,0,2.139,0,2.46,1.067,d+.02)
    b.soft(0xf5f5e9,0,2.98,0,2.42,.23,d-.08)
    for(const i of [-1,1])for(let z=-4.57;z<5;z+=1.28)b.box(cm,1.234*i,2.13,z,.028,1.15,.086)
    b.box(0xb6c6c9,0,3.12,.93,1.65,.18,3.126)
    if(coach){
      for(const i of [-1,1]){
        b.box(0x2d4f76,i*1.219,1.33,0,.02,.17,d-.14)
        b.box(0x538090,i*1.219,1.15,0,.02,.061,d-.14)
        b.soft(0x193143,i*1.36,1.92,-d*.49,.14,.35,.17)
        b.lampAt(0xf06345,i*1.06,.93,d*.5,.14,.35,.016)
        b.box(0x526573,0,3.104,i*3.76,.71,.036,.59)
      }
      b.box(0x2a455a,1.242,1.41,-d*.418,.039,2.09,.92)
    }
  }else{
    b.soft(cm,0,1.47,-2.58,2.34,2.1,2.28)
    b.soft(glass,0,1.925,-2.684,2.355,.747,2.14)
    b.box(0xd7dee4,0,1.874,1.196,2.46,2.351,5.1)
    b.box(0xf4f7f9,0,3.067,1.19,2.49,.163,5.11)
  }
  for(const i of [-1,1]) {
    for(const z of [1.24-d/2,d/2-1.61,d/2-2.42])wheel(b,i*1.102,.417,z,.41,.32,phase,detail)
    b.lampAt(0xffeeaa,.876*i,.815,-d/2,.369,.129,.108)
  }
}
// Compact two-axle service bus. Match the front and curb side in
// the crossing recording without changing the vehicle's occlusion solid.
function serviceBus(b,red,phase) {
  const white=0xeeeeda, paint=0x273641, window=0x15364a
  b.soft(paint,0,.51,0,2.34,.46,10.71)
  b.soft(white,0,.915,0,2.421,1.037,10.8)
  b.soft(red,0,1.54,0,2.44,.435,10.78)
  b.soft(window,0,2.158,0,2.427,1.159,10.719)
  b.soft(red,0,2.825,0,2.437,.396,10.777)
  b.box(red,0,3.04,1.123,1.6,.208,3.28)
  for(let i=0;i<5;i++)b.box(0x6e393b,0,3.15,.42+i*.37,1.42,.018,.11)
  b.soft(0x263540,0,1.98,-5.336,2.263,1.468,.132)
  b.box(window,0,1.91,-5.41,2.131,1.044,.025)
  b.box(0x211f20,0,2.577,-5.403,1.709,.274,.03)
  for(let i=0;i<7;i++)b.lampAt(0xffb177,(i-3)*.156,2.571,-5.42,.108,i%2?.066:.108,.009)
  for(let i=0;i<4;i++)b.box(0x506271,0,.796-i*.059,-5.409,1.24,.029,.027)
  b.box(0x244537,0,.565,-5.425,.392,.183,.016)
  for(const i of [-1,1]){
    for(const z of [-3.21,3.02])wheel(b,i*1.104,.425,z,.418,.32,phase,true)
    for(let z=-4.72;z<5.05;z+=1.23)b.box(0x2e3840,1.214*i,2.123,z,.035,1.19,.073)
    b.box(0x81929d,1.216*i,1.398,0,.014,.042,10.49)
    b.box(red,i*1.204,1.978,-5.224,.042,1.354,.215)
    b.box(white,i*1.186,2.545,-4.21,.09,.086,1.169)
    b.link(paint,V(.98*i,2.578,-5.321),V(1.45*i,2.439,-5.606),.058)
    b.soft(paint,i*1.44,2.247,-5.603,.168,.323,.149)
    b.box(paint,.886*i,.826,-5.413,.47,.19,.03)
    b.lampAt(0xfff2c6,.826*i,.83,-5.44,.285,.11,.025)
    b.lampAt(0xfca247,1.066*i,.83,-5.44,.072,.11,.025)
    b.lampAt(0xff6540,i*.988,.903,5.404,.176,.35,.022)
    b.link(paint,V(.436*i,1.45,-5.44),V(.436*i-.38,1.68,-5.44),.028)
  }
  for(const z of [-4.592,.085]){
    b.box(paint,-1.228,1.56,z,.044,2.233,1.03)
    for(const k of [-1,1])b.box(0x375669,-1.253,1.62,z+.25*k,.02,1.866,.411)
  }
}
function motorcycle(b,cm,phase,detail) {
  for(const z of [-.717,.717])wheel(b,.001,.312,z,.298,.153,phase,detail)
  b.soft(0x2a3543,0,.43,.21,.34,.255,1.3)
  b.soft(cm,0,.689,.072,.426,.327,1.19)
  b.soft(0x1d2e39,0,.884,-.528,.497,.36,.213)
  b.lampAt(0xfef5c9,0,.885,-.642,.274,.164,.048)
  b.lampAt(0xee5438,0,.729,.664,.238,.119,.043)
  b.soft(cm,0,.969,.153,.45,.473,.44)
  b.ball(0x203648,0,1.345,.045,.36,.37,.384)
  b.soft(0x84b9cc,0,1.347,-.119,.277,.132,.056)
  for(const i of [-1,1]){
    b.link(wheels,V(.19*i,.74,.122),V(.218*i,.33,-.07),.154)
    b.link(cm,V(.19*i,1.081,.013),V(.226*i,.935,-.452),.125)
    b.link(wheels,V(.093*i,.312,-.717),V(.116*i,.84,-.52),.056)
  }
}

const progress=new WeakMap()
function pathLength(track,t){
  if(!progress.has(track)){
    let total=0
    progress.set(track,track.samples.map(([at,x,z],i,rows)=>{
      if(i)total+=Math.hypot(x-rows[i-1][1],z-rows[i-1][2])
      return [at,total]
    }))
  }
  const [a,b,f]=bracket(progress.get(track),t)
  return a[1]+(b[1]-a[1])*f
}
export class Actors {
  constructor(scene,site) {
    this.crossing=site==='tokyo'
    this.tallinn=site==='tallinn'
    this.parts=new Parts(scene,1600)
  }
  update(world,focus,visible,trackMap,time,scale=1,viewOnly=false) {
    const b=this.parts
    b.begin()
    for(const p of world.all) {
      if(!visible(p))continue
      const n=parseInt(p.id.slice(1),10)||0
      const detail=focus===p.id||world.all.length<9
      const cm=focus===p.id?0xf37634:trackMap.get(p.id)?.tint??(p.kind==='person'?coats[n%coats.length]:
        p.kind==='robot'?0xf1bc36:p.kind==='bus'?0xcd5049:bodyColors[n%bodyColors.length])
      const tr=trackMap.get(p.id)
      const motion=clamp((p.velocity-.04)*1.7)
      const speed=tr?.origin==='video' && p.kind!=='person'?clamp(p.velocity/2):motion
      const dt=time-(tr?.samples[0]?.[0]||0)
      // Avoid discontinuities in the walk cycle as the playback rate changes.
      const phase=dt*(p.kind==='person'?6.31:13.97)+n*.21
      if(tr?.poses && rigged(b,estimate(tr,time),tr.anchorFeet?{...p,anchorFeet:true}:p,cm,skins[n%skins.length],motion,detail,time))continue
      b.at(p.x,p.floor+.013*scale,p.z,p.yaw*rad)
      if(p.kind==='person'&&(tr?.positionOnly||this.crossing&&viewOnly)){
        const marker=focus===p.id?0xf59b4d:0x7a9daa
        b.post(0x284455,0,.027,0,.6,.044)
        b.post(marker,0,.061,0,.51,.035)
        b.post(marker,0,.558,0,.12,.995)
        b.ball(marker,0,1.124,0,.235,.235,.235)
        continue
      }
      if(this.tallinn&&tr&&p.kind==='robot'){
        delivery(b,cm,pathLength(tr,time)/.106,detail,wheel)
        continue
      }
      if(this.tallinn&&tr&&p.id==='B01'){
        articulated(b,cm,pathLength(tr,time)/.423,wheel)
        continue
      }
      if(tr?.dimensions){
        const [w,l,h]=tr.dimensions,base=SIZE[p.kind]
        b.base.scale(V(w/base[0],h/base[2],l/base[1]))
      }
      if(p.kind==='bike')motorcycle(b,cm,phase,detail)
      else if(p.kind==='person')person(b,n,tr?.poses&&focus!==p.id?0x81949e:cm,phase,motion,detail)
      else if(p.kind==='robot')rover(b,cm,speed>.01?phase:0,detail)
      else if(p.kind==='car')car(b,cm,phase,detail)
      else if(this.crossing&&p.kind==='bus')serviceBus(b,cm,speed>.01?phase:0)
      else large(b,cm,p.kind,phase,detail,p.kind==='bus'&&tr?.coach)
    }
    b.flush()
  }
}
