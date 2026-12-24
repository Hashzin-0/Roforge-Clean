#!/usr/bin/env python3
"""Import visually separated, individually hashed Pixel Art Atlas sprites.
Requires numpy and Pillow. Source is the pinned dataset ZIP, never executable code.
Each sprite is an AI-generated 16x16 variant. See accompanying usage conditions.
"""
import argparse
import gzip
import hashlib
import io
import json
import re
import collections
import tempfile
import zipfile
from pathlib import Path
import numpy as np
from PIL import Image

REV = "bf78f8c8cbafa6d07718111a94d41e2dd79ddaa7"
ZIP_SHA = "6c9771d1f0db422d7f360f3104bef1fc3cfebf87b6caba2dc7b1a6c1bcb7f24b"
SOURCE = "https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m"
TERMS = "https://www.krea.ai/krea-2-licensing"
TARGET = 100000
PART_SIZE = 2500
GROUPS={
 'food': 'apple pear peach plum orange lemon lime banana berry berries cherry grape mango kiwi melon watermelon pumpkin carrot potato tomato onion garlic cabbage lettuce broccoli spinach pepper corn bean beans pea peas mushroom bread toast cake cupcake pie cookie biscuit pastry donut muffin pancake waffle pizza burger sandwich taco burrito sushi rice noodle soup salad stew cheese milk egg butter yogurt cream honey sugar salt spice tea coffee juice soda drink smoothie cocktail wine bottle potion flask cup mug bowl plate food fruit vegetable meal meat chicken fish salmon shrimp lobster crab sushi candy chocolate icecream popsicle pudding',
 'nature': 'tree trees flower flowers plant plants leaf leaves grass bush shrub fern vine cactus succulent aloe agave bamboo blossom rose tulip daisy lily orchid sunflower pine oak maple willow birch palm acacia forest jungle moss lichen seed acorn branch root rock stone boulder pebble crystal gemstone gem mineral ore sand soil mud dirt clay snow ice glacier cloud rain rainbow wind fog sun moon star sky mountain hill valley cave river lake ocean sea waterfall coral reef volcano lava terrain landscape meadow island desert beach shore pond swamp water fire flame ember smoke',
 'creatures': 'cat dog fox wolf bear rabbit hare deer horse pony cow sheep goat pig boar bull yak llama alpaca camel elephant giraffe zebra lion tiger leopard panther monkey gorilla ape sloth panda koala kangaroo otter beaver raccoon squirrel hedgehog mouse rat hamster bat owl eagle hawk raven crow bird duck goose swan chicken penguin parrot flamingo fish shark whale dolphin seal turtle tortoise frog toad lizard snake crocodile alligator dinosaur dragon griffin unicorn phoenix slime ghost fairy goblin golem robot alien creature butterfly bee beetle spider ant snail slug worm jellyfish octopus squid seahorse starfish animal monster spirit moth',
 'architecture': 'house home cottage castle fortress tower palace mansion village city town building cabin hut temple shrine church cathedral monastery library school hospital hotel inn tavern shop market store bakery farm barn stable mill windmill lighthouse bridge gate doorway door window wall roof floor stairs staircase ladder arch pillar column fence courtyard garden balcony gazebo ruin dungeon plaza street road sidewalk pavement tile tileset brick bricks column dome fountain well chimney fireplace hearth oven laboratory lab station hangar warehouse factory greenhouse tent camp campsite campsite terrain backdrop background scenery',
 'inventory': 'chair armchair sofa couch bench stool table desk bed shelf shelves cabinet cupboard dresser wardrobe furniture lamp lantern candle light chandelier clock cushion pillow rug carpet curtain mirror vase pot planter basket crate box chest bag backpack pouch suitcase trunk barrel jar bottle flask potion amulet necklace pendant ring bracelet crown tiara hat hood robe cloak shirt jacket coat pants skirt dress boots shoes sock gloves scarf apron cloth fabric rope chain key lock coin gold silver treasure token scroll book map compass hourglass telescope instrument guitar piano flute harp accordion drum violin trumpet radio speaker camera tool hammer anvil wrench chisel shovel rake hoe sickle saw scissors needle thread spool bucket watering can basket broom broomstick gear cog machine mechanical material metal wood leather paper journal diary bookcase',
 'interface': 'icon symbol indicator button menu cursor badge flag marker pin marker map compass target timer clock calendar hourglass heart health mana energy stamina lightning star sparkle circle square triangle diamond hexagon plus minus check cross question exclamation info warning alert notification message speech bubble chat lock unlock key trophy medal rank level inventory slot frame panel window slider toggle checkbox radio scrollbar scroll bar tab folder file document home settings gear cog search filter list grid arrow cursor pointer volume sound music mute pause play stop signal wifi battery power face smile emotion emoji gauge meter currency gem coin gold crown shield shielded',
 'technology': 'computer laptop desktop monitor keyboard mouse printer tablet phone smartphone television screen console robot android cyborg battery circuit chip processor server antenna satellite telescope microscope flask beaker laboratory lab science atom molecule dna cell chemical magnet electricity electric plasma machine engine motor gadget device reactor generator turbine hologram terminal sensor scanner spaceship rocket vehicle airplane plane aircraft helicopter airship balloon boat ship submarine train tram bus car truck van motorcycle bicycle bike scooter wagon cart wheel tire sailboat boat ambulance tractor rover'
}
EXCLUDE=set('gun guns rifle rifles pistol pistols firearm firearms weapon weapons sword swords blade blades dagger daggers knife knives axe axes spear spears lance halberd mace club rapier katana saber sabre machete bow archer archery crossbow arrow arrows arrowhead bullet bullets ammo ammunition grenade grenades bomb bombs explosive explosives dynamite missile missiles torpedo cannon artillery mortar shell firearm sniper revolver shotgun war military army soldier combat battle battlefield assassin assassination ninja shuriken kunai bayonet taser pistol blaster laser launcher tank warfare rocket grenade mine mines trap swordfish sickle sickles handgun machinegun gunship gunpowder gunpowder armed attack strike kill skull blood gore death skulls'.split())
words={k:set(v.split()) for k,v in GROUPS.items()}
UNSAFE=re.compile(r'gun|sword|rifle|pistol|weapon|grenade|cannon|missile|dagger|crossbow|bayonet|shotgun|shuriken|kunai|katana|sabre|machete|bomb|sickle|sniper|combat|artillery|launcher|assassin|military|warfare|laser|taser|torpedo|ammunition|warrior|soldier|spear|halberd|rapier',re.I)
def classify(s):
 if UNSAFE.search(s) or not re.fullmatch(r'[a-z0-9 ,\x27-]{1,70}',s):return None
 t=set(re.findall(r'[a-z]+',s))
 if t & EXCLUDE:return None
 scores=[(len(t & v),k) for k,v in words.items()]
 n,k=max(scores)
 return k if n else None

