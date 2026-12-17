// One JSON line per frame. Never save the input or write to another destination.
"use strict";
const fusion = require("../tiles-fusion.js");
const lines = require("node:readline").createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
  terminal: false,
});
lines.on("line", (line) => {
  const { width, height, boxes } = JSON.parse(line);
  process.stdout.write(
    JSON.stringify(fusion.rank(width, height, boxes)) + "\n",
  );
});
