"""Fixed negative controls and fire candidate streams at five samples/s."""

from field import model, cv2, json, Path


def main():
    net = model("fire", [0])
    clips = {}
    for name in [
        "fire",
        "burn",
        "works",
        "hall",
        "night",
        "parking",
        "crowd",
        "helmet",
    ]:
        cap = cv2.VideoCapture("media/" + name + ".mp4")
        assert cap.get(5) == 20
        seq = []
        while cap.grab():
            if (int(cap.get(1)) - 1) % 4:
                continue
            ok, frame = cap.retrieve()
            assert ok
            seq.append(
                [
                    [p, *[round(v, 4) for v in box]]
                    for _, p, *box in net(frame)
                    if p >= 0.35
                ]
            )
        clips[name] = seq
        cap.release()
    Path("outputs/signals.json").write_text(
        json.dumps(clips, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
