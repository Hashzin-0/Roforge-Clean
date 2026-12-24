#!/usr/bin/env python3
"""Audit every archived PNG and canonical pixel hash without executing content."""
import argparse
import collections
import gzip
import hashlib
import io
import json
from pathlib import Path
import zipfile
from PIL import Image

def sha(data): return hashlib.sha256(data).hexdigest()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path('vaults/doom/archives/pixel-atlas'))
    args=parser.parse_args()
    root=args.root
    index=json.loads((root/'index.json').read_text())
    ids=set(); pixels=set(); subjects=collections.Counter(); groups=collections.Counter()
    for part in index['parts']:
        for field in ('file','manifest'):
            assert Path(part[field]).name==part[field]
        raw=(root/part['file']).read_bytes()
        manifest=(root/part['manifest']).read_bytes()
        assert len(raw)==part['bytes']<9_000_000
        assert sha(raw)==part['sha256'] and sha(manifest)==part['manifestSha256']
        rows=[json.loads(line) for line in gzip.decompress(manifest).splitlines()]
        assert len(rows)==part['count']
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            assert len(z.namelist())==len(set(z.namelist()))==len(rows)
            assert set(z.namelist())=={r['path'] for r in rows}
            for row in rows:
                assert row['id'] not in ids and row['pixelSha256'] not in pixels
                assert row['path']==f"sprites/{row['sourceRow']:07}.png"
                assert row['license']=='CC0-1.0' and row['usageConditions']==index['usageConditions']
                distance=row['minDistanceWithinSubject']
                assert distance is None or distance>=3.6
                data=z.read(row['path'])
                assert len(data)==row['bytes'] and sha(data)==row['sha256']
                with Image.open(io.BytesIO(data)) as im:
                    assert im.format=='PNG' and im.size==(16,16) and im.mode=='RGBA'
                    assert sha(im.tobytes())==row['pixelSha256']
                ids.add(row['id']);pixels.add(row['pixelSha256'])
                subjects[row['subject']]+=1;groups[row['group']]+=1
    assert len(ids)==index['assetCount']>=index['target']
    assert len(subjects)==index['subjectCount']
    report={'verifiedAssets':len(ids),'subjects':len(subjects),'groups':dict(groups),
            'maxVariantsPerSubject':max(subjects.values()),
            'scope':'Distinct pixel hashes; variants share subjects. Visual distance is enforced within each subject.',
            'limitations':'Automated subject labels and visual checks require human review. Commercial use is subject to Krea terms.'}
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__=='__main__':main()
