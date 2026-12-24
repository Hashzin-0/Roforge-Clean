"""Stage pinned engine code and checksum-verified, non-executable HF dataset assets."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import tarfile

SOURCES = {
    "audio": ("TheSawX0/RoforgeAud", "9fe34edc0918c212cbc9ab4e977d4be5165d5871", (
        "scripts/audio/refine-prompt-texture.py", "scripts/audio/train-large-audio.py",
        "src/lib/music-studio/models/prompt-texture-v1.json")),
    "3d": ("TheSawX0/Roforge3D-Engine", "d1e38afb6973bb496fd5db3abe7b1b08f32667e2", (
        "workers/shape/train.py", "workers/shape/dataset.py", "workers/shape/student.py",
        "workers/shape/benchmark.py", "workers/shape/source_registry.py",
        "workers/shape/upstream_models.json", "workers/shape/open_3d_candidates.json")),
}
DATA_SUFFIXES = {".npz", ".csv", ".json", ".jsonl", ".pt", ".bin", ".safetensors",
                 ".obj", ".png", ".jpg", ".jpeg", ".webp", ".txt"}
RESERVE = 1024**3


def safe_name(name):
    if not isinstance(name, str) or not name or "\\" in name:
        raise ValueError("Caminho inválido")
    path = PurePosixPath(name)
    if path.is_absolute() or any(p in (".", "..") for p in name.split("/")):
        raise ValueError("Caminho fora do pacote")
    return path


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as stream:
        for part in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(part)
    return h.hexdigest()


def room(root, size):
    if size < 0 or shutil.disk_usage(root).free < size + RESERVE:
        raise ValueError("Espaço insuficiente no executor para o pacote nativo")


def extract_data(archive, dest):
    dest.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive, "r|*") as tar:
        for member in tar:
            # A data bundle never supplies code, links or special files.
            if member.name in (".", "./"):
                continue
            name = member.name.removeprefix("./").rstrip("/")
            rel = safe_name(name)
            target = dest.joinpath(*rel.parts)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            if not member.isfile() or target.suffix.lower() not in DATA_SUFFIXES:
                raise ValueError("Entrada proibida no arquivo de dados")
            room(dest, member.size)
            target.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(member) as src, target.open("xb") as out:
                shutil.copyfileobj(src, out, 1024 * 1024)


def stage(cfg, revision, base, token):
    from huggingface_hub import HfApi, hf_hub_download
    base = Path(base)
    base.mkdir(parents=True, exist_ok=True)
    engine = cfg["engine"]
    repo, source_revision, paths = SOURCES[engine]
    root = base / "engine"
    for name in paths:
        local = root.joinpath(*safe_name(name).parts)
        local.parent.mkdir(parents=True, exist_ok=True)
        cached = hf_hub_download(repo, name, revision=source_revision, token=token)
        shutil.copyfile(cached, local)
    if engine == "3d":
        # The upstream trainer imports read_image from a worker module that is
        # not shipped beside train.py. Install our narrowly scoped reader.
        shutil.copyfile(Path(__file__).with_name("native_image.py"), root / "workers/shape/worker.py")
    # Only data comes from the user-selected dataset. Never import code from it.
    def download(name, expected_hash=None, expected_size=None):
        safe_name(name)
        info = HfApi(token=token).get_paths_info(cfg["dataset"], [name], repo_type="dataset", revision=revision)
        if len(info) != 1 or not hasattr(info[0], "size"):
            raise ValueError("Arquivo de dados ausente")
        size = info[0].size
        if expected_size is not None and size != expected_size:
            raise ValueError("Tamanho remoto divergente")
        if expected_size is None and size > 65536:
            raise ValueError("Manifesto grande demais")
        room(base, size)
        folder = base / "downloads"
        folder.mkdir(exist_ok=True)
        local = Path(hf_hub_download(cfg["dataset"], name, repo_type="dataset",
                                   revision=revision, token=token, local_dir=folder))
        if expected_size is not None and local.stat().st_size != expected_size:
            raise ValueError("Tamanho de arquivo divergente")
        if expected_hash is not None and sha256(local) != expected_hash:
            raise ValueError("Hash de arquivo divergente")
        return local

    manifest_path = download("roforge-training.json")
    if manifest_path.stat().st_size > 65536:
        raise ValueError("Manifesto grande demais")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("schema") != 1 or manifest.get("engine") != engine:
        raise ValueError("Manifesto incompatível com o motor")
    files = manifest["files"]
    required = {"features", "metadata"} if engine == "audio" else {"data", "initial"}
    if set(files) != required:
        raise ValueError("Arquivos obrigatórios ausentes no manifesto")
    assets = base / "assets"
    assets.mkdir()
    for role, spec in files.items():
        digest = spec["sha256"]
        size = spec["bytes"]
        if not isinstance(digest, str) or not re.fullmatch(r"[0-9a-f]{64}", digest) or type(size) is not int:
            raise ValueError("Hash ou tamanho inválido")
        room(base, size)
        path = download(spec["path"], digest, size)
        if role in ("features", "data"):
            extract_data(path, assets / role)
            path.unlink()
        else:
            shutil.copyfile(path, assets / role)
            path.unlink()
    entry = {"engine": engine, "revision": revision, "root": str(root.resolve())}
    if engine == "audio":
        entry.update(workdir=str((assets / "features").resolve()),
                     metadata=str((assets / "metadata").resolve()),
                     metadataSha256=sha256(assets / "metadata"),
                     initial=str((root / paths[2]).resolve()))
    else:
        data = assets / "data"
        condition = manifest.get("condition", "text")
        if condition not in ("text", "image"):
            raise ValueError("Condição 3D inválida")
        entry.update(prepared=str((data / "prepared").resolve()),
                     manifest=str((data / "manifest.jsonl").resolve()),
                     manifestSha256=sha256(data / "manifest.jsonl"),
                     cache=str((base / "shap-e-cache").resolve()),
                     initial=str((assets / "initial").resolve()), condition=condition)
        (base / "shap-e-cache").mkdir(exist_ok=True)
    return entry
