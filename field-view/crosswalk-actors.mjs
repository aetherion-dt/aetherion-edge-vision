import {V} from './primitives.mjs'

// Small delivery vehicle, in metres. Wheel angle derives from path length.
export function delivery(b,color,phase,detail,wheel){
  const shell=0xf3f2e9, trim=0x122635
  b.soft(trim,0,.145,0,.42,.13,.62)
  b.soft(0x2b3a45,0,.224,0,.46,.161,.67)
  for(const side of [-1,1]){
    for(const z of [-.223,0,.223])wheel(b,.240*side,.108,z,.106,.074,phase,detail)
    b.lampAt(0xffebc0,side*.161,.247,-.343,.102,.03,.018)
    b.lampAt(0xf05242,side*.164,.24,.339,.093,.026,.013)
  }
  b.soft(shell,0,.376,.008,.519,.239,.667)
  b.soft(trim,0,.488,-.002,.536,.075,.691)
  b.soft(shell,0,.534,-.002,.534,.075,.699)
  b.soft(color,0,.574,-.015,.278,.011,.332)
  b.soft(0x122c3c,0,.421,-.33,.428,.118,.04)
  for(const side of [-1,1]){
    b.soft(0x35495a,.26*side,.399,.036,.015,.119,.254)
    b.soft(color,.271*side,.404,.033,.008,.039,.174)
    if(detail){
      b.ball(0x2e6379,side*.105,.421,-.355,.047,.047,.017)
      b.ball(0x82dfed,side*.107,.427,-.365,.018,.018,.005)
      b.lampAt(0xe6fff5,.264*side,.346,-.185,.029,.06,.055)
    }
  }
  b.post(trim,.194,.718,.24,.014,.426)
  b.soft(color,.236,.89,.24,.094,.061,.01)
  b.lampAt(0xffbd5e,.196,.946,.239,.027,.024,.027)
}

// Bodies are rigid for the line-of-sight test. The centre joint identifies
// the articulated vehicle without inferring a steering angle from one view.
export function articulated(b,color,phase,wheel){
  const window=0x213a47,white=0xf7f9ef,base=0x304452
  for(const side of [-1,1]){
    const z=side*4.71
    b.soft(base,0,.602,z,2.385,.61,8.48)
    b.soft(white,0,1.119,z,2.494,1.28,8.46)
    b.soft(window,0,2.092,z,2.514,1.27,8.43)
    b.soft(white,0,2.78,z,2.491,.229,8.457)
    b.soft(0xbad0d2,0,2.934,z+.21,1.66,.16,4.1)
    for(let k=-3;k<=3;k++)b.box(0x667e88,0,3.021,z+k*.39,1.18,.023,.103)
    for(const i of [-1,1]){
      b.box(color,1.244*i,.915,z,.026,.724,7.87)
      b.box(white,1.248*i,1.35,z,.019,.14,7.92)
      for(let k=-3;k<=3;k++)b.box(0x536a78,1.256*i,2.09,z+k*1.06,.024,1.232,.057)
      b.box(0x335460,1.253*i,1.57,z+.45,.033,2.128,.92)
      b.box(window,i*.888,.778,side*8.931,.481,.244,.047)
      b.lampAt(side===-1?0xfff6de:0xff6464,i*.888,.784,side*8.96,.381,.122,.023)
    }
    b.soft(window,0,1.946,8.89*side,2.29,1.52,.14)
  }
  b.box(0x243545,0,1.64,0,2.248,2.39,1.064)
  for(let i=-4;i<=4;i++)b.box(0x51606b,0,1.65,.107*i,2.373,2.425,.044)
  for(const side of [-1,1]){
    for(const z of [-6.89,-1.858,6.47])wheel(b,1.118*side,.429,z,.423,.319,phase,true)
    b.soft(0x20363e,1.245*side,2.33,-8.835,.148,.382,.281)
  }
}
