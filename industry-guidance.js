// Captions describe the observed signals, not undocumented mechanical causes.
export const t = (en, ko, ja) =>
  ({ ko, ja })[document.documentElement.lang] || en;
export const pct = (x) => Math.round(x * 100) + "%";
export const mm = (x) => Math.round(x) + " mm";
export const phaseName = (n) =>
  [
    t("Pick", "집기", "把持"),
    t("Handoff", "인계", "受け渡し"),
    t("Sorting move", "분류함으로 이동", "仕分け移動"),
  ][n] || t("Unmarked", "기록 없음", "記録なし");

export function scenarios() {
  return {
    lift: {
      name: t("Second try", "재시도", "再試行"),
      start: 508,
      from: 478,
      to: 560,
      marks: [
        [492, t("Close", "첫 시도", "つかむ")],
        [540, t("Reopen", "다시 벌리기", "開き直す")],
        [662, t("Retry", "재시도", "再試行")],
        [760, t("Lift", "들어 올림", "持ち上げ")],
      ],
    },
    carry: {
      name: t("One try", "한 번에 집기", "一度で把持"),
      start: 412,
      from: 362,
      to: 450,
      marks: [
        [300, t("Approach", "접근", "接近")],
        [348, t("Close", "집기", "つかむ")],
        [394, t("Rise", "올리기", "上昇")],
        [444, t("Lift", "들어 올림", "持ち上げ")],
      ],
    },
    drop: {
      name: t("Dropped", "인계 중 낙하", "落下"),
      start: 974,
      from: 952,
      to: 1004,
      marks: [
        [900, t("Align", "접근", "接近")],
        [938, t("Grip", "건네는 순간", "両腕で把持")],
        [982, t("Slip", "이탈", "落下")],
        [1048, t("After", "낙하 이후", "落下後")],
      ],
    },
    bin: {
      name: t("Delivered", "분류함 투입", "投入"),
      start: 654,
      from: 596,
      to: 684,
      marks: [
        [582, t("Align", "접근", "接近")],
        [654, t("Pass", "인계", "受け渡し")],
        [778, t("Move", "운반", "運搬")],
        [848, t("Deposit", "투입", "投入")],
      ],
    },
  };
}

