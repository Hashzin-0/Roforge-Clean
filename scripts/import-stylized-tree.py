#!/usr/bin/env python3
"""Rebuild two independent ZIP parts from verified inert Git blobs."""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import zipfile
from pathlib import Path, PurePosixPath

BRANCH = "feat/catalog-user-assets-dec-2026"
MANIFEST = Path("assets/stylized-tree-transfer.json")
CHUNKS = Path("assets/.tree-transfer/chunks")
DEST = Path("public/assets/files/community")
EXPECTED = {
    "stylized-tree-part-01.zip": (69388171, "fc025d6b03dd1810755e41af0c5708db9d79e0d464a5e406e01b142c3d68d4b1"),
    "stylized-tree-part-02.zip": (59939069, "944498f5f409f7c4d374db3ad7c0c041b0f563b7264206d9e324b45b523dbc12"),
}
MAX_UNCOMPRESSED = 3_000_000_000


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], text=True).strip()


def audit_zip(path: Path) -> int:
    total = 0
    with zipfile.ZipFile(path) as archive:
        for item in archive.infolist():
            name = item.filename
            if (
                not name
                or "\\" in name
                or "\x00" in name
                or PurePosixPath(name).is_absolute()
                or any(part in ("", ".", "..") for part in name.rstrip("/").split("/"))
                or ((item.external_attr >> 16) & 0o170000) == 0o120000
            ):
                raise ValueError("Unsafe ZIP member")
            total += item.file_size
            if total > MAX_UNCOMPRESSED:
                raise ValueError("Uncompressed ZIP limit exceeded")
        bad = archive.testzip()
        if bad:
            raise ValueError("Invalid ZIP CRC")
        return len(archive.infolist())


def main() -> None:
    if git("branch", "--show-current") != BRANCH:
        raise RuntimeError("Refusing to write outside dedicated PR branch")
    if git("status", "--porcelain"):
        raise RuntimeError("Working tree is not clean")
    # This is a one-time import; subsequent maintenance runs must be safe no-ops.
    if all((DEST / name).is_file() for name in EXPECTED):
        for name, (size, digest) in EXPECTED.items():
            candidate = DEST / name
            if candidate.stat().st_size != size or hashlib.sha256(candidate.read_bytes()).hexdigest() != digest:
                raise ValueError("Previously imported archive differs from pinned bytes")
        print("Both archives already verified; no transfer staging required", flush=True)
        return
    rows = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if not isinstance(rows, list) or len(rows) != 108:
        raise ValueError("Unexpected transfer chunk count")
    seen = set()
    DEST.mkdir(parents=True, exist_ok=True)
    for part, (size, expected_sha) in EXPECTED.items():
        selected = sorted((row for row in rows if row["part"] == part), key=lambda row: row["index"])
        if [row["index"] for row in selected] != list(range(1, len(selected) + 1)):
            raise ValueError("Missing or duplicate sequence index")
        path = DEST / part
        if path.exists():
            if path.stat().st_size != size or hashlib.sha256(path.read_bytes()).hexdigest() != expected_sha:
                raise ValueError("Existing part differs from pinned bytes")
            print("ALREADY PRESENT", part, flush=True)
            continue
        full_sha = hashlib.sha256()
        count = 0
        with path.open("wb") as output:
            for row in selected:
                source = CHUNKS / row["filename"].replace(".txt", ".bin")
                if source.is_symlink() or not source.is_file():
                    raise ValueError("Missing or linked chunk")
                if row["filename"] in seen:
                    raise ValueError("Repeated filename")
                seen.add(row["filename"])
                piece = source.read_bytes()
                if len(piece) != row["decoded_bytes"] or hashlib.sha256(piece).hexdigest() != row["sha256"]:
                    raise ValueError("Chunk size/hash mismatch")
                if len(piece) > 1_200_000:
                    raise ValueError("Oversized transfer chunk")
                output.write(piece)
                full_sha.update(piece)
                count += len(piece)
        if count != size or full_sha.hexdigest() != expected_sha:
            path.unlink(missing_ok=True)
            raise ValueError("Final part size/hash mismatch")
        print("VERIFIED", part, count, expected_sha, audit_zip(path), flush=True)
    if len(seen) != 108:
        raise ValueError("Not every chunk accounted for")
    shutil.rmtree(CHUNKS)
    subprocess.check_call(["git", "add", "-A", "--", str(CHUNKS),
        str(DEST / "stylized-tree-part-01.zip"), str(DEST / "stylized-tree-part-02.zip")])
    git("config", "user.name", "github-actions[bot]")
    git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com")
    subprocess.check_call(["git", "commit", "-m", "feat(assets): reconstruct verified Stylized Tree ZIP parts and remove staging chunks"])
    subprocess.check_call(["git", "push", "origin", "HEAD:refs/heads/" + BRANCH])


if __name__ == "__main__":
    main()
