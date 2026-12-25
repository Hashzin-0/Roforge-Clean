"""Run explicitly installed, trusted native trainers. No shell or remote code execution."""
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import time



def digest(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def registry_entry(cfg):
    registry = json.loads(Path(os.environ["ROFORGE_NATIVE_REGISTRY"]).read_text())
    entry = registry.get(cfg["dataset"])
    if not entry or entry.get("engine") != cfg["engine"]:
        raise ValueError("Dataset não registrado para este motor no worker")
    if len(entry.get("revision", "")) != 40 or any(c not in "0123456789abcdef" for c in entry["revision"]):
        raise ValueError("Revisão do dataset inválida")
    return entry


def required_path(entry, key, directory=False):
    path = Path(entry[key])
    if not path.is_absolute() or not (path.is_dir() if directory else path.is_file()):
        raise ValueError("Caminho local indisponível: " + key)
    return path


class NativeBudgetExceeded(Exception):
    pass


def budget_expired():
    deadline = float(os.environ.get("TRAINING_DEADLINE_UNIX", "inf"))
    return bool(deadline and time.time() >= deadline)


def trainer_env(source):
    names = ("PATH", "HOME", "LANG", "LC_ALL", "TMPDIR", "TEMP", "SYSTEMROOT",
             "CUDA_VISIBLE_DEVICES", "OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS",
             "SSL_CERT_FILE", "SSL_CERT_DIR")
    result = {key: source[key] for key in names if key in source}
    result.update(TORCH_FORCE_WEIGHTS_ONLY_LOAD="1", PYTHONNOUSERSITE="1",
                  HF_HUB_DISABLE_IMPLICIT_TOKEN="1")
    return result


def run(command, cwd, log_path, stopped):
    with open(log_path, "w", encoding="utf-8") as out:
        process = subprocess.Popen(command, cwd=cwd, env=trainer_env(os.environ), stdout=out, stderr=subprocess.STDOUT)
        try:
            while process.poll() is None:
                if budget_expired():
                    raise NativeBudgetExceeded("Trecho nativo excedeu o tempo disponível")
                if stopped():
                    raise InterruptedError("Execução interrompida")
                time.sleep(2)
            if process.returncode:
                raise RuntimeError(f"Treinador terminou com código {process.returncode}")
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


def json_lines(path):
    for line in Path(path).read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            value = json.loads(line)
            if isinstance(value, dict):
                yield value
        except json.JSONDecodeError:
            continue


def geometry_score(path):
    rows = list(json_lines(path))
    if not rows or any(row.get("status") != "ok" or "f_score" not in row for row in rows):
        raise ValueError("Benchmark 3D vazio ou com falhas")
    scores = [float(row["f_score"]) for row in rows]
    if any(not math.isfinite(score) or not 0 <= score <= 1 for score in scores):
        raise ValueError("Pontuação 3D fora do intervalo")
    return 100 * sum(scores) / len(scores), len(scores)


def execute_native(job, api, device, update, stopped):
    from training_catalog import CATALOG
    cfg = job["config"]
    old = job.get("metrics") or {}
    if cfg["engine"] != "3d" or old.get("trainingPolicy") != "native-validation-first-v2":
        raise ValueError("O protocolo antigo não separava o teste. Use novos dados e uma execução v2.")
    entry = registry_entry(cfg)
    revision = entry["revision"]
    trusted = CATALOG["engines"]["3d"]["nativeRevision"]
    if (old.get("datasetRevision") != revision or old.get("engineRevision") != trusted
            or entry.get("sourceRevision") != trusted):
        raise ValueError("Revisão do motor ou dataset difere da versão registrada na fila")
    api.dataset_info(cfg["dataset"], revision=revision)
    manifest = required_path(entry, "manifest")
    if digest(manifest) != entry.get("manifestSha256"):
        raise ValueError("Hash do manifesto de desenvolvimento divergente")
    condition = entry.get("condition", "text")
    if condition not in ("text", "image") or cfg["batch"] != 1 or cfg["learningRate"] > .001:
        raise ValueError("Configuração inválida do 3D nativo")
    from native_stage import check_prepared, inspect_split_manifest
    check_prepared(required_path(entry, "prepared", directory=True))
    counts, _groups, _hashes = inspect_split_manifest(manifest, {"train", "validation"})
    if counts["validation"] < cfg["validationSamples"]:
        raise ValueError("Referências de validação insuficientes")
    from native_shape import train_shape
    return train_shape(job, entry, api, device, update, stopped)
