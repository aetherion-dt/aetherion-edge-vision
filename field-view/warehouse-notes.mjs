export const warehouseTitle=['적재함 뒤의 작업자를 어느 카메라에서 볼 수 있을까요?','Which camera can see the worker behind the crates?','荷箱の陰にいる作業者はどのカメラから見える？']

export function copy(w) {
  const sec=w('초',' s','秒')
  const cases=[
    {id:'shelf',label:w('적재함 뒤','Hidden worker','荷箱の陰'),start:95.1,lo:91,hi:102,lens:'4',
      question:w('안전모는 보여도 작업자의 몸은 가려집니다.','The hard hat is visible. The crates hide the worker’s body.','ヘルメットは見えても、体は荷箱に隠れます。'),
      hint:w('4번과 5번 카메라를 바꿔 보고, 실제 사진에서 확인하세요.','Switch between C4 and C5, then compare the two photographs.','カメラ4と5を切り替え、実際の写真で確かめましょう。')},
    {id:'flight',label:w('드론 이동','Flight path','飛行経路'),start:123,lo:121.5,hi:129,lens:'air',
      question:w('작업자가 멈춘 사이 드론은 어디로 갔을까요?','Where does the drone go while the worker waits?','作業者が立ち止まる間、ドローンはどこへ？'),
      hint:w('재생한 뒤 드론 시점에서 적재함에 시야가 막히는 순간을 찾으세요.','Play the clip from the drone’s viewpoint. Watch the crates cut off the view.','再生してドローンの視点に切り替え、荷箱が視界を遮る瞬間を探しましょう。')},
    {id:'pause',label:w('기록 공백','Signal gap','記録の欠落'),start:139.65,lo:138,hi:144,lens:'4',
      question:w('영상이 이어지는데 위치가 사라진 이유는 뭘까요?','Why do the markers disappear while the video continues?','映像は続くのに、位置が消えるのはなぜ？'),
      hint:w('140초 부근에는 위치 기록이 약 1초 비어 있습니다. 영상과 3D를 비교하세요.','Around 140 s, a second of positions is missing. Compare the video and the model.','140秒付近で位置記録が約1秒途切れます。映像と3Dを比べましょう。')},
    {id:'crop',label:w('확대 분석','Closer look','拡大解析'),start:148.9,lo:147.5,hi:155,lens:'5',
      question:w('멀리 있는 작업자도 확대하면 더 잘 잡힐까요?','Does a closer crop pick up the distant worker?','遠くの作業者は拡大すると捉えやすい？'),
      hint:w('148.9초에는 확대해야 잡히고, 151.8초에는 전체 화면에서만 잡힙니다.','Only the crop matches at 148.9 s. At 151.8 s only the full frame does.','148.9秒は周辺の拡大だけ、151.8秒は画面全体だけで捉えます。')},
    {id:'check',label:w('위치 오차','Alignment','位置ずれ'),start:74,lo:70,hi:84.5,lens:'4',
      question:w('P가 안전모에서 벗어난 장면도 있습니다.','The P marker can miss the hard hat.','Pとヘルメットがずれる場面もあります。'),
      hint:w('영상과 별도로 기록된 위치를 대조했습니다. 74초 부근의 차이를 확인하세요.','Compare the recorded position with the image near 74 s.','74秒付近で、別に記録した位置と映像を照合しましょう。')}
  ]
  return {sec,cases,
    head:w('안전모','Helmet','ヘルメット'),
    torso:w('몸통','Torso','胴体'),
    blocked:w('가림','Blocked','遮蔽'),
    clear:w('시야 안','In view','視野内'),
    person:w('작업자','Worker','作業者'),drone:w('드론','Drone','ドローン'),
    ground:w('지면 부근','Near floor','床面付近'),
    gap:w('위치 기록 없음','Position unavailable','位置記録なし'),
    outside:w('화각 밖','Outside view','画角外'),
    evidence:w('사진 비교','Compare photos','写真比較'),
    method:w('분석 방법','Methods','解析方法'),
    datum:w('기록 대조','Check alignment','記録を照合'),
    stills:w('두 카메라의 실제 사진','Two camera photographs','2台のカメラの写真'),
    count:w('검출 결과','Detections','検出結果'),
    no:w('상자 없음','No match','一致なし'),
    input:w('분석 범위','Detector input','解析範囲'),
    sim:w('드론 시야 모의','Simulated drone view','ドローン視野の模擬'),
    viewpoint:w('카메라 시점','Camera view','カメラ視点'),
    floor:w('평면','Plan','平面'),
    source:w('출처와 한계','Data & limits','出典と限界'),
    data:w('실측 위치','Positions','実測位置'),
    compare:w('다른 시점','Other views','別の視点'),
    close:w('닫기','Close','閉じる'),
    zoom:w('화면 확대','Zoom in','拡大'),
    out:w('화면 축소','Zoom out','縮小'),
    reset:w('초기 시점','Reset view','初期視点'),
    replay:w('재생','Play','再生'),stop:w('일시 정지','Pause','一時停止'),
    wide:w('화면 전체','Full frame','画面全体'),
    crop:w('주변 확대','Local crop','周辺拡大'),
    focus:w('따라보기','Follow','追従'),
    map:w('사각지대','Blind spots','死角'),
    inactive:w('기록이 끊겨 대상 표시를 멈췄습니다.','No positions · Markers paused','記録が途切れたため表示を停止中です。'),
    off:w('드론이 바닥에 가까워 가상 카메라를 껐습니다.','Virtual lens off near the floor.','床に近いため仮想カメラは停止中です。'),
    sensor:w('위치 기록과 영상 대조','Position and image check','位置と映像の照合')
  }
}

