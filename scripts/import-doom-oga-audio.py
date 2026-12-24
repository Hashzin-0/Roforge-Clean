#!/usr/bin/env python3
"""Package credited CC0 OpenGameArt sound effects without executing source files."""
import argparse,hashlib,json,re,urllib.parse,zipfile
from pathlib import Path,PurePosixPath
DENY=re.compile(r'(^|[^a-z])(weapon|weapons|gun|guns|rifle|pistol|shotgun|ammo|bullet|sword|knife|blade|bomb|grenade|shuriken|axe|cannon|blaster|missile|rocket|laser|explosion|combat|firearm|turret|war)([^a-z]|$)',re.I)
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('sources',type=Path);p.add_argument('--output',type=Path,default=Path('vaults/doom/archives/oga-audio'));a=p.parse_args()
 config=json.loads(Path('scripts/doom-oga-audio.json').read_text());a.output.mkdir(parents=True,exist_ok=True)
 if any(a.output.iterdir()):raise SystemExit('Output must be empty')
 existing=set()
 old=Path('vaults/doom/archives/curated-audio/manifest.jsonl')
 if old.exists():existing.update(json.loads(line)['sha256'] for line in old.read_text().splitlines())
 rows=[];parts=[];buf=[];size=0
 def flush():
  nonlocal buf,size
  if not buf:return
  name=f'audio-{len(parts)+1:03}.zip'
  with zipfile.ZipFile(a.output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
   for path,b in buf:
    i=zipfile.ZipInfo(path,(1980,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  raw=(a.output/name).read_bytes();parts.append(dict(file=name,bytes=len(raw),sha256=sha(raw),sounds=len(buf)));buf=[];size=0
 for source in config['sources']:
  f=a.sources/(source['repo']+'.zip')
  if sha(f.read_bytes())!=source['sha256']:raise ValueError('Source checksum')
  packs={v['slug']:v for v in source['packs']}
  with zipfile.ZipFile(f) as z:
   root=z.namelist()[0];files={}
   for i in z.infolist():
    rel=urllib.parse.unquote(i.filename[len(root):]);parts_rel=PurePosixPath(rel).parts
    if i.is_dir() or len(parts_rel)<2 or parts_rel[0] not in packs or '..' in parts_rel or DENY.search(rel):continue
    ext=Path(rel).suffix.lower()
    if ext not in ('.wav','.flac','.ogg') or i.file_size>20_000_000:continue
    key=rel[:-len(ext)];priority={'.wav':0,'.flac':1,'.ogg':2}[ext]
    if key not in files or priority<files[key][0]:files[key]=(priority,rel,i)
   for key,(_,rel,i) in sorted(files.items()):
    b=z.read(i)
    if not ((b[:4]==b'RIFF' and b[8:12]==b'WAVE') or b[:4] in (b'fLaC',b'OggS')):continue
    digest=sha(b)
    if digest in existing:continue
    existing.add(digest);pack=packs[rel.split('/')[0]];path=source['repo']+'/'+rel
    if buf and size+len(b)+1000>5_000_000:flush()
    buf.append((path,b));size+=len(b)+1000
    rows.append(dict(path=path,author=pack['author'],title=pack['title'],source=pack['url'],revision=source['revision'],license='CC0-1.0',sha256=digest,archive=f'audio-{len(parts)+1:03}.zip'))
 flush()
 (a.output/'manifest.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows))
 (a.output/'index.json').write_text(json.dumps(dict(assetCount=len(rows),license='CC0-1.0',parts=parts),indent=2)+'\n')
 print('sounds',len(rows),'parts',len(parts))
if __name__=='__main__':main()
