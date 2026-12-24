#!/usr/bin/env python3
"""Reassemble a split ZIP without extracting or executing its contents."""
import argparse
import hashlib
import json
from pathlib import Path

root = Path('vaults/doom/archives/curated-game-art')
parser = argparse.ArgumentParser()
parser.add_argument('archive')
parser.add_argument('destination', type=Path)
args = parser.parse_args()
index = json.loads((root/'index.json').read_text())
part = next((p for p in index['parts'] if p['file'] == args.archive), None)
if not part or not part['volumes']:
    raise SystemExit('Select an archive with volumes in index.json')
chunks = []
for volume in part['volumes']:
    data = (root/volume['file']).read_bytes()
    if len(data) != volume['bytes'] or hashlib.sha256(data).hexdigest() != volume['sha256']:
        raise SystemExit('Invalid volume: ' + volume['file'])
    chunks.append(data)
data = b''.join(chunks)
if len(data) != part['bytes'] or hashlib.sha256(data).hexdigest() != part['sha256']:
    raise SystemExit('Invalid reconstructed archive')
with args.destination.open('xb') as output:
    output.write(data)
