// Render a 1200 x 630 summary of the registered camera test from the public
// per-second records. The heat maps count selected regions, without photos.
"use strict";
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const here = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(here, name));
const checked = (file, sha) => {
  const body = read(file);
  assert.equal(createHash("sha256").update(body).digest("hex"), sha);
  return JSON.parse(body);
};
const a = JSON.parse(read("outputs/zoom-transfer.json"));
const data = checked("outputs/zoom-transfer-seconds.json", a.secondsSHA256);
checked("research/zoom-transfer-plan.json", a.plan);
assert.equal(a.runs, 2);
assert.equal(a.detectors[0], "YOLO26s");
assert.equal(a.iouPercent[0], 50);
assert.equal(a.refs[0], "1–47");
assert.equal(a.valueUnits, 15);
const overall = a.tables[0][0].overall,
  images = data.seconds.length;
assert.equal(images, 897);
const labels = data.seconds.reduce((n, r) => n + r[2][0], 0);
assert.equal(labels, overall.refs[0]);
const rows = ["residual", "full"].map((key) => {
  const picks = Array.from({ length: 15 }, () => 0);
  const k = data.choices.indexOf(key);
  assert(k >= 0);
  let matches = 0;
  for (const row of data.seconds) {
    const [indices, at50] = row[3],
      j = indices[k];
    picks[j]++;
    matches += at50[j + 1][0];
  }
  assert.deepEqual(picks, overall.picks[key]);
  assert.equal(matches * a.valueUnits, overall.values[key][0]);
  return { picks, matches };
});
const max = Math.max(...rows.flatMap((r) => r.picks));
const words = {
  en: [
    "Where should the camera zoom in?",
    "small boxes matched",
    "Motion outside detections",
    "Trained in simulation",
    "Region picks in 897 frames",
    "Staged scenes",
    "Research only. Do not use for safety decisions.",
  ],
  ko: [
    "어디를 확대해야 더 잘 보일까요?",
    "작은 정답과 일치",
    "검출 영역 밖 움직임",
    "가상 창고에서 학습한 모델",
    "사진 897장 · 구역별 선택 횟수",
    "연출 영상",
    "연구용입니다. 실제 안전 판정에 쓰지 마세요.",
  ],
  ja: [
    "どこを拡大すれば人が見つかる？",
    "小さな正解枠と一致",
    "検出範囲外の動きで選択",
    "仮想倉庫で学習したモデル",
    "897枚で各区画を選んだ回数",
    "演出した映像",
    "研究用です。実際の安全判断には使わないでください。",
  ],
};
function markup(lang) {
  const [title, match, first, second, count, staged, limit] = words[lang];
  const n = (x) => x.toLocaleString("en-US");
  const cards = rows
    .map(({ picks, matches }, i) => {
      const cells = picks.map((v) => {
        // A common linear scale makes the same count the same color in both panels.
        const t = v / max;
        const rgb = [228, 242, 246].map((lo, k) =>
          Math.round(lo + t * ([0, 100, 102][k] - lo)),
        );
        return (
          '<div style="background:rgb(' +
          rgb.join(",") +
          ");color:" +
          (t > 0.73 ? "white" : "#102d3f") +
          '">' +
          v +
          "</div>"
        );
      });
      return (
        '<section><div class="caption"><span class="index">0' +
        (i + 1) +
        "</span>" +
        (i ? second : first) +
        "</div>" +
        '<div class="number"><b>' +
        matches +
        "</b><span>/ " +
        n(labels) +
        "</span><em>" +
        match +
        "</em></div>" +
        '<div class="grid">' +
        cells.join("") +
        "</div></section>"
      );
    })
    .join("");
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
 <style>
 *{box-sizing:border-box}
 body{margin:0;width:1200px;height:630px;background:#ecf3fb;color:#0b263c;
 font:600 20px/1.25 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Hiragino Sans",Arial,sans-serif;letter-spacing:-.025em;font-variant-numeric:tabular-nums}
 header,footer,article,.caption,.number,.legend,aside,nav{display:flex;align-items:center}
 header,footer,nav,aside{justify-content:space-between}header{height:46px}
 header span{font-size:19px;font-weight:700;color:#375865}
 article{gap:12px}article b{font-weight:800;font-size:24px;letter-spacing:-.045em}
 .icon{width:30px;height:30px;display:grid;grid-template-columns:1fr 1fr;gap:3px;transform:rotate(0)}
 .icon>i{background:#00796c;border-radius:3px}.icon>i:nth-child(2){background:#279dae}.icon>i:nth-child(3){background:#1d4258}
 main{padding:24px 46px 0}
 h1{font-size:56px;line-height:1.22;margin:14px 0 23px;font-weight:800;letter-spacing:-.05em;white-space:nowrap}
 .boards{display:grid;grid-template-columns:1fr 1fr;gap:20px}
 section{padding:21px 24px 23px;border-radius:20px;border:1px solid #d0dfeb;background:#fff;min-width:0}
 .caption{font-size:24px;line-height:32px;font-weight:700;gap:11px}
 .index{display:flex;align-items:center;justify-content:center;font-weight:800;color:#016e64;background:#dafeed;border-radius:8px;width:36px;height:32px;font-size:17px}
 .number{gap:9px;align-items:baseline;height:91px;margin:6px 0 14px}
 .number b{font-size:80px;line-height:1.1;letter-spacing:-.05em}
 .number span{font-size:31px;color:#5f7685;letter-spacing:-.04em}
 .number em{font-size:18px;font-weight:600;color:#314957;margin-left:6px;font-style:normal}
 .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
 .grid div{display:grid;place-items:center;height:36px;border-radius:7px;font-size:19px;font-weight:700}
 nav{height:61px;font-size:18px;color:#314d60;gap:13px}
 .legend{gap:12px}.legend i{height:11px;width:132px;background:linear-gradient(to right,#e4f2f6,#006466);border:1px solid #8eb7bd;border-radius:3px}
 .legend strong{color:#143346;margin-right:5px}aside{font-size:16px;font-weight:500;position:absolute;bottom:0;left:0;right:0;height:62px;border-bottom:7px solid #4de0bb;color:#f6feff;background:#0a293c;padding:0 46px}
 aside b{font-size:18px;color:#a1efdf}
 </style></head>
 <body><main><header><article><div class="icon"><i></i><i></i><i></i><i></i></div><b>Aetherion Edge Vision</b></article>
 <span>YOLO26s &nbsp; · &nbsp; 1–47 px &nbsp; · &nbsp; IoU ≥ 0.50</span></header>
 <h1>${title}</h1><div class="boards">${cards}</div>
 <nav><div class="legend"><strong>${count}</strong>0<i></i>${max}</div><span>${staged} &nbsp; · &nbsp; ${limit}</span></nav>
 <aside><span>MEVA KF1 1.0 &nbsp; · &nbsp; Kitware Inc. / IARPA &nbsp; · &nbsp; CC BY 4.0</span><b>vision.atrn.ai</b></aside></main></body></html>`;
}
async function main() {
  const dest = path.join(here, "work/transfer/screens");
  fs.mkdirSync(dest, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
      offline: true,
    });
    for (const lang of Object.keys(words)) {
      const name = "card" + (lang === "en" ? "" : "." + lang) + ".jpg";
      await page.setContent(markup(lang));
      const layout = await page.evaluate(async () => {
        await document.fonts.ready;
        const bad = Array.from(
          document.querySelectorAll(
            "body,h1,article,header,nav,.caption,.number,.grid,.grid div,aside,aside b,aside span",
          ),
        )
          .filter(
            (n) =>
              n.scrollWidth > n.clientWidth + 1 ||
              n.scrollHeight > n.clientHeight + 1,
          )
          .map((n) => n.className || n.nodeName);
        for (const n of document.querySelectorAll(
          ".caption,.number em,aside span,nav span,.legend strong",
        )) {
          const r = document.createRange();
          r.selectNodeContents(n);
          if (r.getBoundingClientRect().height > 38) bad.push(n.innerText);
        }
        if (
          document.querySelector("nav").getBoundingClientRect().bottom >
          document.querySelector("aside").getBoundingClientRect().top
        )
          bad.push("overlap");
        return bad;
      });
      assert.deepEqual(layout, []);
      await page.screenshot({
        path: path.join(dest, name),
        type: "jpeg",
        quality: 95,
      });
      console.log(
        name,
        rows.map((r) => r.matches),
        labels,
        max,
      );
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
