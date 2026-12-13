// Execute the shipped browser rules without a video player or DOM.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const element = {getContext() {}, style: {}};
const context = vm.createContext({
  document: {querySelector: () => element},
  performance: {now: () => 0},
  requestAnimationFrame() {},
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), context);
const run = vm.runInContext(`(data, fps, mask) => {
  clip = data;
  const history = [];
  const result = [{}, {}];
  const firstFall = [null, null];
  const frames = Math.ceil(data.frames.length / data.fps * fps);
  for (let i = 0; i < frames; i++) {
    const current = features(sample(i, fps, mask));
    history.push(current);
    if (history.length > Math.floor(1.5 * fps) + 1) history.shift();
    [frameRule(current), temporalRule(history, fps)].forEach((label, j) => {
      result[j][label] = (result[j][label] || 0) + 1;
      if (label === '쓰러짐' && firstFall[j] === null) firstFall[j] = i / fps;
    });
  }
  return {frames, fps, mask, firstFall, frame: result[0], temporal: result[1]};
}`, context);

for (const file of process.argv.slice(2)) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const fps of [Math.min(data.fps, 23), 5]) {
    for (const mask of data.rgb_mask_bottom ? [0] : [0, .2]) {
      console.log(JSON.stringify({clip: path.basename(file), rgbMask: data.rgb_mask_bottom,
        ...run(data, fps, mask)}));
    }
  }
}
