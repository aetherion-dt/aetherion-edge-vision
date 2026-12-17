"""Run a pinned detector once per view. Keep the dense tensors in memory only."""
from hashlib import sha256
from math import isfinite
from time import perf_counter_ns
import sys

if __package__:
    from . import tiles_inputs as data
else:
    import tiles_inputs as data

check = data.check
DENSE = "/model/model.23/Concat_3_output_0"


def views(w, h):
    # Exact ceiling of each dimension divided by 1.8.
    dx, dy = (w*5+8)//9, (h*5+8)//9
    return [(0, 0, w, h)] + [(x, y, x+dx, y+dy) for y in (0, h-dy) for x in (0, w-dx)]


def prepare(image, area):
    import cv2
    import numpy as np
    x, y, r, b = area
    w, h = r-x, b-y
    gain = 640/max(w, h)
    width, height = round(w*gain), round(h*gain)
    left, top = (640-width)//2, (640-height)//2
    out = np.full((640, 640, 3), 114, dtype=np.uint8)
    crop = cv2.resize(image[y:b, x:r], (width, height), interpolation=cv2.INTER_LINEAR)
    out[top:top+height, left:left+width] = crop
    tensor = np.ascontiguousarray(out[None, :, :, ::-1].transpose(0, 3, 1, 2), dtype=np.float32)
    tensor /= np.float32(255)
    return tensor, (gain, left, top)


def raw_proposals(raw, model, area, transform, w, h):
    import numpy as np
    check(raw.shape == (1, 84, 8400) and raw.dtype == np.float32 and np.isfinite(raw).all(),
          "Invalid dense data")
    rows = raw[0].T
    high = rows[:, 4].astype(np.float64) >= .005
    rows = rows[high]
    rows = rows[rows[:, 4] >= rows[:, 5:].max(1)]
    boxes = rows[:, :4].astype(np.float64)
    if model == "vehicle":
        center, size = boxes[:, :2], boxes[:, 2:]
        boxes = np.column_stack([center-size/2, center+size/2])
    else:
        check(model == "scale", "Unknown layout")
    gain, left, top = transform
    x, y, r, b = area
    boxes = (boxes-[left, top, left, top])/gain + [x, y, x, y]
    cx, cy = ((boxes[:, :2]+boxes[:, 2:])/2).T
    keep = (cx >= x) & (cx < r) & (cy >= y) & (cy < b)
    boxes[:, :2] = np.maximum(boxes[:, :2], 0.)
    boxes[:, 2:] = np.minimum(boxes[:, 2:], [w, h])
    keep &= (boxes[:, 2:] > boxes[:, :2]).all(1)
    return np.column_stack([rows[keep, 4], boxes[keep]])


def verify_selected(rows, raw):
    """Check each unpadded row against the same tensor before score filtering and NMS."""
    import numpy as np
    check(rows.shape == (1, 300, 6) and np.isfinite(rows).all(), "Unexpected selected shape")
    nonempty = rows[0, rows[0, :, 4] > 0]
    check(not rows[0, rows[0, :, 4] <= 0].any(), "Unexpected padding")
    anchors = raw[0].T
    for row in nonempty:
        cls = int(row[5])
        check(0 <= cls < 80 and cls == row[5], "Unknown class")
        found = anchors[anchors[:, 4+cls] == row[4], :4]
        check(np.any(np.all(found == row[:4], axis=1)), "Dense view changed coordinates or score")
    return len(nonempty)


class Session:
    def __init__(self, model):
        import cv2
        import onnxruntime as ort
        path = data.weight(model)
        config = ort.SessionOptions()
        config.intra_op_num_threads = 3
        config.inter_op_num_threads = 1
        config.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        config.add_session_config_entry("session.intra_op.allow_spinning", "0")
        cv2.setNumThreads(1)
        cv2.ocl.setUseOpenCL(False)
        self.model = model
        raw = path.read_bytes()
        if model == "scale":
            import onnx
            graph = onnx.load_from_string(raw)
            n = graph.graph.node[401]
            check(n.op_type == "Concat" and list(n.output) == [DENSE], "Different detector graph")
            graph.graph.output.append(onnx.helper.make_tensor_value_info(
                DENSE, onnx.TensorProto.FLOAT, [1, 84, 8400]))
            raw = graph.SerializeToString()
        self.engine = ort.InferenceSession(raw, sess_options=config, providers=["CPUExecutionProvider"])
        x, = self.engine.get_inputs()
        check(x.shape == [1, 3, 640, 640] and self.engine.get_providers() == ["CPUExecutionProvider"],
              "Unexpected model input or device")
        self.name = x.name
        self.checked = 0

    def run(self, image, area):
        blob, trans = prepare(image, area)
        out = self.engine.run(None, {self.name: blob})
        if self.model == "scale":
            selected, raw = out
            self.checked += verify_selected(selected, raw)
        else:
            raw, = out
        h, w = image.shape[:2]
        return raw_proposals(raw, self.model, area, trans, w, h), trans[0]


