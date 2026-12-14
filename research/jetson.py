"""On-device TensorRT smoke-model microbenchmark. No camera or stream access."""
import argparse
import json
from pathlib import Path
import platform
import shutil
import subprocess
from compare_data import download


def info():
    release = Path('/etc/nv_tegra_release')
    board = Path('/proc/device-tree/model')
    binary = shutil.which('trtexec') or '/usr/src/tensorrt/bin/trtexec'
    return dict(arch=platform.machine(),
                board=board.read_text().strip('\0') if board.exists() else None,
                l4t=release.read_text().splitlines()[0] if release.exists() else None,
                trtexec=binary if Path(binary).is_file() else None)


def command(exe, model):
    return [exe, '--onnx='+str(model), '--fp16', '--warmUp=1000',
            '--duration=20', '--iterations=30']


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--run', action='store_true')
    args = parser.parse_args()
    device = info()
    print(json.dumps(device,indent=2),flush=True)
    if args.run:
        if not (device['trtexec'] and device['l4t'] and device['arch']=='aarch64'):
            raise SystemExit('Missing Jetson Linux or trtexec. No throughput reported.')
        url,digest = json.loads(Path('browser-models.json').read_text())['smoke']
        path = download('https://huggingface.co/'+url,Path('work/ab/smoke.onnx'),digest)
        subprocess.run(command(device['trtexec'],path),check=True)