export function diagnosis(r, a) {
  const s = a.state,
    rise = mm(a.peak),
    gap = mm(r.gap[1]);
  if (s === "loss") {
    const e = a.loss;
    const delay = ((e.row - e.from) / 30).toFixed(2);
    return [
      "alert",
      t(
        "Cable slipped during handoff",
        "케이블을 건네다 놓친 것 같습니다",
        "受け渡し中にケーブルが落下した可能性",
      ),
      t(
        `The right jaw stayed at ${mm(e.gap)}. In ${delay} s, near-depth coverage fell from ${e.before}% to ${e.after}%. A dark region moved down ${e.shift} px between the last two front frames.`,
        `오른쪽 집게는 ${mm(e.gap)} 간격을 유지했지만, 집게 끝에 가까운 물체가 차지한 비율은 ${delay}초 만에 ${e.before}%에서 ${e.after}%로 줄었습니다. 정면 영상에서도 검은 윤곽이 한 프레임 사이에 ${e.shift} px 아래로 움직였습니다.`,
        `右の開きは${mm(e.gap)}のまま。${delay}秒で近距離の割合が${e.before}%から${e.after}%に下がり、正面映像の暗い領域が${e.shift}px下がりました。`,
      ),
      t(
        "Leave the delivery uncounted. Review the right grip before the left releases and check the source bin.",
        "분류를 마쳤다고 기록하기 전에 원래 통에 케이블이 떨어졌는지 확인하세요. 직전 장면에서 오른쪽 집게가 어디를 잡았는지 살펴보세요.",
        "仕分け完了の記録を保留。左が離す前の右の把持位置と元の箱を確認してください。",
      ),
    ];
  }
  switch (s) {
    case "aim":
      return [
        "",
        t(
          "Approaching the pile",
          "케이블 더미로 다가갑니다",
          "ケーブルの山に接近中",
        ),
        t(
          "A cable can fill the wrist view before the jaws touch it.",
          "집게가 닿기 전에도 손목 영상에는 케이블이 크게 보입니다.",
          "接触する前でも手首の映像にはケーブルが大きく映ります。",
        ),
        t(
          "Play through closure. Check whether the cable rises clear of the bin.",
          "재생을 누르고 케이블이 통 밖으로 따라 나오는지 보세요.",
          "再生して、閉じた後にケーブルが箱の上まで上がるか確認します。",
        ),
      ];
    case "closed":
      return [
        "wait",
        t(
          "Closed, lift unconfirmed",
          "케이블을 잡았는지 아직 보이지 않습니다",
          "閉じても持ち上げは未確認",
        ),
        t(
          `Left opening ${mm(r.gap[0])}. Upward travel so far: ${rise}. The pile obscures the tip.`,
          `왼쪽 집게 간격은 ${mm(r.gap[0])}입니다. 간격이 42 mm 이하가 된 뒤 집게가 ${rise} 올라왔습니다. 케이블 더미가 집게 끝을 가립니다.`,
          `左の開きは${mm(r.gap[0])}。閉じ始めてからの上昇は${rise}で、先端は山に隠れています。`,
        ),
        t(
          "Check the next frames before logging a pick.",
          "로봇팔이 올라갈 때 케이블도 함께 움직이는지 지켜보세요.",
          "把持を記録する前に次の場面で物体がついてくるか確認します。",
        ),
      ];
    case "retry":
      return [
        "alert",
        t(
          "Reopened inside the bin",
          "통 안에서 집게가 다시 벌어졌습니다",
          "箱の中で再び開きました",
        ),
        t(
          `The jaws narrowed to ${mm(a.min)}, but the tip rose only ${rise} before reopening.`,
          `집게의 두 끝이 ${mm(a.min)}까지 가까워졌지만 ${rise}만 올라간 뒤 다시 벌어졌습니다.`,
          `開きは${mm(a.min)}まで狭まりましたが、先端は${rise}しか上がらず、再び開きました。`,
        ),
        t(
          "Do not count this closure. Review the next contact point and lift.",
          "이번에는 케이블을 들어 올리지 못했습니다. 다음 시도에서 로봇이 잡는 위치와 들어 올리는 높이를 비교해 보세요.",
          "今回は数えず、次の接触位置と持ち上げた高さを比較します。",
        ),
      ];
    case "lift":
      return [
        "good",
        t(
          "The cable rose with the arm",
          "케이블이 집게를 따라 올라왔습니다",
          "ケーブルが一緒に上がりました",
        ),
        t(
          `The left tip rose ${rise}. The wrist image, nearby depth and front silhouette agree for at least three samples.`,
          `왼쪽 집게가 ${rise} 올라왔습니다. 세 번 이상 손목 영상과 깊이값, 정면 영상 모두에서 케이블이 따라 움직이는 것을 확인했습니다.`,
          `左の先端が${rise}上昇。手首映像、近距離の奥行き、正面の輪郭が3時点以上一致しました。`,
        ),
        t(
          "Inspect the handoff next. A lift alone cannot confirm delivery.",
          "오른쪽 집게로 건넨 뒤에도 케이블이 남아 있는지 보세요.",
          "次は右に渡した後もケーブルが残っているか確認します。",
        ),
      ];
    case "hidden":
    case "open":
    case "check":
      return [
        "wait",
        t(
          "Cross-check the lift",
          "케이블도 함께 올라왔을까요?",
          "持ち上げた物を照合中",
        ),
        t(
          `Upward travel reached ${rise}. The views have not confirmed the same object for three samples.`,
          `집게는 최대 ${rise} 올라갔습니다. 두 영상에서 케이블이 따라 올라오는 모습이 세 시점 연속으로 보이지는 않았습니다.`,
          `最大上昇は${rise}。物体の上昇は両方の映像で3時点連続では確認できていません。`,
        ),
        t(
          "Check the wrist and the area below the left tip once the bin clears.",
          "집게가 통을 벗어나면 왼쪽 손목 영상과 정면에 보이는 집게 아래 윤곽을 비교하세요.",
          "箱の縁を越えたら、左手首の映像と先端の下の輪郭を照合します。",
        ),
      ];
    case "approach":
      return [
        "",
        t(
          "Two arms line up",
          "두 팔이 케이블을 주고받으러 다가갑니다",
          "両腕が受け渡し位置へ移動中",
        ),
        t(
          `The tips are ${mm(r.distance)} apart. The right jaw is still open ${gap}.`,
          `집게 끝 사이는 ${mm(r.distance)}, 오른쪽 집게 간격은 ${gap}입니다.`,
          `先端間は${mm(r.distance)}、右の開きは${gap}です。`,
        ),
        t(
          "Watch the right wrist as the other arm lets go.",
          "왼쪽 집게가 벌어질 때 오른쪽에 케이블이 남는지 보세요.",
          "左が離した瞬間、右にケーブルが残るか見ます。",
        ),
      ];
    case "contact":
      return [
        "wait",
        t(
          "Two jaws, one cable",
          "오른쪽 로봇팔이 케이블을 잘 받았을까요?",
          "右がつかんでも受け渡しは途中です",
        ),
        t(
          `Right jaw ${gap} · near-depth coverage ${pct(r.rightRange[0])}. Contact alone does not show load support.`,
          `오른쪽 집게 간격은 ${gap}, 근거리 픽셀 비율은 ${pct(r.rightRange[0])}입니다. 케이블이 보여도 집게가 케이블 무게를 지탱하는지는 알 수 없습니다.`,
          `右の開き${gap}、近距離の割合${pct(r.rightRange[0])}。接触だけでは荷重を支えられるか分かりません。`,
        ),
        t(
          "Play the handoff slowly. Look below the jaws when the left one opens.",
          "천천히 재생하면서 왼쪽 집게가 벌어지는 순간 두 집게 아래를 보세요.",
          "スロー再生で左が開くときに先端の下を見てください。",
        ),
      ];
    case "uncertain":
    case "inspect":
      return [
        "wait",
        t(
          "Handoff needs a second check",
          "케이블을 건넸는지 더 확인해야 합니다",
          "受け渡しの再確認が必要です",
        ),
        t(
          "One view cannot distinguish a slipping cable from a blocked or missing reading.",
          "한쪽 영상만으로는 케이블이 빠졌는지, 가려졌는지, 측정이 누락됐는지 구분하기 어렵습니다.",
          "一方向だけでは落下と遮蔽、欠測を区別できません。",
        ),
        t(
          "Compare both cameras before counting the transfer.",
          "두 영상을 모두 확인할 때까지 완료로 세지 마세요.",
          "両方の映像を確認するまで完了の記録を保留します。",
        ),
      ];
    case "carry":
      return [
        "good",
        t(
          "The right arm retains the cable",
          "왼쪽 집게가 놓은 뒤에도 오른쪽에 케이블이 남았습니다",
          "左が離しても右に残っています",
        ),
        t(
          `Right wrist shows a cable pattern and ${pct(r.rightRange[0])} near-depth coverage after release.`,
          `왼쪽 집게가 벌어진 뒤에도 오른쪽 손목 영상에 케이블 무늬가 보입니다. 근거리 픽셀 비율은 ${pct(r.rightRange[0])}입니다.`,
          `左が開いた後も右手首にはケーブルが映り、近距離の割合は${pct(r.rightRange[0])}です。`,
        ),
        t(
          "Follow the black cable toward the right bin.",
          "검은 케이블이 오른쪽 분류함까지 이동하는지 확인하세요.",
          "黒いケーブルが右の箱まで移動するか確認します。",
        ),
      ];
    case "above":
    case "verify":
      return [
        "wait",
        t(
          "Check the destination",
          "케이블이 분류함에 들어갔을까요?",
          "投入先を確認中",
        ),
        t(
          "The right arm reached the target area. The dark area inside the bin must change and persist.",
          "오른팔이 분류함 위로 이동했습니다. 통 안에 새로 생긴 검은 부분이 계속 보이는지 확인하세요.",
          "右腕が目標位置に到達。箱の中の新しい暗い領域が残るかを調べます。",
        ),
        t(
          "Compare the bin before and after release.",
          "오른쪽 집게를 벌리기 전과 후를 비교하세요.",
          "右を開く前後の箱を比較します。",
        ),
      ];
    case "land":
      return [
        "good",
        t(
          "A new shape remains in the right bin",
          "오른쪽 분류함에 새 물체가 남았습니다",
          "右の箱に新しい物体が残っています",
        ),
        t(
          `The dark area rose from ${pct(a.base)} to ${pct(r.binDark)} of the marked bin region in the front view. The increase persisted after release.`,
          `오른쪽 집게가 벌어진 뒤 정면 영상에서 분류함의 검은 면적이 ${pct(a.base)}에서 ${pct(r.binDark)}로 늘어난 채 유지됐습니다.`,
          `右が開いた後、正面の箱の枠内の暗い部分が${pct(a.base)}から${pct(r.binDark)}に増え、変化が続きました。`,
        ),
        t(
          "Review the bin edge before closing the task. This check cannot count individual cables.",
          "통 밖으로 튀어나온 부분이 없는지 확인하세요. 이 단서만으로 수량은 알 수 없습니다.",
          "箱の縁からはみ出していないか確認します。この情報だけでは本数は分かりません。",
        ),
      ];
  }
}

