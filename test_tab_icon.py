"""Every published page shows the same icon in a browser tab and on a home screen."""
import json
from pathlib import Path
import re
import unittest
from urllib.parse import urljoin

from quickstart import public_path

FILES = ("favicon.ico", "favicon.svg", "apple-touch-icon.png")


class TabIconTest(unittest.TestCase):
    def test_pages_link_the_published_files(self):
        public = json.loads(Path("public-files.json").read_text())
        for name in FILES:
            self.assertIn(name, public)
            self.assertGreater(Path(name).stat().st_size, 0)
            self.assertIsNotNone(public_path("/" + name), "The quick start server skips " + name)
        pages = [name for name in public if name.endswith(".html")]
        self.assertGreater(len(pages), 40)
        for name in pages:
            with self.subTest(page=name):
                head = Path(name).read_text().split("<body", 1)[0]
                links = re.findall(r'<link rel="(?:icon|apple-touch-icon)" href="([^"]+)"', head)
                urls = [urljoin("/" + name, href) for href in links]
                self.assertEqual(urls, ["/" + file for file in FILES])
                for url in urls:
                    self.assertEqual(public_path(url), Path(url[1:]).resolve())


if __name__ == "__main__":
    unittest.main()
