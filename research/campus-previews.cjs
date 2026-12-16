// Build the two 1 Hz image sheets from individually verified frames.
// The output stays in work/. Use a separate human review before redistribution.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const root = path.dirname(__dirname);
const manifest = path.join(__dirname, "two-view-inputs.json");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const digest = (b) => crypto.createHash("sha256").update(b).digest("hex");
const checkFile = (file, limit) => {
  assert.equal(fs.realpathSync(file), file, "Unexpected redirect");
  const entry = fs.statSync(file);
  assert(entry.isFile() && entry.size <= limit && entry.size > 0);
  return fs.readFileSync(file);
};
const videoFilter =
  "scale=960:540:flags=lanczos+accurate_rnd+bitexact:out_range=full,format=yuvj444p,tile=layout=3x5:nb_frames=15:padding=0:margin=0";
const ffmpeg = [
  "-v",
  "error",
  "-nostats",
  "-nostdin",
  "-threads",
  "1",
  "-fflags",
  "+bitexact",
  "-f",
  "rawvideo",
  "-pixel_format",
  "bgr24",
  "-video_size",
  "1920x1080",
  "-framerate",
  "1",
  "-i",
  "pipe:0",
  "-an",
  "-sn",
  "-dn",
  "-map_metadata",
  "-1",
  "-map_chapters",
  "-1",
  "-filter_threads",
  "1",
  "-vf",
  videoFilter,
  "-frames:v",
  "1",
  "-c:v",
  "mjpeg",
  "-q:v",
  "3",
  "-pix_fmt",
  "yuvj444p",
  "-threads:v",
  "1",
  "-flags:v",
  "+bitexact",
  "-f",
  "image2pipe",
  "pipe:1",
];
const maxSize = 8 * 1024 * 1024;
function checkJPEG(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  let dims = 0,
    start = 2;
  while (start < bytes.length - 2) {
    const marker = bytes.readUInt16BE(start);
    if (marker === 0xffda) {
      assert.equal(dims, 1);
      return;
    }
    const len = bytes.readUInt16BE(start + 2);
    assert(len >= 2 && start + 2 + len <= bytes.length);
    if (marker === 0xffe0) {
      assert.equal(
        bytes.subarray(start + 4, start + 9).toString("ascii"),
        "JFIF\0",
      );
      assert.equal(len, 16);
    } else if (marker === 0xffc0) {
      assert.equal(bytes.readUInt16BE(start + 5), 2700);
      assert.equal(bytes.readUInt16BE(start + 7), 2880);
      assert.equal(bytes[start + 9], 3);
      dims++;
    } else
      assert(
        [0xffdb, 0xffc4, 0xffdd].includes(marker),
        "Unexpected metadata or coding mode, inspect before use",
      );
    start += len + 2;
  }
  throw Error("Missing JPEG scan");
}
function make(name) {
  assert(/^[a-z][a-z0-9-]{0,39}$/.test(name));
  const folder = path.join(root, "work", name);
  assert.equal(fs.realpathSync(folder), folder);
  const stat = fs.statSync(folder);
  assert(
    stat.isDirectory() &&
      (process.platform === "win32" || !(stat.mode & 0o077)),
  );
  const raw = checkFile(manifest, 100000);
  assert.equal(
    digest(raw),
    "fed0bf652361f8631a3231b56866ab121775245d26ab0558c47d23cee4993838",
  );
  assert(raw.equals(checkFile(path.join(folder, "inputs.json"), 100000)));
  const info = JSON.parse(raw);
  assert.deepEqual(
    [info.width, info.height, info.format],
    [1920, 1080, "bgr24"],
  );
  const rows = [];
  for (const cam of [17, 24]) {
    const frames = info.videos[cam].frames;
    assert.equal(frames.length, 15);
    const stack = frames.map((row, i) => {
      const t = 180 + i;
      assert.equal(row.second, t);
      const frame = checkFile(
        path.join(folder, `camera-${cam}-${t}.bgr`),
        1920 * 1080 * 3,
      );
      assert.equal(frame.length, 1920 * 1080 * 3);
      assert.equal(digest(frame), row.bgrSHA256);
      return frame;
    });
    const result = spawnSync("ffmpeg", ffmpeg, {
      input: Buffer.concat(stack),
      maxBuffer: maxSize,
      timeout: 60000,
    });
    assert.equal(
      result.status,
      0,
      result.error?.message || result.stderr?.toString().slice(-300),
    );
    checkJPEG(result.stdout);
    const file = `campus-${cam}.jpg`,
      target = path.join(folder, file);
    if (fs.existsSync(target))
      assert(
        result.stdout.equals(checkFile(target, maxSize)),
        "Prior image differs. Choose another work directory.",
      );
    else fs.writeFileSync(target, result.stdout, { mode: 0o600, flag: "wx" });
    rows.push({
      file,
      sha256: digest(result.stdout),
      bytes: result.stdout.length,
    });
  }
  return rows;
}
function verify() {
  const src = fs.readFileSync(path.join(root, "campus.js"), "utf8");
  for (const cam of [17, 24]) {
    const name = `campus-${cam}.jpg`;
    const bytes = checkFile(path.join(root, "media", name), maxSize);
    checkJPEG(bytes);
    assert(src.includes("media/" + name) && src.includes(digest(bytes)));
    console.log(name, bytes.length, digest(bytes));
  }
}
if (require.main === module) {
  const [command, name, ...rest] = process.argv.slice(2);
  assert.equal(rest.length, 0);
  if (command === "--check" && !name) verify();
  else if (command === "--make" && name)
    console.log(JSON.stringify(make(name)));
  else throw Error("Use --check or --make NAME");
}
