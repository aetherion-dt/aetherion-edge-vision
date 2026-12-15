"""Check the public clip ledger, derived sources and split isolation offline."""
from copy import deepcopy
from unittest import TestCase

from quickstart import public_path
from research.media_audit import components, read, validate_groups, verify


class ProvenanceTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = read("media/provenance.json")
        cls.clips = cls.data["clips"]
        cls.origins = cls.data["origins"]

    def test_published_files_and_known_exposure(self):
        self.assertTrue(public_path("/media/provenance.json").is_file())
        self.assertEqual(verify(self.data), dict(
            clips=40, origins=36, knownGroups=30, partial=1, unknownLocations=10,
            excerptsSeconds=312.55, earlierTestInLaterTraining=16, sharedTest=8
        ))
        self.assertTrue(all(c["split"] == "diagnostic" for c in self.clips.values()))
        self.assertEqual(self.data["newHoldoutCount"], 0)

    def test_new_views_are_credited_and_reproducible(self):
        from research.extract_distance import CUTS

        for key, (ref, start, frame) in CUTS.items():
            c = self.clips[key]
            self.assertEqual((c["origin"], c["start"], c["posterFrame"]), ([ref], start, frame))
            self.assertTrue(public_path("/media/" + key + ".mp4").is_file())
        for ref, field, value in [
            ("zenodo-10663664-sc3", "sourceMD5", "broken"),
            ("wc-37834420", "author", "wrong"),
            ("wc-28148082", "terms", "https://example.org/"),
        ]:
            with self.subTest(ref=ref):
                bad = deepcopy(self.data)
                bad["origins"][ref][field] = value
                with self.assertRaises(ValueError):
                    verify(bad)

    def test_transitive_families(self):
        groups = components(self.clips, self.origins)
        for expected in [
            ["deck", "rig", "works", "platform", "crane"],
            ["crossing", "crowd"], ["roof", "facade"],
            ["ppe", "pickup", "fall", "paired"], ["forward", "backward"]
        ]:
            self.assertIn(sorted(expected), groups)
        self.assertEqual(self.clips["paired"]["composition"], ["fall", "pickup"])
        self.assertEqual(self.origins["gmd-fall"]["trainClip"], ["16", "48"])
        self.assertEqual(self.origins["gmd-forward"]["trainParticipant"], ["48"])
        self.assertEqual(self.origins["gmd-forward"]["trainClip"], [])

    def test_two_different_excerpts_or_a_derivative_cannot_cross_splits(self):
        for k in ("crane", "deck", "forward", "pickup", "paired", "roof"):
            with self.subTest(k=k):
                bad = deepcopy(self.clips)
                bad[k]["split"] = "train"
                with self.assertRaisesRegex(ValueError, "Split overlap"):
                    validate_groups(bad, self.origins)
        bad = deepcopy(self.clips)
        bad["platform"]["group"] = "a-separate-name"
        with self.assertRaisesRegex(ValueError, "Broken source linkage"):
            validate_groups(bad, self.origins)

    def test_seen_or_unlocated_is_not_fresh(self):
        bad = deepcopy(self.clips)
        bad["hall"]["split"] = "holdout"
        with self.assertRaisesRegex(ValueError, "Previous exposure"):
            validate_groups(bad, self.origins)
        bad = deepcopy(self.clips)
        bad["helmet"]["split"] = "holdout"
        bad["helmet"]["exposure"] = []
        with self.assertRaisesRegex(ValueError, "Unverified site"):
            validate_groups(bad, self.origins)

    def test_alias_and_missing_parents(self):
        bad = deepcopy(self.clips)
        bad["berlin"]["sha256"] = bad["parking"]["sha256"]
        with self.assertRaisesRegex(ValueError, "Broken source linkage"):
            validate_groups(bad, self.origins)
        missing = deepcopy(self.clips)
        missing["paired"]["composition"] = ["missing"]
        with self.assertRaisesRegex(ValueError, "Invalid parent"):
            components(missing, self.origins)

    def test_media_or_licensing_drift(self):
        for field in ("sha256", "previewSHA256"):
            bad = deepcopy(self.data)
            bad["clips"]["forward"][field] = "0" * 64
            with self.assertRaisesRegex(ValueError, "Media mismatch"):
                verify(bad)
        bad = deepcopy(self.data)
        bad["origins"][bad["clips"]["works"]["origin"][0]]["reuse"] = "attribution"
        with self.assertRaisesRegex(ValueError, "share-alike"):
            verify(bad)
