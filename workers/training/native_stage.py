"""Stage pinned engine code and checksum-verified, non-executable HF dataset assets."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import tarfile
from training_catalog import CATALOG

SHAPE_FILES = (
    "workers/shape/train.py", "workers/shape/dataset.py", "workers/shape/student.py",
    "workers/shape/benchmark.py", "workers/shape/source_registry.py",
    "workers/shape/upstream_models.json", "workers/shape/open_3d_candidates.json",
)
SOURCES = {"3d": (CATALOG["engines"]["3d"]["repo"], CATALOG["engines"]["3d"]["nativeRevision"], SHAPE_FILES)}

DATA_SUFFIXES = {".npz", ".csv", ".json", ".jsonl", ".pt", ".safetensors",
                 ".obj", ".png", ".jpg", ".jpeg", ".webp", ".txt"}
RESERVE = 1024**3


def safe_name(name):
    if not isinstance(name, str) or not name or "\\" in name:
        raise ValueError("Caminho inválido")
    path = PurePosixPath(name)
    if path.is_absolute() or any(p in ("", ".", "..") for p in name.split("/")):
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
    total = 0
    with tarfile.open(archive, "r|*") as tar:
        for count, member in enumerate(tar, start=1):
            total += member.size
            if count > 500_000 or total > 40 * 1024**3:
                raise ValueError("Pacote excede o limite expandido")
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


def inspect_split_manifest(path, allowed):
    counts = {name: 0 for name in allowed}
    groups, hashes = {}, set()
    with Path(path).open("rb") as stream:
        for i, raw in enumerate(iter(lambda: stream.readline(32_769), b"")):
            if i >= 250_000 or len(raw) > 32_768:
                raise ValueError("Manifesto de malhas excede o limite")
            if not raw.strip():
                continue
            row = json.loads(raw)
            split, group, digest = row.get("split"), row.get("source_group"), row.get("sha256")
            if split not in counts or not isinstance(group, str) or not group.strip() or len(group) > 300:
                raise ValueError("Partição ou família inválida no pacote nativo")
            group = group.strip().casefold()
            if not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest) or digest in hashes:
                raise ValueError("Hash inválido ou malha duplicada")
            if group in groups and groups[group] != split:
                raise ValueError("Família repetida em partições diferentes")
            hashes.add(digest)
            groups[group] = split
            counts[split] += 1
    if any(n == 0 for n in counts.values()):
        raise ValueError("Pacote nativo sem uma partição obrigatória")
    return counts, groups.keys(), hashes


def check_prepared(directory):
    rows = 0
    for path in sorted(Path(directory).glob("*.json")):
        rows += 1
        with path.open("rb") as stream:
            raw = stream.read(32769)
        if rows > 250_000 or len(raw) > 32768 or path.is_symlink():
            raise ValueError("Metadados preparados inválidos")
        row = json.loads(raw)
        if row.get("split") not in ("train", "validation"):
            raise ValueError("Os dados preparados não podem incluir teste")
        latent = path.with_suffix(".pt")
        if not latent.is_file() or latent.is_symlink():
            raise ValueError("Tensor preparado ausente")
    if rows == 0:
        raise ValueError("Nenhum tensor preparado de desenvolvimento")


def check_test_partition(development, final):
    _a, dev_groups, dev_hashes = inspect_split_manifest(development, {"train", "validation"})
    counts, test_groups, test_hashes = inspect_split_manifest(final, {"test"})
    if dev_groups & test_groups or dev_hashes & test_hashes:
        raise ValueError("Teste independente compartilha famílias ou malhas com o desenvolvimento")
    return counts["test"]


def asset_spec(spec):
    if not isinstance(spec, dict) or set(spec) != {"path", "sha256", "bytes"}:
        raise ValueError("Arquivo do manifesto inválido")
    safe_name(spec["path"])
    if not isinstance(spec["sha256"], str) or not re.fullmatch(r"[a-f0-9]{64}", spec["sha256"]):
        raise ValueError("Hash de arquivo inválido")
    if type(spec["bytes"]) is not int or not 0 < spec["bytes"] <= 40 * 1024**3:
        raise ValueError("Tamanho de arquivo inválido")
    return spec


def fetch_data(cfg, revision, base, token, name, spec=None):
    from huggingface_hub import HfApi, hf_hub_download
    safe_name(name)
    info = HfApi(token=token).get_paths_info(cfg["dataset"], [name], repo_type="dataset", revision=revision)
    if len(info) != 1 or not hasattr(info[0], "size"):
        raise ValueError("Arquivo de dados ausente")
    size = info[0].size
    if type(size) is not int or size < 0 or (spec is None and size > 65_536) or (spec and size != spec["bytes"]):
        raise ValueError("Tamanho remoto divergente")
    room(base, size)
    folder = base / "downloads"
    folder.mkdir(exist_ok=True)
    local = Path(hf_hub_download(cfg["dataset"], name, repo_type="dataset", revision=revision,
                                 token=token, local_dir=folder))
    if local.stat().st_size != size or (spec and sha256(local) != spec["sha256"]):
        raise ValueError("Tamanho ou hash de arquivo divergente")
    return local


def load_final_test(cfg, entry, base, token):
    # Deferring this call defers the download, extraction and all reads of test samples.
    if entry.get("testManifest"):
        manifest = Path(entry["testManifest"])
        if not manifest.is_absolute() or sha256(manifest) != entry.get("testManifestSha256"):
            raise ValueError("Hash do manifesto de teste divergente")
    else:
        spec = asset_spec(entry.get("testBundle"))
        archive = fetch_data(cfg, entry["revision"], base, token, spec["path"], spec)
        folder = base / "final-test"
        extract_data(archive, folder)
        archive.unlink()
        manifest = folder / "manifest.jsonl"
    if check_test_partition(entry["manifest"], manifest) < cfg["testSamples"]:
        raise ValueError("Teste independente com referências insuficientes")
    return manifest


def stage(cfg, revision, base, token):
    from huggingface_hub import hf_hub_download
    base = Path(base)
    base.mkdir(parents=True, exist_ok=True)
    if cfg["engine"] != "3d":
        raise ValueError("Áudio nativo requer um executor que separe validação e teste")
    repo, source_revision, paths = SOURCES["3d"]
    manifest_path = fetch_data(cfg, revision, base, token, "roforge-training.json")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("schema") != 2 or manifest.get("engine") != "3d":
        raise ValueError("3D nativo exige manifesto v2 com pacote de teste independente")
    files = manifest.get("files")
    if not isinstance(files, dict) or set(files) != {"data", "initial", "test"}:
        raise ValueError("Arquivos obrigatórios ausentes no manifesto v2")
    data_spec, initial, test = (asset_spec(files[k]) for k in ("data", "initial", "test"))
    if len({data_spec["path"], initial["path"], test["path"], "roforge-training.json"}) != 4:
        raise ValueError("Arquivos dos conjuntos devem ser separados")
    if test["sha256"] in {data_spec["sha256"], initial["sha256"]}:
        raise ValueError("Teste independente não pode repetir os arquivos de treino")
    condition = manifest.get("condition", "text")
    if condition not in ("text", "image"):
        raise ValueError("Condição 3D inválida")

    root = base / "engine"
    for name in paths:
        local = root.joinpath(*safe_name(name).parts)
        local.parent.mkdir(parents=True, exist_ok=True)
        cached = hf_hub_download(repo, name, revision=source_revision, token=token)
        shutil.copyfile(cached, local)
    shutil.copyfile(Path(__file__).with_name("native_image.py"), root / "workers/shape/worker.py")

    assets = base / "assets"
    assets.mkdir()
    archive = fetch_data(cfg, revision, base, token, data_spec["path"], data_spec)
    data = assets / "development"
    extract_data(archive, data)
    archive.unlink()
    path = fetch_data(cfg, revision, base, token, initial["path"], initial)
    shutil.copyfile(path, assets / "initial")
    path.unlink()
    development_manifest = data / "manifest.jsonl"
    counts, _groups, _hashes = inspect_split_manifest(development_manifest, {"train", "validation"})
    if counts["validation"] < cfg["validationSamples"] or not (data / "prepared").is_dir():
        raise ValueError("Validação ou dados preparados insuficientes")
    check_prepared(data / "prepared")
    # Checkpoint files are opened by the pinned trainer only with weights_only=True.
    cache = base / "shap-e-cache"
    cache.mkdir()
    return {"engine": "3d", "revision": revision, "sourceRevision": source_revision,
            "root": str(root.resolve()), "prepared": str((data / "prepared").resolve()),
            "manifest": str(development_manifest.resolve()), "manifestSha256": sha256(development_manifest),
            "cache": str(cache.resolve()), "initial": str((assets / "initial").resolve()),
            "condition": condition, "testBundle": test}
