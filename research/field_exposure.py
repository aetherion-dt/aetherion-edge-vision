"""Local-only additions to the original field register's exclusion list.

This extends an existing receipt without reinterpreting the old discovery logs.
The standard check uses only the checkout. Optional archive checks use the
original local files. Nothing is extracted to a user-supplied path.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import BadZipFile, ZipFile

if __package__:
    from . import media_audit as media, site_excerpt
else:
    import media_audit as media, site_excerpt


ROOT = media.ROOT
PIN = "d5271e31cb33257f8585decc2457955b4dd8f16cf0b316128f37b420d9e819eb"
EXCERPT = "44b4f87c420d9f65c226853699b9c43d7165502bd1db3965ec5256f1ae3ff771"
RECEIPT = "research/field-exposure.json"
TORSO = "5f9f591863c4aae2c7bbf09669e3c90bc2337580cf61dd204c20f28c40251d9c"
INDOOR = "65f741d5d577f7a41593672a78e5e1c15ea98d31f9dbfafb79e334b4c5068022"
INDOOR_CUTS = "e54a6335db92e1d9d93f7878413dfb0d29e961cb979707bf59b075dbe38ba2e1"
COUNTS = dict(coco=900, warehouse=72, construction=200, flame=27, smoke=22, screened=8)
check = media.require


def snapshot():
    check(media.digest(RECEIPT) == PIN, "Recheck additional field exclusions")
    receipt = media.read(RECEIPT)
    for path, expected in receipt["pins"].items():
        check(media.digest(path) == expected, "Prior exposure evidence changed")
    return receipt


def inventory(receipt):
    groups = receipt["groups"]
    check(set(groups) == set(COUNTS), "Exclusion group changed")
    for k, expected in COUNTS.items():
        check(groups[k] == sorted(set(groups[k])) and len(groups[k]) == expected,
              "Repeated or missing archive entry")
    groups = {k: set(v) for k, v in groups.items()}
    check(media.digest("research/torso-exclusions.json") == TORSO, "Changed keypoint study inputs")
    rows = media.read("research/torso-exclusions.json")
    check(len(rows) == 296 and rows == sorted(set(rows)) and not set(rows) & groups["coco"],
          "Duplicate or missing comparison photos")
    groups["torsoValidation"] = set(rows)
    assets = receipt["assets"]
    for path, expected in assets.items():
        check(media.digest(path) == expected, "Reviewed public file changed")
    groups["distributed"] = set(assets.values())
    inputs = media.read("outputs/tiles-support.json")["sources"]
    cameras = media.read("research/tiles-plan.json")["data"]["streams"]
    groups["meva"] = {x["video"]["sha256"] for x in cameras.values()}
    check(len(cameras) == 3 and all(inputs[k]["video"] == v["video"]["sha256"]
                                  for k, v in cameras.items()), "Camera origin changed")
    for row in media.read("outputs/offsets-media.json")["views"].values():
        check(row["sourceHash"] in groups["meva"] and assets[row["path"]] == row["sha256"],
              "Excerpt ancestry changed")
    groups["campus"] = {v["video"] for k, v in inputs.items() if k not in cameras}
    groups["fixedView"] = {r["sha256"] for r in media.read("research/site-clock-inputs.json")["samples"]}
    # Keep the historical receipt byte-for-byte. Verify later derivatives and
    # require their source recording to be in the exclusion set as well.
    check(media.digest(site_excerpt.RECEIPT) == EXCERPT, "Changed moving excerpt")
    clip = site_excerpt.audit()
    check(clip["originSHA256"] in groups["fixedView"], "Unexpected fixed camera source")
    groups["fixedViewExcerpt"] = {v["sha256"] for v in clip["assets"].values()}
    groups["constructionSite"] = {r["sha256"] for r in media.read("research/site-trial-inputs.json")["images"]}
    groups["aerial"] = {r["sha256"] for r in media.read("outputs/aerial-inputs.json")["frames"]}
    check(media.digest("research/indoor-sources.json") == INDOOR, "Check indoor study exclusions")
    indoor = media.read("research/indoor-sources.json")["members"]
    groups["indoor"] = {v["sha256"] for k, v in indoor.items() if k.endswith(".mp4")}
    check(len(groups["indoor"]) == 28, "Incomplete indoor camera inventory")
    check(media.digest("outputs/indoor-media.json") == INDOOR_CUTS, "Changed lab clips")
    images = set()
    for row in media.read("outputs/indoor-media.json")["clips"]:
        for asset, pin in (("path", "sha256"), ("poster", "posterSHA256")):
            check(media.digest(row[asset]) == row[pin], "Changed indoor excerpt")
            images.add(row[pin])
    check(len(images) == 12, "Incomplete set of lab excerpts and stills")
    groups["indoorExcerpts"] = images
    check(all(re.fullmatch("[a-f0-9]{64}", k) for v in groups.values() for k in v),
          "Malformed additional fingerprint")
    return groups


def supplement(prior):
    receipt = snapshot()
    counts, previous, legacy, prefixes = prior
    check(len(previous) == counts["fullSHA256"] == receipt["previous"], "Recheck the initial history")
    groups = inventory(receipt)
    all_files = previous.union(*groups.values())
    extra = [(r["bytes"], r["sha256"]) for r in receipt["prefixes"]]
    check(all(type(n) is int and 0 < n <= 32 << 20 and re.fullmatch("[a-f0-9]{64}", h)
              for n, h in extra) and len(extra) == 2 and len(set(extra + prefixes)) == len(prefixes) + 2,
          "Invalid screening prefixes")
    details = dict(counts, originalFullSHA256=len(previous), additionalFullSHA256=len(all_files - previous),
                   fullSHA256=len(all_files), prefixSHA256=len(prefixes + extra),
                   groupSizesBeforeUnion={k: len(groups[k]) for k in sorted(groups)},
                   movingExcerptSHA256=EXCERPT, exposureReceiptSHA256=PIN,
                   poseComparisonSHA256=TORSO,
                   exposureCodeSHA256=media.digest("research/field_exposure.py"))
    return details, all_files, set(legacy), prefixes + extra


def sha(data):
    return sha256(data).hexdigest()


def recheck(name, rows):
    check(sorted(rows) == snapshot()["groups"][name], "Evidence set changed for " + name)


def archives():
    """Recompute selected archive member hashes after local acquisition."""
    if __package__:
        from . import ceiling_input
    else:
        import ceiling_input
    cfg = ceiling_input.plan()
    with ceiling_input.checked_archive(cfg) as z:
        recheck("warehouse", [sha(z.read(path)) for _, path, _ in ceiling_input.index(z, cfg)])
    ppe = ROOT / "work/v1/ppe.zip"
    check(ceiling_input.digest(ppe) == media.read("research/focus-plan.json")["ppe"]["sha256"],
          "Unexpected construction archive")
    with ZipFile(ppe) as z:
        validation = []
        for line in z.read("construction-ppe/manifest.jsonl").splitlines():
            r = json.loads(line)
            if r["split"] != "val":
                continue
            key = sha(z.read("construction-ppe/images/val/" + r["file"]))
            check(key == r["sha256"], "Unexpected construction JPEG")
            validation.append(key)
        recheck("construction", validation)
    for k, item in media.read("research/plume-plan.json")["archives"].items():
        source = ROOT / "work/plume/sources" / item["name"]
        check(ceiling_input.digest(source) == item["sha256"], "Unexpected fire archive")
        with ZipFile(source) as z:
            recheck(k, [sha(z.read(e)) for e in z.infolist()
                        if not e.is_dir() and e.filename.endswith(".avi")])


def local_images():
    photos = [sha(p.read_bytes()) for p in (ROOT / "work/ab").glob("*.jpg")
              if re.fullmatch(r"[0-9]{12}\.jpg", p.name)]
    recheck("coco", photos)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", action="store_true", help="Check four archives under work/")
    parser.add_argument("--coco", action="store_true", help="Check the 900 numeric JPEGs under work/ab/")
    args = parser.parse_args()
    try:
        if __package__:
            from . import field_intake
        else:
            import field_intake
        totals = supplement(field_intake.history())[0]
        if args.archives:
            archives()
        if args.coco:
            local_images()
        print(json.dumps(totals, indent=2))
    except (OSError, ValueError, LookupError, BadZipFile, TypeError) as exc:
        parser.exit(1, "Could not verify the exclusion list or the chosen local files. "
                    f"({type(exc).__name__})\n")


if __name__ == "__main__":
    main()
