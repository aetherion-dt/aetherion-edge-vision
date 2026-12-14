"""Frame coverage on 960x540 clips, never ground-truth accuracy."""
import sys
from pathlib import Path
import cv2
from detect import Detector


def evaluate(folder):
    for task, clips in [('fire', ['roof', 'facade']), ('ppe', ['crane', 'platform'])]:
        net = Detector(folder / (task + '.onnx'), [0] if task == 'fire' else [0, 2], .35)
        for clip in clips:
            video = cv2.VideoCapture(f'media/{clip}.mp4')
            assert video.get(cv2.CAP_PROP_FPS) == 20
            counts = {net.names[k]: [0, 0, 0] for k in net.classes}
            for i in range(180):
                ok, frame = video.read()
                assert ok and frame.shape[:2] == (540, 960)
                if i % 4:
                    continue
                full = {a[0] for a in net(frame)}
                strips = {a[0] for x in (0, 420) for a in net(frame[:, x:x+540])}
                for label, row in counts.items():
                    for j, found in enumerate((full, strips, full | strips)):
                        row[j] += int(label in found)
            video.release()
            print(clip, counts, flush=True)


if __name__ == '__main__':
    evaluate(Path(sys.argv[1]))
