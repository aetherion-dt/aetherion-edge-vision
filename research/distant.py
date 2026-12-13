"""New COCO 2017 validation slice for small people. No photographs in git."""

from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict
import json
from compare_data import dataset, CACHE, photo


def distant():
    seen = {i["id"] for i, _ in dataset()}
    raw = json.loads((CACHE / "val.json").read_bytes())
    people = defaultdict(list)
    for a in raw["annotations"]:
        if a["category_id"] == 1:
            people[a["image_id"]].append(a)
    pos, neg = [], []
    for i in sorted(raw["images"], key=lambda x: x["id"], reverse=True):
        if i["id"] in seen:
            continue
        anns = people[i["id"]]
        if any(a["iscrowd"] for a in anns):
            continue
        if not anns:
            neg.append((i, anns))
        elif len(anns) >= 2 and any(a["bbox"][2] * a["bbox"][3] < 1024 for a in anns):
            pos.append((i, anns))
    assert len(pos) >= 80 and len(neg) >= 20
    return pos[:80] + neg[:20]


if __name__ == "__main__":
    entries = distant()
    print(len(entries), sum(len(anns) for _, anns in entries), flush=True)
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(photo, entries))
