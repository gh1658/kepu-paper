# 把静帧拼成联系表：python engine/sheet.py 1.1,10.52,12.4 [列数]  ->  stills/sheet.png
import sys, os
import cv2
import numpy as np

ts = [float(x) for x in sys.argv[1].split(',')]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 4
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'stills')
ims = []
for t in ts:
    im = cv2.resize(cv2.imread(os.path.join(root, f't{t:07.3f}.png')), (640, 360), interpolation=cv2.INTER_AREA)
    cv2.putText(im, f'{t:.2f}', (8, 26), 0, .7, (0, 0, 0), 4)
    cv2.putText(im, f'{t:.2f}', (8, 26), 0, .7, (0, 255, 255), 2)
    ims.append(im)
while len(ims) % cols:
    ims.append(np.zeros_like(ims[0]))
cv2.imwrite(os.path.join(root, 'sheet.png'), np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]))
