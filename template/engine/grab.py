# 从成片抽帧拼表：python engine/grab.py out/proof.mp4 out.png 4.9,5.2,5.3 [列数]
import sys
import cv2
import numpy as np

path, out, ts = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3].split(',')]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6
cap = cv2.VideoCapture(path)
fps = cap.get(cv2.CAP_PROP_FPS)
ims = []
for t in ts:
    cap.set(cv2.CAP_PROP_POS_FRAMES, round(t * fps))
    ok, im = cap.read()
    im = cv2.resize(im, (426, 240), interpolation=cv2.INTER_AREA)
    cv2.putText(im, f'{t:.2f}', (6, 20), 0, .55, (0, 0, 0), 3)
    cv2.putText(im, f'{t:.2f}', (6, 20), 0, .55, (0, 255, 255), 1)
    ims.append(im)
while len(ims) % cols:
    ims.append(np.zeros_like(ims[0]))
cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]))
print(fps, cap.get(cv2.CAP_PROP_FRAME_COUNT))
