"""Check publisher metadata, without following any media URL.

Default mode reads the frozen aggregate only. --remote compares two pinned
Mendeley releases. No file names or individual recording identifiers are output.
"""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import urlencode

if __package__:
    from . import field_intake as intake
else:
    import field_intake as intake

ROOT, require = intake.ROOT, intake.require
REPORT = ROOT / "outputs/field-candidates.json"
RELEASES = {"production": ("xjmtb22pff", 1), "excavation": ("xjm2czccx9", 2)}
HEX = re.compile(r"[a-f0-9]{64}")
UUID = re.compile(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}")


def metadata(dataset, version):
    base = "https://data.mendeley.com/public-api/datasets/" + dataset

    def get(suffix):
        values = json.loads(intake.media_audit.fetch(base + suffix))
        require(type(values) is list, "Unexpected metadata format")
        return values

    tree = get("/folders/" + str(version))
    folders = {f["id"]: f for f in tree}
    require(len(tree) == len(folders) <= 30 and all(UUID.fullmatch(k) for k in folders),
            "Check the dated release folder list")
    for folder in ["root", *sorted(folders)]:
        names = []
        node = folder
        seen = set()
        while node != "root":
            require(node in folders and node not in seen, "Invalid folder hierarchy")
            seen.add(node)
            names.insert(0, folders[node]["name"])
            node = folders[node].get("parent_id", "root")
        items = get("/files?" + urlencode(dict(folder_id=folder, version=version)))
        for f in items:
            details = f["content_details"]
            yield (names, f["id"], Path(f["filename"]).suffix.lower(), details["sha256_hash"],
                   details["size"])


def summarize(rows, partitioned, known):
    files, sizes, partitions, classes = {}, {}, defaultdict(list), defaultdict(set)
    extensions, frequency = Counter(), Counter()
    for path, key, suffix, sha, size in rows:
        require(UUID.fullmatch(key) and key not in files, "Repeated or invalid file record")
        require(HEX.fullmatch(sha) and type(size) is int and size > 0, "Check publisher checksum")
        require(sizes.setdefault(sha, size) == size, "Conflicting size for a publisher checksum")
        if partitioned:
            require(len(path) == 3 and path[-2] in ("train", "test")
                    and path[-1] and suffix == ".mp4", "Check video folder roles")
            partitions[path[-2]].append(sha)
            classes[sha].add(path[-1])
        else:
            require(not path and suffix in {".txt", ".rar"}, "Check archive release layout")
        extensions[suffix] += 1
        frequency[sha] += 1
        # Fingerprint file membership as well as sizes, without exposing individual records.
        files[key] = [path, suffix, sha, size]
    require(files, "Empty release")
    result = dict(entries=len(files), declaredBytes=sum(x[-1] for x in files.values()),
                  extensions=dict(sorted(extensions.items())), distinctSHA256=len(sizes),
                  repeatedSHA256=sum(n > 1 for n in frequency.values()),
                  extraEntries=len(files)-len(sizes), listingSHA256=intake.digest(files),
                  exactKnownSHA256=len(set(sizes) & known))
    if partitioned:
        require(set(partitions) == {"train", "test"}, "Missing split folder")
        result.update(partitions={k: dict(entries=len(partitions[k]),
                                          distinctSHA256=len(set(partitions[k])))
                                  for k in ("train", "test")},
                      inBoth=len(set(partitions["train"]) & set(partitions["test"])),
                      inMultipleClasses=sum(len(v) > 1 for v in classes.values()))
    return result


def collect():
    counts, known, _, _ = intake.history()
    publishers = {}
    for label, (dataset, version) in RELEASES.items():
        stats = summarize(metadata(dataset, version), label == "production", known)
        publishers[label] = dict(doi=f"10.17632/{dataset}.{version}", **stats)
    return dict(schema=1, scope="publisher-file-metadata-only", previous=counts,
                candidates=publishers, newFieldRecordings=0, newQuietMS=0,
                plan=sha256(intake.PLAN_FILE.read_bytes()).hexdigest(),
                script=sha256(Path(__file__).read_bytes()).hexdigest())


