#!/usr/bin/env python3
"""Safely copy the user's three ZIP parts as inert files into the Vanta vault.
Run only after archive SHA-256 verification. Never execute imported content.
"""
import json
import pathlib
import stat
import sys
import zipfile

PREFIX = "Vanta Obsidian Vault V1+V2/"
DEST = pathlib.Path("vaults/vanta-v2-5/content")
INDEX = pathlib.Path("vaults/vanta-v2-5/index.json")
EXPECTED = (640, 1165, 1480)
MAX_FILE_BYTES = 100_000_000
MAX_TOTAL_BYTES = 250_000_000
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
TEXT_SUFFIXES = {".md", ".txt", ".json", ".lua", ".luau", ".css", ".yaml", ".yml", ".py"}
ALLOWED_SUFFIXES = IMAGE_SUFFIXES | TEXT_SUFFIXES | {".svg", ".mp3", ".mp4", ".zip", ".rbxl"}

def import_archives(archives):
    if len(archives) != len(EXPECTED):
        raise ValueError("Exactly three verified parts are required")
    found = {}
    total_bytes = 0
    for archive_path, count in zip(archives, EXPECTED):
        with zipfile.ZipFile(archive_path) as archive:
            entries = [entry for entry in archive.infolist() if not entry.is_dir()]
            if len(entries) != count or archive.testzip() is not None:
                raise ValueError(f"Bad archive count or CRC: {archive_path}")
            for entry in entries:
                name = entry.filename
                if not name.startswith(PREFIX):
                    raise ValueError(f"Unexpected root: {name}")
                relative = name[len(PREFIX):]
                parts = relative.split("/")
                if (not relative or any(part in ("", ".", "..", ".git") or
                        chr(92) in part or "\0" in part for part in parts)
                        or relative in found):
                    raise ValueError(f"Unsafe or duplicate path: {relative}")
                if stat.S_ISLNK(entry.external_attr >> 16) or entry.flag_bits & 1:
                    raise ValueError(f"Link or encrypted entry: {relative}")
                if pathlib.Path(relative).suffix.lower() not in ALLOWED_SUFFIXES:
                    raise ValueError(f"Unrecognized extension: {relative}")
                if entry.file_size > MAX_FILE_BYTES:
                    raise ValueError(f"Oversize individual file: {relative}")
                total_bytes += entry.file_size
                if total_bytes > MAX_TOTAL_BYTES:
                    raise ValueError("Total uncompressed size exceeded")
                data = archive.read(entry)
                if len(data) != entry.file_size:
                    raise ValueError(f"Size mismatch: {relative}")
                target = DEST.joinpath(*parts)
                target.parent.mkdir(parents=True, exist_ok=True)
                if target.exists() and target.is_symlink():
                    raise ValueError(f"Destination symlink: {relative}")
                target.write_bytes(data)
                suffix = target.suffix.lower()
                kind = ("image" if suffix in IMAGE_SUFFIXES
                        else "text" if suffix in TEXT_SUFFIXES else "other")
                found[relative] = {"path": relative, "size": len(data), "kind": kind}
    if len(found) != sum(EXPECTED):
        raise ValueError(f"Missing entries: {len(found)}")
    INDEX.parent.mkdir(parents=True, exist_ok=True)
    INDEX.write_text(
        json.dumps(sorted(found.values(), key=lambda item: item["path"]),
                   ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Imported and indexed {len(found)} original files ({total_bytes} bytes)")

if __name__ == "__main__":
    import_archives(sys.argv[1:])
