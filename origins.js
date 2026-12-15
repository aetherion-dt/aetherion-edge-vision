// Browser-side reading of the published ledger. No file or camera access.
window.bindClipOrigins = (library) => {
  const labels = {
    open: ["Source & use", "출처와 평가 이력", "出典と利用履歴"],
    title: ["Where the clip comes from", "이 장면의 출처", "この映像の出典"],
    files: ["Source files", "원본 파일", "元ファイル"],
    families: ["Related groups", "연관 그룹", "関連グループ"],
    demo: ["Demo clips", "공개 클립", "公開クリップ"],
    short: [
      "All clips have been reviewed. Related clips stay in the same evaluation group.",
      "모두 검토한 영상입니다. 서로 관련된 장면은 같은 평가 그룹에 묶습니다.",
      "全クリップを確認済みです。関連する映像は同じ評価グループにまとめています。",
    ],
    rule: ["Grouping rules ↗", "분류 기준 ↗", "分類の基準 ↗"],
    reviewed: [
      "Reviewed · diagnostics only",
      "검토 완료 · 진단용",
      "確認済み・検証用",
    ],
    sameFile: ["Same recording", "같은 원본", "同じ元ファイル"],
    sameSite: ["Shared location", "같은 촬영 장소", "同じ撮影場所"],
    composite: ["Composite", "합성 영상", "合成映像"],
    linked: ["Related clips", "함께 묶인 영상", "関連する映像"],
    names: ["Recording and credit", "원본과 저작자", "元映像と著作者"],
    format: ["Muted excerpt", "무음 발췌본", "音声なしの抜粋"],
    original: ["Original", "원본", "原本"],
    start: ["Starts at", "시작 지점", "開始位置"],
    license: ["Terms ↗", "이용 조건 ↗", "利用条件 ↗"],
    source: ["Source ↗", "원본 보기 ↗", "配布元 ↗"],
    details: ["File verification", "파일 검증 정보", "ファイルの照合結果"],
    partial: ["Verified prefix only", "앞부분만 검증", "先頭部分のみ照合"],
    full: ["Entire source checked", "원본 전체 검증", "原本全体を照合"],
    usage: ["How it was used", "연구에 어떻게 썼나요?", "研究での利用履歴"],
    training: [
      "This recording was used to train",
      "이 원본을 학습에 사용한 모델",
      "この映像で学習したモデル",
    ],
    actor: [
      "A different recording of this participant was used to train",
      "같은 참여자의 다른 영상을 학습에 사용한 모델",
      "同じ参加者の別の映像で学習したモデル",
    ],
    noTraining: [
      "This recording was reviewed in an earlier study.",
      "이전 실험에서 검토한 영상입니다.",
      "過去の実験で確認した映像です。",
    ],
    timing: [
      "Used to measure channel timing in a browser.",
      "브라우저에서 채널별 입력 간격을 측정할 때 사용했습니다.",
      "ブラウザでチャンネルごとの入力間隔を測る際に使いました。",
    ],
    explored: [
      "Used to compare detector outputs.",
      "검출 모델의 출력을 비교할 때 사용했습니다.",
      "検出モデルの出力比較に使いました。",
    ],
    researchOnly: [
      "Used in the demo. Excluded from future tests on unseen sites.",
      "데모에서 공개한 장면입니다. 새 현장 평가에서는 제외합니다.",
      "デモで公開済みのため、未知の現場での評価から除外します。",
    ],
    adaptation: [
      "Credit the creators, describe any changes and retain the applicable ShareAlike terms.",
      "재사용할 때는 원저작자와 변경 사항을 밝히고 해당 버전의 동일조건변경허락을 따르세요.",
      "再利用の際は原著作者と変更点を明記し、該当する版の継承条件に従ってください。",
    ],
    made: [
      "Two staged actions by one participant, shown side by side.",
      "한 참여자가 재연한 두 동작을 나란히 합성했습니다.",
      "同じ参加者が実演した2つの動作を左右に並べました。",
    ],
    local: [
      "Recorded source designation. Check privacy and local rules separately.",
      "원본 페이지의 권리 표기입니다. 개인정보와 사용 지역의 조건은 별도로 확인하세요.",
      "配布元の権利表記です。プライバシーと利用地域の条件は別途確認してください。",
    ],
    raw: ["Open ledger", "기록 파일", "記録ファイル"],
    copy: ["Copy link", "링크 복사", "リンクをコピー"],
    copied: ["Link copied", "복사 완료", "コピーしました"],
    close: ["Close", "닫기", "閉じる"],
    issue: [
      "Source details unavailable",
      "출처 기록을 불러오지 못했습니다",
      "出典の記録を取得できません",
    ],
    retry: ["Retry", "재시도", "再読み込み"],
  };
  const lang = () => document.documentElement.lang;
  const t = (k) => labels[k][{ en: 0, ko: 1, ja: 2 }[lang()] ?? 0];
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const button = (text, fn, cls) => {
    const n = el("button", text, cls);
    n.type = "button";
    n.onclick = fn;
    return n;
  };
  const link = (text, href) => {
    const a = el("a", text);
    a.href = href;
    if (!["http:", "https:"].includes(a.protocol))
      throw Error("Invalid source");
    if (a.origin !== location.origin) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    return a;
  };
  const names = new Map(library.map(([id, name]) => [id, name]));
  const title = (id) => window.visionText?.(names.get(id)) || names.get(id);
  const cards = document.getElementById("cards");
  const summary = el("aside");
  summary.id = "ledgerSummary";
  summary.setAttribute("translate", "no");
  cards.before(summary);
  const dlg = el("dialog");
  dlg.id = "originPanel";
  dlg.setAttribute("translate", "no");
  dlg.setAttribute("aria-labelledby", "sourceTitle");
  document.body.append(dlg);
  const legend = el("header"),
    body = el("div", null, "ledgerBody");
  dlg.append(legend, body);
  let data,
    failed = false,
    selected = null,
    visible = [],
    previous = null;
  const related = (id) =>
    Object.keys(data.clips).filter(
      (k) => k !== id && data.clips[id].group === data.clips[k].group,
    );
  function summaryText() {
    if (!data) {
      if (failed)
        summary.replaceChildren(
          el("span", t("issue")),
          button(t("retry"), load),
        );
      return;
    }
    const stats = el("div", null, "ledgerStats");
    const entries = Object.values(data.clips);
    for (const [key, n] of [
      ["demo", entries.length],
      ["files", Object.keys(data.origins).length],
      ["families", new Set(entries.map((e) => e.group)).size],
    ]) {
      const item = el("span", t(key));
      item.prepend(el("b", String(n)));
      stats.append(item);
    }
    const doc =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/research/data-manifest" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    summary.replaceChildren(
      stats,
      el("span", t("short")),
      link(t("rule"), doc),
    );
  }
  function paintCards() {
    if (!data) return;
    [...cards.querySelectorAll(":scope > .card2")].forEach((node, i) => {
      const id = visible[i][0];
      const open =
        node.querySelector(".sourceButton") ||
        button(
          "",
          (e) => {
            previous = e.currentTarget;
            navigate(id);
          },
          "sourceButton",
        );
      open.setAttribute("translate", "no");
      open.dataset.clip = id;
      open.setAttribute("aria-haspopup", "dialog");
      open.setAttribute("aria-label", t("open") + " · " + title(id));
      open.replaceChildren(el("span", t("open")), el("span", "↗"));
      node.querySelector(".pad").append(open);
    });
  }
  function pair(label, value) {
    const line = el("div", null, "ledgerPair");
    line.append(el("dt", label), el("dd", value));
    return line;
  }
  function relatedSection(id, clip) {
    const peers = related(id);
    if (!peers.length) return;
    const section = el("section", null, "ledgerPeers");
    section.append(el("h3", t("linked") + " · " + peers.length));
    const list = el("div", null, "peerList");
    for (const key of peers) {
      const item = data.clips[key];
      const relation = item.composition
        ? "composite"
        : item.origin.some((x) => clip.origin.includes(x))
          ? "sameFile"
          : "sameSite";
      const target = button("", () => navigate(key));
      const preview = el("img");
      preview.alt = "";
      preview.src = "media/" + key + ".jpg";
      const label = el("span", title(key));
      label.append(el("small", t(relation)));
      target.append(preview, label);
      list.append(target);
    }
    section.append(list);
    body.append(section);
  }
  function draw(id) {
    const clip = data.clips[id];
    selected = id;
    const label = el("h2", title(id));
    label.id = "sourceTitle";
    const close = button(t("close") + " ×", () => dismiss(), "closeSource");
    const heading = el("div");
    heading.append(el("small", t("open") + "　/　" + id), label);
    legend.replaceChildren(heading, close);
    const top = el("div", null, "ledgerTop");
    const photo = el("img");
    photo.alt = title(id);
    photo.src = "media/" + id + ".jpg";
    const format = el("dl");
    const fmt = data.transform;
    format.append(
      pair(t("format"), (clip.frames / fmt.fps).toFixed(2) + " s"),
      pair(t("start"), clip.start + " s"),
      pair("H.264", fmt.size.join(" × ") + " · " + fmt.fps + " fps"),
    );
    const info = el("div");
    info.append(
      el("span", clip.composition ? t("composite") : t("reviewed"), "reviewed"),
      format,
    );
    top.append(photo, info);
    body.replaceChildren(top);
    const sources = clip.origin.map((k) => data.origins[k]);
    const use = el("section");
    use.append(el("h3", t("usage")));
    const notes = new Set();
    if (clip.composition) notes.add(t("made"));
    if (clip.exposure.includes("cadence")) notes.add(t("timing"));
    if (clip.exposure.includes("detector-comparison")) notes.add(t("explored"));
    sources.forEach((s, i) => {
      const a = s.trainClip || [],
        b = s.trainParticipant || [];
      const key = a.length
        ? "training"
        : b.length
          ? "actor"
          : s.dataset
            ? "noTraining"
            : null;
      if (!key) return;
      const heads = (a.length ? a : b).map((v) => "TCN " + v);
      notes.add(
        (clip.composition ? clip.composition[i] + " · " : "") +
          t(key) +
          (heads.length ? " — " + heads.join(", ") : ""),
      );
    });
    if (!notes.size || clip.composition) notes.add(t("researchOnly"));
    for (const line of notes) use.append(el("p", line));
    body.append(use);
    relatedSection(id, clip);
    const refs = el("section", null, "ledgerRefs");
    refs.append(el("h3", t("names")));
    const verify = el("details", null, "ledgerCheck");
    verify.append(
      el("summary", t("details")),
      el("strong", "MP4 · SHA-256"),
      el("code", clip.sha256),
    );
    sources.forEach((s, i) => {
      const row = el("div", null, "sourceRow"),
        a = el("div");
      const ref = clip.origin[i];
      const author = s.author + (s.credit ? " · " + s.credit : "");
      const fmt =
        s.size.join(" × ") +
        (s.avgFPS
          ? " · " +
            s.avgFPS
              .split("/")
              .reduce((p, q) => p / q)
              .toFixed(2) +
            " fps"
          : "");
      a.append(
        el("strong", author),
        el("small", [ref, s.license, t("original") + " " + fmt].join(" · ")),
      );
      const more = el("div");
      more.append(link(t("source"), s.url), link(t("license"), s.terms));
      row.append(a, more);
      refs.append(row);
      const status =
        s.verifiedBytes === s.sourceBytes ? t("full") : t("partial");
      verify.append(
        el("strong", ref + " · " + status),
        el(
          "small",
          s.verifiedBytes.toLocaleString() +
            " / " +
            s.sourceBytes.toLocaleString() +
            " B",
        ),
        el("code", s.verifiedSHA256),
      );
    });
    if (sources.some((s) => s.reuse === "share-alike"))
      refs.append(el("p", t("adaptation")));
    if (sources.some((s) => s.reuse.startsWith("pd-")))
      refs.append(el("p", t("local")));
    refs.append(verify);
    const actions = el("div", null, "sourceActions");
    const copy = button(t("copy"), async () => {
      const here = new URL(location.href);
      here.searchParams.set("lang", lang());
      try {
        await navigator.clipboard.writeText(here.href);
        copy.textContent = t("copied");
      } catch {
        const field = el("input");
        field.value = here.href;
        field.readOnly = true;
        field.setAttribute("aria-label", t("copy"));
        copy.replaceWith(field);
        field.focus();
        field.select();
      }
    });
    actions.append(link(t("raw") + " · JSON", "media/provenance.json"), copy);
    body.append(refs, actions);
    document.getElementById("resultVideo")?.pause();
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    close.focus({ preventScroll: true });
  }
  function navigate(id) {
    const url = new URL(location.href);
    url.searchParams.set("origin", id);
    const push = dlg.open ? history.replaceState : history.pushState;
    push.call(
      history,
      dlg.open ? history.state : { ...history.state, sourceCard: true },
      "",
      url,
    );
    draw(id);
  }
  function dismiss() {
    if (history.state?.sourceCard) history.back();
    else {
      const url = new URL(location.href);
      url.searchParams.delete("origin");
      history.replaceState(history.state, "", url);
      route();
    }
  }
  function route() {
    if (!data) return;
    const id = new URL(location.href).searchParams.get("origin");
    if (names.has(id)) draw(id);
    else if (dlg.open) {
      selected = null;
      dlg.close();
      (previous?.isConnected ? previous : document.getElementById("q")).focus({
        preventScroll: true,
      });
      previous = null;
    }
  }
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    dismiss();
  });
  window.addEventListener("popstate", route);
  window.addEventListener("visionlanguage", () => {
    summaryText();
    paintCards();
    if (selected) draw(selected);
  });
  async function load() {
    try {
      const r = await fetch("media/provenance.json");
      if (!r.ok) throw Error();
      const json = await r.json();
      if (!library.every(([id]) => Object.hasOwn(json.clips, id)))
        throw Error();
      data = json;
    } catch {
      failed = true;
    }
    summaryText();
    paintCards();
    route();
  }
  load();
  return (rows) => {
    visible = rows;
    paintCards();
  };
};
