"""Local playback must tolerate a cancelled seek without hiding other failures."""
from http.client import HTTPConnection
from http.server import SimpleHTTPRequestHandler
import threading
import unittest
from unittest.mock import patch

import quickstart


class Playback(unittest.TestCase):
    def test_cancelled_connections_only(self):
        for exc in (ConnectionResetError, BrokenPipeError):
            handler = object.__new__(quickstart.Handler)
            with self.subTest(exc=exc), patch.object(SimpleHTTPRequestHandler, "handle", side_effect=exc):
                handler.handle()
                self.assertTrue(handler.close_connection)
        with patch.object(SimpleHTTPRequestHandler, "handle", side_effect=PermissionError):
            with self.assertRaises(PermissionError):
                handler.handle()

    def test_read_again_after_partial_range(self):
        file = quickstart.public_path("/media/forward.mp4")
        expected = file.read_bytes()
        with quickstart.ThreadingHTTPServer(("127.0.0.1", 0), quickstart.Handler) as server:
            thread = threading.Thread(target=server.serve_forever, args=(.02,), daemon=True)
            thread.start()
            try:
                for i, j in [(0, len(expected)-1), (2353, 2419), (6, 71)]:
                    con = HTTPConnection("127.0.0.1", server.server_port, timeout=4)
                    try:
                        con.request("GET", "/media/forward.mp4", headers={"Range": f"bytes={i}-{j}"})
                        with con.getresponse() as response:
                            self.assertEqual(response.status, 206)
                            self.assertEqual(response.getheader("Content-Range"),
                                             f"bytes {i}-{j}/{len(expected)}")
                            n = 1 if not i else j-i+1
                            self.assertEqual(response.read(n), expected[i:i+n])
                    finally:
                        con.close()
            finally:
                server.shutdown()
                thread.join(2)
                self.assertFalse(thread.is_alive())


if __name__ == "__main__":
    unittest.main()
