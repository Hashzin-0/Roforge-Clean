#!/usr/bin/env python3
"""Validate CC0 sprite sheets and frame rectangles without running source code."""
import hashlib
import io
import json
import struct
import zipfile
from pathlib import Path

root=Path('vaults/doom/archives/zuujis-effects')
index=json.loads((root/'index.json').read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
raw=(root/'effects.zip').read_bytes()
assert sha(raw)==index['archiveSha256']
assert len(index['effects'])==index['assetCount']
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert z.testzip() is None
    expected=set()
    for row in index['effects']:
        png=z.read(row['path']);meta=z.read(row['metadataPath'])
        expected.update((row['path'],row['metadataPath']))
        assert sha(png)==row['sha256'] and sha(meta)==row['metadataSha256']
        assert png[:8]==b'\x89PNG\r\n\x1a\n'
        width,height=struct.unpack_from('>II',png,16)
        assert (width,height)==(row['width'],row['height'])
        for x,y,w,h in row['frames']:
            assert 0<=x<x+w<=width and 0<=y<y+h<=height
    assert set(z.namelist())==expected
print(f"Verified {index['assetCount']} animated sprite sheets.")
