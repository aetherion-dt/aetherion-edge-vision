// A classic worker keeps WASM module loading independent of the UI thread.
let detector;
onmessage=async({data})=>{
  try{
    if(data.start){
      if(data.local){
        self.edgeEntry=URL.createObjectURL(data.local.module);
        self.edgeModelFiles={};
        for(const [key,file] of Object.entries(data.local.blobs))self.edgeModelFiles[key]=URL.createObjectURL(file);
      }
      const {Detector}=await import(self.edgeEntry??'./sensing.mjs');
      detector=new Detector();
      await detector.start(data.start,2,true);
      postMessage({ready:true});
    }else{
      const frame=detector.observe(data.image,data.t);
      postMessage({frame});
    }
  }catch(err){postMessage({error:String(err?.message??err)})}
  finally{data.image?.close()}
};