export function methods(w,m) {
  const {stats:s,data}=m
  const values=data.clock.anchors.map(a=>a[3]).filter(x=>x!=null).sort((a,b)=>a-b)
  const count=values.length
  const median=((values[(count-1)>>1]+values[count>>1])*.5).toFixed(1),peak=values.at(-1).toFixed(1)
  return [
    [w('실험 영상과 위치 기록','Video and positions','実験映像と位置記録'),
     w(`3분 43초 동안 작업자와 드론의 위치를 기록한 자료입니다. 1번 카메라에서 뽑은 ${s.n.toLocaleString('en-US')}장 중 ${s.matched.toLocaleString('en-US')}장에 17ms 이내의 위치가 있습니다. 나머지 ${s.n-s.matched}장은 좌표를 비웠습니다.`,
       `The 223-second trial includes positions for one worker and one drone. ${s.matched} of ${s.n} frames from C1 pair with positions within 17 ms. We leave the other ${s.n-s.matched} frames unlocated.`,
       `3分43秒間の作業者1人とドローン1機の位置記録です。C1の${s.n}枚のうち、17ms以内に位置があるのは${s.matched}枚。残り${s.n-s.matched}枚は位置を空欄にしました。`)],
    [w('P와 D는 어떤 표시인가요?','Reading P and D','PとDの意味'),
     w('P는 작업자, D는 드론의 기록 위치를 화면에 옮긴 점입니다. 점선은 구조물 뒤로 추정되는 위치입니다. 옆에 걷는 사람의 좌표는 제공되지 않습니다.',
       'P and D project logged worker and drone positions. A dashed ring means a possible obstruction. The other person has no position log.',
       'Pは作業者、Dはドローンの記録位置です。点線は遮蔽物の後ろと推定される位置です。同行者の位置記録はありません。')],
    [w('카메라 시각과 위치 보정','Camera and time fit','カメラと時刻の補正'),
     w(`안전모 좌표 ${data.clock.fit}개로 시각과 렌즈를 추정했습니다. 보정에서 뺀 구간 30장 중 시각이 맞는 ${count}장의 안전모 중심 오차는 중앙값 ${median}px, 최대 ${peak}px입니다. 74~82초에 오차가 큽니다.`,
       `We fit clock and lens parameters using ${data.clock.fit} helmet centres. ${count} of 30 checks in withheld intervals had paired positions. Median deviation was ${median} px, maximum ${peak} px. Larger errors occur at 74–82 s.`,
       `ヘルメット中心${data.clock.fit}点から時刻とレンズを推定。補正に使わなかった30枚のうち照合できた${count}枚のずれは中央値${median}px、最大${peak}pxです。74〜82秒で大きくずれます。`)],
    [w('어느 카메라에서 보이나요?','Comparing viewpoints','どのカメラから見えるか'),
     w(`바닥에서 1.06m 높이에 있는 작업자의 한 지점까지 시야가 트이는 장면은 C4에서 ${s.fixed}장, C4와 C5 중 한 곳 이상에서 ${s.pair}장입니다. 구조물 23개는 사진에서 크기를 추정했습니다. 드론 시점은 기록된 궤적에 가상 회전 카메라를 얹은 결과입니다.`,
       `The estimated line to a body point at 1.06 m clears the obstacles in ${s.fixed} frames for C4 and ${s.pair} for C4 or C5. The 23 barriers are image estimates. The drone view uses a simulated gimbal on the recorded path.`,
       `床上1.06mの作業者の点まで見通せるのはC4で${s.fixed}枚、C4かC5のいずれかで${s.pair}枚です。障害物23個の寸法は写真から推定。ドローン視点は実測軌道に仮想カメラを載せたものです。`)],
    [w('영상 분석의 범위','Detector comparison','映像解析の範囲'),
     w(`YOLO26s가 찾은 사람 상자의 위쪽 3분의 1 근처에 P가 걸린 횟수입니다. 전체 화면 ${s.full}장, 기록 위치 주변 ${s.focus}장, 둘 중 하나 ${s.either}장입니다. 위치를 알고 잘라 본 비교라 독립적인 인식 정확도로 볼 수 없습니다.`,
       `P fell near the top third of a YOLO26s person box in ${s.full} full frames, ${s.focus} position-guided crops and ${s.either} using either. Crops use prior location information. These counts cannot establish independent accuracy.`,
       `YOLO26sの人物枠の上部約3分の1にPが入ったのは全体${s.full}枚、位置に基づく切り出し${s.focus}枚、いずれかで${s.either}枚です。既知の位置を使うため独立した認識精度とは異なります。`)],
    [w('출처','Source','出典'),
     'THUIL · MD21 (2024) · S. Awasthi, L. Thomaschewski, O. Vogel, S. Franke, A. Kluge, C. Reining, A. Kirchheim · CC BY 4.0. '+
      w('영상 발췌·축소·일부 흐림 처리. 3D 형상과 자세, 드론 기체 크기는 설명용입니다. 실제 제어·안전 판정에는 사용할 수 없습니다.',
        'Sampled, cropped, resized and selectively blurred. The scene, body articulation and drone size are illustrative. Unsuitable for safety or control.',
        '映像を抜粋、縮小し、一部にぼかしを入れました。形状、姿勢、機体の寸法は説明用です。制御や安全判定には使用できません。')]
  ]
}
