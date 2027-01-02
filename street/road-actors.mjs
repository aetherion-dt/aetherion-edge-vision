import * as T from 'three'
import {Parts,V} from './primitives.mjs'
import {caseColor,terrain} from './road-section.mjs'

const axis=V(1,0,0),sides=[-1,1]
const graphite=0x23303f,glass=0x26394d,tyre=0x172331,iron=0x647887,silver=0xb7c8d0
const berry=0xd84636,white=0xf7fbfc,brake=0xff5d49
const rotX=a=>new T.Quaternion().setFromAxisAngle(axis,a)
const horizontal=new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2)
const id=new T.Quaternion()

// Body sections run from bonnet to tailgate, in units of length, height and width.
function shell(rows,power){
  const points=[],triangles=[]
  const n=40
  const f=a=>Math.sign(a)*Math.pow(Math.abs(a),power)
  for(const [z,base,top,lo,hi] of rows){
    const start=points.length/3
    for(let i=0;i<n;i++){
      const v=i/n*Math.PI*2
      const h=(1+f(Math.sin(v)))*.5
      points.push(f(Math.cos(v))*(lo*(1-h)+hi*h)*.5,base+(top-base)*h,z)
      const a=start+i,b=start+(i+1)%n
      if(start)triangles.push(a-n,b-n,a,b-n,b,a)
    }
  }
  const end=(rows.length-1)*n
  for(let i=1;i<n-1;i++)triangles.push(0,i+1,i,end,end+i,end+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(triangles)
  g.computeVertexNormals()
  return g
}
const profiles={
 body:[
  [-.5,.148,.316,.67,.73],[-.492,.108,.355,.87,.85],[-.455,.106,.431,.957,.914],
  [-.394,.103,.482,.974,.944],[-.31,.103,.527,1,.957],[-.202,.103,.553,.988,.957],
  [-.04,.103,.554,.96,.94],[.15,.103,.569,.977,.953],[.28,.103,.588,1,.967],
  [.37,.105,.588,.974,.942],[.474,.117,.554,.928,.862],[.498,.172,.498,.822,.78],[.5,.21,.476,.743,.74]],
 cabin:[
  [-.282,.495,.525,.85,.809],[-.226,.501,.617,.89,.853],[-.169,.51,.742,.888,.8],
  [-.093,.52,.873,.9,.787],[-.044,.52,.93,.88,.767],[.053,.515,.968,.864,.75],
  [.164,.521,.96,.88,.762],[.242,.52,.923,.875,.773],[.309,.53,.835,.873,.801],[.421,.537,.566,.807,.78]],
 roof:[
  [-.079,.883,.89,.702,.67],[-.041,.913,.944,.753,.728],[.051,.948,.995,.752,.73],
  [.164,.94,.988,.759,.702],[.232,.903,.943,.744,.718],[.269,.875,.896,.728,.67]]
}
class Mobility extends Parts{
  create(key,n){
    const profile=profiles[key]
    if(!profile&&!['rim','seat'].includes(key))return super.create(key,n)
    const geometry=profile?shell(profile,key==='cabin'?.45:.36):
      key==='seat'?new T.CapsuleGeometry(.5,1,4,12):new T.TorusGeometry(.465,.035,8,36).rotateY(Math.PI/2)
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({
      roughness:key==='cabin'?.25:.48,metalness:key==='cabin'?.14:.065
    }),n)
    mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.group.add(mesh)
    return mesh
  }
  disk(col,x,y,z,r,w){
    this.emit('tube',col,x,y,z,r*2,w,r*2,horizontal)
  }
  beam(c,a,b,w){
    this.link(c,V(...a),V(...b),w)
  }
  limb(color,a,b,w){
    const u=V(...a),v=V(...b),d=u.distanceTo(v)
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().sub(u).normalize())
    const center=u.add(v).multiplyScalar(.5)
    this.emit('seat',color,center.x,center.y,center.z,w,(d+w*.65)*.5,w,q)
  }
}

