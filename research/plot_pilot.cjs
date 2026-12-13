// Run from the repository root: node research/plot_pilot.cjs
const fs = require('node:fs');
const rows = fs.readFileSync('outputs/gmdcsa24-pilot-results.jsonl', 'utf8')
  .trim().split('\n').map(line => JSON.parse(line));
const labels = [['fall', 'Fall'], ['sit', 'Sit down'], ['pick-sit', 'Pick up, then sit']];
const series = [
  ['Clean · frame', '#2563a6', false, 'frame'],
  ['Clean · temporal', '#068478', false, 'temporal'],
  ['RGB mask · frame', '#a35d18', true, 'frame'],
  ['RGB mask · temporal', '#8b5195', true, 'temporal'],
];
const svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 470" role="img" aria-labelledby="title">',
  '<title id="title">Fall-positive samples at 23 FPS, by clip and condition</title>',
  '<rect width="960" height="470" rx="18" fill="#f5f8fc"/>',
  '<g fill="#172d48" font-family="Arial, sans-serif">',
  '<text x="36" y="47" font-size="28" font-weight="700">Fall-positive samples at 23 FPS</text>',
  '<text x="36" y="75" font-size="16">GMDCSA-24 v2.0 · 3 clips, 1 subject · RGB mask covers the bottom 20%</text>'];
const x = value => 235 + 8 * value;
for (const tick of [0,20,40,60,80]) {
  svg.push(`<path d="M${x(tick)} 133V419" stroke="#ccd7e4"/><text x="${x(tick)}" y="448" text-anchor="middle" font-size="14">${tick}</text>`);
}
series.forEach(([name,color], i) => {
  const left = 36 + i*226;
  svg.push(`<rect x="${left}" y="97" width="14" height="14" rx="2" fill="${color}"/><text x="${left+20}" y="109" font-size="14">${name}</text>`);
});
labels.forEach(([stem,label], i) => {
  const top = 145+i*93;
  const clean = rows.find(row => row.clip === stem+'.json' && row.fps === 23 && row.mask === 0);
  svg.push(`<text x="36" y="${top+27}" font-size="17" font-weight="700">${label}</text><text x="36" y="${top+49}" font-size="14">n = ${clean.frames} samples</text>`);
  series.forEach(([,color,masked,rule], j) => {
    const row = masked ? rows.find(item => item.clip === stem+'.rgb20.json' && item.fps === 23) : clean;
    const count = row[rule]['쓰러짐'] ?? 0;
    const y = top+j*18;
    if (count) svg.push(`<rect x="${x(0)}" y="${y}" width="${8*count}" height="13" rx="2" fill="${color}"/>`);
    svg.push(`<text x="${x(count)+6}" y="${y+11}" font-size="13" fill="${color}">${count}</text>`);
  });
});
svg.push('</g></svg>');
fs.writeFileSync('docs/images/pilot-results.svg', svg.join('\n')+'\n');
