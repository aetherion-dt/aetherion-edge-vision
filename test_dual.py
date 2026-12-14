import json
import hashlib
import unittest
from pathlib import Path
from threading import Thread
from urllib.request import urlopen
from urllib.error import HTTPError
from urllib.request import Request
from quickstart import Handler, ThreadingHTTPServer


class DualTests(unittest.TestCase):
    def test_sources(self):
        files = json.loads(Path('public-files.json').read_text())
        for key, item in json.loads(Path('media/fire-distance.json').read_text()).items():
            path = f'media/{key}.mp4'
            self.assertIn(path, files)
            self.assertEqual(item['license'], 'CC BY 3.0')
            self.assertEqual(hashlib.sha256(Path(path).read_bytes()).hexdigest(), item['sha256'])

    def test_seek(self):
        with ThreadingHTTPServer(('127.0.0.1',0), Handler) as server:
            thread = Thread(target=server.serve_forever,daemon=True)
            thread.start()
            url = f'http://127.0.0.1:{server.server_port}/media/windsor.mp4'
            try:
                with urlopen(Request(url,headers={'Range':'bytes=36-60'})) as r:
                    self.assertEqual(r.status,206)
                    self.assertEqual(r.read(),Path('media/windsor.mp4').read_bytes()[36:61])
                with self.assertRaises(HTTPError) as error:
                    urlopen(Request(url,headers={'Range':'bytes=88-11'}))
                self.assertEqual(error.exception.code,416)
            finally:
                server.shutdown()
                thread.join()
