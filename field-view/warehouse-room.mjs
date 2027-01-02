import {Parts,V} from './primitives.mjs'
import {rad,clamp} from './sight.mjs'

const graphite=0x263a48, steel=0x70889b, zinc=0xbecacf, rubber=0x29323f
const warm=0xffbd55, ivory=0xf5f7f4, azure=0x3689ef
const bins=[0x607788,0x4a68bd,0x5d7799,0x537dc6,0x999d9f,0x285fa2,0x62778b]
const PALE=0xb7c8ce
const ends=[-1,1]

function screen(b,x,z,w,h,d,blue) {
  b.box(blue?0x6a90b7:ivory,x,h*.5+.065,z,w-.018,h-.154,d-.023)
  for(const i of ends){
    b.box(zinc,x+i*(w/2-.015),h*.5,z,.035,h,.046)
    b.box(steel,x+i*(w/2-.018),.065,z,.066,.053,.43)
    for(const j of ends)b.ball(rubber,x+i*(w/2-.018),.035,z+j*.156,.047,.068,.068)
    b.box(PALE,x,i>0?h-.018:.144,z,w,.036,d)
    b.box(blue?0x3c628c:0xdce6e9,x,h*.29,z+i*d*.45,w-.14,.012,.011)
  }
}
function crate(b,x,z,w,h,d,j){
  const color=bins[j%bins.length]
  const count=clamp(Math.round(h/.367),2,5),unit=h/count
  for(let k=0;k<count;k++){
    const mid=(k+.5)*unit,top=(k+1)*unit
    const tint=k===count-1&&j%3===0?0x466bc9:color
    b.box(tint,x,mid,z,w-.052,unit-.024,d-.052)
    b.box(tint,x,top-.027,z,w,.048,d)
    b.box(tint,x,mid-unit*.5+.025,z,w-.04,.037,d-.045)
    for(const i of ends){
      b.box(graphite,x,top-.102,z+i*(d/2-.02),w*.28,.051,.014)
      b.box(graphite,x+i*(w/2-.021),top-.102,z,.017,.051,d*.31)
      for(const v of ends)b.box(tint,x+i*(w/2-.026),mid,z+v*(d/2-.032),.035,unit-.014,.046)
    }
    if(k===count-1){
      b.box(0x314b68,x,top-.016,z,w-.066,.022,d-.06)
      for(const i of ends){
        b.box(ivory,x+i*w*.25,top-.157,z+i*(d/2-.021),w*.16,.088,.015)
        b.box(warm,x+i*w*.25,top-.145,z+i*(d/2-.013),w*.16,.017,.01)
      }
    }
  }
}
function platform(b,x,z,w,d){
  b.box(graphite,x,.127,z,w,.081,d)
  for(const i of ends)for(const j of ends)b.ball(rubber,x+i*(w*.5-.064),.058,z+j*(d*.5-.065),.135,.135,.043)
}
function furniture(b,x,z,w,h,d,kind) {
  platform(b,x,z,w,d)
  const dock=kind==='dock'
  for(const i of ends)for(const j of ends){
    b.post(steel,x+i*(w*.5-.024),h*.5+.044,z+j*(d*.5-.024),.037,h-.10)
  }
  b.box(dock?graphite:steel,x,h-.034,z,w,.057,d)
  if(dock){
    for(const i of ends)b.lampAt(0x74f5dc,x+i*w*.43,h+.005,z,.026,.019,d)
    b.post(0x4c6088,x,h+.008,z,.36,.025)
    b.post(ivory,x,h+.034,z,.24,.036)
    b.box(0x987043,x,.43,z,w*.9,.38,d*.85)
  }else{
    for(const i of ends){
      b.box(kind==='cart'?0x5a7587:0x263952,x+i*w*.23,h*.30,z,w*.422,h*.3,d*.826)
      b.box(0x36547c,x,h*.53,z,w,.041,d)
      b.box(kind==='cart'?0x4967a8:0xe1e7eb,x,h*.72,z+i*.057,w*.74,h*.33,d*.595)
      b.box(0xe9ece6,x,h*.71,z+i*(d*.3+.06),w*.16,.094,.012)
    }
  }
}
export function visualCamera(group,c) {
  const b=new Parts(group)
  b.at(c.x,0,c.z,-c.yaw*rad)
  b.post(graphite,0,c.h*.5,0,.069,c.h)
  b.post(steel,0,.025,0,.52,.052)
  b.post(warm,0,.3,0,.088,.15)
  b.soft(ivory,0,c.h,0,.43,.32,.48)
  b.soft(graphite,0,c.h,-.225,.34,.257,.13)
  b.ball(azure,0,c.h,-.282,.155)
  b.lampAt(0x60fdc1,.117,c.h+.073,-.296,.022,.013,.014)
  b.reset()
  b.flush()
}
function warehouseBase(b,bounds,dark){
  const [l,t,r,f]=bounds,w=r-l,d=f-t,x=(l+r)/2,z=(t+f)/2
  b.box(dark?0x213744:0x8ba2af,x,-.213,z,w+.18,.286,d+.18)
  b.box(dark?0x344a55:0xc3cfd1,x,-.039,z,w,.076,d)
  for(let u=Math.ceil(l);u<r;u+=1){
    b.box(dark?0x465c69:0xb1c2cb,u,.001,z,.012,.002,d)
  }
  for(let v=Math.ceil(t);v<f;v+=1){
    b.box(dark?0x465c69:0xb1c2cb,x,.001,v,w,.002,.012)
  }
  for(const i of ends){
    b.box(0xffde91,x,.003,z+i*(d/2-.19),w-.32,.006,.047)
    b.box(0xffde91,x+i*(w/2-.19),.003,z,.047,.006,d-.34)
    for(let j=0;j<6;j++) {
      const px=l+.37+j*.147
      b.box(0x475b69,px,.007,z+i*(d/2-.42),.061,.012,.312,i*.5)
    }
  }
  for(const [u,v] of [[8.25,-.59],[.0,.0]]) {
    b.box(0xf8f9dd,u,.007,v,.37,.012,.029)
    b.box(0xf8f9dd,u,.007,v,.028,.012,.37)
  }
}

