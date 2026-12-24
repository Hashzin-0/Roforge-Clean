#!/usr/bin/env python3
"""Import historical CC0 interface components, effects and original banners."""
import argparse,hashlib,io,json,re,urllib.parse,zipfile
from pathlib import Path,PurePosixPath
from PIL import Image
DENY=re.compile(r'weapon|gun|rifle|pistol|shotgun|ammo|bullet|sword|knife|blade|bomb|grenade|shuriken|cannon|blaster|missile|rocket|laser|explosion|combat|firearm|turret|warfare',re.I)
PREVIEW=re.compile(r'preview|thumbnail|screenshot|demo|readme',re.I)
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('sources',type=Path);p.add_argument('--output',type=Path,default=Path('vaults/doom/archives/oga-ui-vfx'));a=p.parse_args()
 cfg=json.loads(Path('scripts/doom-oga-ui-vfx.json').read_text());a.output.mkdir(parents=True,exist_ok=True)
 if any(a.output.iterdir()):raise SystemExit('Output must be empty')
 seen={json.loads(l)['pixelSha256'] for l in Path('vaults/doom/archives/oga-human-sprites/manifest.jsonl').read_text().splitlines()}
 rows=[];parts=[];buf=[];size=0
 def flush():
  nonlocal buf,size
  if not buf:return
  name=f'ui-vfx-{len(parts)+1:03}.zip'
  with zipfile.ZipFile(a.output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
   for path,b in buf:
    i=zipfile.ZipInfo(path,(1980,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  b=(a.output/name).read_bytes();parts.append(dict(file=name,bytes=len(b),sha256=sha(b),images=len(buf)));buf=[];size=0
 for s in cfg['sources']:
  f=a.sources/(s['repo']+'.zip')
  if sha(f.read_bytes())!=s['sha256']:raise ValueError('Source checksum')
  packs={p['slug']:p for p in s['packs']}
  with zipfile.ZipFile(f) as z:
   root=z.namelist()[0]
   for i in sorted(z.infolist(),key=lambda x:x.filename):
    rel=urllib.parse.unquote(i.filename[len(root):]);c=PurePosixPath(rel).parts
    if i.is_dir() or len(c)<2 or c[0] not in packs or '..' in c or not rel.lower().endswith('.png') or DENY.search(rel) or PREVIEW.search(rel):continue
    pack=packs[c[0]];category=pack['category']
    if category=='banners' and 'banner' not in rel.lower():continue
    if i.file_size>20_000_000:continue
    b=z.read(i)
    try:
     with Image.open(io.BytesIO(b)) as im:
      if im.format!='PNG' or im.width*im.height>16_000_000:continue
      im.load();rgba=im.convert('RGBA');pixel=sha(str(rgba.size).encode()+rgba.tobytes());width,height=rgba.size
    except (ValueError,OSError,Image.DecompressionBombError):continue
    if pixel in seen:continue
    seen.add(pixel);path=s['repo']+'/'+rel
    if buf and size+len(b)+1000>4_500_000:flush()
    buf.append((path,b));size+=len(b)+1000
    rows.append(dict(path=path,category=category,pack=pack['title'],author=pack['author'],source=pack['url'],license='CC0-1.0',revision=s['revision'],sha256=sha(b),pixelSha256=pixel,width=width,height=height,archive=f'ui-vfx-{len(parts)+1:03}.zip'))
 flush()
 (a.output/'manifest.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows))
 from collections import Counter
 (a.output/'index.json').write_text(json.dumps(dict(assetCount=len(rows),categories=dict(Counter(r['category'] for r in rows)),packCount=len({r['source'] for r in rows}),license='CC0-1.0',parts=parts),indent=2)+'\n')
 print(len(rows),'images',len(parts),'parts')
if __name__=='__main__':main()
