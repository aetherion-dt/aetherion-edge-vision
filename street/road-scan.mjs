import {imageAudit,support} from './road-observe.mjs'

export const scanWords=w=>({
  title:w('AI 판독','AI check','AI判定'),
  optics:w('카메라 시야','Views','カメラ視野'),
  types:[w('경량','Small','軽量'),w('기본','Full','標準'),w('한 곳 확대','Focus','1か所拡大'),w('전체 분할','Tiles','分割')],
  traits:['YOLO26n','YOLO26s',w('기본 + 한 곳','Full + one crop','標準＋1か所'),w('기본 + 4분할','Full + 4 crops per view','標準＋各4分割')],
  zoom:w('대상 확대','Zoom in','拡大'),
  full:w('원본 전체','Zoom out','全体表示'),
  aligned:w('영상 일치','2D match','映像が一致'),
  missing:w('일치 없음','No match','一致なし'),
  unsupported:w('영상만 일치','2D only','映像のみ'),
  agreed:w('위치도 일치','2D + depth','位置も一致'),
  inspect:w('위치 불일치','Depth differs','位置にずれ'),
  rider:w('킥보드 탑승자','Rider','乗り手'),
  reference:w('공개 3D 기록','3D reference','3D参照記録'),
  mode:w('확인할 내용','Compare','比較内容'),
  notes:w('AI 판독 기준','How matches work','AI判定の基準'),
  action:w('같은 시각, 다른 방식','Compare this instant','同じ時刻で比較'),
  cue:w('영상을 확대해 AI가 찾은 대상을 확인하세요.','Zoom in to inspect the image result.','映像を拡大してAIの検出を確認します。'),
  questions:[
    w('멀어진 자전거도 AI가 찾을까요?','Can the detector find a distant bicycle?','遠くの自転車も検出できる？'),
    w('킥보드를 탄 사람까지 찾을 수 있을까요?','Can the detector find the rider?','キックボードの乗り手も見つかる？'),
    w('가까이 걷는 두 사람을 구별할까요?','Can the detector separate nearby pedestrians?','近接する歩行者を区別できる？'),
    w('그늘에 세운 오토바이가 보일까요?','Can it see the motorcycle in the shade?','日陰のバイクを検出できる？'),
    w('나란히 주차된 차를 구별할 수 있을까요?','Can it tell parked cars apart?','並んだ駐車車両を区別できる？'),
    w('뒤차는 얼마나 오래 보일까요?','How long is the following car detected?','後続車をいつまで検出できる？')
  ]
})

export const visionMethod=w=>[
  [w('영상에서 찾은 대상과 실제 기록의 차이','What the images show','映像と記録の照合'),
   w('3D의 모형과 청록색 모서리는 공개 주석이 기준입니다. 주황색 사각형은 영상만으로 찾은 결과입니다. 0.5초마다 8대의 영상을 미리 분석했습니다. 킥보드는 모델에 전용 분류가 없어 탑승자를 사람으로 비교합니다.',
     'The 3D models and teal corners use the dataset annotations. Orange rectangles come from image detection. We ran the models offline on all eight views every 0.5 s. The networks lack an e-scooter class, so the comparison uses its rider as a person.',
     '3Dモデルと緑の四隅は公開アノテーション、オレンジの枠は映像からの検出結果です。0.5秒ごとに8台分を事前解析しました。キックボードの分類がないため、乗り手を人として照合します。')],
  [w('한 칸의 의미','How a sample counts','1マスの意味'),
   w('점수 0.25 이상인 검출 중 공개 3D 상자를 영상에 투영한 영역과 같은 종류이고 겹침 비율이 0.25 이상인 짝을 찾습니다. 겹침이 큰 순으로 한 번씩만 연결합니다. 한 대 이상에서 일치하면 한 칸입니다. 자동 화면은 이 중 점수가 가장 높은 쪽을 보여 줍니다. 18개 시점의 짧은 비교로, 일반적인 정확도를 나타내지 않습니다.',
     'A match needs a score of at least 0.25 and an intersection-over-union of at least 0.25 with a projected reference of the same class. Largest overlaps pair first, once per box. Any camera match colours a block. Auto shows the highest scoring match. This short 18-sample comparison cannot establish general accuracy.',
     '検出スコア0.25以上、同種の投影枠との重なり（IoU）0.25以上が条件です。重なりの大きい順に一対一で対応付け、1台以上で一致した時点を着色します。自動表示ではそのうち最高点の画像を示します。18時点の短い比較で、一般的な精度を示すものではありません。')],
  [w('분석 범위와 계산량','Work per sample','処理範囲と計算量'),
   w('경량은 YOLO26n, 나머지는 YOLO26s입니다. 기본은 8대의 전체 화면을 한 번씩 분석합니다. 한 곳 확대는 직전 3D 기록과 직전 두 위치로 추정한 속도, 현재 차량 위치를 이용해 최대 한 곳을 더 봅니다. 이미 추적 중인 상황을 가정합니다. 전체 분할은 각 화면을 네 구역으로 나눠 32번 더 분석합니다. 호출 수는 계산량을 비교하기 위한 값입니다.',
     'Small uses YOLO26n, the others YOLO26s. Full runs once per camera. Focus assumes a known track. It uses the previous annotated position, velocity from the last two records if available and the current rig pose for at most one extra crop. Tiles adds four overlapping crops per view, 32 extra calls. The counts measure calls, not elapsed time.',
     '軽量はYOLO26n、それ以外はYOLO26sです。標準はカメラごとに1回。1か所拡大は追跡中の前提で、直前の3D記録と前2時点の速度、現在の車両姿勢から最大1か所を追加します。分割は各映像に4領域、計32回を追加します。回数は処理時間とは異なります。')],
  [w('거리 확인은 별개입니다','Checking depth separately','距離は別途検証'),
   w('검출 영역에 들어온 라이다 점에서 높이와 깊이가 맞는 묶음을 찾습니다. 다섯 점 미만이거나 깊이가 모이지 않으면 거리를 보류합니다. 묶음의 대표점이 공개 3D 상자 안이나 바깥 35cm 이내에 있을 때만 주황색 선을 그립니다. 선의 끝은 관측한 표면입니다. 가려진 대상과 배경을 혼동할 수 있습니다.',
     'A coherent band of at least five LiDAR returns with plausible heights provides a surface point. The orange ray is drawn only if that point lies in the supplied 3D box or within 35 cm of it. This is a check against the reference. A background surface can still be mistaken for part of an occluded subject.',
     '検出枠内で高さと奥行きが整合するLiDAR点を5点以上集め、表面の代表点を求めます。公開3D枠の内部または外側35cm以内にある場合のみオレンジの線を表示します。遮蔽物や背景との取り違えがあり得ます。')]
]

