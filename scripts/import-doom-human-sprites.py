#!/usr/bin/env python3
"""Package pre-2022 credited OpenGameArt sprite PNGs. Never execute source files."""
import argparse
import hashlib
import io
import json
import re
import urllib.parse
import zipfile
from pathlib import Path, PurePosixPath
from PIL import Image

DENY = re.compile(r'(^|[^a-z])(weapon|weapons|gun|guns|rifle|pistol|shotgun|ammo|bullet|sword|knife|blade|bomb|grenade|shuriken|axe|cannon|blaster|missile|rocket|laser|explosion|attack|combat|fight|fighter|assassin)([^a-z]|$)', re.I)
PREVIEW = re.compile(r'preview|thumbnail|screenshot|sample|demo|readme|cover', re.I)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sources', type=Path, help='Directory of pinned source ZIPs and JSON metadata')
    ap.add_argument('--output', type=Path, default=Path('vaults/doom/archives/oga-human-sprites'))
    args = ap.parse_args()
    config = json.loads(Path('scripts/doom-human-sprites.json').read_text())
    args.output.mkdir(parents=True, exist_ok=True)
    seen_pixels, seen_bytes, rows, parts = set(), set(), [], []
    part, size, entries = None, 0, 0
    def finish():
        nonlocal part, size, entries
        if part:
            name = f'sprites-{len(parts)+1:03d}.zip'
            part.close()
            data = (args.output / name).read_bytes()
            parts.append(dict(file=name, bytes=len(data), sha256=sha(data), images=entries))
            part, size, entries = None, 0, 0
    for source in config['sources']:
        path = args.sources / (source['repo'] + '.zip')
        if sha(path.read_bytes()) != source['sha256']:
            raise ValueError('Source ZIP digest mismatch: ' + source['repo'])
        packs = {p['slug']: p for p in source['packs']}
        with zipfile.ZipFile(path) as z:
            root = z.namelist()[0]
            for info in sorted(z.infolist(), key=lambda i: i.filename):
                rel = urllib.parse.unquote(info.filename[len(root):])
                components = PurePosixPath(rel).parts
                if info.is_dir() or len(components) < 2 or components[0] not in packs:
                    continue
                pack = packs[components[0]]
                if not rel.lower().endswith('.png') or DENY.search(rel) or PREVIEW.search(rel):
                    continue
                if info.file_size > 20_000_000 or '..' in components:
                    continue
                data = z.read(info)
                digest = sha(data)
                if digest in seen_bytes:
                    continue
                try:
                    with Image.open(io.BytesIO(data)) as image:
                        if image.format != 'PNG' or image.width * image.height > 16_000_000:
                            continue
                        image.load()
                        rgba = image.convert('RGBA')
                        pixels = sha(str(rgba.size).encode() + rgba.tobytes())
                except (ValueError, OSError, Image.DecompressionBombError):
                    continue
                if pixels in seen_pixels:
                    continue
                seen_pixels.add(pixels)
                seen_bytes.add(digest)
                dest = source['repo'] + '/' + rel
                if part and size + len(data) + 1024 > 4_500_000:
                    finish()
                if not part:
                    name = f'sprites-{len(parts)+1:03d}.zip'
                    part = zipfile.ZipFile(args.output / name, 'w', zipfile.ZIP_DEFLATED, compresslevel=6)
                part.writestr(dest, data)
                size += len(data) + len(dest.encode()) + 100
                entries += 1
                rows.append(dict(path=dest, title=pack['title'], author=pack['author'],
                                 source=pack['url'], revision=source['revision'],
                                 license='CC0-1.0', sha256=digest, pixelSha256=pixels,
                                 width=rgba.width, height=rgba.height,
                                 archive=f'sprites-{len(parts)+1:03d}.zip'))
    finish()
    with (args.output / 'manifest.jsonl').open('w', encoding='utf8') as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False, separators=(',', ':')) + '\n')
    index = dict(assetCount=len(rows), unit='unique PNG images, including sheets',
                 license='CC0-1.0', sources=[{k:v for k,v in s.items() if k!='packs'} for s in config['sources']], parts=parts)
    (args.output / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps(dict(images=len(rows), parts=len(parts))))
if __name__ == '__main__':
    main()
