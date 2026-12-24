#!/usr/bin/env python3
"""Package verified CC0 Kenney audio from a pinned SparkStream mirror ZIP.
Download the pinned GitHub source archive separately. Never execute its content.
"""
import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path

COMMIT = 'a7a3ee178d2ec48f4354782f244ab777a0e238df'
SOURCE = 'https://github.com/Daarko/sparkstream-sounds'
PACKS = {'UI Audio':'ui-audio', 'Interface Sounds':'interface-sounds',
         'Digital Audio':'digital-audio', 'Sci-Fi Sounds':'sci-fi-sounds',
         'Impact Sounds':'impact-sounds', 'RPG Audio':'rpg-audio', 'Casino Audio':'casino-audio'}
EXCLUDE = re.compile(r'(^|-)(gun|rifle|pistol|weapon|sword|knife|blade|spear|bow|arrow|cannon|bomb|grenade|bullet|ammo|missile|firearm|shotgun|sniper|revolver|katana|axe|axes|grenade|explosion|dynamite|laser|saber|shuriken|kunai|crossbow|taser)(-|$)', re.I)
def sha(b): return hashlib.sha256(b).hexdigest()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    root = Path('vaults/doom/archives/curated-audio')
    root.mkdir(parents=True, exist_ok=True)
    rows, seen, parts, entries, size = [], set(), [], [], 0
    with zipfile.ZipFile(args.source) as source:
        prefix = f'sparkstream-sounds-{COMMIT}/'
        manifest = json.loads(source.read(prefix+'manifest.json'))
        for row in sorted(manifest['sounds'], key=lambda r:r['id']):
            pack = PACKS.get(row['pack'])
            if not pack or row['license'] != 'CC0 1.0' or EXCLUDE.search(row['id']):
                continue
            path = row['file']
            if not re.fullmatch(r'sounds/[a-z0-9-]+/[A-Za-z0-9_-]+\.wav', path):
                continue
            notice = source.read(prefix+'credits/'+pack+'-License.txt')
            if b'creativecommons.org/publicdomain/zero/1.0' not in notice:
                raise ValueError('Missing CC0 notice: '+pack)
            data = source.read(prefix+path)
            if len(data) != row['sizeBytes'] or data[:4] != b'RIFF' or data[8:12] != b'WAVE':
                raise ValueError('Invalid WAV: '+path)
            digest = sha(data)
            if digest in seen: continue
            seen.add(digest)
            if entries and size + len(data) > 8_000_000:
                filename = f'audio-{len(parts)+1:03}.zip'
                with zipfile.ZipFile(root/filename,'w',zipfile.ZIP_DEFLATED) as z:
                    for name, b in entries: z.writestr(zipfile.ZipInfo(name,(1980,1,1,0,0,0)), b, zipfile.ZIP_DEFLATED)
                b=(root/filename).read_bytes()
                parts.append({'file':filename,'bytes':len(b),'sha256':sha(b)})
                entries, size = [], 0
            filename = f'audio-{len(parts)+1:03}.zip'
            entries.append((path,data)); size += len(data)
            rows.append({'id':row['id'],'category':row['category'],'pack':row['pack'],
                'source':SOURCE+'/blob/'+COMMIT+'/'+path,'originalSource':row['sourceUrl'],
                'author':'Kenney Vleugels','license':'CC0-1.0','sha256':digest,
                'bytes':len(data),'path':path,'archive':filename,
                'modification':'WAV conversion by SparkStream mirror'})
            (root/(pack+'-LICENSE.txt')).write_bytes(notice)
        if entries:
            filename = f'audio-{len(parts)+1:03}.zip'
            with zipfile.ZipFile(root/filename,'w',zipfile.ZIP_DEFLATED) as z:
                for name,b in entries: z.writestr(zipfile.ZipInfo(name,(1980,1,1,0,0,0)), b, zipfile.ZIP_DEFLATED)
            b=(root/filename).read_bytes()
            parts.append({'file':filename,'bytes':len(b),'sha256':sha(b)})
    (root/'manifest.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
    (root/'index.json').write_text(json.dumps({'source':SOURCE,'commit':COMMIT,'assetCount':len(rows),
        'parts':parts,'license':'CC0-1.0'},indent=2)+'\n')
    print(f'Imported {len(rows)} audio files in {len(parts)} ZIPs')

if __name__ == '__main__': main()
