// Chapter anchors use original trial indices, not positions in the excerpt.
// Each note is editorial. Only the traces under the pictures are computed.
import { binStories } from "./handling-bins.mjs";
export function translate(locale) {
  const i = { ko: 0, en: 1, ja: 2 }[locale] ?? 1;
  return (text) => text.split("|")[i];
}

export function catalog(locale) {
  const t = translate(locale);
  const cases = [];
  function add(family, key, title, question, guide, ...steps) {
    cases.push({
      family,
      key,
      title: t(title),
      question: t(question),
      guide: t(guide),
      chapters: steps.map(([start, at, tab, head, why, action]) => ({
        start,
        at,
        tab: t(tab),
        head: t(head),
        why: t(why),
        action: t(action),
      })),
    });
  }
  const robot = (...args) => add("assembly", ...args);
  robot(
    "roll",
    "작업대에 떨어진 부품|Part dropped on the bench|作業台に落ちた部品",
    "로봇은 언제 부품을 놓쳤을까요?|When did the robot lose the part?|ロボットはいつ部品を落とした？",
    "‘놓친 순간’을 눌러 보세요. 부품이 홈에 들어가기도 전에 로봇이 손을 폈을까요?|Play in slow motion. Watch the cylinder leave the gripper and roll across the bench.|スロー再生で、円柱が指先から離れて作業台を転がる様子を追います。",
    [
      232,
      290,
      "들어 올릴 때|Lift|持ち上げる",
      "로봇이 원통형 부품을 옮깁니다|The cylinder is still held|まだ指の間にあります",
      "손목 카메라로 보면 로봇 손가락 사이에 부품의 둥근 끝이 보입니다.|The wrist view shows the circular end moving with the gripper. The fingers remain slightly apart.|手首の映像では、指の間に円柱の丸い端面が見えます。指の間隔も保たれています。",
      "위에서 본 영상으로 바꿔 부품을 내려놓을 자리와 로봇 손의 위치를 비교하세요.|Switch to the overhead view and compare the hand position with the intended seat.|俯瞰映像に切り替え、置き場所とハンドの位置を比べます。",
    ],
    [
      292,
      304,
      "놓친 순간|Drop|落下",
      "손가락이 벌어지자 부품이 굴러갑니다|The fingers open and the part rolls away|指が開き、部品が転がります",
      "292번 프레임부터 손가락 사이가 벌어집니다. 부품이 홈을 벗어나 작업대 위로 굴러갑니다.|The opening increases from frame 292. The part ends up on its side on the bench, outside the fixture.|292フレーム目から指が開きます。部品は治具に収まらず、台の上で横倒しになります。",
      "부품이 홈에 들어가기 전에 손가락이 벌어졌는지 확인하세요. 다시 잡으려면 부품이 어디에, 어느 방향으로 멈췄는지부터 살펴야 합니다.|Check whether release preceded seating. Locate the cylinder and its new axis after it stops rolling.|着座前に手を離さなかったか確認します。転がりが止まってから位置と軸の向きを測り直します。",
    ],
    [
      402,
      424,
      "다시 잡을 때|Retry|再把持",
      "굴러간 부품을 옆에서 잡아 올립니다|A second grip on the side|横からつかみ直します",
      "로봇이 옆으로 누운 원통을 집어 방향을 바꿉니다. 끝까지 재생하면 다시 둥근 단면이 보입니다.|The robot takes the cylinder by its side and changes its orientation. The round end comes back into view near the end.|横に倒れた円柱をつかんで向きを変えます。最後まで再生すると丸い端面が再び見えます。",
      "다시 들어 올렸는지와 홈에 제대로 끼웠는지는 따로 확인하세요. 이 구간에서는 최종 조립 상태까지 보이지 않습니다.|Check the lift and the final fit separately. This excerpt stops short of confirming assembly.|再把持と組み付け完了は分けて確認します。この区間だけでは最終的な嵌合は分かりません。",
    ],
  );
  robot(
    "miss",
    "막대를 잡으려다 빗나간 순간|An empty first grasp|最初の空振り",
    "막대를 떨어뜨렸을까요, 처음부터 못 잡았을까요?|Did the bar slip, or was it never picked up?|棒は滑り落ちた？ それとも空振り？",
    "AI는 두 손가락 사이에 막대가 있다고 봤습니다. ‘0.4초 뒤’를 눌러 판단이 맞았는지 확인하세요.|Find the dark bar and both fingertips in the wrist view. Select “0.4 s later” to check the first attempt.|手首映像で黒い棒と両方の指先を見つけ、「0.4秒後」で初回の動きを確かめましょう。",
    [
      218,
      246,
      "접근|Approach|接近",
      "손끝이 막대를 향합니다|The fingers approach the bar|棒に近づきます",
      "막대가 오른쪽 손가락 바깥에 있습니다. 두 손가락 사이로는 상자 바닥이 보입니다.|The bar is beyond the right fingertip. You can see the bottom of the bin through the gap.|棒は右の指先の向こう側にあり、指の間には箱の底が見えます。",
      "손끝을 기준으로 막대의 양쪽 모서리가 어디에 있는지 보세요.|Locate both edges of the bar relative to the fingertips.|両方の指先を基準に、棒の両端がどこにあるか確認します。",
    ],
    [
      262,
      266,
      "첫 시도|First try|初回",
      "인식 점수는 92점인데 막대는 손가락 밖에 있습니다|A score of 92 with nothing between the fingers|スコアは92。でも指の間は空です",
      "점수가 높을수록 AI는 막대가 두 손가락 사이에 있다고 봅니다. 266번 장면에서는 막대가 오른쪽에 있는데도 AI가 잘못 판단했습니다. 0.4초 뒤에는 두 손끝만 맞닿고 점수는 3점으로 떨어집니다.|At frame 266 the bar is to the right. The model incorrectly places it between the fingers. After 0.4 s the fingertips touch, and the score falls to 3.|フレーム266では棒は指の右側です。AIは指の間にあると誤判定しました。0.4秒後、指先だけが触れ合い、スコアは3に下がります。",
      "‘다시 잡기’를 누르고, 로봇팔이 올라갈 때 막대도 함께 움직이는지 보세요.|Check more than one frame. Select “Retry” and compare the finger gap and the position of the bar.|1コマの点数だけでは判断できません。「再試行」で指の間隔と棒の位置を比べます。",
    ],
    [
      382,
      510,
      "다시 잡기|Retry|再試行",
      "이번에는 막대가 함께 올라옵니다|The bar comes up this time|今度は棒も持ち上がります",
      "0.4초가 지나도 손가락 사이에 막대가 보입니다. 두 손끝이 맞닿았던 첫 시도와 달리 이번에는 막대 두께만큼 간격이 남습니다.|After a fresh approach, the bar stays between the fingers. The opening differs from the first try.|近づき直すと、指の間に棒が見え続けます。指の開きも最初とは異なります。",
      "위에서 본 영상으로 바꿔 첫 시도와 이번 시도를 비교하세요. 같은 자리에서 계속 빗나간다면 막대의 어느 부분을 잡을지 다시 정하세요.|Compare the two approaches overhead. If the same approach keeps missing, choose a new contact point.|俯瞰映像で進入位置を比べ、同じ場所で空振りが続く場合はつかむ位置を見直します。",
    ],
  );
  robot(
    "bar",
    "떨어지면서 방향이 바뀐 막대|Bar turning in the bin|箱の中で回った棒",
    "떨어진 막대를 다시 잡으려면 어디로 손을 뻗어야 할까요?|Can the robot use the same grip point twice?|同じ場所でもう一度つかめる？",
    "막대가 떨어지기 전후로 긴 모서리의 방향을 비교해 보세요.|Compare the long edge of the bar before and after it falls.|落下の前後で棒の長辺の向きを比べます。",
    [
      254,
      320,
      "처음 잡을 때|First grip|最初の向き",
      "막대의 한쪽 끝을 잡았습니다|The robot grips one end|片端をつかみます",
      "막대 끝이 손가락 사이에 보입니다. 이어지는 장면에서 막대의 긴 면이 어느 쪽을 향하는지 지켜보세요.|One end sits between the fingers. Follow the long face as the hand moves.|指の間に棒の端が見えます。手の動きに沿って長い面の向きを追います。",
      "막대의 중심과 긴 변의 방향을 함께 기록해 두면 떨어진 뒤 얼마나 틀어졌는지 비교할 수 있습니다.|Keep both the centre and long axis as references for the next view.|中心と長軸を記録し、落下後の姿勢と比べます。",
    ],
    [
      328,
      358,
      "낙하|Drop|落下",
      "막대가 상자 안에서 비스듬히 돌아갑니다|The bar lands diagonally|棒が斜めに倒れます",
      "손끝에서 빠진 막대의 긴 면이 드러납니다. 막대가 비스듬히 놓이면서 처음에 잡았던 끝도 옆으로 옮겨갑니다.|The long side comes into view. The end that was held has shifted across the bin.|長い面が見え、箱の中で最初につかんだ端の位置も変わります。",
      "처음 잡았던 자리로 돌아가면 손이 빗나갈 수 있습니다. 막대 양 끝을 다시 찾고 손을 뻗을 각도를 조정하세요.|A return to the old coordinates could miss the bar. Refit its edges before choosing an approach angle.|直前の座標では空振りしかねません。辺を見つけ直して進入角を調整します。",
    ],
    [
      450,
      470,
      "방향 전환|Realign|向き直す",
      "로봇이 막대 옆면을 잡습니다|A new grip across the sides|側面からつかみ直します",
      "손가락이 막대 양옆을 감싸고 막대가 함께 올라옵니다. 처음보다 손가락 사이가 좁습니다.|The fingers close on the sides. The bar rises with a narrower opening than in the first grip.|側面を挟んで持ち上げます。指の間隔は最初より狭くなっています。",
      "잡는 면에 따라 손가락 간격도 달라집니다. 부품의 방향에 맞춰 허용 범위를 정하세요.|Set the expected opening for the face being held. A single width would reject some valid grips.|挟む面に応じて開き幅の許容範囲を決めます。一律の幅では正しく持てた場合も見落とします。",
    ],
  );
  robot(
    "tip",
    "쓰러진 원통형 부품|A cylinder tips over|倒れた円柱",
    "부품은 로봇이 잡기 전에 쓰러졌을까요?|What tipped the cylinder over?|立っていた部品が倒れたのはなぜ？",
    "로봇이 다가갈 때 원통의 둥근 윗면이 어떻게 움직이는지 보세요.|Track the round top as the fingers approach.|指が近づくときの円柱の上面に注目してください。",
    [
      138,
      150,
      "접근|Approach|接近",
      "원통의 윗면을 향해 다가갑니다|The cylinder starts upright|初めは直立しています",
      "둥근 윗면이 손끝 앞에 보입니다. 화면 왼쪽에 있는 상자 벽과의 간격도 살펴보세요.|The round end is visible in front of the fingers. Look at the clearance to the side of the bin.|指先の前に円形の上面が見えます。箱の壁との隙間も確認します。",
      "두 손가락이 내려올 자리에 여유가 있는지 먼저 확인하세요.|Check that there is clearance for both fingers on descent.|両指を下ろす余裕があるか確認します。",
    ],
    [
      190,
      220,
      "넘어짐|Tip|転倒",
      "원통이 기울면서 손끝을 비껴갑니다|The part tilts beside the fingers|指先の横で傾きます",
      "로봇이 다가오는 동안 원통이 기울고 두 손가락은 원통을 잡지 못한 채 맞닿습니다. 어느 쪽에서 힘이 얼마나 가해졌는지는 영상만으로 알 수 없습니다.|The cylinder turns as the hand approaches and the fingers meet empty. The view cannot tell us the contact force.|接近中に円柱が傾き、指は空のまま閉じます。映像から接触力は分かりません。",
      "위에서 찍은 영상을 보세요. 원통이 기울기 직전에 손끝이 원통 가장자리를 스쳤나요?|Check the overhead view for contact near the rim and compare its timing with the tilt.|俯瞰映像で縁と指の接触を確認し、傾き始めた時点と照合します。",
    ],
    [
      276,
      338,
      "옆면 잡기|Side grip|横から",
      "이번에는 옆면을 잡아 올립니다|The next pickup is sideways|横から持ち上げます",
      "옆으로 누운 원통의 양옆에 손가락을 댑니다. 둥근 윗면 대신 긴 옆면이 보입니다.|Both fingers now contact the long sides of the horizontal cylinder.|横になった円柱の両側を挟みます。丸い上面に代わり、長い側面が見えます。",
      "쓰러진 뒤에는 부품 높이가 달라집니다. 상자 바닥에 손끝이 닿지 않고 옆면을 잡을 수 있는지 확인하세요.|Recheck the new height and clearance from the bin floor before picking sideways.|転倒後の高さに合わせ、側面と箱の底の間に余裕があるか確認します。",
    ],
  );

  robot(
    "insert",
    "홈 옆에 놓인 막대|Bar beside the fixture|治具の脇に置いた棒",
    "막대를 들어 올렸는데 조립은 왜 멈췄을까요?|The robot lifted the bar. Why did assembly stop?|持ち上げたのに、なぜ組み付けが止まった？",
    "위에서 본 영상과 손목 카메라 영상을 번갈아 보며 막대를 내려놓은 자리를 찾으세요.|Switch cameras to see where the robot sets the bar down.|カメラを切り替えて棒を置いた場所を探します。",
    [
      328,
      380,
      "이동|Carry|搬送",
      "막대를 잡고 홈으로 다가갑니다|The hand carries the bar towards the slot|棒を溝に近づけます",
      "손목 카메라에는 막대의 단면이 보입니다. 막대가 손끝에 가려져 어느 쪽으로 기울었는지는 알아보기 어렵습니다.|The end of the bar is visible. The fingers hide part of the profile, making the angle hard to judge.|端面は見えますが、指で一部が隠れ、傾きは判断しにくい状態です。",
      "위에서 본 영상으로 바꿔 막대의 긴 변과 홈이 나란한지 확인하세요.|Use the overhead view to compare the long edge with the slot.|俯瞰で棒の長辺と溝が平行か確かめます。",
    ],
    [
      400,
      424,
      "어긋남|Offset|位置ずれ",
      "막대가 홈 밖에 남았습니다|The bar lies outside the fixture|棒が溝の外に残ります",
      "손가락이 벌어지면서 작업대에 놓인 막대가 보입니다. 손끝에 물체가 없다는 사실만으로 조립이 끝났다고 볼 수 없습니다.|As the fingers open, the bar is visible on the work surface. An empty hand alone cannot confirm the fit.|指が開き、台の上の棒が見えます。手が空になっただけでは組み付け完了を判断できません。",
      "홈을 중심으로 부품의 위치를 다시 확인하세요. 제자리에 없으면 다음 부품을 가져오기 전에 위치를 바로잡아야 합니다.|Verify occupancy at the slot itself. Resolve the misplaced bar before bringing in another part.|溝の中に部品があるか確認します。位置ずれを直してから次の部品を運びます。",
    ],
    [
      490,
      550,
      "다시 잡기|Regrip|再把持",
      "로봇이 작업대 위의 막대를 다시 잡습니다|The hand returns to the bar|棒のところへ戻ります",
      "작업대 위 막대에 다시 다가간 뒤 양옆을 잡습니다. 영상의 마지막 장면에서도 손끝에 막대가 있습니다.|The hand approaches the bar again and takes it by the sides. It is still held at the end of the clip.|台の上の棒を両側からつかみます。最後のコマでも指の間に残っています。",
      "막대를 다시 잡은 횟수와 홈에 제대로 끼운 횟수를 구분해 기록하세요.|Count regrips and confirmed insertions separately.|つかみ直しと、挿入を確認できた回数を分けて記録します。",
    ],
  );
  robot(
    "release",
    "제때 놓지 못한 부품|Delayed release|手を離すのが遅れた例",
    "로봇은 부품을 내려놓을 위치에 도착하자마자 손을 뗐을까요?|What if the gripper holds on too long?|置いた後も指が離れなかったら？",
    "394번과 516번 장면을 비교해 로봇이 언제 손가락을 벌렸는지 확인하세요.|Compare frames 394 and 516. Look for the first clear gap around the cylinder.|394と516を見比べ、円柱の周りに隙間ができる瞬間を探します。",
    [
      338,
      394,
      "도착|Arrival|到着",
      "로봇이 부품을 내려놓을 위치에 다다릅니다|The hand reaches the placement area|置き場所に着きます",
      "원통의 윗면이 두 손가락 사이에 보입니다. 이 각도에서는 부품 아랫면이 가려져 작업대에 닿았는지 알기 어렵습니다.|The end of the cylinder is visible between the fingers. The wrist view hides its clearance above the surface.|指の間に円柱の端面が見えます。底面と台の隙間は手首側からは見えません。",
      "손의 위치만으로 부품이 작업대에 닿았다고 판단하기 어렵습니다. 옆면이 보이는 카메라나 접촉 기록도 확인하세요.|Check another angle or contact data before concluding the part is supported.|ハンドの位置に加えて、別の角度の映像や接触記録も確認します。",
    ],
    [
      420,
      494,
      "놓기 전|Still held|保持中",
      "부품을 한동안 쥐고 있습니다|The fingers stay around the part|指がしばらく離れません",
      "494번 프레임에도 두 손가락 사이에 원통이 남아 있습니다. 놓으라는 명령이 언제 내려졌는지는 영상만으로 알 수 없습니다.|The cylinder is still between the fingers at frame 494. The command time is not visible in this view.|494フレーム目でも円柱を挟んでいます。映像から開放指令の時刻は分かりません。",
      "장비 기록에서 부품을 놓으라는 명령을 보낸 시각과 로봇 손가락이 실제로 움직인 시각을 비교하세요.|Compare the release command with measured finger motion to isolate a possible delay.|実機では開放指令と指が動き始めた時刻を照合し、遅れの原因を絞ります。",
    ],
    [
      504,
      516,
      "놓은 뒤|Release|開放後",
      "로봇 손이 물러나고 부품은 작업대에 남습니다|The hand lets go|指が部品から離れます",
      "손가락 사이가 벌어지고 원통이 작업대에 남습니다. 뒤로 물러난 로봇 손에는 부품이 보이지 않습니다.|The fingers separate. The cylinder stays on the bench as the hand moves away.|指が開き、円柱が台に残ります。手が戻ると指の間は空になっています。",
      "로봇이 물러날 때 부품이 따라오거나 넘어지지 않는지도 확인하세요.|Check that the part stays upright as the gripper withdraws.|手を引くときに部品が付いてきたり倒れたりしないか確認します。",
    ],
  );
  robot(
    "lost",
    "고정 장치 옆으로 빠진 부품|Part outside the holder|固定具の脇に外れた部品",
    "로봇이 놓친 부품은 어디로 갔을까요?|Where did the missing part go?|手を離れた部品はどこへ？",
    "부품이 화면에서 사라지면 위에서 본 영상으로 바꿔 보세요.|Switch to the overhead camera when the part leaves the wrist view.|手首の映像から部品が消えたら俯瞰に切り替えます。",
    [
      220,
      264,
      "이동|Approach|接近",
      "손끝이 고정 장치에 다가갑니다|The hand approaches the holder|固定具に近づきます",
      "원통을 잡고 이동합니다. 손목 카메라에는 작업대와 원통이 보이지만 고정 장치는 화면 가장자리에 있습니다.|The hand is carrying the cylinder. The holder is near the edge of the wrist image.|円柱を運んでいます。手首のカメラでは固定具が画面の端にあります。",
      "목표 지점이 화면 밖으로 나가기 전에 다른 카메라로 위치를 확인하세요.|Locate the target from another viewpoint before it leaves the image.|目的の場所が画面外に出る前に別の視点でも位置を確認します。",
    ],
    [
      270,
      282,
      "이탈|Lost part|落下",
      "원통이 고정 장치 옆으로 빠집니다|The cylinder ends up beside the holder|円柱が固定具の脇に落ちます",
      "손가락이 벌어지고 부품이 화면 아래쪽으로 움직입니다. 310번 프레임에서는 고정 장치만 보입니다.|The fingers open and the part moves towards the bottom of the picture. By frame 310 only the holder is in view.|指が開き、部品が画面下に動きます。310フレーム目には固定具だけが見えます。",
      "마지막으로 부품이 보인 방향부터 찾으세요. 손목 카메라에서 사라졌어도 작업대에는 남아 있을 수 있습니다.|Start from the last visible direction. A part lost from the wrist image may still be on the bench.|最後に見えた方向から探します。画面外でも台に残っている場合があります。",
    ],
    [
      410,
      478,
      "회수|Recovery|回収",
      "로봇이 부품을 다시 찾아냅니다|The part comes back into view|部品が再び映ります",
      "손이 옆으로 움직이면서 원통이 다시 보입니다. 로봇이 위치를 바꿔 원통의 옆면을 잡습니다.|The hand moves sideways, bringing the cylinder back into view for a side grip.|ハンドを横に動かすと円柱が現れ、側面をつかみます。",
      "다시 잡은 부품이 같은 것인지 크기와 모양을 비교하세요. 그다음 끼울 위치를 확인하세요.|Check the recovered part against its expected size and shape, then verify the destination.|回収した部品の形と大きさを照合し、当初の置き場所を確認します。",
    ],
  );

  const parcel = (...args) => add("parcel", ...args);
  parcel(
    "carton",
    "들어 올리자 벌어진 상자|A carton comes apart|持ち上げると開いた箱",
    "상자를 옮기다 무엇이 떨어졌을까요?|What broke away from the carton?|箱から何が離れた？",
    "흰 상자 옆을 천천히 보세요. 두 구역의 화살표가 어디를 향하는지 비교해 보세요.|Slow down near the white carton. The arrows compare motion in two parts of the image.|白い箱の脇をスローで再生し、2か所の動きを矢印で比べます。",
    [
      24,
      39,
      "들어 올림|Lift|持ち上げ",
      "흰 상자가 운반함 위로 올라옵니다|A white carton rises over the tote|白い箱がコンテナの上に出ます",
      "로봇이 흰 상자를 잡아 올립니다. 아래쪽 회색 운반함도 움직여서 주변 곳곳에 화살표가 생깁니다.|The robot lifts the carton. A grey tote also moves underneath, producing arrows in the background.|白い箱を持ち上げます。下の灰色のコンテナも動くため、背景にも矢印が出ます。",
      "상자 모서리 하나를 기준으로 삼고 배경과 따로 움직이는지 확인하세요.|Pick one corner of the carton and follow it independently of the moving tote.|箱の角を一つ選び、背景のコンテナと分けて追います。",
    ],
    [
      44,
      48,
      "벌어짐|Opening|開く",
      "상자 한쪽이 들립니다|One flap rises|ふたの片側が浮きます",
      "상자 끝이 벌어지면서 안쪽의 짙은 부분이 보입니다. 이때는 벌어진 부분이 본체에 붙어 있는지도 살펴봐야 합니다.|A darker area appears inside the opening. The raised flap may still be attached.|端が開き、中の暗い部分が見えます。浮いた部分が本体につながっているか確認します。",
      "한 장면씩 넘겨 상자와 벌어진 부분 사이의 간격이 계속 커지는지 보세요.|Step forward to check whether the gap keeps widening.|コマ送りで隙間が広がり続けるか見ます。",
    ],
    [
      54,
      60,
      "분리|Separation|分離",
      "작은 조각이 상자에서 떨어져 나갑니다|A smaller piece moves away|小さな一片が離れます",
      "원본에는 54번 프레임부터 일부가 분리됐다고 표시돼 있습니다. 상자 옆에서 떨어져 나온 물체가 어느 운반함으로 들어갔는지는 이 각도에서 확인하기 어렵습니다.|The source marks separation from frame 54. A small piece moves left of the carton. Its landing point is out of view.|記録では54フレーム目から分離しています。小片が左へ動きますが、着地点は映りません。",
      "해당 상자와 아래를 지나간 운반함을 함께 확인하세요. 떨어진 게 상품인지 포장재인지 확인해야 합니다.|Inspect the carton and the tote that passed below it. Identify the loose piece before reporting a missing product.|箱と下を通ったコンテナを両方確認します。小片が何か分かるまでは内容物の紛失と断定できません。",
    ],
  );
  parcel(
    "book",
    "펼쳐진 빨간 물건|Red item unfolds|赤い商品が二つに開く",
    "두 개를 한꺼번에 집은 걸까요, 하나가 펼쳐진 걸까요?|One pickup. Why do we see two layers?|一つ持ち上げたのに二重に見えるのはなぜ？",
    "빨간 상품이 회전할 때 바깥쪽과 안쪽이 어떻게 달라지는지 살펴보세요.|Track the outside and inside edges as the red item turns.|赤い商品が回るときの外側と内側の動きを追います。",
    [
      6,
      19,
      "처음 모습|Before|最初",
      "처음에는 두 면이 겹쳐 있습니다|Two surfaces overlap at first|初めは二面が重なっています",
      "노란 운반함 안에 빨간 상품이 보입니다. 로봇팔이 가리는 구간은 넓은 화면으로 바꿔 확인할 수 있습니다.|A red item is visible in the yellow tote. Switch to a wider view when the arm blocks the centre.|黄色いコンテナの中に赤い商品が見えます。アームで隠れたら広角の映像を確認します。",
      "동시에 두 개를 잡았는지 판단하려면 들어 올리기 전부터 같은 모서리를 따라가야 합니다.|To check for a double pick, track the same edges from before the lift.|二つ同時につかんだか確かめるには、持ち上げる前から同じ縁を追います。",
    ],
    [
      21,
      30,
      "벌어짐|Opening|開く",
      "위쪽부터 들리기 시작합니다|The upper surface moves first|上の面が先に動きます",
      "원본에는 21번부터 벌어지기 시작했다고 표시돼 있습니다. 로봇팔에 가린 사이에는 두 겹을 구별하기 어렵습니다.|The source marks an opening at frame 21. The arm hides much of the split at first.|記録では21フレーム目から開き始めます。最初はアームに隠れ、二面を区別しにくい状態です。",
      "지금 보이는 윤곽만으로 개수를 세지 마세요. 로봇팔이 비켜난 뒤 모서리를 다시 확인합니다.|Recount the edges when the arm clears the scene. A single outline here is ambiguous.|アームが通り過ぎてから輪郭を数え直します。今の形だけでは個数を決められません。",
    ],
    [
      32,
      44,
      "회전|Turn|回転",
      "물건이 돌아가면서 두 면이 벌어집니다|The layers separate as the item turns|回転すると二面が離れます",
      "원본에서 두 부분이 떨어진 시점은 32번 프레임입니다. 빨간 겉면이 돌아가며 안쪽이 드러납니다. 다른 상품이 함께 딸려 온 것인지는 영상만으로 알 수 없습니다.|The source marks separation at 32. The red surface turns, revealing an inner layer. The video alone cannot establish a second item.|32フレーム目から分離の記録があります。赤い面が回って内側が見えますが、別の商品かは映像だけでは分かりません。",
      "상품 수량과 포장 상태를 따로 확인하세요. 배송 전에 원래 포장 모양과 대조하는 편이 좋습니다.|Verify the quantity and packaging separately. Compare the item with an intact reference before dispatch.|数量と包装状態を分けて確認し、出荷前に正常な商品の形と照合します。",
    ],
  );
  parcel(
    "leaf",
    "포장 틈으로 빠져나온 조각|A loose insert|薄い一片の抜け落ち",
    "얇은 조각이 언제 포장에서 빠져나왔을까요?|Can something fall while the robot holds on?|つかんだまま一部が抜け落ちる？",
    "로봇 손이 멈춘 뒤에도 움직이는 흰 조각을 찾아보세요.|Find the white piece that keeps moving after the hand slows.|ハンドが止まった後も動く白い一片を探します。",
    [
      25,
      34,
      "이동|Transfer|移動",
      "흰 포장이 통째로 움직입니다|The pack moves as a unit|白い包みが一緒に動きます",
      "로봇이 붉은 글씨가 있는 흰 포장을 옮깁니다. 포장 가장자리가 아래 운반함과 겹쳐 보입니다.|The white package with red markings crosses the edge of the tote below.|赤い文字のある白い包みが下のコンテナの縁を横切ります。",
      "옆으로 나온 부분이 있는지 확인하려면 배경과 색이 겹치지 않는 순간을 찾으세요.|Look for a frame with good contrast against the conveyor.|背景と色が重ならないコマで、はみ出した部分がないか確認します。",
    ],
    [
      36,
      53,
      "벌어짐|Gap|隙間",
      "포장 아래쪽에 틈이 보입니다|A gap appears underneath|下に隙間が見えます",
      "36번부터 포장이 벌어졌다고 기록돼 있습니다. 포장 아래쪽에 얇고 밝은 부분이 보이기 시작합니다.|The source marks an opening at frame 36. A thin pale layer emerges below the package.|記録では36フレーム目から包装が開きます。下から薄く明るい部分が見えてきます。",
      "로봇이 잡은 곳과 반대쪽 끝을 번갈아 보세요. 한쪽만 처지기 시작하는지 확인합니다.|Compare the side being held with the free edge. Watch for a sag on one side.|保持している側と反対の端を交互に見て、片側だけ垂れ下がるか確認します。",
    ],
    [
      57,
      59,
      "빠져나감|Slips out|抜け落ち",
      "얇은 조각이 왼쪽으로 빠져나옵니다|A thin piece slides to the left|薄い一片が左へ抜けます",
      "로봇 손에는 포장이 남아 있습니다. 57번부터 떨어져 나간 조각이 왼쪽 운반함 쪽으로 움직입니다.|The hand still holds the package. From the separation label at 57, a separate piece moves towards the left tote.|包みはハンドに残ります。分離が記録された57フレーム目から、一片が左のコンテナに向かって動きます。",
      "포장 안에 남은 물건과 옆 운반함을 함께 확인하세요. 무게 기록이 있다면 분리 전후도 비교합니다.|Inspect both the package and the neighbouring tote. Compare weights across the event if available.|包装の中と隣のコンテナの両方を確認します。重量記録があれば前後で比べます。",
    ],
  );

  parcel(
    "flap",
    "뚜껑이 열린 상자|An open flap|ふたが開いた箱",
    "뚜껑이 열렸는데, 안에 든 물건도 떨어졌을까요?|Did anything fall out of the open box?|ふたが開くと中身も落ちた？",
    "상자의 노란 부분을 따라가며 떨어져 나간 물건이 있는지 확인하세요.|Follow the yellow edge and look for anything that separates from the box.|箱の黄色い部分を追い、離れたものがあるか確認します。",
    [
      12,
      26,
      "이동 전|Before|持つ前",
      "처음에는 로봇팔이 상자를 가립니다|The arm blocks the initial view|アームが箱を隠します",
      "상자가 노란 운반함을 벗어나기 직전입니다. 로봇팔이 화면을 가로질러 물건의 형태를 알아보기 어렵습니다.|Just before the box clears the yellow tote, the moving arm obscures its shape.|箱が黄色いコンテナを出る直前です。アームが横切り、商品の形が分かりにくい状態です。",
      "이 구간에서는 화살표가 상자와 로봇팔 중 어느 쪽을 따라가는지 먼저 확인하세요.|Check whether each arrow follows the arm or the carton.|矢印が箱とアームのどちらを追っているか確認します。",
    ],
    [
      28,
      38,
      "열림|Opening|開く",
      "상자 옆으로 노란 부분이 튀어나옵니다|A yellow edge sticks out|黄色い部分が張り出します",
      "원본에는 28번부터 포장이 열렸다고 표시돼 있습니다. 흰 상자 아래로 노란 부분이 따라 움직입니다.|The source marks opening at frame 28. A yellow edge moves along with the white carton.|記録では28フレーム目から包装が開きます。白い箱の下で黄色い部分も一緒に動きます。",
      "노란 부분과 상자의 거리가 달라지는지 한 장면씩 넘겨 보세요.|Step forward to see whether the distance between the yellow edge and the carton grows.|黄色い部分と箱の間隔が広がるかコマ送りで見ます。",
    ],
    [
      46,
      51,
      "이동 후|After|移動後",
      "열린 쪽이 돌아가며 가려집니다|Separation is unconfirmed|分離は確認できません",
      "내용물이 떨어졌는지는 확인할 수 없습니다. 원본에도 포장이 열렸다는 기록만 있습니다.|The opening turns out of view. The source only labels an opening in this clip.|箱が回って開いた側が隠れます。記録にあるのは開封だけです。",
      "포장을 점검하고 내용물을 대조하세요. 일부가 떨어져 나간 사례와 직접 비교해 보면 차이를 알 수 있습니다.|Check the packaging and contents. Compare with the loose insert case for visible separation.|包装と中身を確認します。薄い一片が抜けた例と比べると違いが分かります。",
    ],
  );
  parcel(
    "nominal",
    "정상 작업과 비교|Reference pickup|正常な搬送と比較",
    "제품은 멀쩡한데 그래프는 왜 치솟을까요?|Why does a normal pickup produce a spike?|正常に運んだのにグラフが跳ねるのはなぜ？",
    "파란 뚜껑이 달린 통을 먼저 보세요. 그 뒤로 지나가는 운반함도 눈에 들어오나요?|Watch the blue cap and the moving tote separately.|青いふたの容器と、奥を通るコンテナを別々に見ます。",
    [
      18,
      34,
      "들어 올림|Lift|持ち上げ",
      "로봇이 흰 통을 들어 올립니다|The robot lifts a white container|白い容器を持ち上げます",
      "파란 뚜껑이 달린 흰 통이 노란 운반함에서 나옵니다. 정상 작업으로 분류된 영상입니다.|A white container with a blue cap leaves the yellow tote. The source lists this as a normal pickup.|青いふたの白い容器が黄色いコンテナから出てきます。記録では正常な作業です。",
      "파란 뚜껑과 흰 통이 계속 붙어 있는지 지켜보세요.|Use the blue cap as a landmark and check whether it stays with the container.|青いふたを目印に、容器から離れないか確認します。",
    ],
    [
      39,
      44,
      "회전|Rotation|回転",
      "통이 기울면서 뚜껑이 가려집니다|The cap turns out of view|傾いてふたが隠れます",
      "통이 빠르게 회전하면서 두 구역의 밝기가 달라집니다. 뚜껑이 잠시 보이지 않다가 다시 나타납니다.|The rotating container changes the brightness in both regions. The cap disappears briefly and reappears.|容器が回って両領域の明るさが変わります。一瞬見えなかったふたが再び現れます。",
      "뚜껑이 보이지 않는 동안 별도로 움직인 부분이 있었는지 앞뒤 장면과 대조하세요.|Compare neighbouring frames for a separate moving part while the cap is hidden.|ふたが隠れた間に別の動きがあったか前後のコマで確かめます。",
    ],
    [
      50,
      58,
      "배경 이동|Background|背景",
      "통이 멈춰도 배경은 움직입니다|The background keeps moving|背景は動き続けます",
      "로봇 손이 거의 멈춘 뒤에도 뒤쪽 운반함은 지나갑니다. 화면의 변화량만 보면 정상 작업에도 경보가 울릴 수 있습니다.|The hand slows but a tote continues past. A large image change on its own could trigger a false alarm.|ハンドがほぼ止まってもコンテナは通過します。画像の変化量だけでは正常時にも誤報が出ます。",
      "운반함의 움직임을 구분한 뒤 물건의 형태와 이동 방향이 함께 달라졌을 때 다시 살펴보세요.|Separate tote motion first. Review the object if both its outline and direction change.|コンテナの動きを除き、商品の輪郭と進行方向が同時に変わった箇所を見直します。",
    ],
  );
  const shelf = (...args) => add("shelf", ...args);
  shelf(
    "fall",
    "선반에서 떨어진 책|A book falls on withdrawal|手を引くと落ちた本",
    "책이 떨어졌는데 왜 경보가 울리지 않았을까요?|Why did the book fall without an alert?|本が落ちたのに、なぜ警報が出なかった？",
    "‘낙하’를 눌러 책이 있던 자리를 보세요. 감도를 높이면 이 장면을 포착할 수 있을까요?|Choose Fall. Does a more sensitive detector catch the moment the book leaves the shelf?|「落下」を選び、棚から本が落ちる様子を見ます。感度を上げると検出できるでしょうか。",
    [
      260,
      292,
      "놓기 전|Before|開放前",
      "로봇 손에 책 아랫부분이 가려집니다|The hand hides the lower edge|本の下端が手で隠れています",
      "책 윗부분은 양옆의 책 사이에 들어갔습니다. 아래쪽이 선반에 걸쳐 있는지는 아직 보이지 않습니다.|The top fits between two books. The view does not yet show how much of the bottom is supported.|上部は両隣の本の間に入っています。底面がどこまで棚に載ったかはまだ見えません。",
      "책을 받치는 부분이 가려져 있다면 옆면을 볼 수 있는 카메라로 선반 끝과 책 밑면을 비교하세요.|If the contact area is hidden, use a side view to compare the book’s base with the shelf lip.|接地面が隠れる場合は横から棚の縁と本の底面を見比べます。",
    ],
    [
      326,
      351,
      "기울어짐|Tilt|傾き",
      "책 아랫부분이 앞으로 나옵니다|The lower edge moves out|下端が手前に出ます",
      "로봇 손이 내려가면서 책이 앞으로 기웁니다. 책을 받칠 공간이 부족했을 수 있지만 이 장면만으로는 정확한 원인을 알 수 없습니다.|As the hand lowers, the book tilts forwards. Incomplete support is one possible explanation. The exact cause is uncertain.|ハンドが下がると本が前に傾きます。支えが足りなかった可能性がありますが、原因は特定できません。",
      "같은 장면을 ‘제자리에 남은 책’과 비교하세요. 로봇 손이 지나간 뒤에도 책이 선반 끝을 넘어오는지 보세요.|Compare with the stable case. Check for continued movement past the shelf edge after the hand clears.|安定した例と比べ、手が離れた後も本が棚の縁を越えて動くか見ます。",
    ],
    [
      357,
      366,
      "낙하|Fall|落下",
      "책이 있던 자리가 비었습니다|A gap opens on the shelf|本があった場所が空きます",
      "책이 화면 아래로 떨어집니다. 원본에는 낙하로 기록됐습니다. 책이 바닥에 닿는 지점은 화면 밖입니다.|The book drops out of view. The source marks a fall. The point of impact is outside the frame.|本が画面下に落ち、元の記録でも落下とされています。着地点は映っていません。",
      "감도를 가장 높여도 이 구간에서는 경보가 울리지 않습니다. 작업 전후 사진을 비교해 선반에 책이 남아 있는지도 확인하세요.|Even the most sensitive setting misses this fall. Compare the shelf before and after placement to check that the book stayed in place.|最高感度でもこの落下は検出できません。作業前後の棚の映像を比べて、本が残っているか確かめます。",
    ],
  );
  shelf(
    "neighbour",
    "옆으로 밀려난 책|An adjacent book shifts|隣の本が動いた例",
    "책 한 권을 꽂았는데 옆자리가 왜 비었을까요?|Did the neighbouring book stay put?|新しい本を入れたとき、隣の本は？",
    "가운데 하늘색 책과 왼쪽 책을 함께 보세요. 두 책의 움직임이 다릅니다.|Watch the blue spine and the book on the left. They move differently.|水色の背表紙と左隣の本を一緒に追います。動く方向が異なります。",
    [
      310,
      348,
      "처음 위치|Before|最初の位置",
      "두 책이 바짝 붙어 있습니다|Two books are close together|2冊が寄り添っています",
      "로봇 손 위로 하늘색 책등이 보이고, 왼쪽 책은 표지 일부가 드러날 만큼 비스듬히 서 있습니다.|The blue spine is above the hand. The neighbouring book is at an angle with part of its cover showing.|ハンドの上に水色の背表紙が見えます。左の本は表紙が見える角度で斜めに立っています。",
      "가운데 책을 기준으로 옆 책의 윗모서리가 어디에 있는지 확인하세요.|Use the centre spine as a reference for the neighbour’s upper corner.|中央の背表紙を基準に、隣の本の角を確認します。",
    ],
    [
      379,
      384,
      "이탈|Shift|ずれ",
      "왼쪽 책이 바깥으로 움직입니다|The left book swings out|左の本が外側に動きます",
      "왼쪽 책의 표지가 빠르게 돌아가면서 선반 바깥으로 나옵니다. 화면에서 가장 많이 변한 곳에 노란 테두리가 나타납니다.|The cover swings past the shelf edge. A yellow marker, when present, outlines the patch with the largest image change.|左の表紙が棚の外へ回り込みます。黄色の印は画像が最も大きく変わった範囲です。",
      "왼쪽 책이 언제 기울었는지 손을 빼기 전후로 비교하세요. 로봇 손에 가려서 어디가 닿았는지 안 보일 수도 있습니다.|Compare the tilt before and after withdrawal. The hand may obscure the contact point.|手を引く前後で隣の本の傾きを比べます。接触点は手で隠れることがあります。",
    ],
    [
      393,
      411,
      "작업 후|After|作業後",
      "가운데 책은 그대로인데 옆자리가 비었습니다|Checking one book would miss the change|中央だけでは変化を見落とします",
      "가운데 책은 남았지만 왼쪽에는 빈틈이 생겼습니다. 원본에는 옆 물건이 크게 움직인 사례로 기록됐습니다.|The centre book remains, but there is now a gap to its left. The source records a displaced neighbour.|中央の本は残り、左に隙間ができました。元の記録では別の物の大きな移動に分類されています。",
      "작업 전후로 양옆 물건의 위치와 개수를 대조하고 달라진 곳을 점검하세요.|Compare both neighbours and the item count before and after placement.|前後の左右の本の位置と点数を照合します。",
    ],
  );
  shelf(
    "lean",
    "한꺼번에 기울어진 책들|Several books tip together|複数の本が傾く例",
    "어느 쪽 책이 먼저 기울었을까요?|Which book tilted first?|最初に傾いたのはどの本？",
    "첫 장면에서 양쪽 책의 기울기를 비교한 뒤 로봇 손이 물러나는 순간을 살펴보세요.|Compare the books on both sides, then watch what happens when the hand pulls away.|最初に左右の傾きを比べ、手を引く瞬間を確認します。",
    [
      158,
      178,
      "꽂기 전|Initial tilt|置く前",
      "오른쪽 책이 이미 기울어져 있습니다|A book on the right already leans|右の本はすでに傾いています",
      "가운데 책을 넣기 전부터 오른쪽의 짙은색 책이 안쪽으로 기울어져 있습니다. 왼쪽 책은 비교적 곧게 서 있습니다.|A dark book on the right already leans into the gap. The left book is more upright.|中央に入れる前から右の濃い色の本は隙間へ傾き、左は比較的まっすぐです。",
      "앞에서 보면 자리가 넉넉해도 안쪽은 좁을 수 있습니다. 책 위아래에 여유가 있는지 따로 확인하세요.|Check top and bottom clearance separately. The opening may narrow further in.|奥で狭くなる隙間を見落とさないよう、上と下の余裕を別々に確認します。",
    ],
    [
      207,
      247,
      "쏠림|Shift|傾く",
      "로봇 손 뒤에서 책들이 기울어집니다|Books shift behind the hand|ハンドの奥で本が傾きます",
      "왼쪽에 서 있던 책이 움직이고 오른쪽으로 여러 권이 겹칩니다. 손에 가려 어느 책이 먼저 닿았는지는 보이지 않습니다.|The left book moves and several books overlap on the right. The hand hides the first point of contact.|左に立っていた本が動き、右側で数冊が重なります。最初の接触点はハンドで隠れています。",
      "로봇이 움직이기 전부터 기울어져 있던 책과 새로 움직인 책을 구분해 보세요.|Separate the initial lean from motion introduced during placement.|作業前からの傾きと作業中に生じた動きを区別します。",
    ],
    [
      344,
      361,
      "놓은 뒤|After|開放後",
      "여러 권이 비스듬히 겹쳐 있습니다|The shelf is left with a leaning stack|複数の本が斜めに重なります",
      "원본에는 낙하와 주변 물건의 이동이 함께 기록돼 있습니다. 이 각도에서는 떨어진 책이 어느 책인지 구별하기 어렵습니다.|The source labels both a fall and disturbance of another item. The view does not clearly identify which book fell.|記録には落下と周囲の物の移動が両方あります。この角度ではどの本が落ちたか見分けにくい状態です。",
      "주변 책의 수와 기울기를 먼저 확인하고 빈 공간을 다시 측정하세요.|Check the count and tilt of the surrounding books before measuring the gap again.|周囲の本の数と傾きを確認してから隙間を測り直します。",
    ],
  );
  shelf(
    "blind",
    "카메라가 가려진 순간|A blocked camera|カメラが隠れた瞬間",
    "화면이 까맣게 변하면 로봇도 멈춘 걸까요?|The image went dark. Did the robot stop?|画面が真っ暗に。ロボットも止まった？",
    "영상과 3D 화면이 사라지는 동안 로봇의 관절 기록도 확인해 보세요.|When the camera goes dark, check whether the joint readings change.|映像と3Dが見えない間に、関節の記録が変化するか確認します。",
    [
      192,
      213,
      "가려지기 전|Before|遮られる前",
      "책이 보이고 깊이도 측정됩니다|Both camera and depth are available|映像と深度が得られています",
      "손끝과 책등이 보입니다. 3D 화면의 백분율은 전체 측정 지점 중 깊이를 읽은 지점의 비율입니다.|You can see the hand and the spine. The coverage figure is the share of sampled points with a depth reading.|手先と背表紙が見えます。3Dの取得率は深度を読み取れた点の割合です。",
      "영상과 깊이를 마지막으로 함께 확인할 수 있는 장면을 찾으세요.|Find the last frame where both views are usable.|両方の記録がそろった最後のコマを探します。",
    ],
    [
      229,
      284,
      "가려진 동안|Blocked|遮られた間",
      "화면이 가려져도 로봇 손은 움직입니다|The joint moves while the camera is blind|映らない間も関節の値は変わります",
      "화면은 검지만 로봇 손을 움직이는 관절의 위치는 달라집니다. 카메라가 가려진 동안에는 책이 움직였는지 알 수 없습니다.|The hand motor position changes during the blackout. We cannot tell from these missing images whether the book moved.|暗転中もハンドの関節位置は変化しています。見えない間に本が動いたかは分かりません。",
      "이때는 영상 판정을 보류하고 장비 기록을 확인하세요. 변화량이 0으로 보인다고 작업이 끝난 것은 아닙니다.|Suspend visual judgement and check robot logs. An unchanging image here cannot certify completion.|画像での判定を保留し、機器の記録を確認します。画面に変化がなくても作業終了とは限りません。",
    ],
    [
      339,
      370,
      "다시 보일 때|View restored|復帰後",
      "영상이 돌아온 뒤 다시 확인합니다|Check the shelf after the image returns|復帰後に棚を見直します",
      "로봇 손과 양쪽 책이 다시 보입니다. 화면이 돌아오는 순간의 큰 변화는 물건이 떨어진 증거로 쓸 수 없습니다.|The hand and the books reappear. The abrupt change as the image returns cannot establish a drop.|ハンドと本が再び映ります。復帰時の急な画像変化だけで落下とは判断できません。",
      "영상과 깊이가 안정적으로 들어온 뒤 처음 위치와 달라진 점을 대조하세요.|Wait for both streams to settle, then compare with the last clear frame.|映像と深度が安定してから、遮られる前の最後のコマと照合します。",
    ],
  );
  shelf(
    "steady",
    "제자리에 남은 책|A stable placement|棚に残った本",
    "책은 그대로인데 화면은 왜 크게 움직일까요?|Why does the image change if the book stays put?|本は動かないのに、画面が変わるのはなぜ？",
    "정상 작업입니다. 선반과 책등을 기준으로 로봇 손과 카메라의 움직임을 구분해 보세요.|This is a normal placement. Use the shelf and spines to distinguish camera motion from book motion.|正常な作業です。棚と背表紙を基準にして、カメラとハンドの動きを見分けます。",
    [
      267,
      319,
      "놓기 전|Placement|置く前",
      "하늘색 책등이 손 위로 보입니다|A blue spine is visible above the hand|水色の背表紙が見えます",
      "양쪽 책 사이에 새 책이 들어가 있습니다. 책 아랫부분은 로봇 손에 가려져 있습니다.|The book is between its neighbours. The hand still covers its lower edge.|両隣の本の間に新しい本が入りました。下端はまだハンドに隠れています。",
      "위로 튀어나온 책이나 기울어진 책이 있는지 나란히 비교하세요.|Compare the spines for any tilt or protrusion.|背表紙を並べて見て、傾きやはみ出しがないか確認します。",
    ],
    [
      356,
      373,
      "손을 뺄 때|Withdrawal|手を引く",
      "손이 물러나며 카메라도 움직입니다|The camera moves with the robot|ロボットとともにカメラも動きます",
      "선반 전체가 화면 안에서 움직이고 아래쪽이 드러납니다. 로봇이 움직이면 물건이 제자리에 있어도 화면 변화량이 커집니다.|The shelf moves across the image as its lower edge comes into view. Robot motion alone can change many pixels.|棚全体が映像の中で動いて下端が見えます。ロボットの動きだけでも画像は大きく変わります。",
      "카메라 위치와 관절값으로 예상한 변화량을 실제 화면과 비교해 보세요.|Compare the observed change with the reference predicted from robot and camera motion.|カメラと関節の動きから予測した変化量を実際と比べます。",
    ],
    [
      399,
      421,
      "확인|Check|確認",
      "책이 양옆의 책 사이에 남았습니다|The book stays between its neighbours|本は両隣の間に残ります",
      "손이 물러난 뒤 하늘색 책이 그대로 서 있습니다. 원본에도 성공한 작업으로 기록돼 있습니다.|The blue book stands upright after withdrawal. The source labels this a success.|手を引いた後も水色の本が立っています。元の記録も成功です。",
      "손이 물러난 뒤에도 물건의 위치가 유지되는지 확인하면 카메라가 움직일 때 생기는 오해를 줄일 수 있습니다.|Check the final object position after withdrawal to avoid confusing camera movement with a loose object.|手を引いた後の位置を確かめ、カメラの動きと物体の移動を区別します。",
    ],
  );
  const stow = (key, title, question, guide, ...steps) =>
    add(
      "stow",
      key,
      title,
      question,
      guide,
      ...steps.map(([head, why, action], i) => [
        i,
        i,
        [
          "작업 전|Before|作業前",
          "작업 중|During|作業中",
          "작업 후|After|作業後",
        ][i],
        head,
        why,
        action,
      ]),
    );
  stow(
    "tin",
    "선반 앞쪽으로 밀려난 캔|Tin at the front edge|手前に押し出された缶",
    "새 상품을 넣는 사이, 안에 있던 캔은 어떻게 됐을까요?|What happened to the tins already on the shelf?|商品を入れる間に、棚の缶はどうなった？",
    "작업 전·중·후 사진에서 캔을 찾아보세요. 점검 비율을 바꾸면 이 작업이 점검 대상에 드는지도 알 수 있습니다.|Follow the tins across three photos. Adjust the review share to see whether this case makes the list.|3枚の写真で缶を追い、点検する割合を変えてこの作業が対象に入るか確かめます。",
    [
      "캔이 나란히 서 있습니다|The tins stand side by side|缶が並んでいます",
      "선반 앞에 흰색 밴드가 걸려 있습니다. 뒤에 있는 캔 세 개와 위에 얹힌 흰 상자의 위치를 기억해 두세요.|A white retaining band crosses the front. Locate the three tins and the white box above them.|棚の手前に白いバンドがあります。奥の缶3本と上に載った白い箱の位置を覚えておきます。",
      "새 상품을 넣을 자리와 기존 물건이 움직일 여유를 함께 살펴보세요.|Check where the incoming item will go and what may move as it enters.|追加する商品の置き場所と、すでにある品が動く余地を確認します。",
    ],
    [
      "오른쪽 캔이 앞으로 기울었습니다|The right tin tips forwards|右の缶が手前に傾きます",
      "밴드가 위로 올라가고 캔 하나가 선반 앞쪽으로 기울었습니다. 이 사진만으로 무엇이 캔을 밀었는지는 알 수 없습니다.|With the band lifted, one tin leans towards the opening. This still cannot tell us what pushed it.|バンドが上がり、缶が1本手前へ傾きます。何が押したかは写真だけでは分かりません。",
      "선반 입구까지 나온 물건이 있으면 밴드와 닿는 부분을 다른 각도에서도 확인하세요.|If an item reaches the edge, inspect its clearance to the band from another angle.|縁まで出た品があれば、別の角度からバンドとの隙間を確認します。",
    ],
    [
      "새 상품을 넣는 사이 다른 물건이 빠졌습니다|New item in, another item displaced|新しい商品は入りましたが、別の品が外れました",
      "기록상 새 상품은 제자리에 들어갔지만 원래 있던 물건 하나가 칸 밖으로 나갔습니다. 캔이 마지막에 어디로 갔는지는 보이지 않습니다.|The source records the incoming item inside and a prior item displaced. The final position of the tin is out of view.|元の記録では新しい商品は棚に入り、既存の品が一つ外れています。缶の行き先は映っていません。",
      "적재 전후의 수량을 대조하고 아래쪽 칸과 회수 구역도 확인하세요.|Reconcile the count before and after the attempt. Check lower shelves and the recovery area.|作業前後の点数を照合し、下段と回収場所も確認します。",
    ],
  );
  stow(
    "box",
    "찌그러진 상자와 벌어진 밴드|Crushed carton and open band|つぶれた箱と開いたバンド",
    "상자가 선반에 들어갔는데 왜 실패로 기록됐을까요?|Why did a box inside the bin count as a failure?|箱が棚に入っても失敗になったのはなぜ？",
    "작업 전후의 상자 상태를 비교하세요. 점검 비율을 10%에서 11%로 바꿔 보세요.|Compare the incoming box with the final photo. Increase the review share from 10% to 11%.|搬入時と作業後の箱を比べます。点検の割合を10%から11%に変えてみてください。",
    [
      "처음에는 상자 윗면이 평평합니다|The incoming carton has a flat top|搬入前は天面が平らです",
      "새로 넣을 상자에는 테이프가 반듯하게 붙어 있습니다. 보관 칸은 장비에 가려 안쪽이 잘 보이지 않습니다.|The tape runs straight across the incoming carton. Equipment obscures the first view of the bin.|箱にはテープがまっすぐ貼られています。最初の写真では機器が棚を隠しています。",
      "상자의 윗면과 모서리를 기준으로 작업 후 사진과 비교해 보세요.|Use the top seam and corners as references for the final photo.|天面の継ぎ目と角を作業後の写真と比べます。",
    ],
    [
      "밴드 양쪽이 벌어졌습니다|The bands spread apart|バンドが左右に広がります",
      "가운데 자리가 드러나고 오른쪽에 있던 물건도 보입니다. 사진만으로는 그사이에 무엇이 닿았고 얼마나 힘이 가해졌는지 알 수 없습니다.|The centre opens up, revealing another item on the right. The snapshots do not show contact forces.|中央が開き、右にある別の商品も見えます。写真の間の接触や力は分かりません。",
      "상자가 통과할 때 모서리가 밴드나 다른 물건에 닿는지 확인하려면 연속 영상이 필요합니다.|Use continuous footage to check whether a corner contacted the band or another item.|角がバンドや他の商品に当たったかは連続映像で確認します。",
    ],
    [
      "상자가 찌그러지고 밴드가 닫히지 않았습니다|Damage and an open band|箱がつぶれ、バンドが戻っていません",
      "상자 윗부분이 찢어진 모습이 보입니다. 원본에도 상품 손상과 밴드가 제자리로 돌아오지 않은 문제가 함께 기록됐습니다.|The top appears torn. The source flags item damage and a band that did not close.|箱の上部に破れが見えます。元の記録にも商品の損傷とバンドの閉じ残りが記されています。",
      "포장과 내용물을 확인하고 밴드가 원래 위치로 돌아오는지도 따로 점검하세요.|Inspect both packaging and contents, then verify that the band returns to position.|包装と中身を確認し、バンドが元の位置に戻るかも別に点検します。",
    ],
  );
  stow(
    "strap",
    "제자리로 돌아오지 않은 밴드|A miss in an empty bin|空いていた棚での見落とし",
    "빈칸에 물건을 넣었는데 왜 실패로 기록됐을까요?|Should we check an empty bin too?|空の棚にも点検が必要？",
    "점검 순위가 낮았던 작업입니다. 마지막 사진에서 검은 상품과 흰 밴드가 겹치는 곳을 보세요.|This attempt ranked low for review. Look at the black item and the white band in the last photo.|点検順位が低い例です。最後の写真で黒い商品と白いバンドが重なる部分を見ます。",
    [
      "칸이 비어 있습니다|An empty bin|棚は空です",
      "입구에는 밴드가 걸려 있고 안쪽에 다른 상품은 보이지 않습니다. 모델은 이 작업의 위험을 낮게 봤습니다.|The band spans the opening. There are no other visible items. The model assigned a low score.|入口にバンドがかかり、奥に商品は見当たりません。モデルのスコアは低めでした。",
      "공간이 충분해도 긴 물건을 끝까지 밀어 넣을 수 있는지 확인해야 합니다.|Check the entire insertion path for a long item, even when space looks plentiful.|空きが十分でも、長い商品が奥まで収まるか確認します。",
    ],
    [
      "검은 상품이 들어갈 자리가 보입니다|The path looks clear|入口が開きます",
      "밴드가 옆으로 당겨져 입구가 보입니다. 이 사진에서는 상품이 어느 깊이까지 들어갔는지 알 수 없습니다.|The band is pulled aside. This view cannot establish the final insertion depth.|バンドが脇に寄り、入口が見えます。この写真から挿入の深さは分かりません。",
      "입구를 가로지르는 기준선을 정해 두면 튀어나온 부분을 다시 찾기 쉽습니다.|Use the plane of the opening as a reference for a later protrusion check.|入口の面を基準にして、作業後のはみ出しを確認します。",
    ],
    [
      "물건을 넣은 뒤에도 밴드가 휘어 있습니다|The model missed a band problem|見落としたのはバンドです",
      "상품은 안에 들어갔지만 흰 밴드가 상품 위로 휘었습니다. 원본에는 밴드가 닫히지 않았다고 기록돼 있습니다.|The item is inside, but the band bows around it. The source marks the band as not closed.|商品は棚に入りましたが、バンドが曲がっています。元の記録では閉じ残りがあります。",
      "점검 순위와 상관없이 적재가 끝날 때마다 밴드가 돌아왔는지 확인하는 절차가 필요합니다.|Add a final band check for every placement, regardless of the review rank.|点検順位によらず、毎回最後にバンドの戻りを確認します。",
    ],
  );
  stow(
    "crowd",
    "점검 순위 8위였지만 문제가 없었던 작업|A normal pickup ranked eighth|点検順位8位の正常作業",
    "점검 순위가 높은 작업은 실제로도 실패했을까요?|What if a high-risk placement went well?|点検順位が高くても正常だったら？",
    "먼저 점검할 대상으로 뽑힌 이유를 짐작해 보고, 작업 후 사진으로 실제 결과를 확인하세요.|Compare the high review rank with the actual outcome.|点検順位が高かった作業を、実際の結果と照らし合わせます。",
    [
      "왼쪽에 작은 틈이 있습니다|A narrow gap on the left|左側に細い隙間があります",
      "기울어진 물건과 큰 상자가 함께 보입니다. 모델이 정한 점검 순위는 72,652건 중 8위입니다.|A leaning item sits beside a large box. The model ranks this cycle eighth out of 72,652 for review.|斜めの商品と大きな箱が見えます。点検順位は72,652件中8位です。",
      "먼저 확인할 대상으로 표시하되 실제 작업 결과가 나올 때까지 실패 판정은 보류합니다.|Prioritise the review while keeping the outcome undecided.|優先して点検し、実際の結果が分かるまでは判定を保留します。",
    ],
    [
      "입구에 가려졌던 공간이 드러납니다|A clearer view of the space|入口の奥が見えてきます",
      "밴드가 올라가고 왼쪽 안쪽까지 보입니다. 처음 사진에서 겹쳐 보이던 물건들이 조금 더 구분됩니다.|The band lifts, revealing more room to the left. Items that overlapped in the first picture are easier to distinguish.|バンドが上がって左奥が見え、重なっていた品の境目が分かります。",
      "보이는 틈과 상품의 실제 크기를 대조하고 걸릴 만한 모서리가 있는지 보세요.|Compare the opening with the item dimensions and look for exposed edges.|隙間と商品の寸法を比べ、引っかかりそうな角がないか確かめます。",
    ],
    [
      "이번에는 무사히 들어갔습니다|The item went in successfully|今回は無事に収まりました",
      "왼쪽에 새 상품이 보이고 밴드도 제자리로 돌아왔습니다. 원본에도 성공으로 기록돼 있습니다.|The package sits on the left and the band is back across the opening. The source labels this a success.|左側に新しい商品が入り、入口のバンドも戻りました。元の記録でも成功です。",
      "점검 비율을 바꿔 보세요. 정상 작업까지 몇 건이나 확인해야 하나요?|Track cases like this when estimating unnecessary stops under an automatic policy.|こうした例を集め、自動判定で正常な作業をどれだけ止めてしまうか見積もります。",
    ],
  );
  binStories(add);
  return cases;
}
