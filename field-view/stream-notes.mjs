import {filmCredit,landCredit} from './crosswalk-notes.mjs'
import {compareAfterTracking,seeds} from './street-sensor.mjs'
import {coverage} from './stream-frames.mjs'

export function streamReport(w,frames,archive,names) {
  const summary=compareAfterTracking(frames,archive)
  const ms=frames.slice(1).map(f=>f.ms).sort((a,b)=>a-b)
  const cost=q=>ms.length?ms[Math.ceil(q*ms.length)-1].toFixed(1):'—'
  const row=(id,n) => {
    const {tested,n:count,median,p90}=summary[id]
    const {still,follow,seen}=coverage(frames,id,frames.length-1)
    const format=v=>v==null?'—':v.toFixed(1)
    return `<tr><th>${names[n]}</th><td>${count} / ${tested}</td><td>${format(median)}</td><td>${format(p90)}</td>
      <td>${still} / ${seen}</td><td>${follow} / ${seen}</td></tr>`
  }
  return `<h2>${w('화면 속 위치와 카메라 시야를 따로 계산합니다','Image tracking and camera coverage','映像内の追跡とカメラの視野')}</h2>
    <p>${w('첫 화면에서 배송 로봇의 몸체, 보행자의 상의, 승용차의 차체를 한 번 지정했습니다. 이후에는 직전 움직임과 색상·밝기만으로 영상 속 위치를 찾습니다. 모양이 달라지면 추적을 멈추고, 세 프레임 연속으로 다시 일치해야 위치를 표시합니다.',
      'A robot body, a jacket and a car were marked once in the first frame. Each later estimate uses only earlier motion and the incoming colours and brightness. After a dropout we need three consecutive matches to show the object again.',
      '最初のフレームで配送ロボットの本体、歩行者の上着、車体を指定しました。その後は直前の動きと映像の色や明るさから位置を推定します。見失った後は、3フレーム連続して一致するまで位置を表示しません。')}</p>
    <table><thead><tr><th>${w('대상','Track','対象')}</th><th>${w('위치 대조','Pairs','比較数')}</th>
     <th>${w('중앙값','Median','中央値')}<br>px</th><th>P90<br>px</th>
     <th>${w('고정','Fixed','固定')}</th><th>${w('회전','Pan','旋回')}</th></tr></thead>
     <tbody>${seeds.map((r,i)=>row(r.id,i)).join('')}</tbody></table>
    <p><strong>${frames.length} / ${archive.stream.end-archive.stream.start+1} ${w('프레임 분석','frames processed','フレームを解析')}</strong> ·
      ${w('‘위치 대조’는 시작 화면을 제외하고 초당 10회 기록한 기준 표시와 추적 결과를 비교한 횟수입니다. 분모는 기준 표시가 있는 횟수입니다. 오차는 같은 영상에서 두 중심의 가로 거리를 픽셀로 잰 값입니다. 실제 거리 오차는 알 수 없습니다.',
       'Pairs count available tracker positions against reference boxes sampled at 10 Hz, excluding the initial frame. Errors are horizontal centre differences in the 1,280 px image. These same-clip checks do not establish independent accuracy.',
       '比較数は、最初のフレームを除き、同じ映像の10 Hzの参照枠のうち追跡位置も得られた数です。誤差は幅1,280pxでの中心の水平差です。同じ映像を使った内部確認で、実測精度を示すものではありません。')}</p>
    <p><strong>${w('카메라 B는 가상입니다.','B is simulated.','Bは仮想カメラです。')}</strong>
    ${w('차량 카메라 A에서 나온 광선과 횡단보도·차로의 기준선이 만나는 곳을 3D 위치로 추정합니다. 고정과 회전은 각각 위치가 있는 프레임 중 B에서 대상의 중심이 보이는 횟수입니다. 처음에는 같은 방향으로 향하고, 회전 시 가로 시야각 32°, 최대 초당 45°, 지연 0.2초를 적용했습니다. 위치가 끊기면 마지막 명령 이후 방향을 유지합니다. 점선으로 둘러싼 작은 화면은 직전 위치의 현재 영상입니다.',
      'An image ray from dashcam A meets an assumed crossing or traffic lane to estimate position. Fixed and Pan count frames with a visible target centre out of all frames with an estimate. Both start on target. Horizontal field of view is 32°, speed is limited to 45°/s and lag is 0.2 s. With no observation the head holds after the last command. A dashed thumbnail shows the current video at the last known location.',
      '車載カメラAの視線と横断歩道または車線の仮の基準線から3D位置を推定します。固定と旋回は、位置のあるフレームのうちBから対象の中心が見える数です。最初は同じ向きで、水平画角32°、最大毎秒45°、遅延0.2秒を想定しています。観測が途切れると最後の指令後に向きを保ちます。破線の小窓は直前の位置の現在映像です。')}</p>
    <p id="numerical"><strong>${w('이 기기','This device','端末')}</strong>
       · ${w('중앙값','Median','中央値')} ${cost(.5)} ms · P90 ${cost(.9)} ms<br>
      ${w('첫 프레임을 제외한 픽셀 읽기·추적·시야 계산 시간입니다. 이미지 해독과 화면 그리기 시간은 제외했습니다.',
       'Pixel readback, tracking and sight tests, excluding the first frame, image decoding and rendering.',
       'ピクセルの読み取り、追跡、視野判定の処理時間です。最初のフレーム、画像のデコードと描画は含みません。')}</p>
    <p id="credits">${filmCredit} · ${w('무음·가림 처리·고정 영역 추출·축소·추적 표시','Muted, redacted, fixed crop, resized and annotated','無音化・ぼかし・固定領域の切り出し・縮小・追跡表示')}<br>${landCredit}</p>`
}
