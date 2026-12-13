"""Loopback integration tests using temporary users and channel metadata."""
import base64
from http.client import HTTPConnection
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import threading
from types import SimpleNamespace
import unittest

import edge
from operations import Operations


class RoleTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        edge.journal = edge.Journal(Path(tmp.name)/"events.sqlite3")
        edge.archive = edge.Archive(Path(tmp.name)/"clips")
        edge.operations = Operations(edge.journal)
        edge.args = SimpleNamespace(preview=True, record_events=["fall"])
        edge.channels = {1:{"status":"running"},2:{"status":"ended"}}
        edge.previews = {1:b"one",2:b"two"}
        self.ids = [edge.journal.begin("sample","file",i,"fall",0,0,0,"pose") for i in (1,2)]
        self.server = edge.ThreadingHTTPServer(("127.0.0.1",0),edge.Handler)
        self.addCleanup(self.server.server_close)
        threading.Thread(target=self.server.serve_forever,daemon=True).start()
        self.addCleanup(self.server.shutdown)
        self.auth = {}
        for name, scope in [("viewer","1"),("reviewer","2"),("admin","12")]:
            token = edge.operations.issue(name,name,scope)
            self.auth[name] = "Basic "+base64.b64encode((name+":"+token).encode()).decode()

    def call(self, role, path, body=None):
        client = HTTPConnection(*self.server.server_address,timeout=3)
        headers = {"Host":"127.0.0.1:8765","Origin":"http://127.0.0.1:8765",
                   "Content-Type":"application/json","Sec-Fetch-Site":"same-origin"}
        if role:
            headers["Authorization"] = self.auth[role]
        client.request("GET" if body is None else "POST", path,
                       None if body is None else json.dumps(body),headers)
        res = client.getresponse()
        data = res.read()
        client.close()
        return res.status, json.loads(data) if res.status==200 and path.startswith("/api/") else None

    def test_scope(self):
        self.assertEqual(self.call(None,"/api/state")[0],401)
        self.assertEqual(list(self.call("viewer","/api/state")[1]["channels"]),["1"])
        self.assertEqual(self.call("viewer","/api/events")[0],403)
        self.assertEqual(self.call("viewer","/preview/2")[0],403)
        self.assertEqual(self.call("viewer","/preview/1")[0],200)
        self.assertEqual(self.call("reviewer","/api/events?channel=1")[1]["total"],0)
        self.assertEqual(self.call("reviewer","/evidence/"+self.ids[0])[0],403)
        edge.operations.issue("viewer","viewer","1")
        self.assertEqual(self.call("viewer","/api/state")[0],401)

    def test_revocation(self):
        for role in self.auth:
            edge.operations.revoke(role)
            self.assertEqual(self.call(role, "/api/state")[0],401)
        self.assertEqual(self.call(None, "/api/state")[0],401)

    def test_ack_and_history(self):
        first, second = self.ids
        self.assertEqual(self.call("viewer","/api/ack",{"id":first})[0],403)
        self.assertEqual(self.call("reviewer","/api/ack",{"id":first})[0],403)
        for _ in range(2):
            self.assertEqual(self.call("reviewer","/api/ack",{"id":second})[0],200)
        payload = dict(id=first,revision=0,decision="uncertain",note="check")
        self.assertEqual(self.call("reviewer","/api/review",payload)[0],403)
        payload["id"]=second
        self.assertEqual(self.call("reviewer","/api/review",payload)[0],200)
        data = dict(channel=2,alias="dock",minutes=15)
        self.assertEqual(self.call("reviewer","/api/device",data)[0],403)
        self.assertEqual(self.call("admin","/api/device",data)[0],200)
        edge.operations = Operations(edge.journal)
        summary = self.call("admin","/api/operations")[1]
        self.assertEqual(summary["total"],1)
        self.assertEqual([a["kind"] for a in summary["audit"]],["device","review","ack"])
        self.assertEqual(summary["devices"][0]["alias"],"dock")
        self.assertEqual(self.call("reviewer","/api/operations")[1]["audit"],[])


class RegionTests(unittest.TestCase):
    def test_region(self):
        import argparse
        self.assertEqual(edge.region('2:0,0.1,1,0.8'),(2,(0,.1,1,.8)))
        for value in ('5:0,0,1,1','2:1,0,0,1','1:nan,0,1,1','3:0,1,2,3','1:0,1'):
            with self.assertRaises(argparse.ArgumentTypeError):edge.region(value)


if __name__=="__main__":
    unittest.main()
