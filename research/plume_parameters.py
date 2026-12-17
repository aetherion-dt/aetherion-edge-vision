"""Parameter reader for one published YOLO26s artifact, never a general loader.

The expected archive is fixed by its release checksum before any parsing.
We inspect data opcodes with the standard library. Names in the data are
inert strings. No pickle loader, downloaded Python, saved object constructor
or training code is invoked. Only contiguous EMA arrays are returned.
"""
from dataclasses import dataclass
from hashlib import sha256
from io import BytesIO
from math import prod
import pickletools
import re
from zipfile import ZipFile

REVISION = "7aa537cdd47be36d628f8a9b5636caa4d98f0799"
VIEWER = "f3fcb00b6db761c901ba78241332d98bf4dfc5a2d0d59e08efb403a7aaf7e7d1"
SIZE = 100271109
SIZES = {"torch HalfStorage": "<f2", "torch FloatStorage": "<f4", "torch LongStorage": "<i8"}
MARK = object()


def check(result, message="Unexpected checkpoint layout"):
    if not result:
        raise ValueError(message)


@dataclass(frozen=True)
class Name:
    value: str


@dataclass(frozen=True)
class Array:
    storage: tuple
    offset: int
    shape: tuple
    stride: tuple


def record(name, args):
    """Represent only container data and tensor descriptors."""
    check(isinstance(name, Name) and isinstance(args, tuple))
    if name.value in ("collections OrderedDict", "ultralytics.utils IterableSimpleNamespace"):
        check(not args)
        return {}
    if name.value in ("__builtin__ set", "torch Size"):
        check(len(args) == 1)
        return tuple(args[0])
    if name.value == "torch._utils _rebuild_tensor_v2":
        return Array(*args[:4])
    if name.value == "torch._utils _rebuild_parameter":
        check(isinstance(args[0], Array))
        return args[0]
    raise ValueError("Unsupported tensor descriptor")


def describe(data):
    """Read a closed subset of the pinned protocol-2 metadata as plain data."""
    stack, memo = [], {}

    def group():
        start = len(stack)-1
        while start >= 0 and stack[start] is not MARK:
            start -= 1
        check(start >= 0)
        items = stack[start+1:]
        del stack[start:]
        return items

    for op, value, _ in pickletools.genops(data):
        kind = op.name
        check(len(stack) < 4096 and len(memo) < 32000)
        if kind == "PROTO":
            check(value == 2)
        elif kind in ("BINPUT", "LONG_BINPUT"):
            check(value not in memo)
            memo[value] = stack[-1]
        elif kind in ("BINGET", "LONG_BINGET"):
            stack.append(memo[value])
        elif kind == "MARK":
            stack.append(MARK)
        elif kind in ("BININT", "BININT1", "BININT2", "BINFLOAT", "BINUNICODE"):
            stack.append(value)
        elif kind in ("EMPTY_LIST", "EMPTY_TUPLE", "EMPTY_DICT", "NEWTRUE", "NEWFALSE", "NONE"):
            stack.append({"EMPTY_LIST": [], "EMPTY_TUPLE": (), "EMPTY_DICT": {},
                          "NEWTRUE": True, "NEWFALSE": False, "NONE": None}[kind])
        elif kind == "GLOBAL":
            stack.append(Name(value))
        elif kind == "BINPERSID":
            item = stack[-1]
            check(len(item) == 5 and item[0] == "storage" and item[1].value in SIZES)
        elif kind == "NEWOBJ":
            args, symbol = stack.pop(), stack.pop()
            check(args == () and isinstance(symbol, Name))
            stack.append({})
        elif kind == "BUILD":
            attrs = stack.pop()
            check(type(stack[-1]) is dict and type(attrs) is dict)
            stack[-1].update(attrs)
        elif kind == "REDUCE":
            args, symbol = stack.pop(), stack.pop()
            stack.append(record(symbol, args))
        elif kind in ("TUPLE1", "TUPLE2", "TUPLE3"):
            n = int(kind[-1])
            stack[-n:] = [tuple(stack[-n:])]
        elif kind == "TUPLE":
            stack.append(tuple(group()))
        elif kind == "SETITEM":
            item, key = stack.pop(), stack.pop()
            stack[-1][key] = item
        elif kind == "SETITEMS":
            items = group()
            check(len(items) % 2 == 0)
            stack[-1].update(zip(items[::2], items[1::2]))
        elif kind == "APPEND":
            item = stack.pop()
            stack[-1].append(item)
        elif kind == "APPENDS":
            items = group()
            stack[-1].extend(items)
        elif kind == "STOP":
            check(len(stack) == 1 and type(stack[0]) is dict)
            return stack.pop()
        else:
            raise ValueError("Unsupported checkpoint metadata")
    raise ValueError("Truncated tensor metadata")


def layers(module, prefix="", depth=0):
    check(depth < 32)
    for field in ("_parameters", "_buffers"):
        for name, item in module[field].items():
            if item is not None:
                check(isinstance(item, Array))
                yield prefix+name, item
    for name, child in module["_modules"].items():
        if child is not None:
            yield from layers(child, prefix+name+".", depth+1)


def verified(path):
    check(path.resolve() == path.absolute() and path.is_file() and path.stat().st_size == SIZE,
          "Supply the exact release file")
    raw = path.read_bytes()
    check(sha256(raw).hexdigest() == VIEWER, "Unexpected release digest")
    return BytesIO(raw)


def load(path, architecture=None):
    import numpy as np
    result = {}
    with ZipFile(verified(path)) as archive:
        check(len(archive.namelist()) == len(set(archive.namelist())) == 1816)
        check(sum(f.file_size for f in archive.infolist()) == 99928794)
        check(archive.read("archive/byteorder") == b"little")
        root = describe(archive.read("archive/data.pkl"))
        model = root["ema"]
        check(root["model"] is None and model["names"] == {0: "flame", 1: "smoke"},
              "Check the head labels before use")
        check(root["version"] == "8.4.226" and root["train_args"]["imgsz"] == 928)
        if architecture is not None:
            # Two serialized Upsample arguments store None as text.
            config = model["yaml"]
            for row in config["head"]:
                if row[2] == "nn.Upsample" and row[3][0] == "None":
                    row[3][0] = None
            check(config == architecture, "Check installed and published architectures")
        for name, item in layers(model):
            check(re.fullmatch(r"model\.[A-Za-z0-9._]+", name) and name not in result)
            _, tag, key, _, count = item.storage
            shape, stride = item.shape, item.stride
            check(re.fullmatch(r"[0-9]+", key) and item.offset == 0 and
                  len(stride) == len(shape) <= 4 and prod(shape) == count and
                  all(type(n) is int and 0 < n <= 65536 for n in shape))
            check(all(step == prod(shape[axis+1:]) or shape[axis] == 1
                      for axis, step in enumerate(stride)), "Non-contiguous tensor")
            raw = archive.read("archive/data/"+key)
            a = np.frombuffer(raw, dtype=SIZES[tag.value]).reshape(shape)
            check(np.isfinite(a).all(), "Invalid parameters")
            result[name] = a.copy()
    return result
