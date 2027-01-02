import {lastTick} from './road-motion.mjs'

// Publish a photographic comparison only when both halves refer to the
// same exposure. Late decodes from another view or a seek are discarded.
export function recordingLayer(canvas,films,update){
  let showing=null,loading=null,wanted=null,version=0
  const ctx=canvas.getContext('2d',{alpha:false})
  function clear(){
    version++
    showing=loading=wanted=null
    canvas.hidden=true
    delete canvas.dataset.frame
    delete canvas.dataset.camera
  }
  function present(request){
    const {args,image}=request
    const {options,reset}=args
    const rawLeft=options.before==='clear'&&options.cut>0
    const photo=options.art==='clear'||(rawLeft&&options.cut>0)
    const sample=request.sample
    if(photo){
      if(canvas.hidden||showing?.key!==request.key||showing?.image!==image){
        canvas.width=image.naturalWidth
        canvas.height=image.naturalHeight
        ctx.drawImage(image,0,0)
      }
      const [x,y]=options.pivot
      canvas.style.objectPosition=`${100*x}% ${100*y}%`
      const p=options.cut*100
      canvas.style.clipPath=rawLeft?`inset(0 ${100-p}% 0 0)`:`inset(0 0 0 ${p}%)`
    }
    canvas.hidden=!photo
    canvas.dataset.frame=String(sample)
    canvas.dataset.camera=String(options.cam)
    showing=request
    update(options,sample,reset,request.rate,image)
  }
  function show(options,tick,reset){
    const task=films.photo(options.cam,tick)
    wanted={options,reset}
    if(task.key===showing?.key&&task.rate===showing.rate){
      if(loading){loading=null;version++}
      present({...showing,args:wanted})
      return
    }
    if(task.key+task.rate===loading)return
    const v=++version
    loading=task.key+task.rate
    task.ready.then(image=>{
      if(v!==version)return
      loading=null
      if(!image){clear();update(null);return}
      present({...task,image,args:wanted})
      if(task.sample<lastTick)films.photo(options.cam,task.sample+(task.rate===10?1:5))
    })
  }
  return {show,clear}
}