def iou(a, b):
    x1, y1, x2, y2 = a
    r1, s1, r2, s2 = b
    area = max(0, min(x2, r2)-max(x1, r1))*max(0, min(y2, s2)-max(y1, s1))
    return area/((x2-x1)*(y2-y1)+(r2-r1)*(s2-s1)-area)


def nms(boxes, cap=24):
    """Stable greedy suppression. Stopping at cap cannot change an earlier choice."""
    results = []
    for row in sorted(boxes, key=lambda b: -b[0]):
        if all(iou(row[1:], old[1:]) <= .5 for old in results):
            results.append(row)
            if len(results) == cap:
                break
    return results


def import_core():
    """Load only a reviewed Apache-2.0 file. Enforce its digest again on the bytes executed."""
    from types import ModuleType
    data.inputs("core")
    file = data.WORK/"vendor"/"scalespace.py"
    path = "scahi/fusion/scalespace.py"
    raw = file.read_bytes()
    check(data.digest(raw) == data.plan()["core"]["files"][path]["sha256"], "Source changed")
    unit = ModuleType("_tile_scalespace_cpu")
    unit.__file__ = str(file)
    sys.modules[unit.__name__] = unit
    exec(compile(raw, unit.__file__, "exec"), vars(unit))
    return unit


class Fusion:
    def __init__(self):
        self.core = import_core()
        settings = dict(data.plan()["core"]["parameters"])
        self.nc = settings.pop("nc")
        self.p = self.core.FusionParams(**settings)
        check(self.nc == 1 and self.p.final_nms is False and self.p.iou_cluster == .5,
              "Unexpected fusion defaults")

    def level(self, areas, arrays, gain, whole):
        import numpy as np
        rows = np.concatenate(arrays)
        tiles = np.repeat(np.arange(len(areas)), [len(a) for a in arrays])
        return self.core.CachedLevel(
            key="full" if whole else "parts", xyxy=rows[:, 1:], probs=rows[:, :1],
            std=np.zeros((len(rows), 4)), tile=tiles, tiles=np.array(areas, dtype=np.float64),
            gains=np.array(gain), whole=whole, overlap=.2)

    def combine(self, mode, levels, w, h):
        check(mode in ("F2", "F3"), "Unsupported merger")
        out = self.core.fuse_image(levels, w, h, mode, self.p, nc=self.nc)
        boxes = []
        for x, y, width, height, p, label in out.itertuples(index=False, name=None):
            check(label == 1 and p > 0 and all(map(isfinite, (x, y, width, height, p))),
                  "Invalid fused proposal")
            box = data.clip((x, y, x+width, y+height), w, h)
            if data.valid(box):
                boxes.append([p, *box])
        return sorted(boxes, key=lambda b: -b[0])[:24]


class Detector:
    def __init__(self, model):
        self.session = Session(model)
        self.fusion = Fusion()
        self.inputs = sha256()
        self.raw = sha256()
        self.lists = sha256()
        self.ns = {k: [] for k in ("forwardFull", "forwardTile", "preparePool", *data.MERGES)}
        self.frames = self.count = 0

    def timed(self, name, fn, *args):
        start = perf_counter_ns()
        result = fn(*args)
        self.ns[name].append(perf_counter_ns()-start)
        return result

    def frame(self, bgr, index):
        import numpy as np
        check(index == self.frames*10 and bgr.flags.c_contiguous, "Frame order or layout changed")
        h, w = bgr.shape[:2]
        self.inputs.update(memoryview(bgr))
        areas = views(w, h)
        arrays, gains = [], []
        for j, area in enumerate(areas):
            arr, gain = self.timed("forwardTile" if j else "forwardFull", self.session.run, bgr, area)
            arrays.append(arr)
            gains.append(gain)
            self.raw.update(len(arr).to_bytes(4, "little"))
            self.raw.update(arr.astype("<f8", copy=False).tobytes())
            self.count += len(arr)
        all_boxes = np.concatenate(arrays).tolist()
        n = len(arrays[0])
        output = {"whole": self.timed("whole", nms, all_boxes[:n]),
                  "nms": self.timed("nms", nms, all_boxes)}
        # Motion uses only NMS. Fusion is evaluated at integer seconds.
        if index % 30 == 0:
            output["tiles"] = self.timed("tiles", nms, all_boxes[n:])
            start = perf_counter_ns()
            levels = [self.fusion.level(areas[:1], arrays[:1], gains[:1], True),
                      self.fusion.level(areas[1:], arrays[1:], gains[1:], False)]
            self.ns["preparePool"].append(perf_counter_ns()-start)
            for mode in ("F2", "F3"):
                output[mode] = self.timed(mode, self.fusion.combine, mode, levels, w, h)
        self.lists.update(data.encode(output))
        self.frames += 1
        return output

    def proof(self):
        return dict(frames=self.frames, proposals=self.count, calls=self.frames*5,
                    verified=self.session.checked if self.session.model == "scale" else None,
                    pixels=self.inputs.hexdigest(), raw=self.raw.hexdigest(), ranked=self.lists.hexdigest())
