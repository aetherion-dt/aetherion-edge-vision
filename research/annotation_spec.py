"""Canonical private scene labels. No media, user accounts or network."""
from hashlib import sha256
from pathlib import Path
from fractions import Fraction
from statistics import median

if __package__:
    from . import field_intake as intake
else:
    import field_intake as intake

check = intake.require
POLICY = Path(__file__).with_name("annotation-policy.json")
RULE = "a3a1bc633b26fc1fb1bc389904c845eac9fc5c25b76150c704e971127777999b"
FIELDS = ("kind", "fromMS", "toMS", "certainty", "visibility", "heightPX", "measureMS",
          "impactMS", "floorInMS", "floorOutMS", "leftOpen", "rightOpen")
TASK = ("schema", "mode", "policy", "ticket", "begin", "end", "width", "height",
        "timeline", "bytes", "chunks", "block", "mime")
RETURN = ("schema", "mode", "policy", "ticket", "events", "checkedAll", "blinded",
          "empty", "borderline")


def policy():
    check(sha256(POLICY.read_bytes()).hexdigest() == RULE, "Changed annotation protocol")
    return intake.read(POLICY)


def grid(meta, begin, end):
    """Source milliseconds. PTS order, bounded reordering, no invented frame rate."""
    stream, = meta["streams"]
    packets = meta["packets"]
    check(stream.get("start_pts") == 0 and all(
          item.get("rotation", 0) == 0 for item in stream.get("side_data_list", [])),
          "Manually reconcile the source origin and orientation first")
    check(type(begin) is int and type(end) is int and 0 <= begin < end < 2**53,
          "Invalid registered interval")
    check(2 <= len(packets) and all(
          type(p.get("pts")) is int and type(p.get("dts")) is int and
          p.get("flags") in ("K__", "___") for p in packets), "Invalid presentation clock")
    check(all(a["dts"] < b["dts"] for a, b in zip(packets, packets[1:])),
          "Non-increasing decode clock")
    order = sorted(range(len(packets)), key=lambda i: packets[i]["pts"])
    check(max(abs(i-j) for j, i in enumerate(order)) <= 8, "Review packet displacement")
    unit = Fraction(stream["time_base"])*1000
    pts = [packets[j]["pts"]*unit for j in order]
    delta = [b-a for a, b in zip(pts, pts[1:])]
    check(0 < unit < 1000 and pts[0] == 0 and min(delta) >= 1 and
          max(delta) <= min(2*median(delta), 250), "Check recording gaps")
    duration = stream.get("duration")
    if duration not in (None, "", "N/A"):
        limit = Fraction(duration)*1000
        check(0 <= limit-pts[-1] <= min(2*median(delta), 250), "Check the last frame")
    else:
        # This agrees with the conservative end of a WebM duration fallback.
        limit = pts[-1]
    check(end <= limit, "Cannot verify the last frame")
    # Half-up for positive clocks. Retain both registered edges even for cuts
    # within a displayed frame, without moving the source timestamps.
    boundaries = [begin]+[t for p in pts if begin < (t := int(p+Fraction(1, 2))) < end]+[end]
    return boundaries


def pack(times):
    """Run-length encoding of positive inter-frame intervals in milliseconds."""
    check(len(times) >= 2, "Empty clip clock")
    result = []
    for l, r in zip(times, times[1:]):
        step = r-l
        check(type(step) is int and 0 < step <= 250, "Invalid review interval")
        if result and result[-1][0] == step:
            result[-1][1] += 1
        else:
            result.append([step, 1])
    return result


def unpack(task):
    times = [task["begin"]]
    for step, count in task["timeline"]:
        check(type(step) is type(count) is int and 0 < step <= 250 and
              0 < count and times[-1]+step*count <= task["end"], "Unexpected time range")
        start = times[-1]
        times.extend(start+step*i for i in range(1, count+1))
    check(times[-1] == task["end"] and len(times) > 1, "Incomplete interval")
    return times


def canonical_events(task, rows):
    config = policy()
    check(isinstance(rows, list), "Missing scene labels")
    permitted = set(unpack(task))
    first, last = task["begin"], task["end"]
    previous = {}
    for r in rows:
        check(intake.exact(r, FIELDS), "Unexpected annotation field")
        check(type(r["kind"]) is str and type(r["fromMS"]) is type(r["toMS"]) is int,
              "Unknown category or interval")
    ordered = sorted(rows, key=lambda r: (r["fromMS"], r["toMS"], r["kind"]))
    for r in ordered:
        a, b, kind = r["fromMS"], r["toMS"], r["kind"]
        check(kind in config["targets"]+config["context"] and type(a) is type(b) is int
              and a in permitted and b in permitted and a < b, "Unknown category or interval")
        check(previous.get(kind, first) <= a, "Overlapping labels for one scene category")
        previous[kind] = b
        check(r["certainty"] in config["certainty"] and r["visibility"] in config["visibility"]
              and not (r["visibility"] == "blocked" and r["certainty"] == "observed"),
              "A fully hidden event cannot be confirmed")
        left, right = r["leftOpen"], r["rightOpen"]
        check(type(left) is type(right) is bool and (not left or a == first)
              and (not right or b == last), "Invalid censoring flag")
        size, at = r["heightPX"], r["measureMS"]
        check((size is None and at is None) or
              (type(size) is type(at) is int and 0 < size <= task["height"] and
               at in permitted and a <= at < b), "Check pixel measurement and time")
        contact, down, up = r["impactMS"], r["floorInMS"], r["floorOutMS"]
        check(all(t is None or (kind == "fall" and type(t) is int and t in permitted)
                  for t in (contact, down, up)), "Invalid optional fall time")
        check((contact is None or a <= contact < b) and
              (down is None or (a <= down < last and (contact is None or contact <= down))) and
              (up is None or (down is not None and down < up <= last)),
              "Fall times out of order")
    return ordered


def validate(task, reply):
    """Validate before comparing. Reviewer identity and entry order are outside the label hash."""
    config = policy()
    check(intake.exact(task, TASK) and type(task["schema"]) is int and task["schema"] == 1
          and task["mode"] == "private" and task["policy"] == RULE
          and intake.matches(task["ticket"], intake.DIGEST), "Not a private assignment")
    check(intake.exact(reply, RETURN) and type(reply["schema"]) is int and
          all(task[k] == reply[k] for k in ("schema", "mode", "policy", "ticket")),
          "Wrong review form or assignment")
    check(reply["checkedAll"] is True and reply["blinded"] is True and
          type(reply["empty"]) is type(reply["borderline"]) is bool,
          "Missing independent review declarations")
    rows = canonical_events(task, reply["events"])
    check(reply["empty"] == (not rows), "An empty interval needs an explicit declaration")
    uncertain = any(r["certainty"] == "unclear" for r in rows)
    borderline = reply["borderline"] or uncertain
    event_free = not borderline and not any(r["kind"] in config["targets"] for r in rows)
    payload = dict(policy=RULE, begin=task["begin"], end=task["end"], events=rows,
                   borderline=borderline)
    return dict(labels=intake.digest(payload), blinded=True,
                eventFree=event_free, borderline=borderline), payload
