"""Single flame cluster per 1 s sample, manually outlined on 240x135 previews.
Each group encloses visible flames (including separated windows), excluding smoke.
Run from the project root after installing the research dependencies.
"""
from field import model
import cv2

TRUTH = {
    'windsor': [(102,62,115,71),(99,63,114,74),(92,68,119,81),(86,61,119,79),
                (90,48,122,76),(86,57,121,76),(85,54,121,72),(89,45,118,64)],
    'grozny': [(66,25,118,69),(75,29,128,72),(75,31,127,78),(71,47,141,86),
               (71,30,125,76),(68,31,121,74),(72,31,126,75),(66,41,120,82)]
}


def iou(box, truth):
    l, t, r, b = (coord * dimension for coord, dimension in zip(box[2:], (240,135,240,135)))
    x, y, u, v = truth
    area = max(0,min(u,r)-max(l,x))*max(0,min(v,b)-max(t,y))
    return area / ((u-x)*(v-y)+(r-l)*(b-t)-area)


if __name__ == '__main__':
    net = model('fire',[0])
    for clip, truth in TRUTH.items():
        video = cv2.VideoCapture('media/'+clip+'.mp4')
        assert video.get(5) == 20
        for threshold in (0.1,0.25):
            video.set(1,0)
            tp = fp = inside = 0
            for i in range(160):
                ok, frame = video.read()
                assert ok
                if i % 20:
                    continue
                predictions = [b for b in net(frame) if b[1] >= threshold]
                x,y,u,v = truth[i//20]
                inside += any(x <= (b[2]+b[4])*120 <= u and y <= (b[3]+b[5])*67.5 <= v
                              for b in predictions)
                matched = any(iou(b,truth[i//20]) >= 0.5 for b in predictions)
                tp += matched
                fp += len(predictions)-matched
            print(clip, threshold, 'TP', tp, 'FP', fp, 'FN', len(truth)-tp, "center", inside)
        video.release()
