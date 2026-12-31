"""Pack Blender's beauty/glare passes into lossless, transparent V3 atlases."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("input", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

def combine(beauty, glare):
    # Convert the screen pass to a single straight-alpha layer. This preserves
    # the exact RGB contribution on black while avoiding a second GPU layer.
    b, g = beauty.astype(np.float64) / 255, glare.astype(np.float64) / 255
    a, ga = b[:, :, 3], g.max(axis=2)
    alpha = 1 - (1 - a) * (1 - ga)
    color = 1 - (1 - b[:, :, :3] * a[:, :, None]) * (1 - g)
    rgb = np.divide(color, alpha[:, :, None], out=np.zeros_like(color), where=alpha[:, :, None] > 0)
    result = np.clip(np.rint(np.concatenate([rgb, alpha[:, :, None]], axis=2) * 255), 0, 255).astype(np.uint8)
    result[result[:, :, 3] == 0, :3] = 0
    return result

for kind, crop in {"tag": (32, 32, 480, 160), "seal": (48, 40, 464, 184)}.items():
    x0, y0, x1, y1 = crop
    width, height = x1 - x0, y1 - y0
    pitch_x, pitch_y = width + 2, height + 2
    atlas = np.zeros((5 * pitch_y, 7 * pitch_x, 4), dtype=np.uint8)
    for i in range(34):
        raw = args.input / (kind + "-raw")
        with Image.open(raw / f"beauty-{i + 1:04d}.png") as b, Image.open(raw / f"glow-{i + 1:04d}.png") as g:
            frame = combine(np.array(b.convert("RGBA")), np.array(g.convert("RGB")))
        cropped = frame[y0:y1, x0:x1]
        rebuilt = np.zeros_like(frame)
        rebuilt[y0:y1, x0:x1] = cropped
        if not np.array_equal(frame, rebuilt):
            raise ValueError(f"{kind} frame {i}: crop would remove visible pixels")
        x, y = 1 + i % 7 * pitch_x, 1 + i // 7 * pitch_y
        atlas[y:y + height, x:x + width] = cropped
    path = args.output / (kind + "-v3.webp")
    Image.fromarray(atlas, "RGBA").save(path, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    with Image.open(path) as saved:
        if not np.array_equal(atlas, np.array(saved.convert("RGBA"))):
            raise ValueError(f"{kind}: WebP roundtrip changed pixels")
    print(path)
