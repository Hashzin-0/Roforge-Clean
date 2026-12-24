#!/usr/bin/env python3
"""Package selected everyday CMU BVH motions with original notices and attribution."""
import argparse,hashlib,json,re,zipfile
from pathlib import Path
REV='09a07f54f3bbb58797325f009282d0b2048a2871'
DIGEST='7db8a0f0d36ea1062422278d2f70083e882828bb266d20d1c1ff0c4cf70ccd07'
ALLOW=re.compile(r'^(?:walk(?:ing)?|run(?:ning)?|jog(?:ging)?|dance|dancing|sit(?:ting)?|stand(?:ing)?|swim(?:ming)?|crawl(?:ing)?|climb(?:ing)?|jump(?:ing)?|stretch(?:ing)?|idle|wave|waving|turn(?:ing)?|squat(?:ting)?)\b',re.I)
DENY=re.compile(r'weapon|gun|rifle|pistol|shot|shoot|sword|knife|blade|fight|combat|kick|punch|box(?:ing)?\b|martial|throw|hit|strike|attack|war|military|fence',re.I)
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--output',type=Path,default=Path('vaults/doom/archives/cmu-motion'));a=p.parse_args()
 if sha(a.source.read_bytes())!=DIGEST:raise SystemExit('Source checksum mismatch')
 a.output.mkdir(parents=True,exist_ok=True)
 if any(a.output.iterdir()):raise SystemExit('Output must be empty')
 rows=[];parts=[];buf=[];size=0
 def flush():
  nonlocal buf,size
  if not buf:return
  name=f'motion-{len(parts)+1:03}.zip'
  with zipfile.ZipFile(a.output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
   for path,b in buf:
    i=zipfile.ZipInfo(path,(1980,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;out.writestr(i,b)
  raw=(a.output/name).read_bytes();parts.append(dict(file=name,bytes=len(raw),sha256=sha(raw),clips=len(buf)));buf=[];size=0
 with zipfile.ZipFile(a.source) as z:
  root=z.namelist()[0]
  notice=z.read(root+'READMEFIRST.txt')
  (a.output/'READMEFIRST.txt').write_text('\n'.join(line.expandtabs(4).rstrip() for line in notice.decode('utf8', 'replace').splitlines())+'\n')
  index=z.read(root+'cmu-mocap-index-text.txt').decode('latin1')
  files={n.rsplit('/',1)[-1][:-4]:n for n in z.namelist() if n.endswith('.bvh')}
  for line in index.splitlines():
   m=re.match(r'^(\d{2,3}_\d+)\s+(.+)',line)
   if not m or m[1] not in files or not ALLOW.search(m[2]) or DENY.search(m[2]):continue
   b=z.read(files[m[1]])
   if not b.lstrip().startswith(b'HIERARCHY') or b'MOTION' not in b:continue
   if buf and size+len(b)>14_000_000:flush()
   path=m[1]+'.bvh';buf.append((path,b));size+=len(b)
   rows.append(dict(path=path,description=m[2],sha256=sha(b),archive=f'motion-{len(parts)+1:03}.zip',source='https://mocap.cs.cmu.edu/',author='CMU Graphics Lab',license='CMU-MOCAP-TERMS'))
  flush()
 (a.output/'manifest.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
 (a.output/'index.json').write_text(json.dumps(dict(assetCount=len(rows),sourceRepository='una-dinosauria/cmu-mocap',revision=REV,sourceZipSha256=DIGEST,license='CMU-MOCAP-TERMS',terms='https://mocap.cs.cmu.edu/faqs.php',parts=parts),indent=2)+'\n')
 print('clips',len(rows),'parts',len(parts))
if __name__=='__main__':main()
