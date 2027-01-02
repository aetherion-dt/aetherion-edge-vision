import {languageFor} from './copy.mjs'

const $=id=>document.getElementById(id)
const url=new URL(location.href)
const lang=languageFor((url.searchParams.get('lang')||navigator.language).toLowerCase())
const text=(en,ko,ja)=>({en,ko,ja})[lang]
const theme=url.searchParams.get('theme')
if(['dark','light'].includes(theme))document.documentElement.dataset.theme=theme
document.documentElement.lang=$('lang').value=lang
$('lang').onchange=()=>{url.searchParams.set('lang',$('lang').value);location.replace(url.href)}
$('home').href='../?lang='+lang+(theme==='dark'||theme==='light'?'&theme='+theme:'')
const copy={
  eyebrow:text('Germany   /   Camera + LiDAR','독일 주행 기록   /   카메라와 라이다','ドイツの走行記録   /   カメラとLiDAR'),
  question:text('Where did the bicycle go?','자전거가 어디로 사라졌을까요?','自転車はどこへ消えた？'),
  story:text('The cyclist slips out of the front camera. Rotate the scene at 2.2 seconds, then check the rear camera.','오른쪽 앞 카메라에서 자전거가 사라집니다. 2.2초 뒤의 장면을 돌려 보고, 뒤쪽 카메라에 어떻게 찍혔는지 확인해 보세요.','右前のカメラから自転車が消えます。2.2秒後の場面を回して、後方カメラの映像と見比べてみましょう。'),
  orbit:text('Explore in 3D','3D로 돌려 보기','3Dで回して見る'),
  photo:text('Rear camera','후방 영상 보기','後方映像を見る'),
  movie:text('One moment, a full turn','한순간을 360°로 보기','一瞬を360°から見る'),
  hint:text('The scene is fixed at 1.0 s. Only the viewpoint moves. Silent, Korean labels.','주행 1초 지점에서 시점만 한 바퀴 돕니다. 한국어 자막과 함께 소리 없이 재생됩니다.','走行開始から1秒の場面で視点だけが一周します。韓国語字幕、音声なし。'),
  h1:text('Behind the car, on the right','차량 오른쪽 뒤, 약 4m','車の右後ろ、約4m'),
  p1:text('At 2.2 s, the bicycle centre is about 4 m from the sensor rig origin in the ground plane. This estimate interpolates labels. Actual clearance depends on both shapes.','차량 기준점에서 자전거 중심까지의 수평거리를 앞뒤 시점의 위치 기록으로 추정했습니다. 차체와 자전거 사이의 실제 간격과는 다릅니다.','車両の基準点から自転車の中心までの水平距離を前後の位置記録から補間しました。車体と自転車の最短距離とは異なります。'),
  h2:text('Follow the track','위치 추정 비교하기','推定位置を比べる'),
  p2:text('Switch between image estimates and images with LiDAR. Step through the recording to see when a track disappears.','영상만 쓸 때와 라이다를 함께 쓸 때를 바꿔 가며, 자전거 추적이 어느 순간에 끊기는지 살펴보세요.','映像だけの場合とLiDARを併用する場合を切り替え、自転車の追跡が途切れる瞬間を探します。'),
  track:text('Compare positions →','추적 기록 열기 →','追跡記録を開く →'),
  h3:text('What was recorded?','실측과 재구성의 차이','計測と再現の違い'),
  p3:text('Eight cameras and two LiDARs recorded the drive. Track estimates were computed offline. The free view uses approximate geometry and nine rendering styles.','카메라 8대와 라이다 2대로 기록한 자료에 미리 계산한 추적 결과를 겹쳤습니다. 자유 시점에서는 주변 형상을 근사해 아홉 가지 화풍으로 보여줍니다.','カメラ8台とLiDAR 2台の記録に、事前に計算した追跡結果を重ねます。自由視点では周囲の形を近似し、9種類の画風で描きます。'),
  docs:text('Methods and code ↗','분석 방법과 소스 ↗','手法とコード ↗'),
  license:text('Adapted images, scans, geometry, tracks and film','가공한 영상·점군·재구성 장면·궤적과 비교 영상','加工した画像・点群・再構成シーン・軌跡と比較動画')
}
for(const [id,label] of Object.entries(copy))$(id).textContent=label
$('film').setAttribute('aria-label',copy.movie)
document.title=copy.question+' · Aetherion Edge Vision'

const progress=document.querySelector('progress')
const buttons=document.querySelectorAll('[data-look]')
const hint=text('3D loads about 56 MB on first use.','3D 첫 실행 시 약 56MB를 불러옵니다.','3Dの初回読み込みは約56MBです。')
$('status').textContent=hint
const loaded=new Map()
async function read(key,report){
  const response=await fetch('./data/'+key+'.json')
  if(!response.ok)throw Error(String(response.status))
  if(!response.body||!report)return response.json()
  const total=Number(response.headers.get('content-length'))
  const reader=response.body.getReader(), parts=[]
  let received=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    parts.push(value)
    received+=value.length
    report(received,total)
  }
  return JSON.parse(await new Blob(parts).text())
}
function get(key,report){
  if(!loaded.has(key))loaded.set(key,read(key,report).catch(e=>{loaded.delete(key);throw e}))
  return loaded.get(key)
}
async function openStudy(button){
  const mode=button.dataset.look
  $('film').pause()
  for(const el of buttons)el.disabled=true
  const loading=text('Loading scene','장면 불러오는 중','シーンを読み込み中')
  $('status').textContent=loading
  progress.hidden=false
  progress.removeAttribute('value')
  try{
    const [{roadStudy},data,vision]=await Promise.all([import('./road-study.mjs'),get('aura',(bytes,total)=>{
      if(total>bytes)progress.value=100*bytes/total
      else progress.removeAttribute('value')
      $('status').textContent=loading+' · '+(bytes/1e6).toFixed(1)+' MB'
    }),get('aura-vision')])
    $('status').textContent=text('Preparing the view…','화면을 준비하고 있습니다…','表示を準備しています…')
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    roadStudy(data,{
      lang,dark:getComputedStyle(document.documentElement).colorScheme==='dark',start:22,
      ...({orbit:{art:'garden',before:'stars'},photo:{art:'clear',before:'none',artEye:'rear'},track:{ride:true,tracking:'fusion'}}[mode]),
      vision:()=>vision,flow:()=>get('aura-flow'),
      close:()=>{button.focus({preventScroll:true})}
    })
    $('status').textContent=text('Scene ready','장면 준비 완료','読み込み完了')
  }catch(e){
    console.error(e)
    $('status').textContent=text('Could not open this view. Try again or play the film.','장면을 열 수 없습니다. 다시 시도하거나 영상을 재생해 주세요.','表示できません。もう一度試すか、動画をご覧ください。')
  }finally{
    progress.hidden=true
    for(const el of buttons)el.disabled=false
  }
}
for(const button of buttons)button.addEventListener('click',()=>openStudy(button))
