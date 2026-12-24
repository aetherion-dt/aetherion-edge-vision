// Finds demos from a plain question in English, Korean or Japanese.
// Everything runs in this tab. The typed text is never stored, logged or sent.
(() => {
  "use strict";
  const tags = {
    people: ["People", "사람", "人物"],
    tracking: ["Tracking", "추적", "追跡"],
    fall: ["Falls", "쓰러짐", "転倒"],
    ppe: ["Hard hats", "안전모", "ヘルメット"],
    fire: ["Fire & smoke", "화재·연기", "火災・煙"],
    vehicle: ["Vehicles", "차량", "車両"],
    channels: ["Cameras", "관제", "複数映像"],
  };
  const inputs = {
    all: ["Any input", "모든 입력", "すべての入力"],
    public: ["Public samples", "공개 영상", "公開サンプル"],
    file: ["My files", "내 파일", "手元のファイル"],
    camera: ["Webcam", "웹캠", "ウェブカメラ"],
    synthetic: ["Synthetic", "합성 입력", "合成データ"],
  };
  const kinds = {
    all: ["Any mode", "모든 방식", "すべての方式"],
    run: ["Run AI here", "AI 직접 실행", "AIを実行"],
    saved: ["Saved results", "저장된 결과", "保存済みの結果"],
    study: ["Study results", "연구 결과", "研究結果"],
    tool: ["Tools & guides", "도구·안내", "ツール・手順"],
  };
  // Everyday words for each subject. Titles and descriptions are searched too.
  const subjects = {
    people:
      "person people human crowd pedestrian worker 사람 보행자 작업자 군중 사람들 人 人物 歩行者 作業者 群衆",
    tracking:
      "track tracking tracker follow motion pose multi id identity same person lost lose again hidden behind occlusion reappear 추적 다중 인원 트래킹 따라가기 같은 사람 끊김 끊기면 끊긴 사라진 사라지면 가려진 가려지면 가림 이어지기 追跡 トラッキング 同じ人 途切れ 隠れ 見失 遮蔽",
    fall: "fall falls falling fallen fell fall-down collapse collapsed slip trip stumble lying 낙상 넘어짐 넘어진 넘어지는 넘어지면 넘어졌 쓰러짐 쓰러진 쓰러지는 쓰러지면 쓰러졌 누운 転倒 転ぶ 転んだ 倒れる 倒れた 倒れて",
    ppe: "helmet hardhat hard hat ppe protective gear safety wearing vest 안전모 헬멧 하이바 보호구 개인보호구 안전장비 안전 장비 착용 미착용 안전모를안쓴 保護帽 安全帽 ヘルメット 着用 未着用 保護具",
    fire: "fire flame smoke burn burning blaze 불 불길 불꽃 연기 화재 화염 火 火災 火事 炎 煙",
    vehicle:
      "vehicle car truck automobile traffic parking 차 차량 자동차 트럭 덤프트럭 교통 주차 車 車両 自動車 トラック 駐車 交通",
    channels:
      "feeds feed camera cameras cctv monitor monitoring several multiple multi channel channels wall 4 ch 카메라 여러 다중 채널 4채널 모니터링 통합 관제 감시 씨씨티비 カメラ 複数 監視 防犯 チャンネル",
  };
  const modes = {
    run: "live onnx ai wasm webgpu browser model inference local realtime real-time device 실시간 브라우저 추론 모델 실행 내 기기 リアルタイム 推論 端末 実行",
    saved:
      "precomputed predictions recorded replay playback 사전 추론 미리 계산 재생 녹화 事前計算 再生",
    study:
      "research evidence evaluation metrics reliable trust 연구 분석 실험 평가 검증 신뢰 믿을 研究 検証 評価 実験 信頼",
    tool: "tutorial guide hands-on 도구 안내 사용법 手順 ガイド 使い方",
  };
  const media = {
    public: "sample example 공개 자료 예시 샘플 公開 サンプル",
    file: "my own video upload file image photo mine try test 내 영상 동영상 파일 사진 업로드 올리기 테스트 自分 手元 動画 映像 画像 写真 アップロード 試す",
    camera: "webcam camera live my own try test 웹캠 카메라 노트북 카메라 테스트 ウェブカメラ カメラ 自分 試す",
    synthetic: "simulated simulation virtual generated 합성 가상 시뮬레이션 合成 仮想",
  };
  // Words that only shape a sentence. They never decide a result.
  const quiet = new Set(
    (
      "a an the is are was were be been am do does did done can could will would shall should may might must i im me my mine we us our you your it its this that these those there here of in on at to for from by with without and or but not no any some all how what which when where who why if then than as about into over after before up down out off get got make made let lets see seen show shows need want find finding look looking tell work works working please use using used much many more most very just also only one thing something someone somebody anyone " +
      "되나요 되나 되는지 될까요 되면 인가요 인지 있을까요 할까요 언제 어디 어디서 어디에 어디로 무엇 무엇을 뭐 뭘 뭔가 어떤 어떻게 왜 누가 누구 얼마 얼마나 몇 있는 없는 있다 없다 있나 있어 없어 수 것 거 좀 더 가장 제일 다른 같은 할 한 하는 때 등 및 또는 그리고 위한 위해 대한 대해 관련 방법 방식 싶은 싶어 알고 보고 보기 보여 보는 볼 주는 주세요 해줘 가능 가능한 정말 제대로 잘 이 그 저 이런 그런 안 못 두 세 네 개 대 명 번 " +
      "いつ どこ どう どの どれ なに 何 なぜ だれ 誰 もの こと ため する した して できる できますか ある いる ない です ます ください 方法 一番"
    ).split(/\s+/),
  );
  // Words that fit almost every demo here. They only break ties, unless the
  // question has nothing else.
  const common = new Set(
    (
      "detect detects detection detector detecting recognize recognise recognition analysis analyze ai model models video videos frame frames scene demo demos result results people person human " +
      "감지 검출 탐지 인식 분석 찾기 찾는 찾아 찾을 찾나요 찾을까요 확인 판정 판단 알아채 알아채나요 인공지능 모델 영상 비디오 프레임 화면 장면 데모 결과 사람 사람들 " +
      "検出 検知 認識 分析 解析 判定 見 探 モデル 映像 動画 デモ 結果 人 人物"
    ).split(/\s+/),
  );
  const endings = (
    "에서는 에서도 으로는 으로도 에게서 한테서 이라도 하나요 하려면 하는지 했는지 되나요 되는지 될까요 할까요 합니다 됩니다 했나요 인가요 이랑 에서 에게 한테 으로 까지 부터 처럼 보다 마다 밖에 이나 라도 들이 들을 들은 들의 인지 는지 은지 나요 까요 네요 어요 아요 해요 하기 하는 하고 하면 해서 했을 했던 되는 되면 되기 들 은 는 이 가 을 를 에 의 로 와 과 도 만 나 랑 요 할 한 함"
  )
    .split(" ")
    .sort((a, b) => b.length - a.length);

  const clean = (text) => text.normalize("NFKC").toLowerCase();
  const fold = (text) => clean(text).replace(/[\s\p{P}\p{S}]+/gu, "");
  const split = (text) => clean(text).split(/[\s\p{P}\p{S}]+/u).filter(Boolean);

  // One typed word can be written several ways. The first spelling is as typed.
  function spellings(word) {
    const out = [word];
    if (/[가-힣]/.test(word)) {
      let rest = word;
      for (let i = 0; i < 2; i++) {
        const end = endings.find((e) => rest.endsWith(e) && rest.length > e.length);
        if (!end) break;
        rest = rest.slice(0, -end.length);
        out.push(rest);
      }
    } else if (/^[a-z]{4,}$/.test(word)) {
      for (const [end, put] of [["ies", "y"], ["ing", ""], ["ed", ""], ["es", ""], ["s", ""]])
        if (word.endsWith(end) && word.length - end.length > 2)
          out.push(word.slice(0, -end.length) + put);
    }
    return out;
  }
  // Japanese has no spaces. Read each run of kanji, katakana or letters as a word.
  function terms(text) {
    const out = [];
    for (const piece of clean(text).split(/\s+/)) {
      const word = piece.replace(/[\p{P}\p{S}]+/gu, "");
      if (!word) continue;
      const runs = /[ぁ-んァ-ヴ一-龯]/.test(word)
        ? word.match(/[一-龯々]+|[ァ-ヴー]+|[ぁ-ん]+|[a-z0-9]+|[^ぁ-んァ-ヴー一-龯々a-z0-9]+/g)
        : [word];
      for (const run of runs) {
        const forms = spellings(run).filter((form) => !quiet.has(form));
        if (forms.length && !quiet.has(run)) out.push(forms);
      }
    }
    // Hiragana runs are mostly grammar, unless nothing else was typed.
    const strong = out.filter(([run]) => !/^[ぁ-ん]+$/.test(run));
    return strong.length ? strong : out;
  }

  function field(weight, ...texts) {
    const list = texts.flat().filter(Boolean);
    return { weight, whole: list.map(fold), words: new Set(list.flatMap(split)) };
  }
  function has(entry, form) {
    if (/^[a-z0-9]+$/.test(form)) {
      if (entry.words.has(form)) return true;
      if (form.length > 2 && [...entry.words].some((w) => w.startsWith(form))) return true;
      return form.length > 4 && entry.whole.some((text) => text.includes(form));
    }
    // One Hangul syllable is too short to look for inside other words.
    if (form.length === 1 && /[가-힣]/.test(form)) return entry.words.has(form);
    return entry.whole.some((text) => text.includes(form));
  }

  let index, guides;
  function build() {
    guides = window.demoQuestions.map((question) => ({
      picks: question.picks,
      entry: field(1, question.ask, question.words, subjects[question.key]),
    }));
    index = window.demoTasks.map((row) => {
      const own = Object.keys(media).filter((id) => row.sources.includes(id[0]));
      return {
        row,
        fields: [
          field(5, row.text.map((t) => t[0]), (row.own || []).map((t) => t[0])),
          field(4, row.key, row.to.split(/[?#]/)[0], row.aliases),
          field(3, row.tags.flatMap((tag) => [...tags[tag], subjects[tag]])),
          field(2, row.text.map((t) => t[1]), (row.own || []).map((t) => t[1])),
          field(1.5, kinds[row.kind], modes[row.kind], own.flatMap((id) => [...inputs[id], media[id]])),
        ],
      };
    });
  }
  // Demos that match every telling word come first. When fewer than three do,
  // the closest partial matches follow them. A question from the list that fits
  // the typed one lends its order, so the demo to start with stays on top.
  function find(text) {
    if (!index) build();
    const words = terms(text);
    const telling = words.filter((forms) => !forms.some((form) => common.has(form)));
    const main = telling.length ? telling : words;
    const scores = index.map((_, i) => ({ i, points: 0, words: 0 }));
    let known = 0;
    for (const forms of words) {
      const hits = index.map(({ fields }) => {
        for (const form of forms) {
          const best = fields.find((entry) => has(entry, form));
          if (best) return best.weight;
        }
        return 0;
      });
      const count = hits.filter(Boolean).length;
      if (!count) continue;
      const counts = main.includes(forms);
      if (counts) known++;
      const rare = Math.log(1 + index.length / count) * (counts ? 1 : 0.2);
      for (const score of scores) {
        if (!hits[score.i]) continue;
        score.points += hits[score.i] * rare;
        if (counts) score.words++;
      }
    }
    if (!known) return { rows: [], full: 0, close: false };
    const fit = guides.map(
      ({ entry }) => main.filter((forms) => forms.some((form) => has(entry, form))).length,
    );
    const best = Math.max(...fit);
    guides.forEach(({ picks }, g) => {
      if (!best || fit[g] < best) return;
      for (const score of scores) {
        const place = picks.indexOf(index[score.i].row.key);
        if (place >= 0) score.points *= 1 + 0.9 * (1 - place / picks.length);
      }
    });
    const order = (a, b) => b.points - a.points || a.i - b.i;
    const found = scores.filter((score) => score.words);
    const full = found.filter((score) => score.words === known).sort(order);
    const most = Math.max(...found.map((score) => score.points));
    const near = found
      .filter((score) => score.words < known && score.points >= 0.5 * most)
      .sort(order);
    return {
      rows: [...full, ...(full.length < 3 ? near.slice(0, 8 - full.length) : [])].map(
        (score) => index[score.i].row,
      ),
      full: full.length,
      close: !full.length || (full.length < 3 && near.length > 0),
    };
  }
  window.demoFinder = { tags, inputs, kinds, find };
})();
