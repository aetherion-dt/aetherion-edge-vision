// Reproduce each displayed real-camera example from the supplied motion and
// full-field proposals, before showing an overlay or starting live inference.
const TransferExamples = (() => {
  "use strict";
  const C = PlumeCore,
    Z = ZoomCore,
    R = ZoomRoute,
    T = CameraTransfer,
    check = Z.check;
  function verify(gallery, report, input, weights) {
    check(
      gallery.plan === report.plan &&
        gallery.schema === 1 &&
        gallery.examples.length === 3 &&
        gallery.seconds === report.secondsSHA256,
    );
    return gallery.examples.map((e, i) => {
      check(
        e.camera === T.cams[i] &&
          e.file === "media/tiles/" + T.cams[i].toLowerCase() + ".png" &&
          e.second === T.sampleTimes[i] &&
          e.height === (i === 2 ? 1072 : 1080),
      );
      const row = input.seconds[299 * i + e.second - 1];
      const data = Z.decode64(e.activity);
      check(
        data.length === 320 * 180 &&
          data.every((v) => v <= 63) &&
          T.same(Z.totals(data), e.motion),
      );
      check(
        row[0] === i &&
          row[1] === e.second &&
          e.references.length === row[2][0] + row[2][1] + row[2][2] &&
          e.methods.length === 2,
      );
      const stats = e.methods.map((d, m) => {
        check(T.same(report.refit[m].full, weights[m]));
        const grid = row[3 + m],
          choices = grid[0];
        const r = Z.totals(Z.remaining(data, d.slots[0], Z.limits[m]));
        check(
          d.slots.length === 16 &&
            d.expected.length === 16 &&
            T.same(d.residual, r) &&
            d.choice === Z.choose(r),
        );
        const x = R.features(e.motion, r, d.slots[0], m);
        const scores = R.score(x, weights[m]);
        const selected = [
          7,
          Z.choose(e.motion),
          d.choice,
          ...R.controls.map((k) => Z.choose(R.score(x, report.refit[m][k], k))),
        ];
        check(T.same(selected, choices));
        const views = d.slots.map((boxes) => ({ boxes }));
        for (let k = 0; k <= 16; k++) {
          const found = Z.run(e.references, views, k - 1, m);
          const measured = grid[1][k];
          check(
            found.after === measured[0] + measured[1] + measured[2] &&
              found.unmatched === measured[8],
          );
        }
        return { views, scores, choices };
      });
      return { e, data, stats };
    });
  }
  async function read(e, signal) {
    const bytes = await C.fetchBytes(e.file, e.sha256, 0, signal);
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
    const img = new Image();
    try {
      img.src = url;
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    check(img.naturalWidth === 1920 && img.naturalHeight === e.height);
    const source = document.createElement("canvas");
    source.width = 1920;
    source.height = 1080;
    const ctx = source.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    if (e.height < 1080) ctx.drawImage(img, 0, 1071, 1920, 1, 0, 1072, 1920, 8);
    const rgb = WarehouseCore.rgb(ctx.getImageData(0, 0, 1920, 1080));
    check((await C.sha(rgb)) === e.rgb);
    return { source, rgb };
  }
  return { read, verify };
})();
