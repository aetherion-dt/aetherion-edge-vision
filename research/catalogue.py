"""Index source files only. No video fetch."""

from urllib.request import urlopen
from urllib.parse import quote
import csv, json, re
from pathlib import Path

repo = "ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos"
rev = "d3edb5d8d5c1d047270c11139396796469d08fbc"


def read(url):
    with urlopen(url, timeout=40) as r:
        return r.read().decode("utf-8-sig")


tree = json.loads(
    read(f"https://api.github.com/repos/{repo}/git/trees/{rev}?recursive=1")
)
items = []
for file in tree["tree"]:
    path = file["path"]
    if not path.endswith(".csv"):
        continue
    for row in list(
        csv.reader(
            read(
                f"https://raw.githubusercontent.com/{repo}/{rev}/" + quote(path)
            ).splitlines()
        )
    )[1:]:
        if not row:
            continue
        key = path[:-4] + "/" + row[0].strip()
        obj = next((i for i in tree["tree"] if i["path"].lower() == key.lower()), None)
        if not obj:
            continue
        words = " ".join(row[2:]).lower()
        tags = [
            t
            for t, p in [
                ("chair", "chair"),
                ("bed", "bed"),
                ("sit", "sit"),
                ("walk", "walk"),
                ("pick", "pick|object"),
                ("stand", "stand"),
                ("back", "backward"),
                ("forward", "forward"),
                ("side", "side"),
            ]
            if re.search(p, words)
        ]
        items.append(dict(path=obj["path"], sha=obj["sha"], tags=tags))
assert len(set(i["path"] for i in items)) == 160, len(items)
Path("outputs/catalogue.json").write_text(
    json.dumps(dict(repo=repo, rev=rev, items=items), indent=1) + "\n"
)
