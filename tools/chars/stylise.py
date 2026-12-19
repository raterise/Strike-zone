"""Flatten a character atlas towards the game's low-poly look: smooth out photo detail, cut to a small palette per region.
python3 tools/chars/stylise.py chars/vet_a.jpg chars/vet_a.jpg [colours=10]   (run after build_char.py; keeps the layout)"""
import sys, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]; K = int(sys.argv[3]) if len(sys.argv) > 3 else 10
img = cv2.imread(src); out = img.copy(); T = 1024
for y in range(0, img.shape[0], T):
    for x in range(0, img.shape[1], T):
        t = img[y:y + T, x:x + T]
        if t.std() < 2: continue  # empty slot
        small = cv2.resize(t, (T // 2, T // 2), interpolation=cv2.INTER_AREA)
        flat = cv2.pyrMeanShiftFiltering(small, 9, 28)  # merge texture noise into flat patches
        Z = flat.reshape(-1, 3).astype(np.float32)
        _, lab, cen = cv2.kmeans(Z, K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 2, cv2.KMEANS_PP_CENTERS)
        q = cen[lab.flatten()].reshape(flat.shape).astype(np.uint8)
        q = cv2.medianBlur(q, 5)
        hsv = cv2.cvtColor(q, cv2.COLOR_BGR2HSV).astype(np.float32); hsv[..., 1] *= 1.15; hsv[..., 2] = hsv[..., 2] * 1.08 + 6  # a touch brighter and bolder
        q = cv2.cvtColor(hsv.clip(0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
        out[y:y + T, x:x + T] = cv2.resize(q, (T, T), interpolation=cv2.INTER_NEAREST)
cv2.imwrite(dst, out, [cv2.IMWRITE_JPEG_QUALITY, 90]); print('stylised', dst)
