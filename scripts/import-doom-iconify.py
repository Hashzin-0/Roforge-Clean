#!/usr/bin/env python3
"""Import licensed Iconify SVGs as standalone files. No aliases or executable content."""
import argparse,gzip,hashlib,json,re,xml.etree.ElementTree as ET,zipfile
from pathlib import Path
ALLOWED={'g','path','rect','circle','ellipse','line','polyline','polygon','defs','clipPath','mask','linearGradient','radialGradient','stop'}
ATTR={'d','fill','fill-rule','fill-opacity','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','stroke-opacity','opacity','transform','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','points','id','clip-path','clip-rule','mask','offset','stop-color','stop-opacity','gradientUnits','gradientTransform','spreadMethod','fx','fy','fr'}
DENY=re.compile(r'(^|-)(weapon|weapons|gun|guns|rifle|pistol|shotgun|ammo|bullet|sword|knife|blade|bomb|grenade|shuriken|axe|cannon|blaster|missile|rocket|laser|turret|firearm|combat|spear|crossbow|brand|logo)(-|$)',re.I)
def sha(b):return hashlib.sha256(b).hexdigest()
def safe(body):
 if '<!' in body or '<?' in body:return False
 try:root=ET.fromstring('<svg>'+body+'</svg>')
 except ET.ParseError:return False
 for node in list(root.iter())[1:]:
  if node.tag not in ALLOWED or node.text and node.text.strip():return False
  for k,v in node.attrib.items():
   if k not in ATTR or re.search(r'javascript|data:|https?:|[<>]',v,re.I):return False
   if 'url(' in v.lower() and not re.fullmatch(r'url\(#[A-Za-z0-9_-]+\)',v):return False
 return True
def main():
 p=argparse.ArgumentParser();p.add_argument('sources',type=Path);p.add_argument('--output',type=Path,default=Path('vaults/doom/archives/iconify-svg'));p.add_argument('--limit',type=int,default=100000);a=p.parse_args()
 cfg=json.loads(Path('scripts/doom-iconify-sources.json').read_text())
 a.output.mkdir(parents=True,exist_ok=True)
 if any(a.output.iterdir()):raise SystemExit('Output must be empty')
 licdir=a.output/'licenses';licdir.mkdir()
 rows=[];parts=[];seen=set();buf=[];size=0;counts={}
 def flush():
  nonlocal buf,size
  if not buf:return
  name=f'icons-{len(parts)+1:03}.zip'
  with zipfile.ZipFile(a.output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
   for path,data in buf:
    info=zipfile.ZipInfo(path,(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,data)
  raw=(a.output/name).read_bytes()
  parts.append(dict(file=name,bytes=len(raw),sha256=sha(raw),icons=len(buf)))
  buf=[];size=0
 suffix=re.compile(r'-(?:16|20|24|28|32|48|64|filled|fill|regular|outline|outlined|thin|bold|rounded|sharp|solid|duotone|duocolor|line|linear|bulk|light)$')
 def stem(name):
  while suffix.search(name):name=suffix.sub('',name)
  return name
 primary=[];variants=[]
 for s in cfg['sets']:
  prefix=s['prefix']
  raw=(a.sources/(prefix+'.json')).read_bytes()
  lic=(a.sources/(prefix+'.LICENSE.txt')).read_bytes()
  if sha(raw)!=s['sha256'] or sha(lic)!=s['licenseSha256']:raise ValueError('Source checksum '+prefix)
  (licdir/(prefix+'.txt')).write_bytes(lic)
  obj=json.loads(raw);counts[prefix]=0;subjects=set()
  for name,icon in sorted(obj['icons'].items(),key=lambda x:(len(x[0]),x[0])):
   if not re.fullmatch(r'[a-z0-9-]+',name) or DENY.search(name):continue
   if any(icon.get(k) for k in ('rotate','hFlip','vFlip')):continue
   body=icon['body'];w=icon.get('width',obj.get('width',16));h=icon.get('height',obj.get('height',16))
   left=icon.get('left',obj.get('left',0));top=icon.get('top',obj.get('top',0))
   if not all(isinstance(v,(int,float)) and abs(v)<=10000 for v in (w,h,left,top)) or w<=0 or h<=0 or not safe(body):continue
   item=(s,name,body,w,h,left,top,stem(name))
   if stem(name) in subjects:variants.append(item)
   else:primary.append(item);subjects.add(stem(name))
 for s,name,body,w,h,left,top,subject in primary+variants:
  if len(rows)>=a.limit:break
  identity=sha(json.dumps([left,top,w,h,body],separators=(',',':')).encode())
  if identity in seen:continue
  seen.add(identity)
  svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{left} {top} {w} {h}">{body}</svg>\n'.encode()
  path=s['prefix']+'/'+name+'.svg'
  if size+len(svg)+len(path)+100>4_500_000:flush()
  buf.append((path,svg));size+=len(svg)+len(path)+100
  rows.append(dict(path=path,collection=s['prefix'],subject=subject,author=s['author'],license=s['license'],sha256=sha(svg),archive=f'icons-{len(parts)+1:03}.zip'))
  counts[s['prefix']]+=1
 flush()
 with (a.output/'manifest.jsonl.gz').open('wb') as f:
  with gzip.GzipFile(fileobj=f,mode='wb',mtime=0) as g:
   for row in rows:g.write((json.dumps(row,separators=(',',':'),ensure_ascii=False)+'\n').encode())
 index=dict(assetCount=len(rows),unit='unique SVG drawings; styles may depict the same concept',source='https://github.com/iconify/icon-sets',revision=cfg['revision'],collections=[{**s,'imported':counts[s['prefix']]} for s in cfg['sets']],parts=parts)
 (a.output/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
 print('icons',len(rows),'parts',len(parts))
if __name__=='__main__':main()
