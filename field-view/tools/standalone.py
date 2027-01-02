"""Package a portable single-file viewer with no runtime network requests."""
import argparse
import base64
import html
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT.parent / 'motion-stage' / 'assets' / 'vendor'


def embed(key, value, mime='application/json'):
    if '</script' in value.lower():
        raise ValueError('Unsafe script payload in '+key)
    return '<script id="'+key+'" type="'+mime+'">'+value+'</script>'


def build(binary, dest, paired=False):
    if dest.resolve() == (ROOT/'index.html').resolve():
        raise ValueError('Use a separate output file')
    document = (ROOT/'index.html').read_text(encoding='utf-8')
    command = [binary, 'app.mjs', '--bundle', '--format=iife', '--minify',
               '--legal-comments=inline', '--charset=utf8', '--target=es2022',
               '--alias:three='+str(VENDOR/'three.module.js')]
    script = subprocess.check_output(command, cwd=ROOT).decode('utf-8')
    if '</script' in script.lower():
        raise ValueError('Unsafe script')
    document = re.sub(r'<script type="importmap">.*?</script>', '', document)
    document = document.replace('<link rel="stylesheet" href="field.css">',
                                '<style>'+(ROOT/'field.css').read_text(encoding='utf-8')+'</style>')
    document = document.replace('href="../"', 'href="https://vision.atrn.ai/"')
    document = document.replace('<script src="../navigation.js"></script>', '')
    document = document.replace(' data-vision-section="field-view"', '')
    document = document.replace('<meta name="open-city" content="https://city.atrn.ai/">', '')
    if paired:
        document = document.replace('<head>', '<head>\n<meta name="open-city" content="OpenCity.html">', 1)
    payload = [
        embed('field-credits', html.escape((ROOT/'SOURCES.md').read_text(encoding='utf-8')), 'text/plain'),
        embed('code-license', html.escape((ROOT.parent/'LICENSE').read_text(encoding='utf-8')), 'text/plain'),
        embed('three-license', html.escape((VENDOR/'three-license.txt').read_text(encoding='utf-8')), 'text/plain')]
    for f in sorted([*(ROOT/'data').glob('*.json'),*(ROOT.parent/'street'/'data').glob('aura*.json')]):
        payload.append(embed('asset-'+f.stem, f.read_text(encoding='utf-8').strip()))
    for f in sorted((ROOT.parent/'media'/'previews').glob('field-*.jpg')):
        key = 'preview-' + f.stem[6:]
        payload.append(embed(key, 'data:image/jpeg;base64,' + base64.b64encode(f.read_bytes()).decode('ascii'), 'text/plain'))
    for name in ['aerial', 'crowd']:
        media = (ROOT.parent/'media'/(name+'.mp4')).read_bytes()
        payload.append(embed('movie-'+name, 'data:video/mp4;base64,'+base64.b64encode(media).decode('ascii'), 'text/plain'))
    payload.append('<script>'+script+'</script>')
    document = document.replace('<script type="module" src="app.mjs"></script>', '\n'.join(payload))
    dest.parent.mkdir(exist_ok=True, parents=True)
    dest.write_text(document, encoding='utf-8')
    print(dest.name, dest.stat().st_size)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output', type=Path)
    cli.add_argument('--esbuild', default='esbuild')
    cli.add_argument('--open-city', action='store_true', help='Link to an adjacent OpenCity.html')
    args = cli.parse_args()
    build(args.esbuild, args.output, args.open_city)
