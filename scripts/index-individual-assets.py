"""Build reproducible catalog shards from audited ZIP sources. No extraction to disk."""
import base64, collections, gzip, hashlib, json, struct, zipfile
from pathlib import Path
from xml.etree import ElementTree

OUT=Path("assets/individual")
ROOT=Path("vaults/doom/archives")
seen=set()
counts=collections.Counter()
shards=[]
def emit(name,rows):
    payload=json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()
    blob=gzip.compress(payload,compresslevel=6,mtime=0)
    assert len(blob)<99000000
    file=name+".json.gz"
    (OUT/file).write_bytes(blob)
    shards.append([file,len(rows),hashlib.sha256(blob).hexdigest()])

def record(z,i,meta,rows):
    assert i.compress_type in (0,8) and 0<i.file_size<=32000000 and not i.flag_bits&1
    b=z.read(i)
    digest=hashlib.sha256(b).digest()
    assert meta.get('sha256',digest.hex())==digest.hex()
    if digest in seen:return
    seen.add(digest)
    ext=Path(i.filename).suffix[1:].lower()
    if ext=='svg':
        assert b'<!' not in b and b'javascript:' not in b.lower()
        for node in ElementTree.fromstring(b).iter():
            assert node.tag.split('}')[-1] in {'svg','path','g','circle','rect','ellipse','line','polyline','polygon','defs','clipPath','mask','linearGradient','radialGradient','stop'}
            assert not any(k.lower().startswith('on') or k.endswith('href') for k in node.attrib)
    if ext=='png':assert b.startswith(b'\x89PNG\r\n\x1a\n')
    z.fp.seek(i.header_offset+26)
    offset=i.header_offset+30+sum(struct.unpack('<HH',z.fp.read(4)))
    category=meta.get('category','')
    if ext=='svg':category='icons'
    elif ext=='bvh':category='animations'
    elif ext in ('fbx','glb'):category='3d'
    elif ext in ('wav','flac','ogg'):category='sfx'
    elif ext=='png':category=category or '2d'
    else:raise ValueError(ext)
    counts[category]+=1
    title=meta.get('display',Path(i.filename).stem).replace('_',' ').replace('-',' ').strip()
    rows.append([base64.b64encode(digest).decode(),title,category,ext,meta['author'],meta['license'],meta['source'],str(Path(z.filename)),offset,i.compress_size,i.file_size,i.compress_type,meta.get('pack') or meta.get('title') or meta.get('description') or meta.get('collection') or ''])
for folder in ['iconify-svg','oga-human-sprites','oga-ui-vfx','oga-audio','oga-historical-sprites-02','quaternius-fbx','quaternius-fbx-more','cmu-motion','curated-audio']:
    root=ROOT/folder
    manifests=collections.defaultdict(dict)
    with (gzip.open(root/'manifest.jsonl.gz','rt') if folder=='iconify-svg' else open(root/'manifest.jsonl')) as lines:
        for line in lines:
            m=json.loads(line)
            if folder=='iconify-svg':m['source']='https://icon-sets.iconify.design/'+m['collection']+'/'+Path(m['path']).stem+'/'
            manifests[m['archive']][m['path']]=m
    rows=[]
    for part in json.loads((root/'index.json').read_text())['parts']:
        path=root/part['file']
        assert hashlib.sha256(path.read_bytes()).hexdigest()==part['sha256']
        with zipfile.ZipFile(path) as z:
            for key,m in manifests.pop(path.name).items():
                record(z,z.getinfo(key),m,rows)
        if len(rows)>=15000:
            emit(folder+'-'+path.stem,rows)
            rows=[]
    assert not manifests
    if rows:emit(folder,rows)
    print(folder,len(seen),flush=True)
rows=[]
for item in json.loads(Path('assets/individual/sources.json').read_text()):
    if not item['slug'].startswith(('game-icons-svg-','oga-')):continue
    with zipfile.ZipFile('public'+item['downloadUrl']) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith(('.svg','.png')):continue
            record(z,i,dict(author=i.filename.split('/')[0] if i.filename.endswith('.svg') else item['author'],license=item['license'],source=item['sourceUrl'],category=item['categories'][0],pack=item['title']),rows)
emit('game-art',rows)
# Renderable Kenney models keep their original relative texture paths.
root=ROOT/'kenney-cc0'
info=json.loads((root/'index.json').read_text())
with gzip.open(root/'manifest.jsonl.gz') as f:
    originals={r['sourcePath']:r['sourceGitBlobSha'] for r in map(json.loads,f)}
textures={}
models={}
for part in info['parts']:
    path=root/part['filename']
    assert hashlib.sha256(path.read_bytes()).hexdigest()==part['sha256']
    rows=[]
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            name=i.filename.removeprefix('kenney/')
            ext=Path(name).suffix.lower()
            if ext not in ('.glb','.png'):continue
            b=z.read(i)
            assert hashlib.sha1(b'blob '+str(len(b)).encode()+bytes(1)+b).hexdigest()==originals[name]
            if name.startswith('3d/') and ext=='.png':
                assert b.startswith(b'\x89PNG\r\n\x1a\n')
                z.fp.seek(i.header_offset+26)
                off=i.header_offset+30+sum(struct.unpack('<HH',z.fp.read(4)))
                textures[name]=dict(path=str(path),offset=off,compressed=i.compress_size,method=i.compress_type,bytes=len(b),sha256=hashlib.sha256(b).hexdigest())
                continue
            if hashlib.sha256(b).digest() in seen:continue
            if ext=='.glb':
                magic,v,size,length,kind=struct.unpack_from('<4sIII4s',b)
                assert magic==b'glTF' and v==2 and size==len(b) and kind==b'JSON'
                doc=json.loads(b[20:20+length])
                if not doc.get('meshes') or any('uri' in x for x in doc.get('buffers',[])):continue
                refs=sorted({im['uri'] for im in doc.get('images',[]) if 'uri' in im})
                if refs:models[hashlib.sha256(b).hexdigest()]=[name,refs]
            group,pack=name.split('/')[:2]
            record(z,i,dict(category=group,author='Kenney',license='CC0 1.0',source=info['sourceReadme']+'/tree/'+info['sourceCommitSha'],pack=pack,display=pack+' · '+Path(name).stem),rows)
    if rows:emit(Path(part['filename']).stem,rows)
deps={}
for digest,(name,refs) in models.items():
    deps[digest]=[dict(name=r,**textures[str(Path(name).parent/r)]) for r in refs]
(OUT/'textures.json.gz').write_bytes(gzip.compress(json.dumps(deps,separators=(',',':')).encode(),mtime=0))
rows=[]
for path in sorted(Path('public/assets/files/sfx').glob('oga10-*.zip')):
    with zipfile.ZipFile(path) as z:
        for item in json.loads(z.read('manifest.json')):
            record(z,z.getinfo(item['path']),item,rows)
if rows:emit('sounds-oga10',rows)
for batch in ['art01','art02','art03','art04']:
    rows=[]
    for path in sorted(Path('public/assets/files/oga-art').glob(batch+'-*.zip')):
        with zipfile.ZipFile(path) as z:
            for item in json.loads(z.read('manifest.json')):
                record(z,z.getinfo(item['path']),item,rows)
    assert rows, 'Lote de arte ausente: '+batch
    emit('game-art-'+batch,rows)
print(counts,len(seen))
(OUT/'index.json').write_text(json.dumps(shards,indent=2)+'\n')
