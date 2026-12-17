"""Audit the loss study offline. No weights, pose cache or media required."""
import json

if __package__:
    from . import loss_protocol as plan
else:
    import loss_protocol as plan

ROOT, check = plan.ROOT, plan.check
TARGET = "5b41781ea473d6ad12fbcb5c55893df348cf8c73abdd86c3eea837e9c644e31f"
DEMOS = "cab4ff7b06f5f9036d815e2381c8dc9efed6bc7ca2b8d3ef68bbb8de3f8ee820"


def ratio(a, b):
    return round(a/b, 6) if b else None


def check_pair(p, a, b, n):
    check(p["both"]+p["lost"] == a and p["both"]+p["gained"] == b and
          p["neither"]+a+p["gained"] == n, "Paired outcomes disagree")
    if "earlier" in p:
        check(p["earlier"]+p["later"] <= p["both"] and
              ((p["medianMS"] is None) == (p["both"] == 0)) and
              ((p["p90MS"] is None) == (p["both"] == 0)), "Unpaired delay")


def clips(row):
    check(0 <= row["usable"] <= row["sampled"] <= 5006, "Invalid action sample count")
    results = row["methods"]
    for method in plan.METHODS:
        m = results[method]
        mat = m["matrix"]
        expected = [50, 10, 10, 10, 20]
        check([sum(r) for r in mat] == expected and all(len(r) == 6 for r in mat)
              and all(type(v) is int and v >= 0 for r in mat for v in r), "Invalid action matrix")
        hit = [a[i] for i, a in enumerate(mat)]
        rec = [v/n for v, n in zip(hit, expected)]
        check(m["focusRecall"] == round(sum(rec[:4])/4, 6) and m["correct"] == sum(hit) and
              m["held"] == sum(r[-1] for r in mat) == row["underMinimum"]+m["marginHolds"] and
              m["correct"]+m["held"]+m["wrong"] == 100, "Action counts disagree")
        for i, label in enumerate(plan.LABELS):
            pos = sum(r[i] for r in mat)
            check(m["metrics"][i] == dict(label=label, support=expected[i], correct=hit[i],
                  called=pos, recall=ratio(hit[i], expected[i]), precision=ratio(hit[i], pos)),
                  "Class metrics disagree")
    check_pair(row["paired"], *(results[k]["correct"] for k in plan.METHODS), 100)


def outcome(s, media):
    n, d, poses = (media[k] for k in ("nominal", "delivered", "usable"))
    check(0 <= poses <= d <= n == 5411 and media["dailyMS"] == 638000 and s["sampled"] == d,
          "Time budget changed")
    check(s["clips"] == 126 and s["negatives"] == 65 and s["events"] == 61 and
          s["events"] == s["tp"]+s["fn"] and s["predictions"] == s["tp"]+s["fp"] and
          s["noAlarm"]+s["lowOverlap"] == s["fn"] and s["dailyWithAlarm"] <= 65 and
          s["dailyWithAlarm"] <= s["dailyAlarms"] <= s["fp"], "Bad event counts")
    check(s["precision"] == ratio(s["tp"], s["predictions"]) and
          s["recall"] == ratio(s["tp"], 61) and
          s["holds"]["missing"] == d-poses and sum(s["holds"].values()) == s["held"] and
          s["holdRate"] == ratio(s["held"], d) and s["unsampled"] <= s["noDecision"] and
          s["dailyPerReplayHour"] == ratio(s["dailyAlarms"]*3600000, media["dailyMS"]),
          "Invalid rate or hold denominator")
    gates = s["outcome"]
    check(list(gates) == list(plan.GATES) and sum(gates.values()) == 61 and
          gates["matched"] == s["tp"] and min(gates.values()) >= 0, "Incorrect ceiling accounting")
    check((s["tp"] == 0) == (s["delayMS"]["median"] is None), "Missing delay")


def events(e):
    for name in plan.METHODS:
        m = e["methods"][name]
        check(sum(m["first"].values()) == 61 and
              m["first"]["withinSecond"] <= m["anyInFirstSecond"] <= 61, "Onsets disagree")
        layers = []
        for q in ("1", "3", "5"):
            s = m["byThreshold"][q]
            outcome(s, e)
            losses = list(s["outcome"].values())
            layers.append([sum(losses[:z]) for z in range(1, len(losses))])
        check(all(a <= b <= c for a, b, c in zip(*layers, strict=True)), "Threshold nesting")
    for q in ("1", "3", "5"):
        a, b = [e["methods"][m]["byThreshold"][q] for m in plan.METHODS]
        check([a["outcome"][k] for k in plan.GATES[:3]] ==
              [b["outcome"][k] for k in plan.GATES[:3]], "Inputs disagree")
        check_pair(e["paired"][q], a["tp"], b["tp"], 61)


