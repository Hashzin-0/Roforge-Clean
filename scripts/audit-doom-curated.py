#!/usr/bin/env python3
"""Verify curated archives without executing any imported content."""
import hashlib
import json
import io
from pathlib import Path, PurePosixPath
import runpy
import zipfile

ROOT = Path('vaults/doom/archives/curated-game-art')
validate_svg = runpy.run_path('scripts/import-doom-curated.py')['validate_svg']

def sha(data):
    return hashlib.sha256(data).hexdigest()

def main():
    index = json.loads((ROOT/'index.json').read_text())
    rows = [json.loads(line) for line in (ROOT/'manifest.jsonl').read_text().splitlines()]
    assert len(rows) == index['assetCount'] == index['uniqueSha256']
    assert len({r['id'] for r in rows}) == len(rows)
    assert len({r['sha256'] for r in rows}) == len(rows)
    parts = {p['file']: p for p in index['parts']}
    assert len(parts) == len(index['parts'])
    assert {r['archive'] for r in rows} == set(parts)
    for filename, part in parts.items():
        assert Path(filename).name == filename
        if part.get('volumes'):
            chunks = []
            for volume in part['volumes']:
                assert Path(volume['file']).name == volume['file']
                chunk = (ROOT/volume['file']).read_bytes()
                assert len(chunk) == volume['bytes'] and sha(chunk) == volume['sha256']
                chunks.append(chunk)
            data = b''.join(chunks)
        else:
            data = (ROOT/filename).read_bytes()
        assert len(data) == part['bytes'] < 90_000_000
        assert sha(data) == part['sha256']
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            assert archive.testzip() is None
            names = archive.namelist()
            assert len(names) == len(set(names)) == part['entries']
            expected = set()
            for row in (r for r in rows if r['archive'] == filename):
                path = row['path']
                assert not PurePosixPath(path).is_absolute() and '..' not in PurePosixPath(path).parts
                assert row['license'] in ('MIT', 'CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0')
                assert row['source'].startswith('https://')
                expected.add(path)
                payload = archive.read(path)
                assert len(payload) == row['bytes'] and sha(payload) == row['sha256']
                if row['format'] == 'svg':
                    validate_svg(payload)
                elif row['format'] == 'glb':
                    assert payload[:4] == b'glTF' and int.from_bytes(payload[4:8], 'little') == 2
                    assert int.from_bytes(payload[8:12], 'little') == len(payload)
                    expected.add(path + '.LICENSE.md')
                else:
                    raise ValueError('Unexpected format')
            assert set(names) == expected
    print(f"Verified {len(rows)} unique assets in {len(parts)} archives.")

if __name__ == '__main__':
    main()
