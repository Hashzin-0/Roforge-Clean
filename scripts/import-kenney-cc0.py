#!/usr/bin/env python3
"""Package complete Kenney CC0 mirror into lossless, SHA-verified ZIP parts.

Original file paths and bytes are preserved in independent ZIP archives.
Never execute imported scripts, images, models, ZIPs or other asset content.
"""
import gzip
import hashlib
import json
from pathlib import Path, PurePosixPath
import subprocess
import sys
import zipfile

BRANCH = 'fix/anime-td-maps-kim-credit'
SOURCE_COMMIT = '3694c6879e487c108f55677be7dd2ca75b07cc3b'
SOURCE_REPO = 'shorepine/kenney'
LICENSE = 'CC0-1.0'
CHUNK_MAX = 38_000_000
OUTPUT = Path('vaults/doom/archives/kenney-cc0')
SOURCE_ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('/tmp/kenney')
ALLOWED_PREFIX = ('2d/', '3d/', 'icons/', 'ui/')
ALLOWED_EXACT = ('LICENSE.txt', 'README.md', 'index.tsv')


def run(*args):
    return subprocess.check_output(args, text=True).strip()


def blob_sha(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def commit_file(path, number):
    subprocess.check_call(['git', 'add', '--', str(path)])
    subprocess.check_call(['git', 'commit', '-m', f'feat(doom): importar Kenney CC0 ZIP {number:03d} íntegro'])
    subprocess.check_call(['git', 'push', 'origin', f'HEAD:refs/heads/{BRANCH}'])


def main():
    if run('git', 'branch', '--show-current') != BRANCH:
        raise RuntimeError('Refusing checkout outside PR branch')
    if run('git', 'status', '--porcelain'):
        raise RuntimeError('Unclean Roforge checkout')
    if run('git', '-C', str(SOURCE_ROOT), 'rev-parse', 'HEAD') != SOURCE_COMMIT:
        raise RuntimeError('Source commit differs from license-verified source')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    subprocess.check_call(['git','config','user.name','github-actions[bot]'])
    subprocess.check_call(['git','config','user.email','41898282+github-actions[bot]@users.noreply.github.com'])
    tree = subprocess.check_output(['git','-C',str(SOURCE_ROOT),'ls-tree','-rz','HEAD'])
    files = []
    for record in tree.split(b'\x00'):
        if not record:
            continue
        meta, raw_path = record.split(b'\t', 1)
        mode, typ, sha = meta.split(b' ')
        path = raw_path.decode('utf-8')
        p = PurePosixPath(path)
        if typ != b'blob' or mode not in (b'100644',b'100755'):
            raise ValueError('Unexpected Git mode or type: ' + path)
        if (p.is_absolute() or p.as_posix()!=path or
            any(s in ('','.', '..', '.git') for s in path.split('/'))):
            raise ValueError('Unsafe path: ' + path)
        if not (path in ALLOWED_EXACT or any(path.startswith(pre) for pre in ALLOWED_PREFIX)):
            # The mirror build tool is not needed to reproduce its exported assets.
            continue
        size = (SOURCE_ROOT / path).stat().st_size
        if size > CHUNK_MAX:
            raise ValueError('Oversized mirror file: ' + path)
        files.append((path, sha.decode('ascii'), size))
    files.sort(key=lambda r:r[0])
    if len(files) < 50_000:
        raise RuntimeError('Source appears incomplete (expected over 50,000 originals)')
    parts = []
    current = []
    current_bytes = 0
    for item in files:
        if current and current_bytes + item[2] > CHUNK_MAX:
            parts.append(current)
            current = []
            current_bytes = 0
        current.append(item)
        current_bytes += item[2]
    if current:
        parts.append(current)
    manifest = []
    archive_info = []
    for part_no, group in enumerate(parts, 1):
        filename = f'kenney-cc0-{part_no:03d}.zip'
        archive = OUTPUT / filename
        # Reproducible archives; file contents remain byte-for-byte unchanged.
        archive_tmp = OUTPUT / (filename + '.tmp')
        with zipfile.ZipFile(archive_tmp, mode='w', compression=zipfile.ZIP_STORED, allowZip64=False) as z:
            for rel, expected_sha, size in group:
                source_path = SOURCE_ROOT / rel
                if source_path.is_symlink() or not source_path.is_file():
                    raise ValueError('Symlink or non-file: ' + rel)
                data = source_path.read_bytes()
                if len(data) != size or blob_sha(data) != expected_sha:
                    raise ValueError('Source content altered: ' + rel)
                zipinfo = zipfile.ZipInfo('kenney/' + rel, date_time=(1980, 1, 1, 0, 0, 0))
                zipinfo.compress_type = zipfile.ZIP_STORED
                zipinfo.external_attr = 0o100644 << 16
                z.writestr(zipinfo, data)
                manifest.append({'sourcePath':rel,'archive':filename,'bytes':size,'sourceGitBlobSha':expected_sha})
        with zipfile.ZipFile(archive_tmp) as z:
            if z.testzip() is not None or len(z.namelist()) != len(group):
                raise RuntimeError('Zip CRC or entry-count mismatch: ' + filename)
        contents = archive_tmp.read_bytes()
        digest = hashlib.sha256(contents).hexdigest()
        archive_info.append({'filename':filename,'fileCount':len(group),'uncompressedBytes':sum(x[2] for x in group),'size':len(contents),'sha256':digest})
        if len(contents) >= 95_000_000:
            raise RuntimeError('Archive exceeds conservative GitHub size limit')
        if archive.exists():
            if hashlib.sha256(archive.read_bytes()).hexdigest() != digest:
                raise RuntimeError('Existing ZIP collision: '+filename)
            archive_tmp.unlink()
            print('ALREADY IMPORTED',filename,flush=True)
        else:
            archive_tmp.replace(archive)
            commit_file(archive,part_no)
            print('IMPORTED',filename,len(group),'files',len(contents),'bytes',flush=True)
    manifest_path = OUTPUT / 'manifest.jsonl.gz'
    data = b''.join((json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n').encode('utf-8') for row in manifest)
    with manifest_path.open('wb') as out:
        with gzip.GzipFile(fileobj=out,mode='wb',filename='',mtime=0,compresslevel=9) as gz:
            gz.write(data)
    summary = {'sourceRepository':SOURCE_REPO,'sourceCommitSha':SOURCE_COMMIT,'license':LICENSE,'creator':'Kenney','licenseUrl':'https://creativecommons.org/publicdomain/zero/1.0/',
               'sourceReadme':'https://github.com/shorepine/kenney','fileCount':len(manifest),'uncompressedBytes':sum(x['bytes'] for x in manifest),'parts':archive_info,
               'exclusions':'Mirror intentionally excludes original FBX-only skinned character kits, spritesheets, previews, vectors and files >2 MB; this is full mirror, not complete official Kenney inventory.'}
    (OUTPUT/'index.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (OUTPUT/'README.md').write_text('# Kenney CC0 — arquivos originais em ZIP sem perdas\n\nOrigem: https://github.com/shorepine/kenney, commit '+SOURCE_COMMIT+'; criador: Kenney https://kenney.nl; licença CC0 1.0.\n\nArquivos preservados byte a byte, no caminho \x60kenney/<original>\x60. Consulte \x60index.json\x60 para quantidade, partes e SHA-256 e \x60manifest.jsonl.gz\x60 para o SHA Git e tamanho de cada arquivo. Os ZIPs são independentes; cada parte contém arquivos completos. Não há execução automática de modelos ou scripts.\n\nA fonte espelhada exclui recursos FBX-only e alguns formatos, portanto não representa todo o catálogo oficial Kenney.\n',encoding='utf-8')
    subprocess.check_call(['git','add','--',str(manifest_path),str(OUTPUT/'index.json'),str(OUTPUT/'README.md')])
    if subprocess.call(['git','diff','--cached','--quiet']) == 0:
        print('ALREADY COMPLETE: metadata and all archives unchanged',flush=True)
        return
    subprocess.check_call(['git','commit','-m',f'docs(doom): confirmar {len(manifest)} arquivos Kenney CC0 com SHA e índice de ZIPs'])
    subprocess.check_call(['git','push','origin',f'HEAD:refs/heads/{BRANCH}'])
    print('COMPLETE',len(manifest),sum(x['bytes'] for x in manifest),'bytes',len(archive_info),'ZIPs',flush=True)

if __name__=='__main__': main()
