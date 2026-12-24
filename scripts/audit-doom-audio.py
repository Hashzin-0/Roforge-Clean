#!/usr/bin/env python3
"""Verify the audio batch without playing or executing imported files."""
import hashlib
import io
import json
from pathlib import Path
import wave
import zipfile

root = Path('vaults/doom/archives/curated-audio')
index = json.loads((root/'index.json').read_text())
rows = [json.loads(s) for s in (root/'manifest.jsonl').read_text().splitlines()]
assert len(rows) == index['assetCount'] == len({r['sha256'] for r in rows})
for part in index['parts']:
    assert Path(part['file']).name == part['file']
    data = (root/part['file']).read_bytes()
    assert len(data) == part['bytes'] < 9_000_000
    assert hashlib.sha256(data).hexdigest() == part['sha256']
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        assert z.testzip() is None
        selected = [r for r in rows if r['archive'] == part['file']]
        assert set(z.namelist()) == {r['path'] for r in selected}
        for row in selected:
            assert row['license'] == 'CC0-1.0' and '..' not in Path(row['path']).parts
            payload = z.read(row['path'])
            assert len(payload) == row['bytes']
            assert hashlib.sha256(payload).hexdigest() == row['sha256']
            with wave.open(io.BytesIO(payload)) as audio:
                assert audio.getnchannels() > 0 and audio.getframerate() > 0
print(f'Verified {len(rows)} audio files.')
