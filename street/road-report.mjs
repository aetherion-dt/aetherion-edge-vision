import {continuity} from './road-score.mjs'
import {methods} from './road-playback.mjs'

export const reportCopy=w=>({
  shift:w('번호가 바뀐 구간','ID switches','ID切替'),
  promptJump:w('차이가 큰 순간','Largest gap','差が大きい時点'),
  counts:w('위치가 맞아도 같은 대상을 계속 따라갔을까요?','Did the same track follow the subject?','同じIDで追跡できた？'),
  rule:w('연속한 두 시점에 모두 위치가 일치했지만 추적 번호가 바뀐 횟수입니다.','Switches count changes in estimated track ID when a reference matched at both adjacent samples.','連続する両時点で位置が一致し、推定した追跡IDが変わった回数です。'),
  title:w('위치 추정 비교','Position estimates','位置推定の比較'),
  question:w('사진만 보고 거리를 잴 수 있을까요?','How well can images place objects?','画像から距離はどこまで分かる？'),
  choices:[w('공개 위치','Recorded','公開位置'),w('영상 추정','Images','映像推定'),w('영상 + 라이다','Images + LiDAR','映像＋LiDAR')],
  tooltip:w('3D 모형의 위치를 결정하는 자료','Position source for the 3D models','3Dモデルの位置情報'),
  method:w('추정 방식과 한계','Method and limitations','推定方法と限界'),
  compare:w('결과 비교','Compare','比較'),
  linked:w('위치 일치','In range','位置一致'),
  miss:w('일치 없음','No match','一致なし'),
  outside:w('비교 범위 밖','Outside sample','対象外'),
  carry:w('이동 추정','Projected','移動予測'),
  unscored:w('킥보드 제외','E-scooter excluded','キックボードは対象外'),
  nears:w('추정 위치 · 20 m','Estimates · 20 m','推定位置・20 m'),
  note:w('주황색은 영상에서 찾은 후보입니다. 3D 위치 추정에는 여러 화면을 함께 씁니다.',
    'Orange marks image detections. Estimates combine views.',
    'オレンジは映像上の検出候補。複数の映像を使って位置を推定します。'),
  found:w('위치 일치','Matched','位置一致'),
  error:w('오차 중앙값','Median error','誤差中央値'),
  missed:w('기록만','Record only','記録のみ'),
  extra:w('추정만','Estimate only','推定のみ'),
  set:w('반경 20m · 18개 시점','Within 20 m · 18 samples','半径20 m・18時点'),
  prompt:w('시간을 눌러 그 순간으로 이동하세요.','Select a time to inspect it.','時間を選ぶとその瞬間に移動します。'),
  sec:w('초',' s','秒'),
  jump:w('3D로 보기','Show in 3D','3Dで見る'),
  select:w('선택한 대상','Selected subject','選択対象'),
  whole:w('전체 구간','Entire sequence','全区間'),
  summary:w('위치 일치 · 기록 수','Matches · Records','位置一致・記録数'),
  use:w('선택한 순간의 수평 오차','Horizontal error at selected time','選択時点の水平誤差'),
  context:w('자전거·보행자·자동차·오토바이를 0.5초마다 비교했습니다. 같은 종류의 중심이 1.5m 이내인 짝을 한 번만 셉니다. 킥보드와 기타 분류는 비교에서 제외했습니다.',
    'Every 0.5 s we pair cars, bikes, people and motorcycles, once each, with a same-class centre within 1.5 m. The reference set excludes e-scooters and other categories.',
    '車・自転車・人・バイクを0.5秒ごとに比較。同じ種類で中心が1.5 m以内の組を1回だけ数えます。キックボードなどは照合対象外です。'),
  meaning:w('오차는 짝이 맞은 위치만 집계했습니다. 같은 대상도 여러 시점에 포함됩니다. 두 시점 사이에는 최대 0.4초간 속도로 이동을 추정합니다. 영상의 개체와 3D 모형이 서로 바뀔 수 있습니다.',
    'Error covers matched pairs only. One subject can appear at several instants. Between samples, tracks can coast for up to 0.4 s. Identities can switch.',
    '誤差は一致した組のみ。1つの対象も複数回数えます。記録の間は最大0.4秒、速度から移動を推定します。追跡対象が入れ替わる場合があります。'),
  evidence:w('영상 검출 결과는 미리 계산했습니다. 브라우저는 카메라 보정값과 촬영차의 위치, 영상 속 크기와 지면을 이용합니다. 라이다를 더하면 실제 표면 거리도 씁니다. 대상의 공개 위치는 계산이 끝난 뒤 비교와 선택에만 사용합니다.',
    'Detections were precomputed. The browser uses camera calibration, vehicle pose, image sizes and a ground plane. The second method can use measured surface depths. Reference object positions enter only for comparison and selection after estimation.',
    '検出結果は事前に計算済み。ブラウザはカメラ校正値、撮影車の位置、画像中の大きさと地面を使い、LiDAR併用時は表面の距離も利用します。対象の公開位置は推定後の照合と選択にのみ使います。'),
  caution:w('기록 영상 한 구간의 비교입니다. 실시간 운전이나 안전 판단에 쓸 수 없습니다.',
    'This replay covers one clip. Results cannot be used for driving or safety decisions.',
    '1区間の記録の比較です。運転や安全判断には使えません。')
})

