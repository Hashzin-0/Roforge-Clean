#!/usr/bin/env python3
"""Import CC0 nature models and selected everyday motion from a pinned mirror.
Only data is parsed. No Blender files, scripts or executables are run.
"""
import argparse
import copy
import hashlib
import io
import json
import posixpath
import struct
import urllib.parse
import zipfile
from pathlib import Path

REV='79e0142705db797521f535a6e927f72ef9fadeca'
SOURCE='https://github.com/zuujis-cc0/opengameart-quaternius-3d-art-2'
ZIP_SHA='8e02002f88ccfad358a33b3d7e546d35cca7206c23667edc376117c9fb9b29ce'
PREFIX=f'opengameart-quaternius-3d-art-2-{REV}/'
NATURE=PREFIX+'stylized-nature-megakit/stylized_nature_megakitstandard/'
MOTION=PREFIX+'universal-animation-library/universal_animation_librarystandard/Animation Library[Standard]/'
SAFE={'Crouch_Fwd_Loop','Crouch_Idle_Loop','Dance_Loop','Idle_Loop',
      'Idle_Talking_Loop','Jog_Fwd_Loop','Jump_Land','Jump_Loop','Jump_Start',
      'Sitting_Enter','Sitting_Exit','Sitting_Idle_Loop','Sitting_Talking_Loop',
      'Sprint_Loop','Swim_Fwd_Loop','Swim_Idle_Loop','Walk_Formal_Loop','Walk_Loop'}

