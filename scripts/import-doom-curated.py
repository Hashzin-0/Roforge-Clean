#!/usr/bin/env python3
"""Import pinned, inert game art into bounded ZIPs. Requires Python 3.10+.
No source code is executed. Run from the repository root.
"""
import argparse
import hashlib
import io
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ICON_COMMIT = '82d948812bfe3f269ef8f731dcdb07b08160edc4'
MODEL_COMMIT = '6927e3f720516e33929f0361d564a2c075f4b3d2'
ICON_URL = f'https://codeload.github.com/game-icons/icons/zip/{ICON_COMMIT}'
MODEL_BASE = f'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/{MODEL_COMMIT}/Models'
# Explicit selection of subjects. Each model's legal notice is checked separately.
MODELS = ['Avocado', 'AnisotropyBarnLamp', 'AntiqueCamera', 'BoxTextured',
          'CesiumMilkTruck', 'Fox', 'BoomBox', 'Lantern', 'WaterBottle',
          'BarramundiFish', 'ToyCar', 'SunglassesKhronos', 'ABeautifulGame',
          'ChairDamaskPurplegold', 'ChronographWatch', 'ClearcoatWicker',
          'CommercialRefrigerator', 'DiffuseTransmissionPlant', 'DiffuseTransmissionTeacup',
          'GlamVelvetSofa', 'GlassHurricaneCandleHolder', 'GlassVaseFlowers',
          'IridescenceAbalone', 'IridescenceLamp', 'IridescentDishWithOlives',
          'LightsPunctualLamp', 'MaterialsVariantsShoe', 'PotOfCoals',
          'ScatterAnemone', 'ScatterPlant', 'SheenChair', 'SheenWoodLeatherSofa',
          'SpecularSilkPouf', 'TrafficCone', 'VirtualCity']
# Icons for environment, inventory, interfaces and game feedback.
GROUPS = {
    'food': 'food fruit apple bread cheese cake candy cookie coffee tea soup fish meat mushroom berry berries pumpkin carrot corn potato milk egg honey wine beer juice drink bottle flask potion cup mug bowl vegetable avocado',
    'nature': 'tree forest leaf leaves flower plant grass seed mountain hill rock stone cave river ocean water sea lake cloud rain snow wind sun moon star fire ice volcano desert earth leaf bamboo branch coral',
    'architecture': 'castle tower house building door window bridge wall village city church temple dungeon ruins fortress gate roof stairs floor furniture chair table bed shelf cabinet lamp lantern candle fence pillar arch column',
    'inventory': 'chest bag backpack pouch box crate barrel key lock coin gold gem jewel crystal diamond ring necklace scroll book map compass hourglass crown shield helmet armor boot glove hat robe cloth fabric tool hammer shovel pickaxe anvil gear cog rope chain bell instrument music drum',
    'interface': 'heart health mana energy stamina eye hand face smile skull trophy medal flag badge rank level star circle square triangle menu button cursor pointer check cross plus minus clock timer calendar notification chat message speech bubble signal wifi volume sound music settings search filter list grid folder file document home save download upload',
    'laboratory': 'science laboratory lab atom molecule cell dna microscope beaker test-tube flask chemical chemistry experiment magnet radiation microscope robot computer circuit chip battery electricity electric lightning plasma telescope satellite planet space astronaut',
    'creatures': 'animal creature dragon monster slime ghost fairy unicorn wolf bear cat dog bird owl bat snake turtle frog rabbit insect spider butterfly bee beetle crab shark whale dolphin fish dinosaur lizard horse deer fox spirit',
    'vehicles': 'car truck bus train boat ship bicycle bike motorcycle airplane plane helicopter spaceship rocket submarine wagon cart wheel tire engine vehicle sail anchor'
}
# Avoid weapons and weapon components in the imported collection.
EXCLUDE = re.compile(r'(^|-)(gun|guns|rifle|pistol|weapon|weapons|sword|swords|blade|dagger|knife|axe|axes|spear|spearhead|bow|arrow|crossbow|cannon|bomb|grenade|bullet|ammo|ammunition|missile|torpedo|mortar|artillery|revolver|shotgun|firearm|firearms|sniper|katana|sabre|saber|machete|halberd|lance|rapier|scythe|sickle|shuriken|kunai|bayonet|taser|mine|explosive|dynamite|rocket-launcher)(-|$)', re.I)
ALLOWED_SVG = {'svg', 'path', 'g', 'circle', 'rect', 'polygon', 'polyline', 'ellipse', 'line', 'defs', 'clipPath', 'mask', 'linearGradient', 'radialGradient', 'stop', 'use'}

