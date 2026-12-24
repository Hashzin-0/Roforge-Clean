#!/usr/bin/env python3
"""Import authorized archives as inert bytes, pinned by size/SHA-256. Never execute uploads."""
from __future__ import annotations

import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tempfile
import urllib.request
import zipfile

BRANCH = "feat/catalog-user-assets-dec-2026"
MANIFEST = Path("assets/import-sources-2026-12-15.json")
MAX_FILE_BYTES = 99_000_000
ALLOWED_BASE = Path("public/assets/files/community")
MAX_UNCOMPRESSED_BYTES = 3_000_000_000

def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], text=True).strip()

def validate_zip(path: Path) -> int:
    total_uncompressed = 0
    with zipfile.ZipFile(path, "r") as archive:
        for entry in archive.infolist():
            name = entry.filename
            canonical = PurePosixPath(name)
            if not name or "\\" in name or "\x00" in name or canonical.is_absolute() or any(s in ("", ".", "..") for s in name.rstrip("/").split("/")):
                raise ValueError("Unsafe ZIP member name")
            if entry.file_size > MAX_UNCOMPRESSED_BYTES:
                raise ValueError("Oversized archive entry")
            total_uncompressed += entry.file_size
            if total_uncompressed > MAX_UNCOMPRESSED_BYTES:
                raise ValueError("ZIP exceeds safe extraction budget")
            # Symlinks are not needed for this catalog; reject them.
            if ((entry.external_attr >> 16) & 0o170000) == 0o120000:
                raise ValueError("ZIP symlink not allowed")
        error = archive.testzip()
        if error is not None:
            raise ValueError("ZIP CRC error")
    return len(archive.infolist())

def verify_archive(path: Path) -> str:
    if path.suffix == ".zip":
        return "ZIP CRC checked; " + str(validate_zip(path)) + " entries"
    if path.suffix == ".rar":
        if not path.read_bytes()[:8].startswith(bytes.fromhex("526172211a07")):
            raise ValueError("Invalid RAR magic")
        return "RAR magic checked; inner contents not executed"
    raise ValueError("Unexpected extension")

def main() -> None:
    if git("branch", "--show-current") != BRANCH:
        raise RuntimeError("Refusing to import into anything except the dedicated PR branch")
    if git("status", "--porcelain"):
        raise RuntimeError("Working tree must be clean")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    entries = manifest["entries"]
    if not isinstance(entries, list) or len(entries) != 12:
        raise ValueError("Expected twelve pinned transfer records")
    seen = set()
    changed = []
    for item in entries:
        slug, dest = item["slug"], Path(item["destination"])
        url = item["url"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            raise ValueError("Invalid slug")
        expected_dest = ALLOWED_BASE / (slug + (".rar" if item["originalName"].endswith(".rar") else ".zip"))
        if dest != expected_dest or str(dest) in seen:
            raise ValueError("Unsafe or repeated destination")
        seen.add(str(dest))
        if not url.startswith("https://d2ol7oe51mr4n9.cloudfront.net/"):
            raise ValueError("Unapproved transfer host")
        expected_size = item["bytes"]
        if not isinstance(expected_size, int) or not 0 < expected_size < MAX_FILE_BYTES:
            raise ValueError("Invalid file size")
        expected_hash = item["sha256"]
        if not re.fullmatch("[0-9a-f]{64}", expected_hash):
            raise ValueError("Invalid hash")
        if dest.is_symlink():
            raise ValueError("Refusing symlink destination")
        if dest.exists():
            if dest.stat().st_size != expected_size or hashlib.sha256(dest.read_bytes()).hexdigest() != expected_hash:
                raise ValueError("Existing archive differs from pinned original")
            print("SKIP already verified:", dest, flush=True)
            continue
        req = urllib.request.Request(url, headers={"User-Agent": "Roforge-asset-import/1.0"})
        with tempfile.NamedTemporaryFile(prefix="roforge-asset-", suffix=dest.suffix, delete=False) as temp:
            temporary = Path(temp.name)
        try:
            digest = hashlib.sha256()
            count = 0
            with urllib.request.urlopen(req, timeout=120) as response, temporary.open("wb") as output:
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    count += len(chunk)
                    if count > expected_size or count >= MAX_FILE_BYTES:
                        raise ValueError("Downloaded bytes exceed pinned size")
                    digest.update(chunk)
                    output.write(chunk)
            if count != expected_size or digest.hexdigest() != expected_hash:
                raise ValueError("Original archive SHA-256/size mismatch: " + slug)
            check = verify_archive(temporary)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(temporary), str(dest))
            changed.append(str(dest))
            print("VERIFIED", slug, count, expected_hash, check, flush=True)
        finally:
            temporary.unlink(missing_ok=True)
    if not changed:
        print("All pinned archives already imported; nothing to commit", flush=True)
        return
    git("config", "user.name", "github-actions[bot]")
    git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com")
    subprocess.check_call(["git", "add", "--", *changed])
    subprocess.check_call(["git", "commit", "-m", "feat(assets): import twelve verified authorized original archives"])
    subprocess.check_call(["git", "push", "origin", "HEAD:refs/heads/" + BRANCH])
    print("IMPORTED", len(changed), "archives", flush=True)

if __name__ == "__main__":
    main()
