"""Offline aggregate for the local database owner. No source, notes, IDs or images."""

import argparse, json, sqlite3, time, statistics
from pathlib import Path


def report(path, until, days=7):
    start = until - days * 86400
    db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        rows = db.execute(
            """SELECT e.channel,e.label,e.time,
            (SELECT decision FROM edits WHERE event_id=e.id AND edited<=? ORDER BY revision DESC LIMIT 1),
            (SELECT min(edited) FROM edits WHERE event_id=e.id AND edited<=? AND decision!='pending')
            FROM events e WHERE time>=? AND time<? AND label IN ('fire','fall','NO-Hardhat')""",
            (until, until, start, until),
        ).fetchall()
    finally:
        db.close()
    groups = {}
    for channel, label, stamp, decision, first in rows:
        key = f"{channel}/{label}"
        group = groups.setdefault(
            key,
            dict(
                events=0,
                confirmed=0,
                false=0,
                uncertain=0,
                missed=0,
                pending=0,
                wait=[],
            ),
        )
        group["events"] += 1
        group[decision or "pending"] += 1
        if first is not None and first >= stamp:
            group["wait"].append(first - stamp)
    for group in groups.values():
        wait = group.pop("wait")
        group["medianFirstReviewWaitSeconds"] = (
            statistics.median(wait) if wait else None
        )
    return dict(start=start, end=until, groups=groups)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("db", type=Path)
    p.add_argument("--days", type=int, default=7, choices=range(1, 366))
    args = p.parse_args()
    print(json.dumps(report(args.db, time.time(), args.days), indent=2))
