// Derive a display-only trace for the single F2C24 development example.
// Drop the image origin and scale. No footage or ground-truth identities.
function sample(results, number) {
  const rows = [];
  for (let i = 30; i <= 50; i++) {
    const match = results.motion[i].filter(row => row[0] === number);
    if (match.length !== 1) throw Error("Incomplete example");
    const [, , ...box] = match[0];
    const peers = results.bands[i].filter(row => box.every((x,k) => x === row[k+2]));
    if (peers.length !== 1) throw Error("Unpaired detection");
    rows.push({ box, id: peers[0][0] });
  }
  const x = Math.min(...rows.map(row => row.box[0]));
  const y = Math.min(...rows.map(row => row.box[1]));
  const scale = 1 / (Math.max(...rows.map(row => row.box[2])) - x);
  return {
    fps: 5,
    format: "XYXY, relative to the example extent, equal scale on both axes",
    boxes: rows.map(({box}) => box.map((v,k) => +((v-(k%2?y:x))*scale).toFixed(6))),
    bands: rows.filter((_,i) => i%5 === 0).map(row => row.id),
    motion: number
  };
}
module.exports = sample;
if (require.main === module) {
  const input = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(sample(input, Number(process.argv[2]))));
}
