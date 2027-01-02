import {agreement} from './lens-fusion.mjs'
export const lensNames=['같은 차가 세 영상에 찍혔을까요?','Does the same car appear in all three views?','3つの映像に同じ車が映っている？']
export const dataLink='<a href="https://doi.org/10.5281/zenodo.19110255" target="_blank" rel="noopener noreferrer">Vasileiadis, Savva &amp; Kyrkou · KIOS · Waypoint 2</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>'
export function sourceNotes(model,w){
  const s=agreement(model,'rigid'),h=agreement(model,'plane')
  function tr(label,c){
    return `<tr><th scope="row">${label}</th><td>${s[c].total.toLocaleString('en-US')}</td><td>${s[c].hits.toLocaleString('en-US')}</td><td>${h[c].hits.toLocaleString('en-US')}</td></tr>`
  }
  return `<h2>${w('세 렌즈의 표식을 비교하는 방법','How the three views are compared','3つのレンズの記録を比較する方法')}</h2>
    <h3>${w('실제 자료와 재구성 범위','What was recorded','撮影記録と再構成の範囲')}</h3>
    <p>${w('주차장 상공 60m에서 촬영한 DJI Zenmuse H20T 광각·줌·열화상 자료입니다. 사진은 같은 번호로 맞췄습니다. 셔터가 정확히 동시에 작동했는지는 알 수 없습니다. 열화상의 색은 온도 수치로 환산하지 않습니다.',
      'A DJI Zenmuse H20T recorded a parking area from 60 m. The wide, zoom and thermal images share frame numbers. Exact shutter synchronization is unknown. The colors are not calibrated temperatures.',
      '駐車場の上空60mからDJI Zenmuse H20Tで撮影。広角・ズーム・熱画像を同じフレーム番号で比較します。正確な撮影時刻の同期は確認できません。熱画像の色から温度は求めていません。')}</p>
    <p>${w('광각 영상을 평면으로 보고 차와 나무를 배치한 예시입니다. 기체는 알아보기 쉽게 키웠습니다. 고도 외의 치수와 방위는 가정했으므로 위치나 거리를 재는 데 쓸 수 없습니다. 숫자는 원자료의 사람·차량 표식을 셉니다.',
      'The parking model uses a planar approximation of the wide image. The aircraft is enlarged. Dimensions other than altitude and the heading are assumptions. The model is unsuitable for measuring positions or distances. Counts come from the supplied person and vehicle annotations.',
      '広角画像を平面とみなして車や木を配置し、機体は拡大しています。高度以外の寸法と方角は仮定しているため、測距には使えません。表示数は元資料の人・車の注釈を集計したものです。')}</p>
    <h3>${w('카메라 사이에서 같은 대상을 찾는 기준','When two marks count as a pair','同じ対象とみなす条件')}</h3>
    <p>${w('첫 장면에서 줌과 열화상에 각각 찍힌 차량 14대의 중심을 광각에 맞췄습니다. 같은 종류끼리 광각 기준 12픽셀 안에서 한 번씩만 연결합니다. 연결 수가 같다면 거리 합이 가장 작은 조합을 씁니다. 연결하지 못한 표식은 별도로 남깁니다.',
      'Fourteen car centers in each narrow view were paired to the wide image at frame 0. Match within 12 wide-image pixels, one to one and by class. The solution first maximizes the number of matches, then minimizes their total separation. Unmatched marks remain separate.',
      '最初の画像でズームと熱画像の車14台ずつの中心を広角画像に合わせました。広角画像上の12ピクセル以内で同じ種類の印を1対1で対応させます。組数を最大化し、同数なら距離の合計が最小の組み合わせを採用。対応しない印は保留します。')}</p>
    <p>${w('광각 1,920 × 1,080 · 줌 3,840 × 2,160 · 열화상 640 × 512. VOC 분류명과 YOLO 좌표를 64,550건 대조했습니다. 이 지점의 차량 번호는 광각·열화상에서 0, 줌에서 1입니다. P와 C 번호는 이 재생 구간에서만 쓰며, 흔적이 끊어지면 새 번호를 줍니다.',
      'Wide 1,920 × 1,080 · Zoom 3,840 × 2,160 · Thermal 640 × 512. We checked 64,550 YOLO boxes against the named VOC classes. Here the car class is 0 in wide and thermal, 1 in zoom. P and C labels are local to the playback. Each track ends at the first gap.',
      '広角 1,920 × 1,080・ズーム 3,840 × 2,160・熱画像 640 × 512。YOLOの枠64,550件をVOCのクラス名と照合。この地点の車の番号は広角・熱画像で0、ズームで1です。PとCは連続する記録に限った番号です。')}</p>
    <h3>${w('첫 장면을 제외한 446개 시점','446 subsequent frame numbers','最初を除く446時点')}</h3>
    <table><thead><tr><th>${w('대상','Class','対象')}</th><th>${w('줌 + 열화상','Zoom + IR','ズーム＋熱')}</th><th>${w('유사 변환','Similarity','相似変換')}</th><th>${w('투영 변환','Projective','射影変換')}</th></tr></thead>
    <tbody>${tr(w('보행자','People','人'),1)}${tr(w('차량','Cars','車'),0)}</tbody></table>
    <p>${w('두 방식 모두 같은 차량 대응점을 사용합니다. 유사 변환은 거리 차이가 큰 표식을 걸러내고 회전·이동·배율만 맞춥니다. 투영 변환은 원근 변화까지 허용합니다. 위 수치는 광각 표식과 연결된 건수입니다. 독립적인 정답 ID가 없어 같은 개체인지 확정할 수 없습니다. 검출 정확도나 실제 인원수로 해석하지 마세요.',
      'Both methods start with the same car pairs. Similarity rejects outliers and fits rotation, scale and translation. The projective fit allows perspective changes. These counts measure agreement with wide-image marks. No independent identity labels establish correctness. Do not interpret them as detection accuracy or occupancy.',
      '両方式は同じ車の対応点から開始します。相似変換は外れ値を除き回転・倍率・移動を調整。射影変換は遠近の変化も許します。件数は広角の印との対応数です。正解IDがないため同一の対象とは断定できず、検出精度や実人数を表しません。')}</p>
    <p>${dataLink}<br>${w('원자료에서 사진을 골라 축소하고 표식과 3D 모형을 추가했습니다. 278~414번은 짝수 프레임만 재생하며 재생 속도는 설명용입니다.',
      'Selected images resized, labels normalized and 3D graphics added. Even thermal frames 278–414 replay at an illustrative speed.',
      '画像の抽出・縮小、注釈の統一、3Dモデルの追加を行いました。熱画像は278～414番の偶数のみ。再生速度は説明用です。')}</p>`
}
