#!/usr/bin/env python3
"""Copy vetted GitHub docs/source as inert bytes; never execute imports."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

BRANCH = 'fix/anime-td-maps-kim-credit'
ROOT = Path('vaults/doom/content/18 Skills and Agents')
INDEX = Path('vaults/doom/index.json')
LEDGER_DIR = Path('vaults/doom/ingest')
SUFFIXES = {'.md','.mdx','.txt','.json','.jsonl','.yaml','.yml','.toml','.lua','.luau','.py','.sh','.bash','.ts','.tsx','.js','.mjs','.cjs','.css','.html','.xml','.csv','.tsv','.rst','.bats','.svg'}
SOURCES = [
 ('Frxctured/roblox-vfxmith','VFXmith',['skills/','commands/','kit/','library/','catalog/','feedback/'],['LICENSE','THIRD_PARTY.md','README.md','PACK.md','START.md','SECURITY.md','AGENTS.md','.claude-plugin/marketplace.json','.claude-plugin/plugin.json'],[]),
 ('Filhao2019/Roblox-Obsidian-Vault','Filhao2019',['01 Games/','02 Game Design/','03 3D Assets and Models/','04 UI and GUI/','05 Animation and Cutscenes/','06 SFX and Audio/','07 VFX/','08 Coding/','09 Visual References/','10 Reference Workflows/','_Templates/'],['LICENSE','README.md','AGENTS.md','CLAUDE.md','00 Home.md'],[]),
 ('Taneelkins/claude-brain-starter','Taneelkins',['claude/','tools/','vault/','roblox-template/'],['LICENSE','README.md','CLAUDE.md'],['roblox-template/src/shared/Vendor/']),
 ('isaiahagi/roblox-ai','Isaiah',['agents/','docs/','references/','skill/','tools/'],['LICENSE','README.md','CONTRIBUTING.md','CHANGELOG.md'],[]),
 ('WojciechJelen/roblox-dev-kit','WojciechJelen',['commands/','docs/','evals/','install/','lib/','mcp/','scripts/','skills/','tests/'],['LICENSE','README.md','CHANGELOG.md'],[]),
 ('EL4CTEO/roblox-skills','EL4CTEO',['skills/','docs/','scripts/'],['LICENSE','README.md','CHANGELOG.md','CONTRIBUTING.md','AGENTS.md','CLAUDE.md'],[]),
 ('0CE4NS/claude-roblox-gamedev-kit','0CE4NS',['skills/'],['LICENSE','README.md','.claude-plugin/plugin.json','.claude-plugin/marketplace.json'],[]),
 ('andrian-syh/roblox-optimum','roblox-optimum',['skills/','references/','.agent/','.agents/','.claude-plugin/','.cursor/','.codex-plugin/','.devin/','docs/','scripts/'],['LICENSE','README.md','CHANGELOG.md'],[])
]

def download(url):
    headers={'User-Agent':'Roforge-verified-import/1.0','Accept':'application/vnd.github+json'}
    if os.getenv('GITHUB_TOKEN'):
        headers['Authorization']='Bearer '+os.environ['GITHUB_TOKEN']
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=90) as response:
                return response.read(90_000_001)
        except (urllib.error.URLError,TimeoutError):
            if attempt==4: raise
            time.sleep(min(2**attempt*2,20))

def git(*args):
    return subprocess.check_output(['git',*args],text=True).strip()

def blob_hash(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()

def permitted(path,prefixes,exacts,excluded):
    p=PurePosixPath(path)
    return (p.as_posix()==path and not p.is_absolute() and
            all(s not in ('.','..','.git','') for s in path.split('/')) and
            '\\' not in path and '\0' not in path and
            not any(path.startswith(x) for x in excluded) and
            (path in exacts or any(path.startswith(x) for x in prefixes)) and
            (path=='LICENSE' or p.suffix.lower() in SUFFIXES))

def commit_batch(records,pins,n):
    if not records: return
    index=json.loads(INDEX.read_text(encoding='utf-8'))
    mapped={x['path']:x for x in index}
    for x in records:
        if x['destination'] in mapped and mapped[x['destination']]['size']!=x['bytes']:
            raise RuntimeError('Index size mismatch '+x['destination'])
        mapped[x['destination']]={'path':x['destination'],'size':x['bytes'],'kind':'text'}
    INDEX.write_text(json.dumps(sorted(mapped.values(),key=lambda x:x['path']),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    ledger=LEDGER_DIR/f'import-ledger-bulk-{n:04d}.json'
    if ledger.exists(): raise RuntimeError('Ledger collision '+str(ledger))
    ledger.write_text(json.dumps({'batch':f'bulk-{n:04d}','integrity':'byte count and original Git blob SHA verified','sourcePinnedGitTreeShas':pins.copy(),'fileCount':len(records),'bytes':sum(x['bytes'] for x in records),'files':records,'executedImportedContent':False},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    names=[str(Path('vaults/doom/content')/x['destination']) for x in records]
    subprocess.check_call(['git','add','--',*names,str(INDEX),str(ledger)])
    subprocess.check_call(['git','commit','-m',f'feat(doom): verified bulk import {n:04d} ({len(records)} original files)'])
    subprocess.check_call(['git','push','origin',f'HEAD:refs/heads/{BRANCH}'])
    print('COMMITTED',n,len(records),sum(x['bytes'] for x in records),flush=True)

def main():
    if git('branch','--show-current')!=BRANCH or git('status','--porcelain'):
        raise RuntimeError('Importer requires clean checked-out PR branch; never main')
    if not INDEX.is_file(): raise FileNotFoundError(INDEX)
    git('config','user.name','github-actions[bot]')
    git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com')
    n=max((int(x.stem.rsplit('-',1)[-1]) for x in LEDGER_DIR.glob('import-ledger-bulk-*.json')),default=0)+1
    batch=[]; count=0; batch_bytes=0; total=0; pins={}
    for repo,slug,prefixes,exacts,excluded in SOURCES:
        api=f'https://api.github.com/repos/{repo}'
        meta=json.loads(download(api)); branch=meta['default_branch']
        commit=json.loads(download(f'{api}/commits/{urllib.parse.quote(branch,safe="")}'))['sha']
        tr=json.loads(download(f'{api}/git/trees/{commit}?recursive=1'))
        if tr.get('truncated'): raise RuntimeError('Upstream tree truncated: '+repo)
        pins[repo]=tr['sha']; new=0
        source_files=sorted((x for x in tr['tree'] if x.get('type')=='blob' and permitted(x['path'],prefixes,exacts,excluded)),key=lambda x:x['path'])
        for info in source_files:
            if info['size']>=90_000_000: continue
            relative=f'18 Skills and Agents/{slug}/{info["path"]}'
            target=Path('vaults/doom/content')/relative
            if target.exists():
                if target.is_symlink() or not target.is_file() or target.stat().st_size!=info['size'] or blob_hash(target.read_bytes())!=info['sha']:
                    raise RuntimeError('Existing file cannot be overwritten: '+str(target))
                continue
            if total+info['size']>300_000_000:
                commit_batch(batch,pins,n)
                print('300 MB safety budget reached; rerun to resume',flush=True)
                return
            url=f'https://raw.githubusercontent.com/{repo}/{commit}/{urllib.parse.quote(info["path"],safe="/")}'
            data=download(url)
            if len(data)!=info['size'] or blob_hash(data)!=info['sha']:
                raise RuntimeError('Hash mismatch: '+repo+'/'+info['path'])
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(data)
            batch.append({'sourceRepository':repo,'sourcePath':info['path'],'destination':relative,'sourceGitBlobSha':info['sha'],'destinationGitBlobSha':info['sha'],'bytes':len(data),'license':'MIT original source; separate rights for third-party material','executed':False})
            count+=1;new+=1;batch_bytes+=len(data);total+=len(data)
            if len(batch)>=100 or batch_bytes>=18_000_000:
                commit_batch(batch,pins,n)
                batch=[];batch_bytes=0;n+=1
        print('SOURCE',repo,'eligible',len(source_files),'added',new,flush=True)
    commit_batch(batch,pins,n)
    print('IMPORT COMPLETE for defined MIT text/code scope:',count,'files',total,'bytes',flush=True)

if __name__=='__main__': main()
