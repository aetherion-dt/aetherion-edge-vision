"""Keep the entry points, figures and reported observations consistent."""

import hashlib
import html
import re
from collections import Counter
from pathlib import Path
from unittest import TestCase
from urllib.parse import parse_qs, unquote, urlsplit

from research import render_guide as guide


ROOT = Path(__file__).resolve().parent
LANGS = [("en", ""), ("ko", ".ko"), ("ja", ".ja")]
CHAPTERS = ["views", "browser", "falls", "tracking", "channels", "detectors", "local"]


def references(source):
    for link, attr in re.findall(r'\]\(([^) ]+)\)|(?:href|src|srcset)="([^"]+)"', source):
        yield html.unescape(link or attr)


def without_locale(ref):
    ref = re.sub(r"lang=(en|ko|ja)\b", "lang=*", ref)
    ref = re.sub(r"\.(ko|ja)(?=\.(md|jpg|svg|html)\b)", "", ref)
    return re.sub(r"-(EN|KO|JA)\.pdf$", ".pdf", ref)


class StartGuide(TestCase):
    def test_three_editions(self):
        expected = {}
        for lang, suffix in LANGS:
            for name in ["README", *("docs/walkthrough/" + s for s in CHAPTERS)]:
                page = ROOT / (name + suffix + ".md")
                source = page.read_text(encoding="utf-8")
                self.assertTrue(source.startswith("# "), name)
                links = list(references(source))
                for ref in links:
                    u = urlsplit(ref)
                    if u.hostname in ("vision.atrn.ai", "127.0.0.1"):
                        if u.hostname != "127.0.0.1":
                            self.assertEqual(u.scheme, "https")
                            dest = u.path.removeprefix("/")
                            if not dest or dest.endswith("/"):
                                dest += "index.html"
                            self.assertTrue((ROOT / dest).is_file(), ref)
                        if "lang" in parse_qs(u.query):
                            self.assertEqual(parse_qs(u.query)["lang"], [lang], ref)
                    elif u.scheme:
                        self.assertEqual(u.scheme, "https", ref)
                    else:
                        path = (page.parent / unquote(u.path)).resolve() if u.path else page
                        self.assertTrue(path.is_relative_to(ROOT) and path.is_file(), ref)
                if name == "README":
                    mobile = {"transfer/phone.jpg", "selector/mobile.jpg", "zoom/phone.jpg", "clocks/worker-phone.jpg", "warehouse/phone.jpg",
                              "pose-check/phone.jpg", "guide/pipeline-narrow.svg",
                              "guide/frames-narrow.svg", "guide/compression-narrow.svg"}
                    self.assertEqual(source.count("<picture>"), len(mobile))
                    self.assertEqual(source.count('media="(max-width: 640px)"'), len(mobile))
                    files = re.findall(r'<source media="\(max-width: 640px\)" srcset="docs/images/([^"]+)"', source)
                    self.assertEqual({without_locale(f) for f in files}, mobile)
                    self.assertIn(f"docs/images/hand-transfer{suffix}.jpg", links)
                    self.assertIn("docs/motion-stage.md", links)
                    for route in ("transfer.html?", "?clip=exchange&", "hands.html?case=2&"):
                        self.assertIn(f"https://vision.atrn.ai/motion-stage/{route}lang={lang}", links)
                    self.assertIn(f"docs/images/handling{suffix}.jpg", links)
                    self.assertIn("research/handling/README.md", links)
                    for key in ("miss", "roll", "fall", "neighbour", "tin", "pouch", "carton"):
                        self.assertIn(f"https://vision.atrn.ai/handling.html?lang={lang}#{key}", links)
                    self.assertIn(f"docs/images/transfer/camera{suffix}.jpg", links)
                    self.assertIn(f"docs/transfer{suffix}.md", links)
                    self.assertIn(f"docs/images/zoom/scene{suffix}.jpg", links)
                    self.assertIn(f"docs/zoom{suffix}.md", links)
                    self.assertIn(f"docs/selector{suffix}.md", links)
                    self.assertIn(f"docs/images/selector/compare{suffix}.jpg", links)
                    self.assertIn(f"docs/images/warehouse/pair{suffix}.jpg", links)
                    self.assertIn(f"docs/warehouse{suffix}.md", links)
                    for key in CHAPTERS:
                        self.assertIn(f"docs/walkthrough/{key}{suffix}.md", links)
                    for key in ("truck-reference", "detector-stress", "alert-playback",
                                "plume", "focus-study"):
                        self.assertIn(f"outputs/{key}.json", links)
                normalized = Counter(map(without_locale, links))
                self.assertEqual(expected.setdefault(name, normalized), normalized,
                                 (name, lang, expected[name] - normalized, normalized - expected[name]))

    def test_figures(self):
        for path, data in guide.render():
            self.assertEqual(path.read_text(encoding="utf-8"), data, path.name)
        for row in (guide.DEST / "sha256.txt").read_text().splitlines():
            digest, file = row.split("  ")
            payload = (guide.DEST / file).read_bytes()
            self.assertEqual(hashlib.sha256(payload).hexdigest(), digest, file)

    def check_numbers(self, *numbers):
        for lang, suffix in LANGS:
            source = (ROOT / f"README{suffix}.md").read_text(encoding="utf-8")
            visible = re.sub(r"\]\([^)]+\)|<[^>]+>", " ", source)
            for value in numbers:
                self.assertRegex(visible, r"(?<![\d.])" + re.escape(str(value)) + r"(?!\d)", lang)

    def test_one_truck(self):
        frames, reference = guide.truck_data()
        cutoff = reference["iou"]
        self.assertEqual((len(frames), cutoff), (10, 0.5))
        self.assertEqual([sum(p[i] >= cutoff for _, p in frames) for i in (0, 1)], [10, 7])
        self.assertEqual([n for n, (a, b) in frames if (a >= cutoff) != (b >= cutoff)],
                         [48, 112, 144])
        boundary = dict(frames)[112][1]
        self.assertTrue(0.49 <= boundary < 0.50)
        self.check_numbers("10/10", "7/10", f"{boundary:.4f}", "0.50", "0.49")

    def test_pose(self):
        clip = guide.load("alert-playback")["clips"]["backward"]["conditions"]["full"]
        first = [clip[key]["alerts"][0][0] for key in ("trend", "instant")]
        self.assertEqual(first, [3800, 4200])
        self.check_numbers(*(f"{ms / 1000:.2f}" for ms in first))

    def test_ppe(self):
        condition = guide.load("focus-study")["results"]["native"]
        self.assertEqual(condition["images"], 200)
        model = condition["models"]["newppe"]
        for key, matches, extra in [("full", 30, 8), ("focus", 56, 7)]:
            d = model[key]["noHelmet"]
            self.assertEqual((d["targets"], d["matched"], d["extra"]), (179, matches, extra))
            self.assertEqual(d["missed"], 179 - matches)
        self.check_numbers(200, 179, 30, 56, 123)

    def test_flame(self):
        models = guide.load("plume")["summary"]["flame"]["results"]
        for name, false in [("fire", 15), ("viewer", 2)]:
            d = models[name]["confirm"]
            self.assertEqual([d[k] for k in ("P", "N", "TP", "FP")], [11, 16, 11, false])
        self.check_numbers(11, 16, 15, 2, "0.25")

    def test_jpeg(self):
        stress = guide.load("detector-stress")
        self.assertEqual(len(stress["rows"]), 300)
        self.assertEqual(stress["policies"][:2], [["YOLO26s", 0.35], ["RT-DETRv4-S", 0.51]])
        self.assertEqual(stress["truth"][1], 697)
        matches = {row["key"]: [cell["counts"][2] for cell in row["cells"][:2]]
                   for row in stress["summary"]}
        self.assertEqual(matches["original"], [284, 259])
        self.assertEqual(matches["jpeg"], [145, 170])
        self.check_numbers(284, 259, 145, 170, "0.35", "0.51")


