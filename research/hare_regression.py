"""Optional regression using existing private work/six and work/cauca5 pose arrays."""
from collections import Counter
import json
import re
from pathlib import Path
import subprocess
from hare_measure import state, trajectory, serial
import hare_sample as h


def load(path):
    return json.loads(path.read_bytes())


def replay():
    h.check_files()
    work = h.ROOT / "work"
    y = load(h.ROOT / "outputs/temporal-trial.json")
    inventory = {a: (n, k) for a, n, k in y["inventory"]}
    seen = []
    for item in load(h.ROOT / "outputs/catalogue.json")["items"]:
        who, activity, num = re.fullmatch(r"Subject (\d)/(ADL|Fall)/(\d+)\.mp4",
                                          item["path"]).groups()
        row = load(work / "six" / f"{who}-{activity}-{num}.json")
        h.require(inventory[row["sha256"]] == (len(row["samples"]), row["label"]), "inventory")
        if int(who) == 4:
            seen.append(dict(row, number=int(num)))
    other = []
    for clip in load(h.HERE / "cauca5.json"):
        raw = load(work / "cauca5" / (clip["sha256"] + ".json"))
        h.require(raw["label"] == int(clip["action"].startswith("Fall ")), "external class")
        other.append(dict(raw, action=clip["action"]))
    groups = dict(s4=seen, extension=[r for r in seen if r["number"] > 12], external=other,
                  four=[r for r in other if r["action"] in
                        ("Fall backwards", "Sit down", "Kneel", "Pick up object")])
    expected = {"flag": ("fp", "tp"), "clear": ("tn", "fn"), "hold": ("holdNeg", "holdPos")}
    n = 0
    for name, rows in groups.items():
        for target in y["results"][name]:
            batch = [dict(samples=r["samples"], step=target["step"], mask=target["mask"])
                     for r in rows]
            encoded = subprocess.check_output(["node", str(h.HERE / "hare_rules.cjs")],
                                              input=serial(batch))
            predictions = json.loads(encoded)
            h.require(len(batch) == len(predictions), "missing clip")
            for qty in ("total", "usable"):
                h.require(sum(p[qty] for p in predictions) == target[qty], "coverage")
            for args, pred in zip(batch, predictions):
                pred["trajectory"] = trajectory(**args, head=y["trajectoryModel"])
            for method in ("instant", "temporal", "trajectory"):
                counts = Counter(expected[state(p[method])][int(row["label"])]
                                 for p, row in zip(predictions, rows))
                h.require(counts == Counter(target[method]), "decision mismatch")
                n += 1
    print(len(seen) + len(other), "evaluation clips,", n, "published tables matched")


if __name__ == "__main__":
    replay()
