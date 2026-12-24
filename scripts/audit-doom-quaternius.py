#!/usr/bin/env python3
"""Verify packaged Quaternius glTF resources and selected motion clips."""
import hashlib
import io
import json
import posixpath
import struct
import zipfile
from pathlib import Path

root=Path('vaults/doom/archives/quaternius-cc0')
def sha(data):return hashlib.sha256(data).hexdigest()
index=json.loads((root/'index.json').read_text())
files=json.loads((root/'files.json').read_text())
rows=[json.loads(s) for s in (root/'manifest.jsonl').read_text().splitlines()]
assert len(rows)==index['assetCount']==len({r['path'] for r in rows})
archives={}
for part in index['parts']:
    assert Path(part['file']).name==part['file']
    raw=(root/part['file']).read_bytes()
    assert len(raw)==part['bytes']<9_000_000 and sha(raw)==part['sha256']
    archives[part['file']]=zipfile.ZipFile(io.BytesIO(raw))
    assert archives[part['file']].testzip() is None
def read(path):
    assert not path.startswith('/') and '..' not in path.split('/')
    f=files[path];data=archives[f['archive']].read(path)
    assert len(data)==f['bytes'] and sha(data)==f['sha256']
    return data
for path in files:read(path)
for r in rows:
    data=read(r['path'])
    assert sha(data)==r['sha256'] and r['license']=='CC0-1.0'
    if r['kind']=='model':
        doc=json.loads(data)
        for dep in r['dependencies']:read(dep)
        for item in doc.get('buffers',[])+doc.get('images',[]):
            if 'uri' in item:assert posixpath.join('nature',item['uri']) in r['dependencies']
    else:
        assert struct.unpack_from('<4sII',data)==(b'glTF',2,len(data))
        n,kind=struct.unpack_from('<I4s',data,12)
        assert kind==b'JSON'
        doc=json.loads(data[20:20+n])
        assert len(doc['animations'])==1 and doc['animations'][0]['name']==r['clip']
        assert doc.get('skins') and doc.get('meshes')
        for v in doc['bufferViews']:
            assert v.get('byteOffset',0)+v['byteLength']<=doc['buffers'][0]['byteLength']
        for a in doc['accessors']:
            if 'bufferView' in a:assert a['bufferView']<len(doc['bufferViews'])
        for s in doc['animations'][0]['samplers']:
            assert s['input']<len(doc['accessors']) and s['output']<len(doc['accessors'])
for z in archives.values():z.close()
print(f"Verified {len(rows)} models and motion clips.")
