"""Parse numeric records as data, without importing or invoking objects named in the archive."""

import math
import pickletools

import numpy as np


def decode(p):
    if len(p) > 2_000_000:
        raise ValueError("Numeric file is too large")
    vals = []
    marks = []
    memo = []

    def cut(n):
        a = vals[n:]
        del vals[n:]
        return a

    for op, arg, _ in pickletools.genops(p):
        if len(vals) > 50000 or len(marks) > 32 or len(memo) > 50000:
            raise ValueError("Too many fields")
        k = op.name
        if k in ("PROTO", "FRAME"):
            continue
        elif k == "MEMOIZE":
            memo.append(vals[-1])
        elif k == "MARK":
            marks.append(len(vals))
        elif k == "EMPTY_DICT":
            vals.append({})
        elif k == "EMPTY_LIST":
            vals.append([])
        elif k in (
            "SHORT_BINUNICODE",
            "BINUNICODE",
            "BININT",
            "BININT1",
            "BININT2",
            "BINFLOAT",
            "SHORT_BINBYTES",
            "BINBYTES",
        ):
            vals.append(arg)
        elif k in ("BINGET", "LONG_BINGET"):
            vals.append(memo[arg])
        elif k in ("NONE", "NEWTRUE", "NEWFALSE"):
            vals.append(None if k == "NONE" else k == "NEWTRUE")
        elif k.startswith("TUPLE"):
            vals.append(
                tuple(cut(marks.pop() if k == "TUPLE" else len(vals) - int(k[-1])))
            )
        elif k == "SETITEM":
            v = vals.pop()
            key = vals.pop()
            vals[-1][key] = v
        elif k == "SETITEMS":
            v = cut(marks.pop())
            vals[-1].update(zip(v[::2], v[1::2], strict=True))
        elif k == "APPEND":
            v = vals.pop()
            vals[-1].append(v)
        elif k == "APPENDS":
            v = cut(marks.pop())
            vals[-1].extend(v)
        elif k == "STACK_GLOBAL":
            name = vals.pop()
            module = vals.pop()
            if (module, name) not in {
                ("numpy", "ndarray"),
                ("numpy", "dtype"),
                ("numpy._core.multiarray", "_reconstruct"),
            }:
                raise ValueError((module, name))
            vals.append(name)
        elif k == "REDUCE":
            args = vals.pop()
            name = vals.pop()
            if name == "dtype" and args[0] == "f8":
                vals.append("f8")
            elif name == "_reconstruct" and args[0] == "ndarray":
                vals.append("array")
            else:
                raise ValueError(name)
        elif k == "BUILD":
            obj = vals.pop()
            t = vals.pop()
            if t == "f8" and obj[1] == "<":
                vals.append(t)
            elif t == "array":
                _, dims, form, fortran, data = obj
                if (
                    form != "f8"
                    or len(dims) > 3
                    or not isinstance(data, bytes)
                    or math.prod(dims) * 8 != len(data)
                ):
                    raise ValueError
                vals.append(
                    np.frombuffer(data, "<f8").reshape(
                        dims, order="F" if fortran else "C"
                    )
                )
            else:
                raise ValueError
        elif k == "STOP" and len(vals) == 1 and not marks:
            return vals[0]
        else:
            raise ValueError(k)
    raise ValueError
