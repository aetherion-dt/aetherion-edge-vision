"""Verify the separate development-only worksite examples offline.

The earlier 40-excerpt ledger is an input to published timing and video
studies. Its historical snapshot must not change when new examples arrive.
"""
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "media/focus-sources.json"
PIN = "703accd70551b0ca61cc7a33ec5e9c33456c29c2a30d02d141d02785d8452490"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def manifest():
    raw = MANIFEST.read_bytes()
    check(sha256(raw).hexdigest() == PIN, "Review changes to the worksite source ledger")
    return json.loads(raw)


def verify(data):
    check(data["schema"] == 1 and data["newHoldoutCount"] == 0, "Never reserve public examples")
    items = data["sources"]
    check([r["key"] for r in items] == ["road", "bridge", "crew"], "Missing example")
    full, legacy, files = set(), set(), set()
    for row in items + data["alsoViewed"]:
        for col, chars, known in [("originSHA256", 64, full), ("originSHA1", 40, legacy)]:
            check(re.fullmatch("[a-f0-9]{%d}" % chars, row[col]) and row[col] not in known,
                  "Invalid or duplicate original")
            known.add(row[col])
    for item in items:
        check(item["seen"] and item["split"] == "development", "Prior exposure")
        check(item["credit"] and item["source"].startswith("https://commons.wikimedia.org/wiki/File:")
              and item["revision"] and item["fileVersion"], "Credit or revision missing")
        version = "3.0" if item["seconds"] else "2.0"
        check(item["license"] == "CC BY "+version and
              item["terms"] == "https://creativecommons.org/licenses/by/"+version+"/",
              "Check the reviewed grant")
        for key, hashkey in (("path", "sha256"), ("thumbnail", "thumbnailSHA256")):
            path = ROOT / item[key]
            check(path.resolve() == path and path.parent == ROOT/"media/focus" and
                  path.suffix in (".jpg", ".mp4") and path not in files, "Unexpected asset")
            check(sha256(path.read_bytes()).hexdigest() == item[hashkey] and
                  item[hashkey] not in full, "Corrupt or duplicated public example")
            files.add(path)
            full.add(item[hashkey])
    check({p for p in (ROOT/"media/focus").iterdir() if not p.name.startswith(".")} == files,
          "Unregistered worksite example")
    return full, legacy


if __name__ == "__main__":
    hashes, _ = verify(manifest())
    print(len(hashes), "originals and derivatives excluded. No new holdout.")