export function architecture(group,model,dark) {
  const b=new Parts(group)
  warehouseBase(b,model.data.bounds,dark)
  model.data.blocks.forEach(([kind,x,z,w,d,h],j)=>{
    if(kind==='screen'||kind==='blue')screen(b,x,z,w,h,d,kind==='blue')
    else if(kind==='board'){
      for(let k=-2;k<3;k++){
        const u=x+k*w*.19
        b.box(k%2?0xcdab77:0xd9bd93,u,h*.5,z,w*.164,h,d-.12)
        b.box(0xe7cda4,u,h-.051,z,w*.178,.063,d-.065)
      }
    }else if(kind==='crate')crate(b,x,z,w,h,d,j)
    else furniture(b,x,z,w,h,d,kind)
  })
  b.flush()
}
function worker(b,row){
  const {p,pace,path,turn}=row
  const stride=clamp((pace-.08)/1.01),phase=path*5.09
  const swing=Math.sin(phase)*stride
  const bob=.019*stride*(1+Math.sin(phase*2))
  const shirt=0xd97759,fabric=0x415363,skin=0xc38c67
  b.at(p.x,0,p.z,-turn*rad)
  b.soft(fabric,0,.816+bob,0,.34,.2,.239)
  b.soft(shirt,0,1.123+bob,0,.402,.574,.264)
  b.post(skin,0,1.431+bob,0,.113,.128)
  b.ball(skin,0,p.h-.151,-.018,.208,.251,.216)
  b.ball(0xffc822,0,p.h-.047,-.002,.268,.166,.263)
  b.ball(0xd28e09,0,p.h-.065,-.045,.295,.035,.332)
  b.box(0xd6e5eb,.096,1.226+bob,-.138,.074,.093,.016)
  b.box(ivory,0,1.221+bob,.138,.192,.035,.012)
  for(const i of ends){
    const k=i*swing
    const hip=V(i*.091,.80+bob,0),knee=V(i*.103,.467+Math.max(0,k)*.045,-.059+.15*k)
    const foot=V(i*.103,.119+Math.max(0,i*Math.cos(phase))*.077*stride,.282*k)
    b.link(fabric,hip,knee,.156)
    b.link(fabric,knee,foot,.123)
    b.ball(fabric,knee.x,knee.y,knee.z,.129,.132,.153)
    b.soft(rubber,foot.x,foot.y-.049,foot.z-.044,.137,.11,.245)
    b.box(ivory,foot.x,foot.y-.097,foot.z-.034,.132,.025,.232)
    const arm=V(.179*i,1.327+bob,0),elbow=V(.255*i,1.049+bob,-.128*k+.031)
    const palm=V(.226*i,.848+bob+.048*Math.abs(k),-.122-.214*k)
    b.link(shirt,arm,elbow,.118);b.link(skin,elbow,palm,.086)
    b.ball(skin,palm.x,palm.y,palm.z,.089,.139,.105)
  }
  b.reset()
}
function copter(b,row){
  const d=row.d,landed=d.h<.2,unit=.115
  b.at(d.x,Math.max(.059,d.h),d.z,-(row.air?.yaw||0)*rad)
  b.soft(graphite,0,.001,0,.136,.069,.142)
  b.soft(0x2b67dd,0,.033,0,.115,.032,.087)
  b.lampAt(landed?0xffbd43:0xaaeaff,0,.012,-.071,.032,.024,.014)
  for(const i of ends)for(const j of ends){
    const x=unit*i,z=unit*j,phase=landed?.31:i*j*row.t*14.4
    b.link(graphite,V(0,0,0),V(x,.0,z),.024)
    b.post(steel,x,0,z,.034,.056)
    b.box(i===j?azure:graphite,x,.045,z,.159,.009,.02,phase)
    b.lampAt(j<0?0x74f8d5:0xf88e5a,x,-.017,z,.018,.016,.018)
  }
  b.reset()
}
export function entities(parent) {
  const b=new Parts(parent,54)
  return (row,view)=>{
    b.begin()
    if(row.p){
      worker(b,row)
      if(view!=='air')copter(b,row)
    }
    b.flush()
  }
}


