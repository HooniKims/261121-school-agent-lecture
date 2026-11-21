"""영상 프레임에서 빨간 강조 상자의 정확한 위치를 찾는다.

사용: uv run --with pillow python authoring/scripts/find-box.py frame.png x y w h [pad]
(x, y, w, h)로 대략의 영역을 주면, 그 안에서 배경과 다른 픽셀(글자·아이콘·테두리)을 모두 감싸는
가장 작은 사각형을 찾아 pad 만큼 넓힌 "x y w h"를 출력한다. 배경색은 영역 네 모서리의 최빈값으로 잡는다.
"""
import sys
from collections import Counter
from PIL import Image

img = Image.open(sys.argv[1]).convert("RGB")
x, y, w, h = map(int, sys.argv[2:6])
pad = int(sys.argv[6]) if len(sys.argv) > 6 else 8
crop = img.crop((x, y, x + w, y + h))
px = crop.load()
corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
bg = Counter(corners).most_common(1)[0][0]
def far(c):
    return sum(abs(a - b) for a, b in zip(c, bg)) > 60
xs, ys = [], []
for j in range(h):
    for i in range(w):
        if far(px[i, j]):
            xs.append(i); ys.append(j)
if not xs:
    sys.exit("영역 안에 글자가 없다")
bx, by = x + min(xs) - pad, y + min(ys) - pad
bw, bh = max(xs) - min(xs) + 1 + 2 * pad, max(ys) - min(ys) + 1 + 2 * pad
print(bx, by, bw, bh)
