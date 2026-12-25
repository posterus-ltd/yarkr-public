#!/usr/bin/env python3
"""Numeric checks on renders, so the loop compares numbers instead of vibes. Needs Pillow (numpy optional).

  measure.py density REF.png RENDER.png [--dark 0.35]   share of dark pixels inside each object's bbox, and the ratio
  measure.py bbox IMG.png                               object bbox on a plain background: x, y, w, h, w/h
  measure.py exposure IMG.png                           clipped highlights, crushed blacks, luminance percentiles

The object is everything that differs from the corner (background) colour by more than --tol (default 0.08).
Exit code 1 when a check fails its default threshold (density ratio < 0.8, clipped > 0.5 %).
"""
import argparse
import sys

from PIL import Image

try:
    import numpy as np
except ImportError:  # pragma: no cover
    np = None


def load(path):
    im = Image.open(path).convert("RGB")
    if np is None:
        sys.exit("numpy is required: pip install numpy pillow")
    return np.asarray(im, dtype=np.float32) / 255.0


def lum(a):
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def object_mask(a, tol):
    corners = np.stack([a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]])
    bg = np.median(corners, axis=0)
    return np.abs(a - bg).max(axis=-1) > tol


def bbox(mask):
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)


def dark_share(a, tol, dark):
    b = bbox(object_mask(a, tol))
    if b is None:
        return 0.0, None
    x, y, w, h = b
    crop = lum(a[y:y + h, x:x + w])
    return float((crop < dark).mean()), b


def main():
    p = argparse.ArgumentParser()
    p.add_argument("cmd", choices=["density", "bbox", "exposure"])
    p.add_argument("images", nargs="+")
    p.add_argument("--tol", type=float, default=0.08)
    p.add_argument("--dark", type=float, default=0.35)
    o = p.parse_args()
    fail = False

    if o.cmd == "density":
        ref, ren = load(o.images[0]), load(o.images[1])
        d_ref, b_ref = dark_share(ref, o.tol, o.dark)
        d_ren, b_ren = dark_share(ren, o.tol, o.dark)
        ratio = d_ren / d_ref if d_ref else float("inf")
        print(f"dark share  reference {d_ref:.3f} bbox {b_ref}")
        print(f"dark share  render    {d_ren:.3f} bbox {b_ren}")
        print(f"ratio {ratio:.2f}  ({'FAIL' if ratio < 0.8 else 'ok'}: needs >= 0.8)")
        fail = ratio < 0.8

    elif o.cmd == "bbox":
        for path in o.images:
            b = bbox(object_mask(load(path), o.tol))
            if b is None:
                print(f"{path}: no object found")
                continue
            x, y, w, h = b
            print(f"{path}: x={x} y={y} w={w} h={h} w/h={w / h:.3f}")

    elif o.cmd == "exposure":
        for path in o.images:
            a = load(path)
            l = lum(a)
            clipped = float((a.max(axis=-1) >= 0.995).mean())
            crushed = float((l <= 0.008).mean())
            p1, p50, p99 = np.percentile(l, [1, 50, 99])
            bad = clipped > 0.005
            fail = fail or bad
            print(f"{path}: clipped {clipped * 100:.2f}% ({'FAIL' if bad else 'ok'}), crushed {crushed * 100:.2f}%, "
                  f"lum p1 {p1:.3f} p50 {p50:.3f} p99 {p99:.3f}")

    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
