#!/usr/bin/env python3
"""Verify archive integrity, asset hashes and glTF dependencies for catalog batches."""
import gzip,hashlib,io,json,posixpath,zipfile
from pathlib import Path
ROOT=Path('vaults/doom/archives')
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 for name in ('oga-human-sprites','quaternius-props','oga-audio','iconify-svg','cmu-motion','oga-ui-vfx'):
  root=ROOT/name;index=json.loads((root/'index.json').read_text())
  manifest=root/('manifest.jsonl.gz' if name=='iconify-svg' else 'manifest.jsonl')
  opener=gzip.open if manifest.suffix=='.gz' else open
  with opener(manifest,'rt',encoding='utf8') as f:rows=[json.loads(line) for line in f]
  assert len(rows)==index['assetCount'],name
  bypart={}
  for row in rows:bypart.setdefault(row['archive'],[]).append(row)
  allpaths=set();gltfs=[]
  for part in index['parts']:
   if part.get('segments'):
    chunks=[]
    for segment in part['segments']:
     b=(root/segment['file']).read_bytes()
     assert len(b)==segment['bytes'] and sha(b)==segment['sha256']
     chunks.append(b)
    raw=b''.join(chunks)
   else:raw=(root/part['file']).read_bytes()
   assert len(raw)==part['bytes'] and sha(raw)==part['sha256'],part['file']
   with zipfile.ZipFile(io.BytesIO(raw)) as z:
    names=set(z.namelist());allpaths.update(names)
    assert all(not n.startswith('/') and '..' not in n.split('/') for n in names)
    for row in bypart.get(part['file'],[]):
     b=z.read(row['path']);assert sha(b)==row['sha256'],row['path']
     if row['path'].endswith('.gltf'):
      doc=json.loads(b)
      for item in doc.get('buffers',[])+doc.get('images',[]):
       if 'uri' in item:gltfs.append(posixpath.join(posixpath.dirname(row['path']),item['uri']))
  assert all(p in allpaths for p in gltfs),[p for p in gltfs if p not in allpaths][:5]
  assert set(bypart)<=set(p['file'] for p in index['parts'])
  print(name,len(rows),'OK')
if __name__=='__main__':main()
