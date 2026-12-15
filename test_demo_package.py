"""Portable archive checks use public files and temporary text fixtures."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from zipfile import ZipFile

from quickstart import PUBLIC, public_path
from research import package_demo as demo


class Portable(TestCase):
    def test_documentation_and_public_demo(self):
        files = demo.inventory()
        self.assertTrue(PUBLIC <= files.keys())
        extras = {"research/field-intake-plan.json", "outputs/four-streams.json",
                  "outputs/GMDCSA24-PILOT.ja.md", "data/browser-timing-v1/trace-index.csv",
                  "data/browser-timing-v1/README.ko.md", "research/package_demo.py",
                  "docs/images/field-intake/candidates.jpg", "test_demo_package.py"}
        self.assertTrue(extras <= files.keys())
        self.assertEqual(sum(k.endswith(".json.gz") for k in files), 70)
        self.assertFalse(any(k.startswith(("work/", ".git/")) for k in files))
        self.assertTrue(all(public_path("/"+k) is None for k in extras))
        self.assertFalse(any(k.endswith((".onnx", ".pt", ".sqlite", ".env")) for k in files))

    def test_reject_unlisted_targets_or_private_paths(self):
        for name in ("work/field/study/reviews.json", "outputs/../work/register.json",
                     "data/browser-timing-v1/.secret.md", "docs//file.txt",
                     "/docs/escapes.md", "docs/unknown.zip", "research/model.onnx", "C:/file.py",
                     "research/.env", "media/recording.mp4", "data/experiment-2/trial.json.gz",
                     "research/sub\\path.py", ".git/hooks/pre-commit.py", "sha256.json"):
            with self.subTest(path=name), self.assertRaises(ValueError):
                demo.supplemental_path(name)

    def test_redirected_input_is_refused(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            real = root / "files"
            real.mkdir()
            (real / "readme.md").write_text("test")
            try:
                (root / "docs").symlink_to(real, target_is_directory=True)
            except OSError:
                self.skipTest("No permission to create a symlink")
            name = "docs/readme.md"
            with self.assertRaises(ValueError):
                demo.checked_path(root, name, demo.supplemental_path(name, root))

    def test_relative_links_and_images(self):
        with TemporaryDirectory() as tmp:
            file = Path(tmp)/"guide.md"
            readme = Path(tmp)/"README.md"
            readme.write_text("[Guide](docs/guide.md)")
            files = {"docs/guide.md": file, "docs/example 1.jpg": file, "README.md": readme}
            file.write_text('[Go](../README.md#first) <img src="example%201.jpg"> [offsite](https://example.org)')
            demo.check_links(files)
            for text in ['[table](../outputs/missing.json)', '<source srcset="missing.jpg">']:
                file.write_text(text)
                with self.assertRaisesRegex(ValueError, "outside the bundle"):
                    demo.check_links(files)

    def test_rebuild_and_check_exact_members(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            original = root / "fixture.txt"
            original.write_text("example")
            a, b = root / "a.zip", root / "b.zip"
            files = {"README.md": original, "docs/readme.md": original}
            hashes = demo.write_archive(a, files)
            demo.write_archive(b, dict(reversed(list(files.items()))))
            self.assertEqual(a.read_bytes(), b.read_bytes())
            self.assertEqual(demo.verify(a, hashes), 2)
            with ZipFile(b, "a") as z:
                z.writestr("unexpected.json", "{}")
            with self.assertRaisesRegex(ValueError, "Unexpected ZIP contents"):
                demo.verify(b)
            with self.assertRaisesRegex(ValueError, "checksums"):
                demo.verify(a, {"README.md": "invalid"})
