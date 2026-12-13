"""Alternating FP32 and INT8 CPU comparison. No disk I/O in timing."""

from range_eval import cv2, distant, model, count, photo, Path, perf_counter, json


def main():
    nets = {k: model(k) for k in ("dfine", "int8")}
    rows = []
    for j, entry in enumerate(distant()):
        im = cv2.imread(str(photo(entry)))
        if j == 0:
            for net in nets.values():
                for _ in range(4):
                    net(im)
        row = dict(id=entry[0]["id"])
        for k in list(nets) if j % 2 == 0 else list(nets)[::-1]:
            start = perf_counter()
            boxes = nets[k](im)
            ms = (perf_counter() - start) * 1000
            row[k] = dict(ms=round(ms, 3), counts=count(boxes, *entry))
        rows.append(row)
    result = dict(
        samples=rows,
        bytes={k: Path("work/next", k + ".onnx").stat().st_size for k in nets},
    )
    Path("outputs/precision.json").write_text(
        json.dumps(result, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
