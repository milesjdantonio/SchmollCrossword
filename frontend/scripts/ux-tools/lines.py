# finds thin dark horizontal/vertical lines that span most of a screenshot. usage: python lines.py img...
import sys, numpy as np
from PIL import Image
for fn in sys.argv[1:]:
    im = np.asarray(Image.open(fn).convert("L")).astype(float); H, W = im.shape
    rep = []
    for axis, n, other in ((0, H, W), (1, W, H)):
        a = im if axis == 0 else im.T
        for i in range(2, n - 2):
            row = a[i]; nb = (a[i - 2] + a[i + 2]) / 2
            dark = (row < nb - 45)
            # longest run of the dark-line condition
            run = best = 0
            for v in dark:
                run = run + 1 if v else 0; best = max(best, run)
            if best > other * 0.35: rep.append(("row" if axis == 0 else "col", i, best))
    # collapse neighbours
    out = []
    for kind, i, l in rep:
        if out and out[-1][0] == kind and i - out[-1][2] <= 2: out[-1][2] = i; out[-1][3] = max(out[-1][3], l)
        else: out.append([kind, i, i, l])
    print(fn.split("/")[-1], W, H, [(k, a if a == b else f"{a}-{b}", l) for k, a, b, l in out][:12])
