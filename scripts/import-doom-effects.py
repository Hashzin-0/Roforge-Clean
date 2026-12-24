#!/usr/bin/env python3
"""Package selected CC0 environmental sprite sheets with their frame metadata."""
import argparse
import hashlib
import json
import re
import struct
import zipfile
from pathlib import Path

REV='88e94d3c7cc3f2193571ceb69735b62b7d1996f9'
ZIP_SHA='796d066c09351db4146862a9a2cfb0f737c203198b5174ef6f2d18772e563e57'
PREFIX=f'free-game-assets-effects-{REV}/'
NAMES={'earth_heave','fire_pillar','ice_spikes','water_wave','wind_twister',
       'fairy_sparkles','healing_crosses','energy_ring','smoke_ring','water_splash'}
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path)
    args=p.parse_args()
    if sha(args.source.read_bytes())!=ZIP_SHA:raise SystemExit('Source SHA mismatch')
    root=Path('vaults/doom/archives/zuujis-effects')
    if root.exists() and any(root.iterdir()):raise SystemExit('Output must be empty')
    root.mkdir(parents=True,exist_ok=True)
    rows=[]
    with zipfile.ZipFile(args.source) as z, zipfile.ZipFile(root/'effects.zip','w',zipfile.ZIP_DEFLATED) as out:
        for name in sorted(NAMES):
            folder=next(p.rsplit('/',1)[0] for p in z.namelist() if p.endswith('/'+name+'/spritesheet.png'))
            png=z.read(folder+'/spritesheet.png');meta=z.read(folder+'/spritesheet.txt')
            if png[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError('Invalid PNG')
            width,height=struct.unpack_from('>II',png,16)
            frames=[]
            for line in meta.decode().splitlines():
                m=re.fullmatch(r'frame_(\d+)\.png = (\d+) (\d+) (\d+) (\d+)',line.strip())
                if not m:raise ValueError('Invalid frame')
                _,x,y,w,h=map(int,m.groups())
                if not w or not h or x+w>width or y+h>height:raise ValueError('Frame outside sheet')
                frames.append([x,y,w,h])
            for filename,data in [('spritesheet.png',png),('spritesheet.txt',meta)]:
                info=zipfile.ZipInfo(name+'/'+filename,(1980,1,1,0,0,0))
                out.writestr(info,data,zipfile.ZIP_DEFLATED)
            rows.append({'id':name,'path':name+'/spritesheet.png','sha256':sha(png),
                         'metadataPath':name+'/spritesheet.txt','metadataSha256':sha(meta),
                         'width':width,'height':height,'frames':frames,'license':'CC0-1.0',
                         'sourcePath':folder.removeprefix(PREFIX)})
        for filename in ('LICENSE.txt','CREDITS.md'):
            (root/filename).write_text(z.read(PREFIX+filename).decode().replace('\r\n','\n'))
    raw=(root/'effects.zip').read_bytes()
    (root/'index.json').write_text(json.dumps({'source':'https://github.com/zuujis-cc0/free-game-assets-effects',
        'revision':REV,'sourceZipSha256':ZIP_SHA,'archiveSha256':sha(raw),'assetCount':len(rows),
        'effects':rows},indent=2)+'\n')
    print('Imported',len(rows),'animated effects')
if __name__=='__main__':main()