export function why(pick, r, a) {
  const pos = pick ? 0 : 1;
  const age = Math.abs(r.age[2 + pos]);
  if (pick) {
    if (a.state === "lift")
      return t(
        "Once the tip clears the bin, the front and wrist views agree. A narrow jaw alone would also count empty closures.",
        "집게가 통을 벗어나자 두 영상에서 모두 케이블이 보입니다. 집게 사이의 간격만 보면 빈손으로 올라온 시도까지 성공으로 셀 수 있습니다.",
        "箱の上で正面と手首映像が一致。開きだけでは空振りも把持として数えてしまいます。",
      );
    return t(
      "An arm can touch several cables inside the bin. Require an upward move, then verify the wrist pattern, depth and front silhouette together.",
      "통 안에서는 여러 케이블이 겹칩니다. 먼저 집게 끝이 올라왔는지 보고, 손목 영상과 깊이, 정면 윤곽을 함께 확인합니다.",
      "箱の中では複数のケーブルが重なります。まず上昇を見て、手首映像、奥行き、正面の輪郭を照合します。",
    );
  }
  if (a.loss)
    return t(
      `${a.loss.noReturn}% of wrist depths were missing at the alert. The second camera independently caught downward motion. A loose grip, misalignment or slip cannot be distinguished here.`,
      `경고가 뜰 때 손목 영상의 깊이값 중 ${a.loss.noReturn}%가 빠졌지만, 정면에서도 물체가 내려가는 모습이 보입니다. 집는 힘이 약했는지, 위치가 어긋났는지는 알 수 없습니다.`,
      `警告時の手首の深度は${a.loss.noReturn}%が欠測。正面にも下向きの動きがあります。把持力不足や位置ずれなどの原因は特定できません。`,
    );
  return t(
    `The phase model sees arm motion. The wrist image is ${age.toFixed(1)} ms from this row. Check for material after release and a persistent change inside the bin.`,
    `AI는 팔의 움직임으로 작업 단계를 추정합니다. 손목 영상과 기록의 시차는 ${age.toFixed(1)} ms입니다. 케이블을 건넸는지, 통 안이 달라졌는지는 따로 확인하세요.`,
    `段階モデルは腕の動きを見ます。手首映像と記録のずれは${age.toFixed(1)}ms。受け渡し後の物体と箱の変化を別に確認します。`,
  );
}

