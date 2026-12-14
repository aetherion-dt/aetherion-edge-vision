import hashlib
import base64
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.request import urlopen
from urllib.error import HTTPError
import offline


class OfflineTest(unittest.TestCase):
    def test_profiles(self):
        pair=offline.assets('pair')
        full=offline.assets('all')
        self.assertTrue(set(pair)<set(full))
        self.assertEqual(len(pair),9)
        self.assertEqual(len(full),19)
        for name,url,digest in full.values():
            self.assertEqual(name,Path(name).name)
            self.assertTrue(url.startswith('https://'))
            self.assertEqual(len(bytes.fromhex(digest)),32)

    def test_integrity(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'sample'
            p.write_bytes(b'original')
            digest=hashlib.sha256(p.read_bytes()).hexdigest()
            self.assertTrue(offline.verified(p,digest))
            p.write_bytes(b'changed')
            self.assertFalse(offline.verified(p,digest))
            with patch.object(offline,'CACHE',p.parent.resolve()),patch.object(offline,'urlopen') as download:
                with self.assertRaises(ValueError):
                    offline.prepare('pair')
                download.assert_not_called()

    def test_runtime_only_after_explicit_action(self):
        for filename in ('compare.html', 'browser.html'):
            self.assertNotIn('cdn.jsdelivr.net', (offline.ROOT / filename).read_text())
        script = (offline.ROOT / 'onnx-common.js').read_text()
        sri = base64.b64encode(bytes.fromhex(offline.RUNTIME["ort.min.js"])).decode()
        self.assertIn("sha256-" + sri, script)

    def test_startup_without_reverse_dns(self):
        with patch("socket.getfqdn", side_effect=AssertionError("unnecessary DNS")):
            with offline.ThreadingHTTPServer(('127.0.0.1', 0), offline.Offline) as server:
                self.assertEqual(server.server_name, "127.0.0.1")
                self.assertGreater(server.server_port, 0)

    def test_routes(self):
        with offline.ThreadingHTTPServer(('127.0.0.1',0),offline.Offline) as server:
            server.assets={}
            host='http://127.0.0.1:'+str(server.server_port)
            thread=threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                for filename,expected in [('dispatch-worker.js','runtime'),('onnx-common.js','weights'),('onnx-common.js','runtime'),('duel.js','runtime'),('browser.js','runtime')]:
                    with urlopen(host+'/'+filename) as res:
                        self.assertIn("connect-src 'self'",res.headers['Content-Security-Policy'])
                        self.assertIn(host+'/'+expected+'/',res.read().decode())
                for path in ['/work/offline/ort.min.js','/runtime/unknown.js','/research/ort-web.json']:
                    with self.assertRaises(HTTPError) as err:
                        urlopen(host+path)
                    self.assertEqual(err.exception.code,404)
            finally:
                server.shutdown()
                thread.join()