function wheel(g,x,y,z,r,phase,detail){
  const sign=Math.sign(x)||1
  g.disk(tyre,x,y,z,r,.235)
  const at=x+sign*.121
  g.disk(iron,at,y,z,.79*r,.013)
  g.disk(graphite,at+sign*.008,y,z,r*.68,.016)
  if(detail){
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+phase
      const spoke=x+sign*.144
      g.beam(silver,[spoke,y,z],[spoke,y+Math.cos(a)*r*.68,z+Math.sin(a)*r*.68],r*.11)
    }
  }
  g.disk(silver,at+sign*.018,y,z,r*.23,.02)
}
function vehicle(g,body,w,h,l,m,ego=false,detail=true){
  const radius=Math.min(.37,Math.max(.28,h*.219)),z=.45*w
  const side=h*.534
  g.emit('body',body,0,0,0,w,h,l,id)
  g.emit('cabin',glass,0,0,0,w,h,l,id)
  g.emit('roof',body,0,0,0,w,h,l,id)
  g.soft(graphite,0,.156,0,w*.88,.068,l*.947)
  g.soft(graphite,0,h*.182,.493*l,w*.802,h*.107,.067)
  g.soft(graphite,0,h*.212,-.489*l,w*.678,h*.104,.065)
  for(const s of sides){
    for(const q of [-.292,.307])wheel(g,s*(.5*w-.079),radius,q*l,radius,-m/radius,detail)
    g.soft(body,s*.533*w,h*.6,-l*.168,.157,.099,.212)
    g.beam(graphite,[s*.44*w,h*.556,-l*.138],[s*.53*w,h*.606,-l*.142],.055)
    g.beam(body,[s*.434*w,side,-l*.237],[s*.338*w,h*.918,-l*.049],.05)
    g.beam(body,[s*.347*w,h*.932,l*.19],[s*.46*w,side+.02,l*.368],.094)
    g.beam(graphite,[s*.46*w,side,l*.051],[s*.355*w,h*.943,l*.052],.05)
    for(const j of [0,.2])g.soft(iron,s*.486*w,h*.485,l*j,.024,.028,.132)
    g.beam(white,[s*.245*w,h*.35,-l*.49],[s*.423*w,h*.397,-l*.461],.064)
    g.beam(berry,[s*.26*w,h*.443,l*.5],[s*.424*w,h*.44,l*.48],.075)
    g.beam(brake,[s*.26*w,h*.473,l*.499],[s*.425*w,h*.466,l*.477],.026)
  }
  g.soft(iron,0,h*.294,l*.5,.37,.134,.028)
  g.soft(graphite,0,h*.445,l*.501,.54*w,.083,.024)
  g.lampAt(brake,0,h*.465,l*.503,.55*w,.023,.02)
  if(ego){
    g.soft(graphite,0,h*.992,.045*l,w*.6,.058,.32)
    for(const s of sides){
      const x=s*.382
      g.post(silver,x,h+.076,.045*l,.148,.146)
      g.post(graphite,x,h+.085,.045*l,.154,.073)
      g.post(0x36dcca,x,h+.101,.045*l,.156,.013)
    }
  }
}