class SearchEntries(TestCase):
    def test_brief_regeneration_keeps_demo_urls(self):
        import json
        import subprocess
        import sys
        from xml.etree import ElementTree as ET
        subprocess.run([sys.executable, "research/render_findings.py", "--check"],
                       cwd=ROOT, check=True)
        subprocess.run([sys.executable, "research/render_fall_brief.py", "--check"],
                       cwd=ROOT, check=True)
        entries = ET.parse(ROOT / "sitemap.xml").getroot()
        base = "https://vision.atrn.ai/"
        urls = [e[0].text for e in entries]
        self.assertEqual(len(urls), len(set(urls)))
        routes = {"", "dispatch.html?clip=inspect", "evidence.html"}
        for file in json.loads((ROOT / "public-files.json").read_bytes()):
            if not file.endswith(".html"):
                continue
            markup = (ROOT / file).read_text(encoding="utf-8")
            if (re.search(r'<link\s+rel="canonical"\s+href="' + re.escape(base+file) + '"',
                          markup) and not re.search(r'<meta\b[^>]+noindex', markup, re.I)):
                routes.add(file)
            if file.endswith("/index.html") and 'href="' + base + file.removesuffix("index.html") + '"' in markup:
                self.assertNotRegex(markup, r'<meta\b[^>]+noindex')
                routes.add(file.removesuffix("index.html"))
        self.assertLessEqual({"zoom.html", "fall-transfer.html", "explore.html",
                              "warehouse.html", "fall-review.html", "motion-stage/",
                              "motion-stage/hands.html", "motion-stage/transfer.html"}, routes)
        self.assertEqual(set(urls), {base + f for f in routes})

        from research.render_findings import PageMetadata

        class SocialMetadata(PageMetadata):
            def __init__(self):
                super().__init__()
                self.share = []
                self.alternates = []

            def handle_starttag(self, tag, attrs):
                super().handle_starttag(tag, attrs)
                item = dict(attrs)
                if tag == "meta" and item.get("property") == "og:url":
                    self.share.append(item.get("content"))
                if tag == "link" and "hreflang" in item:
                    self.alternates.append(item.get("href"))

        for url in urls:
            with self.subTest(url=url):
                filename = urlsplit(url).path.lstrip("/") or "index.html"
                if filename.endswith("/"):
                    filename += "index.html"
                page = SocialMetadata()
                page.feed((ROOT / filename).read_text(encoding="utf-8"))
                page.close()
                self.assertFalse(page.excluded)
                self.assertEqual(page.canonical, [url])
                self.assertEqual(page.share, [url])
                for href in page.alternates:
                    self.assertTrue(href and href.startswith(base), href)
                    target = urlsplit(href).path.lstrip("/") or "index.html"
                    if target.endswith("/"):
                        target += "index.html"
                    self.assertTrue((ROOT / target).is_file(), href)

    def test_links_use_the_public_demo_origin(self):
        old = re.compile(r"https?://[^/\s]+\.github\.io/aetherion-edge-vision(?:/|\b)", re.I)
        for mask in ("*.html", "*.md", "docs/**/*.md", "research/**/*.md", "media/*.md"):
            for file in ROOT.glob(mask):
                self.assertNotRegex(file.read_text(encoding="utf-8"), old, str(file))