export function trackSwitch(w){
  const T=reportCopy(w)
  return `<div id="sourceControl" hidden>
    <div class="select" role="group" aria-label="${T.tooltip}">
    ${methods.map((key,i)=>`<button id="from-${key}" aria-pressed="${!i}">${T.choices[i]}</button>`).join('')}
    </div>
    <button id="scores" title="${T.title}" aria-haspopup="dialog">${T.compare}<span>↗</span></button>
  </div>`
}

export function reportDialog(w,L){
  const T=reportCopy(w)
  return `<dialog id="scoreDialog" aria-labelledby="scoreTitle">
   <header><div><div class="brow">${T.title}　 ·　${T.set}</div><h2 id="scoreTitle">${T.question}</h2></div>
   <button id="dismissScores" class="close" aria-label="${L.close}">×</button></header>
   <p>${T.context}</p>
   <section id="overview">
     ${[1,2].map(i=>`<article>
       <b>${T.choices[i]}</b>
       <strong id="totalMatches${i}"></strong>
       <span>${T.found}</span>
       <div class="resultBar"><i id="fillScore${i}"></i></div>
       ${[T.missed,T.extra,T.error].map((n,k)=>`<div class="outcome"><span>${n}</span><b id="value${i}-${k}"></b></div>`).join('')}
     </article>`).join('')}
   </section>
   <section class="findSample">
     <div class="row"><b id="reportWhich"></b><strong id="reportTime"></strong></div>
     <div class="trackSummary"><span id="idSummary"></span><button id="peakTime">${T.promptJump} →</button></div>
     <div id="pairBars" role="group" aria-label="${T.use}"></div>
     <div class="reportKey"><span><i class="pass"></i>${T.linked}</span><span><i class="unmatched"></i>${T.miss}</span><span><i></i>${T.outside}</span></div>
     <p>${T.prompt}</p>
     <div class="pickSource">${[1,2].map(i=>`<button id="pick${i}"><span>${T.choices[i]}</span><b id="spot${i}"></b><small>${T.jump} →</small></button>`).join('')}</div>
   </section>
   <details><summary>${T.method}</summary><p>${T.rule}</p><p>${T.evidence}</p><p>${T.meaning}</p></details>
   <p class="limits">${T.caution}</p></dialog>`
}