export function detectionStudy(m,data,w){
  const audit=imageAudit(m,data)
  const S=scanWords(w)
  const series=(ix,variant)=>audit.series(ix,variant)
  function compare(ix,variant,k){
    const set=series(ix,variant)
    const group=set.groups[k]
    const high=other=>series(ix,other).hits[k]
    const cost=set.calls
    const inferences=group.scope?9:variant===3?40:8
    function reading(j){
      const t=group.targets[j]
      const value=support(t)
      const msg={miss:S.missing,ok:S.agreed,thin:S.unsupported,conflict:S.inspect}[value.state]
      return {t,value,msg,link:t.link}
    }
    // A miss has no winning view. Show the largest visible reference so
    // the user can inspect it without influencing any detection counts.
    let camera=group.pick?.j
    if(camera==null){
      let area=0
      for(const t of group.targets){
        if(!t.reference)continue
        const [l,top,r,b]=t.reference
        const visible=(r-l)*(b-top)
        if(visible>area){camera=t.j;area=visible}
      }
    }
    const ref=ix===1?S.rider:''
    const count=w('입력 '+inferences+'장 · 구간 전체 '+cost+'장',
      inferences+' inputs now · '+cost+' total',
      '入力'+inferences+'枚・全区間'+cost+'枚')
    const caption=ref?ref+' · '+count:count
    const legend=w('청록 모서리 = 공개 기록 · 주황 테두리 = AI 검출. 색이 있는 칸은 한 대 이상에서 일치한 시점입니다.',
      'Teal corners show the reference. Orange boxes show detections. A coloured block means at least one view matched.',
      '緑の四隅は公開記録、オレンジの枠はAI検出です。1台以上で一致した時点を着色します。')
    const why=(j,fixed)=>{
      const {t,value}=reading(j)
      if(fixed>=0&&!t.link&&group.pick)
        return w('같은 시각에 다른 카메라에서 찾았습니다.','Another camera has a match at this instant.','別のカメラで同時刻に一致しました。')
      if(value.state==='conflict')
        return w('영상에선 찾았지만 거리 확인에 실패했습니다.','The image matches but the measured depth disagrees.','映像は一致しましたが、距離が合いません。')
      if(value.state==='thin')
        return w('영상에선 찾았지만 거리를 확인할 점이 부족합니다.','The image matches. Too few consistent returns to verify depth.','映像は一致。距離の検証に必要な点が不足しています。')
      if(ix===1)return w('킥보드 대신 탑승자를 사람으로 확인합니다.','The comparison uses the rider, classified as a person.','乗り手を人として照合しています。')
      if(!t.link){
        if(!t.reference)return w('공개 기록이 이 화면의 범위를 벗어납니다.','The reference is outside this frame.','この画面には参照枠がありません。')
        if(!high(0)&&!high(1)&&!high(2)&&!high(3))
          return w('네 방식 모두 이 시점에 일치하는 검출이 없습니다.','None of the four runs found a matching box.','4方式とも一致する検出がありません。')
        return w('다른 분석 방식에서는 같은 순간에 찾았습니다.','Another method matched this instant.','別方式では同じ時刻に一致しました。')
      }
      if(variant===2&&!high(1))return w('이전 위치로 예상한 한 곳을 확대해 찾았습니다.','One crop predicted from the earlier track recovered this match.','過去の位置から予測した拡大範囲で一致しました。')
      if(variant===3&&!high(1))return w('전체 화면에서 놓친 대상을 분할 확대해 찾았습니다.','The tiled pass recovers a miss in the full view.','標準で見逃した対象を分割拡大で検出しました。')
      return w('주황색 선이 라이다로 확인한 표면까지 이어집니다.','The orange ray ends on the LiDAR surface.','オレンジの線はLiDARで確認できた表面まで届きます。')
    }
    return {camera,reading,caption,legend,why,group}
  }
  return {series,compare}
}
