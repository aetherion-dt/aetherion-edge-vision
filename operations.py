"""Local channel permissions and event acknowledgement. No outbound notifications."""
import argparse
import base64
from dataclasses import dataclass
from hashlib import sha256
from hmac import compare_digest
from pathlib import Path
import re
import secrets
import time

ROLES = ("viewer", "reviewer", "admin")
ALERTS = ("fall", "fire", "NO-Hardhat")


@dataclass(frozen=True)
class Account:
    name: str
    role: str
    channels: tuple

    def permits(self, channel, minimum="viewer"):
        return channel in self.channels and ROLES.index(self.role) >= ROLES.index(minimum)


class Operations:
    def __init__(self, journal):
        self.journal = journal
        with journal.db() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS users(
                    name TEXT PRIMARY KEY, role TEXT, scope TEXT, digest TEXT);
                CREATE TABLE IF NOT EXISTS devices(
                    channel INTEGER PRIMARY KEY, alias TEXT, muted_until REAL);
                CREATE TABLE IF NOT EXISTS actions(
                    seq INTEGER PRIMARY KEY, actor TEXT, channel INTEGER,
                    kind TEXT, target TEXT, stamp REAL);
                CREATE UNIQUE INDEX IF NOT EXISTS ack_once
                    ON actions(target) WHERE kind='ack';
                CREATE INDEX IF NOT EXISTS actions_time ON actions(stamp);
            """)

    def issue(self, name, role, scope):
        if (not re.fullmatch(r"[a-zA-Z0-9_-]{1,32}", name) or role not in ROLES
                or not re.fullmatch("[1-4]+", scope)):
            raise ValueError("Use a simple account name, a known role and channel digits 1–4")
        token = secrets.token_urlsafe(32)
        with self.journal.db() as db:
            db.execute("INSERT OR REPLACE INTO users VALUES(?,?,?,?)",
                       (name, role, "".join(sorted(set(scope))), sha256(token.encode()).hexdigest()))
        return token

    def revoke(self, name):
        with self.journal.db() as db:
            # Keep an unusable record so revoking the last user never reopens local access.
            if not db.execute("UPDATE users SET digest='' WHERE name=?", (name,)).rowcount:
                raise ValueError("Unknown user")

    def identify(self, header):
        with self.journal.db() as db:
            if not db.execute("SELECT 1 FROM users LIMIT 1").fetchone():
                return Account("local", "admin", (1,2,3,4))
            if not header or not header.startswith("Basic "):
                return None
            try:
                user, key = base64.b64decode(header[6:], validate=True).decode().split(":",1)
            except ValueError:
                return None
            row = db.execute("SELECT * FROM users WHERE name=?", (user,)).fetchone()
            if not row or not compare_digest(row["digest"], sha256(key.encode()).hexdigest()):
                return None
            return Account(user, row["role"], tuple(map(int,row["scope"])))

    def channel(self, uid):
        if not isinstance(uid,str) or not re.fullmatch("[a-f0-9]{64}",uid):
            return None
        with self.journal.db() as db:
            row = db.execute("SELECT channel FROM events WHERE id=?",(uid,)).fetchone()
        return row[0] if row else None

    def device(self, account, channel, alias, minutes):
        if type(channel) is not int or not account.permits(channel,"admin"):
            raise PermissionError()
        if (not isinstance(alias,str) or len(alias)>40 or type(minutes) is not int
                or minutes not in (0,15,60)):
            raise ValueError()
        now = time.time()
        with self.journal.db() as db:
            db.execute("INSERT OR REPLACE INTO devices VALUES(?,?,?)",
                       (channel,alias.strip(),now+minutes*60 if minutes else 0))
            db.execute("INSERT INTO actions(actor,channel,kind,target,stamp) VALUES(?,?,?,?,?)",
                       (account.name,channel,"device",f"{alias.strip()} · {minutes} min",now))

    def acknowledge(self, account, uid):
        channel = self.channel(uid)
        if not account.permits(channel,"reviewer"):
            raise PermissionError()
        with self.journal.db() as db:
            label = db.execute("SELECT label FROM events WHERE id=?",(uid,)).fetchone()[0]
            if label not in ALERTS:
                raise ValueError()
            db.execute("INSERT OR IGNORE INTO actions(actor,channel,kind,target,stamp) VALUES(?,?,?,?,?)",
                       (account.name,channel,"ack",uid,time.time()))

    def snapshot(self, account):
        scope = account.channels
        marks = ",".join("?" for _ in scope)
        with self.journal.db() as db:
            def rows(sql, params=scope):
                return [dict(r) for r in db.execute(sql,params)]
            devices = rows(f"SELECT * FROM devices WHERE channel IN ({marks})")
            queue = f""" FROM events e WHERE channel IN ({marks}) AND label IN (?,?,?)
                 AND NOT EXISTS (SELECT 1 FROM actions a WHERE a.kind='ack' AND a.target=e.id)"""
            params = (*scope,*ALERTS)
            db.execute("BEGIN")
            total = db.execute("SELECT count(*)"+queue,params).fetchone()[0]
            alerts = rows("SELECT id,channel,label,time,start_s"+queue+" ORDER BY time DESC LIMIT 100",params)
            audit = rows(f"SELECT * FROM actions WHERE channel IN ({marks}) ORDER BY seq DESC LIMIT 50") if account.role=="admin" else []
        return dict(user=account.name,role=account.role,scope=scope,devices=devices,
                    alerts=alerts,total=total,audit=audit,now=time.time())


if __name__=="__main__":
    from journal import Journal
    parser = argparse.ArgumentParser(description="Create or rotate a local account. First account enables Basic auth.")
    parser.add_argument("user")
    parser.add_argument("role",choices=(*ROLES,"revoke"))
    parser.add_argument("channels", nargs="?", help="Allowed channels, e.g. 13 or 1234")
    args = parser.parse_args()
    ops = Operations(Journal(Path(__file__).resolve().parent/"work/events.sqlite3"))
    if args.role == "revoke":
        ops.revoke(args.user)
    elif args.channels:
        print("Password (shown once):", ops.issue(args.user,args.role,args.channels))
    else:
        parser.error("Select one or more channels, e.g. 1234")