def digest(data):
    return hashlib.sha256(data).hexdigest()

def fetch(url, cache):
    path = cache / digest(url.encode())
    if path.exists():
        return path.read_bytes()
    req = urllib.request.Request(url, headers={'User-Agent': 'Roforge-Doom-Importer/1.0'})
    with urllib.request.urlopen(req, timeout=90) as response:
        data = response.read(60_000_001)
    if len(data) > 60_000_000:
        raise ValueError('Download exceeds size limit: ' + url)
    path.write_bytes(data)
    return data

def validate_svg(data):
    if re.search(br'<!DOCTYPE|<!ENTITY|<\?xml-stylesheet', data, re.I):
        raise ValueError('Unsafe SVG declaration')
    root = ET.fromstring(data)
    if root.tag != '{http://www.w3.org/2000/svg}svg':
        raise ValueError('Not SVG')
    for element in root.iter():
        if element.tag.split('}')[-1] not in ALLOWED_SVG:
            raise ValueError('Unexpected SVG element')
        for key, value in element.attrib.items():
            attr = key.split('}')[-1].lower()
            if attr.startswith('on') or 'javascript:' in value.lower() or (attr == 'href' and not value.startswith('#')) or re.search(r'url\((?!#)', value, re.I):
                raise ValueError('Unsafe SVG attribute')

def classify(name):
    tokens = set(name.split('-'))
    scores = [(len(tokens.intersection(words.split())), group) for group, words in GROUPS.items()]
    score, group = max(scores, key=lambda x: x[0])
    return group if score else None

def split_archive(path):
    data = path.read_bytes()
    if len(data) <= 9_000_000:
        return []
    volumes = []
    for offset in range(0, len(data), 9_000_000):
        chunk = data[offset:offset+9_000_000]
        name = f'{path.name}.part{len(volumes)+1:03}'
        (path.parent/name).write_bytes(chunk)
        volumes.append({'file': name, 'bytes': len(chunk), 'sha256': digest(chunk)})
    path.unlink()
    return volumes

def write_zip(path, entries):
    with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in entries:
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    data = path.read_bytes()
    if len(data) >= 90_000_000:
        raise ValueError('Archive too large')
    return {'file': path.name, 'bytes': len(data), 'sha256': digest(data),
            'entries': len(entries), 'volumes': split_archive(path)}