def check(report):
    def natural(n):
        return type(n) is int and n >= 0

    require(intake.exact(report, ["schema", "scope", "previous", "candidates", "newFieldRecordings",
                                  "newQuietMS", "plan", "script"])
            and natural(report["schema"]) and report["schema"] == 1
            and report["scope"] == "publisher-file-metadata-only"
            and natural(report["newFieldRecordings"]) and natural(report["newQuietMS"])
            and report["newFieldRecordings"] == report["newQuietMS"] == 0, "Scope changed")
    require(report["previous"] == intake.history()[0] and
            report["script"] == sha256(Path(__file__).read_bytes()).hexdigest() and
            report["plan"] == sha256(intake.PLAN_FILE.read_bytes()).hexdigest(), "Review history changed")
    require(intake.exact(report["candidates"], RELEASES), "Release list changed")
    for label, (dataset, version) in RELEASES.items():
        row = report["candidates"][label]
        metrics = ["entries", "distinctSHA256", "extraEntries", "repeatedSHA256",
                   "declaredBytes", "exactKnownSHA256"]
        extras = ["partitions", "inBoth", "inMultipleClasses"] if label == "production" else []
        require(intake.exact(row, ["doi", "listingSHA256", "extensions"] + metrics + extras)
                and all(natural(row[k]) for k in metrics), "Unexpected summary field")
        require(row["doi"] == f"10.17632/{dataset}.{version}"
                and HEX.fullmatch(row["listingSHA256"]), "Release or digest changed")
        require(intake.exact(row["extensions"], [".mp4"] if extras else [".rar", ".txt"])
                and all(natural(n) and n > 0 for n in row["extensions"].values())
                and sum(row["extensions"].values()) == row["entries"] ==
                row["distinctSHA256"] + row["extraEntries"] and
                0 < row["distinctSHA256"] <= row["entries"] <= row["declaredBytes"]
                and row["exactKnownSHA256"] <= row["distinctSHA256"]
                and row["repeatedSHA256"] <= min(row["extraEntries"], row["distinctSHA256"])
                and bool(row["repeatedSHA256"]) == bool(row["extraEntries"]), "Inconsistent file counts")
    data = report["candidates"]["production"]
    groups = data["partitions"]
    require(intake.exact(groups, ["train", "test"])
            and natural(data["inBoth"]) and natural(data["inMultipleClasses"])
            and all(intake.exact(g, ["entries", "distinctSHA256"]) and all(map(natural, g.values()))
                    and 0 < g["distinctSHA256"] <= g["entries"]
                    and data["inBoth"] <= g["distinctSHA256"] for g in groups.values())
            and sum(g["entries"] for g in groups.values()) == data["entries"] and
            sum(g["distinctSHA256"] for g in groups.values()) - data["inBoth"] ==
            data["distinctSHA256"] and 0 <= data["inBoth"] <= data["repeatedSHA256"] and
            data["inMultipleClasses"] <= data["repeatedSHA256"], "Inconsistent folder overlap")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--remote", action="store_true", help="Check publisher listings only")
    cli.add_argument("--save", type=Path, help="Save a fresh remote result to a new file below work/")
    args = cli.parse_args()
    if args.save:
        dest = args.save.absolute()
        require(args.remote and dest.resolve() == dest and dest.is_relative_to(ROOT/"work")
                and not dest.exists(), "Use --remote with a new file under work/")
        data = collect()
        check(data)
        dest.parent.mkdir(parents=True, exist_ok=True)
        intake.write_new(dest, data)
    else:
        data = intake.read(REPORT)
        check(data)
        if args.remote:
            require(intake.canonical(data) == intake.canonical(collect()), "Publisher listing changed")
    videos = data["candidates"]["production"]
    print("MP4 entries", videos["entries"], "unique SHA-256", videos["distinctSHA256"],
          "in both folders", videos["inBoth"])
    print("Field recordings added", data["newFieldRecordings"])
