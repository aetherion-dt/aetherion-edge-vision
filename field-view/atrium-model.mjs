import {Parts,V} from './primitives.mjs'

// The lecterns, mats, doorway and seating are a schematic reconstruction
// from the left view. Furniture and obstruction tests share one footprint.
export function atriumModel(site,group,dark){
  const m=new Parts(group)
  const ink=dark?0x536777:0x425966,frame=dark?0x798b97:0x9faeb3
  const trim=dark?0x2f4354:0x354253,wood=dark?0x9a704d:0xc78e58
  const paper=dark?0xb0c6d1:0xe8efed,glass=dark?0x253c54:0xb0ced7,blue=dark?0x426d9a:0x3c7591
  const floor=dark?[0x374656,0x384959,0x384b58,0x384956]:[0xe0e0da,0xe1e1da,0xdedfd8,0xe2e3dd]
  m.box(ink,-1.5,-.147,-3.5,13.38,.22,22.05)
  for(let i=-6;i<=3;i++)for(let j=-11;j<=5;j++){
    m.box(floor[((i+8)*11+(j+20)*13+i*j)%4],(i-.25)*1.315,-.022,j*1.29,1.306,.044,1.282)
  }
  // Recessed entrance with pairs of door leaves and walk-off mats.
  for(const z of [1.18,-.02,-1.89,-3.08,-5.18,-6.37]){
    m.box(trim,-5.72,.006,z,2.68,.011,.96)
    for(let i=-5;i<6;i++)m.box(ink,-5.72,.012,z+i*.074,2.61,.001,.016)
  }
  for(let i=0;i<3;i++){
    const z=.58-3.16*i
    for(const s of [-1,1]){
      m.box(frame,-7.53,1.35,z+s*1.36,.145,2.7,.1)
      m.box(glass,-7.78,1.39,z+s*.66,.044,2.7,1.24)
      for(const y of [.22,1.05,2.44])m.box(ink,-7.685,y,z+s*.66,.155,.062,1.27)
      m.box(frame,-7.655,1.23,z+s*.048,.088,2.41,.06)
      m.box(paper,-7.745,1.55,z+s*.66,.04,.033,1.2)
      m.box(ink,-7.571,1.21,z+s*.2,.036,.54,.04)
    }
    m.box(frame,-7.48,2.56,z,.71,.14,2.85)
    m.lampAt(0x78e2bb,-7.085,2.68,z,.04,.134,.49)
  }
  for(const [a,b]of [[-14,-7.8],[2.8,7.2],[-7.4,2.4]]){
    const top=b===2.4?2.66:0
    m.box(glass,-7.667,(4.08+top)*.5,(a+b)*.5,.068,4.08-top,b-a)
    for(let z=a;z<b;z+=1.07)m.box(ink,-7.605,(4+top)*.5,z,.09,4.1-top,.061)
  }
  m.box(paper,-7.33,4.1,-3.5,1.02,.19,21.7)
  m.box(wood,-6.8,4.065,-3.5,.088,.079,21.7)
  for(let j=0;j<21;j++){
    const z=-13.92+j
    m.post(frame,-6.82,4.63,z,.047,.91)
    m.lampAt(0xfff0c9,-7.21,3.982,z,.068,.038,.81)
  }
  m.box(ink,-6.82,5.08,-3.52,.079,.068,21.02)
  // Right stair beyond the study boundary. It is not traversable in the sample.
  for(let j=0;j<22;j++){
    const z=7.17-j*.279,y=.154*(j+1)
    m.box(frame,5.02,y*.5,z,1.9,y,.28)
    m.box(paper,5.02,y,z,1.94,.031,.282)
    if(!(j%3))m.post(ink,4.082,y+.452,z,.048,.936)
  }
  m.link(wood,V(4.08,1.084,7.17),V(4.08,4.304,1.33),.078)
  m.box(ink,5.03,3.336,-.2,1.97,.115,2.85)
  for(const [h,p,kind,base]of site.buildings){
    const x=(p[0][0]+p[2][0])*.5,z=(p[0][1]+p[2][1])*.5
    const a=p[1][0]-p[0][0],b=p[2][1]-p[1][1],mid=(base+h)*.5
    if(kind==='pier'){
      m.box(ink,x,mid,z,a,h,b)
      for(let j=-3;j<=3;j++)m.box(trim,x+a*.5,.5*h,z+j*.095,.019,h,.033)
      m.box(wood,x,.038,z,a+.035,.075,b+.045)
    }else if(kind==='table'||kind==='high'){
      const tall=kind==='high'
      m.post(ink,x,.02,z,.45,.04);m.post(ink,x,mid,z,.106,h)
      if(tall)m.soft(wood,x,h,z,a,.068,b)
      else m.post(paper,x,h,z,a,.062)
      m.box(blue,x-.075,h+.046,z,.177,.01,.26,.44)
      m.post(wood,x+.098,h+.098,z+.088,.087,.156)
      m.post(paper,x+.098,h+.174,z+.088,.093,.024)
    }else if(kind==='chair'){
      const fabric=x<1.1?blue:trim
      const table=site.buildings.find(([,v,k])=>k==='table'&&Math.hypot(x-v[0][0]-.34,z-v[0][1]-.34)<1.1)
      m.at(x,0,z,table?Math.atan2(table[1][0][0]+.34-x,z-table[1][0][1]-.34):0)
      m.soft(fabric,0,.4,0,.57,.175,.55);m.soft(fabric,0,.615,.242,.606,.519,.129)
      for(const s of [-1,1]){
        m.soft(fabric,s*.267,.523,0,.082,.252,.441)
        for(const q of [-1,1])m.link(frame,V(.204*s,.35,.155*q),V(.258*s,0,.226*q),.029)
      }
      m.reset()
    }else if(kind==='placard'||kind==='sign'){
      const main=kind==='placard'
      m.box(trim,x,mid,z,a,h-base,b)
      if(!main)for(const s of [-1,1])m.link(ink,V(x,h,z),V(x+s*.48,.01,z),.025)
      for(const s of [-1,1]){
        m.box(main?blue:wood,x+s*(a*.5+.005),mid,z,.012,h-base-.07,b-.07)
        m.box(paper,x+s*(a*.5+.017),mid+.08,z,.011,.032,b*.49)
        for(const r of [-1,1])m.link(paper,V(x+s*(a*.5+.024),mid+.08,z+s*.224),V(x+s*(a*.5+.024),mid+.08+r*.081,z+s*.121),.026)
        if(main)for(let j=0;j<4;j++)m.box(paper,x+s*(a*.5+.017),mid-.16-j*.049,z,.012,.011,j===3?.24:b*.52)
      }
    }else if(kind==='stand'){
      m.post(frame,x,mid,z,a,h);m.post(ink,x,.015,z,.31,.03)
    }else if(kind==='box'){
      m.post(frame,x,mid,z,a,h);m.post(trim,x,h+.003,z,a-.075,.011)
      m.post(paper,x,h-.16,z,a+.004,.026)
    }else{
      m.soft(paper,x,mid,z,a,h,b)
      m.soft(trim,x,h-.03,z,a+.024,.09,b+.026)
      m.box(blue,x+a/2,h-.26,z,.016,.16,.14)
    }
  }
  m.flush()
}