export function liveState(state) {
  const states = {
    aim: t("Approach", "접근 중", "接近"),
    closed: t("Grip?", "아직 안 보임", "把持未確認"),
    retry: t("Retry", "다시 벌리기", "開き直し"),
    open: t("Open", "집게 벌리기", "開く"),
    lift: t("Lift seen", "들어 올림", "持ち上げ"),
    check: t("Check lift", "확인 중", "把持確認中"),
    hidden: t("Unsure", "단서 부족", "根拠不足"),
    approach: t("Aligning", "정렬 중", "位置合わせ"),
    contact: t("Contact", "인계 중", "受け渡し中"),
    inspect: t("Check", "확인 필요", "要確認"),
    uncertain: t("Unsure", "판정 보류", "判定保留"),
    loss: t("Slip alert", "이탈 의심", "落下の疑い"),
    carry: t("Carrying", "운반 중", "運搬中"),
    above: t("Over bin", "분류함 위", "箱の上"),
    verify: t("Check bin", "투입 확인 중", "投入確認中"),
    land: t("Bin change", "투입 흔적", "投入の兆候"),
  };
  return states[state] || t("Review", "분석 중", "確認中");
}

export function checkpoints(take) {
  // Review bookmarks are editorial navigation. They never enter the models.
  switch (take) {
    case "lift":
      return [
        [508, 2, t("First grip", "첫 접촉", "最初の接触")],
        [540, 0, t("Reopened", "다시 벌어진 순간", "開いた瞬間")],
        [760, 0, t("Lifted", "들어 올린 순간", "持ち上げ確認")],
      ];
    case "carry":
      return [
        [364, 2, t("Contact", "접촉 위치", "接触位置")],
        [408, 2, t("Retention", "유지 여부", "保持の確認")],
        [444, 0, t("Lifted", "들어 올린 순간", "持ち上げ確認")],
      ];
    case "drop":
      return [
        [978, 3, t("Before slip", "이탈 직전", "落下直前")],
        [982, 0, t("Falling cable", "낙하 단서", "落下の兆候")],
        [1000, 3, t("Wrist load", "손목 토크", "手首トルク")],
      ];
    default:
      return [
        [624, 3, t("Release", "놓는 순간", "離す瞬間")],
        [652, 3, t("Wrist load", "손목 토크", "手首トルク")],
        [848, 0, t("Check bin", "투입 확인", "投入を確認")],
      ];
  }
}

