#!/usr/bin/env python3
"""Package CC0 glTF props and their declared local dependencies from a pinned source."""
import hashlib,json,posixpath,urllib.parse,zipfile
from pathlib import Path
import argparse
REV='dda1b40070b1a3a40711713a373caf404405108d'
DENY=__import__('re').compile(r'weapon|gun|rifle|pistol|sword|knife|blade|axe|bomb|grenade|missile|rocket|laser|cannon|turret|blaster|shuriken|ammo|bullet|combat|warfare',__import__('re').I)
PACKS={'fantasy-props-megakit','medieval-village-megakit','modular-sci-fi-megakit','sci-fi-essentials-kit'}
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 p=argparse.ArgumentParser()
 p.add_argument('source',type=Path);p.add_argument('--output',type=Path,default=Path('vaults/doom/archives/quaternius-props'))
 a=p.parse_args()
 config=json.loads(Path('scripts/doom-quaternius-props.json').read_text())
 if sha(a.source.read_bytes())!=config['sha256']:raise SystemExit('Source checksum mismatch')
 a.output.mkdir(parents=True,exist_ok=True)
 if any(a.output.iterdir()):raise SystemExit('Output must be empty')
 rows=[];parts=[];pending={};models=0;added=set();cache={};missing=[]
 def flush():
  nonlocal pending,models
  if not pending:return
  name=f'props-{len(parts)+1:03}.zip'
  with zipfile.ZipFile(a.output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
   for path,data in sorted(pending.items()):
    info=zipfile.ZipInfo(path,(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
    out.writestr(info,data)
  b=(a.output/name).read_bytes()
  parts.append(dict(file=name,bytes=len(b),sha256=sha(b),models=models))
  pending={};models=0
 with zipfile.ZipFile(a.source) as z:
  root=z.namelist()[0]
  lookup={urllib.parse.unquote(i.filename[len(root):]):i for i in z.infolist() if not i.is_dir()}
  licenses={}
  for path,i in lookup.items():
   if path.split('/')[0] in PACKS and path.lower().endswith('.txt'):
    data=z.read(i)
    if b'publicdomain/zero/1.0' in data:licenses[path.split('/')[0]]=data
  if set(licenses)!=PACKS:raise ValueError('Missing CC0 notice')
  for pack in sorted(PACKS):
   for path in sorted(lookup):
    if not path.startswith(pack+'/') or not path.lower().endswith('.gltf') or DENY.search(path):continue
    data=z.read(lookup[path]);doc=json.loads(data)
    if not doc.get('meshes') or doc.get('extensionsRequired'):continue
    base=posixpath.dirname(path);deps={}
    for item in doc.get('buffers',[])+doc.get('images',[]):
     uri=urllib.parse.unquote(item.get('uri',''))
     if not uri:continue
     if ':' in uri or '\\' in uri or '/' in uri or uri in ('.','..'):raise ValueError('Unsafe resource URI')
     dep=base+'/'+uri
     if dep not in lookup:
      matches=[k for k in lookup if k.startswith(pack+'/') and posixpath.basename(k)==uri]
      matches.sort(key=lambda k:(k.count('/'),len(k)))
      if not matches:
       missing.append(path);deps=None;break
      best=matches[0]
     else:best=dep
     if not dep.lower().endswith(('.bin','.png','.jpg','.jpeg')):raise ValueError('Unexpected resource')
     if best not in cache:cache[best]=z.read(lookup[best])
     deps[dep]=cache[best]
    if deps is None:continue
    extra={k:v for k,v in {path:data,**deps,pack+'/LICENSE.txt':licenses[pack]}.items() if k not in added}
    if pending and sum(len(v) for v in pending.values())+sum(len(v) for k,v in extra.items() if k not in pending)>6_000_000:flush()
    pending.update(extra);added.update(extra);models+=1
    rows.append(dict(path=path,pack=pack,kind='model',author='Quaternius',license='CC0-1.0',
                     sha256=sha(data),dependencies=sorted(deps),archive=f'props-{len(parts)+1:03}.zip',
                     source=config['packs'][pack],revision=REV,animationCount=len(doc.get('animations',[]))))
  flush()
 for part in parts:
  if part['bytes']<=6_000_000:continue
  file=a.output/part['file'];raw=file.read_bytes();segments=[]
  for offset in range(0,len(raw),5_000_000):
   chunk=raw[offset:offset+5_000_000];name=part['file']+f'.part{len(segments)+1:03}'
   (a.output/name).write_bytes(chunk);segments.append(dict(file=name,bytes=len(chunk),sha256=sha(chunk)))
  file.unlink();part['segments']=segments
 (a.output/'manifest.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
 (a.output/'index.json').write_text(json.dumps(dict(assetCount=len(rows),sourceRepository='zuujis-cc0/opengameart-quaternius-3d-art',revision=REV,license='CC0-1.0',missingDependencies=sorted(set(missing)),parts=parts),indent=2)+'\n')
 print(len(rows),'models',len(parts),'parts')
if __name__=='__main__':main()