export function reportSheet(root,w,visit){
  const $=id=>root.getElementById(id),T=reportCopy(w)
  const dialog=$('scoreDialog')
  const marks=Array.from({length:18},(_,i)=>{
    const b=document.createElement('button')
    b.innerHTML='<i></i><i></i><span></span>'
    b.lastElementChild.textContent=i%4===0?(i*.5).toFixed(0):''
    $('pairBars').append(b)
    return b
  })
  $('dismissScores').onclick=()=>dialog.close()
  return (store,target,label,k)=>{
    const list=[store.run('camera'),store.run('fusion')]
    const value=(s,i)=>s.samples[i].pairs.find(x=>x.ref.id===target)
    const state=(s,i)=>value(s,i)?'pass':s.samples[i].missing.some(x=>x.id===target)?'unmatched':'outside'
    function select(i){
      $('reportTime').textContent=(i*.5).toFixed(1)+T.sec
      for(const [j,btn]of marks.entries())btn.setAttribute('aria-pressed',String(j===i))
      list.forEach((s,h)=>{
        const v=value(s,i)
        $('spot'+(h+1)).textContent=v?v.error.toFixed(2)+' m':state(s,i)==='unmatched'?T.miss:T.outside
        $('pick'+(h+1)).onclick=()=>{
          dialog.close()
          visit(methods[h+1],i*5)
        }
      })
    }
    $('reportWhich').textContent=label+' · '+(target.startsWith('portable:')?T.unscored:T.use)
    list.forEach(({score:s},j)=>{
      const h=j+1
      $('totalMatches'+h).textContent=s.matches+' / '+s.labels
      $('fillScore'+h).style.transform='scaleX('+(s.labels?s.matches/s.labels:0)+')'
      for(const [a,v]of [s.missing,s.unknown,s.median==null?'—':s.median.toFixed(2)+' m'].entries()){
        $('value'+h+'-'+a).textContent=String(v)
      }
    })
    const jumps=list.map(s=>continuity(s.samples,target))
    $('idSummary').textContent=T.shift+'　'+jumps.map(s=>s.links?s.switches+' / '+s.links:'—').join('　·　')
    $('idSummary').title=T.rule
    const choices=list[0].samples.map((_,i)=>{
      const errors=list.map(q=>value(q,i)?.error)
      const score=state(list[0],i)==='outside'?-1:
        errors.every(Number.isFinite)?Math.abs(errors[1]-errors[0]):
        errors.some(Number.isFinite)?2:-1
      return {score,i}
    }).filter(v=>v.score>=0)
    const best=choices.sort((a,b)=>b.score-a.score||a.i-b.i)[0]
    $('peakTime').hidden=!best
    $('peakTime').onclick=()=>{if(best)select(best.i)}
    for(const [i,b]of marks.entries()){
      const text=list.map((s,j)=>{
        const st=state(s,i)
        b.children[j].className=st
        const name=st==='pass'?T.linked:st==='unmatched'?T.miss:T.outside
        return T.choices[j+1]+' '+name
      })
      b.onclick=()=>select(i)
      b.title=(i*.5).toFixed(1)+T.sec+' · '+text.join(' · ')
      b.setAttribute('aria-label',b.title)
    }
    select(k)
    dialog.showModal()
    dialog.scrollTop=0
  }
}

