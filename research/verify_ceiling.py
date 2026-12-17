"""Verify public-only examples and compute a cross-language table without models or network."""
import argparse
import json
from itertools import product

if __package__:
    from . import ceiling_examples as example, ceiling_pixels as pixels
else:
    import ceiling_examples as example
    import ceiling_pixels as pixels

src, rules, core = example.src, example.rules, example.core


def table():
    spec = pixels.pixel_plan()
    media = example.examples.media
    sources = media.manifest()
    media.verify(sources)
    obj = json.loads(example.DEST.read_bytes(), object_pairs_hook=src.unique)
    src.check(obj["plan"] == src.PIN and obj["sources"] == media.PIN
              and obj["generator"] == src.digest(src.PLAN.with_name("ceiling_examples.py"))
              and obj["earlier"] == src.digest(example.examples.DEST)
              and obj["code"] == example.run.code(), "Example dependencies differ")
    earlier = json.loads(example.examples.DEST.read_bytes())["examples"]
    entries = obj["examples"]
    src.check(set(entries) == set(spec["scenes"]), "Wrong scene set")
    for sample, frames in entries.items():
        src.check(len(frames) == spec["scenes"][sample], "Wrong scene length")
        for k, q in enumerate(frames):
            ref = earlier[sample][k]
            src.check(set(q) == {"width", "height", "slots", "overflow", "areas", "models"}
                      and all(q[z] == ref[z] for z in ("width", "height", "slots", "overflow"))
                      and len(q["areas"]) == len(q["slots"]) <= 4, "Wrong crop reference")
            for reason, area in q["areas"]:
                src.check(reason in rules.REASONS and ((area is None and reason != "usable") or
                          (reason == "usable" and set(area) == {"axis", "upright"}
                           and all(len(x) == 3 and x[2] >= 8 for x in area.values()))), "Wrong region")
            for model, view, rule in product(example.old.METHODS, core.VIEWS, rules.RULES):
                obs = q["models"][model][view]
                rows, counts = rules.assign(q["slots"], q["areas"], rule, obs)
                if rule == "band":
                    before = ref["models"][model][view]
                    src.check(src.encode(rows) == src.encode(before["evidence"])
                              and counts["outside"]+counts["owner"] == before["outside"]
                              and counts["ambiguous"] == before["ambiguous"], "Earlier result changed")
                hits = [[None if not r else r[0] for r in cells] for cells in rows]
                states = [core.STATES[core.state(cells)] for cells in rows]
                yield [sample, k, model, view, rule, counts, states, hits]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--table", action="store_true")
    rows = list(table())
    src.check(len(rows) == 672, "Wrong comparison count")
    if parser.parse_args().table:
        print(json.dumps(rows, allow_nan=False, separators=(",", ":")))
    else:
        print("All", len(rows), "association outcomes checked against the frozen public examples.")


if __name__ == "__main__":
    main()