def contrast(mask, k, m, q):
    summary = mask["pairedToEven"][str(k)][m][q]
    ph = summary["phases"]
    check(len(ph) == 8, "Missing offset")
    def get(run, j):
        row = mask["byRun"][str(run)][j % plan.period(run)]
        return row["events"]["methods"][m]["byThreshold"][q]["tp"]
    for j, row in enumerate(ph):
        check_pair(row, get(1, j), get(k, j), 61)
        check(row == ph[j % plan.period(k)], "Phase alias changed")
    changes = [r["gained"]-r["lost"] for r in ph]
    check((summary["minimum"], summary["maximum"], summary["change"]) ==
          (min(changes), max(changes), sum(changes)/len(changes)), "Offset mean or range")
    check(summary["changedClips"] == summary["everGained"]+summary["everLost"]
          - summary["bothDirections"] <= 61, "Repeated clips counted as independent")
    for key, counter in (("everGained", "gained"), ("everLost", "lost")):
        check(max(p[counter] for p in ph) <= summary[key] <= sum(p[counter] for p in ph),
              "Distinct clip bounds")


def verify_study(report):
    check(report["plan"] == plan.PIN and set(report["results"]) == set(plan.MASKS) and
          list(report["classes"]) == list(plan.LABELS) and report["stepMS"] == plan.STEP,
          "Study definition changed")
    rates = ([], [])
    baseline = json.loads((ROOT/"outputs/alert-study.json").read_bytes())["results"]
    classes = json.loads((ROOT/"outputs/action-study.json").read_bytes())["results"]
    for key, mask in report["results"].items():
        before = "full" if key == "clear" else "lower"
        for k in plan.RUNS:
            rows = mask["byRun"][str(k)]
            check(len(rows) == plan.period(k), "Missing schedule")
            for row in rows:
                a, b = row["clips"], row["events"]
                clips(a)
                events(b)
                if k:
                    rates[0].append(a["sampled"])
                    rates[1].append(b["delivered"])
                else:
                    for m in plan.METHODS:
                        check(a["methods"][m] == classes["cauca"]["conditions"][before]["methods"][m],
                              "Action control changed")
                        for q in plan.LIMITS:
                            old = baseline[before][str(q/10)][m]
                            latest = b["methods"][m]["byThreshold"][str(q)]
                            check(old == {v: latest[v] for v in old}, "Alarm control changed")
            if k in (2, 4):
                for m in plan.METHODS:
                    for q in plan.LIMITS:
                        contrast(mask, k, m, str(q))
        for field in ["clips", "events"]:
            means = [sum(r[field]["usable"] for r in mask["byRun"][str(k)])/plan.period(k)
                     for k in (1, 2, 4)]
            check(len(set(means)) == 1, "Different exposure across phases")
    check(set(rates[0]) == {2766} and set(rates[1]) == {3051}, "Unequal observation budget")


def verify_examples(examples):
    prev = ROOT/"outputs/alert-playback.json"
    old = json.loads(prev.read_bytes())
    check(examples["prior"] == plan.digest(prev) and examples["plan"] == plan.PIN and
          set(old["clips"]) == set(examples["clips"]), "Unexpected public examples")
    total = 0
    for key, rows in examples["clips"].items():
        clip = old["clips"][key]
        check(set(rows) == set(plan.MASKS), "Missing display condition")
        for mask, bank in rows.items():
            prior = clip["conditions"]["full" if mask == "clear" else "lower"]
            n = (clip["frames"]+3)//4
            check(set(bank) == set(map(str, plan.RUNS)), "Unexpected schedule")
            for k in plan.RUNS:
                sample = bank[str(k)]
                check(len(sample) == plan.period(k), "Missing playback phase")
                for phase, methods in enumerate(sample):
                    kept = plan.schedule(n, k, phase)
                    check(set(methods) == set(plan.METHODS), "Unexpected decision stream")
                    for m, codes in methods.items():
                        base = prior[m]["decisions"]
                        check(len(codes) == n and set(codes) <= set("FDUX-"), "Bad decision")
                        for j, (c, b) in enumerate(zip(codes, base, strict=True)):
                            check((c != "-") == kept[j], "Missing sample mismatch")
                            if kept[j]:
                                check((c == "X") == (b == "X") and
                                      (m == "trend" and k or c == b), "Frame control mismatch")
                    total += 1
    return total


def verify():
    plan.plan()
    rows = []
    for file, pin, scripts in (("study", TARGET, "files"), ("examples", DEMOS, "scripts")):
        path = ROOT/"outputs"/("loss-"+file+".json")
        check(plan.digest(path) == pin, "Report checksum mismatch")
        doc = json.loads(path.read_bytes())
        check(plan.encode(doc) == path.read_bytes(), "Noncanonical encoding")
        for name, h in doc[scripts].items():
            check(plan.digest(ROOT/"research"/name) == h, "Implementation hash changed")
        rows.append(doc)
    verify_study(rows[0])
    count = verify_examples(rows[1])
    check(count == 180, "Missing replay combinations")
    return rows


if __name__ == "__main__":
    verify()
    print("30 study settings, 180 replay settings and 3 overlap thresholds reconciled.")
