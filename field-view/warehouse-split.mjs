import {clamp} from './sight.mjs'
import {stillImage} from './warehouse-film.mjs'

// Use a single wipe position on both photographs. The two perspectives
// are different exposures; each render uses the corresponding log sample.
export function splitViews(container,entries,still,w,valid,failed){
  const $=id=>container.querySelector('#'+id)
  const wipe=$('wipe'),zoom=$('photoZoom'),pairs=[]
  let close=true
  function plot(){
    if(!valid())return
    const split=still?Number(wipe.value)/100:1
    zoom.setAttribute('aria-pressed',String(close))
    for(const [canvas,image,scene,anchor]of pairs){
      const c=canvas.getContext('2d')
      const {width:rw,height:rh}=image
      const x=anchor?anchor[0]*.8:rw*.5,y=anchor?anchor[1]*.8:rh*.5
      const factor=anchor&&close?.473:1
      const W=rw*factor,H=rh*factor
      const l=clamp(x-W*.5,0,rw-W),t=clamp(y-H*.272,0,rh-H)
      c.drawImage(image,l,t,W,H,0,0,rw,rh)
      if(still&&split<1){
        c.save();c.beginPath();c.rect(rw*split,0,rw*(1-split),rh);c.clip()
        c.drawImage(scene,l,t,W,H,0,0,rw,rh);c.restore()
        if(split>0){
          c.fillStyle='rgba(3,30,43,.79)';c.fillRect(rw*split-4,0,8,rh)
          c.fillStyle='#fff';c.fillRect(rw*split-2,0,4,rh)
        }
      }
      if(anchor){
        const u=(x-l)/factor,v=(y-t)/factor
        c.beginPath();c.arc(u,v,close?26:16,0,Math.PI*2)
        c.lineWidth=6;c.strokeStyle='rgba(10,26,40,.79)';c.stroke()
        c.lineWidth=3;c.strokeStyle='#57fbdf';c.stroke()
      }
    }
    if(wipe)wipe.setAttribute('aria-valuetext',w('사진 ','Photo ','写真 ')+Math.round(split*100)+'% · 3D '+Math.round((1-split)*100)+'%')
    for(const k of [0,50,100]){
      const button=$('wipe'+k)
      if(button)button.setAttribute('aria-pressed',String(k===Math.round(split*100)))
    }
  }
  if(wipe){
    wipe.oninput=()=>plot()
    for(const k of [0,50,100])$('wipe'+k).onclick=()=>{wipe.value=k;plot()}
  }
  zoom.onclick=()=>{close=!close;plot()}
  for(const [id,entry]of entries){
    const canvas=$('still'+id),image=document.createElement('canvas')
    stillImage(image,entry).then(()=>{
      if(!valid())return
      const scene=document.createElement('canvas')
      scene.width=canvas.width=image.width
      scene.height=canvas.height=image.height
      if(still)still(scene,id,entry)
      pairs.push([canvas,image,scene,entry.head])
      canvas.dataset.ready='true'
      plot()
    }).catch(failed)
  }
}