// Each step covers a short interval. These editorial captions are separate
// from the sensor policy and the operator labels used for evaluation.
export function tour(take) {
  const grip = [
    [
      480,
      508,
      2,
      t(
        "Watch the left jaws close around the bundle.",
        "왼쪽 로봇팔이 잡으려는 케이블이 보이나요?",
        "左の指の間にケーブルが見えますか？",
      ),
      t(
        "The gap is 4 mm. The pile hides whether anything is held.",
        "간격은 4 mm입니다. 더미 안에서는 무엇이 잡혔는지 가려집니다.",
        "開きは4 mm。山の中では何をつかんだか見えません。",
      ),
    ],
    [
      518,
      540,
      0,
      t(
        "Now watch the tip from the front.",
        "정면에서 왼쪽 집게 끝을 보세요.",
        "正面から左の先端を見ます。",
      ),
      t(
        "It reopened after rising just 8 mm. Do not count this closure.",
        "집게가 8 mm 올라간 뒤 다시 벌어졌습니다. 이때도 케이블을 집었다고 보면 성공 횟수가 한 번 더 늘어납니다.",
        "上昇は8 mmで開き直しました。この動作は数えません。",
      ),
    ],
    [
      648,
      684,
      2,
      t(
        "Check the next contact point in the wrist camera.",
        "손목 영상에서 두 번째 접촉 위치를 보세요.",
        "手首映像で2回目の接触点を見ます。",
      ),
      t(
        "The gap narrows again. Look for upward motion with the cable.",
        "로봇이 다시 시도합니다. 이번에는 케이블도 따라 올라올까요?",
        "再び閉じました。ケーブルも一緒に上がるか見てください。",
      ),
    ],
    [
      692,
      760,
      0,
      t(
        "Check the dark silhouette below the left tip.",
        "왼쪽 집게 아래의 검은 윤곽을 확인하세요.",
        "左の先端の下にある黒い輪郭を見ます。",
      ),
      t(
        "One lift, not two. The next check is the handoff.",
        "두 번째 시도에서 케이블을 들어 올렸습니다. 이제 다른 팔에 잘 건네는지 보세요.",
        "閉じたのは2回、持ち上げは1回。受け渡しに進みます。",
      ),
    ],
  ];
  if (take === "lift") return grip;
  if (take === "carry")
    return [
      [
        312,
        364,
        2,
        t(
          "Look between the jaws.",
          "집게 사이를 보세요.",
          "指の間を見てください。",
        ),
        t(
          "The cable is visible. A wrist view alone cannot confirm the lift.",
          "손목 영상에 케이블이 보입니다. 이 장면만으로는 들어 올렸는지 알 수 없습니다.",
          "ケーブルは見えても手首だけでは持ち上げは分かりません。",
        ),
      ],
      [
        370,
        408,
        0,
        t(
          "Watch the tip rise out of the pile.",
          "집게가 더미에서 빠져나오는 과정을 보세요.",
          "山から先端が上がる様子を見ます。",
        ),
        t(
          "The tip has risen. Keep checking until the views agree.",
          "집게가 올라왔습니다. 두 영상의 단서가 일치할 때까지 기다리세요.",
          "先端が上がりました。両方の映像で確認を続けます。",
        ),
      ],
      [
        410,
        444,
        0,
        t(
          "Follow the cable beneath the left tip.",
          "집게 밑에 매달린 케이블을 따라가세요.",
          "左の先端の下に続くケーブルを追います。",
        ),
        t(
          "This took one try. Check how the right side received it.",
          "한 번에 들어 올렸습니다. 이어서 오른쪽 집게로 건네는 과정을 보세요.",
          "1回で持ち上がりました。次は右への受け渡しです。",
        ),
      ],
    ];
  if (take === "drop")
    return [
      [
        956,
        978,
        3,
        t(
          "Watch the patch between the right jaws.",
          "오른쪽 집게 사이의 표시 영역을 보세요.",
          "右の指の間の枠を見ます。",
        ),
        t(
          "84% of the patch has a near return. Check it again as the left opens.",
          "표시 영역에서 가까운 물체가 보이는 픽셀은 84%입니다. 왼쪽 집게가 벌어질 때를 보세요.",
          "近距離の画素は84%。左が開く時を見ます。",
        ),
      ],
      [
        976,
        982,
        0,
        t(
          "Look directly below the jaws.",
          "두 집게 바로 아래를 보세요.",
          "両方の指のすぐ下を見ます。",
        ),
        t(
          "The dark region moved down 98 px. The right gap stayed at 20 mm.",
          "검은 부분이 98 px 내려갔는데 오른쪽 집게 간격은 여전히 20 mm입니다.",
          "黒い領域が98 px下降。右の開きは20 mmのままです。",
        ),
      ],
      [
        978,
        982,
        3,
        t(
          "Replay the same moment from the wrist.",
          "같은 순간을 오른쪽 손목 영상으로 다시 보세요.",
          "同じ瞬間を右手首から見ます。",
        ),
        t(
          "Near returns fell to 20%. Depth alone is uncertain, but the front view also shows a fall.",
          "근거리 픽셀 비율은 20%로 줄었습니다. 깊이값이 많이 빠졌지만 정면에서도 물체가 떨어지는 모습이 보입니다.",
          "近距離は20%に低下。欠測は多いものの正面でも落下の兆候があります。",
        ),
      ],
      [
        986,
        1048,
        0,
        t(
          "Do the arms move on after losing the cable?",
          "케이블을 놓친 뒤에도 팔이 이동할까요?",
          "ケーブルが落ちても腕は次に進む？",
        ),
        t(
          "Keep the delivery on hold. Recheck the receiving contact and source bin before another transfer.",
          "분류 완료로 세지 마세요. 다음 인계 전에 오른쪽 집게가 닿았던 곳과 원래 통을 확인하세요.",
          "完了を保留。再開前に右の接触位置と元の箱を確認します。",
        ),
      ],
    ];
  return [
    [
      590,
      624,
      3,
      t(
        "Check how the right side receives the cable.",
        "오른쪽이 케이블을 받는 과정을 보세요.",
        "右が受け取る様子を見ます。",
      ),
      t(
        "The cable is visible between the jaws. Now watch the left open.",
        "두 집게 사이에 케이블이 보입니다. 왼쪽 집게가 벌어지는 순간을 보세요.",
        "両側にケーブルが見えます。左が離す瞬間を見ます。",
      ),
    ],
    [
      626,
      652,
      3,
      t(
        "Does the cable stay on the right?",
        "오른쪽 로봇팔이 케이블을 놓치지 않았을까요?",
        "右にケーブルが残る？",
      ),
      t(
        "The wrist view still shows the cable. Verify the bin next.",
        "오른쪽 손목 영상에 케이블이 계속 보입니다. 이제 분류함을 확인하세요.",
        "手首映像に残っています。次は投入先を確認します。",
      ),
    ],
    [
      722,
      804,
      0,
      t(
        "Find the marked region in the receiving bin.",
        "분류함 안에 표시한 곳을 보세요.",
        "受け取り側の箱の枠を見ます。",
      ),
      t(
        "Remember the marked area before release.",
        "집게를 벌리기 전에 분류함 안에 무엇이 있는지 보세요.",
        "開く直前の箱の中を覚えてください。",
      ),
    ],
    [
      806,
      848,
      0,
      t(
        "Watch for a change that persists.",
        "로봇팔이 물러난 뒤에도 통 안에 케이블이 보이나요?",
        "投入後も変化が続くか見ます。",
      ),
      t(
        "A dark shape remains. Check the rim and count the items separately.",
        "검은 물체가 남았습니다. 가장자리에 걸린 부분과 실제 수량은 따로 확인하세요.",
        "黒い物体が残りました。はみ出しと個数は別に確認します。",
      ),
    ],
  ];
}
