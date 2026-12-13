"""Local metadata journal. Media paths and frame data are never accepted."""
import hashlib
import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from time import time

DECISIONS = ("pending", "confirmed", "false", "uncertain", "missed")
RULE = "edge-1"


def digest(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


class Journal:
    def __init__(self, path):
        self.path = Path(path)
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        with self.db() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS events(
                  id TEXT PRIMARY KEY, channel INTEGER, label TEXT,
                  source_kind TEXT, model TEXT, rule TEXT, received REAL,
                  time REAL, start_s REAL, end_s REAL, reason TEXT,
                  decision TEXT DEFAULT 'pending', note TEXT DEFAULT '',
                  revision INTEGER DEFAULT 0);
                CREATE INDEX IF NOT EXISTS by_time ON events(time DESC);
                CREATE TABLE IF NOT EXISTS edits(
                  event_id TEXT, revision INTEGER, decision TEXT, note TEXT,
                  edited REAL, PRIMARY KEY(event_id,revision));
            """)

    @contextmanager
    def db(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def begin(self, source_key, kind, channel, label, frame, stamp, received, model, reason=""):
        key = json.dumps([source_key, channel, label, frame, model, RULE])
        uid = hashlib.sha256(key.encode()).hexdigest()
        with self.db() as db:
            db.execute("""INSERT OR IGNORE INTO events
                (id,channel,label,source_kind,model,rule,received,time,start_s,end_s,reason)
                VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
                (uid, channel, label, kind, model, RULE, received, time(), stamp, stamp, reason))
        return uid

    def finish(self, uid, stamp):
        with self.db() as db:
            db.execute("UPDATE events SET end_s=max(end_s,?) WHERE id=?", (stamp, uid))

    def review(self, uid, revision, decision, note, actor=None):
        if (decision not in DECISIONS or type(revision) is not int or not isinstance(note, str)
                or len(note) > 800 or not isinstance(uid, str) or len(uid) != 64):
            raise ValueError()
        with self.db() as db:
            updated = db.execute("""UPDATE events SET decision=?,note=?,revision=revision+1
                WHERE id=? AND revision=?""", (decision, note, uid, revision))
            if not updated.rowcount:
                return False
            db.execute("INSERT INTO edits VALUES(?,?,?,?,?)",
                       (uid, revision+1, decision, note, time()))
            if actor is not None:
                db.execute("""INSERT INTO actions(actor,channel,kind,target,stamp)
                    SELECT ?,channel,'review',?,? FROM events WHERE id=?""",
                    (actor,uid+" #"+str(revision+1),time(),uid))
            return True

    def search(self, filters, limit=50, offset=0, scope=None):
        clauses, args = [], []
        if scope is not None:
            clauses.append("channel IN ("+",".join("?" for _ in scope)+")")
            args.extend(scope)
        for name, op in [("channel","="), ("label","="), ("decision","="),
                         ("after",">="), ("before","<"), ("id","=")]:
            if filters.get(name):
                col = "time" if name in ("after","before") else name
                clauses.append(col + op + "?")
                args.append(filters[name])
        if filters.get("q"):
            clauses.append("instr(lower(label||' '||note||' '||reason),lower(?))>0")
            args.append(filters["q"])
        where = " WHERE " + " AND ".join(clauses) if clauses else ""
        with self.db() as db:
            db.execute("BEGIN")
            total = db.execute("SELECT count(*) FROM events"+where,args).fetchone()[0]
            rows = db.execute("SELECT * FROM events"+where+" ORDER BY time DESC,id LIMIT ? OFFSET ?",
                              [*args,limit,offset])
            result = [dict(row) for row in rows]
            if filters.get("id"):
                for row in result:
                    row["history"] = [dict(x) for x in db.execute(
                        "SELECT * FROM edits WHERE event_id=? ORDER BY revision DESC",(row["id"],))]
        return {"schema":"edge-events-v1", "total":total, "events":result}
