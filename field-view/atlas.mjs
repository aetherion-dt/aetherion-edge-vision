import {readMap} from './open-city.mjs'

const cityNames={
  sel:['서울 · 잠실','Seoul · Jamsil','ソウル・蚕室'],
  tyo:['도쿄 · 신주쿠','Tokyo · Shinjuku','東京・新宿'],
  nyc:['뉴욕 · 맨해튼','New York · Manhattan','ニューヨーク・マンハッタン'],
  sin:['싱가포르 · 마리나 베이','Singapore · Marina Bay','シンガポール・マリーナベイ']
}
export const cities=Object.keys(cityNames)
import {levels,storeyName} from './storeys.mjs'
export {levels}
export function nameOf(key,t){
  return cityNames[key]?t(cityNames[key]):t(['탈린공대 {0}','TalTech · {0}','タリン工科大学 {0}'],storeyName(key,t))
}
export function city(data,key) {
  if(!cities.includes(key))throw Error('Unknown map')
  return {...readMap(JSON.stringify(data[key])),city:key}
}
export function extent(s){
  if(!s.base)return s.bounds
  const pts=s.base.flat()
  const x=pts.map(p=>p[0]),z=pts.map(p=>p[1])
  return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]
}
export function floor(s,level,whole=false){
  if(!levels.includes(level)||s.id!=='campus')throw Error('Invalid floor')
  if(!whole)return {...s,level,whole:false}
  const [l,t,r,b]=extent(s)
  return {...s,level,whole:true,bounds:[l,t,r,b],focus:[.5*(l+r),.5*(t+b)],
    view:[18,63],span:Math.max(r-l,b-t)*1.22}
}

function draw(canvas,s){
  const w=canvas.width=418,h=canvas.height=240
  const c=canvas.getContext('2d')
  const [l,t,r,b]=extent(s)
  const k=Math.min((w-12)/(r-l),(h-18)/(b-t))*(s.base?1:1.5)
  c.fillStyle='#dbe8e6';c.fillRect(0,0,w,h)
  c.translate(w/2,h/2);c.scale(k,k);c.translate(-(l+r)/2,-(t+b)/2)
  function line(p,color,width,solid){
    c.beginPath()
    for(const [x,z] of p)c.lineTo(x,z)
    if(solid){c.closePath();c.fillStyle=solid;c.fill()}
    if(width>0){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  }
  if(s.base){
    for(const q of s.base)line(q,'',0,'#fafcfc')
    for(const room of s.rooms)line(room.outline,'#95bbb9',.16,room.id%5?'#eaf4f7':'#bad9d5')
    const [a,m,x,z]=s.bounds
    line([[a,m],[a,z],[x,z],[x,m]],'#118879',.28,'#6cbfac38')
    for(const [h,p,,low]of s.buildings)if(low===0)line(p,'#305464',.11,'#305464')
    for(const tr of s.tracks.slice(0,2))line(tr.samples.map(a=>a.slice(1,3)),tr.kind==='robot'?'#155cc2':'#ce6717',.48)
  }else{
    for(const [width,path]of s.roads)line(path,'#fff',width)
    for(const [height,p]of s.buildings)line(p,'#65879c',.59,height>100?'#518991':'#99b5c0')
  }
}
export function atlas(host,data,t,select,current){
  const h=title=>{
    const line=document.createElement('h3')
    line.textContent=t(title);host.append(line)
    const panel=document.createElement('div')
    panel.className='atlas'
    host.append(panel)
    return panel
  }
  function tile(panel,key,s,caption){
    const btn=document.createElement('button')
    btn.className='siteTile'
    btn.dataset.map=String(key)
    if(current===key)btn.setAttribute('aria-current','true')
    const img=document.createElement('canvas'),name=document.createElement('b'),extra=document.createElement('small')
    img.setAttribute('aria-hidden','true')
    draw(img,s)
    name.textContent=nameOf(key,t)
    extra.textContent=caption
    btn.append(img,name,extra)
    btn.onclick=()=>select(key,s)
    panel.append(btn)
  }
  const metro=h(['Open City · 도심 210m 구역','Open City · 210 m city blocks','Open City・街区の一辺は210 m'])
  for(const key of cities){
    const site=data.cities[key]
    tile(metro,key,site,t(['건물 윤곽 {0}개','{0} building footprints','建物の輪郭 {0}件'],site.buildings.length))
  }
  const school=h(['탈린공대 · 실제 BIM 도면','TalTech · BIM floor plans','タリン工科大学・BIM図面'])
  for(const lv of levels){
    const site=lv===2?data.campus:data.floors[lv]
    tile(school,lv,site,t(['실 {0}개 · 문 {1}곳','{0} rooms · {1} doorways','{0}室・開口{1}か所'],site.rooms.length,site.doors.length))
  }
  const note=document.createElement('p')
  note.textContent=t(['카메라와 이동 경로는 모의 실험입니다. 도면의 녹색 테두리는 처음 분석할 구역입니다.',
    'Cameras and routes are simulated. Green outlines mark the initial study areas.',
    'カメラと経路は模擬データです。緑枠は初期の分析範囲です。'])
  host.append(note)
}
