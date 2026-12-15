"""Exercise source pinning and file handling without any network requests."""

from hashlib import sha256
import io
import json
from pathlib import Path
import tempfile
from unittest import TestCase
from unittest.mock import patch
from contextlib import redirect_stdout

from research import prepare_inputs as prep


class InputPreparation(TestCase):
    def test_listing_is_offline_and_matches_recorded_byte_counts(self):
        for group, n, total in (("video", 6, 645620210), ("scale", 2, 146884104)):
            items = prep.entries(group)
            self.assertEqual(len(items), n)
            self.assertEqual(sum(v["size"] for v in items), total)
            with patch("sys.argv", ["prepare_inputs", group]), patch.object(prep, "request") as call:
                with redirect_stdout(io.StringIO()) as log:
                    prep.main()
                self.assertIn(f"{total:,}", log.getvalue())
                call.assert_not_called()

    def test_commons_checks_identity_version_license_and_host(self):
        item = prep.entries("video")[0]
        origin = item["origin"]
        source = "https://upload.wikimedia.org/wikipedia/commons/f/f8/File_1.webm"
        info = dict(sha1=origin["sourceSHA1"], timestamp=origin["fileVersion"],
                    size=origin["sourceBytes"], width=1920, height=1080,
                    extmetadata={"LicenseShortName": {"value": origin["license"]}},
                    url=source + "?utm_source=test")
        page = dict(pageid=int(item["key"][3:]), lastrevid=origin["revision"], imageinfo=[info])

        def locate():
            data = json.dumps({"query": {"pages": [page]}}).encode()
            with patch.object(prep, "request", return_value=data):
                return prep.publisher("video", [item])[item["key"]]

        self.assertEqual(locate(), source)
        for change in (dict(size=0), dict(timestamp="new"), dict(sha1="00"),
                       dict(url=source.replace("upload.wikimedia.org", "example.org")),
                       dict(extmetadata={"LicenseShortName": {"value": "changed"}})):
            with patch.dict(info, change), self.assertRaises(ValueError):
                locate()

    def test_zenodo_checks_file_digest_and_license(self):
        item = prep.entries("scale")[0]
        url = prep.ZENODO + "/files/" + item["name"] + "/content"
        record = dict(size=item["size"], key=item["key"], checksum="md5:" + item["md5"], links={"self": url})
        data = dict(id=23457780, doi="10.5281/zenodo.23457780", files=[record],
                    metadata=dict(access_right="open", license=dict(id="cc-by-4.0")))

        def locate():
            with patch.object(prep, "request", return_value=json.dumps(data).encode()):
                return prep.publisher("scale", [item])[item["key"]]

        self.assertEqual(locate(), url)
        with patch.dict(record, checksum="md5:abc"), self.assertRaises(ValueError):
            locate()
        with patch.dict(data["metadata"], license={"id": "unknown"}), self.assertRaises(ValueError):
            locate()

    def test_exclusive_install_and_prefix(self):
        item = dict(name="p.src", key="p", size=3, partial=True, sha=sha256(b"abc").hexdigest())

        def copy(url, limit, flags, seconds):
            self.assertEqual(limit, 3)
            self.assertEqual(flags[:2], ("--range", "0-2"))
            Path(flags[flags.index("--output") + 1]).write_bytes(b"abc")
            return b"206"

        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            target = root / "p.src"
            with patch.object(prep, "request", side_effect=copy) as fetch:
                with self.assertRaisesRegex(ValueError, "SHA-256"):
                    prep.install(root, dict(item, sha=""), "unused")
                self.assertFalse(list(root.iterdir()))
                with self.assertRaisesRegex(ValueError, "response"):
                    with patch.object(prep, "request", return_value=b"200"):
                        prep.install(root, item, "unused")
                self.assertEqual(prep.install(root, item, "unused"), "fetched")
                self.assertEqual(prep.install(root, item, "unused"), "present")
                target.write_bytes(b"xyz")
                with self.assertRaisesRegex(ValueError, "SHA-256"):
                    prep.install(root, item, "unused")
                self.assertEqual(fetch.call_count, 2)
                self.assertEqual(target.read_bytes(), b"xyz")

    def test_refuse_linked_target(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(prep, "request") as call:
            root = Path(folder)
            (root / "linked").symlink_to(root / "other")
            with self.assertRaisesRegex(ValueError, "linked"):
                prep.install(root, {"name": "linked"}, "unused")
            call.assert_not_called()