// The room outside the surveyed floor is a visual backdrop for the low
// camera. Keep it out of the overview and out of all coverage statistics.
export function atriumBackdrop(group,dark){
  const m=new Parts(group),wall=dark?0x2d4054:0xdddeda
  const metal=dark?0x698392:0x738794,oak=dark?0x765940:0xbd8256
  const navy=dark?0x1f3547:0x364c5e,stone=dark?0x425467:0xc8c9c3
  const glow=dark?0x80cfe6:0xe2f6f7
  m.box(stone,-1.32,-.12,9.66,13.86,.192,4.91)
  m.box(wall,-1.26,2.43,11.55,13.84,4.87,.29)
  m.box(wall,5.78,2.49,-1.4,.18,5.01,27)
  m.box(wall,-1,2.49,-15.26,14.31,5.01,.21)
  m.box(wall,-1.27,5.02,-1.6,14.02,.24,26.8)
  m.box(stone,-7.56,2.4,9.33,.15,4.8,4.68)
  for(let j=0;j<5;j++){
    const x=4-j*2.43
    for(let s=-5;s<5;s++)m.lampAt(0xfff3cc,x,4.88,s*2.35,.107,.06,1.68)
  }
  for(const z of [-15.08,11.33]){
    const sign=z>0?-1:1
    for(let j=0;j<7;j++){
      const x=-6.72+j*1.864
      m.box(metal,x,2.35,z,1.84,4.7,.12)
      for(const side of [-1,1])for(const height of [1.35,3.68]){
        m.lampAt(glow,x+.444*side,height,z+sign*.072,.838,height>2?1.63:2.61,.04)
      }
      m.box(navy,x,.18,z+sign*.101,1.86,.36,.1)
    }
  }
  for(let j=0;j<5;j++){
    m.box(navy,5.58,1.96,-12.5+j*4,.21,3.93,3.74)
    m.box(metal,5.42,1.96,-12.5+j*4,.14,3.78,3.65)
  }
  for(const j of [-4.44,2.72]){
    m.box(navy,j,1.68,10.46,3.26,3.38,.83)
    for(let q=-9;q<=9;q++)m.box(oak,j+q*.162,1.65,9.976,.128,3.28,.206)
    m.box(navy,j,1.75,9.793,1.88,1.06,.168)
    m.lampAt(glow,j+.22,1.82,9.689,.894,.089,.029)
    m.lampAt(glow,j+.08,1.56,9.689,1.147,.039,.029)
    for(const q of [-1,1])m.link(glow,V(j+.69,1.82,9.675),V(j+.516,1.82+q*.126,9.675),.066)
    m.box(stone,j,.29,9.47,3,.581,.689)
    m.box(navy,j,.584,9.47,2.96,.013,.641)
    for(let k=0;k<29;k++){
      const x=j+1.318-k*.093,z=9.47+Math.sin(k*2.71)*.196
      m.ball([0x387363,0x4b8d6e,0x729c7b][k%3],x,.7,z,.168,.267+.36*Math.sin(k*2.9)**2,.184)
    }
  }
  m.flush()
}