// Context beyond the estimated racks. These distant walls and trusses are
// illustrative scenery only; no camera or subject ray can reach them.
export function hall(group,dark) {
  const b=new Parts(group)
  const wall=dark?0x495968:0xe0e3df
  const trim=dark?0x6b808d:0xabbbc0
  b.box(dark?0x24343d:0x96a3a8,0,-.39,0,34,.29,23)
  b.box(wall,0,8.24,0,34,.2,23)
  for(const i of ends) {
    const x=15.1*i,z=10.4*i
    b.box(wall,x,4.05,0,.2,8.38,21.2)
    b.box(wall,0,4.05,z,30,.2,8.38)
    b.box(trim,x*.992,.47,0,.055,1.47,20.8)
    b.box(trim,0,.47,z*.986,30,1.47,.063)
    b.box(steel,x*.994,6.08,0,.23,.27,21.2)
    b.box(graphite,0,6.12,z*.98,30,.19,.16)
    for(let k=-3;k<=3;k++) {
      const a=2.64*k
      b.box(steel,x*.99,3.88,a,.21,7.96,.21)
      b.box(steel,a*1.6,3.88,z*.975,.215,7.96,.25)
      if(k!==0||i===1){
        const u=a+1.25
        b.box(0x517890,x*.986,4.02,u,.116,1.81,2.25)
        b.lampAt(dark?0x557e9e:0xdaf3ff,x*.981,4.02,u,.061,1.68,2.11)
        b.box(trim,x*.978,4.02,u,.079,.056,2.11)
        b.box(trim,x*.977,4.02,u,.079,1.71,.049)
      }
    }
    for(let j=-3;j<=3;j++){
      const a=j*4.42
      b.box(steel,a,7.27,0,.11,.25,21)
      b.box(steel,a,6.57,i*4.25,.094,.07,6.51)
      b.lampAt(0xfff4da,a,6.465,i*4.25,.176,.064,5.42)
      b.link(steel,V(a,6.54,i*6.87),V(a,7.31,i*6.11),.032)
      b.link(steel,V(a,6.54,i*1.59),V(a,7.31,i*2.29),.032)
    }
    for(let j=0;j<3;j++) {
      const a=(j-1)*7.8
      b.box(0x7b8b94,a,1.78,z*.98,3.44,3.81,.19)
      for(let k=0;k<15;k++)b.box(trim,a,k*.237+.03,z*.965,3.32,.214,.13)
      b.box(0x436078,a,2.1,z*.955,3.28,.33,.076)
      b.box(warm,a,3.77,z*.951,.76,.11,.08)
      for(const v of ends)b.post(warm,a+v*1.71,.434,z*.926,.164,1.184)
    }
  }
  b.flush()
}