export const scoreStyle=`
#sourceControl{display:flex;align-items:center;gap:9px}
#drive #sourceControl button{min-height:30px}
#drive #scores{border-color:transparent;color:var(--tone);padding-inline:4px}
#drive #scores span{font-size:14px}
#drive[data-trace=true] #kind{background:#102334ec;color:#fff;max-width:48%;font-size:12px;line-height:1.4;border:1px solid #ffffff45}
#drive[data-trace=true] #tag{background:#073968f2}
#drive[data-trace=true] #tag:after{border-top-color:#073968}
#drive[data-trace=true] #tag.low{background:#8b4b0eeb}
#drive[data-trace=true] #tag.low:after{border-top-color:#8b4b0e}
#scoreDialog{width:min(626px,calc(100vw - 28px));padding:24px;border-radius:22px;line-height:1.5;letter-spacing:-.02em;overscroll-behavior:contain}
#scoreDialog header{align-items:flex-start;margin-bottom:11px}
#scoreDialog h2{margin-top:4px;font-size:23px;text-wrap:balance}
#scoreDialog p{font-size:14px;line-height:1.55;color:var(--muted);text-wrap:pretty}
#overview,.pickSource{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#overview{margin:17px 0}
#overview article{border-radius:16px;padding:16px 19px;background:var(--wash);font-size:13px}
#overview article+article{background:var(--pale)}
#overview article>b{display:block;font-size:15px}
#overview article>strong{display:block;color:var(--ink);font-size:27px;font-weight:730;letter-spacing:-.04em;line-height:1.18;margin-top:7px}
#overview article>span{display:block;color:var(--muted)}
.resultBar{height:6px;border-radius:5px;overflow:hidden;background:var(--line);margin:8px 0 13px}
.resultBar i{display:block;height:100%;background:var(--sky);transform-origin:left}
#overview article+article .resultBar i{background:var(--tone)}
.outcome{display:flex;align-items:baseline;justify-content:space-between;gap:4px;font-size:13px;line-height:1.7;color:var(--muted)}
.outcome b{color:var(--ink);white-space:nowrap}
.findSample{margin:10px 0 13px}
.findSample .row{font-size:14px;flex-wrap:wrap}
#reportTime{color:var(--tone);font-size:18px}
.trackSummary{display:flex;align-items:center;gap:8px;font-size:12.5px;flex-wrap:wrap;justify-content:space-between;color:var(--muted);margin:5px 0}
#peakTime{padding:3px 8px;color:var(--tone);min-height:30px;font-size:12px}
#pairBars{display:grid;grid-template-columns:repeat(18,minmax(0,1fr));gap:1px;margin-top:6px}
#pairBars button{display:flex;flex-direction:column;gap:4px;align-items:stretch;padding:5px 2px 2px;border:0;min-height:50px;border-radius:6px;background:transparent}
#pairBars button[aria-pressed=true]{outline:2px solid var(--tone);outline-offset:-1px}
#pairBars span{align-self:center;text-align:center;min-height:14px;font-size:11px}
#pairBars i,.reportKey i{background:var(--tile);height:12px;border-radius:3px}
.reportKey,.reportKey span{display:flex;align-items:center;gap:5px}
.reportKey{gap:15px;flex-wrap:wrap;font-size:12px;margin:6px 0;color:var(--muted)}
.reportKey i{height:9px;width:9px}
#pairBars .pass,.reportKey .pass{background:var(--tone)}
#pairBars .unmatched,.reportKey .unmatched{background:#db8129}
.pickSource{margin-top:10px}
.pickSource button{display:flex;gap:4px;flex-direction:column;padding:13px 6px;color:var(--tone)}
.pickSource button b{font-size:19px;color:var(--ink)}
.pickSource small{font-size:12px}
#scoreDialog details{border-top:1px solid var(--line);padding-top:9px}
#scoreDialog summary{font-size:14px;font-weight:680;cursor:pointer;color:var(--tone)}
#scoreDialog details p{margin-top:10px}
#scoreDialog p.limits{font-size:12.5px;line-height:1.4;margin-top:9px}
@media(max-width:1010px){
 #drive[data-ride=true] .modes{display:flex;flex-wrap:wrap;align-content:start}
 #sourceControl{order:5;flex-basis:100%;justify-content:space-between;gap:5px}
 #sourceControl .select{flex:1}
 #sourceControl .select button{flex:1}
}
@media(max-width:665px){
 #drive[data-trace=true] #kind{left:9px;max-width:88%;font-size:11px}
 #drive #sourceControl button{font-size:11.5px;padding-inline:6px;min-height:31px}
 #scoreDialog{padding:16px;max-height:calc(100dvh - 20px);width:calc(100vw - 16px);border-radius:16px}
 #scoreDialog h2{font-size:19px}
 #overview,.pickSource{gap:7px}
 #overview article{padding:11px 10px;border-radius:12px}
 #overview article>b{font-size:13px}
 #overview article>strong{font-size:22px}
 #scoreDialog p,.findSample .row{font-size:12.5px}
 #overview article>span,.outcome,.reportKey{font-size:11.5px}
 .reportKey{gap:5px 10px}
 #pairBars button{padding-inline:1px}
}
@media(max-width:370px){
 #drive #sourceControl button{font-size:10.6px;padding-inline:4px}
 #drive #sourceControl .select button{flex:auto}
 #overview article>strong{font-size:19px}
 #overview article>span,.outcome{font-size:10.6px}
 #drive #scores span{display:none}
}
@media(max-width:469px){
 #drive #sourceControl .select button{flex:auto}
 #drive[data-ride=true] #mapButton{width:34px;position:relative;color:transparent;font-size:0;padding:0}
 #drive[data-ride=true] #mapButton:after{content:'';width:16px;height:16px;display:block;border-radius:50%;border:1.7px solid var(--muted);background:radial-gradient(circle,var(--muted) 0 2px,transparent 2px 4px,var(--muted) 4px 5px,transparent 5px)}
 #drive[data-ride=true] #mapButton[aria-pressed=true]:after{border-color:var(--tone)}
 #drive[data-ride=true] #kind,#drive[data-ride=true] #sourcesKey{bottom:calc(clamp(86px,26vw,125px) + 51px);max-width:95%}
 .trackSummary{font-size:11px;gap:4px}
 #peakTime{font-size:11.5px}
}
@media(max-width:350px){
 #drive[data-ride=true] #survey,#drive[data-ride=true] #turn{padding-inline:4px;font-size:10.4px}
 #drive[data-ride=true] #mapButton{width:29px}
 #drive[data-ride=true] .modes .select{gap:2px;padding:2px}
 #drive[data-ride=true] .modes button{padding-inline:3px}
}

@media(max-height:505px) and (min-width:620px){
 #drive #sourceControl{order:initial;flex-basis:auto;margin-right:0}
 #drive #sourceControl button{min-height:28px;font-size:11px;padding-inline:4px}
 #drive[data-ride=true] .modes button{min-height:28px;font-size:10.5px;padding-inline:5px}
 #drive[data-ride=true] .modes{gap:3px}
 #drive #scores span{display:none}
}
`
