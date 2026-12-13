"""Manual review of one pinned generation, one preview per clip."""

from pathlib import Path
import hashlib, json, statistics

source = Path("work/six/captions.json")
notes = {
    "berlin": "Time of day is inferred.",
    "burn": "A second burning house is not established.",
    "fall": "Dancing is not established by a single pose.",
    "fire": "Material of the container is uncertain.",
    "hall": "A stationary train cannot be verified.",
    "helmet": "The ground surface is outside the view.",
    "night": "Motion cannot be confirmed from a still.",
    "paired": "A movie source is not established. This is a composite.",
    "pickup": "The age of the person is not established.",
    "site": "A garden is not established.",
}
captions = json.loads(source.read_text())
expected = "7a7c63aedd29241d181d7a07acbd4eb7faf015812d2f6be6a175b775ff458654"
if (
    hashlib.sha256(
        json.dumps({k: v["text"] for k, v in captions.items()}, sort_keys=True).encode()
    ).hexdigest()
    != expected
):
    raise ValueError("New caption text requires a fresh review")
for k, v in captions.items():
    v["warning"] = notes.get(k)
    v["frameSHA256"] = hashlib.sha256(
        Path("media", k + ".jpg").read_bytes()
    ).hexdigest()
out = dict(
    captions=captions,
    medianMs=statistics.median(v["ms"] for v in captions.values()),
    maxSampledRSS=max(v["rssMiB"] for v in captions.values()),
    flagged=len(notes),
)
print(out["medianMs"], out["maxSampledRSS"])
Path("outputs/captions.json").write_text(json.dumps(out, indent=2) + "\n")