def sha(data):
    return hashlib.sha256(data).hexdigest()

def file_sha(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024), b''): h.update(chunk)
    return h.hexdigest()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('--output', type=Path, default=Path('vaults/doom/archives/pixel-atlas'))
    args = parser.parse_args()
    if file_sha(args.source) != ZIP_SHA:
        raise SystemExit('Source archive SHA-256 mismatch')
    if args.output.exists() and any(args.output.iterdir()):
        raise SystemExit('Output directory must be empty')
    args.output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(args.source) as z:
        tmp = Path(tmp)
        for filename in ('tokens.npy','palette.npy','objects.json','LICENSE','README.md'):
            with z.open(filename) as src, (tmp/filename).open('wb') as dst:
                import shutil
                shutil.copyfileobj(src,dst)
        (args.output/'SOURCE-LICENSE.txt').write_text((tmp/'LICENSE').read_text())
        (args.output/'SOURCE-CARD.md').write_bytes((tmp/'README.md').read_bytes())
        objects = json.loads((tmp/'objects.json').read_text())
        tokens = np.load(tmp/'tokens.npy', mmap_mode='r', allow_pickle=False)
        palette = np.load(tmp/'palette.npy', allow_pickle=False).astype(np.uint16)
        if tokens.shape != (len(objects),256) or palette.shape != (4097,3):
            raise ValueError('Unexpected source dimensions')
        eligible = {s:classify(s) for s in set(objects)}
        groups = collections.defaultdict(list)
        for i,s in enumerate(objects):
            if eligible[s]: groups[s].append(i)
        # Four-bit RGB distance, with transparent pixels treated separately.
        q = (palette//16).astype(np.uint16)
        codes = (q[:,0]<<8)|(q[:,1]<<4)|q[:,2]
        codes[0] = 4096
        levels = np.arange(4097,dtype=np.int16)
        rgb = np.stack([(levels>>8)&15,(levels>>4)&15,levels&15],axis=1)
        lut = np.minimum(np.abs(rgb[:,None,:]-rgb[None,:,:]).sum(axis=2),45).astype(np.uint8)
        lut[4096,:]=45; lut[:,4096]=45; lut[4096,4096]=0
        chosen = []
        for subject, ids in sorted(groups.items()):
            ids=np.array(ids,dtype=np.int64)
            valid=(tokens[ids]!=0).sum(axis=1)>=12
            ids=ids[valid]
            if not len(ids): continue
            imgs=codes[tokens[ids]]
            dist=np.full(len(ids),np.inf,dtype=np.float32)
            pos=0
            for rank in range(40):
                if rank and dist[pos]<3.6: break
                chosen.append((rank,subject,int(ids[pos]),None if rank==0 else round(float(dist[pos]),3)))
                dist=np.minimum(dist,lut[imgs,imgs[pos]].mean(axis=1))
                dist[pos]=-1
                pos=int(np.argmax(dist))
        # Interleave subjects so the limit does not bias alphabetic categories.
        chosen.sort()
        rgba_palette=np.column_stack((palette.astype(np.uint8),np.full(len(palette),255,dtype=np.uint8)))
        rgba_palette[0,3]=0
        seen=set(); actual_subjects=set(); parts=[]; batch=[]; batch_no=0; count=0
        def flush():
            nonlocal batch,batch_no
            if not batch: return
            batch_no+=1
            name=f'atlas-{batch_no:03}.zip'
            manifest=f'atlas-{batch_no:03}.jsonl.gz'
            rows=[]
            with zipfile.ZipFile(args.output/name,'w',zipfile.ZIP_STORED,allowZip64=False) as archive:
                for row,png in batch:
                    entry=zipfile.ZipInfo(row['path'],(1980,1,1,0,0,0))
                    archive.writestr(entry,png)
                    rows.append(row)
            data=''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows).encode()
            with (args.output/manifest).open('wb') as f:
                with gzip.GzipFile(filename='',fileobj=f,mode='wb',mtime=0,compresslevel=9) as g: g.write(data)
            parts.append({'file':name,'manifest':manifest,'count':len(rows),
                          'bytes':(args.output/name).stat().st_size,
                          'sha256':file_sha(args.output/name),'manifestSha256':file_sha(args.output/manifest)})
            batch=[]
            print('Batch',batch_no,'assets',count,flush=True)
        for rank,subject,i,distance in chosen:
            pixels=rgba_palette[tokens[i]].reshape(16,16,4)
            pixel_sha=sha(pixels.tobytes())
            if pixel_sha in seen: continue
            seen.add(pixel_sha)
            actual_subjects.add(subject)
            image=Image.fromarray(pixels)
            out=io.BytesIO();image.save(out,format='PNG',compress_level=9)
            png=out.getvalue()
            row={'id':f'atlas-{i:07}','subject':subject,'group':eligible[subject],
                 'sourceRow':i,'variantRank':rank,'minDistanceWithinSubject':distance,
                 'path':f'sprites/{i:07}.png','sha256':sha(png),'pixelSha256':pixel_sha,
                 'bytes':len(png),'license':'CC0-1.0','generatedBy':'Krea 2 Turbo',
                 'usageConditions':TERMS}
            batch.append((row,png));count+=1
            if len(batch)==PART_SIZE: flush()
            if count==TARGET: break
        flush()
        index={'source':SOURCE,'revision':REV,'sourceZipSha256':ZIP_SHA,
               'assetCount':count,'target':TARGET,'subjectCount':len(actual_subjects),
               'license':'CC0-1.0','usageConditions':TERMS,
               'notice':'AI-generated 16x16 sprites; variants share subjects. Krea terms section 2.3 applies to commercial use of outputs.',
               'parts':parts}
        (args.output/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
        if count<TARGET: raise SystemExit(f'Only {count} unique sprites selected')

if __name__=='__main__': main()
