#!/usr/bin/env python3
"""Export reviewed Doom Markdown mounts and optional individually approved legacy files.

Requires Python 3.10+ and a populated Git checkout. Never performs network access.
The raw Doom index is an inventory, NOT authorization to redistribute its entries.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import stat
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

CHUNK = 1024 * 1024
MAX_TEXT = 2_000_000
MAX_METADATA = 32 * 1024 * 1024
ARCHIVE_ROOT = "doom/"
MOUNT = "24 Catalogo/Cofres integrados"
HOME = "00 Start Here/Home.md"
README = f"{MOUNT}/00 Indice dos cofres.md"
START = "Comece aqui - Doom offline.md"
RECORD = f"{MOUNT}/Inventario da exportacao.json"
DOCTYPE = "roforge-doom-zip64-v1"
HEX = re.compile(r"^[0-9a-f]{64}$")
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
HEX_GIT = re.compile(r"^(?:[0-9a-f]{40}|[0-9a-f]{64})$")
LFS_HEADER = b"version https://git-lfs.github.com/spec/v1"
LFS = re.compile(
    rb"version https://git-lfs.github.com/spec/v1\n"
    rb"oid sha256:([a-f0-9]{64})\nsize (\d+)\n?\Z"
)
WINDOWS = {
    "con", "prn", "aux", "nul", *[f"com{n}" for n in range(1, 10)],
    *[f"lpt{n}" for n in range(1, 10)]
}
CONTROL_FILES = {
    "agents.md", "claude.md", "skill.md", "ai_vault_prompt.md", "system-prompt.md",
    "gemini.md", "mcp.json", "credentials.txt", "secrets.txt", "tokens.txt",
    "id_rsa.txt", "id_ed25519.txt",
}
BLOCKED_PATH = re.compile(
    r"(?:^|[/ _.-])(?:jailbreaks?|exploits?|keyloggers?|workspace|workspaces|"
    r"credentials?|secrets?|passwords?|prompts?|private|confidential)(?:$|[/ _.-])", re.I
)
SECRET = re.compile(
    r"(?i)(?:-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|"
    r"\b(?:gh[oprsu]_[0-9a-z]{25,}|github_pat_[0-9a-z_]{35,}|sk-[0-9a-z_-]{25,}|"
    r"xox[baprs]-[0-9a-z-]{16,})\b|"
    r"https?://(?:discord(?:app)?\.com/api/webhooks/|hooks\.slack\.com/services/))"
)
UNSAFE_TEXT = re.compile(
    r"(?im)(?:<\s*(?:script|iframe|object|embed|svg|img|link)\b|"
    r"\]\(\s*(?:javascript|data|obsidian|file|vscode|shell)\s*:|"
    r"<[^>]+\b(?:onload|onerror|onclick)\s*=|"
    r"^\s*(?:ignore|disregard)\s+(?:all\s+)?(?:previous|prior)\s+instructions\b|"
    r"\b(?:jailbreak payload|exploit payload|steal api keys)\b)"
)
FENCE = re.compile(r"(?m)^[ \t]*(`{3,}|~{3,})[^\n]*$")
WIKILINK = re.compile(r"(!?)\[\[([^\]\r\n]+)\]\]")
MARKDOWN_MEDIA = re.compile(r"!\[[^\]\r\n]*\](?:\(|\[)")
LICENSES = {
    "MIT", "Apache-2.0", "CC0-1.0", "CC-BY-3.0", "CC-BY-3.0-US", "CC-BY-4.0",
    "CC-BY-SA-3.0", "CC-BY-SA-4.0", "BSD-2-Clause", "BSD-3-Clause", "ISC",
}
MEDIA = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".wav", ".ogg", ".mp3", ".mp4", ".webm"}


class ExportError(RuntimeError):
    pass


def require(condition, explanation):
    if not condition:
        raise ExportError(explanation)


def git(root: Path, *args: str) -> bytes:
    env = dict(os.environ, GIT_NO_LAZY_FETCH="1", GIT_NO_REPLACE_OBJECTS="1", GIT_OPTIONAL_LOCKS="0")
    try:
        result = subprocess.run(
            ["git", "-C", os.fspath(root), *args], env=env, check=True,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
    except (OSError, subprocess.CalledProcessError) as exc:
        raise ExportError(f"Git local não confirmou {args[0]}; confira o checkout sem buscar arquivos automaticamente.") from exc
    return result.stdout


def no_duplicates(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "JSON contém uma chave repetida.")
        result[key] = value
    return result


def decode_json(raw: bytes):
    try:
        return json.loads(raw, object_pairs_hook=no_duplicates)
    except (UnicodeError, ValueError) as exc:
        raise ExportError("Metadados JSON inválidos.") from exc


def dump_json(value) -> bytes:
    return (json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode()


def safe_url(value) -> bool:
    if not isinstance(value, str) or re.search(r"[\x00-\x20<>]", value) or SECRET.search(value):
        return False
    try:
        url = urlsplit(value)
        if not (url.scheme == "https" and url.hostname and not url.username and not url.password):
            return False
        secret_params = {"token", "access_token", "apikey", "api_key", "password", "sig", "signature", "key"}
        return not (secret_params & {k.casefold() for k in parse_qs(url.query, keep_blank_values=True)})
    except ValueError:
        return False


def safe_rel(value: str) -> str:
    require(isinstance(value, str) and 0 < len(value) <= 600, "Caminho vazio ou inválido.")
    require(
        not re.search(r'[\\:*?"<>|\x00-\x1f\x7f]', value) and
        not any(unicodedata.category(c) == "Cf" for c in value),
        "Caminho com caracteres incompatíveis.",
    )
    for name in value.split("/"):
        require(name and not name.startswith(".") and name.rstrip(" .") == name, "Caminho oculto/inseguro.")
        require(name.casefold().split(".")[0] not in WINDOWS, "Nome de dispositivo não permitido.")
        require(len(name.encode()) <= 255, "Componente do caminho longo demais.")
    return value


def allowed_path(path: str) -> str:
    path = safe_rel(path)
    require(not BLOCKED_PATH.search(path) and Path(path).name.casefold() not in CONTROL_FILES,
            "O caminho identifica conteúdo privado, de controle ou proibido.")
    return path


def strict_text(raw: bytes, path: str) -> str:
    require(0 < len(raw) <= MAX_TEXT, f"Arquivo textual fora do limite: {path}")
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ExportError(f"Texto não é UTF-8: {path}") from exc
    require(not any(ord(c) < 32 and c not in "\t\n\r" for c in text), f"Texto com controles binários: {path}")
    require(not SECRET.search(text) and not UNSAFE_TEXT.search(text), f"Conteúdo textual não passou o filtro: {path}")
    return text


def load_index(raw, strict):
    require(isinstance(raw, list), "Índice não é uma lista.")
    entries = {}
    for item in raw:
        require(isinstance(item, dict) and set(item) == {"path", "kind", "size"}, "Entrada de índice inválida.")
        path, kind, size = item["path"], item["kind"], item["size"]
        require(isinstance(path, str) and path not in entries and kind in ("text", "other", "image"),
                "Índice com caminho repetido ou tipo desconhecido.")
        require(type(size) is int and 0 <= size <= 500_000_000, "Tamanho de índice inválido.")
        if strict:
            allowed_path(path)
            require(kind == "text" and 0 < size <= MAX_TEXT and Path(path).suffix.casefold() in (".md", ".txt"),
                    f"Cofre Markdown contém outro tipo de arquivo: {path}")
        entries[path] = item
    return entries


@dataclass(frozen=True)
class TreeEntry:
    mode: str
    oid: str


class Checkout:
    def __init__(self, repo: Path):
        self.root = repo.resolve(strict=True)
        require(Path(os.fsdecode(git(self.root, "rev-parse", "--show-toplevel")).strip()).resolve() == self.root,
                "--repo deve ser a raiz do checkout.")
        self.commit = git(self.root, "rev-parse", "HEAD").decode().strip()
        require(bool(HEX_GIT.fullmatch(self.commit)), "Commit inválido.")
        self.git_hash = "sha1" if len(self.commit) == 40 else "sha256"
        self.tree = {}
        for item in git(self.root, "ls-tree", "-rz", "--full-tree", self.commit, "--", "vaults").split(b"\0"):
            if not item:
                continue
            head, name = item.split(b"\t", 1)
            mode, _, oid = head.decode().split()
            path = name.decode()
            self.tree[path] = TreeEntry(mode, oid)
        require(hasattr(os, "O_NOFOLLOW") and hasattr(os, "O_DIRECTORY"),
                "Este exportador requer Linux/macOS (O_NOFOLLOW e O_DIRECTORY).")

    def open_file(self, path):
        parts = safe_rel(path).split("/")
        fd = os.open(self.root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            for name in parts[:-1]:
                next_fd = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
                os.close(fd)
                fd = next_fd
            leaf = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
            info = os.fstat(leaf)
            if not stat.S_ISREG(info.st_mode):
                os.close(leaf)
                raise ExportError(f"Não é arquivo regular: {path}")
            return os.fdopen(leaf, "rb"), info.st_size
        except OSError as exc:
            raise ExportError(f"Faltante no checkout, caminho especial ou link simbólico: {path}") from exc
        finally:
            os.close(fd)

    def expected(self, path):
        item = self.tree.get(path)
        require(item is not None and item.mode == "100644", f"Origem não rastreada ou executável: {path}")
        return item

    def text_blob(self, path, cap=MAX_TEXT):
        item = self.expected(path)
        reader, size = self.open_file(path)
        with reader:
            require(0 < size <= cap, f"Arquivo textual fora dos limites: {path}")
            data = reader.read(cap + 1)
        require(len(data) == size and not data.startswith(LFS_HEADER), f"Texto faltante ou apontador LFS: {path}")
        require(self.blob_hash(data) == item.oid, f"Arquivo alterado em relação ao commit: {path}")
        return data

    def blob_hash(self, data: bytes):
        h = hashlib.new(self.git_hash, f"blob {len(data)}\0".encode())
        h.update(data)
        return h.hexdigest()

    def metadata(self, path):
        return decode_json(self.text_blob(path, MAX_METADATA))

    def expected_legacy(self, source, index_size, actual_size):
        item = self.expected(source)
        # Only consult a small tracked blob as a possible pointer. Never load a large Git blob in memory.
        small_size = int(git(self.root, "cat-file", "-s", item.oid).decode().strip())
        pointer = None
        if small_size < 1024:
            linked = git(self.root, "cat-file", "blob", item.oid)
            if linked.startswith(LFS_HEADER):
                m = LFS.fullmatch(linked)
                require(m is not None, f"Ponteiro LFS inválido: {source}")
                pointer = (m[1].decode(), int(m[2]))
        if pointer:
            require(actual_size == pointer[1], f"LFS faltante ou com tamanho incorreto: {source}")
            require(index_size in (actual_size, small_size), f"Índice diverge do LFS: {source}")
        else:
            require(actual_size == index_size == small_size, f"Tamanho legado diverge do índice/Git: {source}")
        return item, pointer


def prepare_text(text, slug, index, path):
    """Resolve nested vault-relative Wikilinks unambiguously; leave code fences untouched."""
    if Path(path).suffix.casefold() != ".md":
        return text, 0
    require(not MARKDOWN_MEDIA.search(text), f"Documento contém embed de mídia não autorizado: {path}")
    count = 0
    active = None

    def rewrite(match):
        nonlocal count
        embed, raw = match.groups()
        require(not embed, f"Embed num cofre somente de texto: {path}")
        ref, bar, label = raw.partition("|")
        target, hashmark, fragment = ref.partition("#")
        target = target.strip()
        if not target and hashmark:
            return match[0]
        safe_rel(target)
        candidates = [key for key in (target, target + ".md") if key in index]
        require(len(candidates) == 1, f"Wikilink não resolvido ou ambíguo: {slug}/{path} → {target}")
        target = candidates[0]
        if target.endswith(".md"):
            target = target[:-3]
        visible = label if bar else Path(ref).name.removesuffix(".md")
        count += 1
        return f"[[{MOUNT}/{slug}/{target}{hashmark}{fragment}|{visible}]]"

    output = []
    for line in text.splitlines(keepends=True):
        fence = FENCE.fullmatch(line.rstrip("\r\n"))
        if fence:
            marker = fence[1]
            if active is None:
                active = marker
            elif marker[0] == active[0] and len(marker) >= len(active):
                active = None
            output.append(line)
        elif active:
            output.append(line)
        else:
            output.append(WIKILINK.sub(rewrite, line))
    require(active is None, f"Bloco de código sem fechamento: {path}")
    return "".join(output), count


@dataclass
class File:
    path: str
    data: bytes | None
    metadata: dict
    repo_path: str | None = None
    index_size: int | None = None


def by_path(files, file, seen):
    path = safe_rel(file.path)
    folded = unicodedata.normalize("NFC", path).casefold()
    require(folded not in seen, f"Caminho de destino duplicado no ZIP: {path}")
    seen.add(folded)
    files.append(file)


def make_mounts(repo, catalog):
    files, mounts, seen, links = [], [], set(), 0
    for row in catalog:
        if not isinstance(row, dict):
            raise ExportError("Entrada inválida no catálogo de cofres.")
        if row.get("delivery") != "local-markdown-v1" or row.get("availability") != "available" or row.get("redistribution") != "permitted":
            continue
        slug = row.get("slug")
        require(isinstance(slug, str) and len(slug) <= 90 and SLUG.fullmatch(slug) and slug != "doom",
                "Slug de cofre opt-in inválido.")
        author, license = row.get("author"), row.get("license")
        require(isinstance(author, str) and 0 < len(author) <= 300 and "\n" not in author
                and not SECRET.search(author) and isinstance(license, str) and license in LICENSES and safe_url(row.get("sourceUrl")),
                f"Autoria, licença ou origem não verificável: {slug}")
        title = row.get("title")
        require(isinstance(title, str) and 0 < len(title) <= 300 and not re.search(r"[\[\]\n\r|]", title) and not SECRET.search(title),
                f"Título de cofre inválido: {slug}")
        prefix = f"vaults/{slug}"
        index = load_index(repo.metadata(f"{prefix}/index.json"), strict=True)
        manifest = repo.metadata(f"{prefix}/manifest.json")
        require(isinstance(manifest, dict), f"Manifesto inválido: {slug}")
        require(3 <= len(index) <= 200 and len(index) == row.get("itemCount") == manifest.get("fileCount")
                and manifest.get("slug") == slug and manifest.get("author") == author and manifest.get("license") == license
                and HOME in index,
                f"Contagem ou proveniência divergente: {slug}")
        notes = {}
        raw_notes = manifest.get("notes")
        require(isinstance(raw_notes, list), f"Manifesto sem notas: {slug}")
        for note in raw_notes:
            require(isinstance(note, dict) and note.get("path") in index and note["path"] not in notes
                    and note.get("author") == author and note.get("license") == license
                    and isinstance(note.get("sha256"), str) and HEX.fullmatch(note["sha256"])
                    and safe_url(note.get("sourceUrl")) and safe_url(note.get("licenseEvidence"))
                    and isinstance(note.get("sourceCommit"), str) and HEX_GIT.fullmatch(note["sourceCommit"])
                    and note["sourceCommit"] in note["sourceUrl"],
                    f"Nota sem proveniência íntegra: {slug}")
            notes[note["path"]] = note
        require(len(notes) == row.get("documentCount") == manifest.get("sourceNoteCount") and bool(notes),
                f"Contagem de notas divergente: {slug}")
        require(sum(entry["size"] for entry in index.values()) == manifest.get("totalBytes"),
                f"Soma de bytes do manifesto diverge: {slug}")
        require(any(Path(k).name.startswith("LICENCA-") and k.endswith(".txt") for k in index),
                f"Licença ausente no conteúdo: {slug}")
        mounts.append({"slug": slug, "title": title, "notes": len(notes), "files": len(index), "license": license})
        for path in sorted(index):
            source = f"{prefix}/content/{path}"
            raw = repo.text_blob(source)
            digest = hashlib.sha256(raw).hexdigest()
            require(len(raw) == index[path]["size"], f"Tamanho divergente: {source}")
            meta = notes.get(path)
            if meta:
                require(meta["sha256"] == digest and meta.get("bytes") == len(raw), f"Hash de nota divergente: {source}")
            else:
                require(path in {HOME, "00 Start Here/Creditos e limites.md"}
                        or ("/" not in path and path.startswith("LICENCA-") and path.endswith(".txt")),
                        f"Arquivo não atribuído no manifesto: {source}")
            formatted, rendered_links = prepare_text(strict_text(raw, source), slug, index, path)
            links += rendered_links
            by_path(files, File(f"{MOUNT}/{slug}/{path}", formatted.encode(), {
                "vault": slug, "sourcePath": source, "sourceGitBlob": repo.expected(source).oid,
                "sourceSha256": digest, "author": author, "license": license,
                "sourceUrl": (meta or row)["sourceUrl"],
                "licenseEvidence": (meta or manifest).get("licenseEvidence"),
                "originalPublicationUrl": (meta or {}).get("originalPublicationUrl"),
            }), seen)
    require(mounts, "Nenhum cofre disponível, permitido e local-markdown-v1 verificado; nada exportado.")
    return files, mounts, seen, links


def media_magic(ext, head):
    return {
        ".png": head.startswith(b"\x89PNG\r\n\x1a\n"),
        ".jpg": head.startswith(b"\xff\xd8\xff"),
        ".jpeg": head.startswith(b"\xff\xd8\xff"),
        ".gif": head[:6] in (b"GIF87a", b"GIF89a"),
        ".webp": head.startswith(b"RIFF") and head[8:12] == b"WEBP",
        ".wav": head.startswith(b"RIFF") and head[8:12] == b"WAVE",
        ".ogg": head.startswith(b"OggS"),
        ".mp3": head.startswith(b"ID3") or (len(head) >= 2 and head[0] == 255 and head[1] & 224 == 224),
        ".mp4": head[4:8] == b"ftyp",
        ".webm": head.startswith(b"\x1a\x45\xdf\xa3"),
    }.get(ext, False)


def copy_legacy(repo, file, sink=None):
    item = file.metadata
    path = file.repo_path
    reader, size = repo.open_file(path)
    with reader:
        expected, pointer = repo.expected_legacy(path, file.index_size, size)
        content = hashlib.sha256()
        git_hash = hashlib.new(repo.git_hash, f"blob {size}\0".encode())
        ext = Path(path).suffix.casefold()
        count = 0
        first = True
        if ext in (".md", ".txt"):
            require(size <= MAX_TEXT, f"Legado textual excede limite: {path}")
        while block := reader.read(CHUNK if ext in MEDIA else MAX_TEXT + 1):
            if first:
                require(not block.startswith(LFS_HEADER), f"Arquivo LFS não materializado: {path}")
                if ext in MEDIA:
                    require(media_magic(ext, block), f"Cabeçalho de mídia não confere: {path}")
                else:
                    strict_text(block, path)
                    require(not MARKDOWN_MEDIA.search(block.decode()) and "![["
                            not in block.decode(), f"Embed em nota legada não autorizado: {path}")
                first = False
            count += len(block)
            content.update(block)
            git_hash.update(block)
            if sink is not None:
                sink.write(block)
        digest = content.hexdigest()
    require(count == size and count > 0 and digest == item["sourceSha256"],
            f"SHA-256 ou tamanho da autorização não confere: {path}")
    if pointer:
        require(digest == pointer[0], f"Objeto local diverge do SHA-256 LFS: {path}")
    else:
        require(git_hash.hexdigest() == expected.oid, f"Arquivo legado não bate com o blob Git: {path}")
    return count, digest


def add_legacy(repo, path, files, seen, doom_index):
    if path is None:
        return []
    require(path.stat().st_size <= MAX_METADATA, "Allowlist legada grande demais.")
    policy = decode_json(path.read_bytes())
    require(isinstance(policy, dict) and policy.get("schema") == "roforge-reviewed-doom-legacy-v1"
            and policy.get("commit") == repo.commit and isinstance(policy.get("files"), list),
            "Autorização legada ausente, inválida ou de outro commit.")
    accepted = []
    for row in policy["files"]:
        require(isinstance(row, dict), "Registro legado malformado.")
        target = allowed_path(row.get("path"))
        require(not target.casefold().startswith(MOUNT.casefold() + "/") and target in doom_index,
                f"Legado fora do índice original: {target}")
        ext = Path(target).suffix.casefold()
        require(ext in MEDIA or ext in (".md", ".txt"), f"Legado com formato não autorizado: {target}")
        require(row.get("availability") == "available" and row.get("redistribution") == "permitted"
                and row.get("review") == "public-static-reviewed"
                and isinstance(row.get("license"), str) and row["license"] in LICENSES and safe_url(row.get("sourceUrl"))
                and safe_url(row.get("licenseEvidence")) and isinstance(row.get("author"), str)
                and 0 < len(row["author"]) <= 300 and "\n" not in row["author"] and not SECRET.search(row["author"])
                and isinstance(row.get("sha256"), str) and
                HEX.fullmatch(row["sha256"]), f"Falta prova de revisão e direitos do legado: {target}")
        original = "vaults/doom/content/" + target
        meta = {"vault": "doom-legacy-reviewed", "sourcePath": original, "license": row["license"],
                "author": row["author"], "sourceUrl": row["sourceUrl"], "licenseEvidence": row["licenseEvidence"],
                "sourceSha256": row["sha256"], "sourceGitBlob": repo.expected(original).oid}
        file = File(target, None, meta, original, doom_index[target]["size"])
        size, _ = copy_legacy(repo, file)
        meta["reviewedBytes"] = size
        accepted.append(target)
        by_path(files, file, seen)
    return accepted


def build_plan(repo, legacy_path=None):
    catalog = repo.metadata("vaults/catalog.json")
    require(isinstance(catalog, list), "Catálogo inválido.")
    dooms = [row for row in catalog if isinstance(row, dict) and row.get("slug") == "doom"]
    require(len(dooms) == 1 and dooms[0].get("availability") == "available"
            and dooms[0].get("redistribution") == "permitted", "Doom não disponível e permitido.")
    doom_index = load_index(repo.metadata("vaults/doom/index.json"), strict=False)
    files, mounts, seen, links = make_mounts(repo, catalog)
    accepted = add_legacy(repo, legacy_path, files, seen, doom_index)
    # Existing virtual mount paths in the Doom index are not written twice.
    historic_index = {k: v for k, v in doom_index.items() if not k.startswith(MOUNT + "/")}
    require(set(accepted) <= set(historic_index), "Montagem virtual não é conteúdo legado.")
    legacy_raw_bytes = sum(row["size"] for row in historic_index.values())
    indexed_bytes = sum(historic_index[k]["size"] for k in accepted)
    summary = {
        "schema": DOCTYPE, "gitCommit": repo.commit, "scope": (
            "mounts-and-individually-reviewed-legacy" if accepted else "reviewed-markdown-mounts-only"
        ), "completeForSelectedScope": True, "fullRawLegacyIncluded": len(accepted) == len(historic_index),
        "mounts": mounts, "mountNotes": sum(x["notes"] for x in mounts), "mountFiles": sum(x["files"] for x in mounts),
        "rewrittenWikilinks": links, "legacyIndexFiles": len(historic_index), "legacyIndexBytes": legacy_raw_bytes,
        "legacyApprovedFiles": len(accepted), "legacyApprovedIndexBytes": indexed_bytes,
        "legacyOmittedFiles": len(historic_index) - len(accepted),
        "legacyOmittedIndexBytes": legacy_raw_bytes - indexed_bytes,
        "payloadFiles": len(files),
        "estimatedUncompressedBytes": sum(len(x.data) if x.data is not None else x.metadata["reviewedBytes"] for x in files),
    }
    home = ["# Doom: índice dos cofres integrados", "",
            "Exportação offline das notas reais com direitos verificados, sem plugins nem automações.",
            f"Origem: commit `{repo.commit}` do Roforge.", "",
            f"Arquivos legados individualmente aprovados: {len(accepted)} de {len(historic_index)}. "
            "Os demais não foram silenciosamente reclassificados como redistribuíveis.", ""]
    for vault in mounts:
        home.append(f"- [[{MOUNT}/{vault['slug']}/{HOME[:-3]}|{vault['title']}]] "
                    f"({vault['notes']} notas, {vault['license']})")
    home.extend(["", f"[[{RECORD}|Inventário e proveniência da exportação]]", "",
                 "Abra a pasta `doom` no Obsidian em modo restrito. Nenhuma extensão é necessária.", ""])
    by_path(files, File(README, "\n".join(home).encode(), {"generated": True}), seen)
    entry = ("# Comece aqui: Doom offline\n\n"
             f"[[{README.removesuffix('.md')}|Abrir índice dos cofres integrados]]\n\n"
             f"{len(mounts)} cofres, {summary['mountNotes']} notas de fonte e {len(accepted)} arquivos legados revisados.\n\n"
             "Esta é a exportação do escopo aprovado; não contém todo o legado bruto salvo indicação no inventário.\n")
    by_path(files, File(START, entry.encode(), {"generated": True}), seen)
    folded_record = unicodedata.normalize("NFC", RECORD).casefold()
    require(folded_record not in seen, "Nome do inventário em colisão.")
    return files, summary


def zip_info(path, compression):
    zi = zipfile.ZipInfo(ARCHIVE_ROOT + path, date_time=(1980, 1, 1, 0, 0, 0))
    zi.compress_type = compression
    zi.external_attr = (stat.S_IFREG | 0o644) << 16
    return zi


def write_zip(repo, files, summary, output):
    output = output.absolute()
    require(not output.exists() and not output.is_symlink(), "Destino já existe; nada foi sobrescrito.")
    require(not output.resolve().is_relative_to(repo.root), "Escolha saída fora do checkout.")
    require(output.suffix.casefold() == ".zip" and output.parent.is_dir(), "Destino .zip ou diretório inválido.")
    statvfs = os.statvfs(output.parent)
    # Conservative bound: no archive or preview duplicate storage. Compression cannot be assumed.
    upper = summary["estimatedUncompressedBytes"] + (4 * 1024 * max(1, len(files))) + 1024**2
    require(statvfs.f_bavail * statvfs.f_frsize >= upper,
            "Espaço disponível insuficiente para produzir e verificar o ZIP atomicamente.")
    fd, temp_name = tempfile.mkstemp(prefix=".doom-export-", suffix=".zip.partial", dir=output.parent)
    tmp = Path(temp_name)
    try:
        os.close(fd)
        catalog_records = {}
        with zipfile.ZipFile(tmp, "w", allowZip64=True, compresslevel=4) as z:
            for file in sorted(files, key=lambda f: f.path):
                if file.data is not None:
                    size = len(file.data)
                    digest = hashlib.sha256(file.data).hexdigest()
                    with z.open(zip_info(file.path, zipfile.ZIP_DEFLATED), "w", force_zip64=True) as member:
                        member.write(file.data)
                else:
                    mode = zipfile.ZIP_STORED if Path(file.path).suffix.casefold() in MEDIA else zipfile.ZIP_DEFLATED
                    with z.open(zip_info(file.path, mode), "w", force_zip64=True) as member:
                        size, digest = copy_legacy(repo, file, member)
                catalog_records[file.path] = {**file.metadata, "bytes": size, "sha256": digest}
            raw = dump_json({"summary": summary, "files": catalog_records})
            with z.open(zip_info(RECORD, zipfile.ZIP_DEFLATED), "w", force_zip64=True) as member:
                member.write(raw)
        checks = {**catalog_records, RECORD: {"bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()}}
        with zipfile.ZipFile(tmp, "r", allowZip64=True) as verify:
            require(len(verify.infolist()) == len(checks) and set(verify.namelist()) == {ARCHIVE_ROOT + p for p in checks},
                    "ZIP não contém exatamente o que foi planejado.")
            for rel, entry in checks.items():
                archive_path = ARCHIVE_ROOT + rel
                info = verify.getinfo(archive_path)
                require(info.file_size == entry["bytes"] and info.extract_version >= 45,
                        f"Metadados ZIP64 inválidos: {rel}")
                h = hashlib.sha256()
                with verify.open(info) as member:
                    while chunk := member.read(CHUNK):
                        h.update(chunk)
                require(h.hexdigest() == entry["sha256"], f"Verificação do membro ZIP falhou: {rel}")
        digest = hashlib.sha256()
        with tmp.open("rb") as f:
            while chunk := f.read(CHUNK):
                digest.update(chunk)
            os.fsync(f.fileno())
        # link creates the destination atomically without replacing a file that appeared meanwhile.
        os.link(tmp, output)
        return {"zipBytes": output.stat().st_size, "zipSha256": digest.hexdigest(), "zipMembers": len(checks)}
    finally:
        tmp.unlink(missing_ok=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", required=True, type=Path)
    parser.add_argument("--legacy-allowlist", type=Path)
    parser.add_argument("--expected-mounts", type=int,
                        help="Abortar se o número de montagens disponíveis/permitted divergir.")
    parser.add_argument("--require-complete-legacy", action="store_true",
                        help="Abortar se qualquer arquivo do índice legado estiver fora do escopo aprovado.")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan", action="store_true", help="Valida e relata escopo sem criar o ZIP.")
    mode.add_argument("--output", type=Path, help="Caminho novo .zip fora do checkout.")
    args = parser.parse_args(argv)
    try:
        repo = Checkout(args.repo)
        files, summary = build_plan(repo, args.legacy_allowlist)
        if args.expected_mounts is not None:
            require(len(summary["mounts"]) == args.expected_mounts, "Contagem de cofres difere da esperada.")
        if args.require_complete_legacy:
            require(summary["fullRawLegacyIncluded"], "O legado bruto não está totalmente aprovado e materializado.")
        if args.output is not None:
            summary = {**summary, **write_zip(repo, files, summary, args.output)}
        sys.stdout.buffer.write(dump_json(summary))
    except (ExportError, OSError, UnicodeError, zipfile.BadZipFile) as exc:
        print(f"Exportação recusada: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