ICON_SOURCES = [
    ('game-icons', 'game-icons/icons', ICON_COMMIT, 'CC-BY-3.0'),
    ('tabler', 'tabler/tabler-icons', 'e38c1c2c9bce814509e68e0da4c02e1438d9231c', 'MIT'),
    ('phosphor', 'phosphor-icons/core', '2b75f3ad12b420c9504ef05df8d2564a28f8500e', 'MIT'),
]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=Path('vaults/doom/archives/curated-game-art'))
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    args.output.mkdir(parents=True, exist_ok=True)
    rows, parts, seen, rejects = [], [], set(), []
    for source_id, repo, commit, license_id in ICON_SOURCES:
        url = f'https://codeload.github.com/{repo}/zip/{commit}'
        with zipfile.ZipFile(io.BytesIO(fetch(url, args.cache))) as source:
            for name in sorted(source.namelist()):
                segments = name.split('/')
                if not name.endswith('.svg'):
                    continue
                if source_id == 'game-icons' and len(segments) == 3:
                    author, filename = segments[1:]
                    if author in ('badges',):
                        continue
                    license_id = 'CC0-1.0' if author in ('viscious-speed', 'zeromancer') else 'CC-BY-3.0'
                elif source_id == 'tabler' and len(segments) == 4 and segments[1:3] == ['icons','outline']:
                    author, filename = 'Paweł Kuna and contributors', segments[-1]
                elif source_id == 'phosphor' and len(segments) == 4 and segments[1:3] == ['assets','regular']:
                    author, filename = 'Phosphor Icons contributors', segments[-1]
                else:
                    continue
                slug = filename[:-4]
                group = classify(slug)
                if not group or EXCLUDE.search(slug):
                    continue
                data = source.read(name)
                try:
                    validate_svg(data)
                except (ValueError, ET.ParseError) as error:
                    rejects.append({'source': name, 'reason': str(error)})
                    continue
                sha = digest(data)
                if sha in seen:
                    continue
                seen.add(sha)
                license_url = {'MIT': f'https://github.com/{repo}/blob/{commit}/LICENSE',
                    'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
                    'CC-BY-3.0': 'https://creativecommons.org/licenses/by/3.0/'}[license_id]
                rows.append({'id': f'{source_id}/{segments[1]}/{slug}' if source_id == 'game-icons' else f'{source_id}/{slug}',
                    'category': '2d', 'group': group, 'format': 'svg', 'author': author,
                    'license': license_id, 'licenseUrl': license_url,
                    'source': f'https://github.com/{repo}/blob/{commit}/' + '/'.join(segments[1:]),
                    'sha256': sha, 'bytes': len(data), 'path': f'icons/{source_id}/{segments[1]}/{filename}',
                    '_data': data})
            notice = next((n for n in source.namelist() if n.count('/') == 1 and n.rsplit('/',1)[-1].lower() in ('license','license.txt')), None)
            if notice:
                (args.output / f'{source_id}-LICENSE.txt').write_bytes(source.read(notice))
    for model in MODELS:
        base = f'{MODEL_BASE}/{model}'
        try:
            notice = fetch(base + '/README.md', args.cache).decode('utf-8')
            legal = notice.split('## Legal', 1)[1].split('<!--', 1)[0]
            licenses = set(re.findall(r'https?://creativecommons.org/(?:publicdomain|licenses)/[^/]+/[^/]+', legal))
            if len(licenses) != 1 or not all('/publicdomain/zero/1.0' in x or '/licenses/by/4.0' in x for x in licenses):
                raise ValueError('License requires individual review')
            if re.search(r'LicenseRef|trademark|logo|non-commercial|by-nc|by-sa', legal, re.I):
                raise ValueError('Additional rights require review')
            data = fetch(base + f'/glTF-Binary/{model}.glb', args.cache)
            if len(data) < 20 or data[:4] != b'glTF' or int.from_bytes(data[4:8], 'little') != 2 or int.from_bytes(data[8:12], 'little') != len(data):
                raise ValueError('Invalid GLB')
            json_size = int.from_bytes(data[12:16], 'little')
            if data[16:20] != b'JSON' or json_size > len(data)-20:
                raise ValueError('Invalid GLB JSON chunk')
            gltf = json.loads(data[20:20+json_size])
            if any('uri' in obj and not obj['uri'].startswith('data:') for kind in ('buffers','images') for obj in gltf.get(kind, [])):
                raise ValueError('External resource')
            sha = digest(data)
            if sha in seen:
                continue
            seen.add(sha)
            lic = next(iter(licenses))
            rows.append({'id': f'khronos/{model}', 'category': '3d', 'group': 'models',
                         'format': 'glb', 'author': 'See accompanying source notice',
                         'license': 'CC0-1.0' if '/zero/' in lic else 'CC-BY-4.0',
                         'licenseUrl': lic, 'source': base + f'/glTF-Binary/{model}.glb',
                         'sha256': sha, 'bytes': len(data), 'path': f'models/{model}.glb',
                         '_data': data, '_notice': notice.encode()})
        except (ValueError, IndexError, OSError) as error:
            rejects.append({'source': model, 'reason': str(error)})
    rows.sort(key=lambda row: row['id'])
    groups, current, size = [], [], 0
    for row in rows:
        if current and (len(current) >= 500 or size + row['bytes'] > 15_000_000):
            groups.append(current)
            current, size = [], 0
        current.append(row)
        size += row['bytes']
    if current:
        groups.append(current)
    for number, group in enumerate(groups, 1):
        entries = []
        filename = f'part-{number:03}.zip'
        for row in group:
            entries.append((row['path'], row.pop('_data')))
            if '_notice' in row:
                entries.append((row['path'] + '.LICENSE.md', row.pop('_notice')))
            row['archive'] = filename
        parts.append(write_zip(args.output / filename, entries))
    with (args.output / 'manifest.jsonl').open('w', encoding='utf-8') as out:
        for row in rows:
            out.write(json.dumps(row, ensure_ascii=False, separators=(',', ':')) + '\n')
    summary = {'assetCount': len(rows), 'uniqueSha256': len(seen), 'parts': parts,
               'sources': {key: commit for key, _, commit, _ in ICON_SOURCES} | {'khronos': MODEL_COMMIT},
               'rejected': rejects, 'scope': 'Curated standalone SVG and GLB files; no aliases counted.'}
    (args.output / 'index.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({'assets': len(rows), 'parts': len(parts), 'rejected': len(rejects)}))

if __name__ == '__main__':
    main()
