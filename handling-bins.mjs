// This record has three photos per cycle and two ordered translation paths.
// It provides no timestamps synchronizing the photos with individual poses.
export function binStories(add) {
  const tabs = [
    "작업 전|Before|作業前",
    "작업 중|During|作業中",
    "작업 후|After|作業後",
  ];
  const bin = (key, title, question, guide, ...steps) =>
    add(
      "bin",
      key,
      title,
      question,
      guide,
      ...steps.map(([head, why, action], i) => [
        i,
        i,
        tabs[i],
        head,
        why,
        action,
      ]),
    );
  bin(
    "pouch",
    "밀려난 노란 봉투|Yellow pouch|黄色い袋",
    "로봇은 물건이 가득한 칸에 어떻게 자리를 만들까요?|How does the robot make room in a crowded bin?|棚がいっぱいのとき、ロボットはどうやって隙間を作る？",
    "작업 전후로 노란 봉투가 어디로 움직였는지 비교하세요. 아래에서 로봇팔과 밀판 끝의 이동 경로를 재생해 보세요.|Compare the yellow pouch before and after. Replay the arm and blade paths below.|黄色い袋の位置を作業前後で比べ、下の図でアームと押し板の先端の軌跡を再生します。",
    [
      "노란 봉투가 왼쪽에 기울어져 있습니다|The yellow pouch leans to the left|黄色い袋が左に傾いています",
      "가운데에는 테이프로 감싼 상자가 있고 오른쪽에는 얇은 물건이 세워져 있습니다.|A taped parcel sits in the middle. Thin items stand at the right.|中央にはテープで包んだ箱、右側には薄い物が立っています。",
      "상자의 왼쪽 모서리를 기준으로 봉투가 얼마나 기울었는지 살펴보세요.|Use the left edge of the parcel to judge the tilt of the pouch.|箱の左端を目安に、袋の傾きを確認します。",
    ],
    [
      "밴드가 벌어져 안쪽이 보입니다|The bands part and reveal the contents|バンドが開いて奥が見えます",
      "입구를 가리던 밴드가 위로 올라갑니다. 3D 화면에서 상자와 양옆 물건이 얼마나 돌출됐는지 비교할 수 있습니다.|The bands lift away. Compare how far the box and neighboring items protrude in the depth view.|手前のバンドが上がり、3Dで箱と両隣の物の出っ張りを比べられます。",
      "밀판이 움직인 경로에서 ‘상품 밀기’를 고르세요. 사진을 찍은 시각과는 별도로 재생됩니다.|Choose Push item on the path. Its playback is independent of the photo timing.|軌跡の「商品を押す」を選びます。写真の撮影時刻とは独立して再生されます。",
    ],
    [
      "노란 봉투가 가운데로 옮겨졌습니다|The pouch has shifted toward the center|黄色い袋が中央に寄りました",
      "봉투가 상자 쪽으로 기울고 왼쪽에 밝은 물건이 보입니다. 사진만으로 접촉 순서를 알 수는 없습니다.|The pouch tilts toward the box. A pale item is now visible at left. Photos do not show the order of contacts.|袋が箱側に傾き、左には明るい色の物が見えます。接触の順番は写真だけでは分かりません。",
      "다음 상품을 넣기 전에 봉투가 입구에 걸쳐 있는지 확인하세요.|Check for an overhang at the opening before the next placement.|次の商品を入れる前に、袋が手前にはみ出していないか確認します。",
    ],
  );
  bin(
    "narrow",
    "상자 옆 좁은 틈|Narrow side gap|箱の横の隙間",
    "상자 옆 좁은 틈에 로봇이 물건을 넣을 수 있을까요?|How does the robot find the gap beside the carton?|箱の横の狭い隙間をどう探す？",
    "상자 오른쪽을 보세요. ‘옆면 찾기’와 ‘옆면 따라가기’를 번갈아 눌러 밀판 끝의 방향이 바뀌는 지점을 찾으세요.|Watch the right side. Compare Seek wall with Follow wall and locate the turn of the blade tip.|箱の右側に注目し、「側面を探す」と「側面に沿う」で押し板の先端が曲がる地点を探します。",
    [
      "큰 상자가 칸의 대부분을 차지합니다|One carton fills most of the opening|大きな箱が棚の大半を占めています",
      "상자 오른쪽과 노란 칸막이 사이에 좁은 공간이 있습니다.|A narrow gap separates the box from the yellow divider.|箱の右と黄色い仕切りの間に細い隙間があります。",
      "3D 화면을 옆으로 돌려 상자 앞면과 칸막이의 깊이를 비교하세요.|Rotate the depth view to compare the front face with the divider.|3Dを横に回して箱の前面と仕切りの奥行きを比べます。",
    ],
    [
      "오른쪽 틈이 더 잘 보입니다|The gap on the right is clearer|右の隙間が見えやすくなりました",
      "밴드가 비스듬히 당겨지면서 상자 앞면과 노란 바닥이 드러납니다.|The bands pull diagonally away, exposing the carton and the yellow base.|バンドが斜めに引かれ、箱の正面と黄色い底が見えます。",
      "경로를 돌려 가며 밀판과 로봇팔이 같은 방향으로 움직이는 구간을 찾으세요.|Rotate the paths and find where the arm and blade move together.|軌跡を回し、アームと押し板が同じ向きに進む区間を探します。",
    ],
    [
      "상자 오른쪽에 검은 물건이 보입니다|A dark item is visible on the right|箱の右に黒い物が見えます",
      "작업 전과 같은 상자가 왼쪽에 남아 있습니다. 밴드 뒤로 새로 보이는 부분이 있습니다.|The carton remains at left. Part of a dark item now appears behind the bands.|箱は左に残り、バンドの奥に新たに黒い部分が見えます。",
      "작업 전후 사진을 번갈아 보며 상자 모서리가 눌리거나 입구를 막지는 않았는지 확인하세요.|Compare the corners for compression or a blocked opening.|前後の写真で、箱の角が潰れたり入口を塞いだりしていないか確認します。",
    ],
  );

  bin(
    "blue",
    "파란 상자의 위치 변화|Blue parcel shift|青い箱の移動",
    "먼저 넣어 둔 파란 상자는 얼마나 밀렸을까요?|Why did the blue parcel shift sideways?|先に入れた青い箱が横に動いたのはなぜ？",
    "파란 상자와 왼쪽 칸막이 사이의 틈을 세 장의 사진에서 비교하세요.|Compare the gap to the left of the blue parcel in all three photos.|3枚の写真で青い箱と左の仕切りの隙間を比べます。",
    [
      "상자가 왼쪽에 붙어 있습니다|The parcel sits at the left edge|箱は左に寄っています",
      "오른쪽에 작은 흰색 상자가 보입니다.|A smaller white box is visible at right.|右に小さな白い箱があります。",
      "두 상자의 모서리를 기준점으로 삼으세요.|Use the two corners as landmarks.|両方の箱の角を目印にします。",
    ],
    [
      "비닐에 빛이 반사됩니다|Light reflects off the wrapper|包装に光が反射します",
      "밴드를 걷어도 비닐에 빛이 반사되는 곳은 깊이가 정확히 측정되지 않을 수 있습니다.|Reflections can disturb the depth reading even when the bands are out of the way.|バンドが開いていても反射で奥行きの値が乱れることがあります。",
      "여러 지점을 눌러 모서리와 안쪽의 깊이값을 비교하세요.|Probe several points near the edges and the middle.|端と中央を何か所か押して奥行きを比べます。",
    ],
    [
      "파란 상자가 가운데로 밀렸습니다|The blue parcel has moved toward the center|青い箱が中央に移動しました",
      "왼쪽에 검은 물건이 보입니다. 어떤 물체가 상자를 밀었는지는 사진만으로 알 수 없습니다.|A dark object appears at left. The pictures do not identify what pushed the parcel.|左に黒い物が見えます。何が箱を押したかは写真だけでは分かりません。",
      "상품끼리 닿았는지 확인하려면 작업 중 영상과 접촉 기록이 더 필요합니다.|A continuous view and contact readings would help check for item-to-item contact.|商品同士の接触を調べるには動画や接触の記録が必要です。",
    ],
  );
  bin(
    "ribbon",
    "밴드가 가린 상품|Items behind the bands|バンドの奥の商品",
    "밴드 뒤에 가려진 상품까지 세려면 어느 사진을 봐야 할까요?|Can you count the items behind the bands?|バンドの奥にある商品を数えられる？",
    "오른쪽의 흰 상자 옆에 무엇이 있는지 각 사진에서 확인하세요.|Check what is visible beside the white box on the right at each stage.|各写真で右の白い箱の隣に何があるか確認します。",
    [
      "흰 상자가 세워져 있습니다|A white carton stands upright|白い箱が立っています",
      "오른쪽에는 가느다란 틈이 있습니다.|There is a narrow gap on its right.|右側に細い隙間があります。",
      "밴드에 가려진 바닥과 상자 모서리를 구분해 보세요.|Separate the box edge from the base behind the bands.|バンドの奥の底と箱の端を見分けます。",
    ],
    [
      "입구가 열리고 두 상자가 보입니다|The opening reveals two cartons|入口が開いて箱が二つ見えます",
      "두 상자 사이에는 노란 바닥이 보입니다.|The yellow floor is visible between them.|間に黄色い底が見えます。",
      "빈틈을 한쪽에서만 판단하면 뒤쪽에 있는 물건을 놓칠 수 있습니다.|One angle may hide objects farther inside the gap.|一方向からだけでは奥の商品を見落とすことがあります。",
    ],
    [
      "오른쪽에 흰 원통 두 개가 보입니다|Two white cylinders are now visible at right|右に白い筒が二つ見えます",
      "밴드가 꼬이면서 상자 앞면을 가립니다. 사진마다 보이는 개수는 달라질 수 있습니다.|Twisted bands cover the front. The number of visible items can change between views.|ねじれたバンドが正面を隠し、写真ごとに見える数が変わります。",
      "개수가 달라 보이면 다른 각도의 영상이나 입고 기록으로 대조하세요.|Check another angle or the inventory log if counts disagree.|数が合わない場合は別の角度や入庫記録と照合します。",
    ],
  );
  bin(
    "knot",
    "처음부터 꼬여 있던 밴드|Twisted retaining band|入口でねじれたバンド",
    "밴드는 물건을 넣기 전부터 꼬여 있었을까요?|Why check the opening after stowing an item?|収納後に入口も確認するのはなぜ？",
    "흰 상자 앞을 가로지르는 밴드가 어느 쪽으로 움직였는지 비교하세요.|Follow the bands across the white carton at each stage.|白い箱の前を横切るバンドがどう動いたか比べます。",
    [
      "아래쪽 밴드가 이미 꼬여 있습니다|The lower band is already twisted|下のバンドはすでにねじれています",
      "입구 아래에 밴드 여러 가닥이 모여 있습니다.|Several strands bunch up near the lower rim.|入口の下に複数のひもが集まっています。",
      "밴드가 처음부터 꼬여 있던 위치를 기억해 두고 작업 후 사진과 비교하세요.|Record what was already there before attributing a change to the robot.|元からある状態と今回の変化を区別するため位置を記録します。",
    ],
    [
      "상자 앞쪽이 더 잘 보입니다|The top of the box comes into view|箱の上面が見えます",
      "밴드가 위아래로 벌어져 상자 앞면이 드러납니다.|The bands separate above and below the carton.|バンドが上下に開き、箱の正面が現れます。",
      "밀판을 뻗는 마지막 구간에서 팔과 밀판 끝의 경로를 비교하세요.|Compare the two paths during the last extension.|最後に押し板を伸ばす区間で二つの軌跡を比べます。",
    ],
    [
      "상자 앞쪽에 밴드가 걸쳐 있습니다|The band lies across the front|箱の手前にバンドがかかっています",
      "밴드가 가운데로 모였습니다. 다시 벌리기 어려운지는 이 사진만으로 알 수 없습니다.|The strands meet near the center. A photo cannot tell us how readily they will open.|バンドが中央に集まっています。次に開きにくくなるかは写真だけでは分かりません。",
      "다음 작업에서는 같은 부분에서 밴드가 잘 벌어지는지 먼저 확인하세요.|Check how that section opens on the next cycle.|次の作業では同じ位置でバンドが開くか確認します。",
    ],
  );
}
export function binNotes(t) {
  return {
    lens: t("칸 안쪽|Bin interior|棚の中"),
    how: t(
      "세 장의 사진을 번갈아 보며 상품과 밴드 위치를 비교하세요. 경로에는 밀판 끝과 로봇팔 끝의 위치를 기록된 순서대로 표시합니다. 재생 속도는 비교하기 편하게 정했습니다.|Compare the three photos. The two paths show the positions of the blade tip and robot arm endpoint in recorded order. Playback speed is for inspection.|3枚を切り替えて比較します。押し板とアームの先端の位置を記録順に描き、見比べやすい速度で再生します。",
    ),
    quality: t(
      "사진과 경로는 같은 작업에서 나왔지만 각 사진이 어느 위치에서 찍혔는지는 알 수 없습니다. 경로 위에서 동작 이름이 없는 구간은 원본에 따로 표시되지 않은 부분입니다.|Photos and paths belong to the same cycle. Individual positions are not synchronized with the images. Gaps between named actions have no source label.|写真と軌跡は同じ作業の記録ですが、撮影時点の位置は不明です。動作名のない箇所は元データで未分類です。",
    ),
    caveat: t(
      "작업 중 카메라의 보정값과 단계별 깊이 데이터로 그렸습니다. 깊이값의 단위와 경로 좌표의 관계를 검증할 수 없어 상대적인 모양만 비교합니다. 이 자료에는 성패나 접촉 여부가 기록돼 있지 않습니다.|The view uses mid-cycle calibration with depth from each stage. We cannot verify the depth units against the trajectory coordinates. Compare relative shape only. This subset does not label success or contact.|作業中のカメラ補正値と各段階の奥行きを使います。奥行きの単位と軌跡座標の対応が未検証のため、形だけを比較します。成否や接触の注釈はありません。",
    ),
    origin: "ARMBench Vulcan",
    url: "https://huggingface.co/datasets/amazon/armbench-blade-insertion-affordance",
  };
}
