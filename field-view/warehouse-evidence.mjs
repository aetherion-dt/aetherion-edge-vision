import {splitViews} from './warehouse-split.mjs'
import {methods} from './warehouse-notes.mjs'

export function evidence(dialog,m,w,copy,pose,choose,close,still){
  const $=id=>dialog.querySelector('#'+id)
  const {cameras,clock}=m.data
  const esc=(x)=>String(x)
  let generation=0
  function compare(i) {
    const token=++generation,options=cameras[4].samples
    $('proofTitle').textContent=copy.stills
    $('proofBody').innerHTML=`<div class="topics times">${options.map((d,j)=>
        `<button data-sample="${j}" aria-pressed="${i===j}">${Math.round(d.t)}${copy.sec}</button>`).join('')}</div>
      <div class="wipeTools">
        <button id="photoZoom">${w('작업자 확대','Zoom to worker','作業者を拡大')}</button>
        ${still?`<div class="switch">
          <button id="wipe100">${w('실제 사진','Photo','実写')}</button>
          <button id="wipe50">${w('겹쳐 보기','Split','重ねる')}</button>
          <button id="wipe0">3D</button>
          </div><input aria-label="${w('사진과 3D 경계 이동','Move photo and 3D divider','写真と3Dの境界を移動')}" id="wipe" type="range" min="0" max="100" value="100">`:''}
      </div>
      <div class="stills">${['4','5'].map(id=>{
        const entry=cameras[id].samples[i]
        return `<section><h3>C${id} <span>${entry.t.toFixed(3)}${copy.sec}</span></h3>
            <canvas id="still${id}" width="800" height="610" role="img" aria-label="${copy.stills} C${id}"></canvas>
            <div class="prooftip">${entry.head?w('원은 실제 사진의 안전모 위치입니다.','Ring = helmet in the photo.','丸印は写真のヘルメット位置です。'):
                w('사진에서 안전모를 확인하기 어렵습니다.','No clear helmet in this photo.','写真でヘルメットを確認できません。')}</div></section>`
        }).join('')}</div>
      <p>${i===0?w('4번은 쌓아 둔 상자에 몸이 가려집니다. 5번에서는 작업자의 발까지 보입니다.',
          'Crates hide the worker’s body in C4. C5 also shows the feet.',
          'カメラ4では荷箱に体が隠れます。カメラ5では足元まで見えます。'):
          w('두 사진은 촬영 시각이 조금 다릅니다. 영상 속 표시와 안전모 위치를 대조하세요.',
          'Exposure times differ slightly. Compare the helmet positions with the projection in the video.',
          '撮影時刻にはわずかな差があります。ヘルメットの位置を映像の印と比べましょう。')}</p>
      <div class="comparison"><button id="applyTime" class="primary">${w('이 시각을 3D로 보기','See this time in 3D','この時刻を3Dで見る')}</button></div>`
    splitViews(dialog,['4','5'].map(id=>[id,cameras[id].samples[i]]),still,w,()=>generation===token,()=>{
      if(generation===token)$('proofTitle').textContent=w('사진을 열 수 없습니다.','Could not open photograph.','写真を開けません。')
    })
    for(const b of dialog.querySelectorAll('button[data-sample]')){
      b.onclick=()=>{
        const k=Number(b.dataset.sample)
        compare(k)
        dialog.querySelector(`button[data-sample="${k}"]`).focus({preventScroll:true})
      }
    }
    $('applyTime').onclick=()=>{close();choose(options[i].k,true)}
  }
  function numbers(){
    $('proofTitle').textContent=copy.sensor
    const list=clock.anchors
    const sorted=list.filter(x=>x[3]!=null).sort((a,b)=>a[3]-b[3])
    const high=sorted.at(-1)[3]+.1
    $('proofBody').innerHTML=`<p>${w('안전모 중심과 P 사이의 차이입니다. 각 줄을 누르면 해당 영상으로 이동합니다.',
        'Distance from the helmet centre to P in the image. Select any row to inspect that frame.',
        'ヘルメット中心とPのずれです。行を選ぶと該当フレームを表示します。')}</p>
      <div class="samples">${list.map(([k,x,y,px])=>{
        const title=px==null?copy.gap:px.toFixed(1)+' px'
        return `<button data-frame="${k}" class="${px==null?'na':px>=5?'high':''}"><span>${m.rows[k].t.toFixed(1)}${copy.sec}</span>
          <i><b style="width:${((px||0)/high*100).toFixed(2)}%"></b></i><strong>${title}</strong></button>`
      }).join('')}</div>`
    for(const b of dialog.querySelectorAll('button[data-frame]')){
      b.onclick=()=>{close();choose(Number(b.dataset.frame),false)}
    }
  }
  function about(){
    $('proofTitle').textContent=copy.method
    $('proofBody').innerHTML=`<div class="method">${methods(w,m).map(([title,body])=>
      `<section><h3>${esc(title)}</h3><p>${esc(body)}</p></section>`).join('')}
      <div class="links"><a target="_blank" rel="noopener noreferrer" href="https://doi.org/10.5281/zenodo.14181589">THUIL · Zenodo ↗</a>
        <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a></div></div>`
  }
  return kind=>{
    const t=pose()
    ++generation
    if(kind==='methods')about()
    else if(kind==='check')numbers()
    else{
      const q=cameras[4].samples
      compare(q.reduce((o,k,i)=>Math.abs(k.t-t)<Math.abs(q[o].t-t)?i:o,0))
    }
    dialog.showModal()
    dialog.scrollTop=0
    $('proofBody').scrollTop=0
  }
}