// An upright bicycle has separate crank and wheel phases. Limb positions are
// illustrative inverse kinematics, independent of the source's 3D boxes.
function rim(g,y,z,r,m,detail){
  g.emit('rim',tyre,0,y,z,2*r,2*r,2*r,id)
  g.disk(iron,0,y,z,.043,.132)
  if(!detail)return
  for(let a=0;a<6;a++){
    const b=a*Math.PI/6-m/r
    const u=Math.sin(b)*r*.925,v=Math.cos(b)*r*.925
    g.beam(silver,[0,y-u,z-v],[0,y+u,z+v],.011)
  }
}
function cycle(g,col,m,detail){
  const front=[0,.345,-.565],back=[0,.345,.532],crank=[0,.299,.074],seat=[0,.918,.172]
  rim(g,.343,front[2],.342,m,detail);rim(g,.343,back[2],.342,m,detail)
  const fork=[0,.884,-.395]
  for(const [a,b]of [[front,fork],[back,crank],[crank,seat],[seat,back],[crank,fork],[fork,seat]])g.beam(col,a,b,.047)
  g.beam(iron,fork,[0,1.033,-.397],.039)
  g.beam(graphite,[-.331,1.04,-.399],[.331,1.04,-.399],.036)
  g.soft(graphite,0,.96,.181,.144,.08,.242)
  g.disk(graphite,...crank,.091,.105)
  if(detail)for(const h of [-.044,.043])g.beam(graphite,[.062,back[1]+h,back[2]],[.062,crank[1]+h*2,crank[2]],.013)
}
function scooter(g,col,m,detail){
  for(const b of [-.453,.43]){
    g.disk(tyre,0,.13,b,.131,.086)
    g.disk(silver,0,.13,b,.061,.09)
  }
  g.soft(graphite,0,.144,.018,.179,.088,.96)
  g.soft(col,0,.179,.034,.186,.025,.85)
  g.beam(iron,[0,.139,-.448],[0,1.205,-.321],.059)
  g.beam(col,[0,.411,-.416],[0,1.096,-.335],.068)
  g.beam(tyre,[-.234,1.205,-.321],[.234,1.205,-.321],.035)
}
function motorbike(g,col){
  for(const z of [-.79,.82]){
    g.disk(tyre,0,.345,z,.345,.17)
    g.disk(iron,0,.345,z,.235,.176)
    g.disk(silver,0,.345,z,.14,.18)
  }
  g.soft(graphite,0,.53,.024,.435,.582,.834)
  g.soft(col,0,.79,-.186,.528,.408,.796)
  g.soft(col,0,.78,.564,.475,.282,.84)
  g.soft(tyre,0,.909,.423,.476,.15,.79)
  g.soft(col,0,.871,-.735,.37,.335,.278)
  g.ball(white,0,.926,-.878,.162,.136,.093)
  g.beam(tyre,[-.425,1.153,-.481],[.425,1.153,-.481],.054)
  for(const s of sides){
    g.beam(iron,[s*.122,.34,-.77],[s*.12,1.153,-.521],.065)
    g.beam(iron,[s*.22,.416,-.03],[s*.21,.458,.888],.127)
    g.beam(iron,[s*.37,1.138,-.488],[s*.445,1.356,-.586],.024)
    g.ball(tyre,s*.445,1.356,-.586,.163,.091,.072)
  }
}
function person(g,clothes,m,kind,cap){
  const riding=kind==='cycle',skating=kind==='scoot'
  const walking=!riding&&!skating
  const a=m*4.31
  const sway=walking?.026*Math.cos(a*2):0
  const skin=0xd4ab91,pants=0x334962
  const hip=riding?[0,1.01,.17]:[0,.923+(skating?.187:sway),.034]
  const neck=riding?[0,1.466,-.112]:[0,hip[1]+.536,-.017]
  g.limb(clothes,[0,hip[1]-.015,hip[2]],[0,neck[1]-.078,neck[2]],.331)
  g.ball(pants,0,hip[1]-.027,hip[2],.331,.222,.255)
  g.ball(skin,0,neck[1]+.15,neck[2]-.032,.202,.263,.219)
  g.post(skin,0,neck[1]+.02,neck[2],.13,.13)
  const hat=cap?0xf3ecde:0x343944
  g.ball(hat,0,neck[1]+.212,neck[2]-.017,.226,.159,.243)
  if(riding||skating)g.soft(0x374d65,0,neck[1]-.199,neck[2]+(riding?.281:.18),.305,.344,.176)
  for(const s of sides){
    let knee,ankle,elbow,hand
    const joint=[s*.108,hip[1],hip[2]]
    const shoulder=[s*.177,neck[1]-.054,neck[2]]
    if(riding){
      const turn=m*1.14+(s>0?0:Math.PI)
      const py=.299+.163*Math.cos(turn),pz=.074-.163*Math.sin(turn)
      ankle=[s*.144,py+.099,pz+.059]
      const y=ankle[1]-joint[1],z=ankle[2]-joint[2]
      const l=Math.max(.001,Math.hypot(y,z))
      const mid=Math.sqrt(Math.max(.006,.418**2-l*l*.25))
      knee=[s*.151,joint[1]+y*.5-mid*z/l,joint[2]+z*.5+mid*y/l]
      hand=[s*.279,1.045,-.399];elbow=[s*.259,1.187,-.146]
      g.beam(iron,[s*.081,.299,.074],[s*.081,py,pz],.035)
      g.soft(tyre,s*.146,py,pz,.166,.027,.094)
    }else if(skating){
      ankle=[s*.036,.277,s*.178];knee=[s*.087,.682,s*.066-.066]
      hand=[s*.197,1.201,-.321];elbow=[s*.234,1.235,-.029]
    }else{
      const q=s*Math.sin(a),lift=Math.max(0,s*Math.cos(a))
      ankle=[s*.1,.092+lift*.102,.042-q*.242]
      knee=[s*.109,(ankle[1]+hip[1])*.5,-.047-q*.112-lift*.094]
      hand=[s*.214,hip[1]-.088,neck[2]+q*.206-.086]
      elbow=[s*.23,hip[1]+.2,neck[2]+q*.104+.014]
    }
    g.limb(pants,joint,knee,.133);g.limb(pants,knee,ankle,.099)
    g.soft(cap?white:iron,ankle[0],ankle[1]-.037,ankle[2]-.068,.114,.088,.242)
    g.limb(clothes,shoulder,elbow,.113);g.limb(skin,elbow,hand,.083)
    g.ball(skin,...hand,.097,.109,.093)
  }
}
function mileage(path){
  let total=0
  return path.map((a,j)=>{
    const b=path[j-1]
    if(a&&b){
      const d=Math.hypot(a.center[0]-b.center[0],a.center[1]-b.center[1])
      if(d>.13)total+=d
    }
    return total
  })
}
export function traffic(group,model,dark){
  const g=new Mobility(group,3000)
  const odometers=new Map()
  for(const [id,path] of model.paths)odometers.set(id,mileage(path))
  const clothes=dark?[0x758baf,0xbec9d0,0x8facca,0xdfbd83]:[0x48607c,0x859aae,0x51687d,0xa25c39]
  const gray=dark?0x8193a7:0xa6b6c6
  const tint=dark?0x37e6cd:caseColor
  return function draw(frame,chosen,showRig=true){
    g.begin()
    const car=frame.rig
    g.at(-car.y,terrain(car.x,car.y)+.006,-car.x,-car.yaw)
    g.base.multiply(new T.Matrix4().makeTranslation(0,0,-1.21))
    if(showRig)vehicle(g,0xf9fcff,1.91,1.506,4.82,car.x,true)
    for(const a of frame.subjects){
      const [x,y]=a.center
      const focus=a.id===chosen,near=a.distance<12
      if(!focus&&(a.distance>49||Math.abs(y)>28||x< -18||x>94))continue
      const [l,w,h]=a.dimensions
      const kind=a.type
      const tone=focus?tint:gray
      const path=odometers.get(a.id),t=frame.tick*.2,k=Math.floor(t)
      const d=path?path[k]+(t-k)*((path[k+1]??path[k])-path[k]):a.length||0
      const skin=focus?tint:clothes[a.key%clothes.length]
      const floor=terrain(x,y)
      g.at(-y,floor+.008,-x,-a.yaw)
      if(kind==='car')vehicle(g,tone,w,h,l,d,false,near||focus)
      else if(kind==='cycle'||kind==='bicycle'){
        cycle(g,focus?tint:kind==='cycle'?0x45618a:iron,d,near||focus)
        if(kind==='cycle')person(g,skin,d,kind,a.key%2)
      }else if(kind==='motorcycle')motorbike(g,tone)
      else if(kind==='scoot'||kind==='portable'){
        scooter(g,tone,d)
        if(kind==='scoot')person(g,skin,d,kind,true)
      }else if(kind==='person'||kind==='bicyclist'||kind==='portable-rider'){
        if(h<.98&&!focus)g.ball(gray,0,h*.5,0,w*.6,h,l*.6)
        else person(g,skin,d,'walk',a.key%2)
      }else{
        g.soft(gray,0,h*.5,0,w*.94,h,l*.92)
      }
    }
    g.flush()
  }
}
