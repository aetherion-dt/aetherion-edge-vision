"""Build an offline copy with the existing Edge Vision Three.js and orbit bindings."""

from pathlib import Path
import argparse
import base64
import json
import subprocess


def build(target, esbuild):
    here = Path(__file__).resolve().parent

    def load(name):
        return (here / name).read_text()

    bundle = subprocess.check_output(
        [
            str(esbuild),
            "board.mjs",
            "--bundle",
            "--format=iife",
            "--minify",
            "--target=es2021",
            "--legal-comments=inline",
        ],
        cwd=here,
    ).decode()
    photos = {}
    for key, clip in json.loads(load("observations.json"))["clips"].items():
        for row in clip["frames"]:
            n = row["n"]
            photo = here / "frames" / f"IMG_{key}-frame-{n:04d}.webp"
            photos[key + "-" + str(n)] = (
                "data:image/webp;base64,"
                + base64.b64encode(photo.read_bytes()).decode()
            )
    extra = (
        '<script type="application/json" id="images">'
        + json.dumps(photos, separators=(",", ":"))
        + "</script>"
    )
    extra += (
        '<script type="text/plain" id="extraData">' + load("extra.csv") + "</script>"
    )
    html = load("../../signs.html").replace(
        '<link rel="stylesheet" href="research/signs/signs.css">',
        "<style>" + load("signs.css") + "</style>",
    )
    for tag in (
        '<link rel="icon" href="favicon.ico" sizes="32x32">',
        '<link rel="icon" href="favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="apple-touch-icon.png">',
    ):
        html = html.replace(tag, "")
    html = html.replace(
        '<script src="navigation.js"></script>',
        "<!--\n" + load("../../three-LICENSE.txt") + "\n-->" + extra,
    ).replace(
        '<script type="module" src="research/signs/board.mjs"></script>',
        "<script>" + bundle.replace("</script", "<\\/script") + "</script>",
    )
    if "src=\"research/signs/" in html or 'id="images"' not in html:
        raise ValueError("Unexpected entry page")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("target", type=Path)
    parser.add_argument("--esbuild", default="esbuild")
    args = parser.parse_args()
    build(args.target.resolve(), args.esbuild)
