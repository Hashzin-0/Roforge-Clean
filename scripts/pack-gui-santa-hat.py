"""Pack 240 Blender RGBA views into the production web atlas (requires Pillow)."""
import argparse
from pathlib import Path
from PIL import Image
parser=argparse.ArgumentParser()
parser.add_argument("frames",type=Path);parser.add_argument("output",type=Path)
args=parser.parse_args()
atlas=Image.new("RGBA",(2240,1344))
for p in range(5):
    for y in range(48):
        image=Image.open(args.frames/f"{p}-{y:02}.png").convert("RGBA")
        if image.size!=(144,144) or not image.getbbox():raise ValueError("Invalid frame")
        index=p*48+y
        atlas.paste(image.resize((112,112),Image.Resampling.LANCZOS),(index%20*112,index//20*112))
args.output.parent.mkdir(parents=True,exist_ok=True)
atlas.save(args.output,quality=87,method=6)