def sha(b): return hashlib.sha256(b).hexdigest()
def file_sha(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()
def align(data):
    data.extend(b'\0'*(-len(data)%4))
def encode_glb(doc, binary):
    text=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    text+=b' '*(-len(text)%4)
    binary=bytes(binary)+b'\0'*(-len(binary)%4)
    total=12+8+len(text)+8+len(binary)
    return (struct.pack('<4sII',b'glTF',2,total)+struct.pack('<I4s',len(text),b'JSON')+
            text+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
def decode_glb(data):
    magic,version,total=struct.unpack_from('<4sII',data)
    if (magic,version,total)!=(b'glTF',2,len(data)):raise ValueError('Invalid GLB')
    n,kind=struct.unpack_from('<I4s',data,12)
    if kind!=b'JSON':raise ValueError('Expected JSON')
    doc=json.loads(data[20:20+n])
    m,kind=struct.unpack_from('<I4s',data,20+n)
    if kind!=b'BIN\0':raise ValueError('Expected binary')
    return doc,data[28+n:28+n+m]
def motion_glb(original,binary,name):
    doc=copy.deepcopy(original)
    doc['animations']=[a for a in doc['animations'] if a.get('name')==name]
    if len(doc['animations'])!=1 or doc.get('extensionsUsed') or doc.get('images'):
        raise ValueError('Unsupported animation')
    accessors=doc['accessors'];views=doc['bufferViews']
    new_access=[];new_views=[];out=bytearray();amap={};vmap={}
    def view(i):
        if i not in vmap:
            v=copy.deepcopy(views[i])
            if v['buffer']!=0 or v.get('extensions'):raise ValueError('Unsupported buffer view')
            start=v.get('byteOffset',0);size=v['byteLength']
            if start+size>len(binary):raise ValueError('Invalid buffer view')
            align(out);v['byteOffset']=len(out);out.extend(binary[start:start+size])
            vmap[i]=len(new_views);new_views.append(v)
        return vmap[i]
    def accessor(i):
        if i not in amap:
            a=copy.deepcopy(accessors[i])
            if 'bufferView' in a:a['bufferView']=view(a['bufferView'])
            if 'sparse' in a:
                for key in ('indices','values'):
                    a['sparse'][key]['bufferView']=view(a['sparse'][key]['bufferView'])
            amap[i]=len(new_access);new_access.append(a)
        return amap[i]
    for mesh in doc.get('meshes',[]):
        for prim in mesh['primitives']:
            if prim.get('extensions'):raise ValueError('Unsupported primitive')
            if 'indices' in prim:prim['indices']=accessor(prim['indices'])
            for attrs in [prim['attributes']]+prim.get('targets',[]):
                for key,value in attrs.items():attrs[key]=accessor(value)
    for skin in doc.get('skins',[]):
        if 'inverseBindMatrices' in skin:skin['inverseBindMatrices']=accessor(skin['inverseBindMatrices'])
    for anim in doc['animations']:
        for sampler in anim['samplers']:
            for key in ('input','output'):sampler[key]=accessor(sampler[key])
    doc['accessors']=new_access;doc['bufferViews']=new_views
    doc['buffers']=[{'byteLength':len(out)}]
    return encode_glb(doc,out)
def main():
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path)
    p.add_argument('--output',type=Path,default=Path('vaults/doom/archives/quaternius-cc0'))
    args=p.parse_args()
    if file_sha(args.source)!=ZIP_SHA:raise SystemExit('Source SHA-256 mismatch')
    if args.output.exists() and any(args.output.iterdir()):raise SystemExit('Output must be empty')
    args.output.mkdir(parents=True,exist_ok=True)
    assets=[];parts=[];files={};batch=[];size=0;pending={}
    def flush():
        nonlocal batch,size
        if not batch:return
        name=f'quaternius-{len(parts)+1:03}.zip'
        with zipfile.ZipFile(args.output/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for path,data in batch:
                z.writestr(zipfile.ZipInfo(path,(1980,1,1,0,0,0)),data,zipfile.ZIP_DEFLATED)
                files[path]={'archive':name,'bytes':len(data),'sha256':sha(data)}
        raw=(args.output/name).read_bytes()
        if len(raw)>9_000_000:raise ValueError('Archive too large')
        parts.append({'file':name,'bytes':len(raw),'sha256':sha(raw)})
        batch=[];size=0
    def add(path,data):
        nonlocal size
        if path in files or path in pending:raise ValueError('Duplicate path')
        if len(data)>7_000_000:raise ValueError('Single resource too large')
        if size+len(data)>7_000_000 and batch:flush()
        batch.append((path,data));pending[path]=True;size+=len(data)
    with zipfile.ZipFile(args.source) as z:
        licenses=[z.read(NATURE+'License_Standard.txt'),z.read(MOTION+'License.txt')]
        if not all(b'publicdomain/zero/1.0' in b for b in licenses):raise ValueError('CC0 notice missing')
        for name,data in zip(('nature-LICENSE.txt','animation-LICENSE.txt'),licenses):
            (args.output/name).write_text('\n'.join(s.rstrip() for s in data.decode().splitlines())+'\n')
        resources={}
        for path in sorted(z.namelist()):
            if not path.startswith(NATURE+'glTF/') or not path.endswith('.gltf'):continue
            data=z.read(path);doc=json.loads(data)
            name=posixpath.basename(path)
            deps=[]
            for item in doc.get('buffers',[])+doc.get('images',[]):
                uri=item.get('uri')
                if not uri:continue
                uri=urllib.parse.unquote(uri)
                if ':' in uri or '/' in uri or '\\' in uri or uri in ('.','..'):
                    raise ValueError('Unexpected dependency')
                dep='nature/'+uri
                deps.append(dep)
                resources[dep]=z.read(posixpath.dirname(path)+'/'+uri)
            out='nature/'+name
            add(out,data)
            assets.append({'path':out,'sourcePath':path.removeprefix(PREFIX),'kind':'model',
                           'dependencies':sorted(set(deps)),'sha256':sha(data),'license':'CC0-1.0'})
        for path,data in sorted(resources.items()):add(path,data)
        source=MOTION+'Godot/AnimationLibrary_Godot_Standard.glb'
        raw=z.read(source)
        if sha(raw)!='1b7bf67866360665426bb99e4c71bd619f19b408453c24e30f0c3071601eee5c':
            raise ValueError('Unexpected animation source')
        doc,binary=decode_glb(raw)
        if {a['name'] for a in doc['animations']} & SAFE != SAFE:raise ValueError('Missing clips')
        for name in sorted(SAFE):
            data=motion_glb(doc,binary,name);path='motion/'+name+'.glb'
            add(path,data)
            assets.append({'path':path,'sourcePath':source.removeprefix(PREFIX),'kind':'animation',
                           'clip':name,'dependencies':[],'sha256':sha(data),'license':'CC0-1.0'})
        flush()
    for asset in assets:asset['archive']=files[asset['path']]['archive']
    (args.output/'manifest.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in assets))
    (args.output/'files.json').write_text(json.dumps(files,indent=2)+'\n')
    (args.output/'index.json').write_text(json.dumps({'source':SOURCE,'revision':REV,'sourceZipSha256':ZIP_SHA,
        'author':'Quaternius','license':'CC0-1.0','assetCount':len(assets),'parts':parts},indent=2)+'\n')
    print('Imported',len(assets),'assets in',len(parts),'parts')
if __name__=='__main__':main()
