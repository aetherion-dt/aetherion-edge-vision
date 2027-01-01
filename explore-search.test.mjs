// Plain questions a visitor might type, with the demos that answer them.
// Run: node --test explore-search.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const window = {};
for (const file of ["explore-tasks.js", "explore-search.js"])
  vm.runInNewContext(readFileSync(new URL(file, import.meta.url), "utf8"), { window });
const { demoTasks: tasks, demoQuestions: questions, demoFinder: finder } = window;
const keys = (text) => [...finder.find(text).rows].map((row) => row.key);

const first = {
  ko: [
    ["도마 내려놓기", "boardReturn"],
    ["멜버른 통행량", "crossingCounts"],
    ["당근 조각", "handTransfer"],
    ["케이블 인계", "handoff"],
    ["안전모 안 쓴 사람 찾기", "hat helmet site"],
    ["하이바 착용 여부", "hat helmet site"],
    ["넘어진 사람을 언제 알아채나요", "pose drop livefall"],
    ["CCTV 화재 감지", "desk smoke flame"],
    ["불", "flame smoke"],
    ["연기인지 수증기인지", "indoor"],
    ["사람 수 세기", "watch"],
    ["멀리 있는 사람", "split crew zoom cameraZoom"],
    ["모델 두 개 비교", "watch compare side"],
    ["어떤 모델이 더 좋나요", "side compare quality"],
    ["추적이 끊기면", "occlusion after"],
    ["사람이 가려지면 어떻게 되나요", "occlusion after"],
    ["웹캠으로 사람 찾기", "crew motion zoom"],
    ["내 영상으로 테스트", "crew motion bodyStage livefall helmet"],
    ["주차장 차량", "park cameras"],
    ["차", "truck cars"],
    ["여러 카메라", "desk monitor wall cameras"],
    ["속도 측정", "kit clock"],
    ["설치 방법", "kit"],
    ["야간", "transfer"],
    ["오탐", "labfire quality transfer"],
    ["정확도", "quality side"],
  ],
  en: [
    ["cutting board", "boardReturn"],
    ["carrot pieces", "handTransfer"],
    ["can it detect a fall", "pose livefall drop"],
    ["helmet detection webcam", "helmet"],
    ["count people", "watch"],
    ["is it smoke or steam", "indoor"],
    ["which model is better", "side compare quality"],
    ["compare two models", "pairpose compare side"],
    ["people far away", "split crew"],
    ["lost track after occlusion", "occlusion after"],
    ["how fast on my device", "kit"],
    ["false alarms", "labfire transfer"],
    ["use my own video", "crew motion bodyStage livefall dual"],
    ["parking lot cars", "park cameras"],
    ["several cameras", "cameras desk monitor"],
    ["accuracy", "quality"],
  ],
  ja: [
    ["まな板", "boardReturn"],
    ["にんじん", "handTransfer"],
    ["ヘルメットをかぶっていない人", "hat helmet site"],
    ["転倒をいつ検出", "pose drop livefall"],
    ["煙か霧か", "indoor"],
    ["遠くの人", "split crew zoom cameraZoom"],
    ["自分の動画で試す", "crew motion bodyStage helmet livefall"],
    ["モデルの違い", "watch compare side"],
    ["誤検出", "labfire quality"],
    ["人数を数える", "watch"],
    ["複数のカメラ", "monitor cameras desk"],
    ["駐車場の車", "park cameras"],
  ],
};
for (const [language, cases] of Object.entries(first))
  test("a plain question puts a fitting demo first · " + language, () => {
    for (const [text, wanted] of cases)
      assert(wanted.split(" ").includes(keys(text)[0]), text + " → " + keys(text).slice(0, 4));
  });

test("product names and codes still match", () => {
  for (const text of ["ＹＯＬＯ２６ｓ", "RT DETR", "WebGPU", "공사현장", "ByteTrack", "COCO", "JPEG"])
    assert(keys(text).length > 0, text);
});

test("text without a subject finds nothing", () => {
  for (const text of ["", "???", "asdfqwer", "not-a-public-value <img onerror=alert(1)>", "가나다라마바"])
    assert.deepEqual(keys(text), [], text);
});

test("a short word is not looked up inside other words", () => {
  // "차" is a car. It also starts "차이" (difference).
  const rules = tasks.find((task) => task.key === "poseRules");
  assert.match(rules.text[1][1], /차이/);
  assert(!keys("차").includes("poseRules"));
  assert(keys("차이").includes("poseRules"));
});

test("every demo belongs to a question and every question has a full answer", () => {
  const known = new Set(tasks.map((task) => task.key));
  const listed = new Set();
  for (const { key, ask, picks } of questions) {
    assert.match(key, /^[a-z]+$/);
    assert.equal(ask.length, 3);
    assert.match(ask[1], /[가-힣]/);
    assert.match(ask[2], /[ぁ-んァ-ヴ]/);
    assert.equal(new Set(picks).size, picks.length, key);
    assert(picks.length >= 4, key);
    for (const pick of picks) {
      assert(known.has(pick), key + " " + pick);
      listed.add(pick);
    }
    // The first demo opens on saved results. It needs no model, camera or file.
    if (key !== "own")
      assert.notEqual(tasks.find((task) => task.key === picks[0]).kind, "run", key);
  }
  assert.deepEqual([...known].filter((key) => !listed.has(key)), []);
  for (const tag of Object.keys(finder.tags))
    assert(questions.some((question) => question.key === tag), tag);
});

test("recorded footage is not filed under synthetic input", () => {
  assert.equal(tasks.find((task) => task.key === "watch").sources, "p");
});

test("the two hand tasks open different recordings and keep their own search results", () => {
  const motion = questions.find(q => q.key === "motion");
  const keys = [...motion.picks];
  assert.deepEqual(keys, ["boardReturn", "handTransfer", "bodyStage", "handStage"]);
  for (const [key, task] of [["boardReturn", "return"], ["handTransfer", "transfer"]]) {
    assert.equal(tasks.find(row => row.key === key).to, "motion-stage/transfer.html?task=" + task);
  }
});

test("home previews match the public inventory and the original recording hashes", () => {
  const data = file => readFileSync(new URL(file, import.meta.url));
  const digest = file => createHash("sha256").update(data(file)).digest("hex");
  const {previews, sources} = JSON.parse(data("research/preview-media.json"));
  const inventory = JSON.parse(data("public-files.json"));
  const start = data("vision-start.js").toString();
  const listed = inventory.filter(path => path.startsWith("media/previews/"));
  assert.deepEqual(listed, previews.map(row => row.file).sort());
  for (const {file, sha256, derivedFrom} of previews) {
    assert.ok(start.includes(file.slice(6)), file);
    assert.equal(digest(file), sha256, file);
    assert.ok(derivedFrom.length > 0);
    for (const name of derivedFrom) assert.ok(Object.hasOwn(sources, name), name);
  }
  for (const [source, expected] of Object.entries(sources)) assert.equal(digest(source), expected, source);
});

test("the motion tracker is available for local recordings and camera input", () => {
  const task = tasks.find(row => row.key === "bodyStage");
  assert.equal(task.kind, "run");
  assert.equal(task.own.length, 3);
  assert(task.sources.includes("c") && task.sources.includes("f"));
  assert.match(task.to, /^motion-stage\/\?clip=exchange$/);
});
